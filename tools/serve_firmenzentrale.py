"""Local company workspace with a bounded Codex chat broker. Never a deploy tool."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit, unquote, parse_qs
import argparse, fcntl, json, secrets
from central_runtime.service import Service
from central_runtime.desk import change as desk_change
from central_runtime.local_cases import LocalCases
from central_runtime.status_import import StatusImport
from central_runtime.cost_accounts import CostAccounts
from central_runtime.preview_start import exclusive_preview_server, PreviewStartError
from central_desktop import identity
ROOT=Path(__file__).resolve().parents[1]
APP=ROOT/'docs/prototypes/firmenzentrale'

def preview_data_dir(root,requested=None):
 root=Path(root).resolve();base=root/'.preview';target=Path(requested) if requested else base/'runtime'
 if base.resolve()!=base or not target.resolve().is_relative_to(base):raise ValueError('Die Vorschau benötigt einen eigenen Datenordner innerhalb von .preview. Originaldaten sind nicht zulässig.')
 return target.resolve()

class Handler(SimpleHTTPRequestHandler):
 protocol_version='HTTP/1.1'
 def allowed(self, write=False):
  expected=f'127.0.0.1:{self.server.server_port}'
  if self.headers.get('Host')!=expected:return False
  origin=self.headers.get('Origin')
  if origin is not None and origin!='http://'+expected:return False
  if self.headers.get('Sec-Fetch-Site')=='cross-site':
   # Opening the UI from Chrome is a top-level navigation, not an API read or write.
   navigation=not write and self.headers.get('Sec-Fetch-Mode')=='navigate' and self.headers.get('Sec-Fetch-Dest')=='document' and not urlsplit(getattr(self,'path','/')).path.startswith('/api/')
   if not navigation:return False
  if write and (origin!='http://'+expected or not secrets.compare_digest(self.headers.get('X-Central-Token',''),self.server.token)):return False
  return True
 def json(self,data,status=200):
  body=data if isinstance(data,bytes) else json.dumps(data,ensure_ascii=False).encode();self.send_response(status);self.send_header('Content-Type','application/json; charset=utf-8');self.send_header('Content-Length',str(len(body)));self.end_headers();self.wfile.write(body)
 def do_GET(self):
  if not self.allowed():return self.json({'error':'Zugriff nur aus der lokalen Firmenzentrale'},403)
  path=urlsplit(self.path).path
  if path=='/api/desktop-health':return self.json(identity(self.server.service.store.root))
  if path=='/api/session':return self.json({'token':self.server.token})
  if path=='/api/office' or path.startswith('/api/office/'):
   if getattr(self.server,'offline_preview',False):return self.json({'error':'Nur in der Mac-Zentrale verfügbar.'},409)
   if not secrets.compare_digest(self.headers.get('X-Central-Token',''),self.server.token):return self.json({'error':'Zentrale neu verbinden.'},403)
   office=self.server.service.office
   try:
    if path=='/api/office':return self.json(office.packet(parse_qs(urlsplit(self.path).query).get('v',[None])[0]))
    return self.json(office.detail(path[len('/api/office/'):]))
   except (ValueError,KeyError,TypeError) as e:return self.json({'error':str(e)},404)
  if path.startswith('/api/work-items/'):
   try:return self.json(self.server.service.operations.detail(path.rsplit('/',1)[-1]))
   except ValueError:return self.json({'error':'Auftrag nicht gefunden'},404)
  if path=='/api/state':return self.json(self.server.service.state())
  if path.startswith('/api/'):return self.json({'error':'Nicht gefunden'},404)
  return super().do_GET()
 def do_POST(self):
  if not self.allowed(True):return self.json({'error':'Lokale Sitzung ungültig. Seite neu laden.'},403)
  try:
   size=int(self.headers.get('Content-Length','0'))
   if size<=0 or size>65536:raise ValueError('Anfrage fehlt oder ist zu groß')
   if self.headers.get_content_type()!='application/json':raise ValueError('JSON erwartet')
   data=json.loads(self.rfile.read(size));path=urlsplit(self.path).path;service=self.server.service
   if not isinstance(data,dict):raise ValueError('Objekt erwartet')
   if getattr(self.server,'offline_preview',False) and path not in ['/api/desk','/api/desk/new','/api/intake','/api/work-items/review','/api/work-items/change','/api/work-items/decision','/api/local-cases','/api/local-cases/update','/api/local-cases/test','/api/status-import/preview','/api/status-import/apply','/api/status-import/resolve','/api/cost-accounts']:
    return self.json({'error':'Isolierte Vorschau: nur lokale Notizen und Vormerken. Kein Chat-/Providerstart oder Quellenabruf.'},409)
   if path.startswith('/api/office/'):
    office=service.office
    actions={'record':office.record,'seen':office.seen,'plan':office.plan,'order':office.submit,
             'acknowledge':office.acknowledge,'cancel':office.cancel,'reconcile':office.reconcile,'search':office.search}
    action=path[len('/api/office/'):]
    if action=='refresh':
     if not service.ready and not service.connecting.locked():
      import threading
      threading.Thread(target=service.connect,daemon=True).start()
     service.operations.refresh();service.releases.refresh()
     return self.json({'started':service.sources.refresh()},202)
    if action in actions:return self.json(actions[action](data))
    return self.json({'error':'Unbekannte Aktion'},404)
   if path=='/api/desk':
    result=desk_change(service.operations,data)
    if not getattr(self.server,'offline_preview',False):service.office.refresh()
    return self.json(result)
   if path=='/api/desk/new':return self.json(LocalCases(service.operations).create(data),201)
   if path=='/api/cost-accounts':
    if not getattr(self.server,'offline_preview',False):return self.json({'error':'Kostenvermerke nur in der getrennten Offline-Vorschau.'},409)
    return self.json(CostAccounts(service.operations).save(data))
   if path.startswith('/api/status-import/'):
    if not getattr(self.server,'offline_preview',False):return self.json({'error':'Statusimport nur in der getrennten lokalen Vorschau.'},409)
    importer=StatusImport(service.operations)
    if path=='/api/status-import/preview':return self.json(importer.preview(data))
    if path=='/api/status-import/apply':return self.json(importer.apply(data))
    if path=='/api/status-import/resolve':return self.json(importer.resolve(data))
   if path.startswith('/api/local-cases'):
    if not getattr(self.server,'offline_preview',False):return self.json({'error':'Eigene Vorgänge sind hier nur in der getrennten Vorschau verfügbar.'},409)
    local=LocalCases(service.operations)
    if path=='/api/local-cases':return self.json(local.create(data),201)
    if path=='/api/local-cases/update':return self.json(local.update(data))
    if path=='/api/local-cases/test':return self.json(local.record_test(data))
   if path=='/api/intake':return self.json(service.intake.submit(data),201)
   if path=='/api/intake/answer':return self.json(service.intake.router.answer(data))
   if path=='/api/work-items':return self.json(service.operations.create(data),201)
   if path=='/api/work-items/change':return self.json(service.operations.change(data))
   if path=='/api/work-items/decision':
    result=service.operations.decide(data)
    if not getattr(self.server,'offline_preview',False):service.office.refresh()
    return self.json(result)
   if path=='/api/work-items/review':return self.json(service.operations.record_review(data))
   if path=='/api/work-items/progress':return self.json(service.operations.progress(data))
   if path=='/api/work-items/prepare':return self.json(service.operations.prepare_handoff(data))
   if path=='/api/work-items/dispatch':return self.json(service.operations.dispatch(data),202)
   if path=='/api/work-items/refresh':return self.json({'started':service.operations.refresh(force=bool(data.get('force')))},202)
   if path=='/api/desktop-host/reconnect':
    if service.desktop_host:service.desktop_host.connect()
    return self.json({'started':bool(service.desktop_host)},202)
   if path=='/api/tasks':
    r=service.submit(data);return self.json({k:v for k,v in r.items() if k!='context'},202)
   if path=='/api/release-review':return self.json(service.releases.review(data),201)
   if path=='/api/releases/refresh':return self.json({'started':service.releases.refresh()},202)
   if path=='/api/refresh':return self.json({'started':service.sources.refresh()},202)
   if path=='/api/answer':service.answer(data.get('id'),data.get('answer'),data.get('callId'));return self.json({'ok':True})
   if path=='/api/cancel':service.cancel(data.get('id'));return self.json({'ok':True})
   if path=='/api/reconcile':service.reconcile();return self.json({'ok':True})
   return self.json({'error':'Nicht gefunden'},404)
  except (ValueError,KeyError,TypeError) as e:return self.json({'error':str(e)},400)
  except Exception:return self.json({'error':'Dienstfehler. Auftrag im Eingang prüfen; nicht mit neuer Kennung wiederholen.'},503)
 def translate_path(self,path):
  path=unquote(urlsplit(path).path)
  if path in ('/','/index.html') and getattr(self.server,'offline_preview',True) is False:path='/office.html'
  if path.startswith('/assets/gradecrew/') or path.startswith('/shared/gradecrew-design/'):
   candidate=ROOT/path.lstrip('/');allowed=ROOT/('assets/gradecrew' if path.startswith('/assets/') else 'shared/gradecrew-design')
  else:candidate=APP/(path.lstrip('/') or 'index.html');allowed=APP
  resolved=candidate.resolve()
  if not resolved.is_relative_to(allowed.resolve()) or not resolved.is_file():return str(APP/'__not_found__')
  return str(resolved)
 def guess_type(self,path):
  mime=super().guess_type(path)
  return mime+'; charset=utf-8' if mime.startswith('text/') or mime in ['application/json','application/javascript'] else mime
 def end_headers(self):
  self.send_header('Referrer-Policy','no-referrer');self.send_header('Cache-Control','no-store');self.send_header('X-Content-Type-Options','nosniff');self.send_header('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'");super().end_headers()
 def log_message(self,*args):pass

if __name__=='__main__':
 parser=argparse.ArgumentParser();parser.add_argument('--port',type=int);parser.add_argument('--data-dir',type=Path);parser.add_argument('--codex');parser.add_argument('--offline-preview',action='store_true');args=parser.parse_args()
 if args.offline_preview:
  if args.codex or args.port==8796:parser.error('Die isolierte Vorschau verwendet keinen Codex-Anschluss und nicht den aktiven App-Port8796.')
  args.data_dir=preview_data_dir(ROOT,args.data_dir);args.port=8894 if args.port is None else args.port
 else:args.data_dir=args.data_dir or ROOT.parent/'.gradecrew-central';args.port=8796 if args.port is None else args.port
 def run(server):
  server.token=secrets.token_urlsafe(32);server.offline_preview=args.offline_preview;server.service=Service(ROOT,args.data_dir,args.codex,start=not args.offline_preview);server.service.preview=args.offline_preview
  print(f'Firmenzentrale: http://127.0.0.1:{server.server_port}',flush=True)
  try:server.serve_forever()
  except KeyboardInterrupt:pass
  finally:server.service.close()
 if args.offline_preview:
  try:
   with exclusive_preview_server(ROOT,args.data_dir,args.port,Handler) as server:run(server)
  except PreviewStartError as error:raise SystemExit(str(error))
 else:
  args.data_dir.mkdir(parents=True,exist_ok=True);lock=(args.data_dir/'service.lock').open('w')
  try:fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
  except BlockingIOError:raise SystemExit('Für diesen Datenbestand läuft bereits ein Dienst.')
  server=ThreadingHTTPServer(('127.0.0.1',args.port),Handler)
  try:run(server)
  finally:server.server_close()
