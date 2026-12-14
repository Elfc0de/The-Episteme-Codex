'use strict';
/* DEV-09 · Level 1 και κάρτες τεκμηρίων του Tabula Motus.
   Καθαρές συναρτήσεις, χωρίς DOM. Κανόνες κειμένου (ελέγχονται από tests/test_feedback.js):
   · δηλώσεις, όχι ερωτήσεις· ποτέ «σωστό / λάθος / επιτυχία / αποτυχία / βαθμός»·
   · κανένας κωδικός σώματος, καμία ταυτοποίηση (τα σημεία λέγονται «σημεία»)·
   · το Level 1 λέει τι έδειξε η σύγκριση και ποιο είναι το όριό της, δεν λέει τι να κάνει ο παίκτης στη συνέχεια·
   · η αναμενόμενη/δηλωμένη πρόβλεψη του παίκτη παρατίθεται ως έχει και δεν κρίνεται. */
const Feedback=(()=>{
const M=typeof Motus!=='undefined'?Motus:require('./engine.js');

const EXPECT={
 still:{label:'Θα έμεναν στις ίδιες θέσεις',past:'θα έμεναν στις ίδιες θέσεις ως προς το άστρο'},
 follow:{label:'Θα ακολουθούσαν τον Δία',past:'θα ακολουθούσαν τον Δία'},
 unknown:{label:'Δεν ξέρω',past:null}
};
/* Η ερώτηση της δήλωσης (εμφανίζεται πριν από κάθε στερέωση). */
const DECLARATION={
 prompt:'Αν στερεώσεις τις πλάκες πάνω στο μακρινό άστρο, τι θα κάνουν τα τέσσερα σημεία από νύχτα σε νύχτα;',
 options:['still','follow','unknown'].map(id=>({id,label:EXPECT[id].label}))
};

/* ───── Φάση A ───── */
const A={
 shows:'Στερεωμένες στο άστρο, οι τέσσερις πλάκες δείχνουν τον Δία να προχωρά από νύχτα σε νύχτα και τα τέσσερα σημεία να μετατοπίζονται μαζί του. Στερεωμένες στον Δία, δείχνουν τα τέσσερα σημεία να μένουν γύρω του και το άστρο να μετατοπίζεται.',
 limit:'Αφορά τις τέσσερις νύχτες που καταγράφηκαν και τον τρόπο που κινούνται τα σημεία ως προς τον Δία. Δεν δείχνει ποιο σημείο μιας νύχτας είναι ποιο σημείο της επόμενης, ούτε τι είναι τα σημεία.',
 expect:{
  still:'Είχες δηλώσει ότι τα σημεία θα έμεναν στις ίδιες θέσεις ως προς το άστρο. Οι πλάκες έδειξαν ότι άλλαζαν θέση μαζί με τον Δία.',
  follow:'Είχες δηλώσει ότι τα σημεία θα ακολουθούσαν τον Δία. Οι πλάκες έδειξαν το ίδιο.',
  unknown:'Είχες δηλώσει ότι δεν ήξερες. Οι πλάκες έδειξαν ότι τα σημεία άλλαζαν θέση μαζί με τον Δία.'
 }
};
function level1A(expect){
 const line=A.expect[expect];
 if(!line)throw new Error('level1A: άγνωστη δήλωση '+expect);
 return {family:'FRAME',teacher:'Πλαίσιο αναφοράς · τα σημεία κινούνται μαζί με τον Δία',expectLine:line,shows:A.shows,limit:A.limit,text:[line,A.shows,A.limit].join(' ')};
}

/* ───── Φάση B ───── */
const B={
 enclosed:'Η πλάκα σου έκλεινε και τα τέσσερα σημεία.',
 partial:n=>'Η πλάκα σου έκλεινε '+({1:'ένα',2:'δύο',3:'τρία'}[n])+' από τα τέσσερα σημεία.',
 outside:'Η πλάκα σου δεν έκλεινε κανένα από τα τέσσερα σημεία.',
 rate:{
  still:'Η θέση που διάλεξες αντιστοιχούσε σε Δία που έμεινε σχεδόν εκεί όπου ήταν τη νύχτα 4.',
  slow:'Η θέση που διάλεξες αντιστοιχούσε σε Δία που συνεχίζει πιο αργά από ό,τι στις τέσσερις νύχτες.',
  same:'Η θέση που διάλεξες αντιστοιχούσε σε Δία που συνεχίζει με τον ίδιο ρυθμό όπως στις τέσσερις νύχτες.',
  fast:'Η θέση που διάλεξες αντιστοιχούσε σε Δία που συνεχίζει πιο γρήγορα από ό,τι στις τέσσερις νύχτες.'
 },
 dirOff:'Προς άλλη κατεύθυνση από αυτή των τεσσάρων νυχτών.',
 around:'Τη σφραγισμένη νύχτα τα τέσσερα σημεία βρίσκονταν γύρω από τον Δία, όπως και στις τέσσερις νύχτες που είχες καταγράψει.',
 limit:'Η σύγκριση αφορά μία νύχτα και τη θέση της ομάδας ως σύνολο. Δεν ελέγχει πώς είναι διατεταγμένα τα σημεία μέσα στην ομάδα και δεν αποδεικνύει την εξήγηση· μία πρόβλεψη που ταιριάζει δεν αποκλείει άλλες εξηγήσεις που θα έδιναν την ίδια θέση.'
};
const classLine=r=>r.cls==='enclosed'?B.enclosed:r.cls==='partial'?B.partial(r.count):B.outside;
/* Θέση της ομάδας ως προς το κέντρο της πλάκας: μόνο όταν η πλάκα δεν έκλεινε και τα τέσσερα. */
const offsetLine=r=>r.cls==='enclosed'?'':'Η ομάδα βρισκόταν '+r.words+'.';
function level1B(r){
 const rateLine=B.rate[r.rate]+(r.dirOff?' '+B.dirOff:'');
 const parts=[classLine(r),offsetLine(r),rateLine,B.around,B.limit].filter(Boolean);
 return {family:'PREDICT_'+r.cls.toUpperCase(),teacher:'Πρόβλεψη · '+({enclosed:'έκλεινε και τα τέσσερα',partial:'έκλεινε μέρος της ομάδας',outside:'δεν έκλεινε κανένα'}[r.cls])+' · ρυθμός: '+({still:'στάσιμος',slow:'πιο αργός',same:'ίδιος',fast:'πιο γρήγορος'}[r.rate]),
  classLine:classLine(r),offsetLine:offsetLine(r),rateLine,around:B.around,limit:B.limit,text:parts.join(' ')};
}
/* Μήνυμα μετά τη μετακίνηση της πλάκας (αναθεώρηση). Δεν είναι βαθμός: περιγράφει τη νέα θέση. */
function reviseLine(r){
 return r.cls==='enclosed'?'Με τη νέα θέση η πλάκα κλείνει και τα τέσσερα σημεία.':r.cls==='partial'?'Με τη νέα θέση η πλάκα κλείνει '+({1:'ένα',2:'δύο',3:'τρία'}[r.count])+' από τα τέσσερα σημεία.':'Με τη νέα θέση η πλάκα δεν κλείνει κανένα από τα τέσσερα σημεία.';
}

/* ───── Κάρτες τεκμηρίων (μορφή του καταλόγου 00_core.js: id, caseId, type, title, origin, conditions, limits, logCategory, logText + question, status) ───── */
const ORIGIN='Επινοημένες καταγραφές τεσσάρων νυχτών και επινοημένο όργανο (μυθοπλαστική προσομοίωση, όχι ιστορικά δεδομένα).';
const CARDS={
 ev_c1_frame:{
  id:'ev_c1_frame',caseId:'case1',type:'Σύγκριση πλαισίων',
  title:'Τα τέσσερα σημεία κινούνται μαζί με τον Δία',
  question:'Ποια σχέση μπορεί να εξηγεί τις μεταβολές που παρατήρησα;',
  status:'partial',origin:ORIGIN,
  conditions:'Τέσσερις διαφανείς πλάκες, μία για κάθε νύχτα, στερεωμένες πάνω στο μακρινό άστρο και πάνω στον Δία.',
  limits:A.limit,
  logCategory:'Εργαστήριο'
 },
 ev_c1_predict:{
  id:'ev_c1_predict',caseId:'case1',type:'Πρόβλεψη',
  title:'Πρόβλεψη για μια νύχτα που δεν είχα δει',
  question:'Αν αυτή η σχέση ισχύει, τι προβλέπει για μια νύχτα που δεν έχω δει;',
  status:'partial',origin:ORIGIN,
  conditions:'Μία κυκλική πλάκα πρόβλεψης, τοποθετημένη και σφραγισμένη πριν ανοιχτεί η καταγραφή της νύχτας 14· σύγκριση με το άνοιγμα της σφραγισμένης νύχτας.',
  limits:B.limit,
  logCategory:'Εργαστήριο'
 }
};
/* Κείμενο ημερολογίου (δικό του για κάθε κάρτα, από την οπτική του παίκτη), χωρίς κρίση. */
function logTextA(expect){
 const e=EXPECT[expect];
 return 'Στερέωσες τις τέσσερις πλάκες και πάνω στο μακρινό άστρο και πάνω στον Δία. '+(e&&e.past?'Πριν στερεώσεις είχες δηλώσει ότι τα σημεία '+e.past+'.':'Πριν στερεώσεις είχες δηλώσει ότι δεν ήξερες.');
}
function logTextB(r,revised){
 return 'Σφράγισες μια πρόβλεψη για τη νύχτα '+M.nightNo(M.SEALED)+'. '+classLine(r)+' '+(revised?'Μετά το άνοιγμα μετακίνησες την πλάκα.':'Μετά το άνοιγμα άφησες την πλάκα εκεί που ήταν.');
}
function card(kind,st){
 if(kind==='A'){
  if(!st||!st.A||!st.A.done)return null;
  return {...CARDS.ev_c1_frame,logText:logTextA(st.A.expect),notes:A.expect[st.A.expect]};
 }
 if(kind==='B'){
  if(!st||!st.B||!st.B.done||!st.B.result)return null;
  return {...CARDS.ev_c1_predict,logText:logTextB(st.B.result,!!st.B.revised),notes:classLine(st.B.result)};
 }
 return null;
}

/* ───── Κείμενα διεπαφής (ένα σημείο αλήθειας· ο Astra τα χρησιμοποιεί αυτούσια, δεν τα ξαναδιατυπώνει) ───── */
const UI={
 station:'Tabula Motus',
 aPrompt:'Τέσσερις διαφανείς πλάκες, μία για κάθε νύχτα. Κάθε πλάκα έχει τον Δία, τέσσερα σημεία και ένα μακρινό άστρο.',
 pins:{star:'Στερέωση στο άστρο',jupiter:'Στερέωση στον Δία',free:'Ελεύθερες πλάκες'},
 plateLabel:t=>'Νύχτα '+(t+1),
 finishA:'Δέσε',
 bPrompt:'Τη νύχτα '+(M.SEALED+1)+' δεν έχεις καταγραφή. Πού θα βρίσκονται τα τέσσερα σημεία; Τοποθέτησε την πλάκα πάνω στην περιοχή όπου περιμένεις να τα βρεις.',
 seal:'Σφράγισε την πρόβλεψη',
 open:'Άνοιξε τη σφραγισμένη νύχτα',
 reviseHint:'Μπορείς να μετακινήσεις την πλάκα ή να την αφήσεις εκεί που είναι.',
 confirm:'Κράτα αυτή τη θέση',
 help:'Ζητώ βοήθεια',
 l1Title:'Σημασία και όρια',l1Shows:'Δείχνει',l1Limit:'Όριο',
 sealedBadge:'Σφραγισμένη νύχτα',
 plateName:'Πλάκα πρόβλεψης'
};
const FORBIDDEN=/σωστ|λάθος|σφάλμα|επιτυχ|αποτυχ|βαθμ|πόντ|σκορ|μπράβο|Ιώ\b|Γανυμήδ|Καλλιστ|Ευρώπη|Μεδίκει|\bcal\b|\bgan\b|\bio\b|\beur\b/i;
const allTexts=()=>[DECLARATION.prompt,...DECLARATION.options.map(o=>o.label),A.shows,A.limit,...Object.values(A.expect),
 B.enclosed,B.partial(1),B.partial(2),B.partial(3),B.outside,...Object.values(B.rate),B.dirOff,B.around,B.limit,
 ...Object.values(CARDS).flatMap(c=>[c.title,c.question,c.conditions,c.limits,c.origin]),UI.aPrompt,UI.bPrompt,UI.seal,UI.open,UI.reviseHint,UI.confirm,UI.finishA,UI.help,...Object.values(UI.pins)];
return {EXPECT,DECLARATION,UI,A,B,CARDS,FORBIDDEN,level1A,level1B,reviseLine,classLine,logTextA,logTextB,card,allTexts}
})();
if(typeof module!=='undefined')module.exports=Feedback;
