/* Test emblem resolution and legacy save compatibility without a browser. */
const assert=require('node:assert/strict'), vm=require('node:vm'), fs=require('node:fs');
const macros={},events={};const sandbox={setup:{},Macro:{add(n,m){macros[n]=m}},document:{},jQuery:()=>({on(n,...args){events[n]=args.at(-1)}})};
vm.runInNewContext(fs.readFileSync(require('node:path').join(__dirname,'../src/js/71_identity.js'),'utf8'),sandbox);
const I=sandbox.setup.ObserverIdentity;let n=0;const check=(v)=>{assert.ok(v);n++};
for(const [id,old] of [['orbit','🕵️‍♂️'],['intersection','🕵️‍♀️'],['constellation','🦉'],['lattice','📜']]){check(I.resolve(old).id===id);check(I.resolve(id).legacy===old);check(I.svgString(id)===I.svgString(old));check(I.svgString(id).includes('viewBox="0 0 100 100"'));}
check(I.resolve(null).id==='orbit');check(I.resolve('unknown').id==='orbit');check(new Set(['orbit','intersection','constellation','lattice'].map(I.svgString)).size===4);check(typeof macros.observeremblem.handler==='function');console.log('PASS:',n,'identity mapping / SVG checks (not browser rendering)');
