/* 8g · Disputatio (πρωτότυπο προς αξιολόγηση): τρεις σταθερές ενστάσεις του Cremonini (Ο1 όργανο, Ο2 προέλευση, Ο3 σχέση).
   Ανά ένσταση ο παίκτης:
     1. διαλέγει 1–3 τεκμήρια από όσα έχει ήδη και δηλώνει για το καθένα αν «στηρίζει τη θέση μου» ή «δείχνει όριο ή πρόβλημα»·
     2. προαιρετικά γράφει δική του διατύπωση (αποθηκεύεται, εμφανίζεται στο Δελτίο, δεν αξιολογείται από τη μηχανή)·
     3. ακούει τον Cremonini, που σχολιάζει το περιεχόμενο κάθε τεκμηρίου, τις συγκλίσεις/αποκλίσεις ανάμεσά τους και τα συγκεκριμένα όριά τους·
     4. κρατά τη θέση του ή αναθεωρεί μία φορά.
   ΔΕΝ υπάρχει υπολογισμός «ευρύτητας», βαθμίδας, U ή «προσαρμογής». Τίποτα δεν εξαρτάται από τον αριθμό των ειδών ελέγχου.
   Δεν αλλάζει καμία πύλη του παιχνιδιού: το Case1_Debate ανοίγει όπως πριν (Discovery.ready()) και η ολοκλήρωση συνεχίζει στο Case1_Calibrate. */
