/* 8f: Tabula Motus (DEV-09.1). Απομονωμένος σταθμός σε iframe· την κατάσταση και τα τεκμήρια τα κρατά το SugarCube.
   Κανάλι postMessage 'episteme-8f', kind 'tabula' (το εργαστήριο 8e χρησιμοποιεί το 'episteme-8e', οι δύο γέφυρες δεν επηρεάζουν η μία την άλλη).
   Κατάσταση: $codex.cases.case1.eightE.motus (απούσα ή null = ο σταθμός δεν έχει ανοιχτεί ή το save είναι παλιότερο).
   Τεκμήρια: ev_c1_frame (μετά το «Δέσε») και ev_c1_predict (μετά το «Κράτα»). Συλλέγονται μόνο όταν το ίδιο το snapshot δηλώνει ότι η φάση
   ολοκληρώθηκε· ποτέ από μόνη την ύπαρξη του σταθμού. Το ev_c1_medici του παλιού πίνακα (8e.2) αναγνωρίζεται μόνο για παλιά saves. */
setup.EightF = (function () {
  'use strict';
  var C = setup.Codex, h = setup.UI.h;
  var CHANNEL = 'episteme-8f', KIND = 'tabula', CASE = 'case1';
  var CARDS = { ev_c1_frame: { phase: 'A', obs: 'o_8f_frame' }, ev_c1_predict: { phase: 'B', obs: 'o_8f_predict' } };
  var current = null;
  // file:// έχει serialized origins που εξαρτώνται από τον browser· κρατάται ο ακριβής έλεγχος του WindowProxy (όπως στο 8e).
  var localFile = location.protocol === 'file:';
  var messageOrigin = localFile || location.origin === 'null' ? '*' : location.origin;
  function allowedOrigin(origin) { return localFile ? (origin === 'null' || origin === 'file://') : location.origin === 'null' || origin === location.origin; }

  function state() { return setup.EightE.state(); }
  function saved() { var m = state().motus; return m && typeof m === 'object' ? m : null; }
  function frameDone() { return C.hasEvidence('ev_c1_frame'); }
  function predictDone() { return C.hasEvidence('ev_c1_predict'); }
  function legacy() { return C.hasEvidence('ev_c1_medici'); }
  /* Ολοκληρωμένη εργασία του σταθμού: και οι δύο φάσεις, ή ο παλιός πίνακας σε save της 8e.2 (δεν χάνεται πρόοδος). */
  function done() { return (frameDone() && predictDone()) || legacy(); }
  function modelDone() { return frameDone() || legacy(); }
  function persist() { if (setup.persist) { setup.persist.sync(); } }
  function log(id, text) { C.logActivity(CASE, id, 'Εργαστήριο', text); }
  function text(v, max) { return String(v == null ? '' : v).slice(0, max || 700); }

  function refresh() {
    persist();
    if (setup.Discovery) { setup.Discovery.refresh(); }
    if (typeof cxRefreshCounts === 'function') { cxRefreshCounts(); }
    C.applyFresh();
    updateNext();
  }
  function updateNext() { if (current) { current.next.hidden = !done(); var passage=current.frame.closest&&current.frame.closest('.passage'),intro=passage&&passage.querySelector('.ep-four');if(intro)intro.hidden=frameDone(); } }

  /* Ένα μήνυμα snapshot από τον σταθμό. Επιστρέφει true αν έγινε δεκτό (για tests). */
  function update(msg) {
    var snap = msg && msg.snapshot;
    if (!snap || typeof snap !== 'object' || snap.v !== 1 || !snap.A || typeof snap.A !== 'object' || !snap.B || typeof snap.B !== 'object' || !Array.isArray(snap.events)) { return false; }
    var s = state();
    s.motus = snap;
    // Ενέργειες του παίκτη που αξίζει να φαίνονται στο Ιστορικό (μία φορά η καθεμία). Η αποκατάσταση δεν είναι ενέργεια.
    if (msg.event === 'seal' && snap.B.sealed) { log('a_c1_tabula_seal', 'Σφράγισες την πρόβλεψή σου. Η καταγραφή της σφραγισμένης νύχτας έμεινε κλειστή.'); }
    if (msg.event === 'open' && snap.B.opened) { log('a_c1_tabula_open', 'Άνοιξες τη σφραγισμένη νύχτα και είδες τη σύγκριση.'); }
    // Τεκμήρια: μόνο για φάση που το snapshot δηλώνει ολοκληρωμένη και μόνο όσα ξέρει ο κατάλογος.
    (Array.isArray(msg.evidence) ? msg.evidence : []).forEach(function (card) {
      var meta = card && CARDS[card.id];
      if (!meta || !snap[meta.phase] || snap[meta.phase].done !== true) { return; }
      if (meta.phase === 'B' && !(snap.A && snap.A.done === true)) { return; }
      var note = text(card.notes), logText = text(card.logText);
      C.collect(card.id, note, logText || null);
      if (logText) {
        var prev = C.latest(CASE, 'observations', meta.obs);
        if (!prev || prev.text !== logText) { C.recordEntry(CASE, 'observations', logText, meta.obs); }
      }
    });
    refresh();
    return true;
  }

  function mount() {
    var snapshot=saved(), locked=C.did('a_c1_completed')||done();
    if(locked && (!snapshot || !snapshot.B || !snapshot.B.done)){
      var archive=h('section','ep-transition');
      archive.appendChild(h('p',null,legacy()?'Η αποθήκευση περιέχει τον παλαιότερο πίνακα. Διατηρείται η αρχική καταγραφή του.':'Δεν υπάρχει πλήρες αποθηκευμένο σύνολο πλακών.'));
      ['ev_c1_medici','ev_c1_frame','ev_c1_predict','ev_c1_nights'].forEach(function(id){
        if(!C.hasEvidence(id))return;
        var link=h('button','cx-submit',C.catalog.evidence[id].title);link.type='button';
        link.onclick=function(){C.openPanel('folder',id);};archive.appendChild(link);
      });
      return archive;
    }
    var root = h('section', 'ec8e-station ec8f-station'), frame = h('iframe', 'ec8e-frame ec8f-frame');
    frame.title = 'Tabula Motus: διαφανείς πλάκες των τεσσάρων νυχτών και σφραγισμένη νύχτα';
    frame.allow = 'fullscreen'; frame.setAttribute('allowfullscreen', '');
    var nav = h('div', 'ec8e-nav'), next = h('button', 'cx-submit', 'Στο Τραπέζι Πειραμάτων');
    next.type = 'button'; next.hidden = true;
    next.onclick = function () { if (document.fullscreenElement && document.exitFullscreen) { document.exitFullscreen().catch(function () {}); } Engine.play('Case1_Table'); };
    var full = h('button', 'cx-submit', 'Μεγέθυνση');
    full.type = 'button';
    full.onclick = function () { if (frame.requestFullscreen) { frame.requestFullscreen().catch(function () {}); } };
    if (!frame.requestFullscreen) { full.hidden = true; }
    nav.appendChild(full); root.appendChild(nav); root.appendChild(frame); root.appendChild(next);
    var item = { frame: frame, next: next, locked: locked };
    current = item;
    frame.addEventListener('load', function () {
      if (current !== item || !frame.isConnected) { return; }
      frame.contentWindow.postMessage({ channel: CHANNEL, type: 'init', kind: KIND, saved: saved() }, messageOrigin);
    });
    frame.src = 'experiments/tabula/index.html' + (new URLSearchParams(location.search).get('teacher') === '1' ? '?teacher=1' : '');
    updateNext();
    return root;
  }

  window.addEventListener('message', function (e) {
    var m = e.data;
    if (!current || !current.frame.isConnected || e.source !== current.frame.contentWindow || !m || m.channel !== CHANNEL || m.kind !== KIND || !allowedOrigin(e.origin)) { return; }
    if(m.type==='layout' && Number.isFinite(m.height) && m.height>=100 && m.height<=50000){
      if(document.fullscreenElement!==current.frame)current.frame.style.height=Math.ceil(m.height+4)+'px';
      return;
    }
    if(m.type==='snapshot'&&!current.locked)update(m);
  });

  return { mount: mount, update: update, done: done, modelDone: modelDone, frameDone: frameDone, predictDone: predictDone, legacy: legacy, saved: saved };
}());
Macro.add('c1station8f', { handler: function () { this.output.appendChild(setup.EightF.mount()); } });
