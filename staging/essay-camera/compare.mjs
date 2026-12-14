// Offline comparison for already authorised pairs. Report counts only, never raw text.
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
export function distance(a,b){
  const row=Array.from({length:b.length+1},(_,i)=>i);
  for(let i=1;i<=a.length;i++){
    let previous=i-1;row[0]=i;
    for(let j=1;j<=b.length;j++){
      const saved=row[j];
      row[j]=Math.min(saved+1,row[j-1]+1,previous+Number(a[i-1]!==b[j-1]));
      previous=saved;
    }
  }
  return row[b.length];
}
const clean=s=>s.normalize('NFC').replace(/\r\n?/g,'\n').trim();
const flat=s=>clean(s).replace(/\s+/gu,' ');
const tokens=s=>flat(s).match(/[\p{L}\p{M}]+/gu)??[];
const split=s=>clean(s).split(/\n[ \t]*\n+/gu).map(flat);
export function compare(rows){
  if(!Array.isArray(rows)||!rows.length)throw Error('Missing reference pages');
  const result={pages:0,missing:0,characters:0,edits:0,exactText:0,exactParagraphs:0,exactHeading:0,headings:0,probes:0,preserved:0};
  for(const {reference,transcript,heading=false,misspellings=[]} of rows){
    if(!flat(reference))throw Error('Empty reference');
    const actual=transcript??'';
    const a=Array.from(flat(reference)),b=Array.from(flat(actual));
    const edits=distance(a,b);
    result.pages++;result.missing+=Number(!b.length);
    result.characters+=a.length;result.edits+=edits;
    result.exactText+=Number(!edits);
    result.exactParagraphs+=Number(JSON.stringify(split(reference))===JSON.stringify(split(actual)));
    if(heading){
      result.headings++;
      result.exactHeading+=Number(clean(reference).split('\n')[0]===clean(actual).split('\n')[0]);
    }
    const source=tokens(reference),read=tokens(actual);
    for(const word of new Set(misspellings)){
      // Only score unique probes with their immediate neighbours unchanged.
      const k=source.indexOf(word);
      if(k<0||source.lastIndexOf(word)!==k)throw Error('Expected unique reference probe');
      const left=Math.max(k-1,0),context=source.slice(left,k+2);
      result.probes++;
      result.preserved+=Number(read.some((_,i)=>context.every((v,j)=>read[i+j]===v)));
    }
  }
  return {...result,characterErrorRate:result.edits/result.characters};
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)
  console.log(JSON.stringify(compare(JSON.parse(readFileSync(process.argv[2],'utf8')))));
