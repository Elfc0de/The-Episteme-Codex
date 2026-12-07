/* === Πολιτική ιστορικού ===
   Ο παίκτης δεν μπορεί να γυρίσει πίσω (Back/Forward/Undo): μετά τη δήλωση πρόβλεψης και την
   παρατήρηση δεν αλλάζει η αρχική δέσμευση. Το ιστορικό κρατά μόνο την τρέχουσα στιγμή.
   Τα Saves και το Restart μένουν διαθέσιμα. */
Config.history.maxStates = 1;
Config.history.controls = false;

/* === The Episteme Codex: πυρήνας ===
   setup.Codex.catalog  : αμετάβλητος κατάλογος (τεκμήρια, εργαλεία) — δεν αποθηκεύεται στα Saves.
   State.variables.codex: μεταβλητό state του παίκτη ($codex) — αποθηκεύεται με Save/Load.
   Κανόνες:
   - Κάθε τεκμήριο, εργαλείο και ορόσημο έχει σταθερό id και καταγράφεται μία φορά (ασφαλές σε επανεμφάνιση passage).
   - Δεν υπάρχει βαθμός ή κρυφό προφίλ: το Activity Log δείχνει μόνο πραγματικές ενέργειες.
   - Τα ορόσημα της έρευνας ΕΙΝΑΙ οι εγγραφές του Activity Log (did(id)), όχι ξεχωριστά flags. */
