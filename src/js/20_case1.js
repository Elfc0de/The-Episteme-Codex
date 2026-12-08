/* === Φάκελος Ι: Ερευνητικό Σημείωμα (υπόθεση, πρόβλεψη, σύγκριση, αναθεώρηση) ===
   Η φάση της έρευνας ΔΕΝ αποθηκεύεται ως μεταβλητή· προκύπτει από το Journal και τα τεκμήρια:
   - υπόθεση h1: ελεύθερα αναθεωρήσιμη (κάθε αλλαγή = νέα έκδοση)
   - πρόβλεψη p1: κλειδώνει όταν καταγραφεί, πριν από τη δοκιμή του τηλεσκοπίου
   - παρατήρηση o1: καταγράφεται από τη δοκιμή στο καμπαναριό (setup.Tower), μία έκδοση ανά προσπάθεια */
setup.Case1 = (function () {
  'use strict';
  var C = setup.Codex;
  var CASE = 'case1';
  var cat = C.catalog.cases.case1;
  var flashMsg = '';
  var pendingFocus = null;

  var UI = setup.UI, h = UI.h;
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

  /* noteId: προαιρετική καρφιτσωμένη σημείωση που στηρίζει την υπόθεση (αποθηκεύεται και ως κείμενο, για το ιστορικό). */
  function saveHypothesis(choice, reason, noteId) {
    var opt = find(cat.hypotheses, choice);
    if (!opt) { return false; }
    reason = String(reason || '').trim().slice(0, 140);
    var note = null;
    C.pinned().forEach(function (p) { if (p.id === noteId) { note = p; } });
    noteId = note ? note.id : '';
    var cur = hypothesis();
    var after = tested();
    if (cur && cur.choice === choice && (cur.reason || '') === reason && (cur.noteId || '') === noteId) {
      if (after) {
        C.logActivity(CASE, 'a_c1_h_kept', 'Ημερολόγιο', 'Διατήρησες την υπόθεσή σου μετά την παρατήρηση.');
        flash('Η υπόθεσή σου παραμένει ίδια και καταγράφηκε ότι την διατήρησες.');
      } else {
        flash('Δεν άλλαξε κάτι στην υπόθεσή σου.');
      }
      return true;
    }
    C.recordEntry(CASE, 'hypotheses', opt.text, 'h1', { choice: choice, reason: reason, noteId: noteId, noteText: note ? C.noteLine(note) : '' });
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
    var left = setup.Night ? setup.Night.nightsLeft() : null;
    return 'η δοκιμή έγινε· μπορείς να αναθεωρήσεις την υπόθεσή σου' + (left === null ? '' : ' · νύχτες που απομένουν: ' + left);
  }

  /* ---------- Φόρμες (DOM, χωρίς wiki markup) ---------- */
  var radioGroup = UI.radioGroup, chosen = UI.chosen, submitButton = UI.submitButton, error = UI.error;
  function refresh() { Engine.show(); }

  function hypothesisForm(cur, after) {
    var form = h('form', 'cx-form');
    form.setAttribute('novalidate', '');
    form.appendChild(radioGroup('h', after ? 'Η υπόθεσή σου τώρα' : 'Τι είναι τα φωτεινά σημεία;', cat.hypotheses, cur && cur.choice));
    var pins = C.pinned();
    if (pins.length) {
      var sel = cur && cur.noteId && C.isPinned(cur.noteId) ? cur.noteId : 'none';
      var opts = [{ id: 'none', text: 'Καμία συγκεκριμένη σημείωση' }].concat(pins.map(function (p) { return { id: p.id, text: C.noteLine(p) }; }));
      form.appendChild(radioGroup('note', 'Ποια καρφιτσωμένη σημείωση στηρίζει την υπόθεσή σου; (προαιρετικό)', opts, sel));
    } else {
      form.appendChild(h('p', 'cx-muted', 'Μπορείς να στηρίξεις την υπόθεσή σου σε μια φράση από την επιστολή ή το σημειωματάριο: καρφίτσωσέ την πρώτα στο Γραφείο.'));
    }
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
      var nid = chosen(form, 'note');
      saveHypothesis(c, form.querySelector('input[name="reason"]').value, nid === 'none' ? '' : nid);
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

  function record(title, text, reason, noteText) {
    var box = h('div', 'cx-record');
    box.appendChild(h('strong', null, title));
    box.appendChild(h('div', null, text));
    if (reason) { box.appendChild(h('div', 'cx-muted', 'Αιτιολόγηση: ' + reason)); }
    if (noteText) { box.appendChild(h('div', 'cx-muted', 'Στηρίζεται στη σημείωση: ' + noteText)); }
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
    root.appendChild(record('Υπόθεση', cur ? cur.text : '—', cur && cur.reason, cur && cur.noteText));
    var pr = prediction();
    root.appendChild(record('Πρόβλεψη (κλειδωμένη πριν από τη δοκιμή)', pr ? pr.text : '—'));
    var ob = C.latest(CASE, 'observations', cat.observation.id);
    root.appendChild(record('Παρατήρηση', ob ? ob.text : '—'));
    C.logActivity(CASE, 'a_c1_compared', 'Ημερολόγιο', 'Συνέκρινες την πρόβλεψή σου με την παρατήρηση.');
    root.appendChild(h('p', 'cx-comparison', comparisonText()));
    root.appendChild(h('p', 'cx-muted', 'Το αποτέλεσμα αφορά έναν επίγειο στόχο, όχι ακόμη τα σημεία γύρω από τον Δία. Τι σημαίνει για την υπόθεσή σου; Μπορείς να την κρατήσεις ή να την αναθεωρήσεις· δεν υπάρχει «σωστή» επιλογή σε αυτό το σημείο.'));
    root.appendChild(h('h4', 'cx-sub', 'Αναθεώρηση'));
    root.appendChild(hypothesisForm(cur, true));
    return root;
  }

  return {
    render: render, status: status, hasPrediction: hasPrediction, docsRead: docsRead,
    saveHypothesis: saveHypothesis, savePrediction: savePrediction,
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
