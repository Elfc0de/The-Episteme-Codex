'use strict';
/* DEV-09 · Σταθμός: λεπτός προσαρμογέας γύρω από τον reducer. Κρατά την κατάσταση, δέχεται ενέργειες από τη διεπαφή και ειδοποιεί
   όσους παρακολουθούν (διεπαφή, αποθήκευση, bridge). Δεν αγγίζει DOM ούτε αποθήκευση. Το ρολόι δίνεται απ' έξω ώστε να ελέγχεται σε tests. */
const Station=(()=>{
const S=typeof Session!=='undefined'?Session:require('./session.js');
function create(opts){
 const clock=(opts&&opts.clock)||(()=>Date.now());
 let state=S.initial();const subs=[];
 const notify=type=>subs.slice().forEach(f=>f(type,state));
 return {
  state:()=>state,
  derive:()=>S.derive(state),
  /* αποκατάσταση από save· επιστρέφει true αν βρέθηκε έγκυρο save, αλλιώς ξεκινά νέο session */
  connect(saved){const r=S.restore(saved);state=r.state;notify('restore');return r.restored},
  /* η διεπαφή στέλνει π.χ. {type:'pin',anchor:'star'}· το at μπαίνει εδώ */
  dispatch(action){
   const before=state,r=S.reduce(state,{at:clock(),...action});
   if(r.ok&&r.state!==before){state=r.state;notify(action.type)}
   return r;
  },
  onChange(f){subs.push(f);return ()=>{const i=subs.indexOf(f);if(i>=0)subs.splice(i,1)}},
  snapshot:()=>S.snapshot(state),
  evidence:()=>S.evidence(state),
  isComplete:()=>S.derive(state).complete
 };
}
return {create}
})();
if(typeof module!=='undefined')module.exports=Station;
