import {paperFieldLimit} from './answer-fields.mjs';
// Versioned public image metadata carries geometry, never an answer or a test ID.
// The digest detects stale edits. It is not an authentication mechanism.
const originalPrefix = 'Originalaufgabe [GC1:';
const originalBindings = new WeakMap();
const originalDescription = q => String(q?.image?.alt || q?.imageAlt || '');
const originalImageSource = q => String(q?.image?.src || q?.imageDataUrl || '');
export function isOriginalImage(q) {
  return originalDescription(q).startsWith(originalPrefix);
}
export function originalAltText(q) {
  return isOriginalImage(q) ? 'Originalaufgabe mit freien Antwortfeldern' : originalDescription(q);
}

function originalTable(q) {
  if (q.type !== 'visual') return null;
  const task = JSON.parse(q.visualTask);
  if (task.format !== 'table') throw Error('Das Original benötigt eine Tabelle.');
  return [task.spec.columns, task.spec.rows.map(row => row.map(c => [c.id, !!c.input, c.input ? '' : c.text]))];
}
async function originalProof(q, data, geometry) {
  if (!['number', 'text', 'visual'].includes(q.type) || q.answerFormat === 'essay' ||
      q.scanMode || q.audioPresentation === 'listening-only' || !q.text ||
      !/^data:image\/(?:png|jpeg|webp);base64,/i.test(data) || data.length > 750000) {
    throw Error('Für diese Aufgabe ist kein Originalbild möglich.');
  }
  const bytes = new TextEncoder().encode(JSON.stringify([
    q.type, q.text, Number(q.points), q.type === 'number' ? q.unit || '' : '', originalTable(q), data, geometry
  ]));
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
  return Array.from(digest.slice(0,16), b => b.toString(16).padStart(2,'0')).join('');
}
function originalGeometry(numbers) {
  if (numbers.length < 7 || numbers.length > 3 + paperFieldLimit * 4 || (numbers.length-3)%4 ||
      !numbers.every(v => Number.isInteger(v) && v >= 0 && v <= 4095)) throw Error('Ungültige Bildmaße.');
  const [width,height,heading] = numbers;
  if (!width || !height || heading>1) throw Error('Ungültige Bildmaße.');
  const fields = [];
  for (let i=3;i<numbers.length;i+=4) {
    const [x,y,w,h] = numbers.slice(i,i+4);
    if (!w || !h || x+w>width || y+h>height) throw Error('Ein Feld liegt außerhalb des Bildes.');
    fields.push({x,y,w,h});
  }
  return {width,height,heading,fields};
}
// Older markers remain byte-identical. Two digits per coordinate fit 28
// fields inside the existing 300-character public image description.
const originalDigits='0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_';
function encodeOriginalGeometry(values){
  if(values.length<=51)return values.map(v=>v.toString(36)).join('.');
  return '~'+values.map(v=>originalDigits[v>>6]+originalDigits[v&63]).join('');
}
function decodeOriginalGeometry(geometry){
  if(!geometry.startsWith('~'))return originalGeometry(geometry.split('.').map(v=>parseInt(v,36)));
  if(geometry.length%2===0)throw Error('Unvollständige Bildmaße.');
  const values=[];
  for(let i=1;i<geometry.length;i+=2){
    values.push(originalDigits.indexOf(geometry[i])*64+originalDigits.indexOf(geometry[i+1]));
  }
  return originalGeometry(values);
}
export async function originalImageAlt(q,crop) {
  const values = [crop.width,crop.height,Number(!!crop.includesHeading),
    ...crop.fields.flatMap(f => [f.x,f.y,f.w,f.h])];
  originalGeometry(values);
  const geometry = encodeOriginalGeometry(values);
  const marker = originalPrefix + geometry + ':' + await originalProof(q,crop.imageDataUrl,geometry) + ']';
  if (marker.length>300) throw Error('Für diese Aufgabe sind zu viele Originalfelder hinterlegt.');
  return marker;
}

function originalControls(section,q) {
  if (q.type==='text') {
    const grid=section.querySelector('.gc-answer-fields');
    if(grid)return grid.hidden ? [] : [...grid.querySelectorAll('textarea'),...section.querySelectorAll('.gc-working-note textarea')];
    const simple=section.querySelector('textarea[name],input[type="text"][name]');
    return simple ? [simple] : [];
  }
  if (q.type==='visual') return [
    ...section.querySelectorAll('.gc-visual input[data-table]'),
    ...section.querySelectorAll('.gc-working-note textarea')
  ];
  const number=section.querySelector('.numberStudentInput') ||
    section.querySelector('input[inputmode="decimal"]');
  return number ? [number] : [];
}

