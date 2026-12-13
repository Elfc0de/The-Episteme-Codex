const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
(async()=>{
const players=[],events={},handlers={},status={textContent:''},button={textContent:'',setAttribute(){}};let first=true;
class Audio{constructor(src){this.src=src;this.volume=1;players.push(this)}addEventListener(){}play(){if(first){first=false;return Promise.reject(Object.assign(new Error('blocked'),{name:'NotAllowedError'}))}return Promise.resolve()}pause(){}removeAttribute(){}load(){}}
const doc={querySelector:()=>null,querySelectorAll:s=>s.includes('status')?[status]:s.includes('toggle')?[button]:[],addEventListener:(e,f)=>events[e]=f};
const ctx={setup:{},State:{passage:'Start'},localStorage:{getItem:()=>null,setItem(){}},document:doc,jQuery:()=>({on:(e,...a)=>handlers[e+':'+(a.length>1?a[0]:'')]=a.at(-1)}),Audio,setInterval:()=>1,clearInterval(){}};
vm.createContext(ctx);vm.runInContext(fs.readFileSync('src/js/80_audio.js','utf8'),ctx);ctx.setup.AudioDirector.route('Start');const click=()=>events.click({target:{closest:()=>null}});click();await Promise.resolve();await Promise.resolve();assert.match(status.textContent,/browser/);assert.match(button.textContent,/ξανά/);click();await Promise.resolve();await Promise.resolve();assert.equal(players.length,2);assert.match(status.textContent,/Αναπαραγωγή: Discovery/);console.log('PASS: blocked playback is retryable, and status reflects resolved play()');
})().catch(e=>{console.error(e);process.exitCode=1});
