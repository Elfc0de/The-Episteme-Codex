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
      case1: { id: 'case1', title: 'Φάκελος I: Γαλιλαίος (Πάδοβα, 1610)' }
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
  /* Κάθε αναθεώρηση ίδιου id προστίθεται ως νέα έκδοση· οι παλιές διατηρούνται. */
  function recordEntry(caseId, type, text, id) {
    var j = cs(caseId).journal;
    if (!j[type]) { throw new Error('Άγνωστος τύπος καταγραφής: ' + type); }
    var s = st();
    var rev = j[type].filter(function (e) { return e.id === id; }).length + 1;
    s.seq += 1;
    j[type].push({ n: s.seq, id: id, rev: rev, text: text });
    return rev;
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
        var latest = versions[versions.length - 1];
        var card = h('div', 'cx-card');
        card.appendChild(h('div', null, latest.text));
        if (versions.length > 1) {
          var d = h('details');
          d.appendChild(h('summary', null, 'Προηγούμενες εκδοχές (' + (versions.length - 1) + ')'));
          versions.slice(0, -1).forEach(function (v) { d.appendChild(h('p', 'cx-old', 'Έκδοση ' + v.rev + ': ' + v.text)); });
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
    recordEntry: recordEntry,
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
