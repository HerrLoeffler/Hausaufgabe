"""Offline contract tests. No credentials, real requests, hosting state or source files."""
import copy
import gzip
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
from urllib import error

import hosting as h


NEW = 'abcdefabcdef1234'
OP = 'projects/950775032930/operations/abc123_X'
DOMAIN = h.PREFIX + '/customDomains/gradecrew.de'


def ref(vid):
    return h.SITE + '/versions/' + vid


class Fake:
    def __init__(self):
        self.live, self.release = h.ORIGINAL, h.release_id(h.ORIGINAL_RELEASE)
        self.records = {self.live: 'FINALIZED'}
        self.old = {p: h.sha(p.encode()) for p in h.PATHS if p != '/oskar-system/host.mjs'}
        self.old['/untouched.js'] = h.sha(b'unchanged')
        self.maps = {self.live: self.old}
        self.config = {'headers': [{'source': '*', 'headers': [{'key': 'foo', 'value': 'bar'}]}]}
        self.current_domain = dict(hostState='HOST_ACTIVE', ownershipState='OWNERSHIP_ACTIVE',
                                   cert={'state': 'CERT_ACTIVE'})
        self.writes, self.uploads = [], []
        self.pending = set()
        self.upload_url = h.UPLOAD + '/upload/' + ref(NEW) + '/files'
        self.unknown_release = False
        self.unknown_clone = False
        self.pause_operation = False
        self.unexpected_hash = False
        self.count_override = None

    def call(self, method, path, body=None, **q):
        if method != 'GET':
            self.writes.append((method, path, body, q))
        if path == h.SITE + '/releases':
            return {'releases': [{'name': h.SITE + '/releases/' + self.release,
                                  'version': {'name': ref(self.live)}}]}
        if path == DOMAIN:
            return self.current_domain
        if path == h.PREFIX + '/versions':
            return {'versions': [dict(name=ref(k), status=v) for k, v in self.records.items()]}
        for vid in self.records:
            if path == ref(vid):
                return dict(name=ref(vid), status=self.records[vid], config=self.config,
                            fileCount=self.count_override)
            if path == ref(vid) + '/files':
                return {'files': [dict(path=p, hash=k, status='EXPECTED' if k in self.pending else 'ACTIVE')
                                  for p, k in self.maps[vid].items()]}
        if path == h.PREFIX + '/versions:clone':
            assert method == 'POST' and body == {'sourceVersion': h.PREFIX + '/versions/' + h.ORIGINAL,
                                                 'finalize': False}
            self.records[NEW], self.maps[NEW] = 'CREATED', self.old.copy()
            if self.unknown_clone:
                raise TimeoutError
            return dict(name=OP, done=False)
        if path == OP:
            if self.pause_operation:
                raise TimeoutError
            return dict(name=OP, done=True, response={'version': {'name': ref(NEW)}})
        if path == h.PREFIX + '/versions/' + NEW + ':populateFiles':
            assert method == 'POST' and set(body['files']) == h.PATHS
            self.maps[NEW].update(body['files'])
            self.pending = set(body['files'].values())
            if self.unexpected_hash:
                self.pending.add('a' * 64)
            return dict(uploadRequiredHashes=list(self.pending), uploadUrl=self.upload_url)
        if path == h.PREFIX + '/versions/' + NEW:
            assert method == 'PATCH' and q == {'updateMask': 'status'} and body == {'status': 'FINALIZED'}
            self.records[NEW] = 'FINALIZED'
            return {}
        if path == h.PREFIX + '/channels/live/releases':
            assert method == 'POST'
            self.live = h.version_id(q['versionName'])
            assert self.records[self.live] == 'FINALIZED'
            self.release = str(int(self.release) + 1)
            if self.unknown_release:
                raise TimeoutError
            return dict(version=dict(name=ref(self.live)), name=path + '/' + self.release)
        raise AssertionError('Unexpected endpoint')

    def upload(self, url, key, raw):
        assert key in self.pending and key == h.sha(raw) and gzip.decompress(raw)
        self.uploads.append(key)
        self.pending.remove(key)


