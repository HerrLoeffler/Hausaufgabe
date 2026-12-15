const D=Math.PI/180,unit=()=>[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
function mul(a,b){const r=new Float32Array(16);for(let i=0;i<16;i++){const j=i&3,k=i&12;r[i]=a[j]*b[k]+a[j+4]*b[k+1]+a[j+8]*b[k+2]+a[j+12]*b[k+3]}return r}
function mat(p,x=0,y=0,z=0){
 const X=x*D,Y=y*D,Z=z*D,c=Math.cos,s=Math.sin;
 let a=unit(),b=unit(),d=unit();
 a[5]=a[10]=c(X);a[6]=s(X);a[9]=-a[6];
 b[0]=b[10]=c(Y);b[8]=s(Y);b[2]=-b[8];
 d[0]=d[5]=c(Z);d[1]=s(Z);d[4]=-d[1];
 let m=mul(d,mul(b,a));
 for(let j=0;j<3;j++)m[12+j]=p[j]-m[j]*p[0]-m[j+4]*p[1]-m[j+8]*p[2];
 return m;
}
function raw(txt){const a=atob(txt),b=new Uint8Array(a.length);for(let i=0;i<b.length;i++)b[i]=a.charCodeAt(i);return b}
const $=id=>document.getElementById(id);
const {crew,clips,lip}=JSON.parse($('data').textContent);$('data').remove();
const actors=Object.keys(crew),meta={
 coco:['Coco','Moderation','#5898cd','Winken',15.5],
 remy:['Remy','Testerstellung','#a8c9f7','Rüssel heben',5.4],
 emmi:['Emmi','Überarbeitung','#ec7e36','Stift heben',8.9],
 wilma:['Wilma','Bewertung','#c29365','Prüfen',24]
};
const cv=$('view'),floor=$('floor'),shade=floor.getContext('2d'),audio=$('clip');
let gl=cv.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true});
const ctx=gl?null:cv.getContext('2d',{alpha:true});
const limit=(v,min,max)=>Math.max(min,Math.min(v,max));
const mix=(a,b,t)=>a+(b-a)*t;
const ease=v=>v<0?0:v>1?1:v*v*(3-2*v);
const clamp01=v=>limit(v,0,1);
const mk=(tag,text,parent)=>{let item=document.createElement(tag);item.textContent=text;parent.append(item);return item};
const pressed=(b,active)=>{b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active))};
function identityPose(a){return {bones:Object.fromEntries(Object.keys(a.p).map(k=>[k,[0,0,0]])),blink:[0,0],talk:0,look:[0,0],details:{}}}
function initModel(a){
 if(a.pos)return;
 a.pos=new Int16Array(raw(a.v).buffer);a.ind=new Uint32Array(raw(a.i).buffer);a.color=raw(a.rgb);
 a.v=a.i=a.rgb=null;
 a.contacts=[];a.centres=[];
 for(let i=0;i<a.part.length;i++){
  const [,j,start,n]=a.part[i];
  const lo=[9,9,9],hi=[-9,-9,-9];
  let x0=9,x1=-9,y0=9,y1=-9;
  for(let l=start*3,end=l+n*3;l<end;l+=3){
   for(let d=0;d<3;d++){
    const v=a.pos[l+d]*.0001;lo[d]=Math.min(lo[d],v);hi[d]=Math.max(hi[d],v)
   }
   if(a.pos[l+2]>550)continue;
   const x=a.pos[l]*.0001,y=a.pos[l+1]*.0001;
   x0=Math.min(x,x0);x1=Math.max(x,x1);y0=Math.min(y,y0);y1=Math.max(y,y1)
  }
  a.centres[i]=lo.map((x,k)=>(x+hi[k])*.5);
  if(x1>x0&&y1>y0)a.contacts.push({i,j,x:(x0+x1)*.5,y:(y0+y1)*.5,rx:(x1-x0)*.62,ry:(y1-y0)*.62,z:lo[2]})
 }
 if(gl)loadGL(a);
}
let actor,model,pose,line,gesture=null,spin=false,motion=true,wasSpeech=false,now=0,lastPaint=-1e4;
let moving=false,panning=false,compact=0,fine=false,selectedPart=0;
let selected='Kopf',focusUntil=-1,dirty=true,cam=frontCam(),view,parts,effective;
function frontCam(){return {yaw:0,up:6,zoom:1,pan:[0,0]}}
let shader,M,tint;
function setupGL(){
 function compile(kind,source){
  let s=gl.createShader(kind);gl.shaderSource(s,source);gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
  return s
 }
 shader=gl.createProgram();
 gl.attachShader(shader,compile(gl.VERTEX_SHADER,'#version 300 es\nlayout(location=0) in vec3 p;layout(location=1) in vec3 rgb;uniform mat4 M;out vec3 c;void main(){gl_Position=M*vec4(p*0.0001,1.0);c=rgb;}'));
 gl.attachShader(shader,compile(gl.FRAGMENT_SHADER,'#version 300 es\nprecision highp float;in vec3 c;out vec4 outColor;uniform float amount;void main(){outColor=vec4(mix(c,vec3(1.,.82,.3),amount),1.);}'));
 gl.linkProgram(shader);
 if(!gl.getProgramParameter(shader,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(shader));
 gl.useProgram(shader);
 M=gl.getUniformLocation(shader,'M');tint=gl.getUniformLocation(shader,'amount');
 gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clearColor(0,0,0,0);
}
function loadGL(a){
 a.vao=gl.createVertexArray();gl.bindVertexArray(a.vao);
 function buf(target,data){gl.bindBuffer(target,gl.createBuffer());gl.bufferData(target,data,gl.STATIC_DRAW)}
 buf(gl.ARRAY_BUFFER,a.pos);gl.vertexAttribPointer(0,3,gl.SHORT,false,0,0);gl.enableVertexAttribArray(0);
 buf(gl.ARRAY_BUFFER,a.color);gl.vertexAttribPointer(1,3,gl.UNSIGNED_BYTE,true,0,0);gl.enableVertexAttribArray(1);
 buf(gl.ELEMENT_ARRAY_BUFFER,a.ind)
}
if(gl)setupGL();
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();$('hint').textContent='3D-Ansicht wird neu geladen …'});
cv.addEventListener('webglcontextrestored',()=>{
 setupGL();for(let key of actors)if(crew[key].pos)loadGL(crew[key]);
 $('hint').textContent='Ziehen zum Drehen · Körperteil antippen zum Bearbeiten';dirty=true
});
function renderGL(){
 gl.viewport(0,0,cv.width,cv.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 gl.bindVertexArray(model.vao);
 for(let i=0;i<model.part.length;i++){
  const [,j,,,f,n]=model.part[i],transform=parts['#'+i]||parts[j];
  if(!transform)continue;
  gl.uniformMatrix4fv(M,false,transform);
  gl.uniform1f(tint,(fine?i===selectedPart:j===selected)&&now<focusUntil?.27:0);
  gl.drawElements(gl.TRIANGLES,6*n,gl.UNSIGNED_INT,24*f)
 }
}
// A software z-buffer also provides pixel-exact selection, without GPU readback.
let image,depth,projected;
function raster(px=-1,py=-1,strip=null,pickDetail=false){
 const pick=px>=0,w=strip?strip.width:cv.width,h=strip?strip.height:cv.height;
 const startY=strip?strip.y:0,scene=strip?strip.scene:model,{pos,ind,color}=scene;
 if(!pick&&!strip){
  if(!image||w!==image.width||h!==image.height){image=ctx.createImageData(w,h);depth=new Float32Array(w*h)}
  image.data.fill(0);depth.fill(100)
 }
 if(!projected||projected.length<pos.length)projected=new Float32Array(pos.length);
 let q=strip?strip.q:projected,best=100,hit=null;
 let zBuffer=strip?strip.z:depth,pixels=strip?strip.pixels:image?.data;
 const mats=strip?strip.matrices:parts;
 for(let i=0;i<scene.part.length;i++){
  const [,j,start,size,f,count]=scene.part[i];
  let m=mats['#'+i]||mats[j];if(!m)continue;
  if(!strip)for(let k=3*start,end=k+3*size;k<end;k+=3){
   let x=pos[k]*.0001,y=pos[k+1]*.0001,z=pos[k+2]*.0001;
   q[k]=(1+x*m[0]+y*m[4]+z*m[8]+m[12])*w*.5-.5;
   q[k+1]=(1-x*m[1]-y*m[5]-z*m[9]-m[13])*h*.5-.5;
   q[k+2]=x*m[2]+y*m[6]+z*m[10]+m[14]
  }
  for(let k=f*6,end=k+count*6;k<end;k+=3){
   let a=3*ind[k],b=3*ind[k+1],c=3*ind[k+2];
   let x=q[a],y=q[a+1],u=q[b],v=q[b+1],s=q[c],t=q[c+1];
   let left=Math.max(pick?px:0,Math.ceil(Math.min(x,u,s))),right=Math.min(pick?px:w-1,Math.floor(Math.max(x,u,s)));
   if(left>right)continue;
   let top=Math.max(pick?py:startY,Math.ceil(Math.min(y,v,t))),bottom=Math.min(pick?py:startY+h-1,Math.floor(Math.max(y,v,t)));
   if(top>bottom)continue;
   let det=(u-x)*(t-y)-(s-x)*(v-y);
   if(Math.abs(det)<.000001)continue;
   for(let iy=top;iy<=bottom;iy++)for(let ix=left;ix<=right;ix++){
    const B=((ix-x)*(t-y)-(iy-y)*(s-x))/det,C=((iy-y)*(u-x)-(ix-x)*(v-y))/det,A=1-B-C;
    if(A<-.00001||B<-.00001||C<-.00001)continue;
    const z=A*q[a+2]+B*q[b+2]+C*q[c+2];
    if(pick){if(z<best){best=z;hit=pickDetail?i:j}continue}
    const index=ix+(iy-startY)*w;if(z>zBuffer[index])continue;zBuffer[index]=z;
    for(let d=0;d<3;d++){
     let col=A*color[a+d]+B*color[b+d]+C*color[c+d];
     if(!strip&&(fine?i===selectedPart:j===selected)&&now<focusUntil)col=mix(col,[255,209,77][d],.25);
     pixels[index*4+d]=col
    }
    pixels[index*4+3]=255
   }
  }
 }
 if(!pick&&!strip)ctx.putImageData(image,0,0);
 return hit;
}
function camera(){
 let w=cv.width,h=cv.height,alpha=cam.yaw*D,beta=cam.up*D;
 const z=cam.zoom,span=Math.max(3.12+compact*.46,(actor==='remy'?2.86:2.55)*h/w)/z;
 let x=2*h/w/span,y=2/span,d=.24,t=1.075+Math.min(.4,Math.max(0,z-1)*.44);
 let c=Math.cos(alpha),s=Math.sin(alpha),C=Math.cos(beta),S=Math.sin(beta);
 // Looking from -Y, upright in +Z. Clip depth increases with camera distance.
 return [x*c,y*S*s,d*C*s,0, -x*s,y*S*c,d*C*c,0, 0,y*C,-d*S,0, cam.pan[0],cam.pan[1]+.044+.10*compact-y*C*t,d*S*t,1]
}
function ground(){
 const m=view,w=floor.width,h=floor.height;
 shade.clearRect(0,0,w,h);
 if(cam.up < -8)return;
 const scale=h*.5*Math.hypot(m[1],m[5],m[9]),fade=ease((cam.up+8)/8);
 function disk(matrix,x,y,rx,ry,opacity,soft,blur){
  const u=(matrix[0]*x+matrix[4]*y+matrix[12]+1)*w/2;
  const v=(1-matrix[1]*x-matrix[5]*y-matrix[13])*h/2;
  const a=Math.hypot(matrix[0]*rx,matrix[4]*ry)*w*.5+blur*scale;
  const b=Math.hypot(matrix[1]*rx,matrix[5]*ry)*h*.5+blur*scale;
  shade.save();
  shade.translate(u,v);shade.scale(Math.max(2,a),Math.max(2,b));
  const grad=shade.createRadialGradient(0,0,0,0,0,1),c='rgba(24,49,32,';
  grad.addColorStop(0,c+opacity*fade+')');grad.addColorStop(soft,c+opacity*fade*.50+')');grad.addColorStop(1,c+'0)');
  shade.fillStyle=grad;shade.fillRect(-1,-1,2,2);shade.restore()
 }
 disk(m,.09,.13,.98,.71,.24,.46,.145);disk(m,.03,.04,.57,.53,.27,.54,.088);
 for(const {i,j,x,y,rx,ry,z} of model.contacts){
  const matrix=parts['#'+i]||parts[j];if(!matrix)continue;
  disk(matrix,x,y,rx,ry,z>.01?.26:.48,.59,z>.01?.079:.031)
 }
}
function resize(){
 let rect=cv.getBoundingClientRect(),width=Math.max(2,rect.width),height=Math.max(2,rect.height);
 compact=window.innerWidth>1140?limit((720-height)/360,0,.4):limit((790-height)/315,0,1);
 cv.classList.toggle('zoomed',cam.zoom>1.17);
 let k=gl?Math.min(window.devicePixelRatio||1,4096/Math.max(width,height)):Math.min(1,740/Math.max(width,height));
 const w=Math.round(width*k),h=Math.round(height*k);
 if(cv.width!==w||cv.height!==h){cv.width=floor.width=w;cv.height=floor.height=h;dirty=true}
}
new ResizeObserver(resize).observe(cv);
function scaled(m,p,x,y,z){
 let scale=unit();for(let k=0;k<3;k++){let v=[x,y,z][k];scale[k*5]=v;scale[12+k]=(1-v)*p[k]}
 return mul(m,scale)
}
function matrices(e){
 let world={},out={};
 for(let [k,[p,parent]] of Object.entries(model.p)){
  let local=mat(p,...e.bones[k]);
  if(k==='Kiefer'&&!model.p.Sprechmund){local[13]-=.004*e.talk;local[14]-=.014*e.talk}
  if(model.p.Sprechmund&&['Kiefer','Sprechmund','Zunge'].includes(k)){
   // Identical to the film's remymund.py and emmimund.py local transforms.
   const u=clamp01(e.talk)**(actor==='emmi'?.81:.76);
   const a=Math.max(.00001,u),stretch=Math.sqrt(a),[x,y,z]=e.bones[k];
   if(actor==='emmi'){
    if(k==='Kiefer')local=scaled(mat(p,x+8.1*u,y,z-2.17*u),p,1-.16*u,1+.032*u,1);
    if(k==='Sprechmund')local=scaled(mat(p,x,y+15,z),p,(.81+.19*stretch)*Math.min(1,a*25),Math.min(1,a*4),a);
    if(k==='Zunge')local=scaled(local,p,.73+.27*u,1,.68+.32*u)
   }else{
    if(k==='Sprechmund')local=scaled(mat(p,x,y+15*(1-stretch),z),p,stretch,a**1.25,a);
    if(k==='Zunge')local=scaled(local,p,1,1,.84+.16*u)
   }
  }
  if(k.startsWith('Auge.')||k.startsWith('Lid.')){
   let v=e.blink[k.endsWith('.L')?0:1];
   if(k.startsWith('Auge.'))local=scaled(local,p,1,1,Math.max(.008,1-v));
   else if(v<.687)continue;
   else{let u=ease((v-.686)/.30);local=scaled(local,p,u,u,u)}
  }
  world[k]=parent?mul(world[parent],local):local;out[k]=mul(view,world[k])
 }
 for(const [index,entry] of Object.entries(e.details)){
  const parent=model.part[index][1];
  if(!out[parent])continue;
  let m=mat(model.centres[index],...entry.rotation);
  for(let d=0;d<3;d++)m[12+d]+=entry.shift[d];
  out['#'+index]=mul(out[parent],m)
 }
 return out
}
function framePose(t){
 const e={bones:Object.fromEntries(Object.entries(pose.bones).map(([k,a])=>[k,a.slice()])),blink:pose.blink.slice(),talk:pose.talk,look:pose.look.slice(),details:pose.details};
 function add(j,x=0,y=0,z=0){
  if(e.bones[j]){let v=e.bones[j];v[0]+=x;v[1]+=y;v[2]+=z}
 }
 const phase=t+actors.indexOf(actor)*1.165;
 if(motion){
  add('Brust',.73*Math.sin(phase*1.94),.32*Math.sin(phase*1.12));
  add('Kopf',-.54*Math.sin(phase*1.94),.95*Math.sin(phase*.89),1.69*Math.sin(phase*.68));
  add('Schwanz',1.2*Math.sin(phase*2.8),0,3*Math.sin(phase*1.94));
  let blink=Math.max(1-Math.abs(phase%8.11-2.65)/.141,1-Math.abs(phase%8.11-5.77)/.146);
  for(let i=0;i<2;i++)e.blink[i]=Math.max(e.blink[i],ease(blink*1.3));
  e.look[0]+=Math.tanh(Math.sin(phase*1.38)*4)*2;
 }
 if(gesture){
  let dt=t-gesture.time,u=dt/gesture.duration;
  let amount=ease(u/.27)*(1-ease((u-.65)/.35)),wave=Math.sin(4*Math.PI*u);
  if(u>=1){pressed(gesture.btn,false);gesture=null}
  else switch(gesture.id){
   case 0:
    if(actor==='coco'){
     add('Kopf',-2*amount,-8*amount,6*amount);
     add('Arm.L',-13*amount,(71+wave*14)*amount,8*amount);
     add('Arm.R',-3*amount,-6*amount,-4*amount);
    }else if(actor==='remy'){
     add('Rüssel',-8*amount,-12*amount);
     add('Rüsselbogen',0,-14*amount);add('Rüsselspitze',0,7*wave*amount);
     add('Ohr.L',0,-4*amount,7*amount);add('Ohr.R',0,4*amount,-7*amount);
     add('Kopf',-4*amount,3*amount);
    }else if(actor==='emmi'){
     add('Kopf',1*amount,-7*amount,-6*amount);
     add('Arm.L',-6*amount,17*amount,12*amount);add('Hand.L',0,(-12+7*wave)*amount);
     add('Ohr.R',-6*amount,5*amount);
     add('Schwanz',-4*amount,3*amount,6*wave*amount);
    }else{
     add('Kopf',7*amount,-4*amount,7*amount);add('Arm.L',2.5*amount,3*amount,0);
     add('Schwinge.L',-4*amount,6*wave*amount);add('Federohren.R',0,5*amount);
     add('Arm.R',-5*amount,-9*amount);add('Arm.L',-7*amount,14*amount);e.look[1]-=11*amount
    }break;
   case 1:
    add('Kopf',amount*(4+6*Math.sin(u*4*Math.PI-.9)),2*amount);
    add('Brust',amount*1.25);add('Ohr.L',-4*amount,6*wave*amount);
    add('Ohr.R',-4*amount,-6*wave*amount);break;
   case 2:
    add('Kopf',0,6*amount,-3*amount);add('Braue.R',0,-8*amount);
    e.blink[0]=Math.max(e.blink[0],ease((u-.19)/.19)*(1-ease((u-.53)/.22)));break;
   case 3:
    add('Kopf',-3*amount,5*amount,24*amount);add('Brust',0,0,6*amount);
    add('Braue.L',0,6*amount);e.look[0]+=10*ease(u/.14)*(1-ease((u-.57)/.25));break
  }
 }
 if(wasSpeech&&!audio.ended){
  let index=(line.start+audio.currentTime)*30,k=Math.floor(index),r=lip[actor],val=mix(r[k]||0,r[k+1]||0,index-k);
  e.talk=val;
  const u=audio.currentTime/line.duration;
  let amp=ease(u/.17)*(1-ease((u-.78)/.22));
  add('Kopf',amp*(1.15*Math.sin(8*audio.currentTime)-1),amp*Math.cos(4*audio.currentTime)*1.6);
  add('Braue.R',0,-4*amp);
  if(actor==='remy')add('Rüssel',0,-4*val)
 }
 return e
}
function draw(t){
 resize();view=camera();
 effective=framePose(t);
 const driven={...effective,bones:{...effective.bones}};
 driven.bones.Kiefer=effective.bones.Kiefer.slice();if(!model.p.Sprechmund)driven.bones.Kiefer[0]+=effective.talk*meta[actor][4];
 for(const j of ['Blick.L','Blick.R']){
  driven.bones[j]=effective.bones[j].slice();driven.bones[j][0]-=effective.look[1];driven.bones[j][2]+=effective.look[0]
 }
 parts=matrices(driven);ground();
 if(gl)renderGL();else raster();
 dirty=false
}
let prev=0,last=0;
function tick(ts){
 now=ts*.001;
 let elapsed=Math.min(.09,Math.max(0,now-prev));prev=now;
 if(spin)cam.yaw=(cam.yaw+elapsed*30)%360;
 if(!audio.paused)updateClock();
 const needs=dirty||spin||gesture||motion||!audio.paused||last<focusUntil;
 const fps=gl?(spin||gesture||!audio.paused?60:30):24;
 if(needs&&(dirty||now-last>=.95/fps)){draw(now);last=now}
 requestAnimationFrame(tick)
}
function describe(name){
 let [base,side]=name.split('.');
 if(base==='Arm')base=actor==='coco'||actor==='wilma'?'Flügel':'Arm';
 if(base==='Hand')base='Pfote';
 if(base==='Kiefer'&&(actor==='coco'||actor==='wilma'))base='Unterschnabel';
 if(base==='Root')base='Ganze Figur';
 if(base==='Brust')base='Oberkörper';
 if(base==='Zehenbasis')base='Zehe '+(Number(side[1])+1);
 return base+(side?(side[0]==='L'?' · links':' · rechts'):'')
}
function addSlider(parent,label,min,max,value,fn,units='°',step=1){
 const box=mk('label','',parent);box.className='ctrl';
 const row=mk('span','',box);row.className='spread';
 mk('span',label,row);const val=mk('output','',row);
 const bar=mk('input','',box);
 bar.type='range';bar.min=min;bar.max=max;bar.step=step;bar.value=value;
 bar.setAttribute('aria-label',label);
 function update(){val.value=(Math.round(Number(bar.value)*10)/10).toLocaleString('de-DE')+units}
 bar.oninput=()=>{update();fn(Number(bar.value));dirty=true};update()
}
function rotationLimits(j){
 if(j==='Root')return [0,0,180];
 if(j==='Kopf')return [22,24,52];
 if(j==='Brust')return [16,12,24];
 if(j==='Kiefer')return [meta[actor][4],4,4];
 if(j.startsWith('Arm.'))return actor==='coco'?[75,110,60]:actor==='wilma'?[40,42,38]:[35,32,31];
 if(j.startsWith('Blick.')||j.startsWith('Auge.'))return [21,15,23];
 if(j.startsWith('Fuß.')||j.startsWith('Zehenbasis.'))return [9,8,21];
 if(j==='Schreibmaschine')return [0,0,24];
 if(j==='Wagen'||j==='Papier')return [12,7,6];
 if(j==='Brille')return [7,10,9];
 return [35,38,44]
}
function axisControls(){
 const section=$('axes');section.replaceChildren();
 if(fine){
  const entry=currentDetail();
  for(let i=0;i<3;i++)addSlider(section,'Drehung · '+'XYZ'[i],-90,90,entry.rotation[i],v=>{currentDetail(true).rotation[i]=v});
  for(let i=0;i<3;i++)addSlider(section,['Links und rechts','Vor und zurück','Höhe'][i],-60,60,entry.shift[i]*1000,v=>{currentDetail(true).shift[i]=v*.001},' mm',.5);
  return
 }
 const ranges=rotationLimits(selected);
 ['Nicken · X','Neigen · Y','Drehen · Z'].forEach((label,i)=>{
  let cap=Math.max(ranges[i],Math.ceil(Math.abs(pose.bones[selected][i])));
  if(!cap)return;
  addSlider(section,selected==='Kopf'?label:['Vor und zurück · X','Seitlich · Y','Drehung · Z'][i],-cap,cap,pose.bones[selected][i],v=>pose.bones[selected][i]=v)
 });
 if(selected==='Sprechmund'||selected==='Zunge'){
  addSlider(section,'Mundöffnung',0,100,100*pose.talk,v=>{stopSpeech();pose.talk=v/100;expression()},' %')
 }
 if(selected.startsWith('Lid.')){
  let i=selected.endsWith('.R')?1:0;
  addSlider(section,'Lid schließen',0,100,100*pose.blink[i],v=>pose.blink[i]=v/100,' %')
 }
}
function expression(){
 let s=$('eyes');s.replaceChildren();
 addSlider(s,'Blick nach links oder rechts',-20,20,pose.look[0],v=>pose.look[0]=v);
 addSlider(s,'Blick nach unten oder oben',-18,18,pose.look[1],v=>pose.look[1]=v);
 addSlider(s,'Mundöffnung',0,100,pose.talk*100,v=>{stopSpeech();pose.talk=v/100},' %')
}
function currentDetail(create=false){
 if(pose.details[selectedPart])return pose.details[selectedPart];
 let entry={name:model.part[selectedPart][0],rotation:[0,0,0],shift:[0,0,0]};
 if(create)pose.details[selectedPart]=entry;
 return entry
}
function chooseJoint(k,mark=true){
 selected=k;$('joint').value=k;axisControls();dirty=true;
 if(mark)focusUntil=now+.34
}
function choosePiece(index,mark=true){
 selectedPart=index;$('piece').value=index;
 selected=model.part[index][1];$('joint').value=selected;
 axisControls();dirty=true;if(mark)focusUntil=now+.48
}
function fineMode(enabled){
 fine=enabled;pressed($('skeleton'),!fine);pressed($('detail'),fine);
 $('joint').hidden=fine;$('piece').hidden=!fine;
 if(fine){
  if(!$('piece').options.length){
   const fragment=document.createDocumentFragment();
   model.part.forEach(([name],i)=>mk('option',String(i+1).padStart(3,'0')+'  ·  '+name,fragment).value=i);
   $('piece').append(fragment)
  }
  let index=model.part.findIndex(row=>row[1]===selected);
  choosePiece(index<0?0:index);
  $('count').textContent='Einzelteil antippen und fein justieren. Die Verschiebung erfolgt im Modellraum.'
 }else{
  chooseJoint(selected,false);
  $('count').textContent=$('joint').options.length+' Gelenke · '+model.part.length+' Modellteile'
 }
}
$('detail').onclick=()=>fineMode(true);
$('skeleton').onclick=()=>fineMode(false);
$('piece').onchange=()=>choosePiece(Number($('piece').value));

function cueGesture(btn,id){
 const was=gesture&&gesture.id===id;
 if(gesture)pressed(gesture.btn,false);gesture=null;
 if(!was){gesture={btn,id,time:now,duration:[1.78,1.30,.84,1.8][id]};pressed(btn,true)}
 dirty=true
}
function gestureButtons(){
 $('gestures').replaceChildren();gesture=null;
 [meta[actor][3],'Nicken','Zwinkern','Umschauen'].forEach((title,i)=>{
  let btn=mk('button',title,$('gestures'));btn.onclick=()=>cueGesture(btn,i);
  pressed(btn,false)
 })
}
function spinMode(active){spin=active;pressed($('spin'),spin);dirty=true}
function switchActor(key,reload=false){
 if(actor===key&&!reload)return;
 stopSpeech();actor=key;model=crew[key];initModel(model);
 if(!model.base)model.base=identityPose(model);
 pose=model.base;cam=frontCam();spinMode(false);gestureButtons();focusUntil=-1;
 $('name').textContent=meta[key][0];$('role').textContent=meta[key][1];
 $('number').textContent='Crew  /  0'+(actors.indexOf(key)+1);
 for(let btn of $('actors').children)pressed(btn,btn.dataset.actor===actor);
 const present=new Set(model.part.map(row=>row[1]));
 for(const [,parent] of Object.values(model.p))present.add(parent);
 const joints=Object.keys(model.p).filter(j=>present.has(j));
 $('joint').replaceChildren();
 for(const k of joints)mk('option',describe(k),$('joint')).value=k;
 $('piece').replaceChildren();selectedPart=0;selected='Kopf';fineMode(false);expression();
 $('line').replaceChildren();
 clips.forEach((c,i)=>{
  if(c.speaker===key){
   let n=$('line').children.length+1,sec=Math.floor(c.start);
   let label='Satz '+n+'  ·  00:'+String(sec).padStart(2,'0');
   let o=mk('option',label,$('line'));o.value=i;o.title=c.text
  }
 });
 const n=$('line').children.length;
 $('line').hidden=n===1;$('one').hidden=n!==1;
 $('one').textContent=$('line').options[0].textContent;
 $('take').textContent=n===1?'1 Filmsatz':n+' Filmsätze';
 chooseLine();dirty=true
}
function playIcon(){
 const paused=audio.paused;
 $('play').setAttribute('aria-label',paused?'Abspielen':'Pause');
 $('play').innerHTML='<svg viewBox="0 0 24 24" style="fill:currentColor;stroke:none"><path d="'+(paused?'M6 3L22 12 6 21Z':'M5 4H10V20H5ZM14 4H19V20H14Z')+'"/></svg>'
}
let bars=[];
function showWave(){
 const wrap=$('wave');wrap.replaceChildren();bars=[];
 const samples=new Int16Array(raw(line.wav).buffer,44);
 const energy=[];
 for(let i=0;i<38;i++){
  const start=Math.floor(samples.length*i/38),end=Math.floor(samples.length*(i+1)/38);
  let u=0;for(let j=start;j<end;j++)u+=samples[j]**2;
  energy.push(Math.pow(u/(end-start),.31))
 }
 const peak=Math.max(1,...energy);
 for(let v of energy){const bar=mk('i','',wrap);bars.push(bar);bar.style.height=(9+76*v/peak)+'%'}
}
function updateClock(){
 const t=audio.currentTime;
 for(let i=0;i<bars.length;i++)bars[i].classList.toggle('heard',i/bars.length<t/line.duration);
 $('seek').value=t;
 $('clock').textContent=t.toFixed(1).replace('.',',')+' / '+line.duration.toFixed(1).replace('.',',')+' s'
}
function stopSpeech(){
 if(!line)return;
 audio.pause();wasSpeech=false;audio.currentTime=0;updateClock();playIcon();dirty=true
}
function chooseLine(){
 stopSpeech();line=clips[Number($('line').value)];
 audio.src='data:audio/wav;base64,'+line.wav;
 audio.preservesPitch=true;audio.defaultPlaybackRate=Number($('rate').value);audio.playbackRate=audio.defaultPlaybackRate;showWave();
 $('sentence').textContent='„'+line.text+'“';
 $('seek').max=line.duration;updateClock();playIcon();dirty=true
}
$('play').onclick=async()=>{
 if(!audio.paused){audio.pause();return}
 if(audio.ended||audio.currentTime>=line.duration-.002)audio.currentTime=0;
 try{await audio.play()}catch(e){if(e.name!=='AbortError')$('hint').textContent='Ton konnte nicht wiedergegeben werden.'}
};
audio.onplay=()=>{wasSpeech=true;playIcon();dirty=true};
audio.onpause=()=>{playIcon();dirty=true};
audio.onended=stopSpeech;
$('seek').oninput=()=>{audio.currentTime=Number($('seek').value);wasSpeech=true;dirty=true;updateClock()};
$('line').onchange=chooseLine;
$('rate').onchange=()=>{audio.playbackRate=Number($('rate').value)};
$('idle').checked=motion=!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
$('idle').onchange=()=>{motion=$('idle').checked;dirty=true};
$('joint').onchange=()=>chooseJoint($('joint').value);
$('jointReset').onclick=()=>{
 if(fine){delete pose.details[selectedPart];choosePiece(selectedPart,false);return}
 pose.bones[selected]=[0,0,0];
 if(selected.startsWith('Lid.'))pose.blink[selected.endsWith('.L')?0:1]=0;
 chooseJoint(selected,false)
};
$('reset').onclick=()=>{stopSpeech();pose=model.base=identityPose(model);gestureButtons();selected='Kopf';fineMode(false);expression();cam=frontCam();spinMode(false)};
function zoom(f){cam.zoom=limit(cam.zoom*f,.52,3.8);dirty=true}
$('zoomIn').onclick=()=>zoom(1.23);
$('zoomOut').onclick=()=>zoom(1/1.23);
$('front').onclick=()=>{cam=frontCam();spinMode(false);setMode(false)};
$('pan').onclick=()=>setMode(false,!panning);
$('spin').onclick=()=>spinMode(!spin);
cv.onwheel=e=>{e.preventDefault();zoom(Math.exp(limit(-e.deltaY*.0017,-.35,.35)))};
let drag=null,pinch=null;
const pointers=new Map();
function pair(){
 const [a,b]=Array.from(pointers.values());
 return {x:(a[0]+b[0])/2,y:(a[1]+b[1])/2,length:Math.max(1,Math.hypot(a[0]-b[0],a[1]-b[1]))}
}
function moveCamera(pan,dx,dy){
 const r=cv.getBoundingClientRect();
 cam.pan=[limit(pan[0]+2*dx/r.width,-1.7,1.7),limit(pan[1]-2*dy/r.height,-1.7,1.7)];
 dirty=true
}
function holdPose(){
 draw(now);const hold=effective;
 stopSpeech();gestureButtons();spinMode(false);motion=$('idle').checked=false;
 pose=model.base=hold;
 expression();chooseJoint(selected,false);dirty=true;
 const label=$('hold').querySelector('span');label.textContent='Pose übernommen';
 clearTimeout(holdPose.timer);
 holdPose.timer=setTimeout(()=>label.textContent='Moment als Pose übernehmen',1600)
}
$('hold').onclick=holdPose;
function setMode(mode,pan=false){
 moving=mode;panning=pan;
 pressed($('orbit'),!mode&&!pan);pressed($('move'),mode);pressed($('pan'),pan);
 cv.classList.toggle('edit',mode);
 $('hint').textContent=pan?'Ziehen zum Verschieben · Doppelklick für die Vorderansicht':mode?'Körperteil ziehen · Auf freier Fläche drehen':'Ziehen zum Drehen · Körperteil antippen zum Bearbeiten'
}
$('orbit').onclick=()=>setMode(false);
$('move').onclick=()=>setMode(true);
function pointed(e){
 const r=cv.getBoundingClientRect();
 return raster(Math.floor((e.clientX-r.left)*cv.width/r.width),Math.floor((e.clientY-r.top)*cv.height/r.height),null,fine)
}
function moveJoint(d,dx,dy){
 if(d.detail){
  const bars=$('axes').querySelectorAll('input');
  for(const [i,amount] of [[0,dy*.31],[2,dx*.32]]){
   bars[i].value=limit(d.initial[i]+amount,-90,90);bars[i].oninput()
  }
  return
 }
 const j=d.part,v=pose.bones[j],r=rotationLimits(j);
 const set=(i,delta)=>v[i]=limit(Math.round(d.initial[i]+delta),-r[i],r[i]);
 const side=j.endsWith('.R')?-1:1;
 if(j==='Root'||j==='Schreibmaschine')set(2,dx*.42);
 else if(j.startsWith('Lid.')){
  let i=j.endsWith('.L')?0:1;pose.blink[i]=clamp01(d.lid+dy/60)
 }else if(j==='Kiefer')set(0,dy*.16);
 else if(j.startsWith('Arm.')||j.startsWith('Hand.')||j.startsWith('Schwinge.')){
  set(1,-side*dy*.50);set(2,dx*.32)
 }else if(j.startsWith('Rüssel')||j==='Schwanz'){
  set(1,(j==='Schwanz'?-1:1)*dy*.29);set(2,dx*.24)
 }else if(j.startsWith('Ohr.')||j.startsWith('Federohren.')){
  set(1,-side*dy*.32);set(0,dx*.31)
 }else{set(2,dx*.31);set(0,dy*.29)}
 const sliders=$('axes').querySelectorAll('input');
 const values=v.filter((_,k)=>r[k]>0);
 if(j==='Sprechmund'||j==='Zunge')values.push(100*pose.talk);
 if(j.startsWith('Lid.'))values.push(100*pose.blink[j.endsWith('.L')?0:1]);
 for(let i=0;i<sliders.length;i++){sliders[i].value=values[i];sliders[i].oninput()}
}

cv.ondblclick=()=>$('front').click();
cv.onpointerdown=e=>{
 if(pointers.size>=2)return;
 cv.setPointerCapture?.(e.pointerId);spinMode(false);
 pointers.set(e.pointerId,[e.clientX,e.clientY]);
 if(pointers.size===2){
  pinch={...pair(),zoom:cam.zoom,pan:cam.pan};drag=null;return
 }
 drag={x:e.clientX,y:e.clientY,yaw:cam.yaw,up:cam.up,id:e.pointerId,dist:0,pan:cam.pan,shift:panning||e.shiftKey||e.button===1};
 if(!drag.shift&&moving&&parts){
  const k=pointed(e);if(k===null)return;
  if(fine){
   choosePiece(k);drag.part=selected;drag.detail=true;drag.initial=currentDetail().rotation.slice();
   return
  }
  chooseJoint(k);drag.part=k;drag.initial=pose.bones[k].slice();drag.lid=pose.blink[k.endsWith('.L')?0:1]
 }
};
cv.onpointermove=e=>{
 if(pointers.has(e.pointerId))pointers.set(e.pointerId,[e.clientX,e.clientY]);
 if(pinch&&pointers.size===2){
  const pairNow=pair();
  cam.zoom=limit(pinch.zoom*pairNow.length/pinch.length,.52,3.8);
  moveCamera(pinch.pan,pairNow.x-pinch.x,pairNow.y-pinch.y);return
 }
 if(!drag||drag.id!==e.pointerId)return;
 let dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.dist=Math.max(drag.dist,Math.hypot(dx,dy));
 if(drag.dist<4)return;
 if(drag.shift){moveCamera(drag.pan,dx,dy);return}
 if(drag.part){moveJoint(drag,dx,dy);dirty=true;return}
 cam.yaw=(drag.yaw+dx*.42)%360;cam.up=limit(drag.up+dy*.32,-89,89);dirty=true
};
cv.onpointerup=e=>{
 pointers.delete(e.pointerId);pinch=null;
 if(!drag||drag.id!==e.pointerId)return;
 if(drag.dist<4&&parts&&!drag.part&&!drag.shift){
  const hit=pointed(e);
  if(hit!==null){if(fine)choosePiece(hit);else chooseJoint(hit)}
 }
 drag=null
};
cv.onpointercancel=cv.onlostpointercapture=e=>{
 pointers.delete(e.pointerId);pinch=null;
 if(drag?.id===e.pointerId)drag=null
};
cv.onkeydown=e=>{
 switch(e.key){
  case 'ArrowLeft':cam.yaw=(cam.yaw-8)%360;break;
  case 'ArrowRight':cam.yaw=(cam.yaw+8)%360;break;
  case 'ArrowDown':cam.up=limit(cam.up-6,-89,89);break;
  case 'ArrowUp':cam.up=limit(cam.up+6,-89,89);break;
  case '+':case '=':zoom(1.12);break;
  case '-':zoom(1/1.12);break;
  case 'Home':cam=frontCam();break;
  case ' ':holdPose();break;
  default:return
 }
 spinMode(false);e.preventDefault()
};
const poses=$('poses'),textarea=$('code');
$('share').onclick=()=>{
 if(!audio.paused)audio.pause();
 draw(now);
 const data={format:'GradeCrew-Pose/1',actor,view:{...cam},rotation:'XYZ-deg',...effective};
 if(wasSpeech)data.film={frame:1+Math.floor((line.start+audio.currentTime)*30),sentence:line.text};
 textarea.value=JSON.stringify(data,(k,v)=>typeof v==='number'?Math.round(v*100000)/100000:v,2);
 $('notice').textContent='';poses.showModal()
};
$('close').onclick=()=>poses.close();
$('copy').onclick=async()=>{
 textarea.focus();textarea.select();
 try{await navigator.clipboard.writeText(textarea.value);$('notice').textContent='Pose kopiert.'}
 catch(e){
  let ok=false;try{ok=document.execCommand('copy')}catch(e){}
  $('notice').textContent=ok?'Pose kopiert.':'Text ist markiert. Mit ⌘ C oder Strg C kopieren.'
 }
};
$('read').onclick=()=>$('import').click();
$('import').onchange=async()=>{
 const input=$('import');const file=input.files[0];if(!file)return;
 try{
  if(file.size>2e6)throw Error('size');
  const text=await file.text();parsePose(text);textarea.value=text;
  $('notice').textContent='Pose geprüft. Mit „Pose laden“ übernehmen.'
 }catch(e){$('notice').textContent='Die gewählte Datei enthält keine gültige GradeCrew-Pose.'}
 input.value=''
};
$('save').onclick=()=>{
 const link=document.createElement('a');
 link.download='GradeCrew-'+meta[actor][0]+'-Pose.json';
 link.href=URL.createObjectURL(new Blob([textarea.value],{type:'application/json'}));link.click();
 setTimeout(()=>URL.revokeObjectURL(link.href),2000)
};
function parsePose(text){
 const d=JSON.parse(text);
 if(!actors.includes(d.actor)||d.format!=='GradeCrew-Pose/1'||d.rotation!=='XYZ-deg')throw Error('format');
 const ok=(v,a,b)=>Number.isFinite(v)&&v>=a&&v<=b;
 function vector(v,n,a,b){if(!Array.isArray(v)||v.length!==n||!v.every(q=>ok(q,a,b)))throw Error('vector');return v}
 let p=identityPose(crew[d.actor]);
 for(const k of Object.keys(p.bones))p.bones[k]=vector(d.bones[k],3,-360,360);
 if(d.details!==undefined){
  if(!d.details||Array.isArray(d.details)||typeof d.details!=='object')throw Error('details');
  const list=crew[d.actor].part;
  for(let [index,entry] of Object.entries(d.details)){
   if(!Number.isInteger(Number(index))||String(Number(index))!==index||!list[index]||entry.name!==list[index][0])throw Error('part');
   p.details[index]={name:entry.name,rotation:vector(entry.rotation,3,-90,90),shift:vector(entry.shift,3,-.06001,.06001)}
  }
 }
 p.blink=vector(d.blink,2,0,1);p.look=vector(d.look,2,-90,90);p.talk=d.talk;
 const {yaw,up,zoom}=d.view,pan=vector(d.view.pan??[0,0],2,-1.7,1.7);
 if(!ok(d.talk,0,1)||!ok(yaw,-360,360)||!ok(up,-89,89)||!ok(zoom,.52,3.8))throw Error('camera');
 return [d.actor,p,{yaw,up,zoom,pan}]
}
$('apply').onclick=()=>{
 try{
  const [key,p,v]=parsePose(textarea.value);
  crew[key].base=p;switchActor(key,true);
  cam=v;motion=$('idle').checked=false;dirty=true;poses.close()
 }catch(e){$('notice').textContent='Bitte eine vollständige GradeCrew-Pose im JSON-Format einfügen.'}
};
for(let key of actors){
 const btn=mk('button','',$('actors'));btn.dataset.actor=key;
 mk('i','',btn).style.setProperty('--dot',meta[key][2]);btn.append(meta[key][0]);btn.onclick=()=>switchActor(key)
}
switchActor('coco');draw(0);requestAnimationFrame(tick);

// Work from a frozen rig, so interaction never changes an export in progress.
// Rasterise supersampled strips instead of allocating an 8K canvas.
function makeStrip(scene,matrices,aspect,width=3840,height=2160,rows=135){
 const {pos}=scene,q=new Float32Array(pos.length);
 let xmin=1e9,xmax=-1e9,ymin=1e9,ymax=-1e9;
 for(let i=0;i<scene.part.length;i++){
  const [,j,start,n]=scene.part[i],m=matrices['#'+i]||matrices[j];if(!m)continue;
  for(let k=start*3,end=k+3*n;k<end;k+=3){
   const x=pos[k]*.0001,y=pos[k+1]*.0001,z=pos[k+2]*.0001;
   let u=aspect*(x*m[0]+y*m[4]+z*m[8]+m[12]),v=-(x*m[1]+y*m[5]+z*m[9]+m[13]);
   q[k]=u;q[k+1]=v;q[k+2]=x*m[2]+y*m[6]+z*m[10]+m[14];
   xmin=Math.min(xmin,u);xmax=Math.max(xmax,u);ymin=Math.min(ymin,v);ymax=Math.max(ymax,v)
  }
 }
 const scale=1.88*Math.min(width/(xmax-xmin),height/(ymax-ymin)),cx=(xmin+xmax)/2,cy=(ymin+ymax)/2;
 for(let k=0;k<q.length;k+=3){q[k]=(q[k]-cx)*scale+width-.5;q[k+1]=(q[k+1]-cy)*scale+height-.5}
 return {scene,matrices,q,width:width*2,height:rows*2,pixels:new Uint8ClampedArray(16*width*rows),z:new Float32Array(4*width*rows)}
}
function drawStrip(strip,y,target){
 strip.y=2*y;strip.z.fill(100);strip.pixels.fill(0);
 raster(-1,-1,strip);
 const src=strip.pixels,dst=target.data,w=strip.width/2,h=strip.height/2,step=w*8;
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const p=j*step*2+i*8,r=p+step,d=(j*w+i)*4;
  const a=src[p+3]+src[p+7]+src[r+3]+src[r+7];
  dst[d+3]=a*.25;
  if(a===0){dst[d]=dst[d+1]=dst[d+2]=0;continue}
  for(let c=0;c<3;c++)dst[d+c]=(src[p+c]+src[p+c+4]+src[r+c]+src[r+c+4])*255/a
 }
}
function result(msg){
 const el=$('result');el.hidden=false;el.textContent=msg;
 clearTimeout(result.timer);result.timer=setTimeout(()=>el.hidden=true,3200)
}
$('png').onclick=async function(){
 const button=this.querySelector('span'),name=meta[actor][0];
 this.disabled=true;
 try{
  draw(now);
  const height=2160,width=3840,rows=135;
  const strip=makeStrip(model,parts,cv.width/cv.height,width,height,rows);
  const target=document.createElement('canvas');target.width=width;target.height=height;
  const c=target.getContext('2d'),buf=c.createImageData(width,rows);
  for(let y=0;y<height;y+=rows){
   button.textContent=Math.round(100*y/height)+' %';
   await new Promise(resolve=>requestAnimationFrame(resolve));
   drawStrip(strip,y,buf);c.putImageData(buf,0,y)
  }
  const blob=await new Promise(resolve=>target.toBlob(resolve,'image/png'));if(!blob)throw Error('PNG');
  const link=document.createElement('a');link.download='GradeCrew-'+name+'-4K.png';
  link.href=URL.createObjectURL(blob);link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  target.width=target.height=1;
  result(name+' · Transparentes PNG · 3840 × 2160')
 }catch(e){result('Das Bild konnte nicht erstellt werden. Bitte lade die Seite neu.')}
 finally{this.disabled=false;button.textContent='PNG · 4K'}
};
