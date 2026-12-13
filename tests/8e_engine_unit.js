const fs=require('fs');const path=require('path');
const src=fs.readFileSync(path.resolve(__dirname,'../experiments/laboratory/engine.js'),'utf8');
const result=eval(src+'\nEngine.selftest()');
for(const r of result) console.log(r[0],r[1]?'PASS':'FAIL',r[2]||'');
if(result.some(r=>!r[1]))process.exitCode=1;