class Hosting(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.base = Path(self.tmp.name)
        self.api = Fake()
        p = patch.multiple(h, BEFORE_MAP=h.digest(self.api.old),
                           CONFIG=h.digest(self.api.config), COUNT=len(self.api.old))
        p.start()
        self.addCleanup(p.stop)
        wait = patch.object(h.time, 'sleep')
        wait.start()
        self.addCleanup(wait.stop)
        self.plan = dict(before=h.ORIGINAL, release=h.ORIGINAL_RELEASE, beforeMap=h.BEFORE_MAP,
                         configSha=h.CONFIG, delta=[])
        self.objects, self.changes = {}, {}
        for path in sorted(h.PATHS):
            raw = b'Updated ' + path.encode()
            f = self.base / path[1:]
            f.parent.mkdir(exist_ok=True)
            f.write_bytes(raw)
            obj = gzip.compress(raw, mtime=0)
            key = h.sha(obj)
            self.objects[key] = obj
            self.changes[path] = key
            self.plan['delta'].append(dict(path=path, beforeHosting=self.api.old.get(path), size=len(raw),
                                           sha256=h.sha(raw), compressedSha256=key))
        self.plan['after'] = h.digest({**self.api.old, **self.changes})
        self.run_id = h.digest(self.plan)
        self.job = self.open()

    def open(self):
        return h.Shipping(self.api, self.plan, self.changes, self.objects, self.base, self.run_id)

    def test_hash_and_bundle(self):
        with patch.object(h, 'packed', side_effect=lambda raw: gzip.compress(raw, mtime=0)):
            self.assertEqual(h.prepare_objects(self.base, self.plan), (self.changes, self.objects))
            for key, value in [('path', '/rules'), ('path', '/../../rule'), ('sha256', '0' * 64),
                               ('size', -1), ('compressedSha256', '0' * 64)]:
                bad = copy.deepcopy(self.plan)
                bad['delta'][0][key] = value
                with self.assertRaises(h.Blocked):
                    h.prepare_objects(self.base, bad)
            (self.base / 'startup.js').write_bytes(b'changed')
            with self.assertRaises(h.Blocked):
                h.prepare_objects(self.base, self.plan)
        self.assertEqual(gzip.decompress(h.packed(b'labor')), b'labor')

    def test_bound_and_ordered(self):
        with self.assertRaises(h.Blocked):
            self.job.release()
        self.job.check()
        self.assertFalse(self.api.writes)
        self.open().prepare()
        self.assertEqual(self.api.live, h.ORIGINAL)
        self.assertEqual(len(self.api.uploads), 4)
        self.assertEqual(self.api.maps[NEW]['/untouched.js'], self.api.old['/untouched.js'])
        self.open().release()
        self.assertEqual(self.open().verify()[0], NEW)
        with self.assertRaises(h.Blocked):
            self.open().release()
        self.assertEqual(len(self.api.writes), 4)
        self.open().restore()
        self.assertEqual(self.api.live, h.ORIGINAL)
        with self.assertRaises(h.Blocked):
            self.open().restore()
        self.assertEqual(len(self.api.writes), 5)

    def test_no_blind_retry_if_live_post_times_out(self):
        self.job.prepare()
        self.api.unknown_release = True
        with self.assertRaises(TimeoutError):
            self.open().release()
        with self.assertRaises(h.Blocked):
            self.open().release()
        self.assertEqual(self.open().verify()[0], NEW)
        self.assertTrue(self.job.read('receipt')['reconciled'])
        self.assertEqual(len(self.api.writes), 4)

    def test_no_blind_retry_without_clone_id(self):
        self.api.unknown_clone = True
        with self.assertRaises(TimeoutError):
            self.open().prepare()
        with self.assertRaises(h.Blocked):
            self.open().prepare()
        self.assertEqual(len(self.api.writes), 1)

    def test_reenter_known_clone_after_read_failure(self):
        self.api.pause_operation = True
        with self.assertRaises(TimeoutError):
            self.open().prepare()
        self.api.pause_operation = False
        self.open().prepare()
        self.assertEqual(len(self.api.writes), 2)
        with self.assertRaises(h.Blocked):
            self.open().prepare()

    def test_foreign_draft(self):
        self.api.records['0123456789abcdef'] = 'CREATED'
        with self.assertRaises(h.Blocked):
            self.job.prepare()
        self.assertFalse(self.api.writes)

    def test_unrelated_change(self):
        self.job.prepare()
        self.api.maps[NEW]['/untouched.js'] = h.sha(b'different')
        with self.assertRaises(h.Blocked):
            self.open().release()
        self.assertEqual(len(self.api.writes), 2)

    def test_domain_and_config_and_integrity(self):
        self.api.current_domain['reconciling'] = True
        with self.assertRaises(h.Blocked):
            self.job.prepare()
        self.api.current_domain['reconciling'] = False
        self.api.count_override = 9
        with self.assertRaises(h.Blocked):
            self.job.prepare()
        self.api.count_override = None
        self.api.config['deny'] = True
        with self.assertRaises(h.Blocked):
            self.job.prepare()
        self.assertFalse(self.api.writes)

    def test_restore_refuses_foreign_release(self):
        self.job.prepare()
        self.job.release()
        self.api.release = str(int(self.api.release) + 1)
        with self.assertRaises(h.Blocked):
            self.open().restore()
        self.assertEqual(len(self.api.writes), 4)

    def test_invalid_upload_scope(self):
        self.api.unexpected_hash = True
        with self.assertRaises(h.Blocked):
            self.job.prepare()
        self.assertFalse(self.api.uploads)
        with self.assertRaises(h.Blocked), patch.object(h.Transport, 'send', side_effect=AssertionError):
            h.Transport('fixture').upload('https://invalid.example/path', h.sha(b'a'), b'a')

    def test_get_only_retries(self):
        client = h.Transport('dummy')
        err = error.HTTPError('https://example.invalid/', 500, 'failed', {}, None)
        with patch.object(client._opener, 'open', side_effect=err) as op:
            with self.assertRaises(h.Blocked):
                client.call('POST', 'test', body={})
            self.assertEqual(op.call_count, 1)
            with self.assertRaises(h.Blocked):
                client.call('GET', 'test')
            self.assertEqual(op.call_count, 6)

    def test_cli_separate_invocations(self):
        file = self.base / 'plan.json'
        file.write_bytes(h.canon(self.plan))
        with patch.dict(h.os.environ, {'RUNNER_TEMP': self.tmp.name, 'HOST_PLAN_SHA256': self.run_id}), \
                patch.object(h, 'Transport', return_value=self.api), \
                patch.object(h, 'credentials', return_value='dummy'), \
                patch.object(h, 'packed', side_effect=lambda raw: gzip.compress(raw, mtime=0)):
            for mode in ('check', 'prepare', 'release', 'verify', 'restore'):
                h.main([mode, str(self.base), str(file)])
            file.write_text('{}')
            with self.assertRaises(h.Blocked):
                h.main(['check', str(self.base), str(file)])
        self.assertEqual(len(self.api.writes), 5)


if __name__ == '__main__':
    unittest.main()
