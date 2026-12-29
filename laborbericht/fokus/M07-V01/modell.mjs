export function run(x){
  function badPlay(){return{prompt:'Eingabe ungueltig.',material:'Bitte neu starten.',choices:[],score:0};}
  if(!x||typeof x!=='object')return badPlay();
  var op=x.op,seed=(x.seed>>>0),actions=x.actions;
  if(!Array.isArray(actions))actions=[];
  var names=['Fuchs','Maus','Eule','Kaefer','Frosch','Grille','Luchs','Hase','Hecht','Barsch','Reiher','Schnecke'];
  function uniq(seed0,n){
    var out=[],used={},i=0,k=0;
    while(out.length<n&&k<40){
      i=(seed0+k*k+7*k)%names.length;
      if(!used[i]){used[i]=1;out.push(names[i]);}
      k++;
    }
    return out;
  }
  var p=uniq(seed,4),A=p[0],B=p[1],M=p[2],S=p[3];
  var ca=3+seed%5,cb=3+((seed/5)|0)%5,cm=3+((seed/25)|0)%5,cs=3+((seed/125)|0)%5;
  var mode=seed%2; // 0 direkt, 1 indirekt
  var claim=mode===0?0:1;
  function trends(rem){
    if(rem===0){
      return mode===0?
      [A+' fehlt',B+' mehr',M+' gleich',S+' gleich']:
      [A+' fehlt',B+' weniger',M+' mehr',S+' gleich'];
    }
    if(rem===1){
      return mode===0?
      [M+' fehlt',A+' gleich',B+' gleich',S+' gleich']:
      [M+' fehlt',A+' weniger',B+' mehr',S+' gleich'];
    }
    return [S+' fehlt',A+' gleich',B+' gleich',M+' gleich'];
  }
  function mat0(){
    return 'Arten: '+A+' '+ca+', '+B+' '+cb+', '+M+' '+cm+', '+S+' '+cs+'. Pruefe: frisst '+A+' die Art '+B+' direkt oder wirkt '+A+' nur ueber '+M+'?';
  }
  function mat1(rem){
    var t=trends(rem);
    return 'Nach Entfernen von '+(rem===0?A:rem===1?M:S)+': '+t[0]+', '+t[1]+', '+t[2]+', '+t[3]+'.';
  }
  function endScore(rem,cl){
    if(rem===0||rem===1)return cl===claim?2:0;
    if(rem===2)return cl===2?1:0;
    return 0;
  }
  var c0=[A+' entfernen',M+' entfernen',S+' entfernen'];
  var c1=[A+' frisst '+B+' direkt',A+' beeinflusst '+B+' nur ueber '+M,'nicht entscheidbar',A+' hat keinen Einfluss auf '+B];
  if(op==='cases'){
    return{solution:[0,claim],alternative:[1,claim],partial:[2,2],wrong:[2,claim]};
  }
  if(op!=='play')return badPlay();
  for(var i=0;i<actions.length;i++){
    if(typeof actions[i]!=='number'||actions[i]!==((actions[i]|0))||actions[i]<0)return{prompt:'Ungueltige Eingabe.',material:'Der Verlauf ist ungueltig.',choices:[],score:0};
  }
  if(actions.length===0)return{prompt:'Entferne zuerst genau eine Art.',material:mat0(),choices:c0,score:0};
  var rem=actions[0];
  if(rem<0||rem>=c0.length)return{prompt:'Ungueltige Eingabe.',material:'Der Verlauf ist ungueltig.',choices:[],score:0};
  if(actions.length===1)return{prompt:'Waehle jetzt die beste Deutung.',material:mat1(rem),choices:c1,score:0};
  var cl=actions[1];
  if(cl<0||cl>=c1.length)return{prompt:'Ungueltige Eingabe.',material:'Der Verlauf ist ungueltig.',choices:[],score:0};
  if(actions.length>2)return{prompt:'Zu viele Schritte.',material:'Die Aufgabe war schon abgeschlossen.',choices:[],score:0};
  return{prompt:'Abgeschlossen.',material:mat1(rem),choices:[],score:endScore(rem,cl)};
}
