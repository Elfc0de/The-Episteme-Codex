/* === Φάκελος Ι: Πίνακας των Μεδίκειων άστρων (Increment 4a) ===
   Σχεδιαστική μυθοπλασία: ένα επινοημένο όργανο με τέσσερις δείκτες που ανασυνθέτει καταγραφές του σημειωματαρίου.
   Δεν είναι τεκμηριωμένο ιστορικό όργανο και δεν προσομοιώνει τροχιές: χρησιμοποιεί το ίδιο απλό μοντέλο κίνησης με το νυχτερινό εργαστήριο.
   Ροή:
   1. Ρύθμιση: ο παίκτης μετακινεί τους δείκτες (σύρσιμο ή ολισθητές) ώστε να ταιριάξουν με την καταγραφή της νύχτας 1 (ανοχή ±tol).
   2. Πρόβλεψη και σύγκριση: διαλέγει μηχανισμό (Α: σταθερό υπόβαθρο, Β: κίνηση γύρω από τον Δία) και νύχτα, γυρίζει τον μοχλό και βλέπει
      την προβλεπόμενη διάταξη. Μετά ανοίγει το σημειωματάριο και συγκρίνει. Η μηχανική κίνηση είναι αισθητική ανταμοιβή, όχι τεκμήριο.
   3. Όταν έχουν δοκιμαστεί και οι δύο μηχανισμοί, ο παίκτης καταγράφει τις συγκρίσεις στο Journal και παίρνει το τεκμήριο ev_c1_medici.
   Δεν ξοδεύει νύχτα (δουλεύει με υπάρχουσες καταγραφές). Η κατάσταση μένει στο $codex (cases.case1.medici). */
