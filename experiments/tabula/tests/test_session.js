'use strict';
const {Motus:M,Session:S,Feedback:F,check,done,play}=require('./lib.js');
console.log('test_session');
const at=(arr)=>arr.map((a,i)=>({at:1000*(i+1),...a}));
const rej=(st,a)=>S.reduce(st,{at:1,...a});
const s0=S.initial();
/* σειρά βημάτων */
check('S1 στερέωση χωρίς δήλωση απορρίπτεται (E_NO_DECLARATION)',rej(s0,{type:'pin',anchor:'star'}).code==='E_NO_DECLARATION');
check('S2 δήλωση με άγνωστη τιμή απορρίπτεται',rej(s0,{type:'declare',value:'x'}).code==='E_BAD');
const d1=play(at([{type:'declare',value:'still'}])).state;
check('S3 η δήλωση μπορεί να αλλάξει πριν από την πρώτη στερέωση',S.reduce(d1,{type:'declare',value:'follow',at:5}).ok);
const p1=play(at([{type:'pin',anchor:'star'}]),d1).state;
check('S4 μετά την πρώτη στερέωση η δήλωση κλειδώνει (E_LOCKED)',rej(p1,{type:'declare',value:'follow'}).code==='E_LOCKED');
check('S5 η Β δεν ανοίγει πριν ολοκληρωθεί η Α (place/seal → E_ORDER)',rej(p1,{type:'place',x:0,y:0}).code==='E_ORDER'&&rej(p1,{type:'seal'}).code==='E_ORDER');
check('S6 το «Δέσε» χρειάζεται και τις δύο στερεώσεις (E_NEED_BOTH)',rej(p1,{type:'finish_a'}).code==='E_NEED_BOTH');
const p2=play(at([{type:'pin',anchor:'jupiter'}]),p1).state;
check('S7 αποδέσμευση επιτρέπεται και δεν χαλά τις «seen»',(()=>{const u=play(at([{type:'pin',anchor:null}]),p2).state;return u.A.anchor===null&&u.A.seen.star&&u.A.seen.jupiter})());
check('S8 άγνωστο anchor απορρίπτεται',rej(p2,{type:'pin',anchor:'moon'}).code==='E_BAD');
const a1=play(at([{type:'finish_a'}]),p2);
check('S9 η Α ολοκληρώνεται με κάρτα ev_c1_frame και Level 1',a1.last.ok&&a1.last.evidence.id==='ev_c1_frame'&&a1.last.l1.text.length>50);
check('S10 δεύτερο finish_a απορρίπτεται (E_DONE)',rej(a1.state,{type:'finish_a'}).code==='E_DONE');
check('S11 seal χωρίς πλάκα (E_NO_PLATE), open χωρίς seal (E_NOT_SEALED), revise/confirm χωρίς open (E_NOT_OPEN)',rej(a1.state,{type:'seal'}).code==='E_NO_PLATE'&&rej(a1.state,{type:'open'}).code==='E_NOT_SEALED'&&rej(a1.state,{type:'revise',x:0,y:0}).code==='E_NOT_OPEN'&&rej(a1.state,{type:'confirm'}).code==='E_NOT_OPEN');
check('S12 η πλάκα κόβεται στα όρια του παραθύρου',(()=>{const r=S.reduce(a1.state,{type:'place',x:99999,y:-99999,at:1});return r.ok&&r.plate.x===M.SKY.w/2&&r.plate.y===-M.SKY.h/2})());
check('S13 NaN/μη αριθμός απορρίπτεται (E_BAD)',rej(a1.state,{type:'place',x:NaN,y:0}).code==='E_BAD'&&rej(a1.state,{type:'place',x:'1',y:0}).code==='E_BAD');
const b1=play(at([{type:'place',x:10,y:10},{type:'place',x:20,y:20},{type:'seal'}]),a1.state).state;
check('S14 μετά τη σφράγιση η πλάκα κλειδώνει (E_LOCKED) και η σφραγισμένη θέση δεν αλλάζει',rej(b1,{type:'place',x:0,y:0}).code==='E_LOCKED'&&rej(b1,{type:'seal'}).code==='E_LOCKED'&&b1.B.sealed.x===20&&b1.B.sealed.y===20);
const o1=play(at([{type:'open'}]),b1);
check('S15 το άνοιγμα δίνει την πραγματική καταγραφή και ΜΟΝΟ τότε',o1.last.record.points.length===4&&!('record' in S.reduce(b1,{type:'l1_open',at:1})));
check('S16 δεύτερο open απορρίπτεται',rej(o1.state,{type:'open'}).code==='E_DONE');
const rv=play(at([{type:'revise',x:60,y:-40}]),o1.state);
check('S17 η αναθεώρηση δεν αλλάζει το αποτέλεσμα της σφραγισμένης πρόβλεψης',rv.state.B.result.count===o1.state.B.result.count&&rv.state.B.sealed.x===20);
const fin=play(at([{type:'confirm'}]),rv.state);
check('S18 η Β ολοκληρώνεται με κάρτα ev_c1_predict και status partial',fin.last.evidence.id==='ev_c1_predict'&&fin.last.evidence.status==='partial'&&S.evidence(fin.state).length===2);
check('S19 μετά το τέλος: καμία αλλαγή (revise/confirm/help → E_DONE)',rej(fin.state,{type:'revise',x:0,y:0}).code==='E_DONE'&&rej(fin.state,{type:'confirm'}).code==='E_DONE'&&rej(fin.state,{type:'help'}).code==='E_DONE');
check('S20 derive: complete μόνο όταν ολοκληρωθούν Α και Β',!S.derive(a1.state).complete&&S.derive(fin.state).complete&&S.derive(fin.state).phase==='done');
/* ΑΜΕΤΑΒΛΗΤΟ: καμία πρόβλεψη/δήλωση δεν εμποδίζει την ολοκλήρωση */
let tried=0,stuck=0;
for(const ex of ['still','follow','unknown'])for(let x=-400;x<=400;x+=50)for(let y=-260;y<=260;y+=40)for(const revise of [false,true]){
 tried++;
 const seq=[{type:'declare',value:ex},{type:'pin',anchor:'jupiter'},{type:'pin',anchor:'star'},{type:'finish_a'},{type:'place',x,y},{type:'seal'},{type:'open'}];
 if(revise)seq.push({type:'revise',x:-x,y:-y});seq.push({type:'confirm'});
 try{const r=play(at(seq));if(!S.derive(r.state).complete)stuck++}catch(e){stuck++}
}
check('S21 ΜΗ-ΑΠΟΚΛΕΙΣΜΟΣ: όλοι οι συνδυασμοί δήλωσης × θέσης πλάκας × αναθεώρησης ολοκληρώνονται',stuck===0,tried+' συνδυασμοί');
/* καθαρότητα */
const frozen=(o)=>{Object.freeze(o);Object.values(o).forEach(v=>{if(v&&typeof v==='object'&&!Object.isFrozen(v))frozen(v)});return o};
check('S22 ο reducer δεν αλλάζει την είσοδο (παγωμένη κατάσταση)',(()=>{try{const st=frozen(JSON.parse(JSON.stringify(a1.state)));S.reduce(st,{type:'place',x:5,y:5,at:1});S.reduce(st,{type:'help',at:1});return true}catch(e){return false}})());
check('S23 ντετερμινισμός: ίδιες ενέργειες → ίδια κατάσταση',JSON.stringify(play(at([{type:'declare',value:'follow'},{type:'pin',anchor:'star'}])).state)===JSON.stringify(play(at([{type:'declare',value:'follow'},{type:'pin',anchor:'star'}])).state));
check('S24 open_plates είναι idempotent',(()=>{const a=play(at([{type:'open_plates'},{type:'open_plates'}])).state;return a.events.filter(e=>e.type==='plates_open').length===1})());
/* αποκατάσταση */
check('S25 παλιό save (null/undefined/άσχετο) → νέο session, χωρίς εξαίρεση',[null,undefined,0,'x',{},{v:99},[],{v:1}].every(x=>{const r=S.restore(x);return !r.restored&&JSON.stringify(r.state)===JSON.stringify(S.initial())}));
check('S26 η κατάσταση επιστρέφει αυτούσια από το save',JSON.stringify(S.restore(JSON.parse(JSON.stringify(fin.state))).state)===JSON.stringify(fin.state));
check('S27 κατεστραμμένο save δεν δίνει «done» χωρίς προαπαιτούμενα',(()=>{
 const bad=JSON.parse(JSON.stringify(fin.state));bad.A.seen.jupiter=false;const r=S.restore(bad).state;
 const bad2=JSON.parse(JSON.stringify(fin.state));bad2.B.opened=false;const r2=S.restore(bad2).state;
 return !r.A.done&&!r.B.sealed&&!r2.B.done})());
check('S28 οι αποθηκευμένες παράγωγες τιμές ξαναϋπολογίζονται από τη σφραγισμένη θέση',(()=>{const t=JSON.parse(JSON.stringify(fin.state));t.B.result.count=4;t.B.result.cls='enclosed';const r=S.restore(t).state;return r.B.result.count===M.compare(r.B.sealed).count})());
check('S29 η βοήθεια μετριέται ανά φάση και δεν εμποδίζει την πρόοδο',(()=>{const x=play(at([{type:'help'},{type:'help'},{type:'declare',value:'unknown'},{type:'pin',anchor:'star'},{type:'pin',anchor:'jupiter'},{type:'finish_a'},{type:'help'}]));return x.state.helps.A===2&&x.state.helps.B===1&&x.last.hint.phase==='B'})());
check('S30 αν ο γονέας αποθηκεύσει ολόκληρο το snapshot, τα άγνωστα πεδία (derived) δεν περνούν στην κατάσταση',(()=>{const r=S.restore(JSON.parse(JSON.stringify(S.snapshot(fin.state)))).state;return !('derived' in r)&&JSON.stringify(r)===JSON.stringify(fin.state)})());
done();
