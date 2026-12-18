/* Run node tests/polish_unit.js. DOM and time are simulated. */
const fixture=require('node:fs').readFileSync(require('node:path').join(__dirname,'mind_unit.js'),'utf8');
const end=fixture.indexOf('const J = ');if(end<0)throw Error('Missing fixture');
new Function('require','__dirname',fixture.slice(0,end)+'\n('+test.toString()+')();')(require,__dirname);
function test(){
 const hooks={},frames=new Map(),pref={matches:false,addEventListener(){},removeEventListener(){}};
 let now=0,id=0,page=null,dialog=null,resize,closed=false;
 ctx.document.querySelector=q=>q.startsWith('#passages')?page:dialog;
 ctx.jQuery=()=>({on(k,f){(hooks[k]??=[]).push(f);return this},one(k,f){return this.on(k,f)}});
 ctx.Dialog.close=()=>{closed=true;fire(':dialogclosing')};
 ctx.performance={now:()=>now};ctx.window.matchMedia=ctx.matchMedia=()=>pref;
 ctx.requestAnimationFrame=f=>{frames.set(++id,f);return id};ctx.cancelAnimationFrame=i=>frames.delete(i);
 ctx.ResizeObserver=class{constructor(f){resize=f}observe(){}disconnect(){}};
 const step=t=>{now=t;const tasks=[...frames.values()];frames.clear();tasks.forEach(f=>f(now))};
 function fire(k){(hooks[k]||[]).forEach(f=>f())}
 Object.defineProperties(El.prototype,{firstElementChild:{get(){return this.children[0]}},viewBox:{get(){return {baseVal:{x:0,y:0,width:400,height:388}}}}});
 Object.assign(El.prototype,{
   querySelectorAll(s){return findAll(this,x=>s.startsWith('.')?x.classes.has(s.split('[')[0].slice(1))&&(!s.includes('[')||x.attrs['data-lens']==='0'):x.tagName===s.toUpperCase())},
   querySelector(s){return this.querySelectorAll(s)[0]},
   closest(s){return s==='.ec-mind-shell'&&this===dialog?dialog:this.parentElement?.classes.has(s.slice(1))?this.parentElement:null},
   cloneNode(deep){let c=svg(this.tagName,this.attrs);c.className=this.className;if(deep)this.children.forEach(e=>c.appendChild(e.cloneNode(true)));return c},
   removeAttribute(k){delete this.attrs[k];if(k==='class')this.classes.clear()},
   insert(x,offset){const p=this.parentElement;p.children.splice(p.children.indexOf(this)+offset,0,x);x.parentElement=p},
   before(x){this.insert(x,0)},after(x){this.insert(x,1)},remove(){this.parentElement.children=this.parentElement.children.filter(x=>x!==this)},
   getBoundingClientRect(){return {width:380,height:300,left:0,top:0,bottom:300}},
   getTotalLength(){return 400},getPointAtLength(x){return {x,y:0}},focus(){},scrollIntoView(){}
 });
 let dots=0,sheets=0;
 ctx.devicePixelRatio=1;
 El.prototype.getContext=()=>new Proxy({arc(){dots++},clip(){sheets++},createLinearGradient(){return {addColorStop(){}}},createRadialGradient(){return {addColorStop(){}}}},{get:(o,k)=>o[k]||(()=>{})});
 const old=ctx.setup.UI.svg;ctx.setup.UI.svg=(t,a)=>{let x=old(t,a);x.style.getPropertyValue=k=>x.style[k];return x};
 for(const n of ['72_motion','73_birth','75_constellation_text','76_constellation','77_galileo'])vm.runInContext(fs.readFileSync(path.join(ROOT,'src/js',n+'.js'),'utf8'),ctx);
 const syn=ctx.setup.Motion.synthesis, X=ctx.setup.Constellation;
 reset();page=syn();fire(':passagedisplay');assert(!page.querySelector('.ep111-center'));assert(!X.allowed());
 scenario();C.logActivity('case1','a_c1_debate_calibrate','test','test');
 const scene=X.scene();step(0);
 const link=scene.querySelector('.ep111-survey');assert(link.hidden);
 const sidebar=fs.readFileSync(path.join(ROOT,'src/passages/StoryCaption.tw'),'utf8');
 assert(sidebar.includes('href="'+link.href+'" target="_blank" rel="noopener noreferrer"'));assert(link.href.includes('/viewform?'));assert.equal(link.target,'_blank');assert.equal(link.rel,'noopener noreferrer');
 scene.querySelector('.ec11-A').click();scene.querySelector('.ec11-law').click();
 const tip=()=>scene.querySelector('.ec11-hot').children[4].attrs.cx;
 step(330);assert.equal(Number(tip()),100);resize();step(660);assert.equal(Number(tip()),200);step(990);assert.equal(Number(tip()),300);
 pref.matches=true;resize();assert.equal(frames.size,0);assert.equal(scene.querySelectorAll('.ep111-marker').length,2);pref.matches=false;
 scene.querySelector('.ec11-primary').click();assert(C.did('a_c1_completed'));assert(!link.hidden);assert(!scene.querySelector('.ep111-layer'));
 const ev=JSON.stringify(c1().evidence),tools=JSON.stringify(state().tools);
 fire(':passageinit');page=syn();assert(!page.querySelector('.ep111-center'));fire(':passagedisplay');
 const core=page.querySelector('.ep111-center'),action=page.querySelector('.ep111-action');assert(core);core.click();
 assert.equal(action.textContent,'Παράλειψη κίνησης');assert.equal(page.querySelector('.ep111-layer').querySelectorAll('polygon').length,0);
 const film=page.querySelector('.ep112-birth');assert(film);assert.equal(dots,460);assert.equal(sheets,0);
 for(let i=0;i<72;i++)step(now+250);
 assert(sheets>0);assert(!c1().galileoProjectionSeen);
 for(let i=0;i<6;i++)step(now+250);
 assert(film.style.transform.includes('-32.73'));assert(page.querySelector('.ep111-layer').children[0].style.opacity>0);
 for(let i=0;i<3;i++)step(now+250);
 assert(!page.querySelector('.ep112-birth'));assert(c1().galileoProjectionSeen);assert(!page.querySelector('.ep111-layer'));assert(page.classList.contains('ep111-docked'));
 action.click();step(now+250);action.click();assert.equal(frames.size,0);
 delete c1().galileoProjectionSeen;dialog=syn();fire(':dialogopened');dialog.querySelector('.ep111-center').click();step(now+250);fire(':dialogclosing');assert.equal(frames.size,0);assert(!c1().galileoProjectionSeen);
 dialog=syn();fire(':dialogopened');pref.matches=true;dialog.querySelector('.ep111-center').click();assert(c1().galileoProjectionSeen);assert.equal(frames.size,0);
 const wrap=h('div','ec-mind-shell');wrap.appendChild(dialog);wrap.appendChild(X.entry(true)).click();assert(closed);assert.equal(played.at(-1),'Case1_Modern');
 assert.equal(JSON.stringify(c1().evidence),ev);assert.equal(JSON.stringify(state().tools),tools);
 console.log('PASS links, modal, flow, resize, reduced motion, gate, projection, docking, replay, skip, cancel, state')
}