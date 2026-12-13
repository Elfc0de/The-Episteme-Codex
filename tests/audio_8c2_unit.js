const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm'),path=require('path');
let n=0, intervals=[], players=[], prefs={}, events={};
class FakeAudio {
 constructor(src){this.src=src;this.volume=1;this.listeners={};this.paused=true;players.push(this);}
 addEventListener(ev,fn){this.listeners[ev]=fn;}
 play(){this.paused=false;return Promise.resolve();}
 pause(){this.paused=true;}
 removeAttribute(){this.src='';}
 load(){}
}
const sandbox={setup:{},State:{passage:'Start'},localStorage:{getItem:k=>prefs[k],setItem:(k,v)=>prefs[k]=v},document:{querySelector(){return null},addEventListener(ev,fn){events[ev]=fn;}},jQuery:()=>({on(ev,...args){events[ev]=args.at(-1);}}),Audio:FakeAudio,setInterval(fn){intervals.push(fn);return fn;},clearInterval(fn){intervals=intervals.filter(i=>i!==fn);}};
vm.createContext(sandbox);vm.runInContext(fs.readFileSync(path.join(__dirname,'../src/js/80_audio.js'),'utf8'),sandbox);
const A=sandbox.setup.AudioDirector,check=(condition,msg)=>{assert.ok(condition,msg);n++};
function ticks(){for(let i=0;i<80;i++)intervals.slice().forEach(fn=>fn());}
function alive(src){return players.find(p=>p.src===src&&!p.paused);}
for(const [p,m,a] of [['Start','discovery',null],['Hub','sanctuary',null],['Case1_Desk','sanctuary',null],['Case1_Notebook','sanctuary',null],['Case1_Prism','discovery',null],['Case1_Scriptorium','discovery',null],['Case1_Atlas','discovery',null],['Case1_Concordantia','discovery',null],['Case1_Night','emergent','wind'],['Case1_End','discovery',null],['Mind_Codex','discovery',null],['Case1_Mod_Naive',null,null]]){const s=A.scene(p);check(s.music===m&&s.ambient===a,p);}
A.route('Start');check(players.length===0,'silent initially');A.toggle();ticks();check(!!alive('audio/music/sb_Discovery.mp3'),'main theme');check(alive('audio/music/sb_Discovery.mp3').volume===.35,'music volume');A.route('Hub');ticks();check(!alive('audio/music/sb_Discovery.mp3'),'old theme released');const desk=alive('audio/music/sb_sanctuary.mp3');check(!!desk,'new theme');A.route('Case1_Desk');ticks();check(alive('audio/music/sb_sanctuary.mp3')===desk,'same music preserved');check(!alive('audio/ambient/fire.wav'),'no fire');A.volume('music',20);ticks();check(desk.volume===.2,'volume');A.studyPanel(true);ticks();check(desk.volume===0&&!desk.paused,'study silent without restart');const before=players.length;A.sfx('click');check(players.length===before,'quiet study suppresses sfx');A.studyPanel(false);ticks();check(alive('audio/music/sb_sanctuary.mp3')===desk&&desk.volume===.2,'study restores same player');A.route('Case1_Prism');ticks();check(!!alive('audio/music/sb_Discovery.mp3'),'library theme');check(!alive('audio/ambient/library.wav'),'library no extra ambience');A.milestone('a_c1_prism_complete');check(!!alive('audio/sfx/reveal.wav'),'reward');A.milestone('a_c1_letter_open');check(!!alive('audio/sfx/seal.wav'),'seal');const m=alive('audio/music/sb_Discovery.mp3');m.listeners.error();ticks();check(!alive('audio/music/sb_Discovery.mp3'),'missing music released');A.route('Case1_Night');ticks();check(!!alive('audio/ambient/wind.wav'),'experiment ambience');A.toggle();ticks();check(players.every(p=>p.paused),'all silent');check(JSON.parse(prefs['episteme.audio.v1']).enabled===false,'prefs saved');console.log('PASS:',n,'audio state checks (mock media, not browser playback)');
