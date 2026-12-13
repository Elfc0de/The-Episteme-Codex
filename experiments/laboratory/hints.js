'use strict';
/* DEV-08 · Level 2 (αυτόματη, μη κατευθυντική υπενθύμιση) και Level 3 («Ζητώ βοήθεια», κατόπιν αιτήματος).
   Καθαρές συναρτήσεις· όλα τα όρια είναι προσωρινά και ρυθμίζονται από το CONFIG (σχετικό playtest: §9 του spec).
   Το Level 2 καθρεφτίζει τη διαδικασία (τι έκανε ο παίκτης), δεν λέει ποια σύγκριση λείπει και δεν κατονομάζει φύλλα ή πύλες. */
const Hints=(()=>{
const E=typeof Engine!=='undefined'?Engine:require('./engine.js');
const CONFIG={samePairFails:3,failsSinceValid:6}; /* προσωρινά [Υ]: βαθμονομήθηκαν σε ένα session (n=1) */
const TEXTS={
 PAIR_LABELS:'Στις τελευταίες προσπάθειες το ζεύγος φύλλων έμεινε το ίδιο και άλλαζε μόνο η δήλωση. Ποιες συνθήκες διαφέρουν ανάμεσα στα φύλλα το καθορίζουν τα ίδια τα φύλλα, όχι η δήλωση.',
 PAIR_REPEAT:'Η ίδια δήλωση για το ίδιο ζεύγος φύλλων έδωσε το ίδιο αποτέλεσμα. Το αποτέλεσμα αλλάζει μόνο αν αλλάξει κάτι στα φύλλα ή στην επιλογή σημείων.',
 STALL:'Οι τελευταίες προσπάθειες δεν τεκμηριώθηκαν. Στο συρτάρι μπορείς να βρεις και άλλα φύλλα, ή να πάρεις νέες καταγραφές με άλλες ρυθμίσεις.'
};
const initial=()=>({failsSince:0,pair:null,run:0,combos:[],fired:false});
/* step: καθαρός reducer πάνω σε ένα συμβάν 'attempt'. Επιστρέφει {state,fire:null|{kind,...}}.
   Επεισόδιο = από την τελευταία νέα τεκμηριωμένη σχέση. Το πολύ ένα Level 2 ανά επεισόδιο. */
function step(st,e,cfg=CONFIG){
 if(e.type!=='attempt')return {state:st,fire:null};
 if(e.ok&&!e.duplicate)return {state:initial(),fire:null};
 if(e.ok)return {state:{...st,pair:null,run:0,combos:[]},fire:null};
 const pair=[...e.plateIds].sort((a,b)=>a-b).join('/');
 const combo=e.factor+'/'+e.relation;
 const same=st.pair===pair;
 const next={...st,failsSince:st.failsSince+1,pair,run:same?st.run+1:1,combos:same?[...new Set([...st.combos,combo])]:[combo]};
 if(next.fired)return {state:next,fire:null};
 let kind=null;
 if(next.run>=cfg.samePairFails)kind=next.combos.length>=2?'PAIR_LABELS':'PAIR_REPEAT';
 else if(next.failsSince>=cfg.failsSinceValid)kind='STALL';
 if(!kind)return {state:next,fire:null};
 next.fired=true;
 return {state:next,fire:{kind,text:TEXTS[kind],pair,run:next.run,failsSince:next.failsSince}}
}
function replay(events,cfg=CONFIG){
 let st=initial();const out=[];
 for(const e of events){const r=step(st,e,cfg);st=r.state;if(r.fire)out.push({n:e.n,t:e.t,...r.fire})}
 return out
}
/* Level 3 — κατόπιν αιτήματος. ctx={plates, slotIds:[a,b]|[], relations:[τρέχουσες σχέσεις]}.
   Δεν επιλέγει τίποτα για τον παίκτη και δεν ονομάζει φύλλο. */
function oneConditionAway(plates,slotPlate){
 return plates.filter(p=>p.id!==slotPlate.id&&p.target===slotPlate.target&&p.epoch===slotPlate.epoch&&p.method==='scope'&&slotPlate.method==='scope'&&p.sharp&&slotPlate.sharp&&E.differences(slotPlate,p).length===1).length
}
function helpFor(ctx){
 const {plates,slotIds=[],relations=[]}=ctx;
 const slots=slotIds.map(id=>plates.find(p=>p.id===id)).filter(Boolean);
 const done=new Set(relations.map(r=>r.factor)),all=Object.keys(E.LABELS.cond);
 const names=list=>list.map(k=>E.LABELS.cond[k]).join(', ');
 if(slots.length===2&&slots[0].method==='scope'&&slots[1].method==='scope'){
  const diff=E.differences(slots[0],slots[1]);
  if(diff.length>=2){
   const n=slots.reduce((s,p)=>s+oneConditionAway(plates,p),0);
   return {kind:'H_MULTI',text:'Στο τραπέζι διαφέρουν: '+names(diff)+'. '+(n>0?'Στο συρτάρι υπάρχουν φύλλα που διαφέρουν από ένα από τα δύο σε μία μόνο συνθήκη.':'Στο συρτάρι δεν υπάρχει φύλλο που να διαφέρει από ένα από τα δύο σε μία μόνο συνθήκη· χρειάζεται νέα καταγραφή.')}
  }
 }
 if(!done.size)return {kind:'H_NONE',text:'Δεν έχεις ακόμη τεκμηριώσει καμία σύγκριση. Κάθε σύγκριση χρειάζεται δύο φύλλα που διαφέρουν σε μία μόνο συνθήκη.'};
 const missing=all.filter(k=>!done.has(k));
 if(missing.length)return {kind:'H_COVERAGE',text:'Έχεις τεκμηριώσει συγκρίσεις όπου άλλαζε μόνο: '+names(all.filter(k=>done.has(k)))+'. Δεν έχεις ακόμη τεκμηριώσει σύγκριση όπου αλλάζει μόνο: '+names(missing)+'.'};
 return {kind:'H_ALL',text:'Έχεις τεκμηριώσει συγκρίσεις και για τους τρεις παράγοντες. Κάθε σύγκριση ισχύει μόνο για τα σημεία που επέλεξες.'}
}
const api={CONFIG,TEXTS,initial,step,replay,helpFor,oneConditionAway};
if(typeof module!=='undefined')module.exports=api;
return api
})();
