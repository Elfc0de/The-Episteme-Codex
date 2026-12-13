/* 7e host handshake and actual renderer script, with simulated Canvas/DOM. Not a visual browser test. */
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
let count=0; const check=(v)=>{assert.ok(v);count++};
const handlers=new Map(), timers=new Map();let tid=0;
function element(){return {classList:{values:new Set(),add(c){this.values.add(c)}},children:[],appendChild(e){this.children.push(e)},setAttribute(k,v){this[k]=v},remove(){this.removed=true}}}
const window={addEventListener(k,f){handlers.set(k,f)},removeEventListener(k,f){if(handlers.get(k)===f)handlers.delete(k)}};
const frames=[];const document={createElement(tag){const e=element();e.srcdoc='';e.contentWindow={messages:[],postMessage(m){this.messages.push(m)}};frames.push(e);return e}};
const ctx={setup:{},document,window,setTimeout(f){timers.set(++tid,f);return tid},clearTimeout(i){timers.delete(i)}};
const code=fs.readFileSync(path.join(__dirname,'../src/js/73_birth.js'),'utf8');vm.runInNewContext(code,ctx);
const root=element();ctx.setup.Birth.attach(root,false);const frame=frames[0];check(frame.sandbox==='allow-scripts');check(root.children.length===1);check(frame.srcdoc.includes('00:18'));check(!/<\/script/i.test(code));
ctx.setup.Birth.command(root,true);check(frame.contentWindow.messages.length===0);
handlers.get('message')({source:{},data:{type:'ec-birth-ready'}});check(!root.classList.values.has('ec-birth-ready'));
handlers.get('message')({source:frame.contentWindow,data:{type:'ec-birth-ready'}});check(root.classList.values.has('ec-birth-ready'));check(frame.contentWindow.messages[0].play===true);check(!handlers.has('message'));check(timers.size===0);
ctx.setup.Birth.command(root,false);check(frame.contentWindow.messages[1].play===false);ctx.setup.Birth.attach(root,true);check(frames.length===1);
const root2=element();ctx.setup.Birth.attach(root2,true);const frame2=frames[1];[...timers.values()][0]();check(frame2.removed);check(!root2.classList.values.has('ec-birth-ready'));ctx.setup.Birth.command(root2,true);check(frames.length===3);
const script=frame.srcdoc.match(/<script>([\s\S]*?)<\/script>/)[1];
let paints=0;const grad={addColorStop(){}};const canvasCtx=new Proxy({createRadialGradient(){return grad},createLinearGradient(){return grad}}, {get(t,k){return k in t?t[k]:(...a)=>{if(k==='arc'||k==='fillRect')paints++}},set(t,k,v){t[k]=v;return true}});
const events={}, elements={};const canvas={getContext:()=>canvasCtx,getBoundingClientRect:()=>({width:750,height:650})};
function el(id){return elements[id]??=(id==='sky'?canvas:{style:{},setAttribute(k,v){this[k]=v}})}
const doc={hidden:false,getElementById:el,querySelectorAll:()=>Array.from({length:4},()=>({style:{}})),createElement:()=>({getContext:()=>canvasCtx}),addEventListener(k,f){events[k]=f}};
const parent={messages:[],postMessage(m){this.messages.push(m)}};let scheduled=null;
const runner={document:doc,parent,window:{addEventListener(k,f){events[k]=f}},devicePixelRatio:1,matchMedia:()=>({matches:false,addEventListener(){}}),requestAnimationFrame:f=>{scheduled=f;return 1},cancelAnimationFrame:()=>{scheduled=null}};
vm.runInNewContext(script,runner);check(parent.messages[0].type==='ec-birth-ready');check(el('time').textContent==='00:18');check(el('verse').textContent==='Το μοτίβο γίνεται ένας τρόπος να βλέπεις.');check(paints>1000);events.message({source:{},data:{type:'ec-birth-command',play:true}});check(el('time').textContent==='00:18');events.message({source:parent,data:{type:'ec-birth-command',play:true}});check(el('time').textContent==='00:00');check(typeof scheduled==='function');scheduled(1000);scheduled(7000);check(el('time').textContent==='00:06');check(el('phase').innerHTML.includes('Συσχέτιση'));el('skip').onclick();check(el('time').textContent==='00:18');check(scheduled===null);el('replay').onclick();check(el('time').textContent==='00:00');el('motion').onclick();check(el('time').textContent==='00:18');check(el('motion')['aria-pressed']==='true');
console.log('PASS:',count,'Birth host/Canvas simulation checks (not browser rendering)');
