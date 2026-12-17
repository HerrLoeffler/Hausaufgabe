// Usage: node bundle.cjs <classroom/vendor/import-v1 directory> [destination]
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(process.argv[2]||path.join(__dirname,'../../../artifacts/staging-parity-20261209/simple-import-ae4bb603/stage/candidate/classroom/vendor/import-v1'));
const manifest=JSON.parse(fs.readFileSync(path.join(root,'MANIFEST.json')));
function read(file,enc='utf8') {
 const b=fs.readFileSync(path.join(root,file));
 if(crypto.createHash('sha256').update(b).digest('hex')!==manifest.files.find(f=>f.path===file)?.sha256)throw Error('Check vendor '+file);
 return b.toString(enc);
}
const local=p=>fs.readFileSync(path.join(__dirname,p),'utf8');
const parts=[
 '/* Tesseract.js Core 7.0.0 + German tessdata_fast 4.1.0, Apache 2.0',
 read('core/LICENSE'),read('lang/LICENSE'),'*/',
 '(function(){',
 read('core/tesseract-core-lstm.js'),
 'const wasm64="'+read('tesseract/dist/tesseract-core-lstm.wasm','base64')+'";',
 'const deu64="'+read('lang/deu.traineddata','base64')+'";',
 local('detect.js'),local('browser.js'), '})();'
];
const out=parts.join('\n');
if(/<\/script/i.test(out))throw Error('Unsafe in inline HTML');
fs.writeFileSync(process.argv[3]||path.join(__dirname,'ocr.bundle.js'),out);
