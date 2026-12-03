const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'../../..'),proof=JSON.parse(fs.readFileSync(path.join(__dirname,'source-binding.json')));
for(const row of [...proof.files,...proof.handlerSourceComparison]){
 const actual=crypto.createHash('sha256').update(fs.readFileSync(path.join(root,row.path))).digest('hex');
 if(actual!==row.sha256)throw Error('Diagnosis source differs: '+row.path+'. Run in isolated f723e71 runtime checkout with this evidence directory; do not infer a current release from this historical test.');
}