setup.Disputatio = (function () {
  'use strict';
  var K = setup.MindKit, C = setup.Codex, h = setup.UI.h;
  var MAX_CARDS = 3, MAX_SENTENCE = 200;

  var LEAD = {
    support: {
      converge: 'Το παρουσιάζεις ως στήριγμα και το δέχομαι ως τέτοιο, για όσα δείχνει.',
      depends: 'Το παρουσιάζεις ως στήριγμα. Εγώ το διαβάζω διαφορετικά.',
      context: 'Το παρουσιάζεις ως στήριγμα. Θα το διάβαζα ως πλαίσιο του ερωτήματος, όχι ως απάντηση.'
    },
    limit: {
      converge: 'Το βάζεις στα όρια. Σημειώνω ότι δείχνει και κάτι που συγκλίνει με τη θέση σου.',
      depends: 'Το βάζεις στα όρια, και συμφωνώ.',
      context: 'Το βάζεις στα όρια. Δες τι ακριβώς δείχνει.'
    }
  };
  var PAIR_LEAD = { converge: 'σύγκλιση', diverge: 'απόκλιση', complement: 'συμπλήρωση' };

  /* ───────── Κατάσταση και μεταβάσεις (καθαρή λογική, χωρίς DOM· τη χρησιμοποιούν και τα tests) ───────── */
  function currentRound() {
    var m = K.peek();
    for (var i = 0; i < K.ROUND_IDS.length; i++) { if (m.rounds[K.ROUND_IDS[i]].step !== 'closed') { return K.ROUND_IDS[i]; } }
    return null;
  }
  function available(r) { return K.ROUNDS[r].pool.filter(function (id) { return C.hasEvidence(id); }); }
  function readOnly() { return C.did('a_c1_completed') && !K.peek().rounds.O1.initial; }

  function clean(r, cards, sentence) {
    if (!Array.isArray(cards) || cards.length < 1 || cards.length > MAX_CARDS) { return null; }
    var ok = available(r), seen = {}, out = [];
    for (var i = 0; i < cards.length; i++) {
      var x = cards[i];
      if (!x || ok.indexOf(x.id) < 0 || seen[x.id] || !K.ROLE[x.role]) { return null; }
      seen[x.id] = true; out.push({ id: x.id, role: x.role });
    }
    var s = String(sentence == null ? '' : sentence).replace(/\s+/g, ' ').trim().slice(0, MAX_SENTENCE);
    return { cards: out, sentence: s };
  }
  function ready(r) { return currentRound() === r && !readOnly() && !K.done(); }
  function logRound(r) { C.logActivity('case1', 'a_c1_disp_' + r, 'Αντιπαράθεση', 'Συζήτησες την «' + K.ROUNDS[r].title + '» με τον Cremonini.'); }

  function present(r, cards, sentence) {
    if (!ready(r)) { return false; }
    var d = clean(r, cards, sentence); if (!d) { return false; }
    if (K.peek().rounds[r].step !== 'choose') { return false; }
    var rd = K.mind().rounds[r];
    rd.initial = d; rd.step = 'replied'; K.save(); K.refresh(); return true;
  }
  function keep(r) {
    if (!ready(r)) { return false; }
    if (K.peek().rounds[r].step !== 'replied') { return false; }
    var rd = K.mind().rounds[r];
    rd.step = 'closed'; rd.revised = false; logRound(r); K.save(); K.refresh(); return true;
  }
  function beginRevision(r) {
    if (!ready(r)) { return false; }
    if (K.peek().rounds[r].step !== 'replied') { return false; }
    var rd = K.mind().rounds[r];
    rd.step = 'revising'; K.save(); return true;
  }
  function revise(r, cards, sentence) {
    if (!ready(r)) { return false; }
    var d = clean(r, cards, sentence); if (!d) { return false; }
    if (K.peek().rounds[r].step !== 'revising') { return false; }
    var rd = K.mind().rounds[r];
    rd.final = d; rd.revised = true; rd.step = 'closed'; logRound(r); K.save(); K.refresh(); return true;
  }
  /* Ασφαλιστική διέξοδος: μια ένσταση χωρίς κανένα διαθέσιμο τεκμήριο (π.χ. ασυνήθιστο save) δεν μπλοκάρει την πρόοδο. */
  function skip(r) {
    if (!ready(r) || available(r).length) { return false; }
    if (K.peek().rounds[r].step !== 'choose') { return false; }
    var rd = K.mind().rounds[r];
    rd.initial = { cards: [], sentence: '' }; rd.step = 'closed'; K.save(); K.refresh(); return true;
  }
  function allClosed() { var m = K.peek(); return K.ROUND_IDS.every(function (r) { return m.rounds[r].step === 'closed'; }); }
  function finish() {
    if (K.done() || !allClosed() || readOnly()) { return false; }
    K.mind().done = true;
    C.logActivity('case1', 'a_c1_debate_calibrate', 'Αντιπαράθεση', 'Ολοκλήρωσες την αντιπαράθεση με τον Cremonini: παρουσίασες τεκμήρια και ρόλους σε τρεις ενστάσεις.');
    K.save(); K.refresh(); return true;
  }

  /* ───────── Ο λόγος του Cremonini ───────── */
  function cardBlock(x) {
    var c = K.CARDS[x.id], box = h('div', 'mk-reply-card'), head = h('p', 'mk-reply-head');
    head.appendChild(h('strong', null, '«' + K.cardTitle(x.id) + '»'));
    head.appendChild(h('span', 'mk-tag', K.roleLabel(x.role)));
    box.appendChild(head);
    box.appendChild(h('p', 'mk-lead', LEAD[x.role][c.rel]));
    box.appendChild(K.labeled('mk-line', 'Τι δείχνει:', K.saysOf(x.id)));
    if (c.rel !== 'converge') { box.appendChild(K.labeled('mk-line', c.rel === 'depends' ? 'Η εξάρτηση ή το όριο:' : 'Ο ρόλος του στο ερώτημα:', c.gap)); }
    box.appendChild(K.labeled('mk-line', 'Τι δεν δείχνει:', K.limitOf(x.id)));
    return box;
  }
  function pairBlocks(box, ids, onlyIds) {
    K.PAIRS.forEach(function (p) {
      var a = K.SLOT[p.a].ev, b = K.SLOT[p.b].ev;
      if (ids.indexOf(a) < 0 || ids.indexOf(b) < 0) { return; }
      if (onlyIds && onlyIds.indexOf(a) < 0 && onlyIds.indexOf(b) < 0) { return; }
      box.appendChild(K.labeled('mk-line mk-rel', 'Σημειώνω μια ' + PAIR_LEAD[p.kind] + ' ανάμεσα στο «' + K.cardTitle(a) + '» και στο «' + K.cardTitle(b) + '»:', p.text));
    });
  }
  function speaker() { return h('p', 'mk-speaker', 'CESARE CREMONINI'); }

  function firstReply(r) {
    var rd = K.peek().rounds[r], sel = rd.initial.cards, box = h('div', 'mk-reply codex-box');
    box.appendChild(speaker());
    if (rd.initial.sentence) { box.appendChild(K.labeled('mk-line', 'Διατύπωσες:', '«' + rd.initial.sentence + '». Δεν κρίνω τη διατύπωση· εξετάζω όσα έφερες.')); }
    sel.forEach(function (x) { box.appendChild(cardBlock(x)); });
    pairBlocks(box, sel.map(function (x) { return x.id; }));
    box.appendChild(h('p', 'mk-ask', K.ROUNDS[r].ask));
    return box;
  }
  function revisedReply(r) {
    var rd = K.peek().rounds[r], a = rd.initial, b = rd.final, box = h('div', 'mk-reply mk-reply2 codex-box');
    box.appendChild(speaker());
    var lines = K.changeLines(a, b);
    if (!lines.length) { box.appendChild(h('p', 'mk-line', 'Δεν άλλαξες τίποτα στα τεκμήρια ή στη διατύπωση. Η θέση σου μένει όπως την παρουσίασες.')); return box; }
    lines.forEach(function (t) { box.appendChild(h('p', 'mk-line mk-change', t)); });
    var before = {}; a.cards.forEach(function (x) { before[x.id] = x.role; });
    var changed = b.cards.filter(function (x) { return before[x.id] !== x.role; });
    if (b.sentence && b.sentence !== a.sentence) { box.appendChild(K.labeled('mk-line', 'Διατυπώνεις πλέον:', '«' + b.sentence + '»')); }
    changed.forEach(function (x) { box.appendChild(cardBlock(x)); });
    pairBlocks(box, b.cards.map(function (x) { return x.id; }), changed.map(function (x) { return x.id; }));
    if (b.cards.length > changed.length) { box.appendChild(h('p', 'mk-line', 'Για όσα δεν άλλαξες ισχύουν τα σχόλιά μου.')); }
    box.appendChild(h('p', 'mk-line', 'Η ερώτηση που άφησα ανοιχτή παραμένει ανοιχτή.'));
    return box;
  }

  /* ───────── Φόρμα επιλογής ───────── */
  function makeForm(r, prefill, submitLabel, onSubmit) {
    var ids = available(r), sel = {}, form = h('div', 'mk-form'), rows = [];
    ((prefill && prefill.cards) || []).forEach(function (x) { if (ids.indexOf(x.id) >= 0) { sel[x.id] = x.role; } });
    form.appendChild(h('p', 'mk-line', 'Διάλεξε από ένα έως τρία τεκμήρια από όσα έχεις συγκεντρώσει και δήλωσε για το καθένα αν στηρίζει τη θέση σου ή δείχνει όριο ή πρόβλημα.'));
    ids.forEach(function (id) {
      var row = h('div', 'mk-pick'), label = h('label', 'mk-pick-label'), cb = document.createElement('input');
      cb.type = 'checkbox'; cb.checked = (id in sel); cb.value = id; cb.name = 'pick-' + r;
      row.setAttribute('data-evidence', id);
      label.appendChild(cb); label.appendChild(h('span', 'mk-pick-title', K.cardTitle(id)));
      row.appendChild(label);
      var cat = C.catalog.evidence[id], det = h('details', 'mk-pick-det');
      det.appendChild(h('summary', null, 'Τι περιέχει'));
      det.appendChild(K.labeled('mk-line', 'Συνθήκες:', cat.conditions));
      var mine = C.evidenceNote(id); if (mine) { det.appendChild(K.labeled('mk-line', 'Η δική σου καταγραφή:', mine)); }
      row.appendChild(det);
      var roles = h('fieldset', 'mk-roles'); roles.appendChild(h('legend', null, 'Πώς το χρησιμοποιείς;'));
      ['support', 'limit'].forEach(function (role) {
        var l = h('label', 'mk-role'), rb = document.createElement('input');
        rb.type = 'radio'; rb.name = 'role-' + r + '-' + id; rb.value = role; rb.checked = sel[id] === role;
        rb.onchange = function () { sel[id] = role; update(); };
        l.appendChild(rb); l.appendChild(h('span', null, K.roleLabel(role))); roles.appendChild(l);
      });
      row.appendChild(roles);
      cb.onchange = function () { if (cb.checked) { sel[id] = sel[id] || null; } else { delete sel[id]; } update(); };
      rows.push({ id: id, cb: cb, roles: roles });
      form.appendChild(row);
    });
    var count = h('p', 'mk-hint mk-selection-count');
    count.setAttribute('role', 'status');
    form.appendChild(count);
    var sl = h('label', 'mk-sentence-label', 'Αν θέλεις, διατύπωσε με δικά σου λόγια τι ισχυρίζεσαι (προαιρετικό).'), ta = document.createElement('textarea');
    ta.id = 'mk-sentence-' + r; ta.maxLength = MAX_SENTENCE; ta.rows = 2; ta.value = (prefill && prefill.sentence) || ''; sl.htmlFor = ta.id;
    form.appendChild(sl); form.appendChild(ta);
    form.appendChild(h('p', 'mk-hint', 'Η διατύπωση αποθηκεύεται και φαίνεται στο Δελτίο. Ο Cremonini δεν την κρίνει· εξετάζει όσα έφερες.'));
    var status = h('p', 'mk-hint'), submit = h('button', 'cx-submit', submitLabel);
    status.setAttribute('role', 'status'); submit.type = 'button';
    form.appendChild(submit); form.appendChild(status);
    function chosen() { return Object.keys(sel); }
    function valid() { var c = chosen(); return c.length >= 1 && c.length <= MAX_CARDS && c.every(function (id) { return !!sel[id]; }); }
    function update() {
      var n = chosen().length;
      rows.forEach(function (x) { x.roles.hidden = !(x.id in sel);
        if (setup.MindSpace) {
          x.roles.parentNode.classList.toggle('ec10-selected', !x.roles.hidden);
          if (x.roles.hidden) { x.roles.querySelectorAll('input').forEach(function (radio) { radio.checked = false; }); }
        } x.cb.disabled = !(x.id in sel) && n >= MAX_CARDS; });
      count.textContent = 'Επιλεγμένα τεκμήρια: ' + n + '/' + MAX_CARDS + (n >= MAX_CARDS ? ' · Αφαίρεσε ένα τεκμήριο αν θέλεις να επιλέξεις κάποιο άλλο.' : '');
      submit.disabled = !valid();
      status.textContent = !n ? 'Διάλεξε τουλάχιστον ένα τεκμήριο.' : (valid() ? '' : 'Δήλωσε πώς χρησιμοποιείς κάθε τεκμήριο που διάλεξες.');
    }
    submit.onclick = function () {
      if (!valid()) { update(); return; }
      onSubmit(chosen().map(function (id) { return { id: id, role: sel[id] }; }), ta.value);
    };
    update();
    return form;
  }

  /* ───────── Διεπαφή ───────── */
  function roundHead(r, withThesis) {
    var R = K.ROUNDS[r], box = h('div', 'mk-round-head');
    var q = h('div', 'codex-box'); q.appendChild(speaker()); q.appendChild(h('p', 'mk-quote', '«' + R.quote + '»')); box.appendChild(q);
    if (withThesis) { box.appendChild(K.labeled('mk-thesis', 'Η θέση σου σε αυτή την ένσταση:', R.thesis)); }
    return box;
  }
  function closedRound(r, open) {
    var rd = K.peek().rounds[r], d = h('details', 'mk-round-done'); d.open = !!open;
    d.appendChild(h('summary', null, K.ROUNDS[r].title + ' · συζητήθηκε'));
    d.appendChild(roundHead(r, true));
    if (rd.initial && rd.initial.cards.length) {
      d.appendChild(firstReply(r));
      if (rd.revised) { d.appendChild(revisedReply(r)); }
    } else { d.appendChild(h('p', 'mk-line', 'Δεν υπήρχε διαθέσιμο τεκμήριο για αυτή την ένσταση.')); }
    return d;
  }

  function make() {
    var root = h('section', 'mk-disp');
    function draw() {
      var revisit = !!root.firstElementChild;
      renderRound();
      if (setup.MindSpace) {
        setup.MindSpace.debate(root);
        if (revisit) {
          var focus = root.querySelector('.mk-round .mk-progress') || root.querySelector('.mk-disp > .cx-submit');
          if (focus) {
            if (focus.tagName !== 'BUTTON') { focus.tabIndex = -1; }
            setup.MindSpace.focus(focus, true);
          }
        }
      }
    }
    function renderRound() {
      root.replaceChildren();
      var m = K.peek();
      root.appendChild(h('p', 'mk-kicker', 'DISPUTATIO · ΤΡΕΙΣ ΕΝΣΤΑΣΕΙΣ'));
      if (readOnly()) {
        root.appendChild(h('p', 'mk-line', 'Η υπόθεση έχει ολοκληρωθεί και η αντιπαράθεση έγινε με την προηγούμενη μορφή της. Ο Χάρτης αβεβαιότητας δείχνει τι έχεις ελέγξει.'));
        return;
      }
      if (K.legacy()) {
        var note = h('div', 'codex-box');
        note.appendChild(h('p', 'mk-line', 'Αυτή η αποθήκευση έχει ήδη ολοκληρώσει την αντιπαράθεση με την προηγούμενη μορφή της. Μπορείς να τη διεξαγάγεις με τη νέα μορφή· δεν χάνεται τίποτα, και μπορείς να συνεχίσεις και χωρίς αυτήν.'));
        var go = h('button', 'cx-submit', 'Συνέχεια στη Σύγχρονη Υπόθεση'); go.type = 'button'; go.onclick = function () { Engine.play('Case1_Modern'); };
        note.appendChild(go); root.appendChild(note);
      }
      if (K.done()) {
        K.ROUND_IDS.forEach(function (r) { root.appendChild(closedRound(r, false)); });
        var next = h('button', 'cx-submit', 'Προς τα συμπεράσματα της αντιπαράθεσης'); next.type = 'button'; next.onclick = function () { Engine.play('Case1_Calibrate'); };
        root.appendChild(next); return;
      }
      var cur = currentRound(), lastClosed = null;
      K.ROUND_IDS.forEach(function (r) { if (m.rounds[r].step === 'closed') { lastClosed = r; } });
      K.ROUND_IDS.forEach(function (r) { if (m.rounds[r].step === 'closed') { root.appendChild(closedRound(r, r === lastClosed && !!cur)); } });
      if (!cur) {
        var fin = h('button', 'cx-submit', 'Ολοκλήρωση της αντιπαράθεσης'); fin.type = 'button';
        fin.onclick = function () { if (finish()) { Engine.play('Case1_Calibrate'); } };
        root.appendChild(h('p', 'mk-line', 'Και οι τρεις ενστάσεις έχουν συζητηθεί.')); root.appendChild(fin); return;
      }
      var rd = m.rounds[cur], sec = h('div', 'mk-round');
      sec.appendChild(h('p', 'mk-progress', K.ROUNDS[cur].title + ' · ' + K.ROUNDS[cur].n + ' από 3'));
      sec.appendChild(roundHead(cur, true));
      if (rd.step === 'choose') {
        if (!available(cur).length) {
          sec.appendChild(h('p', 'mk-line', 'Σε αυτή την αποθήκευση δεν υπάρχει τεκμήριο για αυτή την ένσταση.'));
          var sk = h('button', 'cx-submit', 'Συνέχεια'); sk.type = 'button'; sk.onclick = function () { skip(cur); draw(); }; sec.appendChild(sk);
        } else {
          sec.appendChild(makeForm(cur, null, 'Παρουσίασε στον Cremonini', function (cards, sentence) { if (present(cur, cards, sentence)) { draw(); } }));
        }
      } else if (rd.step === 'replied') {
        sec.appendChild(firstReply(cur));
        var ch = h('div', 'mk-choice');
        ch.appendChild(h('p', 'mk-line', 'Μπορείς να κρατήσεις τη θέση σου όπως την παρουσίασες ή να αναθεωρήσεις μία φορά: να αλλάξεις τεκμήρια, ρόλους ή διατύπωση.'));
        var k = h('button', 'cx-submit', 'Διατηρώ τη θέση μου'), v = h('button', 'cx-submit', 'Αναθεωρώ');
        k.type = 'button'; v.type = 'button';
        k.onclick = function () { if (keep(cur)) { draw(); } };
        v.onclick = function () { if (beginRevision(cur)) { draw(); } };
        ch.appendChild(k); ch.appendChild(v); sec.appendChild(ch);
      } else if (rd.step === 'revising') {
        var prev = h('details', 'mk-round-done'); prev.appendChild(h('summary', null, 'Η προηγούμενη απάντηση του Cremonini')); prev.appendChild(firstReply(cur)); sec.appendChild(prev);
        sec.appendChild(h('p', 'mk-line', 'Αναθεώρηση (μία φορά): οι επιλογές σου είναι συμπληρωμένες όπως τις παρουσίασες.'));
        sec.appendChild(makeForm(cur, rd.initial, 'Παρουσίασε την αναθεωρημένη θέση', function (cards, sentence) { if (revise(cur, cards, sentence)) { draw(); } }));
      }
      root.appendChild(sec);
    }
    draw();
    return root;
  }

  Macro.add('c1disputatio', { handler: function () { this.output.appendChild(make()); } });

  return {
    make: make, currentRound: currentRound, available: available, present: present, keep: keep, beginRevision: beginRevision, revise: revise, skip: skip,
    finish: finish, allClosed: allClosed, readOnly: readOnly, firstReply: firstReply, revisedReply: revisedReply, cardBlock: cardBlock, makeForm: makeForm, MAX_CARDS: MAX_CARDS, MAX_SENTENCE: MAX_SENTENCE
  };
}());
