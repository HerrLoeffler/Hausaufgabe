"""Exclusive startup tests use only throwaway packages and ports owned by these tests."""
import hashlib,json,pathlib,re,socket,subprocess,sys,tempfile,time,unittest
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[2]/'tools'))
from package_firmenzentrale_preview import build
ROOT=pathlib.Path(__file__).resolve().parents[2]
def snapshot(folder):
 return {str(p.relative_to(folder)):(hashlib.sha256(p.read_bytes()).hexdigest(),p.stat().st_mtime_ns) for p in folder.rglob('*') if p.is_file()}
class PreviewStartTests(unittest.TestCase):
 @classmethod
 def setUpClass(cls):
  cls.proofs=[];cls.tmp=tempfile.TemporaryDirectory();cls.package=pathlib.Path(cls.tmp.name)/'FiktiveStartprobe';build(ROOT,cls.package)
 @classmethod
 def tearDownClass(cls):
  try:
   with tempfile.NamedTemporaryFile(mode='w',prefix='gc-start-nachtrag-ports-',suffix='.json',dir=cls.tmp.name) as proof:
    proof.write(json.dumps(cls.proofs,indent=2)+'\n')
  finally:cls.tmp.cleanup()
 def run_cli(self,port,data):
  return subprocess.run([sys.executable,str(self.package/'tools/serve_firmenzentrale.py'),'--offline-preview','--port',str(port),'--data-dir',str(data)],capture_output=True,text=True,timeout=8)
 def test_busy_address_leaves_absent_data_directory_absent(self):
  data=self.package/'.preview/port-conflict-absent'
  with socket.socket() as held:
   held.bind(('127.0.0.1',0));held.listen();port=held.getsockname()[1];r=self.run_cli(port,data)
   self.assertNotEqual(r.returncode,0);self.assertFalse(data.exists(),r.stderr);self.assertEqual(held.getsockname()[1],port);self.proofs.append({'case':'busy-port-new-folder','ownedPort':port,'directoryAbsent':not data.exists()})
 def test_busy_address_does_not_create_or_truncate_registers_in_existing_folder(self):
  data=self.package/'.preview/port-conflict-existing';data.mkdir(parents=True);(data/'keep.txt').write_text('FIKTIVER BESTAND');(data/'service.lock').write_text('FIKTIVES LAUFREGISTER')
  before=snapshot(data)
  with socket.socket() as held:
   held.bind(('127.0.0.1',0));held.listen();port=held.getsockname()[1];r=self.run_cli(port,data)
  self.assertNotEqual(r.returncode,0);self.assertEqual(snapshot(data),before);self.proofs.append({'case':'busy-port-existing-folder','ownedPort':port,'fileBytesAndMtimesUnchanged':True})
 def test_second_start_same_address_or_same_store_changes_nothing(self):
  data=self.package/'.preview/second-start';p=subprocess.Popen([sys.executable,'-u',str(self.package/'tools/serve_firmenzentrale.py'),'--offline-preview','--port','0','--data-dir',str(data)],stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True)
  try:
   line=p.stdout.readline();self.assertIn('http://127.0.0.1:',line);port=int(line.rsplit(':',1)[1]);(data/'service.lock').write_text('FIKTIVER LAUFENDER START')
   before=snapshot(data);a=self.run_cli(port,data);self.assertNotEqual(a.returncode,0);self.assertEqual(snapshot(data),before)
   with socket.socket() as reservation:reservation.bind(('127.0.0.1',0));second_port=reservation.getsockname()[1]
   b=self.run_cli(second_port,data);self.assertIn('Datenbestand',b.stderr);self.assertNotEqual(b.returncode,0);self.assertEqual(snapshot(data),before);self.assertIsNone(p.poll())
   with socket.create_connection(('127.0.0.1',port),timeout=2) as connection:self.assertTrue(connection)
   self.proofs.append({'case':'second-start','runningOwnedPort':port,'secondOwnedPort':second_port,'sameAddressRejected':True,'sameStoreRejected':True,'fileBytesAndMtimesUnchanged':True,'firstProcessAlive':p.poll() is None})
  finally:
   p.terminate();p.communicate(timeout=5)
 def test_legacy_held_lock_is_not_truncated_even_on_a_different_free_port(self):
  import fcntl
  data=self.package/'.preview/legacy-held';data.mkdir(parents=True);lock=data/'service.lock';lock.write_text('FIKTIVER ALTER DIENST')
  with lock.open('r+b') as handle:
   fcntl.flock(handle,fcntl.LOCK_EX|fcntl.LOCK_NB);before=snapshot(data)
   with socket.socket() as reservation:reservation.bind(('127.0.0.1',0));port=reservation.getsockname()[1]
   r=self.run_cli(port,data)
   self.assertNotEqual(r.returncode,0);self.assertEqual(snapshot(data),before);self.assertIn('Datenbestand',r.stderr);self.proofs.append({'case':'legacy-held-register','ownedAttemptPort':port,'registerBytesAndMtimesUnchanged':True})
