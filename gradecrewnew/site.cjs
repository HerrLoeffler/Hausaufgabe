// Usage: node site.cjs ORIGINAL_WORKSPACE BUILD_DIRECTORY GIT_COMMIT [PREVIOUS_VERSION]
const fs=require('node:fs'),path=require('node:path'),z=require('node:zlib'),c=require('node:crypto'),assert=require('node:assert/strict');
const [file,dir,commit,prev='empty']=process.argv.slice(2);
assert.match(commit,/^[0-9a-f]{40}$/);assert.match(prev,/^(empty|[0-9a-f]{16})$/);
const orig=fs.readFileSync(file);
const sha=b=>c.createHash('sha256').update(b).digest('hex');
assert.equal(sha(z.gzipSync(orig,{level:9})),'e42895e1bafd83e785380d0989c153310dcc11c0fbfa7c6f0f8e0d3010be0bdf');
const integration='<link rel="stylesheet" href="/new/account.css"><script defer src="/new/account.js"></script>';
const workspace=orig.toString().replace('</head>',integration+'</head>');
assert.ok(workspace.includes(integration));assert.ok(Buffer.from(workspace.replace(integration,'')).equals(orig));
fs.mkdirSync(dir,{recursive:false});fs.mkdirSync(path.join(dir,'new'));
require('node:child_process').execFileSync(process.execPath,[path.join(__dirname,'bundle.cjs'),path.resolve(dir,'index.html')]);
fs.writeFileSync(path.join(dir,'workspace.html'),workspace);
for(let f of ['account.css','account.js','assets/schule.webp'])fs.copyFileSync(path.join(__dirname,f),path.join(dir,'new',path.basename(f)));
const hashes=Object.fromEntries(['index.html','workspace.html','new/account.js','new/account.css','new/schule.webp'].map(p=>['/'+p,sha(fs.readFileSync(path.join(dir,p)))]));
fs.writeFileSync(path.join(dir,'manifest.json'),JSON.stringify({commit,prev,hashes}));
fs.copyFileSync(path.join(__dirname,'hosting.py'),path.join(dir,'hosting.py'));
console.log('gradecrewnew.web.app',commit,prev,hashes);
