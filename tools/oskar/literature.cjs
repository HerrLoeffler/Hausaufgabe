'use strict';
// A single bibliographic query per refresh. Never forward a teacher prompt, task, URL or response.
const queries=[
 ['transfer learning multiple representations mathematics secondary school','Darstellungen vergleichen'],
 ['worked examples error analysis mathematics students','Fehler in Lösungswegen'],
 ['multiple source comprehension secondary students conflicting evidence','Widersprüche zwischen Quellen'],
 ['collaborative argumentation evidence science education','Begründungen in Naturwissenschaften'],
 ['formative assessment problem solving strategy choice mathematics','Lösungswege auswählen'],
 ['student usability interactive assessment accessibility','Bedienbarkeit interaktiver Aufgaben']
];
function topic(l){
 if(l.repeat==='Dreisatz')return 4;
 const r=l.rows.filter(r=>r.issue).at(-1);
 if(r&&/Bedienung|Unklar/.test(r.issue))return 5;
 if(r&&/witness|fair/.test(r.kind))return 2;
 if(r&&/atoms|lever|habitat/.test(r.kind))return 3;
 return (l.serial+(l.studies?.length||0))%queries.length
}
async function lookup(l,get=fetch){
 const [query,scope]=queries[topic(l)];
 const url=new URL('https://api.crossref.org/works');
 url.search=new URLSearchParams({'query.bibliographic':query,rows:'5',filter:'type:journal-article',select:'DOI,title,published'}).toString();
 const response=await get(url.href,{redirect:'error',signal:AbortSignal.timeout(5500),headers:{Accept:'application/json','User-Agent':'GradeCrew-Methods/1.0'}});
 if(!response.ok||!response.headers.get('content-type')?.includes('json'))return [];
 const chunks=[];let len=0;
 for await(const b of response.body){len+=b.byteLength;if(len>65000)return [];chunks.push(b)}
 const records=JSON.parse(Buffer.concat(chunks).toString()).message?.items;
 if(!Array.isArray(records))return [];
 const out=[];
 for(const paper of records){
  const title=paper.title?.[0],doi=paper.DOI,year=paper.published?.['date-parts']?.[0]?.[0];
  if(typeof title!=='string'||title.length<10||title.length>210||/[<>@{}\u0000-\u001f]|https?:/i.test(title)||
    typeof doi!=='string'||!/^10\.\d{4,9}\/[a-zA-Z0-9._;()\/-]{3,160}$/.test(doi)||doi.includes('..')||
    !Number.isInteger(year)||year>new Date().getFullYear()||year<1900||out.some(r=>r.doi===doi))continue;
  out.push({name:'Crossref '+(out.length+1),url:'https://doi.org/'+doi,doi,scope,year,title,methods:[scope+' · Titelfund '+year+' · '+title],state:'current',checked:new Date().toISOString(),metadataOnly:true});
  if(out.length>=3)break
 }
 return out
}
async function update(refresh,l,previous,get){
 const [fixed,papers]=await Promise.all([refresh(previous,get),lookup(l,get).catch(()=>[])]);
 return [...fixed,...papers]
}
module.exports={update,topic,lookup};
