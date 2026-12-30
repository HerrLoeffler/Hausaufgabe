"""OSKAR-0b9f576c. Fixed four-file Hosting delta for the existing gradecrew.de site.

The approved plan is pinned by the workflow. Only the Runner's private directory
contains the per-attempt journal. Ambiguous writes are reconciled by reading.
No Functions, rules, domain mutations or access to the application database.
"""
import gzip
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import time
from urllib import error, parse, request

PROJECT = 'hausaufgabe-staging'
SITE = 'sites/' + PROJECT
PREFIX = 'projects/' + PROJECT + '/' + SITE
API = 'https://firebasehosting.googleapis.com/v1beta1/'
UPLOAD = 'https://upload-firebasehosting.googleapis.com'
ORIGINAL = '6540abd54957f7f7'
ORIGINAL_RELEASE = SITE + '/releases/1798573734100000'
BEFORE_MAP = '850a6ce16a04a11f004a43e8621e5d7f465fe622e268157757947c8492f8d40f'
CONFIG = 'c0b498e417d2f611eab76f11d3e82e50022b8dabf9672aa37ec7d5bc351cf872'
PATHS = {'/app.js', '/startup.js', '/workspace.html', '/oskar-system/host.mjs'}
COUNT = 258
PROJECT_IDS = (PROJECT, '950775032930')


class Blocked(Exception):
    """Only predefined failure reasons may be written to the public log."""


def need(test, reason):
    if not test:
        raise Blocked(reason)


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def canon(data):
    return json.dumps(data, ensure_ascii=False, sort_keys=True,
                      separators=(',', ':'), allow_nan=False).encode()


def digest(value):
    return sha(canon(value))


def valid_hash(value):
    return isinstance(value, str) and re.fullmatch('[a-f0-9]{64}', value)


def packed(raw):
    code = "process.stdout.write(require('node:zlib').gzipSync(require('node:fs').readFileSync(0),{level:9}))"
    output = subprocess.check_output(['node', '-e', code], input=raw,
                                     env={'PATH': os.environ['PATH']}, timeout=15)
    # Normalize gzip OS metadata on macOS and Linux without touching payload bytes.
    output = output[:9] + bytes([3]) + output[10:]
    need(gzip.decompress(output) == raw, 'Gzip')
    return output


def prepare_objects(directory, plan):
    need(set(plan) == {'before', 'release', 'beforeMap', 'configSha', 'after', 'delta'},
         'Planstruktur')
    need(plan['before'] == ORIGINAL and plan['release'] == ORIGINAL_RELEASE and
         plan['beforeMap'] == BEFORE_MAP and plan['configSha'] == CONFIG and
         valid_hash(plan['after']) and plan['after'] != BEFORE_MAP, 'Ausgangsstand')
    need(len(plan['delta']) == len(PATHS), 'Vier Dateien erforderlich')
    root = Path(directory).resolve(strict=True)
    objects, changes = {}, {}
    for item in plan['delta']:
        need(set(item) == {'path', 'beforeHosting', 'sha256', 'compressedSha256', 'size'},
             'Planposition')
        key = item['path']
        need(key in PATHS and key not in changes, 'Unerlaubter oder doppelter Pfad')
        before, target = item['beforeHosting'], item['compressedSha256']
        need(before is None if key == '/oskar-system/host.mjs' else valid_hash(before),
             'Bisheriger Pfad')
        local = root / key[1:]
        need(local.resolve(strict=True) == local and local.is_file(), 'Pfadabweichung')
        raw = local.read_bytes()
        need(type(item['size']) is int and len(raw) == item['size'] and len(raw) > 0 and
             sha(raw) == item['sha256'], 'Dateiinhalt')
        data = packed(raw)
        need(sha(data) == target and target != before, 'Gzip-Fingerabdruck')
        objects[target], changes[key] = data, target
    return changes, objects


