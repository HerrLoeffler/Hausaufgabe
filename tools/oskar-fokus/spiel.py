"""One self-contained, synthetic teacher preview. Only Docker sees the model source."""
from base64 import b64encode
from hashlib import sha256
from html import escape
import json

import probe


def _states(image, code, seed):
    if not probe._valid_seed(seed):
        return None
    # Breadth-first numbering makes every transition point to a later batch.
    queue = [()]
    nodes = []
    while len(nodes) < len(queue):
        batch = queue[len(nodes):len(nodes) + 400]
        rows = probe._batch(image, code, [probe._request(seed, p) for p in batch])
        if type(rows) is not list or len(rows) != len(batch):
            return None
        for path, row in zip(batch, rows):
            view = probe._screen(row)
            if not view:
                return None
            size = len(view['choices'])
            if size:
                if len(path) >= 6 or len(queue) + size > 3500:
                    return None
                view['first'] = len(queue)
                queue.extend(path + (n,) for n in range(size))
            elif len(path) < 2:
                return None
            else:
                view['score'] = row['score']
            nodes.append(view)
    return nodes


_SCRIPT = """
'use strict';
const byId=id=>document.getElementById(id);
const states=JSON.parse(byId('data').textContent);
byId('data').remove();
const path=[0];
function draw(moveFocus) {
  const pos=path.length-1, index=path[pos], current=states[index], done=!current.choices.length;
  byId('undo').disabled=byId('restart').disabled=!pos;
  byId('step').textContent=done?'Versuch beendet':'Schritt '+(pos+1);
  byId('prompt').textContent=current.prompt;
  byId('material').textContent=current.material;
  const panel=byId('options');
  panel.replaceChildren();
  current.choices.forEach((text,i)=>{
    const button=document.createElement('button');
    button.type='button';
    button.textContent=text;
    button.addEventListener('click',()=>{
      if(path[path.length-1]!==index)return;
      path.push(current.first+i);
      draw(true);
    });
    panel.append(button);
  });
  const result=byId('result');
  result.hidden=!done;
  result.textContent=done?'Simulierte Bewertung · '+current.score+' von 2 Punkten. Keine Note.':'';
  byId('history').hidden=!pos;
  byId('list').replaceChildren();
  for(let i=1;i<=pos;i++){
    const prev=states[path[i-1]];
    const li=document.createElement('li');
    li.textContent=prev.choices[path[i]-prev.first];
    byId('list').append(li);
  }
  if(moveFocus)byId('prompt').focus();
}
byId('undo').addEventListener('click',()=>{if(path.length>1){path.pop();draw(true);}});
byId('restart').addEventListener('click',()=>{path.length=1;draw(true);});
draw(false);
"""
_STYLE = """
*{box-sizing:border-box}
body{margin:0 auto;width:min(94%,760px);color:#133640;background:#edf4f5;font:17px/1.53 system-ui,sans-serif;overflow-wrap:anywhere}
header,footer,.controls{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:.6rem;padding:1.2rem 0}
header{color:#275961}header b{font-size:1.08rem}
main{background:white;border-radius:20px;overflow:hidden}
.heading,.content{padding:clamp(18px,4vw,36px)}
.heading{background:#143f49;color:white}
h1,h2,p{margin:0}h1{font-size:clamp(1.5rem,4vw,2.2rem);line-height:1.2;letter-spacing:-.03em}
h2{font-size:clamp(1.18rem,3vw,1.48rem);line-height:1.3}
#step{color:#126861;font-weight:650;margin-bottom:.5rem}
#material{background:#ebf6f4;border-left:5px solid #19766f;padding:1rem;margin:1.1rem 0}
#prompt,#material,button,li{white-space:pre-line}
#options{display:grid;gap:10px}
button{color:#073a41;cursor:pointer;background:white;text-align:left;border:1px solid #87a7ae;border-radius:10px;min-height:48px;padding:.75rem 1rem;font:inherit;font-weight:570;overflow-wrap:anywhere;touch-action:manipulation}
button:hover:enabled{background:#e5f4f3;border-color:#1b7772}
button:active:enabled{background:#c9ebe5}
button:disabled{opacity:.55;cursor:default}
button:focus-visible,summary:focus-visible,h2:focus-visible{outline:3px solid #b5490b;outline-offset:3px}
#result{color:#0f4e42;background:#cfede2;padding:1rem;font-weight:620;border-radius:10px}
.controls{padding-bottom:0}.controls button{font-size:.96rem;padding:.65rem .8rem;background:#f2f6f7;border:0}
details{margin-top:1.2rem;border-top:1px solid #b4cbd0}
summary{font-weight:600;cursor:pointer;padding-top:.85rem;min-height:46px}
ol{margin-bottom:0;padding-left:1.3rem}
footer{color:#3c5a62;font-size:.95rem}
@media(max-width:480px){body{font-size:16px}.controls button{padding-inline:.6rem}.controls{gap:.3rem}}
"""


def _digest(content):
    return b64encode(sha256(content.encode('utf-8')).digest()).decode('ascii')


def build(image, code, seed, title):
    """Export a complete, bounded play tree, never a partial demonstration."""
    try:
        if not probe._text(title):
            return None
        nodes = _states(image, code, seed)
        if not nodes:
            return None
        raw = escape(json.dumps(nodes, ensure_ascii=False, separators=(',', ':')), quote=False)
        if len(raw.encode('utf-8')) > 6_000_000:
            return None
        policy = ("default-src 'none'; base-uri 'none'; form-action 'none'; "
                  "script-src 'sha256-" + _digest(_SCRIPT) + "'; "
                  "style-src 'sha256-" + _digest(_STYLE) + "'")
        return ''.join(('''<!doctype html><html lang="de"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="''', policy, '''">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Oskars Aufgabenlabor · Ausprobieren</title><style>''', _STYLE, '''</style></head>
<body><header><b>GradeCrew · Oskars Aufgabenlabor</b><span>Isolierte Vorschau</span></header>
<main><div class="heading"><h1>''', escape(title), '''</h1></div>
<div class="content">
<noscript>Öffne diese Datei im Browser mit aktiviertem JavaScript, um den Versuch auszuprobieren.</noscript>
<p id="step" aria-live="polite"></p><h2 id="prompt" tabindex="-1" aria-describedby="material"></h2>
<p id="material"></p><div id="options" role="group" aria-labelledby="prompt"></div>
<p id="result" role="status" hidden></p>
<div class="controls"><button type="button" id="undo" disabled>Rückgängig</button>
<button type="button" id="restart" disabled>Von vorn</button></div>
<details id="history" hidden><summary>Meine Schritte</summary><ol id="list"></ol></details>
</div></main>
<footer><span>Ein Testbeispiel für Lehrkräfte. Die fachliche Abnahme steht aus.
Die Auswahl bleibt auf diesem Gerät und wird beim Neuladen verworfen.</span></footer>
<div id="data" hidden>''', raw, '''</div><script>''', _SCRIPT, '''</script></body></html>'''))
    except probe._ERRORS:
        return None
