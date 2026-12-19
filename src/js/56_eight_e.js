/* 8e: isolated DEV-05/07 stations, state and evidence owned by SugarCube. (8f: state() is shared with 57_eight_f.js, which keeps the Tabula Motus snapshot in eightE.motus.)
   postMessage also works for local file:// testing (no file-origin DOM access). */
setup.EightE=(function(){
 'use strict';
 var C=setup.Codex,h=setup.UI.h;
 var labels={leaves:'Φύλλα',fork:'Διχάλα του κορμού',cloth:'Ύφασμα',emblem:'Έμβλημα',bell:'Καμπάνα',inscription:'Επιγραφή',crack:'Ρωγμή',lantern:'Φανός'};
 var claims={accurate:'Το όργανο αποδίδει σωστά αυτό που βλέπω.',distorted:'Το όργανο παραμορφώνει αυτό που βλέπω.',uncertain:'Δεν μπορώ να πω.'};
 var managed={P0:'ev_c1_observer',P1:'ev_c1_rotation',P2:'ev_c1_lens',P3:'ev_c1_jupiter_roll'};
 var current=null,timer=null;
 // file:// has browser-dependent serialized origins; keep the exact WindowProxy check.
 var localFile=location.protocol==='file:';
 var messageOrigin=localFile||location.origin==='null'?'*':location.origin;
 function allowedOrigin(origin){return localFile?(origin==='null'||origin==='file://'):location.origin==='null'||origin===location.origin;}
 function cs(){return State.variables.codex.cases.case1;}
 function st(){var c=cs();return c.eightE||(c.eightE={testimonium:null,previews:{},lab:null,evidence:[],flags:[],complete:false,motus:null});}
 function terrestrial(){return !!(cs().eightE&&cs().eightE.testimonium&&cs().eightE.testimonium.ground);}
 function lantern(){return !!(cs().eightE&&cs().eightE.testimonium&&cs().eightE.testimonium.lantern);}
 function labDone(){return !!(cs().eightE&&cs().eightE.complete);}
 function log(id,text,repeat){C.logActivity('case1',id,'Εργαστήριο',text,repeat);}
 function persist(){if(setup.persist)setup.persist.sync();}
 function refresh(){persist();setup.Discovery.refresh();if(typeof cxRefreshCounts==='function')cxRefreshCounts();C.applyFresh();updateNext();}
 function updateNext(){if(!current)return;var b=current.next;if(current.summary)current.summary.hidden=!(labDone()&&C.hasEvidence('ev_c1_jupiter_roll')&&(C.hasEvidence('ev_c1_rotation')||C.hasEvidence('ev_c1_lens'))&&!C.hasEvidence('ev_c1_nights'));
  if(current.summary&&current.frame.closest){var passage=current.frame.closest('.passage'),intro=passage&&passage.querySelector('.ep-arrival');if(intro)intro.hidden=labDone();}
  b.hidden=current.kind==='testimonium'?!lantern():!labDone();
  if(current.kind==='laboratory')b.classList.toggle('ep114-next-ready',!b.hidden&&!C.hasEvidence('ev_c1_nights'));}
 function revealLabNext(){
  if(!current||current.kind!=='laboratory'||current.next.hidden||document.fullscreenElement||C.hasEvidence('ev_c1_nights'))return;
  var b=current.next;if(!b.getBoundingClientRect||!b.scrollIntoView)return;
  var r=b.getBoundingClientRect();
  if(r.top<0||r.bottom>window.innerHeight)b.scrollIntoView({block:'center',behavior:'auto'});
 }
 function outcome(r){return r.witness.outcome==='agreement'?'ev_c1_terrestrial':r.witness.outcome==='disagreement'?'ev_c1_lantern':'ev_c1_inconclusive';}
 function testUpdate(msg){
  var s=st(),before=s.testimonium,after=msg.snapshot;
  if(!after||!Array.isArray(after.records))return;
  s.testimonium=after;
  if(msg.preview)s.previews[msg.preview.number]=msg.preview;
  if(msg.type==='capture')log('a_c1_testimonium_capture','Κατέγραψες: '+labels[after.records.at(-1).shot.feature]+'.',true);
  if(msg.type==='compare')log('a_c1_testimonium_compare','Άνοιξες τη σφραγισμένη μαρτυρία.',true);
  after.records.forEach(function(r){
   if(!r.witness||!r.claim)return;
   var old=before&&before.records.find(function(x){return x.shot.number===r.shot.number;});
   if(old&&old.claim===r.claim)return;
   var id=outcome(r),text='Καταγραφή '+r.shot.number+' · '+labels[r.shot.feature]+' · '+(r.shot.feature==='lantern'?'Νύχτα':'Φως ημέρας')+'. Εκτίμηση: '+claims[r.claim];
   C.collect(id,text);C.recordEntry('case1','observations',text,'o_8e_test_'+r.shot.number);
   log('a_c1_testimonium_claim',text,true);
  });
  refresh();
  if(msg.type==='finish'&&lantern()){if(document.fullscreenElement&&document.exitFullscreen)document.exitFullscreen().catch(function(){});Engine.play('Case1_Night');}
 }
 function imported(){
  var t=st().testimonium,out=[];if(!t)return out;
  t.records.filter(function(r){return r.shot.feature==='lantern'&&r.witness&&r.claim&&r.witness.outcome==='disagreement';}).forEach(function(r){
   // Coordinates in the lab use the same tower-world origin (200,175), not the Testimonium crop scale.
   out.push({target:'tower',lens:0,rotation:0,focus:r.shot.focus,epoch:1,observer:'Εγώ',method:'scope',sourceId:'T'+r.shot.number+'-scope'});
   out.push({target:'tower',lens:null,rotation:null,focus:null,epoch:1,observer:'Μάρτυρας',method:'near',sourceId:'T'+r.shot.number+'-near'});
  });return out;
 }
 function relationText(r){return r.sentence||'Συσχέτιση καταγραφών.';}
 function labUpdate(msg){
  var s=st();
  if(msg.type==='config'){if(s.lab)s.lab.config=msg.config;if(!timer)timer=setTimeout(function(){timer=null;persist();},250);return;}
  if(!msg.snapshot||!Array.isArray(msg.snapshot.relations))return;
  var previous=s.lab,oldComplete=s.complete;
  s.lab=msg.snapshot;s.flags=msg.flags||[];s.complete=!!msg.complete;
  if(Array.isArray(msg.evidence))s.evidence=msg.evidence;
  var c=cs();if(!c.notes)c.notes={};var active=s.lab.relations.filter(function(r){return r.ok&&!r.duplicate&&!r.withdrawn;});
  Object.keys(managed).forEach(function(g){
   var id=managed[g],rels=active.filter(function(r){return r.gate===g;});
   if(rels.length){var notes=rels.map(function(r){var e=s.evidence.find(function(e){return e.order===r.order;});return e?relationText(e):r.text;}).join(' ');C.collect(id,notes);c.notes[id]=notes;}
   else{c.evidence=c.evidence.filter(function(x){return x!==id;});if(c.notes)delete c.notes[id];}
  });
  // Detailed attempts live in lab snapshot; the main log records meaningful milestones and actual events, not every pointer movement.
  var oldSerial=previous?previous.serial:0;
  if(previous&&msg.snapshot.serial<oldSerial){log('a_c1_lab_reset','Ξεκίνησες νέο εργαστήριο.',true);oldSerial=0;}
  msg.snapshot.events.filter(function(e){return e.n>oldSerial;}).forEach(function(e){
   var t='';if(e.type==='capture')t='Κατέγραψες φύλλο '+e.id+' · '+(e.target==='sky'?'Δίας':'Φανός')+' · '+e.observer+'.';
   else if(e.type==='attempt')t=(e.ok&&!e.duplicate?'Τεκμηριωμένη σχέση: ':e.duplicate?'Υπάρχουσα σχέση: ':'Μη τεκμηριωμένη σχέση: ')+e.text;
   else if(e.type==='withdraw')t='Απέσυρες τη σχέση '+e.id+'.';
   else if(e.type==='lens_change')t='Άλλαξες φακό.';
   if(t)log('a_c1_lab_'+e.type,t,true);
  });
  if(s.complete&&!oldComplete)log('a_c1_lab_complete','Οι σχέσεις των παρατηρήσεων τεκμηριώθηκαν.',true);
  if(!s.complete&&oldComplete)log('a_c1_lab_reopen','Αναθεώρησες την τεκμηρίωση του εργαστηρίου.',true);
  refresh();
  if(s.complete&&!oldComplete&&msg.event==='attempt')revealLabNext();
 }
 function mount(kind){
  if(C.did&&C.did('a_c1_completed')){
   var archive=h('section','ep-transition');
   archive.appendChild(h('strong',null,'Επανεξέταση καταγραφών'));
   var items=kind==='testimonium'?['ev_c1_terrestrial','ev_c1_lantern','ev_c1_inconclusive'].map(visual):[relationPanel()];
   items.filter(Boolean).forEach(function(panel){archive.appendChild(panel);});
   if(!items.some(Boolean))archive.appendChild(h('p',null,'Δεν υπάρχουν αποθηκευμένες εικόνες για αυτόν τον σταθμό.'));
   var folder=h('button','cx-submit','Τεκμήρια και όρια');folder.type='button';folder.onclick=function(){C.openPanel('folder');};archive.appendChild(folder);
   return archive;
  }
  var root=h('section','ec8e-station'),frame=h('iframe','ec8e-frame');
  frame.title=kind==='testimonium'?'Testimonium: επίγειες παρατηρήσεις':'Εργαστήριο παρατήρησης και πίνακας συσχετίσεων';
  frame.allow='fullscreen';frame.setAttribute('allowfullscreen','');
  var nav=h('div','ec8e-nav'),next=h('button','cx-submit',kind==='testimonium'?'Στο εργαστήριο παρατήρησης':'Στο Τραπέζι Πειραμάτων');next.type='button';next.hidden=true;
  next.onclick=function(){Engine.play(kind==='testimonium'?'Case1_Night':'Case1_Table');};
  var full=h('button','cx-submit','Μεγέθυνση εργαστηρίου');full.type='button';full.onclick=function(){if(frame.requestFullscreen)frame.requestFullscreen().catch(function(){});};if(!frame.requestFullscreen)full.hidden=true;
  nav.appendChild(full);nav.appendChild(next);root.appendChild(nav);root.appendChild(frame);
  var item={kind:kind,frame:frame,next:next};current=item;
  if(kind==='laboratory'){
   var summary=h('div','ep-transition');summary.hidden=true;summary.setAttribute('role','status');
   summary.appendChild(h('p',null,'Οι έλεγχοί σου προσφέρουν πλέον συγκεκριμένους λόγους εμπιστοσύνης στις παρατηρήσεις σου, αλλά και λόγους επιφύλαξης. Τέσσερα φωτεινά σημεία διατηρούν τη θέση τους ακόμη και όταν περιστρέφεται το όργανο.'));summary.appendChild(h('p',null,'Αν πρόκειται για πραγματικά ουράνια σώματα, ποια σχέση έχουν με τον Δία; Και τι θα σήμαινε για την καθιερωμένη κοσμολογία η ύπαρξη ενός άλλου κέντρου περιφοράς;'));
   root.insertBefore(summary,nav);item.summary=summary;
  }
  frame.addEventListener('load',function(){
   if(current!==item||!frame.isConnected)return;
   var s=st();
   frame.contentWindow.postMessage({channel:'episteme-8e',type:'init',kind:kind,saved:kind==='testimonium'?s.testimonium:s.lab,imports:kind==='laboratory'?imported():[]},messageOrigin);
  });
  frame.src='experiments/'+kind+'/index.html'+(kind==='laboratory'&&new URLSearchParams(location.search).get('teacher')==='1'?'?teacher=1':'');
  updateNext();return root;
 }
 window.addEventListener('message',function(e){
  var m=e.data;if(!current||!current.frame.isConnected||e.source!==current.frame.contentWindow||!m||m.channel!=='episteme-8e'||m.kind!==current.kind||!allowedOrigin(e.origin))return;
  if(current.kind==='testimonium')testUpdate(m);else labUpdate(m);
 });
 function visual(id){
  var s=cs().eightE;if(!s)return null;
  var testIds=['ev_c1_terrestrial','ev_c1_lantern','ev_c1_inconclusive'];
  if(testIds.indexOf(id)>=0&&s.testimonium){
   var rows=s.testimonium.records.filter(function(r){return r.claim&&r.witness&&outcome(r)===id;});if(!rows.length)return null;
   var root=h('div','tm-archive-records');rows.slice().reverse().forEach(function(r){var d=h('details','tm-archive-pair');d.appendChild(h('summary',null,'Καταγραφή '+r.shot.number+' · '+labels[r.shot.feature]));var p=s.previews[r.shot.number];if(p){var grid=h('div','tm-archive-grid');['mine','witness'].forEach(function(k){var a=h('div','tm-archive-pane'),im=h('img','ec8e-thumb');a.appendChild(h('p',null,k==='mine'?'Παρατηρητής':'Βοηθός'));im.src=p[k];im.alt=k==='mine'?'Καταγραφή Παρατηρητή':'Μαρτυρία βοηθού';if(k==='mine'&&!r.shot.sharp)im.style.filter='blur(5px)';a.appendChild(im);grid.appendChild(a);});d.appendChild(grid);}d.appendChild(h('p',null,claims[r.claim]));root.appendChild(d);});return root;
  }
  return null;
 }
 function relationPanel(){var s=cs().eightE;if(!s||!s.evidence.length)return null;var root=h('details','ec-folder-section');root.appendChild(h('summary',null,'Τεκμηριωμένες σχέσεις ('+s.evidence.length+')'));s.evidence.forEach(function(r){var card=h('div','cx-card');card.appendChild(h('strong',null,r.title));card.appendChild(h('p',null,r.sentence));var grid=h('div','tm-archive-grid');r.plates.forEach(function(p){var pane=h('div','tm-archive-pane'),img=h('img','ec8e-thumb');img.src=p.thumb;img.alt=p.label;pane.appendChild(img);pane.appendChild(h('p',null,p.label));grid.appendChild(pane);});card.appendChild(grid);root.appendChild(card);});return root;}
 return {mount:mount,terrestrial:terrestrial,lantern:lantern,labDone:labDone,visual:visual,relationPanel:relationPanel,state:st};
}());
Macro.add('c1station8e',{handler:function(){this.output.appendChild(setup.EightE.mount(String(this.args[0])));}});
