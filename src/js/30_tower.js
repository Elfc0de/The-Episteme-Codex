/* === Φάκελος Ι: Δοκιμή στο καμπαναριό (Increment 3a) ===
   Ροή: ρύθμιση εστίασης (ρυθμιστικό ή τροχός) → καταγραφή του παίκτη (κλειδώνει) → ανοίγει η σφραγισμένη
   καταγραφή του βοηθού → σύγκριση. Έγκυρη προσπάθεια = καθαρή εικόνα ΚΑΙ συμφωνία των καταγραφών.
   Κάθε προσπάθεια γίνεται νέα έκδοση της παρατήρησης o1 στο Journal· το τεκμήριο συλλέγεται μόνο από έγκυρη προσπάθεια.
   Η ημερήσια επίγεια δοκιμή δεν κοστίζει νύχτα και επιτρέπεται να επαναληφθεί μέχρι να πετύχει. */
setup.Tower = (function () {
  'use strict';
  var C = setup.Codex, UI = setup.UI, h = UI.h, svg = UI.svg;
  var CASE = 'case1';
  var T = C.catalog.cases.case1.tower;
  var focusValue = 20;     // τρέχουσα θέση ρυθμιστικού (μόνο για την προβολή· δεν αποθηκεύεται)
  var lastAttempt = null;  // προσπάθεια που μόλις έγινε (για την εμφάνιση του αποτελέσματος)
  var pendingFocus = null;

  function towerState() {
    var c = State.variables.codex.cases[CASE];
    if (!c.tower) { c.tower = { attempts: [] }; }
    return c.tower;
  }
  function find(list, id) {
    for (var i = 0; i < list.length; i++) { if (list[i].id === id) { return list[i]; } }
    return null;
  }

  /* ---------- Οπτική λογική ---------- */
  function dist(f) { return Math.abs(f - T.sweetSpot); }
  function isSharp(f) { return dist(f) <= T.sharpTolerance; }
  function blurPx(f) { return Math.min(12, Math.max(0, dist(f) - 2) * 0.5); }
  function focusWord(f) { var d = dist(f); return d <= T.sharpTolerance ? 'καθαρή' : (d <= 15 ? 'σχεδόν καθαρή' : 'θολή'); }
  function altFor(f) {
    var d = dist(f);
    if (d <= T.sharpTolerance) { return 'Εικόνα καθαρή: διακρίνεται το καμπαναριό με τέσσερα τόξα στην κορυφή, μια πλακέτα με επιγραφή «M·D·C·X» και, πάνω από το τρίτο τόξο, μια ρωγμή.'; }
    if (d <= 15) { return 'Εικόνα σχεδόν καθαρή: διακρίνεται η πλακέτα και τα τόξα, αλλά η επιγραφή και οι ρωγμές δεν διαβάζονται με ασφάλεια.'; }
    return 'Εικόνα θολή: διακρίνεται μόνο το περίγραμμα του καμπαναριού· δεν διαβάζεται επιγραφή.';
  }

  /* ---------- Προσπάθεια (λογική, χωρίς DOM) ---------- */
  function sealedPhrase() {
    return find(T.readings, T.sealed.reading).phrase + ' και ' + find(T.cracks, T.sealed.crack).phrase;
  }
  function entryText(a) {
    var mine = find(T.readings, a.reading).phrase + ' και ' + find(T.cracks, a.crack).phrase;
    if (a.valid) { return 'Επίγεια δοκιμή (καμπαναριό): με καθαρή εικόνα κατέγραψες ' + mine + '. Η σφραγισμένη καταγραφή του βοηθού, από κοντά, ήταν ίδια.'; }
    if (!a.sharp) { return 'Επίγεια δοκιμή (καμπαναριό): η εικόνα ήταν θολή και η καταγραφή δεν θεωρήθηκε έγκυρη. Κατέγραψες ' + mine + '.'; }
    return 'Επίγεια δοκιμή (καμπαναριό): με καθαρή εικόνα η καταγραφή σου (' + mine + ') διέφερε από τη σφραγισμένη καταγραφή του βοηθού.';
  }
  function attempt(focus, reading, crack) {
    if (!find(T.readings, reading) || !find(T.cracks, crack)) { return null; }
    var t = towerState();
    var sharp = isSharp(focus);
    var match = reading === T.sealed.reading && crack === T.sealed.crack;
    var a = { n: t.attempts.length + 1, focus: focus, sharp: sharp, reading: reading, crack: crack, match: match, valid: sharp && match };
    t.attempts.push(a);
    C.recordEntry(CASE, 'observations', entryText(a), C.catalog.cases.case1.observation.id, { focus: focus, valid: a.valid });
    if (a.valid) {
      C.collect('ev_c1_terrestrial');
    } else {
      C.logActivity(CASE, 'a_c1_tower_try', 'Εργαστήριο',
        'Δοκίμασες το τηλεσκόπιο στο καμπαναριό· η καταγραφή δεν ήταν έγκυρη (' + (a.sharp ? 'διέφερε από του βοηθού' : 'η εικόνα ήταν θολή') + ').', true);
    }
    return a;
  }

  /* ---------- Σκηνή: το καμπαναριό (SVG) ---------- */
  function sceneMarkup() {
    var courses = '', arches = '', i;
    for (i = 0; i < 10; i++) { courses += '<line x1="125" x2="275" y1="' + (118 + i * 28) + '" y2="' + (118 + i * 28) + '"/>'; }
    for (i = 0; i < 4; i++) {
      var x0 = 137 + i * 35;
      arches += '<path d="M' + x0 + ',190 V141 A11,11 0 0 1 ' + (x0 + 22) + ',141 V190 Z"/>';
    }
    return '<svg viewBox="0 0 400 400" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMid slice">' +
      '<defs>' +
      '<linearGradient id="twSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fb4c4"/><stop offset="1" stop-color="#eadfc4"/></linearGradient>' +
      '<linearGradient id="twStone" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#a98d68"/><stop offset=".5" stop-color="#c8ac82"/><stop offset="1" stop-color="#9a7f5c"/></linearGradient>' +
      '</defs>' +
      '<rect width="400" height="400" fill="url(#twSky)"/>' +
      '<polygon points="0,372 40,340 90,356 130,330 130,400 0,400" fill="#6b5a4a"/>' +
      '<polygon points="270,340 320,326 360,350 400,334 400,400 270,400" fill="#6b5a4a"/>' +
      '<rect x="125" y="98" width="150" height="302" fill="url(#twStone)" stroke="#5a4630" stroke-width="2"/>' +
      '<g stroke="#7d6446" stroke-width="1" opacity=".55">' + courses + '</g>' +
      '<polygon points="113,101 200,22 287,101" fill="#7a4a3a" stroke="#4a2c22" stroke-width="2"/>' +
      '<g fill="#2e251c">' + arches + '</g>' +
      '<polyline points="218,132 213,124 219,117 214,109" fill="none" stroke="#2b211a" stroke-width="2.2" stroke-linejoin="round"/>' +
      '<rect x="156" y="232" width="88" height="42" fill="#dccba4" stroke="#5a4630" stroke-width="2"/>' +
      '<text x="200" y="260" text-anchor="middle" font-family="Cinzel, Georgia, serif" font-weight="700" font-size="19" fill="#2b211a">M·D·C·X</text>' +
      '</svg>';
  }

  /* ---------- Τροχός εστίασης (γρανάζι) ---------- */
  function buildWheel(onTurn) {
    var el = svg('svg', { viewBox: '0 0 210 130', 'class': 'tw-wheel', 'aria-hidden': 'true', focusable: 'false' });
    var small = svg('g', {});
    small.appendChild(svg('path', { d: UI.gearPath(158, 65, 30, 23, 8), 'class': 'tw-gear-body' }));
    small.appendChild(svg('circle', { cx: 158, cy: 65, r: 6, 'class': 'tw-gear-hub' }));
    small.appendChild(svg('line', { x1: 158, y1: 65, x2: 158, y2: 46, 'class': 'tw-gear-spoke' }));
    el.appendChild(small);
    var big = svg('g', { 'class': 'tw-gear-big' });
    big.appendChild(svg('path', { d: UI.gearPath(70, 65, 56, 47, 14), 'class': 'tw-gear-body' }));
    [0, 90, 180, 270].forEach(function (deg) {
      big.appendChild(svg('line', { x1: 70, y1: 65, x2: 70, y2: 28, 'class': 'tw-gear-spoke', transform: 'rotate(' + deg + ' 70 65)' }));
    });
    big.appendChild(svg('circle', { cx: 70, cy: 65, r: 10, 'class': 'tw-gear-hub' }));
    big.appendChild(svg('circle', { cx: 70, cy: 22, r: 4, 'class': 'tw-gear-notch' }));
    el.appendChild(big);
    el.appendChild(svg('circle', { cx: 70, cy: 65, r: 56, 'class': 'tw-gear-ref' }));
    el.appendChild(svg('polygon', { points: '70,2 64,-6 76,-6', 'class': 'tw-gear-pointer', transform: 'translate(0 8)' }));

    function rotate(deg) {
      big.setAttribute('transform', 'rotate(' + deg.toFixed(1) + ' 70 65)');
      small.setAttribute('transform', 'rotate(' + (22.5 - deg * 56 / 30).toFixed(1) + ' 158 65)');
    }
    UI.dragRotate(el.querySelector('.tw-gear-ref'), function (d) { onTurn(d / 3.6); });
    return { el: el, rotate: rotate };
  }

  /* ---------- Προβολή και έλεγχοι ---------- */
  function buildStage() {
    var stage = h('div', 'tw-stage');
    var lens = h('div', 'tw-lens');
    lens.setAttribute('role', 'img');
    var scene = h('div', 'tw-scene');
    scene.innerHTML = sceneMarkup();
    lens.appendChild(scene);
    lens.appendChild(h('div', 'tw-vignette'));
    stage.appendChild(lens);

    var controls = h('div', 'tw-controls');
    var statusLine = h('p', 'tw-status');
    var input = document.createElement('input');
    input.type = 'range'; input.min = '0'; input.max = '100'; input.step = '1'; input.id = 'tw-focus';
    var wheel;
    function setFocus(v) {
      v = Math.max(0, Math.min(100, Math.round(v)));
      focusValue = v;
      input.value = String(v);
      scene.style.filter = 'blur(' + blurPx(v).toFixed(1) + 'px)';
      wheel.rotate(v * 3.6);
      var w = focusWord(v);
      statusLine.textContent = 'Ευκρίνεια της εικόνας: ' + w;
      input.setAttribute('aria-valuetext', w + ' εικόνα');
      lens.setAttribute('aria-label', altFor(v));
    }
    wheel = buildWheel(function (dv) { setFocus(focusValue + dv); });
    controls.appendChild(wheel.el);
    var lab = h('label', 'tw-range');
    lab.setAttribute('for', 'tw-focus');
    lab.appendChild(h('span', null, 'Εστίαση: στρίψε τον τροχό ή χρησιμοποίησε το ρυθμιστικό'));
    controls.appendChild(lab);
    controls.appendChild(input);
    controls.appendChild(statusLine);
    input.addEventListener('input', function () { setFocus(Number(input.value)); });
    stage.appendChild(controls);
    setFocus(focusValue);
    return stage;
  }

  function buildForm() {
    var form = h('form', 'cx-form tw-form');
    form.setAttribute('novalidate', '');
    form.appendChild(h('p', 'cx-muted', 'Κατάγραψε ό,τι βλέπεις με την τρέχουσα εστίαση. Όταν κλειδώσεις την καταγραφή, ανοίγει η σφραγισμένη καταγραφή του βοηθού και συγκρίνονται.'));
    form.appendChild(UI.radioGroup('tr', 'Επιγραφή στην πλακέτα', T.readings, ''));
    form.appendChild(UI.radioGroup('tc', 'Ρωγμή στο πάνω μέρος του πύργου', T.cracks, ''));
    form.appendChild(h('p', 'tw-sealed-closed', '🔒 Σφραγισμένη καταγραφή του βοηθού: κλειστή'));
    form.appendChild(UI.submitButton('Κλείδωσε την καταγραφή και άνοιξε τη σφραγίδα'));
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var r = UI.chosen(form, 'tr'), c = UI.chosen(form, 'tc');
      if (!r || !c) { UI.error(form, 'Επίλεξε μία απάντηση και για την επιγραφή και για τη ρωγμή. Αν δεν διακρίνεις κάτι, υπάρχει σχετική επιλογή.'); return; }
      lastAttempt = attempt(focusValue, r, c);
      Engine.show();
    });
    return form;
  }

  function cell(tag, text, scope) { var e = h(tag, null, text); if (scope) { e.scope = scope; } return e; }
  function resultBlock(a) {
    var box = h('div', 'tw-result');
    box.tabIndex = -1;
    box.appendChild(h('h4', 'cx-sub', 'Η σφραγισμένη καταγραφή του βοηθού άνοιξε'));
    var table = h('table', 'tw-table');
    var thead = h('thead'), hr = h('tr');
    ['', 'Η καταγραφή σου', 'Βοηθός (από κοντά)', 'Σύγκριση'].forEach(function (t) { hr.appendChild(cell('th', t, 'col')); });
    thead.appendChild(hr); table.appendChild(thead);
    var tbody = h('tbody');
    [['Επιγραφή', T.readings, a.reading, T.sealed.reading], ['Ρωγμή', T.cracks, a.crack, T.sealed.crack]].forEach(function (row) {
      var tr = h('tr');
      tr.appendChild(cell('th', row[0], 'row'));
      var tds = [cell('td', find(row[1], row[2]).text), cell('td', find(row[1], row[3]).text), cell('td', row[2] === row[3] ? '✔ ίδιες' : '✖ διαφέρουν')];
      ['Η καταγραφή σου', 'Βοηθός (από κοντά)', 'Σύγκριση'].forEach(function (lab, i) { tds[i].setAttribute('data-label', lab); tr.appendChild(tds[i]); });
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    box.appendChild(table);
    box.appendChild(h('p', 'cx-muted', 'Εστίαση κατά την καταγραφή: ' + focusWord(a.focus) + ' εικόνα.'));
    if (a.valid) {
      box.appendChild(h('p', 'tw-ok', '✔ Η εικόνα ήταν καθαρή και οι δύο καταγραφές συμφωνούν. Η δοκιμή αποθηκεύτηκε ως τεκμήριο.'));
      box.appendChild(h('p', 'cx-muted', 'Τι δείχνει και τι όχι: ' + C.catalog.evidence.ev_c1_terrestrial.limits));
      box.appendChild(h('p', null, 'Μπορείς να γυρίσεις στο Ερευνητικό Σημείωμα, για να συγκρίνεις την πρόβλεψή σου με την παρατήρηση.'));
    } else {
      box.appendChild(h('p', 'tw-fail', a.sharp
        ? 'Η εικόνα ήταν καθαρή, αλλά η καταγραφή σου διαφέρει από του βοηθού. Η δοκιμή δεν μετράει. Κοίταξε ξανά την επιγραφή και τη ρωγμή και κατάγραψε ξανά.'
        : 'Η εικόνα δεν ήταν αρκετά καθαρή για αξιόπιστη καταγραφή, οπότε η δοκιμή δεν ελέγχει το όργανο. Ρύθμισε την εστίαση ώστε η επιγραφή να διαβάζεται και κατάγραψε ξανά.'));
      var again = h('button', 'cx-submit', 'Νέα καταγραφή');
      again.type = 'button';
      again.addEventListener('click', function () { lastAttempt = null; Engine.show(); });
      box.appendChild(again);
    }
    pendingFocus = box;
    return box;
  }

  function render() {
    var root = h('div', 'cx-workbench tw-wrap');
    var done = C.hasEvidence('ev_c1_terrestrial');
    if (!done && !setup.Case1.hasPrediction()) {
      root.appendChild(h('p', null, 'Πριν δοκιμάσεις το τηλεσκόπιο, κατάγραψε στο Ερευνητικό Σημείωμα την υπόθεση και την πρόβλεψή σου.'));
      return root;
    }
    root.appendChild(h('p', 'cx-mystery', 'Ένας βοηθός έχει ανέβει στο καμπαναριό, έχει σημειώσει από κοντά τι υπάρχει στην κορυφή και έχει σφραγίσει το σημείωμά του. Εσύ κοιτάς τον ίδιο πύργο από το παράθυρο, με το τηλεσκόπιο.'));
    if (lastAttempt) {
      root.appendChild(resultBlock(lastAttempt));
      return root;
    }
    if (done) {
      var ob = C.latest(CASE, 'observations', C.catalog.cases.case1.observation.id);
      var rec = h('div', 'cx-record');
      rec.appendChild(h('strong', null, 'Η δοκιμή έχει ολοκληρωθεί'));
      rec.appendChild(h('div', null, ob ? ob.text : ''));
      root.appendChild(rec);
      root.appendChild(h('p', 'cx-muted', 'Όρια του τεκμηρίου: ' + C.catalog.evidence.ev_c1_terrestrial.limits));
      return root;
    }
    root.appendChild(buildStage());
    root.appendChild(buildForm());
    return root;
  }

  return {
    render: render, attempt: attempt, isSharp: isSharp, sweetSpot: T.sweetSpot,
    reset: function () { lastAttempt = null; },
    takePendingFocus: function () { var f = pendingFocus; pendingFocus = null; return f; }
  };
}());

/* <<c1tower>>: σχεδιάζει τη δοκιμή στο καμπαναριό. */
Macro.add('c1tower', {
  handler: function () {
    this.output.appendChild(setup.Tower.render());
    setTimeout(function () { var f = setup.Tower.takePendingFocus(); if (f) { f.focus(); } }, 0);
  }
});
/* Η προσπάθεια που μόλις έγινε εμφανίζεται μόνο όσο ο παίκτης μένει στο καμπαναριό. */
jQuery(document).on(':passagestart', function (ev) {
  if (ev.passage && ev.passage.name !== 'Case1_Tower') { setup.Tower.reset(); }
});