setup.Codex = (function () {
  'use strict';

  function deepFreeze(o) {
    Object.keys(o).forEach(function (k) { if (o[k] && typeof o[k] === 'object') { deepFreeze(o[k]); } });
    return Object.freeze(o);
  }

  var JOURNAL_SECTIONS = [
    ['hypotheses', 'Υποθέσεις'],
    ['predictions', 'Προβλέψεις'],
    ['observations', 'Παρατηρήσεις'],
    ['conclusions', 'Συμπεράσματα']
  ];

  var catalog = deepFreeze({
    cases: {
      case1: {
        id: 'case1', title: 'Φάκελος I: Γαλιλαίος (Πάδοβα, 1610)',
        mystery: 'Δίπλα στον Δία φαίνονται μικρά φωτεινά σημεία που αλλάζουν θέση από νύχτα σε νύχτα. Είναι πραγματικά σώματα ή αποτέλεσμα του οργάνου;',
        hypotheses: [
          { id: 'celestial', text: 'Τα φωτεινά σημεία είναι πραγματικά σώματα κοντά στον Δία.' },
          { id: 'artifact', text: 'Τα φωτεινά σημεία είναι τεχνουργήματα του οργάνου (φακός, ανακλάσεις).' },
          { id: 'mixed', text: 'Μερικά σημεία είναι πραγματικά και μερικά είναι τεχνουργήματα του οργάνου.' }
        ],
        predictions: [
          { id: 'match', text: 'Ο βοηθός θα βρει από κοντά την ίδια λεπτομέρεια που θα δω στο τηλεσκόπιο.' },
          { id: 'differ', text: 'Το τηλεσκόπιο θα δείξει λεπτομέρειες που ο βοηθός δεν θα βρει από κοντά.' },
          { id: 'unsure', text: 'Δεν έχω βάση για πρόβλεψη· θα δω τι θα συμβεί.' }
        ],
        observation: { id: 'o1', text: 'Στον επίγειο στόχο το τηλεσκόπιο έδειξε την επιγραφή «M·D·C·X» και μια ρωγμή στο τρίτο τόξο· ο βοηθός βρήκε τα ίδια από κοντά.' }
      }
    },
    evidence: {
      ev_c1_letter: {
        id: 'ev_c1_letter', caseId: 'case1', type: 'Έγγραφο',
        title: 'Επιστολή του Cesare Cremonini',
        origin: 'Επινοημένη επιστολή (μυθοπλαστική προσομοίωση) που αποδίδει την ένσταση των φυσικών φιλοσόφων της εποχής.',
        conditions: 'Γράφεται πριν από οποιαδήποτε κοινή δοκιμή του οργάνου.',
        limits: 'Εκφράζει μια ένσταση για το όργανο· δεν περιέχει παρατηρήσεις για τον Δία.',
        logCategory: 'Έρευνα', logText: 'Διάβασες την επιστολή του Cremonini.'
      },
      ev_c1_notes: {
        id: 'ev_c1_notes', caseId: 'case1', type: 'Καταγραφή',
        title: 'Σημειωματάριο παρατηρήσεων του Γαλιλαίου',
        origin: 'Αναπαράσταση σημειώσεων με βάση τις παρατηρήσεις του Ιανουαρίου 1610 (μυθοπλαστική προσομοίωση).',
        conditions: 'Επτά διαδοχικές νύχτες, με το ίδιο όργανο και τον ίδιο παρατηρητή.',
        limits: 'Μία μόνο πηγή παρατήρησης, χωρίς ανεξάρτητο έλεγχο· περιέχει και την ερμηνεία του παρατηρητή.',
        logCategory: 'Έρευνα', logText: 'Διάβασες το σημειωματάριο παρατηρήσεων του Γαλιλαίου.'
      },
      ev_c1_terrestrial: {
        id: 'ev_c1_terrestrial', caseId: 'case1', type: 'Δοκιμή',
        title: 'Δοκιμή του τηλεσκοπίου σε επίγειο στόχο',
        origin: 'Επινοημένη δοκιμή στο καμπαναριό της Πάδοβας (μυθοπλαστική προσομοίωση).',
        conditions: 'Επίγειος στόχος που ελέγχεται και από κοντά· ο βοηθός επιβεβαίωσε την επιγραφή «M·D·C·X» και τη ρωγμή στο τρίτο τόξο.',
        limits: 'Δείχνει ότι ο φακός δεν επινοεί λεπτομέρειες σε έναν επίγειο στόχο. Δεν αποδεικνύει από μόνη της ότι τα σημεία γύρω από τον Δία είναι ουράνια σώματα.',
        logCategory: 'Εργαστήριο', logText: 'Δοκίμασες το τηλεσκόπιο σε επίγειο στόχο (καμπαναριό)· η επιγραφή επαληθεύτηκε από κοντά.'
      }
    },
    tools: {
      tool_galileo_calibration: {
        id: 'tool_galileo_calibration', caseId: 'case1', icon: '🔭',
        name: 'Τηλεσκόπιο Παρατήρησης',
        title: 'Κανόνας Βαθμονόμησης (Γαλιλαίος, 1610)',
        when: 'Όταν κάποιος επικαλείται είτε τυφλή αυθεντία (τίτλους, ονόματα) είτε «γυμνές» παρατηρήσεις χωρίς έλεγχο της μεθόδου.',
        question: '«Έχει δοκιμαστεί η μέθοδος ή το όργανο σε ανεξάρτητα επαληθεύσιμες συνθήκες;»'
      }
    }
  });

  /* ---------- State ---------- */
  function newCase() {
    return { evidence: [], journal: { hypotheses: [], predictions: [], observations: [], conclusions: [] } };
  }
  function newState() {
    return {
      v: 1,
      profile: { alias: '', avatar: '🕵️‍♂️', transparencyAccepted: false },
      activeCase: 'case1',
      nav: { returnTo: 'Case1_Desk' },
      tools: [],
      cases: { case1: newCase() },
      activityLog: [],
      seq: 0
    };
  }
  function st() { return State.variables.codex; }
  function cs(caseId) {
    var s = st();
    if (!s.cases[caseId]) { s.cases[caseId] = newCase(); }
    return s.cases[caseId];
  }

  /* ---------- Activity Log ---------- */
  function did(id) {
    return st().activityLog.some(function (e) { return e.id === id; });
  }
  /* repeatable=false: καταγράφεται μία φορά ανά id. repeatable=true: κάθε φορά, με αριθμό έκδοσης (rev). */
  function logActivity(caseId, id, category, text, repeatable) {
    var s = st();
    if (!repeatable && did(id)) { return false; }
    var rev = s.activityLog.filter(function (e) { return e.id === id; }).length + 1;
    s.seq += 1;
    var entry = { n: s.seq, id: id, caseId: caseId, category: category, text: text };
    if (repeatable) { entry.rev = rev; }
    s.activityLog.push(entry);
    return true;
  }

  /* ---------- Evidence ---------- */
  function evidenceDef(evId) {
    var def = catalog.evidence[evId];
    if (!def) { throw new Error('Άγνωστο τεκμήριο: ' + evId); }
    return def;
  }
  function hasEvidence(evId) {
    return cs(evidenceDef(evId).caseId).evidence.indexOf(evId) !== -1;
  }
  function addEvidence(evId) {
    var def = evidenceDef(evId);
    var list = cs(def.caseId).evidence;
    if (list.indexOf(evId) !== -1) { return false; }
    list.push(evId);
    return true;
  }
  /* Προσθήκη τεκμηρίου + καταγραφή ενέργειας (ασφαλές σε επαναλαμβανόμενη κλήση). */
  function collect(evId) {
    var def = evidenceDef(evId);
    var added = addEvidence(evId);
    if (added) { logActivity(def.caseId, 'got_' + evId, def.logCategory, def.logText); }
    return added;
  }

  /* ---------- Tools ---------- */
  function toolDef(toolId) {
    var def = catalog.tools[toolId];
    if (!def) { throw new Error('Άγνωστο εργαλείο: ' + toolId); }
    return def;
  }
  function hasTool(toolId) { return st().tools.indexOf(toolId) !== -1; }
  function grantTool(toolId) {
    var def = toolDef(toolId);
    if (hasTool(toolId)) { return false; }
    st().tools.push(toolId);
    logActivity(def.caseId, 'got_' + toolId, 'Εργαλείο', 'Απέκτησες το εργαλείο «' + def.name + '».');
    return true;
  }

  /* ---------- Journal ---------- */
  /* Κάθε αναθεώρηση ίδιου id προστίθεται ως νέα έκδοση· οι παλιές διατηρούνται.
     Το extra (π.χ. {choice, reason}) αντιγράφεται στην εγγραφή. */
  function recordEntry(caseId, type, text, id, extra) {
    var j = cs(caseId).journal;
    if (!j[type]) { throw new Error('Άγνωστος τύπος καταγραφής: ' + type); }
    var s = st();
    var rev = j[type].filter(function (e) { return e.id === id; }).length + 1;
    s.seq += 1;
    var entry = { n: s.seq, id: id, rev: rev, text: text };
    if (extra) { Object.keys(extra).forEach(function (k) { entry[k] = extra[k]; }); }
    j[type].push(entry);
    return rev;
  }
  /* Τελευταία έκδοση μιας καταγραφής ή null. */
  function latest(caseId, type, id) {
    var list = cs(caseId).journal[type] || [];
    var versions = list.filter(function (e) { return e.id === id; });
    return versions.length ? versions[versions.length - 1] : null;
  }

  /* ---------- Προφίλ ---------- */
  function displayName() {
    var a = String(st().profile.alias || '').trim();
    return a || 'Ερευνητής';
  }
  function acceptTransparency() { st().profile.transparencyAccepted = true; }

  function counts() {
    var s = st();
    var ev = 0;
    Object.keys(s.cases).forEach(function (k) { ev += s.cases[k].evidence.length; });
    return { evidence: ev, tools: s.tools.length, log: s.activityLog.length };
  }

  /* ---------- Κείμενο καταγραφής (για αντιγραφή/ανατροφοδότηση) ---------- */
  function logAsText() {
    var s = st();
    var lines = ['The Episteme Codex — Καταγραφή ενεργειών'];
    if (String(s.profile.alias || '').trim()) { lines.push('Ψευδώνυμο: ' + displayName()); }
    s.activityLog.forEach(function (e, i) {
      lines.push((i + 1) + '. [' + e.category + '] ' + e.text + (e.rev && e.rev > 1 ? ' (έκδοση ' + e.rev + ')' : ''));
    });
    return lines.join('\n');
  }

  /* ---------- Panels (dialogs) ---------- */
  function h(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) { e.className = cls; }
    if (text != null) { e.textContent = text; }
    return e;
  }
  function openDialog(title, node) {
    Dialog.setup(title, 'codex-dialog');
    Dialog.body().appendChild(node);
    Dialog.open();
  }
  function emptyNote(text) { return h('p', 'cx-muted', text); }

  function panelJournal() {
    var root = h('div', 'cx-panel');
    root.appendChild(h('p', 'cx-muted', 'Εδώ κρατάς τις υποθέσεις, τις προβλέψεις, τις παρατηρήσεις και τα συμπεράσματά σου. Όταν αλλάζεις γνώμη, η παλιά εκδοχή παραμένει ορατή.'));
    var j = cs(st().activeCase).journal;
    JOURNAL_SECTIONS.forEach(function (sec) {
      var entries = j[sec[0]];
      root.appendChild(h('h4', 'cx-sub', sec[1]));
      if (!entries.length) { root.appendChild(emptyNote('Δεν υπάρχει ακόμη καταγραφή.')); return; }
      var ids = [];
      entries.forEach(function (e) { if (ids.indexOf(e.id) === -1) { ids.push(e.id); } });
      ids.forEach(function (id) {
        var versions = entries.filter(function (e) { return e.id === id; });
        var last = versions[versions.length - 1];
        var card = h('div', 'cx-card');
        card.appendChild(h('div', null, last.text));
        if (last.reason) { card.appendChild(h('div', 'cx-muted', 'Αιτιολόγηση: ' + last.reason)); }
        if (versions.length > 1) {
          var d = h('details');
          d.appendChild(h('summary', null, 'Προηγούμενες εκδοχές (' + (versions.length - 1) + ')'));
          versions.slice(0, -1).forEach(function (v) { d.appendChild(h('p', 'cx-old', 'Έκδοση ' + v.rev + ': ' + v.text + (v.reason ? ' (Αιτιολόγηση: ' + v.reason + ')' : ''))); });
          card.appendChild(d);
        }
        root.appendChild(card);
      });
    });
    return root;
  }

  function panelEvidence() {
    var root = h('div', 'cx-panel');
    root.appendChild(h('p', 'cx-muted', 'Κάθε τεκμήριο έχει προέλευση, συνθήκες και όρια. Ένα τεκμήριο δεν είναι «σωστό» ή «λάθος» από μόνο του· αποκτά σημασία σε σχέση με έναν συγκεκριμένο ισχυρισμό.'));
    var any = false;
    Object.keys(catalog.evidence).forEach(function (evId) {
      if (!hasEvidence(evId)) { return; }
      any = true;
      var def = catalog.evidence[evId];
      var card = h('div', 'cx-card');
      var head = h('div', 'cx-card-head');
      head.appendChild(h('strong', null, def.title));
      head.appendChild(h('span', 'cx-tag', def.type));
      card.appendChild(head);
      [['Προέλευση', def.origin], ['Συνθήκες', def.conditions], ['Όρια', def.limits]].forEach(function (row) {
        var p = h('p', 'cx-row');
        p.appendChild(h('span', 'cx-label', row[0] + ': '));
        p.appendChild(document.createTextNode(row[1]));
        card.appendChild(p);
      });
      root.appendChild(card);
    });
    if (!any) { root.appendChild(emptyNote('Δεν έχεις συλλέξει ακόμη τεκμήρια. Εξέτασε τα αντικείμενα του Γραφείου και του Εργαστηρίου.')); }
    return root;
  }

  function panelTools() {
    var root = h('div', 'cx-panel');
    root.appendChild(h('p', 'cx-muted', 'Τα εργαλεία είναι ερωτήματα και τρόποι ελέγχου που κερδίζεις από την έρευνά σου. Δεν αποτελούν τεκμήρια.'));
    var any = false;
    Object.keys(catalog.tools).forEach(function (toolId) {
      if (!hasTool(toolId)) { return; }
      any = true;
      var def = catalog.tools[toolId];
      var card = h('div', 'cx-card');
      card.appendChild(h('strong', null, def.icon + ' ' + def.name));
      card.appendChild(h('div', 'cx-muted', def.title));
      var p1 = h('p', 'cx-row'); p1.appendChild(h('span', 'cx-label', 'Πότε το χρησιμοποιείς: ')); p1.appendChild(document.createTextNode(def.when)); card.appendChild(p1);
      var p2 = h('p', 'cx-row'); p2.appendChild(h('span', 'cx-label', 'Ερώτηση-κλειδί: ')); p2.appendChild(h('em', null, def.question)); card.appendChild(p2);
      root.appendChild(card);
    });
    if (!any) { root.appendChild(emptyNote('Δεν έχεις αποκτήσει ακόμη εργαλείο.')); }
    [2, 3, 4].forEach(function (n) { root.appendChild(h('p', 'cx-locked', '🔒 Φάκελος ' + n + ': δεν έχει ανοίξει ακόμη')); });
    return root;
  }

  function copyText(text, btn) {
    function done(ok) { btn.textContent = ok ? '✔ Αντιγράφηκε' : 'Η αντιγραφή απέτυχε'; }
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      done(ok);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { done(true); }, fallback);
    } else { fallback(); }
  }

  function panelLog() {
    var root = h('div', 'cx-panel');
    root.appendChild(h('p', 'cx-muted', 'Η καταγραφή δείχνει τι έκανες στην έρευνά σου. Δεν υπάρχει βαθμός, ζωές ή προφίλ.'));
    var log = st().activityLog;
    if (!log.length) {
      root.appendChild(emptyNote('Δεν έχεις κάνει ακόμη κάποια ενέργεια.'));
      return root;
    }
    var ol = h('ol', 'cx-log');
    log.forEach(function (e) {
      var li = h('li');
      li.appendChild(h('span', 'cx-cat', e.category));
      li.appendChild(document.createTextNode(' ' + e.text + (e.rev && e.rev > 1 ? ' (έκδοση ' + e.rev + ')' : '')));
      ol.appendChild(li);
    });
    root.appendChild(ol);
    var btn = h('button', 'cx-copy', 'Αντιγραφή καταγραφής');
    btn.type = 'button';
    btn.addEventListener('click', function () { copyText(logAsText(), btn); });
    root.appendChild(btn);
    return root;
  }

  var PANELS = {
    journal: ['Ερευνητικό Ημερολόγιο', panelJournal],
    evidence: ['Τεκμήρια', panelEvidence],
    tools: ['Εργαλεία', panelTools],
    log: ['Καταγραφή Ενεργειών', panelLog]
  };
  function openPanel(name) {
    var p = PANELS[name];
    if (!p) { throw new Error('Άγνωστο panel: ' + name); }
    openDialog(p[0], p[1]());
  }

  return {
    catalog: catalog,
    newState: newState,
    did: did, logActivity: logActivity,
    hasEvidence: hasEvidence, addEvidence: addEvidence, collect: collect,
    hasTool: hasTool, grantTool: grantTool,
    recordEntry: recordEntry, latest: latest,
    displayName: displayName, acceptTransparency: acceptTransparency,
    counts: counts, logAsText: logAsText,
    openPanel: openPanel
  };
}());

