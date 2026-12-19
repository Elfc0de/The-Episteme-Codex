'use strict';
const Store=(()=>{
const {LABELS,OPTIONS,marks,targets}=Engine;
const teacher=OPTIONS.teacherMode&&new URLSearchParams(location.search).get('teacher')==='1';
const key='episteme.c1.lab.v2',listeners=new Set();
const embedded=window.parent!==window;
let imports=[];
const copy=x=>JSON.parse(JSON.stringify(x));
const slot=()=>({plateId:null,picks:[]});
function fresh(){
 const config={target:'tower',lens:0,rotation:0,focus:20};
 return {config,seen:{},hs:Hints.initial(),hint:null,help:null,meaning:null,meaningOpen:false,plates:embedded?imports.map((p,i)=>Engine.record(p,p.observer,p.method,true,i+1)):[Engine.record({...config,focus:62},'Εγώ','scope',true,1),
 Engine.record({...config,focus:null,lens:null,rotation:null},'Μάρτυρας','near',true,2)],
 slots:[slot(),slot()],overlay:{on:false,mix:50,active:0},factor:null,relation:null,
 events:[],relations:[],started:Date.now(),unread:0,newLinks:0,feedback:'',code:'',highlight:null,serial:0}
}
let state=fresh(),thumb;
const current=()=>state.relations.filter(r=>r.ok&&!r.duplicate&&!r.withdrawn);
const plate=id=>state.plates[id-1];
function snapshot(){return copy(state)}
function emit(type){
 if(!embedded)try{sessionStorage.setItem(key,JSON.stringify(state))}catch(e){}
 for(const fn of listeners)fn(type)
}
function restore(data){
 const s={...fresh(),...copy(data)};
 if(!Array.isArray(data.plates)||!Array.isArray(data.events)||!Array.isArray(data.relations))throw Error('Ελλιπές αρχείο');
 s.serial=Math.max(s.serial,...s.events.map(e=>e.n||0));
 if(!data.started)s.started=Date.now()-Math.max(0,...s.events.map(e=>e.t||0));
 for(const e of s.events){
  if(e.type==='lens_change'&&'repairOnly' in e){
   e.beforeEvidence=e.repairOnly;
   delete e.repairOnly
  }
  if(e.type==='incomplete'&&!e.reason)e.reason='missing'
 }
 if(data.repaired==null)s.repaired=s.events.some(e=>e.beforeEvidence);
 if(data.confounded==null)s.confounded=s.events.some(e=>e.code==='E_DIFF'&&TeacherView.failureCode(e,s.plates)==='E_DIFF');
 if(!Array.isArray(s.slots)||s.slots.length!==2||!s.config||!s.overlay||!Array.isArray(s.events)||!Array.isArray(s.relations))throw Error('Μη έγκυρο αρχείο');
 s.plates=s.plates.map(p=>Engine.record(p,p.observer,p.method,p.imported,p.id));
 state=s;emit('restore')
}
if(!embedded)try{const saved=sessionStorage.getItem(key);if(saved)restore(JSON.parse(saved))}catch(e){}
function log(type,fields){
 const entry={...copy(fields),n:++state.serial,t:Date.now()-state.started,type};
 state.events.push(entry);
 if(state.events.length>2000)state.events.shift();
 return entry
}
function clear(){
 state.meaning=null;state.meaningOpen=false;state.help=null;
 state.feedback='';state.code='';state.highlight=null;state.missing=''
}
function place(id,i,method='tap'){
 if(!plate(id)||state.slots[i].plateId===id)return;
 if(state.slots[1-i].plateId===id)state.slots[1-i]=slot();
 state.slots[i]={plateId:id,picks:[]};state.overlay.active=i;
 if(!state.slots.every(s=>s.plateId))state.overlay.on=false;
 clear();log('place',{plateId:id,slot:i,method});emit('place')
}
function capture(observer){
 const p=Engine.record(state.config,observer,'scope',false,state.plates.length+1);
 state.plates.push(p);state.unread++;
 const {id,target,lens,rotation,focus,sharp}=p;
 log('capture',{id,target,lens,rotation,focus,observer,sharp});
 const free=state.slots.findIndex(s=>!s.plateId);
 if(OPTIONS.autoPlace&&free>=0)place(p.id,free,'auto');
 emit('capture');return p
}
function change(k,v){
 const from=state.config[k];if(from===v)return;
 state.config[k]=v;
 if(k==='lens'){
  const beforeEvidence=!current().some(r=>['P1','P2'].includes(r.gate));
  state.repaired=state.repaired||beforeEvidence;log('lens_change',{from,to:v,beforeEvidence})
 }
 if(k==='target')log('target_switch',{from,to:v});
 emit(k)
}
function bind(){
 const {factor,relation,slots}=state,ids=slots.map(s=>s.plateId),plates=ids.map(plate);
 const missing=[!ids.every(Boolean)&&'πλάκα',!slots.some(s=>s.picks.length)&&'επιλογή σημείων',!factor&&'ετικέτα',!relation&&'σφραγίδα'].filter(Boolean);
 clear();
 if(plates.every(p=>p&&p.points.length===0)){
  state.feedback='Στις δύο καταγραφές δεν υπάρχουν σημεία για σύγκριση.';
  log('incomplete',{reason:'empty',text:state.feedback});emit('incomplete');return
 }
 if(missing.length){
  state.missing=missing.join(', ');state.feedback='Λείπει: '+state.missing+'.';
  log('incomplete',{reason:'missing',text:state.feedback});emit('incomplete');return
 }
 const picks=slots.map(s=>s.picks.slice());
 const result=Engine.evaluate(...plates,picks,factor,relation,current());
 const pickKeys=picks.map((set,i)=>set.map(j=>plates[i].points[j].key));
 state.code=result.code;
 if(result.code==='E_DIFF')state.confounded=true;
 state.feedback=result.duplicate?'Αυτή η σχέση είναι ήδη στον πίνακα.':result.ok?'Δέθηκε στον πίνακα · '+result.text:result.text;
 const attempt=log('attempt',{plateIds:ids,picks,pickKeys,factor,relation,...result,text:state.feedback});
 const step=Hints.step(state.hs,attempt);
 state.hs=step.state;
 if(step.fire){
  const {kind,text}=step.fire;
  state.hint={kind,text};log('hint',{kind,pair:ids.slice().sort((a,b)=>a-b)})
 }
 if(result.duplicate)state.highlight=Engine.match(current(),ids,picks,factor,relation).id;
 else if(result.ok){
  const order=state.relations.length+1,id='R'+order;
  const r={...attempt,id,order,withdrawn:false};
  state.relations.push(r);state.newLinks++;state.hint=null;
  log('relation_added',{id,origin:attempt.n});
  const message=Feedback.level1(r,state.seen);
  if(message){
   r.family=message.family;r.category=message.category;state.meaning=id;
   state.meaningOpen=message.first;
   if(message.first)opened(message.family,true)
  }
 }
 emit('attempt')
}
function opened(family,auto=false){
 state.seen=Feedback.markSeen(state.seen,family);
 log('l1_open',{family,auto});
 if(!auto)emit('meaning')
}
function requestHelp(){
 const ctx={plates:state.plates,slotIds:state.slots.map(s=>s.plateId),relations:current()};
 state.help=Hints.helpFor(ctx);
 log('help_request',{kind:state.help.kind});emit('help')
}
function withdraw(r){
 if(r.withdrawn)return;
 r.withdrawn=true;log('withdraw',{id:r.id,origin:'board'});clear();emit('withdraw')
}
function load(r){
 state.slots=r.plateIds.map((plateId,i)=>({plateId,picks:r.picks[i].slice()}));
 state.factor=r.factor;state.relation=r.relation;state.overlay.on=false;state.overlay.active=0;
 clear();log('load',{id:r.id||r.n,origin:r.id?'board':'journal'});emit('load')
}
// Presentation only. All fields describe the frozen plate, never the live instrument.
function conditions(p){
 const near=p.method==='near';
 return {
   target:targets[p.target],
   method:near?'Από κοντά':'Μέσω οργάνου',
   lens:near?'':'Φακός '+marks[p.lens],
   rotation:near?'':'Στροφή '+Number(p.rotation).toLocaleString('el-GR',{maximumFractionDigits:2})+'°',
   observer:p.observer,sharp:p.sharp?'Καθαρή εικόνα':'Ανεπαρκής ευκρίνεια',
   origin:p.imported?'Testimonium':''
 }
}
function label(p){
 const v=conditions(p);
 return ['Καταγραφή '+p.id,v.target,v.method,v.lens,v.rotation,v.observer,v.sharp,v.origin].filter(Boolean).join(' · ')
}
function describe(r){
 const [a,b]=r.plateIds,target=plate(a).target;
 const pointCount=new Set(r.pickKeys.flat()).size;
 const part={lens:'διαφορετικό φακό',rotation:'διαφορετική περιστροφή',observer:'διαφορετικό παρατηρητή'}[r.factor];
 const title=targets[target]+': καταγραφές με '+part;
 const visible=(pointCount===1?'φαίνεται':'φαίνονται')+' μόνο στην Καταγραφή '+(r.picks[0].length?a:b);
 const observation=r.relation==='visibility'?visible:LABELS.relation[r.relation].toLowerCase();
 const sentence=targets[target]+': Καταγραφή '+a+' και Καταγραφή '+b+'. Διέφερε μόνο: '+LABELS.cond[r.factor]+'. '+pointCount+(pointCount===1?' σημείο: ':' σημεία: ')+observation+'.';
 return {id:'E'+r.order,order:r.order,target,changed:r.factor,relation:r.relation,pointCount,title,sentence}
}
function evidence(){
 return current().map(r=>({...describe(r),plates:r.plateIds.map((id,i)=>({id,label:label(plate(id)),thumb:thumb(plate(id),r.picks[i])}))}))
}
function flags(){
 const rows=current(),out=[];
 ['observer','rotation','eyepiece','jupiter_roll'].forEach((key,i)=>{if(rows.some(r=>r.gate==='P'+i))out.push('ev_c1_'+key)});
 if(state.confounded)out.push('ev_c1_confounded');
 if(state.plates.some(p=>p.lens===2)||rows.some(r=>r.factor==='lens'&&r.relation==='visibility'&&r.pickKeys.flat().some(k=>k.startsWith('p'))))out.push('c1_moons_lens_relation');
 if(state.repaired&&!rows.some(r=>r.factor==='lens'))out.push('c1_lens_without_relation');
 return out
}
function exportLog(){
 return JSON.stringify(state.events,(k,v)=>!teacher&&['gate','pickKeys','repairOnly','code','category','family','beforeEvidence','kind'].includes(k)?undefined:v,2)
}
function connect(saved,source){
 imports=copy(source);
 if(saved){restore(saved);for(const p of imports){if(!state.plates.some(q=>q.sourceId===p.sourceId))state.plates.push(Engine.record(p,p.observer,p.method,true,state.plates.length+1));}emit('restore');}
 else {state=fresh();emit('restore')}
}
const api={connect,evidence,flags,isComplete:()=>Engine.complete(current()),snapshot,restore,exportLog,
 onChange(fn){listeners.add(fn);return ()=>listeners.delete(fn)}};
if(teacher)api.exportSummary=()=>TeacherView.summarize(state.events,{plates:state.plates});
window.EpistemeBoard=api;
return {get state(){return state},requestHelp,opened,setThumb:fn=>thumb=fn,teacher,current,plate,emit,clear,place,capture,change,bind,withdraw,load,describe,label,conditions,reset(){state=fresh();emit('restore')}}
})();