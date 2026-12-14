'use strict';
/* DEV-09 · Level 2 (υπενθύμιση που καθρεφτίζει τη διαδικασία, μετά από αδράνεια) και Level 3 («Ζητώ βοήθεια», μόνο κατόπιν αιτήματος).
   Καθαρές συναρτήσεις. Κανόνες: το Level 2 λέει τι έχει γίνει, όχι τι λείπει· το Level 3 έχει μόνο ερωτήσεις και δεν κατονομάζει
   λύση, σχέση ή επόμενο βήμα· ποτέ δεν επηρεάζει το αν ο παίκτης προχωρά. Όλα τα όρια είναι προσωρινά [Υ] και θα βαθμονομηθούν από το playtest. */
const Hints=(()=>{
const M=typeof Motus!=='undefined'?Motus:require('./engine.js');
const NIGHT=M.nightNo(M.SEALED);
const CONFIG={idleMs:90000};
/* Υποκατάσταση = το πιο ειδικό στάδιο της φάσης. Το κλειδί χρησιμοποιείται για να εμφανιστεί το πολύ μία υπενθύμιση ανά στάδιο. */
function stage(st){
 const A=st.A,B=st.B;
 if(!A.done){
  if(!A.expect)return 'A0';
  if(!A.order.length)return 'A1';
  if(A.order.length===1)return 'A2';
  return 'A3';
 }
 if(!B.done){
  if(!B.plate)return 'B0';
  if(!B.sealed)return 'B1';
  if(!B.opened)return 'B2';
  return 'B3';
 }
 return 'done';
}
const REMINDER={
 A0:'Οι τέσσερις πλάκες είναι ελεύθερες. Δεν έχεις δηλώσει ακόμη τι περιμένεις.',
 A1:'Έχεις δηλώσει τι περιμένεις. Οι πλάκες είναι ακόμη ελεύθερες.',
 A2:'Έχεις δει τις πλάκες στερεωμένες σε ένα σημείο.',
 A3:'Έχεις δει τις πλάκες και με τις δύο στερεώσεις.',
 B0:'Η νύχτα '+NIGHT+' δεν έχει ανοίξει και η πλάκα πρόβλεψης δεν έχει τοποθετηθεί.',
 B1:'Η πλάκα πρόβλεψης έχει τοποθετηθεί, αλλά η πρόβλεψη δεν έχει σφραγιστεί.',
 B2:'Η πρόβλεψη είναι σφραγισμένη και η νύχτα δεν έχει ανοίξει.',
 B3:'Η νύχτα έχει ανοίξει. Μπορείς να αφήσεις την πλάκα όπου είναι ή να τη μετακινήσεις.'
};
/* Level 3: ερωτήσεις, με σειρά. Δεν επαναλαμβάνεται η ίδια ερώτηση όσο υπάρχει επόμενη· στο τέλος ξαναδίνεται η τελευταία. */
const QUESTIONS={
 A:[
  'Τι αλλάζει στην εικόνα όταν κρατάς ακίνητο κάτι διαφορετικό κάθε φορά;',
  'Τι δεν έχεις ακόμη δοκιμάσει να κρατήσεις ακίνητο;',
  'Τι κοινό έχουν οι κινήσεις των τεσσάρων σημείων, όταν αλλάζεις το σημείο στο οποίο στερεώνεις τις πλάκες;'
 ],
 B:[
  'Πού βρισκόταν ο Δίας σε καθεμία από τις τέσσερις νύχτες; Τι σχέδιο σχηματίζουν οι θέσεις του;',
  'Αν τα τέσσερα σημεία συνοδεύουν τον Δία, πού θα βρίσκεται η ομάδα όταν ο Δίας φτάσει στη νύχτα '+NIGHT+';',
  'Τι θα άλλαζε στην πρόβλεψή σου αν ο Δίας συνέχιζε πιο αργά ή πιο γρήγορα από ό,τι στις τέσσερις νύχτες;'
 ]
};
const initial=()=>({fired:{},n:{A:0,B:0}});
const phaseOf=st=>st.A.done?(st.B.done?'done':'B'):'A';
/* Level 3: επιστρέφει την επόμενη ερώτηση της φάσης. Δεν εξαρτάται από το αν ο παίκτης «χρειάζεται» βοήθεια. */
function help(st,count){
 const ph=phaseOf(st);
 if(ph==='done')return null;
 const list=QUESTIONS[ph],i=Math.min(count==null?st.helps[ph]:count,list.length-1);
 return {level:3,phase:ph,index:i,text:list[i]};
}
/* Level 2: καλείται με τη διάρκεια αδράνειας. Επιστρέφει {fire,key,text} και ενημερωμένο hint state (το πολύ μία φορά ανά στάδιο). */
function reminder(st,hintState,idleMs,cfg=CONFIG){
 const hs=hintState||initial(),key=stage(st);
 if(key==='done'||hs.fired[key]||!(idleMs>=cfg.idleMs))return {state:hs,fire:null};
 return {state:{...hs,fired:{...hs.fired,[key]:true}},fire:{level:2,key,text:REMINDER[key]}};
}
return {CONFIG,REMINDER,QUESTIONS,stage,phaseOf,initial,help,reminder}
})();
if(typeof module!=='undefined')module.exports=Hints;