function originalRules(doc) {
  if (doc.querySelector('style[data-gc-original-sheet]')) return;
  const style=doc.createElement('style'); style.dataset.gcOriginalSheet='';
  style.textContent=`
    .gc-original-window{width:100%;box-sizing:border-box;max-width:100%;min-width:0;contain:inline-size;overflow:auto;overscroll-behavior-inline:contain;padding:2px}
    :is(.secureQuestion,.studentQuestion):has(.gc-original-switch){min-width:0;max-width:100%;box-sizing:border-box}
    .gc-original-zoom{min-height:44px;margin-block:0 6px;white-space:normal;cursor:pointer}
    .gc-original-zoom[hidden]{display:none!important}
    /* The hidden text of display:contents labels can still create an
       anonymous line box. Bind percentages to the image, never this line. */
    .gc-original-stage{position:relative;display:block;width:100%;min-height:0!important;margin-inline:auto;isolation:isolate;line-height:0!important;font-size:0!important;contain:size;container-type:inline-size}
    .gc-original-stage>figure{position:absolute!important;inset:0!important;height:100%!important;display:block!important;line-height:0!important;margin:0!important;border:none!important;padding:0!important;width:100%!important;max-width:none!important;max-height:none!important}
    .gc-original-stage>figure img{display:block!important;width:100%!important;height:auto!important;max-width:none!important;max-height:none!important;object-fit:contain!important;margin:0!important;border:none!important;padding:0!important;border-radius:0!important}
    .gc-original-stage .gc-original-path{display:contents!important;font-size:0!important;line-height:0!important;visibility:hidden!important}
    .gc-original-stage .gc-original-path>:not(.gc-original-path,.gc-original-input){display:none!important}
    .gc-original-stage .gc-original-input{
      display:block!important;visibility:visible!important;position:absolute!important;z-index:1!important;box-sizing:border-box!important;
      margin:0!important;min-height:0!important;min-width:0!important;max-height:none!important;max-width:none!important;
      padding:0 min(.45cqw,5px)!important;border:1px solid #3264ad70!important;border-radius:3px!important;
      color:#133461!important;background:rgba(224,240,255,.5)!important;box-shadow:none!important;
      font:500 16px/1.06 system-ui,sans-serif!important;resize:none!important;overflow:auto!important
    }
    /* Fit small printed rows in the optional whole-image view only. Both
       the normal stacked input and the enlarged original keep 16px type. */
    html body .gc-original-window .gc-original-stage .gc-original-input{
      font-size:min(16px,3.1cqw,var(--gc-line-fit,16px))!important;transition:none!important
    }
    .gc-original-stage .gc-original-input:focus{z-index:2!important;background:#fff!important;outline:2px solid #2357b7!important;outline-offset:0!important}
    .gc-original-header{position:absolute!important;clip-path:inset(50%)!important;width:1px!important;height:1px!important;overflow:hidden!important;white-space:nowrap!important}
    .gc-original-switch{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:8px 0}
    .gc-original-switch[hidden]{display:none!important}
    .gc-original-switch button{cursor:pointer;min-height:44px;white-space:normal}
  `;
  doc.head.append(style);
}

// Retain each native input, its events, visual controller, label and math toolbar.
// Moving the top-level answer containers together keeps delegated handlers intact.
export async function readOriginalCrop(q){
  if(!isOriginalImage(q))return null;
  const marker=originalDescription(q),data=originalImageSource(q);
  const match=/^([0-9a-z.]+|~[0-9A-Za-z_-]+):([0-9a-f]{32})\]$/.exec(marker.slice(originalPrefix.length));
  if(!match||marker.length>300)return null;
  try{
    const frame=decodeOriginalGeometry(match[1]);
    if(await originalProof(q,data,match[1])!==match[2])return null;
    return {...frame,includesHeading:!!frame.heading,imageDataUrl:data};
  }catch{return null;}
}