setup.Medici = (function () {
  'use strict';
  var C = setup.Codex, UI = setup.UI, h = UI.h, svg = UI.svg;
  var CASE = 'case1';
  var M = C.catalog.cases.case1.medici;
  var N = C.catalog.cases.case1.night;
  var LIM = 100, RAIL = 12;
  var START = { '1': -90, '2': 0, '4': 60, '5': -40 };
  var view = { mech: null, night: null, shown: null, compared: false, drawn: null, gear: 0, gearDrawn: 0 };
  var pendingFocus = null, focusKey = null;

  function find(list, id) {
    for (var i = 0; i < list.length; i++) { if (list[i].id === id) { return list[i]; } }
    return null;
  }
  function ms() {
    var c = State.variables.codex.cases[CASE];
    if (!c.medici) { c.medici = { locked: false, pos: null, tests: [], recorded: 0 }; }
    return c.medici;
  }
  function rerender() { Engine.show(); }
  function flashTo(node) { pendingFocus = node; }
  function clear(node) { while (node.firstChild) { node.removeChild(node.firstChild); } }

  /* Ο πίνακας χρειάζεται τουλάχιστον μία νυχτερινή παρατήρηση: πρώτα βλέπεις τον ουρανό και μετά δοκιμάζεις μοντέλο. */
  function unlocked() {
    return ['ev_c1_rotation', 'ev_c1_nights', 'ev_c1_lens', 'ev_c1_observer'].some(function (e) { return C.hasEvidence(e); });
  }

  /* ---------- Δεδομένα (επινοημένα) ---------- */
  function ptOf(id) { return find(N.points, id); }
  function modelX(id, n) { return setup.Night.pos(ptOf(id), 0, n - 1).x; }
  function jit(id, n) { var j = M.jitter[n]; return j ? j[M.points.indexOf(id)] : 0; }
  function recordX(id, n) { return Math.round(modelX(id, n) + jit(id, n)); }
  function setX(id) { return Math.round(modelX(id, 1)); }
  function predictX(mech, id, n) { return Math.round(mech === 'A' ? modelX(id, 1) + M.drift * (n - 1) : modelX(id, n)); }
  function mapOf(fn) { var o = {}; M.points.forEach(function (id) { o[id] = fn(id); }); return o; }
  function within(a, b) { return Math.abs(a - b) <= M.tol; }
  function countHits(pred, rec) { return M.points.filter(function (id) { return within(pred[id], rec[id]); }).length; }
  function fmtX(x) { return x === 0 ? '0' : (x < 0 ? 'Α ' : 'Δ ') + Math.abs(Math.round(x)); }
  function mechName(id) { return find(M.mechs, id).title.split(' · ')[0]; }
  function sameMap(a, b) { return M.points.every(function (id) { return a[id] === b[id]; }); }

  /* ---------- Σχεδίαση του πίνακα (SVG) ---------- */
  function buildBoard() {
    var el = svg('svg', { viewBox: '-126 -74 252 150', 'class': 'md-board', role: 'img', focusable: 'false' });
    var defs = svg('defs', {});
    function grad(tag, id, attrs, stops) {
      attrs.id = id;
      var g = svg(tag, attrs);
      stops.forEach(function (s) { g.appendChild(svg('stop', { offset: s[0], 'stop-color': s[1] })); });
      defs.appendChild(g);
    }
    grad('linearGradient', 'mdPlate', { x1: '0', y1: '0', x2: '0', y2: '1' }, [['0', '#2b2318'], ['1', '#14110e']]);
    grad('radialGradient', 'mdPin', { cx: '35%', cy: '30%', r: '70%' }, [['0', '#f6e2a3'], ['1', '#a87a28']]);
    grad('radialGradient', 'mdJup', { cx: '40%', cy: '35%', r: '70%' }, [['0', '#f6dcae'], ['0.7', '#d9b27c'], ['1', '#a8794a']]);
    el.appendChild(defs);
    el.appendChild(svg('rect', { x: -124, y: -72, width: 248, height: 146, rx: 10, fill: 'url(#mdPlate)', 'class': 'md-plate' }));

    /* ράγα με υποδιαιρέσεις */
    el.appendChild(svg('line', { x1: -104, y1: RAIL, x2: 104, y2: RAIL, 'class': 'md-rail' }));
    for (var v = -100; v <= 100; v += 20) {
      var major = (v === 0 || Math.abs(v) === 100);
      el.appendChild(svg('line', { x1: v, y1: RAIL - (major ? 7 : 4), x2: v, y2: RAIL + (major ? 7 : 4), 'class': 'md-tick' }));
    }
    [['Α', -113], ['Δ', 113]].forEach(function (c) {
      var t = svg('text', { x: c[1], y: RAIL + 4, 'class': 'md-end', 'text-anchor': 'middle' });
      t.textContent = c[0];
      el.appendChild(t);
    });
    el.appendChild(svg('circle', { cx: 0, cy: RAIL, r: 10.5, fill: 'url(#mdJup)', 'class': 'md-jup' }));

    /* μηχανισμός (διακοσμητικός): δύο γρανάζια που γυρίζουν όταν γυρίζει ο μοχλός */
    var gears = [];
    [[-98, 54, 14, 11, 10], [-74, 60, 10, 8, 7]].forEach(function (g) {
      var grp = svg('g', { transform: 'translate(' + g[0] + ' ' + g[1] + ')' });
      var body = svg('path', { d: UI.gearPath(0, 0, g[2], g[3], g[4]), 'class': 'md-gear' });
      grp.appendChild(body);
      grp.appendChild(svg('circle', { r: 2.6, 'class': 'md-gear-hub' }));
      el.appendChild(grp);
      gears.push(body);
    });
    var cap = svg('text', { x: 6, y: 62, 'class': 'md-cap', 'text-anchor': 'start' });
    cap.textContent = 'Α ← ανατολή · δύση → Δ';
    el.appendChild(cap);

    var rec = svg('g', {});
    el.appendChild(rec);
    var mk = svg('g', {});
    el.appendChild(mk);
    var markers = {};
    M.points.forEach(function (id) {
      var g = svg('g', { 'class': 'md-marker', 'data-id': id });
      g.appendChild(svg('circle', { r: 13, 'class': 'md-hit' }));
      g.appendChild(svg('circle', { r: 7, fill: 'url(#mdPin)', 'class': 'md-pin' }));
      var t = svg('text', { 'class': 'md-pin-n', 'text-anchor': 'middle', y: 2.9 });
      t.textContent = id;
      g.appendChild(t);
      mk.appendChild(g);
      markers[id] = g;
    });

    /* Οι δείκτες κάθονται σε δύο παράλληλες «λωρίδες» (εναλλάξ), ώστε να μη σκεπάζει ο ένας τον άλλον όταν είναι κοντά. */
    function lane(id) { return M.points.indexOf(id) % 2 ? 6 : -6; }
    function put(id, x) { markers[id].style.transform = 'translate(' + x + 'px, ' + (RAIL + lane(id)) + 'px)'; }
    /* pos: {id: x}· st: {id: 'ok'|'miss'} */
    function setMarkers(pos, st) {
      M.points.forEach(function (id) {
        put(id, pos[id]);
        var s = st && st[id];
        markers[id].classList.toggle('md-ok', s === 'ok');
        markers[id].classList.toggle('md-miss', s === 'miss');
      });
    }
    /* Καταγραφή του σημειωματαρίου: τελείες με μελάνι πάνω από τη ράγα. */
    function setRecord(map, opts) {
      clear(rec);
      opts = opts || {};
      if (!map && !opts.label) { return; }
      rec.appendChild(svg('line', { x1: -104, y1: -40, x2: 104, y2: -40, 'class': 'md-ink-base' }));
      if (opts.label) {
        var lt = svg('text', { x: -104, y: -62, 'class': 'md-ink-label', 'text-anchor': 'start' });
        lt.textContent = opts.label;
        rec.appendChild(lt);
      }
      if (!map) { return; }
      var order = M.points.slice().sort(function (a, b) { return map[a] - map[b]; });
      order.forEach(function (id, i) {
        var x = map[id];
        if (opts.guides) { rec.appendChild(svg('line', { x1: x, y1: -36, x2: x, y2: RAIL - 9, 'class': 'md-guide' })); }
        rec.appendChild(svg('circle', { cx: x, cy: -40, r: 4.2, 'class': 'md-ink-dot' }));
        var t = svg('text', { x: x, y: i % 2 ? -53 : -46, 'class': 'md-ink-n', 'text-anchor': 'middle' });
        t.textContent = id;
        rec.appendChild(t);
      });
    }
    function svgX(ev) {
      var pt = el.createSVGPoint();
      pt.x = ev.clientX; pt.y = ev.clientY;
      var m = el.getScreenCTM();
      return m ? pt.matrixTransform(m.inverse()).x : 0;
    }
    /* Σύρσιμο δεικτών (ποντίκι, αφή, στυλό). Η εναλλακτική είναι οι ολισθητές κάτω από τον πίνακα. */
    function drag(cb) {
      el.classList.add('md-draggable');
      M.points.forEach(function (id) {
        var g = markers[id], active = false;
        function move(ev) { if (active) { cb(id, Math.max(-LIM, Math.min(LIM, Math.round(svgX(ev))))); } }
        g.addEventListener('pointerdown', function (ev) {
          if (ev.button !== undefined && ev.button !== 0) { return; }
          active = true;
          try { g.setPointerCapture(ev.pointerId); } catch (e) { /* αγνοείται */ }
          ev.preventDefault();
        });
        g.addEventListener('pointermove', move);
        function end() { active = false; }
        g.addEventListener('pointerup', end);
        g.addEventListener('pointercancel', end);
      });
    }
    function setGear(deg) {
      gears.forEach(function (g, i) { g.style.transform = 'rotate(' + (i ? -deg * 10 / 7 : deg).toFixed(1) + 'deg)'; });
    }
    function setAlt(text) { el.setAttribute('aria-label', text); }
    return { el: el, setMarkers: setMarkers, setRecord: setRecord, drag: drag, setGear: setGear, setAlt: setAlt };
  }

  function boardWrap(board) {
    var w = h('div', 'md-board-wrap');
    w.appendChild(board.el);
    return w;
  }
  /* Διάταξη: ο πίνακας μένει ορατός (sticky) δίπλα ή πάνω από τα χειριστήρια, ώστε να φαίνεται η κίνηση των δεικτών. */
  function stageOf(board) {
    var stage = h('div', 'md-stage'), left = h('div', 'md-stage-board'), side = h('div', 'md-stage-side');
    left.appendChild(boardWrap(board));
    stage.appendChild(left);
    stage.appendChild(side);
    return { el: stage, side: side };
  }
  function note(root) {
    var box = h('div', 'cx-record md-note');
    box.appendChild(h('strong', null, 'Σχεδιαστική μυθοπλασία'));
    box.appendChild(h('span', null, 'Ο πίνακας των Μεδίκειων άστρων είναι ένα επινοημένο όργανο: δεν είναι τεκμηριωμένο ιστορικό όργανο και δεν μετρά τον ουρανό. Έχει τέσσερις δείκτες, για τα σημεία 1, 2, 4 και 5, που στο σημειωματάριο αλλάζουν θέση από νύχτα σε νύχτα. Οι καταγραφές είναι μυθοπλαστική προσομοίωση. Η εργασία στον πίνακα δεν ξοδεύει νύχτα.'));
    root.appendChild(box);
  }
  function say(container, msg) {
    var e = container.querySelector('.cx-error');
    if (!e) { e = h('p', 'cx-error'); e.setAttribute('role', 'alert'); container.appendChild(e); }
    e.textContent = msg;
  }
  function unsay(container) { var e = container.querySelector('.cx-error'); if (e) { e.parentNode.removeChild(e); } }

  /* ---------- Βήμα 1: ρύθμιση από τη νύχτα 1 ---------- */
  function renderSetup(root) {
    var s = ms();
    if (!s.pos) { s.pos = { '1': START['1'], '2': START['2'], '4': START['4'], '5': START['5'] }; }
    var rec = mapOf(function (id) { return recordX(id, 1); });
    var board = buildBoard();
    var step = h('h3', 'cx-sub', 'Βήμα 1 · Ρύθμιση από τη νύχτα 1');
    step.tabIndex = -1;
    root.appendChild(step);
    root.appendChild(h('p', null, 'Το σημειωματάριο έχει σχεδιάσει τη νύχτα 1: οι τελείες με τους αριθμούς πάνω από τη ράγα. Μετακίνησε κάθε δείκτη, με σύρσιμο ή με τον ολισθητή του, ώστε να ταιριάξει με την τελεία που έχει τον ίδιο αριθμό. Η ανοχή είναι ±' + M.tol + ' μονάδες, γιατί τα σχέδια δεν είναι ακριβή.'));
    var stg = stageOf(board);
    root.appendChild(stg.el);
    var side = stg.side;
    board.setRecord(rec, { guides: true, label: 'Σημειωματάριο · νύχτα 1' });

    var status = h('p', 'md-status');
    status.setAttribute('role', 'status');
    var rows = h('div', 'md-rows');
    var inputs = {}, outs = {}, chks = {}, cells = {};
    M.points.forEach(function (id) {
      var row = h('div', 'md-row');
      var lab = h('label', 'md-lab', 'Δείκτης ' + id);
      lab.setAttribute('for', 'md-in-' + id);
      var inp = document.createElement('input');
      inp.type = 'range'; inp.min = String(-LIM); inp.max = String(LIM); inp.step = '1'; inp.id = 'md-in-' + id;
      inp.value = String(s.pos[id]);
      var out = h('output', 'md-val'); out.setAttribute('for', inp.id);
      var chk = h('span', 'md-chk');
      chk.setAttribute('aria-hidden', 'true');
      row.appendChild(lab); row.appendChild(inp); row.appendChild(out); row.appendChild(chk);
      rows.appendChild(row);
      inputs[id] = inp; outs[id] = out; chks[id] = chk;
      inp.addEventListener('input', function () { s.pos[id] = parseInt(inp.value, 10); refresh(); });
    });
    side.appendChild(rows);
    side.appendChild(status);

    var d = h('details', 'nt-data');
    d.appendChild(h('summary', null, 'Δεδομένα σε πίνακα'));
    var table = h('table', 'tw-table nt-table');
    var thead = h('thead'), hr = h('tr');
    ['Δείκτης', 'Σημειωματάριο, νύχτα 1', 'Η θέση σου'].forEach(function (t) { var th = h('th', null, t); th.scope = 'col'; hr.appendChild(th); });
    thead.appendChild(hr); table.appendChild(thead);
    var tb = h('tbody');
    M.points.forEach(function (id) {
      var tr = h('tr'); var th = h('th', null, id); th.scope = 'row'; tr.appendChild(th);
      var a = h('td', null, fmtX(rec[id])); a.setAttribute('data-label', 'Σημειωματάριο, νύχτα 1');
      var b = h('td'); b.setAttribute('data-label', 'Η θέση σου');
      tr.appendChild(a); tr.appendChild(b); tb.appendChild(tr);
      cells[id] = b;
    });
    table.appendChild(tb); d.appendChild(table);
    d.appendChild(h('p', 'cx-muted', 'Α = ανατολικά, Δ = δυτικά, σε μονάδες του πίνακα από τον Δία.'));
    side.appendChild(d);

    var lockWrap = h('div', 'md-lock');
    var lock = h('button', 'cx-submit', 'Κλείδωσε τη ρύθμιση της νύχτας 1');
    lock.type = 'button';
    lockWrap.appendChild(lock);
    side.appendChild(lockWrap);

    var lastOk = -1;
    function refresh() {
      var okc = 0, st = {};
      M.points.forEach(function (id) {
        var ok = within(s.pos[id], rec[id]);
        st[id] = ok ? 'ok' : null;
        if (ok) { okc += 1; }
        outs[id].textContent = fmtX(s.pos[id]);
        chks[id].textContent = ok ? '✔' : '';
        cells[id].textContent = fmtX(s.pos[id]) + (ok ? ' ✔' : '');
        inputs[id].setAttribute('aria-valuetext', fmtX(s.pos[id]) + (ok ? ', ταιριάζει με το σημειωματάριο' : ''));
        if (parseInt(inputs[id].value, 10) !== s.pos[id]) { inputs[id].value = String(s.pos[id]); }
      });
      board.setMarkers(s.pos, st);
      board.setAlt('Πίνακας με τέσσερις δείκτες πάνω σε ράγα και τις τελείες του σημειωματαρίου για τη νύχτα 1. Ταιριάζουν ' + okc + ' από 4. Τα δεδομένα υπάρχουν και σε πίνακα.');
      if (okc !== lastOk) {
        status.textContent = okc === 4 ? 'Και οι τέσσερις δείκτες ταιριάζουν με το σημειωματάριο. Μπορείς να κλειδώσεις τη ρύθμιση.' : 'Ταιριάζουν ' + okc + ' από 4 δείκτες.';
        lastOk = okc;
      }
      lock.setAttribute('aria-disabled', okc === 4 ? 'false' : 'true');
      if (okc === 4) { unsay(lockWrap); }
    }
    board.drag(function (id, x) { s.pos[id] = x; refresh(); });
    lock.addEventListener('click', function () {
      var allOk = M.points.every(function (id) { return within(s.pos[id], rec[id]); });
      if (!allOk) { say(lockWrap, 'Δεν ταιριάζουν ακόμη και οι τέσσερις δείκτες με το σημειωματάριο.'); return; }
      view.drawn = mapOf(function (id) { return s.pos[id]; });
      s.locked = true;
      s.pos = mapOf(setX);
      view.gear += 120;
      C.logActivity(CASE, 'a_c1_medici_set', 'Εργαστήριο', 'Ρύθμισες τους τέσσερις δείκτες του πίνακα ώστε να ταιριάζουν με την καταγραφή της νύχτας 1.');
      flashTo(null);
      rerender();
    });
    refresh();
    board.setGear(view.gear);
    flashTo(step);
  }

  /* ---------- Βήμα 2: πρόβλεψη και σύγκριση ---------- */
  function testsOf(mech) {
    return ms().tests.filter(function (t) { return t.mech === mech; }).sort(function (a, b) { return a.night - b.night; });
  }
  function factsText() {
    return M.mechs.map(function (m) {
      var ts = testsOf(m.id);
      return m.title + ': ' + (ts.length ? ts.map(function (t) { return 'νύχτα ' + t.night + ', ' + t.hits + ' από 4'; }).join('· ') : 'δεν δοκιμάστηκε');
    }).join('. ') + '. Ανοχή: ±' + M.tol + ' μονάδες.';
  }
  function bothTested() { return testsOf('A').length > 0 && testsOf('B').length > 0; }
  function recordTest(mech, night, hits) {
    var s = ms();
    var exists = s.tests.some(function (t) { return t.mech === mech && t.night === night; });
    if (exists) { return; }
    s.tests.push({ mech: mech, night: night, hits: hits });
    C.logActivity(CASE, 'a_c1_medici_' + mech + '_' + night, 'Εργαστήριο', 'Πίνακας, ' + mechName(mech).toLowerCase() + ', νύχτα ' + night + ': ' + hits + ' από 4 δείκτες εντός ανοχής.');
  }
  function recordJournal() {
    var s = ms(), facts = factsText();
    C.recordEntry(CASE, 'observations', 'Πίνακας Μεδίκειων άστρων (σχεδιαστική μυθοπλασία). Ρύθμιση από την καταγραφή της νύχτας 1. ' + facts, 'o_medici');
    C.collect('ev_c1_medici', facts);
    s.recorded = s.tests.length;
  }

  function nightPills(name, checked, onPick) {
    var fs = h('fieldset', 'nt-seg');
    fs.appendChild(h('legend', null, 'Νύχτα του σημειωματαρίου'));
    M.nights.forEach(function (n) {
      var lab = h('label', 'nt-pill');
      var inp = document.createElement('input');
      inp.type = 'radio'; inp.name = name; inp.value = String(n);
      if (checked === n) { inp.checked = true; }
      inp.addEventListener('change', function () { onPick(n); });
      lab.appendChild(inp);
      lab.appendChild(h('span', null, 'Νύχτα ' + n));
      fs.appendChild(lab);
    });
    return fs;
  }
  function mechChoices(checked, onPick) {
    var fs = h('fieldset', 'cx-fieldset');
    fs.appendChild(h('legend', null, 'Μηχανισμός (κάμα) του πίνακα'));
    M.mechs.forEach(function (m) {
      var lab = h('label', 'cx-option');
      var inp = document.createElement('input');
      inp.type = 'radio'; inp.name = 'md_mech'; inp.value = m.id;
      if (checked === m.id) { inp.checked = true; }
      inp.addEventListener('change', function () { onPick(m.id); });
      lab.appendChild(inp);
      var sp = h('span');
      sp.appendChild(h('strong', null, m.title));
      sp.appendChild(document.createElement('br'));
      sp.appendChild(document.createTextNode(m.text));
      lab.appendChild(sp);
      fs.appendChild(lab);
    });
    return fs;
  }

  function renderTest(root) {
    var s = ms();
    var set = mapOf(setX);
    var board = buildBoard();
    var step = h('h3', 'cx-sub', 'Βήμα 2 · Πρόβλεψη και σύγκριση');
    step.tabIndex = -1;
    root.appendChild(step);
    root.appendChild(h('p', null, 'Ο πίνακας είναι ρυθμισμένος στη νύχτα 1. Διάλεξε μηχανισμό και νύχτα, γύρισε τον μοχλό και δες πού προβλέπει τους δείκτες. Μετά άνοιξε το σημειωματάριο και σύγκρινε. Δοκίμασε και τους δύο μηχανισμούς.'));
    var stg = stageOf(board);
    root.appendChild(stg.el);

    var form = h('form', 'cx-form md-controls');
    form.setAttribute('novalidate', '');
    form.addEventListener('submit', function (ev) { ev.preventDefault(); });
    var readout = h('div', 'md-readout');
    var tableBox = h('div', 'md-tablebox');
    var summary = h('div', 'md-summary');

    form.appendChild(mechChoices(view.mech, function (id) { view.mech = id; view.shown = null; view.compared = false; unsay(form); update(); }));
    form.appendChild(nightPills('md_night', view.night, function (n) { view.night = n; view.shown = null; view.compared = false; unsay(form); update(); }));
    var crank = h('button', 'cx-submit', '⚙ Γύρισε τον μοχλό');
    crank.type = 'button';
    form.appendChild(crank);
    stg.side.appendChild(form);
    stg.side.appendChild(readout);
    root.appendChild(tableBox);
    root.appendChild(summary);

    crank.addEventListener('click', function () {
      if (!view.mech || !view.night) { say(form, 'Διάλεξε πρώτα μηχανισμό και νύχτα.'); return; }
      unsay(form);
      view.shown = { mech: view.mech, night: view.night };
      view.compared = false;
      view.gear += 90;
      board.setGear(view.gear);
      view.gearDrawn = view.gear;
      update();
    });

    function listPred(pred) {
      return M.points.map(function (id) { return 'δείκτης ' + id + ': ' + fmtX(pred[id]); }).join(' · ');
    }
    function update() {
      clear(readout);
      clear(tableBox);
      var sh = view.shown;
      if (!sh) {
        board.setMarkers(set, {});
        board.setRecord(null, { label: 'Σημειωματάριο (κλειστό)' });
        view.drawn = set;
        board.setAlt('Πίνακας ρυθμισμένος στη νύχτα 1. Διάλεξε μηχανισμό και νύχτα και γύρισε τον μοχλό.');
        readout.appendChild(h('p', 'cx-muted', 'Ο πίνακας δείχνει τη ρύθμιση της νύχτας 1: ' + listPred(set) + '.'));
        return;
      }
      var pred = mapOf(function (id) { return predictX(sh.mech, id, sh.night); });
      view.drawn = pred;
      var title = h('h4', 'cx-sub', mechName(sh.mech) + ' · νύχτα ' + sh.night);
      readout.appendChild(title);
      if (!view.compared) {
        board.setMarkers(pred, {});
        board.setRecord(null, { label: 'Σημειωματάριο · νύχτα ' + sh.night + ' (κλειστό)' });
        board.setAlt('Ο πίνακας προβλέπει τη διάταξη για τη νύχτα ' + sh.night + ' με τη ' + mechName(sh.mech).toLowerCase() + '. Τα δεδομένα είναι γραμμένα κάτω από τον πίνακα.');
        var p = h('p', 'md-pred', 'Ο πίνακας προβλέπει: ' + listPred(pred) + '.');
        p.setAttribute('role', 'status');
        readout.appendChild(p);
        var open = h('button', 'cx-submit', '📖 Άνοιξε το σημειωματάριο της νύχτας ' + sh.night + ' και σύγκρινε');
        open.type = 'button';
        open.addEventListener('click', function () {
          var rec2 = mapOf(function (id) { return recordX(id, sh.night); });
          view.compared = true;
          recordTest(sh.mech, sh.night, countHits(pred, rec2));
          flashTo(null);
          rerender();
        });
        readout.appendChild(open);
      } else {
        var rec = mapOf(function (id) { return recordX(id, sh.night); });
        var st = {};
        M.points.forEach(function (id) { st[id] = within(pred[id], rec[id]) ? 'ok' : 'miss'; });
        var n = countHits(pred, rec);
        board.setMarkers(pred, st);
        board.setRecord(rec, { guides: true, label: 'Σημειωματάριο · νύχτα ' + sh.night });
        board.setAlt('Σύγκριση πρόβλεψης και σημειωματαρίου για τη νύχτα ' + sh.night + ': ' + n + ' από 4 δείκτες εντός ανοχής. Τα δεδομένα υπάρχουν και σε πίνακα.');
        var res = h('p', 'md-result', mechName(sh.mech) + ', νύχτα ' + sh.night + ': ' + n + ' από 4 δείκτες εντός ανοχής (±' + M.tol + ').');
        res.tabIndex = -1;
        readout.appendChild(res);
        flashTo(res);
        var table = h('table', 'tw-table nt-table');
        var thead = h('thead'), hr = h('tr');
        ['Δείκτης', 'Πρόβλεψη', 'Σημειωματάριο', 'Διαφορά', 'Ταιριάζει'].forEach(function (t) { var th = h('th', null, t); th.scope = 'col'; hr.appendChild(th); });
        thead.appendChild(hr); table.appendChild(thead);
        var tb = h('tbody');
        M.points.forEach(function (id) {
          var tr = h('tr'); var th = h('th', null, id); th.scope = 'row'; tr.appendChild(th);
          [['Πρόβλεψη', fmtX(pred[id])], ['Σημειωματάριο', fmtX(rec[id])], ['Διαφορά', String(Math.abs(pred[id] - rec[id]))], ['Ταιριάζει', st[id] === 'ok' ? '✔ ναι' : '✖ όχι']].forEach(function (c) {
            var td = h('td', null, c[1]); td.setAttribute('data-label', c[0]); tr.appendChild(td);
          });
          tb.appendChild(tr);
        });
        table.appendChild(tb);
        tableBox.appendChild(table);
      }
    }

    function renderSummary() {
      clear(summary);
      var tests = s.tests;
      if (!tests.length) { return null; }
      var head = h('h4', 'cx-sub', 'Οι δοκιμές σου');
      head.tabIndex = -1;
      summary.appendChild(head);
      var ul = h('ul', 'nt-fb');
      M.mechs.forEach(function (m) {
        testsOf(m.id).forEach(function (t) { ul.appendChild(h('li', null, mechName(m.id) + ' · νύχτα ' + t.night + ': ' + t.hits + ' από 4 δείκτες εντός ανοχής')); });
      });
      summary.appendChild(ul);
      var has = C.hasEvidence('ev_c1_medici');
      if (!bothTested()) {
        summary.appendChild(h('p', 'cx-muted', 'Δοκίμασε και τους δύο μηχανισμούς για να καταγράψεις τις συγκρίσεις στο Journal.'));
      } else if (!has || tests.length > s.recorded) {
        var b = h('button', 'cx-submit', has ? '📓 Ενημέρωσε την παρατήρηση στο Journal' : '📓 Κατάγραψε τις συγκρίσεις στο Journal');
        b.type = 'button';
        b.addEventListener('click', function () { recordJournal(); flashTo(null); focusKey = 'summary'; rerender(); });
        summary.appendChild(b);
      } else {
        summary.appendChild(h('p', null, '✔ Οι συγκρίσεις καταγράφηκαν στο Journal.'));
      }
      if (has) {
        summary.appendChild(h('p', 'cx-muted', 'Τι δείχνει και τι όχι: ' + C.catalog.evidence.ev_c1_medici.limits));
      }
      return head;
    }

    /* Αρχική εμφάνιση: οι δείκτες ξεκινούν από την προηγούμενη θέση τους και γλιστρούν στη νέα (CSS transition).
       Το update() ζωγραφίζει τη θέση-στόχο· αν η προηγούμενη θέση διαφέρει, ξαναζωγραφίζεται εκείνη και μετά από λίγο ο στόχος. */
    var from = view.drawn || set;
    update();
    var summaryHead = renderSummary();
    var target = view.drawn, st0 = {};
    if (view.shown && view.compared) {
      M.points.forEach(function (id) { st0[id] = within(target[id], recordX(id, view.shown.night)) ? 'ok' : 'miss'; });
    }
    if (!sameMap(from, target)) {
      board.setMarkers(from, {});
      setTimeout(function () { board.setMarkers(target, st0); }, 60);
    }
    board.setGear(view.gearDrawn);
    if (view.gearDrawn !== view.gear) { setTimeout(function () { board.setGear(view.gear); view.gearDrawn = view.gear; }, 60); }
    if (focusKey === 'summary' && summaryHead) { flashTo(summaryHead); }
    focusKey = null;
    flashTo(pendingFocus || step);
  }

  function render() {
    var root = h('div', 'cx-workbench md-wrap');
    if (!unlocked()) {
      root.appendChild(h('p', null, 'Ο πίνακας ρυθμίζεται με σημεία που έχεις ήδη παρατηρήσει στον ουρανό. Κάνε πρώτα μία νυχτερινή παρατήρηση.'));
      return root;
    }
    root.appendChild(h('p', 'cx-muted md-sub', 'Σχεδιαστική μυθοπλασία: επινοημένο όργανο και επινοημένες καταγραφές.'));
    if (!ms().locked) { renderSetup(root); } else { renderTest(root); }
    note(root);
    return root;
  }

  return {
    render: render, unlocked: unlocked,
    reset: function () { view.mech = null; view.night = null; view.shown = null; view.compared = false; view.drawn = null; view.gear = 0; view.gearDrawn = 0; pendingFocus = null; },
    takePendingFocus: function () { var f = pendingFocus; pendingFocus = null; return f; },
    /* για δοκιμές */
    _data: { setX: setX, recordX: recordX, predictX: predictX }
  };
}());

/* <<c1medici>>: σχεδιάζει τον πίνακα των Μεδίκειων άστρων. */
Macro.add('c1medici', {
  handler: function () {
    this.output.appendChild(setup.Medici.render());
    setTimeout(function () { var f = setup.Medici.takePendingFocus(); if (f) { f.focus(); } }, 0);
  }
});
jQuery(document).on(':passagestart', function (ev) {
  if (ev.passage && ev.passage.name !== 'Case1_Medici') { setup.Medici.reset(); }
});
