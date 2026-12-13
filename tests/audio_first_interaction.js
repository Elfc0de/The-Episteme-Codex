const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm'),path=require('path');
const code=fs.readFileSync(path.join(__dirname,'../src/js/80_audio.js'),'utf8');
function boot(saved){const players=[],events={},handlers={};let stored=saved?JSON.stringify(saved):null;class Audio{constructor(src){this.src=src;this.volume=1;players.push(this);}addEventListener(){}play(){this.played=true;return Promise.resolve();}pause(){}removeAttribute(){}load(){}}
const ctx={setup:{},State:{passage:'Start'},localStorage:{getItem:()=>stored,setItem:(k,v)=>stored=v},document:{querySelector:()=>null,addEventListener:(e,f)=>events[e]=f},jQuery:()=>({on:(e,...a)=>handlers[e+':'+(a.length>1?a[0]:'')]=a.at(-1)}),Audio,setInterval:()=>1,clearInterval:()=>{}};vm.createContext(ctx);vm.runInContext(code,ctx);ctx.setup.AudioDirector.route('Start');return {players,click:(toggle=false)=>{events.click({target:{closest:()=>toggle?{}:null}});if(toggle)handlers['click:[data-audio-toggle]']();},pref:()=>JSON.parse(stored),route:p=>ctx.setup.AudioDirector.route(p)};}
let a=boot();assert.equal(a.players.length,0);a.click();assert.equal(a.players[0].src,'audio/music/sb_discovery.mp3');assert.equal(a.pref().enabled,true);a.click();assert.equal(a.players.length,1);a.route('Hub');assert.equal(a.players[1].src,'audio/music/sb_sanctuary.mp3');
let b=boot({enabled:false,music:35});b.click();assert.equal(b.players.length,0);b.click(true);assert.equal(b.players[0].src,'audio/music/sb_discovery.mp3');assert.equal(b.pref().enabled,true);
let c=boot({enabled:true,music:20});c.click();assert.equal(c.players[0].src,'audio/music/sb_discovery.mp3');assert.equal(c.pref().music,20);
let e=boot();e.click(true);assert.equal(e.players.length,1);assert.equal(e.pref().enabled,true);
let f=boot({enabled:true});f.click(true);assert.equal(f.players.length,1);assert.equal(f.pref().enabled,true);f.click(true);assert.equal(f.pref().enabled,false);
console.log('PASS: 14 first-interaction assertions (mock audio)');
