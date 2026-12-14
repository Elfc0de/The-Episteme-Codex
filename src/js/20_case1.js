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
  function tested() { return ['ev_c1_terrestrial','ev_c1_rotation','ev_c1_nights','ev_c1_lens','ev_c1_observer','ev_c1_frame','ev_c1_predict','ev_c1_medici'].some(function(id){return C.hasEvidence(id);}); }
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
    C.recordEntry(CASE, 'hypotheses', choice==='open'?(reason||'Δεν έχω ακόμη εξήγηση.'):opt.text, 'h1', { choice: choice, reason: reason, noteId: noteId, noteText: note ? C.noteLine(note) : '' });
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
    return hypothesis() ? 'εκτίμηση καταγεγραμμένη' : 'η κρίση παραμένει ανοιχτή';
  }

  /* ---------- Φόρμες (DOM, χωρίς wiki markup) ---------- */
  var radioGroup = UI.radioGroup, chosen = UI.chosen, submitButton = UI.submitButton, error = UI.error;
  function refresh() { Engine.show(); }

  function hypothesisForm(cur, after) {
    var form = h('form', 'cx-form');
    form.setAttribute('novalidate', '');
    form.appendChild(h('p',null,after?'Τι πιστεύεις τώρα και γιατί;':'Διατύπωσε με δικά σου λόγια μια πιθανή εξήγηση. Μπορείς επίσης να αφήσεις την κρίση σου ανοιχτή.'));
    var field = h('label', 'cx-field');
    field.appendChild(h('span', null, 'Η εκτίμησή σου και η αιτιολόγησή της (προαιρετικά, έως 140 χαρακτήρες)'));
    var inp = document.createElement('input');
    inp.type = 'text'; inp.name = 'reason'; inp.maxLength = 140; inp.value = (cur && cur.reason) || '';
    field.appendChild(inp);
    form.appendChild(field);
    form.appendChild(submitButton(!cur ? 'Καταγραφή εκτίμησης' : 'Κράτα ή αναθεώρησε την εκτίμηση'));
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var c = 'open';
      saveHypothesis(c, form.querySelector('input[name="reason"]').value, '');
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

    var cur=hypothesis(), after=tested();
    root.appendChild(h('p','cx-muted','Προαιρετική προσωπική εκτίμηση. Δεν χρειάζεται να έχεις ήδη εξήγηση.'));
    if(cur)root.appendChild(record('Τελευταία εκτίμηση',cur.text));
    if(after){
      var ids=['ev_c1_terrestrial','ev_c1_rotation','ev_c1_nights','ev_c1_lens','ev_c1_observer','ev_c1_frame','ev_c1_predict','ev_c1_medici'].filter(function(id){return C.hasEvidence(id);});
      root.appendChild(h('h4','cx-sub','Ευρήματα της έρευνάς σου'));
      ids.forEach(function(id){var d=C.catalog.evidence[id];root.appendChild(record(d.title,C.evidenceNote(id)||d.limits));});
    }
    root.appendChild(hypothesisForm(cur,after));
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
