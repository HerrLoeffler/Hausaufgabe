"""Responsive acceptance for the loopback HTTP app, on a fresh GitHub-hosted Ubuntu runner."""
import base64, json, os, shutil, socket, subprocess, sys, tempfile, threading, time, unittest, urllib.request
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'tools'))
import serve_firmenzentrale as srv
from build_firmenzentrale_file import build as build_portable
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from functools import partial


@unittest.skipUnless(os.getenv('GITHUB_ACTIONS')=='true' and sys.platform=='linux','isolated Linux CI only')
class DesktopContract(unittest.TestCase):
 def test_desk_service_in_chrome(self):
  with tempfile.TemporaryDirectory() as tmp:
   root=Path(tmp)
   binary=shutil.which('chromedriver')
   self.assertTrue(binary,'ChromeDriver required on hosted Linux')
   service=srv.Service(ROOT,root/'store',start=False)
   self.addCleanup(service.close)
   service.preview=True
   http=srv.ThreadingHTTPServer(('127.0.0.1',0),srv.Handler)
   self.addCleanup(http.server_close)
   http.token='synthetic-ci-test'
   http.service=service
   http.offline_preview=True
   threading.Thread(target=http.serve_forever,daemon=True).start()
   self.addCleanup(http.shutdown)
   with socket.socket() as sock:
    sock.bind(('127.0.0.1',0));port=sock.getsockname()[1]
   driver=subprocess.Popen([binary,'--port='+str(port)],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
   self.addCleanup(driver.wait,10);self.addCleanup(driver.terminate)
   driver_url='http://127.0.0.1:'+str(port)
   def call(path,payload=None,method=None):
    req=urllib.request.Request(driver_url+path,data=None if payload is None else json.dumps(payload).encode(),headers={'Content-Type':'application/json'},method=method)
    with urllib.request.urlopen(req,timeout=22) as r:return json.load(r)['value']
   def wait(predicate):
    for attempt in range(100):
     try:
      found=predicate()
      if found:return found
     except OSError:pass
     time.sleep(.08)
    self.fail('UI readiness timeout '+str(predicate))
   wait(lambda:call('/status')['ready'])
   def session(width):
    payload={'browserName':'chrome','goog:chromeOptions':{'args':['--headless','--disable-background-networking','--disable-dev-shm-usage','--no-first-run'],'mobileEmulation':{'deviceMetrics':{'width':width,'height':1000,'pixelRatio':1,'mobile':width<1024}}}}
    created=call('/session',{'capabilities':{'alwaysMatch':payload}})
    return '/session/'+created['sessionId']
   def js(source,*params):return call(prefix+'/execute/sync',{'script':source,'args':list(params)})
   def check_layout(name):
    result=js('return [innerWidth,document.documentElement.scrollWidth,Array.from(document.querySelectorAll(".gc-desk button,.gc-desk a,.gc-desk input")).filter(e=>e.clientWidth>0&&e.getBoundingClientRect().right>innerWidth+2).map(e=>e.textContent.slice(0,30))]')
    print('DESK',name,result,flush=True)
    self.assertLessEqual(result[1],result[0]+1)
    self.assertFalse(result[2])
   def click(selector):
    wait(lambda:js('const e=document.querySelector(arguments[0]);if(e&&!e.disabled){e.click();return true}return false',selector))
   def ready():return js('return document.querySelectorAll(".gc-record").length>=20')
   def shot(name):
    folder=Path(os.environ['RUNNER_TEMP'])/'desk-layout'
    folder.mkdir(exist_ok=True)
    (folder/(name+'.png')).write_bytes(base64.b64decode(call(prefix+'/screenshot')))
   origin='http://127.0.0.1:'+str(http.server_port)
   for width in [320,390,820,1440]:
    prefix=session(width)
    call(prefix+'/url',{'url':origin+'/#/heute'})
    wait(ready)
    self.assertEqual(js('return innerWidth'),width)
    check_layout('overview')
    shot('desk-'+str(width))
    click('.gc-record button')
    check_layout('detail')
    click('dialog [data-act="brief"]')
    check_layout('brief')
    self.assertTrue(js("return document.querySelector('#gc-brief').value.includes('Nächster Schritt')"))
    self.assertFalse(js('return !!document.querySelector("[data-act=stage-brief]")'))
    click('dialog [data-act="cancel"]')
    click('dialog [data-act="plan"]')
    check_layout('plan')
    click('dialog [data-act="close"]')
    for route in ['projects','blocked','tests','inquiries','ops','areas','cost','release','changes','needs','sources','journal','overview']:
     js('location.hash="/heute/"+arguments[0]',route)
     wait(lambda:js('return document.querySelector(".gc-desk a[aria-current]")?.getAttribute("href")==="#/heute/"+(arguments[0]==="projects"?"overview":arguments[0])',route))
     check_layout(route)
    if width!=1440:call(prefix,None,'DELETE')
   self.addCleanup(call,prefix,None,'DELETE')
   click('.gc-sections a[href$="/needs"]')
   wait(lambda:js('return document.querySelectorAll(".gc-record").length===2'))
   click('.gc-record button')
   click('dialog [data-act="answer"]')
   js("""document.querySelector('[name=message]').value='Nur CI';
   document.querySelector('[name=reason]').value='Synthetischer Vorgang';
   document.querySelector('.gc-dialog form').requestSubmit()""")
   wait(lambda:js('return document.querySelector("dialog")?.textContent.includes("Nur CI")'))
   call(prefix+'/refresh',{})
   wait(lambda:js('return document.querySelectorAll(".gc-record").length===1'))
   self.assertEqual(js('return document.querySelectorAll(".gc-record").length'),1)
   click('[data-act="create"]')
   js("""const form=document.querySelector('.gc-dialog form');
   for(const k of ['title','responsible','scope','next'])form.elements[k].value='QA '+k;
   form.elements.steps.value='Erster Schritt\\nZweiter Schritt';form.requestSubmit()""")
   wait(lambda:js('return document.querySelectorAll(".gc-dialog .gc-step").length===2'))
   self.assertFalse(service.store.list());self.assertIsNone(service.rpc)
   print('DESK saved and reloaded local response, created two-step plan; no provider',flush=True)


   # Exercise the actual exported page and its restrictive inline hashes on a
   # different loopback origin. The temporary server holds only this test file.
   public=root/'page';public.mkdir()
   build_portable(public/'index.html')
   website=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(public)))
   self.addCleanup(website.server_close)
   threading.Thread(target=website.serve_forever,daemon=True).start()
   self.addCleanup(website.shutdown)
   call(prefix+'/url',{'url':'http://127.0.0.1:'+str(website.server_port)+'/'})
   wait(ready)
   check_layout('export')
   self.assertEqual(js('return document.querySelectorAll(".gc-record").length'),24)
   self.assertEqual(js('return getComputedStyle(document.querySelector(".gc-sheet table")).display'),'table')
   click('.gc-notices')
   click('.gc-alert [data-act="seen"]')
   wait(lambda:js('return !document.querySelector(".gc-alert [data-act=seen]")'))
   click('.gc-sections a[href$="/overview"]')
   wait(ready)
   click('.gc-record button')
   click('dialog [data-act="raise"]')
   js("document.querySelector('dialog [name=message]').value='Nur Browser-Test';document.querySelector('dialog form').requestSubmit()")
   wait(lambda:js('return document.querySelector("dialog")?.textContent.includes("Nur Browser-Test")'))
   click('dialog [data-act="close"]')
   click('.gc-notices')
   wait(lambda:js('return !!document.querySelector(".gc-alert.critical")'))
   call(prefix+'/refresh',{})
   wait(lambda:js('return !!document.querySelector(".gc-alert.critical")'))
   self.assertIn('Nur Browser-Test',js('return document.querySelector(".gc-alert.critical").textContent'))
   self.assertIn('Gesehen',js('return document.querySelector(".gc-alert.hold").textContent'))
   click('.gc-alert.critical [data-act="detail"]')
   click('dialog [data-act="resolve"]')
   js("document.querySelector('dialog [name=message]').value='Geklärt';document.querySelector('dialog form').requestSubmit()")
   wait(lambda:js('return !document.querySelector(".gc-alert.critical")'))
   click('dialog [data-act="close"]')
   click('[data-act="report"]')
   self.assertIn('GradeCrew',js('return document.querySelector(".gc-dialog pre").textContent'))
   print('DESK export: styles, incident, reload, acknowledgement, resolution and report passed',flush=True)