class NoRedirect(request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


def credentials():
    value = json.loads(os.environ.pop('HOST_IDENTITY'))
    need(value.get('type') == 'service_account' and value.get('project_id') == PROJECT and
         value.get('token_uri') == 'https://oauth2.googleapis.com/token', 'Hostingbindung')
    root = subprocess.check_output(['gcloud', 'info', '--format=value(installation.sdk_root)'],
                                   text=True, timeout=30).strip()
    sys.path.insert(0, root + '/lib/third_party')
    from google.oauth2.service_account import Credentials
    from google.auth.transport.requests import Request
    token = Credentials.from_service_account_info(
        value, scopes=['https://www.googleapis.com/auth/firebase.hosting'])
    token.refresh(Request())
    return token.token


class Transport:
    def __init__(self, token):
        self._opener = request.build_opener(NoRedirect)
        self._token = token

    def send(self, method, url, data=None, upload=False):
        headers = {'Authorization': 'Bearer ' + self._token,
                   'Content-Type': 'application/octet-stream' if upload else 'application/json',
                   'Connection': 'close'}
        req = request.Request(url, data=data, method=method, headers=headers)
        # Never let an auth refresh, redirect or network failure replay a write.
        for n in range(5 if method == 'GET' else 1):
            try:
                with self._opener.open(req, timeout=22) as response:
                    body = response.read()
                    return {} if upload or not body else json.loads(body)
            except error.HTTPError as exc:
                if method != 'GET' or exc.code not in (408, 429, 500, 502, 503, 504) or n == 4:
                    raise Blocked(method + ' HTTP ' + str(exc.code)) from None
            except (OSError, TimeoutError):
                if method != 'GET' or n == 4:
                    raise Blocked(method + ' Netzwerkfehler') from None
            time.sleep(n + 2)

    def call(self, method, path, body=None, **query):
        url = API + path + (('?' + parse.urlencode(query)) if query else '')
        return self.send(method, url, None if body is None else canon(body))

    def upload(self, url, fingerprint, data):
        u = parse.urlsplit(url)
        need(u.scheme == 'https' and u.netloc == 'upload-firebasehosting.googleapis.com' and
             not u.fragment and u.path.startswith('/') and valid_hash(fingerprint) and
             sha(data) == fingerprint, 'Uploaddaten')
        path = u.path.rstrip('/') + '/' + fingerprint
        self.send('POST', UPLOAD + path + (('?' + u.query) if u.query else ''), data, True)


def version_id(name):
    for base in [SITE] + ['projects/' + p + '/' + SITE for p in PROJECT_IDS]:
        prefix = base + '/versions/'
        if name.startswith(prefix) and re.fullmatch('[a-f0-9]{16}', name[len(prefix):]):
            return name[len(prefix):]
    raise Blocked('Versionsbindung')


def release_id(name):
    for base in [SITE] + ['projects/' + p + '/' + SITE for p in PROJECT_IDS]:
        for suffix in ('/releases/', '/channels/live/releases/'):
            prefix = base + suffix
            if name.startswith(prefix) and re.fullmatch('[0-9]+', name[len(prefix):]):
                return name[len(prefix):]
    raise Blocked('Freigabebindung')


class Shipping:
    def __init__(self, client, plan, changes, objects, temp, plan_hash):
        self.api = client
        self.plan, self.changes, self.objects = plan, changes, objects
        self.journal = Path(temp) / ('oskar-hosting-' + plan_hash)
        self.journal.mkdir(mode=0o700, exist_ok=True)
        need(not self.journal.is_symlink(), 'Protokollpfad')
        self.spec = {'plan': plan_hash, 'project': PROJECT, 'before': ORIGINAL, 'after': plan['after']}

    def file(self, key):
        return self.journal / (key + '.json')

    def save(self, key, **data):
        with self.file(key).open('xb') as f:
            f.write(canon(dict(data, spec=self.spec, time=int(time.time()))))
            f.flush()
            os.fsync(f.fileno())

    def read(self, key):
        p = self.file(key)
        need(p.is_file() and not p.is_symlink(), 'Fehlender Beleg ' + key)
        data = json.loads(p.read_bytes())
        need(data['spec'] == self.spec, 'Fremder Beleg')
        return data

    def get(self, path, **params):
        return self.api.call('GET', path, **params)

    def latest(self):
        r = self.get(SITE + '/releases', pageSize=1,
                     fields='releases(name,version(name))')['releases'][0]
        return version_id(r['version']['name']), release_id(r['name'])

    def domain(self):
        d = self.get(PREFIX + '/customDomains/gradecrew.de',
                     fields='name,hostState,ownershipState,cert(state),reconciling')
        need(d.get('hostState') == 'HOST_ACTIVE' and d.get('ownershipState') == 'OWNERSHIP_ACTIVE'
             and d.get('cert', {}).get('state') == 'CERT_ACTIVE' and not d.get('reconciling'),
             'Domainzuordnung')

    def version(self, vid, statuses, target, allow_expected=False):
        path = SITE + '/versions/' + vid
        v = self.get(path, fields='name,status,config,fileCount')
        need(version_id(v['name']) == vid and v['status'] in statuses, 'Versionsstatus')
        need(digest(v.get('config') or {}) == CONFIG, 'Hostingkonfiguration')
        result = {}
        listing = self.get(path + '/files', fields='nextPageToken,files(path,hash,status)', pageSize=1000)
        need(not listing.get('nextPageToken'), 'Unvollständige Dateiliste')
        for f in listing['files']:
            need(f['path'] not in result and valid_hash(f['hash']) and
                 (f['status'] == 'ACTIVE' or (allow_expected and f['status'] == 'EXPECTED')),
                 'Dateistatus')
            result[f['path']] = f['hash']
        need(digest(result) in target, 'Abweichender Dateistand')
        if v['status'] == 'FINALIZED' and v.get('fileCount') is not None:
            need(int(v['fileCount']) == len(result), 'Dateizahl')
        return v['status'], result

    def no_other_draft(self, ours=None):
        data = self.get(PREFIX + '/versions', pageSize=50, fields='versions(name,status)')
        versions = {version_id(v['name']): v['status'] for v in data['versions']}
        need(versions.get(ORIGINAL) == 'FINALIZED' and
             all(s != 'CREATED' or i == ours for i, s in versions.items()), 'Weiterer Entwurf')

    def still_before(self):
        need(self.latest() == (ORIGINAL, release_id(ORIGINAL_RELEASE)), 'Liveversion verändert')

    def check(self):
        self.still_before()
        self.domain()
        _, old = self.version(ORIGINAL, ['FINALIZED'], [BEFORE_MAP])
        need(len(old) == COUNT, 'Bestandsgröße')
        for row in self.plan['delta']:
            need(old.get(row['path']) == row['beforeHosting'], 'Frühere Datei')
        need(digest({**old, **self.changes}) == self.plan['after'], 'Zielfingerabdruck')
        self.still_before()
        print('Geprüft', ORIGINAL, len(old), 'Dateien. Vier Änderungen. Domain und Konfiguration bestätigt.')

    def clone(self):
        if not self.file('intent').exists():
            self.no_other_draft()
            self.still_before()
            self.save('intent')
            op = self.api.call('POST', PREFIX + '/versions:clone',
                               {'sourceVersion': PREFIX + '/versions/' + ORIGINAL, 'finalize': False})
            name = op['name']
            need(re.fullmatch(r'projects/(950775032930|hausaufgabe-staging)/operations/[A-Za-z0-9_=-]+', name),
                 'Vorgangskennung')
            self.save('operation', name=name)
        else:
            self.read('intent')
            name = self.read('operation')['name']
            need(re.fullmatch(r'projects/(950775032930|hausaufgabe-staging)/operations/[A-Za-z0-9_=-]+', name),
                 'Vorgangsbindung')
            op = self.get(name)
        for _ in range(24):
            if op.get('done'):
                break
            time.sleep(2.5)
            op = self.get(name)
        need(op.get('name') == name and op.get('done') and not op.get('error'), 'Klon ungeklärt')
        response = op['response']
        vid = version_id(response.get('name') or response['version']['name'])
        need(vid != ORIGINAL, 'Klon ist Ausgangsversion')
        self.save('cloned', id=vid)
        return vid

    def saved_id(self, key):
        vid = self.read(key)['id']
        need(re.fullmatch('[a-f0-9]{16}', vid) and vid != ORIGINAL, 'Ziel-ID')
        return vid

    def prepare(self):
        self.check()
        need(not self.file('prepared').exists() and not self.file('publish-intent').exists(),
             'Bereits vorbereitet')
        vid = self.saved_id('cloned') if self.file('cloned').exists() else self.clone()
        print('Klon', vid, flush=True)
        self.no_other_draft(vid)
        _, files = self.version(vid, ['CREATED'], [BEFORE_MAP, self.plan['after']], True)
        if digest(files) == BEFORE_MAP:
            need(not self.file('populate-intent').exists(), 'Dateianmeldung ungeklärt')
            self.still_before()
            self.save('populate-intent', id=vid)
            result = self.api.call('POST', PREFIX + '/versions/' + vid + ':populateFiles',
                                   {'files': self.changes})
            hashes = set(result.get('uploadRequiredHashes') or [])
            need(hashes <= set(self.objects), 'Fremder Upload')
            self.save('populate', id=vid, required=sorted(hashes))
            for h in sorted(hashes):
                self.save('upload-' + h + '-intent', id=vid)
                self.api.upload(result['uploadUrl'], h, self.objects[h])
            time.sleep(2.5)
        self.version(vid, ['CREATED'], [self.plan['after']])
        self.still_before()
        self.save('prepared', id=vid)
        print('Vorbereitet', vid, self.plan['after'])

    def publish(self, target, message):
        response = self.api.call('POST', PREFIX + '/channels/live/releases', {'message': message},
                                 versionName=PREFIX + '/versions/' + target)
        need(version_id(response['version']['name']) == target, 'Falsches Freigabeziel')
        return release_id(response['name'])

    def release(self):
        vid = self.saved_id('prepared')
        need(not self.file('publish-intent').exists(), 'Freigabeversuch vorhanden. Nur verify.')
        self.check()
        self.no_other_draft(vid)
        status, _ = self.version(vid, ['CREATED', 'FINALIZED'], [self.plan['after']])
        if status == 'CREATED':
            need(not self.file('finalize-intent').exists(), 'Finalisierung ungeklärt')
            self.save('finalize-intent', id=vid)
            self.api.call('PATCH', PREFIX + '/versions/' + vid, {'status': 'FINALIZED'},
                          updateMask='status')
        need(self.saved_id('finalize-intent') == vid, 'Finalisierung ohne eigenen Versuch')
        self.version(vid, ['FINALIZED'], [self.plan['after']])
        self.still_before()
        self.save('publish-intent', id=vid)
        release = self.publish(vid, 'OSKAR-0b9f576c Admin-Labor ' + self.spec['plan'][:16])
        self.save('receipt', id=vid, release=release, rollback=ORIGINAL)
        print('Freigabeantwort', vid, release, flush=True)

    def verify(self):
        vid = self.saved_id('prepared')
        need(self.saved_id('publish-intent') == vid, 'Kein eigener Freigabeversuch')
        self.domain()
        current = self.latest()
        need(current[0] == vid and current[1] != release_id(ORIGINAL_RELEASE), 'Keine Zielversion aktiv')
        _, files = self.version(vid, ['FINALIZED'], [self.plan['after']])
        need(self.latest() == current, 'Freigabe während Prüfung verändert')
        if not self.file('receipt').exists():
            # The release POST may have timed out after acceptance. Never POST a second time.
            self.save('receipt', id=vid, release=current[1], rollback=ORIGINAL, reconciled=True)
        r = self.read('receipt')
        need((r['id'], r['release']) == current, 'Fremde Freigabe erkannt')
        if not self.file('active').exists():
            self.save('active', id=vid, release=current[1], fileCount=len(files))
        print('Aktiv', vid, current[1], len(files), 'Dateien', self.plan['after'], 'Konfiguration', CONFIG)
        return current

    def restore(self):
        need(not self.file('restore-intent').exists(), 'Rücknahme bereits versucht')
        self.read('receipt')
        current = self.verify()
        self.version(ORIGINAL, ['FINALIZED'], [BEFORE_MAP])
        need(self.latest() == current, 'Zwischenzeitlich geänderte Freigabe')
        self.save('restore-intent', id=current[0], release=current[1])
        release = self.publish(ORIGINAL, 'OSKAR-0b9f576c Rücknahme auf ' + ORIGINAL)
        self.domain()
        need(self.latest() == (ORIGINAL, release), 'Rücknahme nicht bestätigt')
        self.version(ORIGINAL, ['FINALIZED'], [BEFORE_MAP])
        need(self.latest() == (ORIGINAL, release), 'Zwischenzeitliche Änderung')
        self.save('restored', id=ORIGINAL, release=release)
        print('Zurückgenommen', ORIGINAL, release)


def main(argv):
    action, directory, plan_path = argv
    need(action in ('check', 'prepare', 'release', 'verify', 'restore'), 'Betriebsart')
    raw = Path(plan_path).read_bytes()
    if 'HOST_PLAN_SHA256' in os.environ:
        need(sha(raw) == os.environ['HOST_PLAN_SHA256'], 'Planbindung')
    plan = json.loads(raw)
    changes, objects = prepare_objects(directory, plan)
    job = Shipping(Transport(credentials()), plan, changes, objects,
                   os.environ['RUNNER_TEMP'], sha(raw))
    getattr(job, action)()


if __name__ == '__main__':
    try:
        main(sys.argv[1:])
    except Exception as exc:
        # Never print response bodies, URLs, credentials or arbitrary exception messages.
        print('Hosting gestoppt.', str(exc) if isinstance(exc, Blocked) else type(exc).__name__)
        raise SystemExit(1) from None
