'use strict';
const Engine=(()=>{
const OPTIONS={parts:true,rotationClicks:false,showFocus:false,neutralCorrespondence:false,autoPlace:true,teacherMode:true,groupFolder:true};
const LIMITS={focus:62,tolerance:5,angle:35,fixed:2,shift:8,ring:3};
const LABELS={
 factor:{lens:'Φακός',rotation:OPTIONS.parts?'Εξωτερικός δακτύλιος':'Στροφή σωλήνα',observer:'Δεύτερος παρατηρητής'},
 short:{lens:'Φακός',rotation:'Δακτύλιος',observer:'Παρατηρητής'},
 cond:{lens:'φακός',rotation:'εξωτερικός δακτύλιος',observer:'παρατηρητής'},
 nom:{lens:'ο φακός',rotation:OPTIONS.parts?'ο εξωτερικός δακτύλιος':'η στροφή του σωλήνα',observer:'ο παρατηρητής'},
 relation:{fixed:'Ίδια θέση',shift:'Άλλη θέση',visibility:'Φαίνεται μόνο στο ένα φύλλο'}
};
const rad=Math.PI/180;
const wrap=a=>((a%360)+360)%360;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const angleGap=(a,b)=>Math.abs(wrap(a-b+180)-180);
const factors=LABELS.cond;
const relations={shift:'Η θέση άλλαξε',fixed:'Η θέση έμεινε ίδια',visibility:'Άλλαξε η ορατότητα'};
const targets={tower:'Φανός',sky:'Δίας'};
const marks=['Ι','ΙΙ','ΙΙΙ'];

function pointsFor(s){
 const sky=s.target==='sky';
 const points=[];
 if(!sky)points.push({key:'source',x:0,y:0});
 if(sky&&s.lens!==2){
  [-62,-28,12,30].forEach((x,i)=>points.push({key:'p'+i,x,y:x*Math.tan(8*rad)}));
 }
 if(s.lens===0&&s.method!=='near'){
  const offsets=sky?[[50,-35],[82,45]].map(([r,a])=>[r*Math.sin(a*rad),-r*Math.cos(a*rad)]):[[-17,-33],[53,8]];
  const a=s.rotation*rad;
  offsets.forEach(([x,y],i)=>points.push({key:'g'+i,x:x*Math.cos(a)-y*Math.sin(a),y:x*Math.sin(a)+y*Math.cos(a)}))
 }
 return points.sort((a,b)=>a.x-b.x||a.y-b.y)
}

function record(settings,observer,method='scope',imported=false,id=settings.id){
 const s={...settings,observer,method,imported,id,epoch:settings.epoch??1,
 sharp:method==='near'||Math.abs(settings.focus-LIMITS.focus)<=LIMITS.tolerance};
 s.points=Object.freeze(pointsFor(s).map(Object.freeze));
 return Object.freeze(s)
}
function signature(ids,picks,factor,relation){
 return JSON.stringify([factor,relation,ids.map((id,i)=>[id,[...new Set(picks[i])].sort((a,b)=>a-b)]).sort((a,b)=>a[0]-b[0])])
}
function match(list,ids,picks,factor,relation){
 const key=signature(ids,picks,factor,relation);
 return list.find(r=>!r.withdrawn&&signature(r.plateIds,r.picks,r.factor,r.relation)===key)
}
function weakText(list){
 return 'Η εικόνα '+(list.length===1?'του ':'των ')+list.map(s=>'«Φύλλο '+s.id+'»').join(' και ')+' δεν επιτρέπει ασφαλή διάκριση των σημείων.'
}
function ringSame(a,b){return angleGap(a.rotation,b.rotation)<=LIMITS.ring}
function differences(a,b,factor){
 return Object.keys(factors).filter(k=>k==='rotation'?angleGap(a.rotation,b.rotation)>(factor==='rotation'?1e-5:LIMITS.ring):a[k]!==b[k])
}
function evaluate(a,b,sets,factor,relation,list=[]){
 const fail=(code,text)=>({ok:false,code,text,gate:'',duplicate:false});
 if(a.id===b.id)return fail('E_SAME','Πρόκειται για την ίδια καταγραφή.');
 if(a.target!==b.target||a.epoch!==b.epoch)return fail('E_FIELD','Διαφορετικό πεδίο ή διαφορετική νύχτα.');
 if(a.method!==b.method||a.method!=='scope')return fail('E_METHOD','Διαφέρουν η μέθοδος παρατήρησης και ο παρατηρητής.');
 if(!a.sharp||!b.sharp)return fail('E_SHARP',weakText([a,b].filter(s=>!s.sharp)));
 const diff=differences(a,b,factor),gap=angleGap(a.rotation,b.rotation);
 if(!diff.length)return fail('E_NODIFF',gap>1e-5?'Οι συνθήκες είναι ίδιες· ο δακτύλιος διαφέρει λιγότερο από '+LIMITS.ring+'°.':'Οι συνθήκες είναι ίδιες.');
 if(diff.length>1)return fail('E_DIFF','Διαφέρουν οι εξής συνθήκες — '+diff.map(k=>factors[k]).join(', ')+'. Η αλλαγή δεν μπορεί να αποδοθεί σε έναν μόνο παράγοντα.');
 if(diff[0]!==factor)return fail('E_LABEL','Στα δύο φύλλα διαφέρει μόνο '+LABELS.nom[diff[0]]+', όχι '+LABELS.nom[factor]+'.');
 if(factor==='rotation'&&angleGap(a.rotation,b.rotation)<LIMITS.angle-1e-8)return fail('E_ROLL','Οι προσανατολισμοί είναι πολύ κοντινοί για ασφαλή διάκριση.');
 const selected=[a,b].map((s,i)=>sets[i].map(index=>s.points[index]));
 const ref=factor!=='rotation'&&ringSame(a,b)&&gap>1e-5?pointsFor({...b,rotation:a.rotation}):b.points;
 const keys=new Set(selected.flat().map(p=>p?.key));
 if(!keys.size||keys.has(undefined))return fail('E_NOPOINTS','Δεν προσδιορίζονται σημεία στις καταγραφές.');
 const changes=[];
 for(const key of keys){
  const pair=[a.points.find(p=>p.key===key),b.points.find(p=>p.key===key)];
  const place=[pair[0],ref.find(p=>p.key===key)];
  if(pair.some((p,i)=>p&&!selected[i].includes(p)))return fail('E_CORRESP',OPTIONS.neutralCorrespondence?'Η επιλογή είναι ελλιπής.':'Η επιλογή δεν περιλαμβάνει τις αντίστοιχες θέσεις και στα δύο φύλλα.');
  if(!pair[0]||!pair[1])changes.push('visibility');
  else{
   const d=distance(...place);
   changes.push(d<=LIMITS.fixed?'fixed':d>=LIMITS.shift?'shift':'unresolved')
  }
 }
 const observed=[...new Set(changes)].map(k=>relations[k]||'Ασαφής μετατόπιση').join(' · ');
 if(!changes.every(k=>k===relation))return fail('E_REL',observed+'. Η διατύπωση δεν περιγράφει ολόκληρη την επιλογή.');
 const both=keys.size===2&&keys.has('g0')&&keys.has('g1');
 const four=keys.size===4&&[0,1,2,3].every(i=>keys.has('p'+i));
 let gate='';
 if(factor==='rotation'&&both&&relation==='shift'&&a.lens===0)gate='P1';
 if(factor==='lens'&&both&&relation==='visibility'&&[a.lens,b.lens].includes(0)&&(a.target==='tower'||[a.lens,b.lens].includes(1)))gate='P2';
 if(factor==='observer'&&both&&relation==='fixed')gate='P0';
 if(factor==='rotation'&&four&&relation==='fixed'&&a.target==='sky'&&a.lens!==2)gate='P3';

 return {ok:true,code:'OK',text:observed+'.',gate,duplicate:list.length>0&&!!match(list,[a.id,b.id],sets,factor,relation)}
}
function complete(list){
 const gates=new Set(list.filter(r=>r.ok&&!r.withdrawn&&!r.duplicate).map(r=>r.gate));
 return gates.has('P3')&&(gates.has('P1')||gates.has('P2'))
}
function selftest(){
 const results=[];
 function test(id,fn){try{results.push([id,!!fn()])}catch(e){results.push([id,false,String(e)])}}
 const pair=(a,b)=>[a,b].map(s=>s.points.map((p,i)=>p.key.startsWith('p')?i:-1).filter(i=>i>=0));
 const states=[];
 for(const target of ['tower','sky'])for(const lens of [0,1,2])for(const rotation of [0,90])for(const observer of ['Α','Β'])
  states.push(record({target,lens,rotation,focus:62},observer,'scope',false,states.length+1));
 const types=new Set(),codes=new Set();
 let pairs=0,count=0,sym=true,valid=true;
 function subsets(s){
  const indices=s.points.map((p,i)=>i);
  return Array.from({length:2**indices.length},(_,mask)=>indices.filter(i=>mask&(1<<i)))
 }
 test('E1',()=>{
  for(const a of states)for(const b of states.slice(a.id)){
   pairs++;
   for(const x of subsets(a))for(const y of subsets(b)){
    if(!x.length&&!y.length)continue;
    for(const f of Object.keys(factors))for(const r of Object.keys(relations)){
     const u=evaluate(a,b,[x,y],f,r),v=evaluate(b,a,[y,x],f,r);
     count++;codes.add(u.code);
     if(u.code!==v.code||u.ok!==v.ok||u.gate!==v.gate)sym=false;
     if(u.ok!==(u.code==='OK')||(!u.ok&&u.gate))valid=false;
     if(u.gate)types.add([u.gate,a.target,a.lens,b.lens].join('/'))
    }
   }
  }
  return pairs===276&&count===540594&&types.size===9&&['P0','P1','P2','P3'].every((g,i)=>[...types].filter(t=>t.startsWith(g)).length===[2,2,3,2][i])
 });
 const a=states[12],b=states[14],picks=pair(a,b);
 const judge=(x,y)=>evaluate(x,y,picks,'rotation','fixed');
 test('E2',()=>{
  for(let i=57;i<=67;i++)for(let j=57;j<=67;j++){
   const x=record({...a,focus:i},a.observer),y=record({...b,focus:j},b.observer);
   if(judge(x,y).gate!=='P3'||evaluate(x,y,picks,'lens','fixed').text.includes('εστίαση'))return false
  }return true
 });
 test('E3',()=>{const r=judge(record({...a,focus:56,lens:2},a.observer),b);return !r.ok&&r.code==='E_SHARP'&&r.text.includes('Φύλλο '+a.id)});
 test('E4',()=>sym&&pairs===276);
 test('E5',()=>evaluate(b,a,picks.slice().reverse(),'rotation','fixed',[{plateIds:[a.id,b.id],picks,factor:'rotation',relation:'fixed'}]).duplicate);
 test('E6',()=>valid&&codes.has('OK')&&!complete([{ok:false,gate:'P1'},{ok:true,gate:'P3'}]));
 test('E7',()=>{
  let gap=Infinity;
  for(let i=0;i<3600;i++){
   const ps=pointsFor({...a,rotation:i/10});
   for(const p of ps.filter(p=>p.key[0]==='p'))for(const q of ps.filter(q=>q.key[0]==='g'))gap=Math.min(gap,distance(p,q))
  }
  const shifts=[states[0],a].flatMap(s=>['g0','g1'].map(k=>distance(...[0,35].map(rotation=>pointsFor({...s,rotation}).find(p=>p.key===k)))));
  return Math.abs(gap-12.61)<.05&&shifts.every((d,i)=>Math.abs(d-[22.3,32.2,30.1,49.3][i])<.08)&&[0,4,8,12,16,20].map(i=>states[i].points.length).join()==='3,1,1,6,4,0'
 });
 test('E8',()=>new Set([1,2,3].map(()=>JSON.stringify([pointsFor(a),judge(a,b)]))).size===1);
 return results
}
return {OPTIONS,LIMITS,LABELS,targets,marks,relations,wrap,angleGap,pointsFor,record,evaluate,complete,match,differences,weakText,selftest}
})();
if(typeof module!=='undefined')module.exports=Engine;