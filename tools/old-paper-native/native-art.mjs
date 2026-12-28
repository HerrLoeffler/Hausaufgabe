// Independent GradeCrew drawings. The renderer accepts only motif and colour
// identifiers. It cannot consume the pixels, text, URL or bytes of a PDF.
export const nativeArtList=[
  ['','Ohne Bild'],['bike','Fahrrad'],['bikes','Zwei Fahrräder'],['helmet','Fahrradhelm'],
  ['pack','Rucksack'],['calculator','Taschenrechner'],['audio','Kopfhörer'],['lock','Fahrradschloss'],
  ['pump','Luftpumpe'],['book','Schulheft'],['pens','Buntstifte'],['ruler','Lineal'],['file','Ordner']
];
export const nativeColours=[['teal','Petrol','#0b827b','#b8e4d7'],['blue','Blau','#3462bc','#cadcfb'],
  ['plum','Violett','#7d53a6','#e4d3f0'],['red','Ziegelrot','#c24b31','#fbd3c0']];
export function guessNativeArt(prompt){
  const s=String(prompt||'');
  if(/\b(?:Fahrrad)?helm(?:s|e|en)?\b/iu.test(s))return 'helmet';
  if(/\b(?:Fahrrad)?schloss\b/iu.test(s))return 'lock';
  if(/\b(?:Fahrrad|Luft)pumpe\b/iu.test(s))return 'pump';
  if(/\b(?:Fahrräder|Räder|Fahrradangebote)\b|(?:Fahrrad|Radl)\s+A\b[\s\S]*\bB\b/iu.test(s))return 'bikes';
  for(const [key,re] of [
    ['bike',/\b(?:(?:Fahr|Renn|Lasten|Trekking)?rad(?:es|s)?|Radl|Bicycle|Mountainbike|E-Bike|Citybike)\b/iu],
    ['pack',/\b(?:Schul)?(?:rucks[aä]ck\p{L}*|ranzen)\b/iu],['calculator',/\bTaschenrechner\p{L}*\b/iu],
    ['audio',/\bKopfhörer\p{L}*\b/iu],['pens',/\b(?:Bunt|Blei|Filz)?stift\p{L}*\b/iu],
    ['ruler',/\bLineal\p{L}*\b/iu],['book',/\b(?:Schul|Rechen)?heft\p{L}{0,2}\b/iu],['file',/\bOrdner\p{L}*\b/iu]
  ])if(re.test(s))return key;
  return '';
}

