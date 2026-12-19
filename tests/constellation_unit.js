/* DEV-11 · run with node tests/constellation_unit.js.
   Reuse only the DOM fixture and test-state constructors of the validated MindKit tests. */
const fixtureFS=require('node:fs'), fixturePath=require('node:path');
const fixture=fixtureFS.readFileSync(fixturePath.join(__dirname,'mind_unit.js'),'utf8');
const marker=fixture.indexOf('const J = ');
if(marker<0)throw Error('Missing scenario fixture');
const run=new Function('require','__dirname',fixture.slice(0,marker)+'\n('+test.toString()+')();');
run(require,__dirname);
function test(){
Object.defineProperty(El.prototype,'firstElementChild',{get(){return this.children[0]}});
Object.assign(El.prototype,{
 querySelectorAll(s){return findAll(this,x=>s.startsWith('.')?x.classes.has(s.slice(1)):x.tagName===s.toUpperCase())},
 querySelector(s){return this.querySelectorAll(s)[0]},
 cloneNode(deep){let c=svg(this.tagName,this.attrs);c.className=this.className;if(deep)this.children.forEach(e=>c.appendChild(e.cloneNode(true)));return c},
 removeAttribute(k){delete this.attrs[k];if(k==='class')this.classes.clear()},
 getBoundingClientRect(){return {width:380,height:300,left:0,top:0,bottom:300}},
 scrollIntoView(){},focus(){},closest(){return this.parentElement}
});
let events={},onNext=[],root;
ctx.jQuery=()=>({each(){},on(k,f){(events[k]??=[]).push(f)},one(k,f){onNext.push(f)}});
ctx.requestAnimationFrame=f=>f();let observers=0;
ctx.ResizeObserver=class{observe(){}constructor(){observers++}disconnect(){observers--}};
ctx.document.querySelectorAll=q=>q==='#passages .passage'&&root?[root]:[];
ctx.Config.saves={};ctx.State.history=[{}];ctx.State.activeIndex=0;
ctx.State.marshalForSave=()=>({index:0,history:ctx.State.history});let session;
ctx.SugarCube={session:{set(key,x){session=JSON.parse(JSON.stringify(x))}}};
for(let file of ['75_constellation_text.js','76_constellation.js','90_misc.js'])vm.runInContext(fs.readFileSync(path.join(ROOT,'src/js',file),'utf8'),ctx,{filename:file});
const X=ctx.setup.Constellation,V=ctx.setup.ConstellationText;
const begin=()=>{scenario();C.logActivity('case1','a_c1_debate_calibrate','test','test')};
const mount=()=>{onNext.splice(0).forEach(f=>f());root=X.scene();assert.equal(observers,1);return root};
reset();assert(!X.allowed());scenario();assert(!X.allowed());begin();assert(X.allowed());
const buttons=(s)=>root.querySelectorAll(s),node=id=>buttons('.ec11-node')['ABCD'.indexOf(id)],law=id=>buttons('.ec11-law')[Number(id[1])-1],select=id=>(id.startsWith('P')?law(id):node(id)).click();
const click=s=>root.querySelector('.ec11-'+s).click();
const current=()=>c1().constellation;
const saved=()=>{let file={state:{index:0,history:[{}]}};ctx.Config.saves.onSave(file);return JSON.parse(JSON.stringify(file.state.history[0].variables))};
// DEV-11.4 — visible narrative, attribution, clear D node, single bottom action.
begin();mount();
const intro=root.querySelector('.ec11-info'),source=intro.querySelector('a'),action=root.querySelector('.ec11-primary');
assert.equal(intro.tagName,'DIV');assert(!intro.hidden);assert(fullText(intro).includes('64%'));
assert.equal(source.href,'https://reutersinstitute.politics.ox.ac.uk/digital-news-report/2025/greece');
assert.equal(source.rel,'noopener noreferrer');assert.equal(source.target,'_blank');
assert.equal(action.parentElement,root.querySelector('.ec11-actions'));assert.equal(buttons('.ec11-primary').length,1);
assert(fullText(node('D')).includes('Η επαναλαμβανόμενη προβολή'));
assert(fullText(node('D')).includes('Θέμα Α: 30 · Β: 2'));
select('D');select('P4');assert(fullText(node('D')).includes('Θέμα Α: 30 · Β: 2 · ?'));
click('primary');assert(intro.hidden);assert.equal(action.textContent,'Επανεξέταση');
click('primary');assert(!intro.hidden);assert.equal(action.textContent,'Σύνθεση');
console.log('PASS DEV-11.4 narrative, D node, source, single bottom synthesis/review');
const table=['Κ—ΚΣ','ΣΚΣΣ','—ΣΚΚ','Σ—ΣΚ'];
for(let rev of [false,true]){
 begin();const ev0=JSON.stringify(c1().evidence);mount();
 for(let [i,a] of [...'ABCD'].entries())for(let j=1;j<=4;j++){
  const p='P'+j,k=a+'-'+p,values=V.pairs[k];
  assert.equal(table[i][j-1],values[0]);const prev=current()?.opened.length||0;
  [rev?p:a,rev?a:p].forEach(select);
  const words=fullText(root.querySelector('.ec11-panel'));
  for(let t of values.slice(1))assert(words.includes(t),k+t);
  assert.equal(current().opened.length,prev+(values[0]==='—'?0:1));
  assert.equal(buttons('.ec11-hot').length+buttons('.ec11-trace').length,current().opened.length)
 }
 assert.equal(current().opened.length,13);
 assert(root.querySelector('.ec11-primary').classList.contains('is-ready'));
 assert.equal(ev0,JSON.stringify(c1().evidence));
 select('A');select('B');assert.equal(current().focus,'B');select('P3');assert.equal(current().focus,'B-P3');assert.equal(current().opened.length,13);
 click('primary');assert.equal(fullText(root.querySelector('.ec11-axiom')).trim(),V.end);assert.equal(buttons('.ec11-trace').length,13);
 click('primary');assert(!current().closed);click('link');assert.equal(current().opened.length,13)
}
begin();mount();click('primary');assert(current().closed&&current().opened.length===0);assert(C.did('a_c1_completed'));assert.equal(state().tools.length,1);assert(!root.classList.contains('is-complete'));
click('primary');select('P1');select('A');select('B');select('P3');
assert.deepEqual(saved(),session.delta[0].variables);
ctx.State.variables=saved();mount();assert.equal(current().opened.length,2);assert.equal(current().focus,'B-P3');assert(fullText(root).includes(V.pairs['B-P3'][1]));
select('D');select('P1');select('C');select('P2');click('primary');assert(root.classList.contains('is-complete'));
ctx.State.variables=saved();mount();assert(current().closed);assert.equal(buttons('.ec11-trace').length,4);assert.equal(state().tools.length,1);
select('P4');select('C');assert(!current().closed);assert.equal(current().opened.length,5);click('back');assert.equal(played.at(-1),'Case1_Scriptorium');root.querySelector('.ec11-actions').querySelector('.ec11-back').click();assert.equal(played.at(-1),'Mind_Codex');
begin();C.logActivity('case1','a_c1_completed','old','old');C.grantTool('tool_galileo_calibration');const before=JSON.stringify(c1().evidence);mount();assert.equal(buttons('.ec11-trace').length,0);click('primary');assert.equal(current().opened.length,0);assert.equal(state().tools.length,1);assert.equal(JSON.stringify(c1().evidence),before);
onNext.splice(0).forEach(f=>f());assert.equal(observers,0);
console.log('PASS DEV11: 32 ordered pairs, 13 unique paths, pending choices, full/early/reopen, snapshots, prior completion, cleanup')

begin();mount();select('A');select('P3');const partial=JSON.stringify(current());const dispatch=()=>events[':passagedisplay'].forEach(f=>f());
ctx.State.passage='Case1_Scriptorium';root=h('section');const tabs=root.appendChild(h('div','station-tabs'));dispatch();dispatch();assert.equal(tabs.querySelectorAll('.ec11-entry').length,1);tabs.children[0].click();assert.equal(played.at(-1),'Case1_Modern');mount();assert.equal(JSON.stringify(current()),partial);
ctx.State.passage='Mind_Codex';root=h('section','mind-codex');root.appendChild(ctx.setup.Motion.synthesis());macros.ep11entry.handler.call({output:root});const lens=root.querySelector('.ec-syn-choice');lens.click();const beforeToggle=lens.getAttribute('aria-pressed');root.querySelector('.ec11-entry').click();mount();root=h('section','mind-codex');root.appendChild(ctx.setup.Motion.synthesis());dispatch();assert.equal(root.querySelector('.ec-syn-choice').getAttribute('aria-pressed'),beforeToggle);assert.equal(JSON.stringify(current()),partial);assert(K.mapAvailable());assert(K.mapPanel({open:true}).open);
console.log('PASS library link, permanent synthesis toggle and map');

begin();mount();
const pairs=['A-P1','B-P2','C-P3','D-P4'];
for(let key of pairs){
 let [a,p]=key.split('-');const nd=node(a).querySelector('svg').children.length;
 select(a);select(p);const example=root.querySelector('.ec11-example');
 assert(fullText(example).includes(V.nodes[a][2]));assert(node(a).querySelector('svg').children.length>nd);
 assert.equal(root.querySelectorAll('.ec11-hot').length,1);
 if(a==='C')assert(fullText(example).includes('άγνωστος')&&!fullText(example).includes('0 ελέγχους'));
 if(a==='D')assert(fullText(example).includes('Λοιπές πληροφορίες: άγνωστες'))
}
click('primary');assert(root.classList.contains('is-complete'));assert.equal(buttons('.ec11-trace').length,4);
console.log('PASS 4 SVG transformations, primary-only closure')

}
