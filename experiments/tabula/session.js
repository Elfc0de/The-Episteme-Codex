'use strict';
/* DEV-09 · Μηχανή session του Tabula Motus. Καθαρός reducer: (state, action) → {state, ok, code, ...}. Χωρίς DOM, χωρίς ρολόι
   (ο χρόνος έρχεται από το action.at, σε ms), χωρίς τυχαιότητα. Η κατάσταση είναι αυτούσια το αντικείμενο που αποθηκεύεται
   στο save ως cases.case1.eightE.motus (null/απούσα = παλιό save, βλ. restore()). */
const Session=(()=>{
const M=typeof Motus!=='undefined'?Motus:require('./engine.js');
const F=typeof Feedback!=='undefined'?Feedback:require('./feedback.js');
const H=typeof Hints!=='undefined'?Hints:require('./hints.js');
const VERSION=1;
const ANCHORS=['star','jupiter'];
const initial=()=>({v:VERSION,
 A:{expect:null,anchor:null,seen:{star:false,jupiter:false},order:[],done:false,l1:null},
 B:{plate:null,sealed:null,opened:false,result:null,revised:null,reviseResult:null,done:false,l1:null},
 helps:{A:0,B:0},hint:H.initial(),events:[]});
const clone=o=>JSON.parse(JSON.stringify(o));
const clamp=(v,lim)=>Math.max(-lim,Math.min(lim,v));
const round1=v=>Math.round(v*10)/10;
const finite=v=>typeof v==='number'&&Number.isFinite(v);
const phase=st=>H.phaseOf(st);
const derive=st=>({phase:phase(st),stage:H.stage(st),completeA:!!st.A.done,completeB:!!st.B.done,complete:!!(st.A.done&&st.B.done)});
/* ΚΑΝΟΝΑΣ ΜΗ-ΑΠΟΚΛΕΙΣΜΟΥ: κανένα action δεν απορρίπτεται εξαιτίας του ΠΕΡΙΕΧΟΜΕΝΟΥ μιας πρόβλεψης ή δήλωσης. Οι απορρίψεις αφορούν
   μόνο τη σειρά των βημάτων (π.χ. στερέωση χωρίς δήλωση) και μη έγκυρες τιμές. */
function reduce(st,a){
 st=st||initial();
 const s=clone(st),at=finite(a.at)?a.at:0;
 const rej=code=>({state:st,ok:false,code});
 const ev=(type,extra)=>{s.events.push({type,at,...extra})};
 switch(a.type){
  case 'open_plates':{
   if(!s.events.some(e=>e.type==='plates_open'))ev('plates_open');
   return {state:s,ok:true,view:M.view(s.A.anchor)};
  }
  case 'declare':{
   if(!F.EXPECT[a.value])return rej('E_BAD');
   if(s.A.done||s.A.order.length)return rej('E_LOCKED');
   s.A.expect=a.value;ev('declare',{value:a.value});
   return {state:s,ok:true};
  }
  case 'pin':{
   if(!s.A.expect)return rej('E_NO_DECLARATION');
   const an=a.anchor==null?null:a.anchor;
   if(an!==null&&!ANCHORS.includes(an))return rej('E_BAD');
   s.A.anchor=an;
   if(an===null){ev('unpin');return {state:s,ok:true,view:M.view(null),pattern:M.pattern(null)};}
   const first=!s.A.seen[an];
   if(first){s.A.seen[an]=true;s.A.order.push(an);}
   ev('pin',{anchor:an,first});
   return {state:s,ok:true,first,view:M.view(an),pattern:M.pattern(an)};
  }
  case 'finish_a':{
   if(s.A.done)return rej('E_DONE');
   if(!s.A.expect)return rej('E_NO_DECLARATION');
   if(!(s.A.seen.star&&s.A.seen.jupiter))return rej('E_NEED_BOTH');
   s.A.done=true;s.A.l1=F.level1A(s.A.expect);
   ev('finish_a',{expect:s.A.expect,order:s.A.order.slice()});
   return {state:s,ok:true,l1:s.A.l1,evidence:F.card('A',s)};
  }
  case 'place':{
   if(!s.A.done)return rej('E_ORDER');
   if(s.B.sealed)return rej('E_LOCKED');
   if(!finite(a.x)||!finite(a.y))return rej('E_BAD');
   const x=round1(clamp(a.x,M.SKY.w/2)),y=round1(clamp(a.y,M.SKY.h/2));
   s.B.plate={x,y};ev('place',{x,y});
   return {state:s,ok:true,plate:s.B.plate};
  }
  case 'seal':{
   if(!s.A.done)return rej('E_ORDER');
   if(!s.B.plate)return rej('E_NO_PLATE');
   if(s.B.sealed)return rej('E_LOCKED');
   s.B.sealed={...s.B.plate};ev('seal',{x:s.B.sealed.x,y:s.B.sealed.y});
   return {state:s,ok:true,sealed:s.B.sealed};
  }
  case 'open':{
   if(!s.B.sealed)return rej('E_NOT_SEALED');
   if(s.B.opened)return rej('E_DONE');
   s.B.opened=true;s.B.result=M.compare(s.B.sealed);s.B.l1=F.level1B(s.B.result);
   ev('open',{count:s.B.result.count,cls:s.B.result.cls,rate:s.B.result.rate,dirOff:s.B.result.dirOff});
   return {state:s,ok:true,record:M.sealed(),result:s.B.result,l1:s.B.l1};
  }
  case 'revise':{
   if(!s.B.opened)return rej('E_NOT_OPEN');
   if(s.B.done)return rej('E_DONE');
   if(!finite(a.x)||!finite(a.y))return rej('E_BAD');
   const x=round1(clamp(a.x,M.SKY.w/2)),y=round1(clamp(a.y,M.SKY.h/2));
   s.B.revised={x,y};s.B.reviseResult=M.compare(s.B.revised);
   ev('revise',{x,y,count:s.B.reviseResult.count,cls:s.B.reviseResult.cls});
   return {state:s,ok:true,revised:s.B.revised,result:s.B.reviseResult,line:F.reviseLine(s.B.reviseResult)};
  }
  case 'confirm':{
   if(!s.B.opened)return rej('E_NOT_OPEN');
   if(s.B.done)return rej('E_DONE');
   s.B.done=true;
   ev('finish_b',{revised:!!s.B.revised});
   return {state:s,ok:true,evidence:F.card('B',s)};
  }
  case 'l1_open':{
   const w=a.which==='B'?'B':'A';
   ev('l1_open',{which:w,auto:!!a.auto});
   return {state:s,ok:true};
  }
  case 'help':{
   const ph=phase(s);
   if(ph==='done')return rej('E_DONE');
   const h=H.help(s);
   s.helps[ph]+=1;ev('help_request',{phase:ph,index:h.index});
   return {state:s,ok:true,hint:h};
  }
  case 'idle':{
   const r=H.reminder(s,s.hint,a.ms);
   if(!r.fire)return {state:st,ok:true,hint:null};
   s.hint=r.state;ev('l2_reminder',{key:r.fire.key});
   return {state:s,ok:true,hint:r.fire};
  }
  default:return rej('E_BAD');
 }
}
/* Αποκατάσταση από save. Ανεκτική: απούσα/άγνωστη/κατεστραμμένη μορφή → νέο session (ποτέ εξαίρεση, ποτέ διαγραφή του παλιού save). */
function restore(saved){
 if(!saved||typeof saved!=='object'||saved.v!==VERSION)return {state:initial(),restored:false};
 const base=initial(),s=clone(saved);
 const ok=s.A&&s.B&&typeof s.A==='object'&&typeof s.B==='object'&&Array.isArray(s.events);
 if(!ok)return {state:base,restored:false};
 /* μόνο γνωστά πεδία: ό,τι άλλο υπάρχει στο save (π.χ. το derived του snapshot) απορρίπτεται και ξαναυπολογίζεται */
 const merged={v:VERSION,A:{...base.A,...s.A,seen:{...base.A.seen,...(s.A.seen||{})}},B:{...base.B,...s.B},helps:{...base.helps,...(s.helps||{})},hint:{...base.hint,...(s.hint||{})},events:s.events};
 /* αναλλοίωτα: η τελική κατάσταση δεν μπορεί να είναι «done» χωρίς τα προαπαιτούμενα */
 if(merged.A.done&&!(merged.A.seen.star&&merged.A.seen.jupiter&&merged.A.expect)){merged.A.done=false;merged.B=clone(base.B);}
 if(merged.B.done&&!merged.B.opened)merged.B.done=false;
 if(merged.B.opened&&!merged.B.sealed){merged.B.opened=false;merged.B.result=null;merged.B.l1=null;}
 if(merged.B.sealed&&!merged.A.done)merged.B=clone(base.B);
 /* ξαναυπολογίζονται από τη σφραγισμένη θέση: δεν εμπιστευόμαστε αποθηκευμένα παράγωγα */
 if(merged.B.opened&&merged.B.sealed){merged.B.result=M.compare(merged.B.sealed);merged.B.l1=F.level1B(merged.B.result);}
 if(merged.B.revised)merged.B.reviseResult=M.compare(merged.B.revised);
 if(merged.A.done)merged.A.l1=F.level1A(merged.A.expect);
 return {state:merged,restored:true};
}
/* Κάρτες τεκμηρίων που πρέπει να υπάρχουν για αυτή την κατάσταση (idempotent: ο καλών κάνει C.collect μόνο για όσες λείπουν). */
const evidence=st=>[F.card('A',st),F.card('B',st)].filter(Boolean);
/* Το συμβόλαιο προς τον γονέα (bridge): ό,τι αποθηκεύεται και ό,τι ανακοινώνεται. */
const snapshot=st=>({...clone(st),derived:derive(st)});
return {VERSION,initial,reduce,restore,derive,evidence,snapshot,phase}
})();
if(typeof module!=='undefined')module.exports=Session;
