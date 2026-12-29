export function run(x){
function bad(){return{prompt:'Ungueltige Eingabe.',material:'Der Verlauf ist ungueltig.',choices:[],score:0};}
if(!x||typeof x!=='object')return bad();
var op=x.op,seed=(x.seed>>>0),acts=x.actions;
if(!Array.isArray(acts))acts=[];
var names=['Fuchs','Maus','Eule','Kaefer','Frosch','Grille','Luchs','Hase','Hecht','Barsch','Reiher','Schnecke'];
function pick(s,n){var a=[],u={},k=0,i;while(a.length<n&&k<40){i=(s+7*k+k*k)%names.length;if(!u[i]){u[i]=1;a.push(names[i]);}k++;}return a;}
var p=pick(seed,4),A=p[0],B=p[1],M=p[2],S=p[3];
var ca=3+seed%5,cb=3+((seed/5)|0)%5,cm=3+((seed/25)|0)%5,cs=3+((seed/125)|0)%5;
var r=seed%6;
var mode=(r===1||r===3||r===5)?1:0; // 0 direkt, 1 indirekt
var inf=[0,0,0];
if(r===0){inf=[1,1,0];}
if(r===1){inf=[1,1,0];}
if(r===2){inf=[1,0,1];}
if(r===3){inf=[0,1,1];}
if(r===4){inf=[0,1,1];}
if(r===5){inf=[1,0,1];}
function remName(i){return i===0?A:i===1?M:S;}
function obs(rem){
var t=[A+' gleich',B+' gleich',M+' gleich',S+' gleich'];
t[rem===0?0:rem===1?2:3]=remName(rem)+' fehlt';
if(!inf[rem])return t;
if(rem===0){if(mode===0){t[1]=B+' mehr';}else{t[1]=B+' weniger';t[2]=M+' mehr';}}
if(rem===1){if(mode===0){}else{t[0]=A+' weniger';t[1]=B+' mehr';}}
if(rem===2){t[0]=A+' mehr';if(mode===0){t[1]=B+' weniger';}else{t[1]=B+' mehr';t[2]=M+' weniger';}}
return t;
}
function score(rem,claim){
var right=mode===0?0:1;
if(inf[rem])return claim===right?2:0;
if(claim===2)return 1;
if(claim===right)return 1;
return 0;
}
function mat0(){
return 'Arten: '+A+' '+ca+', '+B+' '+cb+', '+M+' '+cm+', '+S+' '+cs+'. Pruefe, ob '+A+' die Art '+B+' direkt frisst oder nur ueber '+M+' wirkt.';
}
function mat1(rem){var t=obs(rem);return 'Nach Entfernen von '+remName(rem)+': '+t[0]+', '+t[1]+', '+t[2]+', '+t[3]+'.';}
var c0=[A+' entfernen',M+' entfernen',S+' entfernen'];
var c1=[A+' frisst '+B+' direkt',A+' wirkt auf '+B+' nur ueber '+M,'mit dieser Probe nicht entscheidbar',A+' hat keinen Einfluss auf '+B];
function bests(v){var z=[];for(var i=0;i<3;i++)if(inf[i])z.push(i);return z;}
if(op==='cases'){
var b=bests(),right=mode===0?0:1,unin=inf[0]?inf[1]?2:1:0;
return{solution:[b[0],right],alternative:[b[1],right],partial:[unin,2],wrong:[unin,right===0?1:0]};
}
if(op!=='play')return bad();
for(var i=0;i<acts.length;i++)if(typeof acts[i]!=='number'||acts[i]!==((acts[i]|0))||acts[i]<0)return bad();
if(acts.length===0)return{prompt:'Entferne zuerst genau eine Art.',material:mat0(),choices:c0,score:0};
var rem=acts[0];
if(rem>2)return bad();
if(acts.length===1)return{prompt:'Waehle jetzt die beste Deutung.',material:mat1(rem),choices:c1,score:0};
var cl=acts[1];
if(cl>3)return bad();
if(acts.length>2)return{prompt:'Abgeschlossen.',material:mat1(rem),choices:[],score:0};
return{prompt:'Abgeschlossen.',material:mat1(rem),choices:[],score:score(rem,cl)};
}