/* <<codexName>>: εμφανίζει το ψευδώνυμο ως απλό κείμενο (χωρίς HTML και χωρίς wiki markup). */
Macro.add('codexName', {
  handler: function () {
    this.output.appendChild(document.createTextNode(setup.Codex.displayName()));
  }
});

/* === Φάκελος Ι: Ερευνητικό Σημείωμα (υπόθεση, πρόβλεψη, σύγκριση, αναθεώρηση) ===
   Η φάση της έρευνας ΔΕΝ αποθηκεύεται ως μεταβλητή· προκύπτει από το Journal και τα τεκμήρια:
   - υπόθεση h1: ελεύθερα αναθεωρήσιμη (κάθε αλλαγή = νέα έκδοση)
   - πρόβλεψη p1: κλειδώνει όταν καταγραφεί, πριν από τη δοκιμή του τηλεσκοπίου
   - παρατήρηση o1: καταγράφεται αυτόματα όταν γίνει η επίγεια δοκιμή */
setup.Case1 = (function () {
  'use strict';
  var C = setup.Codex;
  var CASE = 'case1';
  var cat = C.catalog.cases.case1;
  var flashMsg = '';
  var pendingFocus = null;

  function h(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) { e.className = cls; }
    if (text != null) { e.textContent = text; }
    return e;
  }
  function find(list, id) {
    for (var i = 0; i < list.length; i++) { if (list[i].id === id) { return list[i]; } }
    return null;
  }

  /* ---------- Παράγωγη κατάσταση ---------- */
  function docsRead() { return C.hasEvidence('ev_c1_letter') && C.hasEvidence('ev_c1_notes'); }
  function tested() { return C.hasEvidence('ev_c1_terrestrial'); }
  function hypothesis() { return C.latest(CASE, 'hypotheses', 'h1'); }
  function prediction() { return C.latest(CASE, 'predictions', 'p1'); }
  function hasPrediction() { return !!prediction(); }

  /* ---------- Ενέργειες ---------- */
  function flash(msg) { flashMsg = msg; }

  function saveHypothesis(choice, reason) {
    var opt = find(cat.hypotheses, choice);
    if (!opt) { return false; }
    reason = String(reason || '').trim().slice(0, 140);
    var cur = hypothesis();
    var after = tested();
    if (cur && cur.choice === choice && (cur.reason || '') === reason) {
      if (after) {
        C.logActivity(CASE, 'a_c1_h_kept', 'Ημερολόγιο', 'Διατήρησες την υπόθεσή σου μετά την παρατήρηση.');
        flash('Η υπόθεσή σου παραμένει ίδια και καταγράφηκε ότι την διατήρησες.');
      } else {
        flash('Δεν άλλαξε κάτι στην υπόθεσή σου.');
      }
      return true;
    }
    C.recordEntry(CASE, 'hypotheses', opt.text, 'h1', { choice: choice, reason: reason });
    if (!cur) {
      C.logActivity(CASE, 'a_c1_h_new', 'Ημερολόγιο', 'Κατέγραψες την υπόθεσή σου για τα φωτεινά σημεία.');
      flash('Η υπόθεσή σου καταγράφηκε.');
    } else {
      C.logActivity(CASE, 'a_c1_h_rev', 'Ημερολόγιο',
        after ? 'Αναθεώρησες την υπόθεσή σου μετά την παρατήρηση.' : 'Άλλαξες την υπόθεσή σου πριν από τη δοκιμή.', true);
      flash('Η υπόθεσή σου αναθεωρήθηκε. Η προηγούμενη εκδοχή παραμένει στο Ημερολόγιο.');
    }
    return true;
  }

  function savePrediction(choice) {
    var opt = find(cat.predictions, choice);
    if (!opt || !hypothesis() || hasPrediction() || tested()) { return false; }
    C.recordEntry(CASE, 'predictions', opt.text, 'p1', { choice: choice });
    C.logActivity(CASE, 'a_c1_prediction', 'Ημερολόγιο', 'Κατέγραψες πρόβλεψη πριν από τη δοκιμή του τηλεσκοπίου.');
    flash('Η πρόβλεψή σου κλείδωσε. Μπορείς να δοκιμάσεις το τηλεσκόπιο στο Τραπέζι Πειραμάτων.');
    return true;
  }

  /* Καλείται από το Τραπέζι Πειραμάτων μετά την επίγεια δοκιμή. */
  function recordObservation() {
    if (C.latest(CASE, 'observations', cat.observation.id)) { return false; }
    C.recordEntry(CASE, 'observations', cat.observation.text, cat.observation.id);
    return true;
  }

  function comparisonText() {
    var p = prediction();
    if (!p) { return ''; }
    if (p.choice === 'match') { return 'Η πρόβλεψή σου συμφώνησε με την παρατήρηση.'; }
    if (p.choice === 'differ') { return 'Η πρόβλεψή σου δεν συμφώνησε με την παρατήρηση.'; }
    return 'Δεν είχες καταγράψει συγκεκριμένη πρόβλεψη, οπότε δεν υπάρχει κάτι να συγκριθεί.';
  }

  /* Σύντομη κατάσταση για το Γραφείο. */
  function status() {
    if (!docsRead()) { return 'εξέτασε πρώτα την επιστολή και το σημειωματάριο'; }
    if (!hypothesis()) { return 'υπόθεση: εκκρεμεί'; }
    if (!hasPrediction()) { return 'πρόβλεψη: εκκρεμεί'; }
    if (!tested()) { return 'έτοιμο για δοκιμή στο Τραπέζι Πειραμάτων'; }
    return 'η δοκιμή έγινε· μπορείς να αναθεωρήσεις την υπόθεσή σου';
  }

  /* ---------- Φόρμες (DOM, χωρίς wiki markup) ---------- */
  function radioGroup(name, legend, options, checkedId) {
    var fs = h('fieldset', 'cx-fieldset');
    fs.appendChild(h('legend', null, legend));
    options.forEach(function (o) {
      var label = h('label', 'cx-option');
      var inp = document.createElement('input');
      inp.type = 'radio'; inp.name = name; inp.value = o.id;
      if (o.id === checkedId) { inp.checked = true; }
      label.appendChild(inp);
      label.appendChild(h('span', null, o.text));
      fs.appendChild(label);
    });
    return fs;
  }
  function chosen(form, name) {
    var el = form.querySelector('input[name="' + name + '"]:checked');
    return el ? el.value : '';
  }
  function submitButton(text) {
    var b = h('button', 'cx-submit', text);
    b.type = 'submit';
    return b;
  }
  function error(form, msg) {
    var e = form.querySelector('.cx-error');
    if (!e) { e = h('p', 'cx-error'); e.setAttribute('role', 'alert'); form.insertBefore(e, form.lastChild); }
    e.textContent = msg;
  }
  function refresh() { Engine.show(); }

  function hypothesisForm(cur, after) {
    var form = h('form', 'cx-form');
    form.setAttribute('novalidate', '');
    form.appendChild(radioGroup('h', after ? 'Η υπόθεσή σου τώρα' : 'Τι είναι τα φωτεινά σημεία;', cat.hypotheses, cur && cur.choice));
    var field = h('label', 'cx-field');
    field.appendChild(h('span', null, 'Γιατί; (προαιρετικό, έως 140 χαρακτήρες)'));
    var inp = document.createElement('input');
    inp.type = 'text'; inp.name = 'reason'; inp.maxLength = 140; inp.value = (cur && cur.reason) || '';
    field.appendChild(inp);
    form.appendChild(field);
    form.appendChild(submitButton(!cur ? 'Καταγραφή υπόθεσης' : (after ? 'Κράτα ή αναθεώρησε την υπόθεση' : 'Ενημέρωση υπόθεσης')));
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var c = chosen(form, 'h');
      if (!c) { error(form, 'Επίλεξε μία από τις επιλογές.'); return; }
      saveHypothesis(c, form.querySelector('input[name="reason"]').value);
      refresh();
    });
    return form;
  }

  function predictionForm() {
    var form = h('form', 'cx-form');
    form.setAttribute('novalidate', '');
    form.appendChild(radioGroup('p', 'Τι περιμένεις να συμβεί όταν δοκιμάσεις το τηλεσκόπιο σε έναν επίγειο στόχο, που ο βοηθός θα ελέγξει και από κοντά;', cat.predictions, ''));
    form.appendChild(submitButton('Κλείδωσε την πρόβλεψη'));
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var c = chosen(form, 'p');
      if (!c) { error(form, 'Επίλεξε μία από τις επιλογές.'); return; }
      savePrediction(c);
      refresh();
    });
    return form;
  }

  function record(title, text, reason) {
    var box = h('div', 'cx-record');
    box.appendChild(h('strong', null, title));
    box.appendChild(h('div', null, text));
    if (reason) { box.appendChild(h('div', 'cx-muted', 'Αιτιολόγηση: ' + reason)); }
    return box;
  }

  /* ---------- Σελίδα ---------- */
  function render() {
    var root = h('div', 'cx-workbench');
    if (flashMsg) {
      var f = h('p', 'cx-flash', flashMsg);
      f.setAttribute('role', 'status'); f.tabIndex = -1;
      root.appendChild(f);
      pendingFocus = f; flashMsg = '';
    }
    root.appendChild(h('p', 'cx-mystery', cat.mystery));

    if (!docsRead()) {
      root.appendChild(h('p', null, 'Πριν γράψεις υπόθεση, εξέτασε στο Γραφείο:'));
      var ul = h('ul');
      ul.appendChild(h('li', null, (C.hasEvidence('ev_c1_letter') ? '✔ ' : '☐ ') + 'την επιστολή του Cremonini'));
      ul.appendChild(h('li', null, (C.hasEvidence('ev_c1_notes') ? '✔ ' : '☐ ') + 'το σημειωματάριο παρατηρήσεων'));
      root.appendChild(ul);
      return root;
    }

    var cur = hypothesis();
    var after = tested();

    if (!after) {
      root.appendChild(h('h4', 'cx-sub', '1. Υπόθεση'));
      root.appendChild(hypothesisForm(cur, false));
      if (cur) {
        root.appendChild(h('h4', 'cx-sub', '2. Πρόβλεψη'));
        if (!hasPrediction()) {
          root.appendChild(h('p', 'cx-muted', 'Η δοκιμή θα ελέγξει το όργανο σε έναν επίγειο στόχο. Μπορείς να τη συνδέσεις με την υπόθεσή σου, αλλά δεν θα απαντήσει από μόνη της τι είναι τα σημεία γύρω από τον Δία. Αφού κλειδώσει, η πρόβλεψη δεν αλλάζει.'));
          root.appendChild(predictionForm());
        } else {
          var p = prediction();
          root.appendChild(record('Η πρόβλεψή σου (κλειδωμένη)', p.text));
          root.appendChild(h('p', null, 'Επόμενο βήμα: δοκίμασε το τηλεσκόπιο στο Τραπέζι Πειραμάτων.'));
        }
      }
      return root;
    }

    /* Μετά τη δοκιμή */
    root.appendChild(h('h4', 'cx-sub', 'Η πορεία σου'));
    root.appendChild(record('Υπόθεση', cur ? cur.text : '—', cur && cur.reason));
    var pr = prediction();
    root.appendChild(record('Πρόβλεψη (κλειδωμένη πριν από τη δοκιμή)', pr ? pr.text : '—'));
    var ob = C.latest(CASE, 'observations', cat.observation.id);
    root.appendChild(record('Παρατήρηση', ob ? ob.text : cat.observation.text));
    C.logActivity(CASE, 'a_c1_compared', 'Ημερολόγιο', 'Συνέκρινες την πρόβλεψή σου με την παρατήρηση.');
    root.appendChild(h('p', 'cx-comparison', comparisonText()));
    root.appendChild(h('p', 'cx-muted', 'Το αποτέλεσμα αφορά έναν επίγειο στόχο, όχι ακόμη τα σημεία γύρω από τον Δία. Τι σημαίνει για την υπόθεσή σου; Μπορείς να την κρατήσεις ή να την αναθεωρήσεις· δεν υπάρχει «σωστή» επιλογή σε αυτό το σημείο.'));
    root.appendChild(h('h4', 'cx-sub', 'Αναθεώρηση'));
    root.appendChild(hypothesisForm(cur, true));
    return root;
  }

  return {
    render: render, status: status, hasPrediction: hasPrediction, docsRead: docsRead,
    saveHypothesis: saveHypothesis, savePrediction: savePrediction, recordObservation: recordObservation,
    takePendingFocus: function () { var f = pendingFocus; pendingFocus = null; return f; }
  };
}());

/* <<c1notes>>: σχεδιάζει το Ερευνητικό Σημείωμα του Φακέλου Ι. */
Macro.add('c1notes', {
  handler: function () {
    this.output.appendChild(setup.Case1.render());
    setTimeout(function () { var f = setup.Case1.takePendingFocus(); if (f) { f.focus(); } }, 0);
  }
});
/* <<c1status>>: σύντομη κατάσταση υπόθεσης/πρόβλεψης (απλό κείμενο). */
Macro.add('c1status', {
  handler: function () { this.output.appendChild(document.createTextNode(setup.Case1.status())); }
});

/* Προσβασιμότητα: κάθε pin παίρνει το όνομά του από την ετικέτα του. */
jQuery(document).on(':passagedisplay', function () {
  jQuery('#passages .pin').each(function () {
    var label = jQuery(this).find('.pin-label').text();
    jQuery(this).find('button').attr('aria-label', label);
  });
});
