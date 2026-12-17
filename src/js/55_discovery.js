/* Increment 5b: contextual narrative, derived from evidence and existing journal.
   No new save schema, no rewards, no automatic navigation.
   8f: the model/prediction requirement of the hearing is met by the Tabula Motus evidence (ev_c1_frame, ev_c1_predict).
   Saves of 8e.2 that already hold the legacy ev_c1_medici keep that progress: it satisfies both (nothing is lost, nothing is fabricated). */
setup.Discovery = (function () {
  'use strict';
  var C = setup.Codex, h = setup.UI.h;
  var nightIds = ['ev_c1_rotation','ev_c1_nights','ev_c1_lens','ev_c1_observer','ev_c1_jupiter_roll'];
  function nightSeen() { return nightIds.some(function (id) { return C.hasEvidence(id); }); }
  // 8c.1: contextual boundaries. Access depends on discovered information, not an arbitrary click sequence.
  function conflictSeen(){return C.hasEvidence('ev_c1_letter')&&['l_stick','l_illusion','l_stay'].some(function(id){return C.did('a_c1_pin_'+id);});}
  function conflictsEstablished(){return C.hasEvidence('ev_c1_letter')&&(C.did('a_c1_pin_l_stick')||C.did('a_c1_pin_l_stay'))&&C.did('a_c1_pin_l_illusion');}
  function labOpen(){return C.hasEvidence('ev_c1_concord')&&conflictsEstablished();}
  function originSeen(){return setup.EightE.labDone();}
  // 8f: «μοντέλο» = σύγκριση πλαισίων (Tabula Motus Α) ή παλιός πίνακας· «πρόβλεψη» = πρόβλεψη (Tabula Motus Β) ή παλιός πίνακας.
  function modelSeen(){return C.hasEvidence('ev_c1_frame')||C.hasEvidence('ev_c1_medici');}
  function predictSeen(){return C.hasEvidence('ev_c1_predict')||C.hasEvidence('ev_c1_medici');}
  function modelWorkDone(){return (C.hasEvidence('ev_c1_frame')&&C.hasEvidence('ev_c1_predict'))||C.hasEvidence('ev_c1_medici');}
  function modelOpen(){return labOpen()&&originSeen()&&C.hasEvidence('ev_c1_nights');}
  function hypothesisOpen(){return labOpen()&&(C.hasEvidence('ev_c1_terrestrial')||nightSeen());}
  // Retain internal diagnostic requirements for the transitional hearing; never display this as a solution checklist.
  function missing(){var a=[];if(!setup.EightE.terrestrial()||!setup.EightE.lantern())a.push('terrestrial');if(!originSeen())a.push('origin');if(!C.hasEvidence('ev_c1_nights'))a.push('change');if(!modelSeen())a.push('model');if(!predictSeen())a.push('predict');return a;}
  function reconcile(){
    if(!labOpen())return;
    // DEV-05/07 synchronize only actual current evidence; old diagnostic activities are no longer reachable.
    // 8f: the Medici board is gone from the active path; Tabula Motus evidence is collected when the station reports a completed phase.
  }
  function ready(){if(C.did('a_c1_completed'))return true;if(!labOpen())return false;reconcile();return missing().length===0;}
  // One live hearing surface shared by the laboratory, desk and completed experiments.
  // No list of future solutions. A previously attempted but invalid check can be revisited.
  function hearing(root){
    var ok=ready(), c=State.variables.codex.cases.case1, med=modelWorkDone();
    var pendingGround=med&&!C.hasEvidence('ev_c1_terrestrial'), pending=med&&!ok;
    var key=String(ok)+':'+String(pendingGround)+':'+String(pending)+':'+String((c.tower&&c.tower.attempts||[]).length);
    if(root.dataset.hearingKey===key)return;root.dataset.hearingKey=key;root.replaceChildren();root.hidden=!(ok||pending);
    if(ok){if(State.passage==='Case1_Medici'&&C.hasEvidence('ev_c1_predict')&&C.hasEvidence('ev_c1_frame')&&!C.did('a_c1_debate')){
      var bridge=h('div','ep-transition');['Έχεις εξετάσει το όργανο, τη συμπεριφορά των φωτεινών σημείων και τη σχέση τους με τον Δία.','Μπορούν όμως τα τεκμήριά σου να στηρίξουν την ερμηνεία που προτείνεις;','Ο Cremonini περιμένει την απάντησή σου.'].forEach(function(t){bridge.appendChild(h('p',null,t));});root.appendChild(bridge);
    }else if(!C.did('a_c1_completed'))root.appendChild(h('p',null,'Ο Cremonini είναι έτοιμος να συζητήσει τα ευρήματά σου.'));var b=h('button','cx-submit','Αντιπαράθεση με τον Cremonini');b.type='button';b.onclick=function(){Engine.play('Case1_Debate');};root.appendChild(b);}
    else if(pending){root.appendChild(h('p',null,pendingGround?'Οι συγκρίσεις αποθηκεύτηκαν. Η επίγεια δοκιμή δεν έχει ακόμη δώσει επιβεβαιωμένη καταγραφή. Η έρευνα παραμένει ανοιχτή.':'Οι συγκρίσεις αποθηκεύτηκαν. Η έρευνα παραμένει ανοιχτή· μπορείς να επανεξετάσεις τις καταγραφές σου.'));var b=h('button','cx-submit','Επιστροφή στο τραπέζι');b.type='button';b.onclick=function(){Engine.play('Case1_Table');};root.appendChild(b);}
  }
  function makeHearing(){var root=h('div','confront-bar ec-hearing-status');root.dataset.hearingHere='true';root.setAttribute('aria-live','polite');hearing(root);return root;}
  function questions(){
    if(C.did('a_c1_completed'))return [];
    var q=[],concord=C.hasEvidence('ev_c1_concord');
    var ground=C.hasEvidence('ev_c1_terrestrial'),rotation=C.hasEvidence('ev_c1_rotation'),observer=C.hasEvidence('ev_c1_observer'),lens=C.hasEvidence('ev_c1_lens'),nights=C.hasEvidence('ev_c1_nights'),roll=C.hasEvidence('ev_c1_jupiter_roll'),model=modelSeen();
    function add(id,text,state,ids){q.push({id:id,text:text,state:state,evidence:ids.filter(function(x){return C.hasEvidence(x);})});}
    if(!concord)return q;
    if(!conflictsEstablished())add('discrepancy','Γιατί διαφέρουν οι δύο καταγραφές;', 'open',['ev_c1_concord']);
    if(C.did('a_c1_pin_l_stick')||C.did('a_c1_pin_l_stay')||ground)add('O1','Πόσο αξιόπιστο είναι το μέσο της παρατήρησης;',ground?'partial':'open',['ev_c1_letter','ev_c1_inconclusive','ev_c1_terrestrial','ev_c1_lantern','ev_c1_rotation','ev_c1_observer']);
    if(C.did('a_c1_pin_l_illusion')||rotation||observer||lens||roll)add('O2','Τι γνωρίζουμε για την προέλευση των φωτεινών σημείων;',rotation||observer||lens||roll?'partial':'open',['ev_c1_letter','ev_c1_concord','ev_c1_rotation','ev_c1_observer','ev_c1_lens','ev_c1_jupiter_roll']);
    if(nights||model)add('O3','Ποια σχέση μπορεί να εξηγεί τις μεταβολές που παρατήρησες;',model?'partial':'open',['ev_c1_nights','ev_c1_frame','ev_c1_predict','ev_c1_medici']);
    // If the player pinned only a general statement, keep a genuine unresolved question visible.
    if(!q.length)add('discrepancy','Γιατί διαφέρουν οι δύο καταγραφές;','open',['ev_c1_concord']);
    return q;
  }
  function current(){return questions()[0]||null;}
  function strategies(){var a=[];if(C.hasEvidence('ev_c1_concord'))a.push(['Συγκρίνω','Παρατηρώ ομοιότητες και διαφορές χωρίς να αποφασίζω από πριν τι σημαίνουν.']);if(conflictsEstablished())a.push(['Εντοπίζω σημεία σύγκρουσης','Ξεχωρίζω τι υποστηρίζεται και τι αμφισβητείται πριν επιλέξω πώς θα το εξετάσω.']);if(C.hasEvidence('ev_c1_terrestrial'))a.push(['Ελέγχω','Συγκρίνω το αποτέλεσμα με μια ανεξάρτητη καταγραφή.']);if(C.hasEvidence('ev_c1_nights')||C.hasEvidence('ev_c1_observer'))a.push(['Παρατηρώ ξανά','Εξετάζω τι αλλάζει και τι παραμένει.']);if(C.hasEvidence('ev_c1_rotation')||C.hasEvidence('ev_c1_lens')||C.hasEvidence('ev_c1_jupiter_roll'))a.push(['Ελέγχω μεταβολές','Μεταβάλλω μια συνθήκη και εξετάζω τι αλλάζει.']);if(C.hasEvidence('ev_c1_frame'))a.push(['Αλλάζω σημείο αναφοράς','Περιγράφω τις ίδιες καταγραφές ως προς δύο διαφορετικά σημεία αναφοράς και συγκρίνω τι αλλάζει σε καθεμία.']);if(C.hasEvidence('ev_c1_predict'))a.push(['Προβλέπω πριν ελέγξω','Δεσμεύομαι σε μια πρόβλεψη πριν δω την καταγραφή και τη συγκρίνω μετά.']);if(C.hasEvidence('ev_c1_medici'))a.push(['Συνδέω','Συγκρίνω ανταγωνιστικές εξηγήσεις με τα τεκμήρια.']);return a;}
  function render(root,here){
    var q=questions();var key=JSON.stringify(q)+':'+here+':'+C.did('a_c1_completed');if(root.dataset.discoveryKey===key)return;root.dataset.discoveryKey=key;
    root.replaceChildren();var fold=h('details','ec-thread-fold');fold.open=root.dataset.threadOpen==='true';fold.appendChild(h('summary','discovery-kicker','ΝΗΜΑ ΤΗΣ ΕΡΕΥΝΑΣ'+(q.length?' · '+q.length+' ερωτήματα':'')));fold.addEventListener('toggle',function(){root.dataset.threadOpen=String(fold.open);});root.appendChild(fold);
    if(C.did('a_c1_completed')){fold.appendChild(h('p','discovery-context','Η υπόθεση ολοκληρώθηκε. Τα ευρήματα παραμένουν στον Φάκελο.'));return;}
    if(!q.length){fold.appendChild(h('p','discovery-context','Δεν υπάρχει ακόμη ανοιχτό ερώτημα.'));return;}
    q.forEach(function(x){var row=h('div','ec-question-row');row.appendChild(h('p','discovery-question',(x.state==='partial'?'◐ ':'○ ')+x.text));row.appendChild(h('span','ec-thread-state',x.state==='partial'?'Υπάρχουν σχετικά ευρήματα · παραμένει υπό εξέταση':'Ανοιχτό ερώτημα'));if(x.evidence.length){var d=h('details','ec-thread-evidence');d.appendChild(h('summary',null,'Σχετικές καταγραφές ('+x.evidence.length+')'));x.evidence.forEach(function(id){var item=h('button','discovery-link ec-evidence-link',C.catalog.evidence[id].title+' · Άνοιξε τον Φάκελο');item.type='button';item.onclick=function(){C.openPanel('folder',id);};d.appendChild(item);});row.appendChild(d);}fold.appendChild(row);});
  }
  function refresh() {
    reconcile();document.querySelectorAll('#passages [data-discovery-here]').forEach(function (root) { render(root,root.dataset.discoveryHere); });
    document.querySelectorAll('#passages [data-hearing-here]').forEach(hearing);
  }
  function make(here) {
    var root=h('aside','discovery-thread'); root.dataset.discoveryHere=here;
    root.setAttribute('aria-label','Νήμα της έρευνας');
    root.setAttribute('aria-live','polite');
    render(root,here); return root;
  }
  // Documents change inside the passage; a single delegated event also covers keyboard input.
  jQuery(document).on(':passagedisplay', refresh);
  jQuery(document).on('click change pointerup keyup','#passages',function(){setTimeout(refresh,0);});
  return {current:current,ready:ready,missing:missing,make:make,makeHearing:makeHearing,reconcile:reconcile,refresh:refresh,questions:questions,strategies:strategies,conflictSeen:conflictSeen,conflictsEstablished:conflictsEstablished,labOpen:labOpen,modelOpen:modelOpen,hypothesisOpen:hypothesisOpen,modelSeen:modelSeen,predictSeen:predictSeen,modelWorkDone:modelWorkDone};
}());
Macro.add('c1thread',{handler:function(){this.output.appendChild(setup.Discovery.make(String(this.args[0])));}});

Macro.add('c1hearing',{handler:function(){this.output.appendChild(setup.Discovery.makeHearing());}});