export async function mountOriginalView(section,q) {
  if (!section || !isOriginalImage(q)) return false;
  const doc=section.ownerDocument, win=doc.defaultView;
  const image=section.querySelector('figure.studentQuestionImage img, img.secureQuestionImage');
  const figure=image?.closest('figure');
  if (!figure || !win) return false;
  originalBindings.get(section)?.dispose();
  figure.hidden=true;
  image.alt=originalAltText(q);
  const binding={dispose(){}};
  originalBindings.set(section,binding);
  const current=()=>originalBindings.get(section)===binding;
  const marker=originalDescription(q);
  const data=originalImageSource(q);
  let frame;
  try {
    const match=/^([0-9a-z.]+|~[0-9A-Za-z_-]+):([0-9a-f]{32})\]$/.exec(marker.slice(originalPrefix.length));
    if (!match || marker.length>300 || image.getAttribute('src')!==data) return false;
    frame=decodeOriginalGeometry(match[1]);
    if (await originalProof(q,data,match[1])!==match[2] || !current()) return false;
    if (typeof image.decode==='function') await image.decode();
    if (!current() || image.getAttribute('src')!==data || originalDescription(q)!==marker ||
        image.naturalWidth!==frame.width || image.naturalHeight!==frame.height) return false;
  } catch { return false; }
  originalRules(doc);
  figure.hidden=false;
  const heading=section.querySelector('h2,h3');
  const bar=doc.createElement('div');bar.className='gc-original-switch';
  const toggle=doc.createElement('button');toggle.type='button';toggle.className='button secondary';
  bar.append(toggle);
  const note=section.querySelector('.gc-working-note');
  if (note) {
    const copy=doc.createElement('small');
    copy.textContent='Die freiwillige Nebenrechnung wird nicht gespeichert oder abgegeben.';
    bar.append(copy);
  }
  figure.before(bar);
  const viewport=doc.createElement('div');viewport.className='gc-original-window';
  const stage=doc.createElement('div');stage.className='gc-original-stage';
  stage.style.aspectRatio=frame.width+' / '+frame.height;
  viewport.append(stage);
  const minWidth=Math.min(1600,Math.ceil(Math.max(420,...frame.fields.map(f=>24*frame.width/f.h))));
  const natural=Math.max(minWidth,Math.min(1150,frame.width));
  const zoom=doc.createElement('button');zoom.type='button';zoom.className='button secondary gc-original-zoom';
  let choice=null,active=null,expanded=false;
  function fit(){
    const available=viewport.clientWidth-4;
    const target=Math.min(1800,Math.max(minWidth,Math.round(available*1.65)));
    if(zoom.hidden!==(available>=natural))zoom.hidden=available>=natural;
    if(zoom.hidden)expanded=false;
    const label=expanded?'Ganze Aufgabe anzeigen':'Aufgabe vergrößern';
    if(zoom.textContent!==label)zoom.textContent=label;
    zoom.setAttribute('aria-pressed',String(expanded));
    stage.style.minWidth=expanded?target+'px':'0px';
    stage.style.maxWidth=(expanded?Math.max(target,natural):natural)+'px';
    if(!expanded&&viewport.scrollLeft)viewport.scrollLeft=0;
  }
  zoom.addEventListener('click',()=>{expanded=!expanded;fit();});
  function revert() {
    if (!active) return;
    for (const [input,attrs] of active.controls) {
      input.classList.remove('gc-original-input');
      for (const [key,value,priority] of attrs) {
        if (value) input.style.setProperty(key,value,priority);
        else input.style.removeProperty(key);
      }
    }
    for(const node of active.paths) node.classList.remove('gc-original-path');
    for (const [root,anchor] of active.anchors) {
      // A replacement renderer may already have discarded its old board.
      if (root.parentNode===stage && anchor.parentNode) anchor.replaceWith(root);
      else anchor.remove();
    }
    figure.hidden=false;
    viewport.remove();zoom.remove();expanded=false;
    active=null;
  }
  function draw() {
    if (!current()) return;
    const inputs=originalControls(section,q);
    const valid=inputs.length===frame.fields.length && inputs.every(input=>section.contains(input));
    const show=valid && (choice ?? (section.clientWidth>=Math.max(560,minWidth)));
    // The full image includes its title even with the fields underneath.
    // Preserve the text alternative but avoid a duplicate, flattened prompt
    // (especially multi-column diagrams) above the printed question.
    if(frame.heading)heading?.classList.toggle('gc-original-header',valid);
    if (bar.hidden===valid) bar.hidden=!valid;
    const caption=show?'Eingabefelder untereinander':'Im Original bearbeiten';
    if(toggle.textContent!==caption)toggle.textContent=caption;
    if (!show) {revert();return;}
    if (active && inputs.every((input,i)=>active.controls[i][0]===input)) {fit();return;}
    revert();
    const paths=new Set(), roots=new Set([figure]);
    for (const input of inputs) {
      let node=input;
      while (node.parentElement!==section) {
        node=node.parentElement;
        if (!node) return;
        paths.add(node);
      }
      roots.add(node);
    }
    const anchors=[...roots].map(root=>{
      const anchor=doc.createComment('Original');root.before(anchor);return [root,anchor];
    });
    const controls=inputs.map((input,i)=>{
      const f=frame.fields[i];
      const rect={left:f.x/frame.width,top:f.y/frame.height,width:f.w/frame.width,height:f.h/frame.height};
      const saved=[...Object.keys(rect),'--gc-line-fit'].map(key=>[key,input.style.getPropertyValue(key),input.style.getPropertyPriority(key)]);
      for (const [key,ratio] of Object.entries(rect)) input.style.setProperty(key,(100*ratio)+'%','important');
      input.style.setProperty('--gc-line-fit','max(5px,calc('+85*f.h/frame.width+'cqw - 2px))');
      input.classList.add('gc-original-input');
      return [input,saved];
    });
    for (const node of paths) node.classList.add('gc-original-path');
    active={anchors,paths,controls};
    bar.after(zoom,viewport);
    stage.append(...roots);
    figure.hidden=false;
    fit();
  }
  toggle.addEventListener('click',()=>{choice=!active;draw();});
  const resize=win.ResizeObserver ? new win.ResizeObserver(draw) : null;
  resize?.observe(section);
  const changes=new win.MutationObserver(draw);
  changes.observe(section,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']});
  binding.dispose=()=>{changes.disconnect();resize?.disconnect();revert();heading?.classList.remove('gc-original-header');bar.remove();};
  draw();
  return true;
}