export function nativeIllustration(doc,motif,colour='teal',neutral=false){
  if(!motif)return {};
  const label=nativeArtList.find(([id])=>id===motif)?.[1];
  const palette=nativeColours.find(([key])=>key===colour);
  if(!label||!palette)throw Error('Bitte das Motiv und die Farbe prüfen.');
  const [,tone,ink,soft]=palette;
  const canvas=doc.createElement('canvas'),double=motif==='bikes';
  const w=double?570:300,h=172;
  canvas.width=w*2;canvas.height=h*2;
  const c=canvas.getContext('2d',{alpha:false});
  if(!c)throw Error('Die Zeichnung ist nicht verfügbar. Wähle „Ohne Bild“.');
  const dark='#1b3544',warm='#f6ad39',white='#ffffff',shade='#e5edf0';
  c.scale(2,2);
  c.fillStyle=white;c.fillRect(0,0,w,h);c.lineJoin='round';c.lineCap='round';
  function paint(fill,line,n){
    if(fill){c.fillStyle=fill;c.fill();}
    if(line){c.lineWidth=n;c.strokeStyle=line;c.stroke();}
  }
  function dot(x,y,r,fill,line=dark,n=3){c.beginPath();c.arc(x,y,r,0,Math.PI*2);paint(fill,line,n);}
  function rect(x,y,width,height,r,fill,line=dark,n=3){
    c.beginPath();c.roundRect(x,y,width,height,r);paint(fill,line,n);
  }
  function path(d,fill=null,line=dark,n=3){
    const p=new Path2D(d);
    if(fill){c.fillStyle=fill;c.fill(p);}
    if(line){c.lineWidth=n;c.strokeStyle=line;c.stroke(p);}
  }
  function stroke(points,line=dark,n=3){
    c.beginPath();c.moveTo(...points[0]);points.slice(1).forEach(p=>c.lineTo(...p));paint(null,line,n);
  }
  function floor(x,y,width){
    c.beginPath();c.ellipse(x,y,width,5,0,0,Math.PI*2);paint(shade);
  }
  function bike(frame,light,cargo=false){
    floor(149,149,122);
    for(const x of [70,225]){
      dot(x,107,39,white,dark,7);dot(x,107,33,null,'#acbdc6',1.8);
      for(let j=0;j<12;j++){
        const a=j*Math.PI/6;
        stroke([[x,107],[x+33*Math.cos(a),107+33*Math.sin(a)]],'#b4c6cf',1.15);
      }
    }
    const a=[[70,107],[111,57],[134,108],[70,107]];
    const b=cargo?[[111,57],[198,43],[134,108]]:[[120,77],[199,53],[134,108]];
    for(const [line,n] of [[dark,8],[frame,5.5]]){
      stroke(a,line,n);stroke(b,line,n);stroke([[194,32],[225,107]],line,n);
    }
    path('M194 32 L187 20 L208 17',null,dark,5);path('M205 17 L214 16',null,frame,7);
    path('M104 39 L112 59',null,dark,5);
    path('M88 33 Q87 31 94 31 L117 33 Q126 34 119 40 L99 41 Q88 41 88 33Z',dark,dark,2);
    if(!cargo){
      path('M38 81 Q67 43 105 82 M194 78 Q217 52 251 69',null,frame,4);
      path('M209 33 L246 33 L240 51 L216 51 Z',light,dark,3);
      path('M218 34 L222 50 M231 34 L231 50',null,frame,2);
      path('M44 57 L96 57 L72 106 M55 57 L69 106',null,dark,2.5);
    }else{
      path('M132 62 L171 55 L142 85 Z',light,frame,2);
      path('M189 30 L178 32',null,dark,4);
      path('M140 69 L147 63',null,white,3);
    }
    for(const x of [70,225])dot(x,107,4.2,frame,dark,2);
    dot(134,108,11,light,dark,3);dot(134,108,2.5,dark,null);
    stroke([[126,94],[134,108],[144,122]],dark,3);stroke([[139,122],[151,122]],dark,4);
    stroke([[119,94],[129,94]],dark,4);dot(203,30,4.5,warm,dark,2);
  }
  if(motif==='bike')bike(ink,soft);
  else if(double){
    for(let i=0;i<2;i++){
      c.save();c.translate(i*276+3,0);
      const side=i&&colour==='red'?'#0c8478':i?'#cb593b':ink;
      bike(side,i?'#fce4c7':soft,i>0);
      dot(39,26,15,side,null);c.fillStyle=white;c.font='bold 18px Arial, sans-serif';
      c.textAlign='center';c.fillText(i?'B':'A',39,32);c.restore();
    }
  }else if(motif==='helmet'){
    floor(149,151,82);
    path('M95 88 Q106 126 148 140 Q166 134 194 82 M147 140 L130 91',null,dark,6);
    path('M70 87 C68 20 154 3 202 46 Q222 63 229 84 L239 92 L188 94 L147 91 Q112 92 87 108 L77 104Z',ink,dark,4);
    path('M77 81 C95 55 138 43 170 46 L191 61 C149 54 100 71 77 91Z',soft,null);
    path('M93 56 Q116 32 148 34 M130 78 Q151 69 168 71 M180 51 L195 65',null,dark,7);
    path('M87 104 Q124 82 206 90',null,dark,5);rect(132,127,21,13,4,warm,dark,3);
  }else if(motif==='pack'){
    floor(151,153,67);
    rect(130,16,40,30,13,white,dark,6);rect(89,59,122,84,17,soft,dark,4);
    rect(100,30,100,119,24,ink,dark,4);rect(114,83,72,54,13,soft,dark,3);
    path('M112 68 Q139 44 188 63 M117 102 L183 102',null,dark,3);
    rect(143,43,16,11,3,warm,dark,2);rect(167,101,6,14,2,warm,dark,2);
    path('M92 121 L99 121 M202 121 L209 121',null,dark,3);
  }else if(motif==='calculator'){
    floor(152,153,61);c.save();c.translate(150,83);c.rotate(-.11);
    rect(-48,-68,96,134,13,ink,dark,4);rect(-37,-54,74,31,5,'#e7f2ce',dark,3);
    path('M-29 -44 L-12 -44',null,white,4);
    for(let y=0;y<4;y++)for(let x=0;x<4;x++)rect(-36+x*19,-10+y*17,15,12,3,x===3?warm:white,dark,1.8);
    c.restore();
  }else if(motif==='audio'){
    floor(150,151,82);
    path('M84 95 C76 -4 224 -4 216 95',null,dark,17);path('M84 95 C76 -4 224 -4 216 95',null,soft,9);
    for(const i of [-1,1]){
      c.save();c.translate(150+55*i,108);c.rotate(i*.28);
      rect(-22,-29,44,58,18,ink,dark,4);rect(-13*i-9,-34,19,68,9,soft,dark,4);
      stroke([[10*i,-12],[10*i,12]],white,3);c.restore();
    }
  }else if(motif==='lock'){
    floor(150,151,60);
    path('M116 81 L116 53 C116 10 184 10 184 53 L184 81',null,dark,19);
    path('M116 80 L116 53 C116 10 184 10 184 53 L184 81',null,'#b4c8d1',11);
    rect(97,70,106,76,15,ink,dark,4);dot(150,105,19,soft,dark,3);
    dot(150,100,5,dark);path('M150 103 L150 115',null,dark,6);
  }else if(motif==='pump'){
    floor(153,153,73);path('M139 60 L139 22 M106 22 L172 22 M104 145 L175 145',null,dark,8);
    rect(125,52,28,90,7,ink,dark,4);
    path('M153 131 C190 133 165 44 205 68 C221 80 192 100 207 113',null,dark,5);
    rect(197,110,21,10,3,warm,dark,2);dot(139,72,10,soft,dark,2);stroke([[139,72],[143,68]],dark,2);
  }else if(motif==='book'||motif==='file'){
    floor(153,154,75);c.save();c.translate(150,84);c.rotate(-.12);
    rect(-51,-65,104,134,6,ink,dark,3);rect(-50,-64,108,126,6,white,dark,3);
    rect(-56,-70,106,126,6,ink,dark,4);
    if(motif==='file'){rect(-41,-53,33,88,4,white,dark,2);dot(-25,13,9,soft,dark,3);}
    else{
      rect(-34,-47,64,39,4,soft,dark,2);path('M-23 -34 H16 M-23 -24 H7',null,dark,2);
      for(let j=0;j<8;j++)stroke([[-63,-55+14*j],[-48,-55+14*j]],dark,3);
    }
    c.restore();
  }else if(motif==='pens'){
    floor(150,152,76);
    [ink,'#dd6650',warm,'#5674ba'].forEach((col,i)=>{
      c.save();c.translate(111+i*27,91);c.rotate((i-1.5)*.11);
      rect(-10,-39,20,91,3,col,dark,3);path('M-10 -39 L0 -66 L10 -39 Z','#f6d5aa',dark,3);
      path('M-4 -57 L0 -66 L4 -57 Z',dark,dark,2);path('M-4 -30 V37',null,white,2);c.restore();
    });
  }else if(motif==='ruler'){
    floor(152,149,105);c.translate(150,82);c.rotate(-.32);
    rect(-116,-28,232,56,6,soft,dark,4);dot(95,8,7,white,dark,3);
    for(let i=0;i<=40;i++)stroke([[-100+5*i,-25],[-100+5*i,i%5?-15:-5]],ink,2);
  }
  const imageDataUrl=canvas.toDataURL('image/png');canvas.width=canvas.height=0;
  if(!imageDataUrl.startsWith('data:image/png;base64,')||imageDataUrl.length>460000)throw Error('Die Zeichnung kann nicht übernommen werden.');
  return {imageDataUrl,imageByteSize:atob(imageDataUrl.split(',')[1]).length,
    imageAlt:neutral?'Zeichnung zur Aufgabe · Remy':label+' · Remy-Zeichnung in '+tone};
}

export function nativeDrawingSource(q,doc=null,draw=nativeIllustration){
  // Recognise only exact renderings of our own motifs on explicit edit. Do
  // not put a private motif ID into the alt text or into the student's PNG.
  // If the renderer has changed, preserve the picture until the teacher
  // deliberately replaces it.
  if(doc&&q.imageAlt==='Zeichnung zur Aufgabe · Remy'&&
     typeof q.imageDataUrl==='string'&&q.imageDataUrl.length<=460000&&
     /^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/u.test(q.imageDataUrl)){
    try{
      for(const [motif] of nativeArtList.slice(1))for(const [colour] of nativeColours){
        if(draw(doc,motif,colour,true).imageDataUrl===q.imageDataUrl)return {motif,colour,neutral:true};
      }
    }catch{ /* Canvas unavailable. The original drawing remains selected. */ }
    return null;
  }
  for(const [motif,label] of nativeArtList.slice(1))for(const [colour,tone] of nativeColours){
    if(q.imageAlt===label+' · Remy-Zeichnung in '+tone)return {motif,colour};
  }
  return null;
}
