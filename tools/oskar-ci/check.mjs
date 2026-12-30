// Executed inside an isolated container with no workspace, network or credentials.
import fs from 'node:fs';
const {code, inputs}=JSON.parse(fs.readFileSync(0,'utf8'));
const send=process.stdout.write.bind(process.stdout);
const freeze=x=>{
  if(x && typeof x==='object'){ Object.freeze(x); Object.values(x).forEach(freeze); }
  return x;
};
const run=Function('"use strict";\n'+code.replace(/^export\s+/, '')+'\nreturn run;')();
const results=inputs.map(x=>{
  try {
    const a=run(freeze(x)), b=run(x);
    if(a===undefined || JSON.stringify(a)!==JSON.stringify(b))return {fault:'unstable'};
    return {value:a};
  } catch {return {fault:'exception'};}
});
send(JSON.stringify(results));
