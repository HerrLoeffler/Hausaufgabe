"""Headless offline UI smoke test on the hosted runner, no account, browser or project data."""
import tempfile,subprocess,sys,shutil
from pathlib import Path
with tempfile.TemporaryDirectory() as d:
    p=Path(d)/'Labor.html'
    subprocess.run([sys.executable,'tools/oskar-system/ausgabe.py',str(p)],check=True)
    test="""<script>
    window.fetch=async()=>{throw Error('offline')};
    addEventListener('load',()=>{
      try {
        const get=k=>document.getElementById(k)
        const check=(v,why)=>{if(!v)throw Error(why)}
        check(get('bound').textContent.includes('€'),'budget')
        check(get('transfer').disabled,'transfer')
        get('order').click()
        check(get('start').open && get('submitOrder').hidden && get('processId').options.length===13,'order')
        get('start').close()
        get('showTasks').click()
        const tasks=get('tasks'),mode=tasks.querySelector('.tools')
        check(!tasks.hidden&&tasks.querySelectorAll('select option').length===7,'archive')
        tasks.querySelector('.ot-choices button').click()
        const undo=[...tasks.querySelectorAll('button')].find(x=>x.textContent==='Schritt zurück')
        check(undo&&!undo.disabled,'undo');undo.click()
        mode.children[1].click()
        check(tasks.querySelectorAll('select')[0].options.length===10&&tasks.querySelectorAll('select')[1].options.length===20,'workbench')
        check(tasks.querySelectorAll('.gc-raum button').length>0,'interactive')
        get('tryNow').click()
        check(!get('try').hidden && get('trials').childElementCount===7,'test')
        for (const b of get('trials').children){
          b.click()
          check(!get('trialResult').textContent.includes('fehlgeschlagen'),'replay')
        }
        for(const b of get('nav').children){
          b.click()
          check(!get(b.dataset.page).hidden,'tab')
          check(document.documentElement.scrollWidth<=innerWidth,'width-'+b.dataset.page)
        }
        document.body.dataset.tested='passed'
      }catch(e){document.body.dataset.tested=e.message}
    })
    </script>"""
    p.write_text(p.read_text().replace('</head>',test+'</head>'))
    for width in (375,1250):
        proc=subprocess.run([shutil.which('google-chrome') or 'chromium','--headless=new','--disable-background-networking',
                  '--no-first-run','--disable-sync','--disable-extensions','--user-data-dir='+d+'/profile'+str(width),
                  '--window-size='+str(width)+',900','--virtual-time-budget=1500','--dump-dom',p.as_uri()],
                  capture_output=True,text=True,timeout=40)
        if 'data-tested="passed"' not in proc.stdout:
            import re
            kind=re.search(r'<body data-tested="([a-z-]+)"',proc.stdout)
            raise RuntimeError('Browser '+str(width)+' '+(kind.group(1) if kind else 'Start oder Seitenaufruf'))
        print('Browser',width,'Aufgaben, Rücknahme, Navigation, Kostensperre und sieben Gegenproben bestätigt')
