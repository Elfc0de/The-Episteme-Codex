'use strict';
/* DEV-09 · Προβολή εκπαιδευτικού (?teacher=1) και εξαγωγή περίληψης. Καθαρές συναρτήσεις πάνω στο log συμβάντων του session.
   Περιγράφει τη διαδρομή του μαθητή· δεν χαρακτηρίζει καμία δήλωση ή πρόβλεψη ως «λάθος» και δεν δίνει βαθμό.
   Προσοχή: ο χρόνος είναι ενδεικτικός (δεν αφαιρεί αδράνεια ή αλλαγή καρτέλας). Δεν περιέχει προσωπικά στοιχεία. */
const TeacherView=(()=>{
const M=typeof Motus!=='undefined'?Motus:require('./engine.js');
const F=typeof Feedback!=='undefined'?Feedback:require('./feedback.js');
const ACTION_TYPES=['declare','pin','unpin','finish_a','place','seal','open','revise','finish_b'];
const RATE_LABEL={still:'στάσιμος',slow:'πιο αργός',same:'ίδιος',fast:'πιο γρήγορος'};
const CLS_LABEL={enclosed:'έκλεινε και τα τέσσερα',partial:'έκλεινε μέρος της ομάδας',outside:'δεν έκλεινε κανένα'};
const of=(ev,t)=>ev.filter(e=>e.type===t);
const first=(ev,t)=>ev.find(e=>e.type===t);
const mins=ms=>ms==null?null:Math.round(ms/6000)/10;
function summarize(st){
 const ev=st.events||[];
 const t0=ev.length?ev[0].at:null,tA=first(ev,'finish_a'),tB=first(ev,'finish_b');
 const pins=of(ev,'pin'),order=st.A.order.slice();
 const placeBeforeSeal=ev.filter(e=>e.type==='place'&&(!first(ev,'seal')||e.at<=first(ev,'seal').at)).length;
 const r=st.B.result;
 const out={
  v:1,
  phase:M&&st.A.done?(st.B.done?'done':'B'):'A',
  completeA:!!st.A.done,completeB:!!st.B.done,
  actions:ev.filter(e=>ACTION_TYPES.includes(e.type)).length,
  minutes:{A:tA&&t0!=null?mins(tA.at-t0):null,B:tA&&tB?mins(tB.at-tA.at):null,total:tB&&t0!=null?mins(tB.at-t0):null},
  A:{expect:st.A.expect,expectLabel:st.A.expect?F.EXPECT[st.A.expect].label:null,order,
     pinsTotal:pins.length,unpins:of(ev,'unpin').length,declareChanges:Math.max(0,of(ev,'declare').length-1),
     expectedStillAndShownMoving:st.A.expect==='still'},
  B:{placements:placeBeforeSeal,plate:st.B.plate,sealed:st.B.sealed,
     cls:r?r.cls:null,clsLabel:r?CLS_LABEL[r.cls]:null,count:r?r.count:null,
     rate:r?r.rate:null,rateLabel:r?RATE_LABEL[r.rate]:null,dirOff:r?r.dirOff:null,words:r?r.words:null,
     revised:!!st.B.revised,reviseCls:st.B.reviseResult?st.B.reviseResult.cls:null,reviseCount:st.B.reviseResult?st.B.reviseResult.count:null},
  helps:{...st.helps},reminders:of(ev,'l2_reminder').length,l1Opens:of(ev,'l1_open').filter(e=>!e.auto).length,l1Auto:of(ev,'l1_open').filter(e=>e.auto).length,events:ev.length
 };
 return out;
}
/* Γραμμές για την οθόνη του εκπαιδευτικού. Ουδέτερες παρατηρήσεις, όχι κρίσεις. */
function lines(st){
 const s=summarize(st),L=[];
 L.push('Κατάσταση: '+({A:'Φάση Α σε εξέλιξη',B:'Φάση Β σε εξέλιξη',done:'Ολοκληρώθηκαν Α και Β'}[s.phase]));
 if(s.A.expect)L.push('Δήλωση πριν τη στερέωση: «'+s.A.expectLabel+'»'+(s.A.declareChanges?' (άλλαξε '+s.A.declareChanges+' φορές πριν τη στερέωση)':'')+'.');
 if(s.A.order.length)L.push('Στερεώσεις: '+s.A.order.map(a=>({star:'άστρο',jupiter:'Δίας'}[a])).join(' → ')+' · συνολικά '+s.A.pinsTotal+' στερεώσεις, '+s.A.unpins+' αποδεσμεύσεις.');
 if(s.B.sealed)L.push('Πρόβλεψη: σφραγίστηκε μετά από '+s.B.placements+' τοποθετήσεις της πλάκας.');
 if(s.B.cls)L.push('Αποτέλεσμα σύγκρισης: '+s.B.clsLabel+' ('+s.B.count+'/4) · ρυθμός που υπονοούσε η θέση: '+s.B.rateLabel+(s.B.dirOff?' · άλλη κατεύθυνση':'')+'.');
 if(s.B.cls)L.push('Αναθεώρηση: '+(s.B.revised?'μετακίνησε την πλάκα ('+s.B.reviseCount+'/4 στη νέα θέση)':'άφησε την πλάκα όπου ήταν')+'.');
 L.push('Βοήθεια: Α '+s.helps.A+', Β '+s.helps.B+' · υπενθυμίσεις: '+s.reminders+' · άνοιγμα «Σημασία και όρια» από τον παίκτη: '+s.l1Opens+'.');
 if(s.minutes.total!=null)L.push('Ενδεικτική διάρκεια: Α '+s.minutes.A+' λεπτά, Β '+s.minutes.B+' λεπτά, σύνολο '+s.minutes.total+' λεπτά · '+s.actions+' ενέργειες.');
 return L;
}
/* Αντικείμενο εξαγωγής (JSON). Περιέχει τη σύνοψη και το ακατέργαστο log, χωρίς άλλα δεδομένα. */
const exportSummary=st=>({kind:'tabula-motus-summary',version:1,summary:summarize(st),events:(st.events||[]).map(e=>({...e}))});
return {RATE_LABEL,CLS_LABEL,summarize,lines,exportSummary}
})();
if(typeof module!=='undefined')module.exports=TeacherView;
