'use strict';
// OSKAR-0b9f576c. Screening of proposals only. No raw fields returned, no ranking or grant.
const validText=s=>typeof s==='string' && s.length<=4096;
function normalize(s) {
  if(!validText(s))return '';
  return s.normalize('NFKC').toLowerCase().replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue')
    .replace(/ß/g,'ss').normalize('NFD').replace(/\p{M}|\p{Cf}/gu,'')
    .replace(/[^\p{L}]+/gu,' ').trim();
}
function fingerprint(x) {
  const action=normalize(x?.action),proof=normalize(x?.evidence)||normalize(x?.proof);
  return {action,proof,change:normalize(x?.change),challenge:normalize(x?.challenge)};
}
function overlap(a,b) {
  const tokens=s=>new Set(s.split(' ').filter(x=>x.length>=4).map(x=>x.slice(0,7)));
  const x=tokens(a), y=tokens(b);
  if(!x.size||!y.size)return 0;
  let common=0;
  for(const word of x)if(y.has(word))common++;
  return 2*common/(x.size+y.size);
}
const familiar=[
  [/pendel|schwingungsdauer|pendellaenge|garten|messpaar|kontrollpaar|versuchspaar/,'Pendel, Schulgarten oder Kontrollpaar'],
  [/blickrichtung|seitenansicht|grundriss|wuerfel|stapelhoeh|projektion/,'Baupläne und verdeckte Stapel'],
  [/belegkett|quellenkett|quellenvergleich|meldung|textbeleg/,'Quellen und Belegketten'],
  [/lichtspiel|lampen|lichter|schalter|schaltplan/,'Lichtschaltung'],
  [/kostenvergleich|tarif|fahrplan|mehrheit|energie(ver)?brauch|energiebudget|kassenstand|endzeit/,'Vergleiche, Grenzen und Budget'],
  [/plural|passiv|verbform|uebersetz|gegenbeispiel|wertkarten|temperatur|zeigeruhr/,'Sprachprobe oder Werkbank'],
  [/messwert|kurve|balken|diagramm|koordinat|anteil|raster|skala|zahlenstrahl|flaechen|verschiebung/,'Darstellung und Messwerte'],
  [/schleif|zufall|wahrscheinlichkeit|rechenfehler|fehlerzeile|planwechsel|plan[aä]enderung/,'Reparatur und Änderung'],
  [/lichtstrahl|spiegel|falt|strahlengang|sichtfeld|drehen|hebelarm|packstueck|nachlauf|flugbahn/,'Spielmechanik']
];
// Whole normalized statements only. Do not condemn an unfamiliar compound on one shared word.
const basic=[
  [/^(?:einen? )?(?:ziel)?punkt (?:im raster |im koordinatensystem )?setzen$/, /^(?:richtige |korrekte )?(?:lage|position|koordinaten?|zielpunkt)$/],
  [/^(?:ereignisse|karten|zeiten|uhrzeiten|bilder|endzeiten) (?:ordnen|sortieren)$/, /^(?:(?:richtige|korrekte) )?(?:reihenfolge|sortierung|abfolge)$/],
  [/^(?:woerter|verben|wortarten|verbformen) markieren$/, /^(?:(?:richtige|korrekte) )?(?:markierung|auswahl|woerter|verben)$/],
  [/^(?:paare|begriffe|bilder|woerter) zuordnen$/, /^(?:(?:richtige|korrekte) )?(?:zuordnung|paare|verbindungen)$/],
  [/^(?:den )?(?:wert|messwert|anteil) (?:auf der skala |am zahlenstrahl )?einstellen$/, /^(?:(?:richtiger|korrekter) )?(?:wert|messwert|anteil)$/]
];
const result=(status,reason)=>({status,reason});
const reject=reason=>result('reject',reason);
const review=reason=>result('review',reason);
function check(candidate,previous=[]) {
  const x=fingerprint(candidate);
  if(!x.action||!x.proof)return reject('Eine beobachtbare Handlung und ein bewertbarer Nachweis fehlen.');
  if(!Array.isArray(previous)||previous.length>10000)return review('Bestand unvollständig. Bisherige Modelle erneut abgleichen.');
  let similar=false;
  for(const row of previous){
    const y=fingerprint(row);
    if(!y.action||!y.proof)continue;
    if(x.action===y.action && x.proof===y.proof){
      if(!x.change||!y.change||x.change===y.change)return reject('Handlung und Nachweis bereits vorhanden. Zahlen, Fach und Titel bilden nur eine Variante.');
      similar=true;
    }
    if(x.challenge&&x.challenge===y.challenge)similar=true;
    if(overlap(x.action,y.action)>=0.72&&overlap(x.proof,y.proof)>=0.65)similar=true;
  }
  if(basic.some(([a,b])=>a.test(x.action)&&b.test(x.proof)))
    return reject('Vorhandener Grundtyp mit unverändertem Leistungsnachweis.');
  if(similar)return review('Ähnliche Handlung und Bewertung. Geänderte Folgeentscheidung am Gegenfall nachweisen.');
  const known=familiar.find(([p])=>p.test(x.action));
  const effect=x.change||x.challenge;
  if(!effect||effect===x.action||effect===x.proof||
      /^(?:neue? |andere? )?(?:farbe|titel|optik|thema|zahlen|medien|kontext|geschichte|fach)$/.test(effect))
    return review('Welche Konsequenz der ersten Handlung verändert den nächsten zulässigen Schritt?');
  const bridge=/abhaeng|bewirk|aender|veraender|folg|entscheid|bestimm|ausschlies|ausgeschlossen|widerleg|verwerf|widerspr|zulaess|auswirk|moeglich|unterscheid|entkraeft|beeinfluss|vorhersag|prognose|erklaer|wenn |dann |dadurch |schliesst|erzwingt|bleib|messung|messwert|nachweis/;
  if(known&&!bridge.test(effect))return review(known[1]+' bereits vorhanden. Mehrwert am gekoppelten Versuch zeigen.');
  if(!bridge.test(effect)||x.proof===x.action)return review('Folgezustand und eigenen fachlichen Nachweis prüfen.');
  return result('candidate','Getrennte Gegenprüfung mit zwei Zuständen und identischer Folgeeingabe erforderlich. Keine Freigabe.');
}
module.exports={check};
