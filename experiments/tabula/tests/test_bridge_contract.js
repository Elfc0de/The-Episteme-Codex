'use strict';
const {Station,Bridge,Session:S,check,done,play}=require('./lib.js');
console.log('test_bridge_contract');
function env(proto='https:',origin='https://game.example'){
 const posted=[],handlers={};
 const parent={postMessage:(m,o)=>posted.push({m,o})};
 const self={addEventListener:(t,f)=>{handlers[t]=f},removeEventListener:t=>{delete handlers[t]}};
 let now=1000;const station=Station.create({clock:()=>(now+=1000)});
 const bridge=Bridge.createBridge({station,parent,self,location:{protocol:proto,origin}});
 const send=(data,over={})=>handlers.message({source:parent,origin,data,...over});
 return {posted,handlers,parent,self,station,bridge,send,origin};
}
const init=(saved=null)=>({channel:'episteme-8f',type:'init',kind:'tabula',saved});
let e=env();
check('B1 πριν από το init ο σταθμός δεν στέλνει τίποτα',(()=>{e.station.dispatch({type:'open_plates'});return e.posted.length===0})());
e.send(init());
check('B2 το init απαντιέται με snapshot «restore»',e.posted.length===1&&e.posted[0].m.type==='snapshot'&&e.posted[0].m.event==='restore'&&e.posted[0].m.channel==='episteme-8f'&&e.posted[0].m.kind==='tabula'&&e.posted[0].m.complete===false);
check('B3 οι απαντήσεις στέλνονται στην ακριβή προέλευση του γονέα (όχι «*»)',e.posted[0].o===e.origin);
e.station.dispatch({type:'declare',value:'follow'});
check('B4 κάθε αλλαγή κατάστασης δημοσιεύεται με το όνομα της ενέργειας',e.posted.at(-1).m.event==='declare'&&e.posted.at(-1).m.snapshot.A.expect==='follow');
const n=e.posted.length;e.station.dispatch({type:'pin',anchor:'moon'});
check('B5 απορριφθείσα ενέργεια δεν δημοσιεύει τίποτα',e.posted.length===n);
const bad=[{source:{},origin:e.origin,data:init()},{source:e.parent,origin:'https://evil.example',data:init()},{source:e.parent,origin:e.origin,data:{...init(),channel:'x'}},{source:e.parent,origin:e.origin,data:{...init(),kind:'laboratory'}},{source:e.parent,origin:e.origin,data:{...init(),type:'config'}}];
const before=e.posted.length;bad.forEach(m=>e.handlers.message(m));
check('B6 μηνύματα από άλλη πηγή, άλλη προέλευση, άλλο κανάλι ή άλλο kind αγνοούνται',e.posted.length===before&&e.station.state().A.expect==='follow');
/* αποκατάσταση από αποθηκευμένο session */
const full=play([{type:'declare',value:'follow',at:1},{type:'pin',anchor:'star',at:2},{type:'pin',anchor:'jupiter',at:3},{type:'finish_a',at:4},{type:'place',x:0,y:0,at:5},{type:'seal',at:6},{type:'open',at:7},{type:'confirm',at:8}]).state;
const e2=env();e2.send(init(JSON.parse(JSON.stringify(full))));
const m=e2.posted[0].m;
check('B7 το init με αποθηκευμένο ολοκληρωμένο session δίνει complete και τις δύο κάρτες',m.complete&&m.completeA&&m.completeB&&m.evidence.length===2&&m.evidence[0].id==='ev_c1_frame'&&m.evidence[1].id==='ev_c1_predict');
const e3=env();e3.send(init(null));const e4=env();e4.send(init({junk:true}));
check('B8 init με saved=null ή άγνωστη μορφή (παλιό save) ξεκινά νέο session χωρίς σφάλμα',e3.posted[0].m.complete===false&&e4.posted[0].m.snapshot.A.expect===null&&e4.posted[0].m.snapshot.v===1);
check('B9 το snapshot περιέχει ό,τι αποθηκεύεται (state) και το derived',m.snapshot.A&&m.snapshot.B&&m.snapshot.events&&m.snapshot.derived.complete===true);
const same={};check('B10 αν ο σταθμός δεν είναι σε iframe (parent===self) δεν δημιουργείται bridge',Bridge.createBridge({station:Station.create(),parent:same,self:same,location:{protocol:'https:',origin:'x'}})===null);
/* file:// */
const f=env('file:','null');
f.send(init());
check('B11 με file:// η αποστολή γίνεται με «*» και δέχεται προέλευση «null»',f.posted[0].o==='*'&&f.posted[0].m.event==='restore');
e.bridge.close();const k=e.posted.length;e.station.dispatch({type:'pin',anchor:'star'});
check('B12 μετά το close δεν δημοσιεύονται αλλαγές',e.posted.length===k&&!e.handlers.message);
check('B13 το payload είναι σειριοποιήσιμο (structured clone / JSON)',(()=>{try{JSON.parse(JSON.stringify(e2.posted[0].m));return structuredClone(e2.posted[0].m)!==null}catch(x){return false}})());
done();
