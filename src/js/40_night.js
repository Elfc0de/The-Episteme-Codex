/* === Φάκελος Ι: Νυχτερινό εργαστήριο (Increment 3b) ===
   Ο παίκτης έχει περιορισμένες νύχτες (catalog.cases.case1.night.limit) και τέσσερις δραστηριότητες:
   περιστροφή του σωλήνα, δεύτερη νύχτα, ισχυρότερος φακός, δεύτερος παρατηρητής. Δεν χωράνε όλες.
   - Η νύχτα ξοδεύεται όταν τοποθετηθεί η δραστηριότητα (σύρσιμο της κάρτας ή επιλογή + κουμπί).
   - Η κατάσταση κάθε δραστηριότητας μένει στο $codex (cases.case1.night.sessions), άρα Save/Load και έξοδος από τη σελίδα δεν την χάνουν.
   - Κάθε δραστηριότητα ολοκληρώνεται με μία ταξινόμηση/πρόβλεψη του παίκτη και παράγει ένα τεκμήριο με όρια
     και μία παρατήρηση στο Journal. Τα τεκμήρια δεν λένε «τι είναι» τα σημεία.
   - Οι νύχτες που απομένουν προκύπτουν: limit + supplementary - used.length. */
setup.Night = (function () {
  'use strict';
  var C = setup.Codex, UI = setup.UI, h = UI.h, svg = UI.svg;
  var CASE = 'case1';
  var N = C.catalog.cases.case1.night;
  var view = { open: null, selected: null, theta: 0, lensSel: null };
  var pendingFocus = null;

  function find(list, id) {
    for (var i = 0; i < list.length; i++) { if (list[i].id === id) { return list[i]; } }
    return null;
  }
  function listIds(ids) {
    return ids.length < 2 ? ids.join('') : ids.slice(0, -1).join(', ') + ' και ' + ids[ids.length - 1];
  }

  /* ---------- Κατάσταση και οικονομία νυχτών ---------- */
  function ns() {
    var c = State.variables.codex.cases[CASE];
    if (!c.night) { c.night = { used: [], sessions: {}, supplementary: 0 }; }
    return c.night;
  }
  function total() { return N.activities.length; }
  function left() { return total() - ns().used.length; }
  function session(id) { return ns().sessions[id]; }
  function isUsed(id) { return ns().used.indexOf(id) !== -1; }
  function actDef(id) { return find(N.activities, id); }

  /* Τοποθέτηση δραστηριότητας σε νύχτα. Ξοδεύει νύχτα, ανεξάρτητα από το αν ο παίκτης τελειώσει αμέσως. */
  function place(id) {
    var n = ns(), def = actDef(id);
    if (!def || isUsed(id) || left() <= 0) { return false; }
    n.used.push(id);
    n.sessions[id] = { done: false };
    C.logActivity(CASE, 'a_c1_night_' + id, 'Εργαστήριο', 'Νύχτα ' + n.used.length + ': διάλεξες «' + def.title + '».');
    return true;
  }
  /* Συμπληρωματική νύχτα (από την ακρόαση, χωρίς ποινή). Καλείται το πολύ μία φορά ανά id. */
  function grantSupplementary() {
    if (C.did('a_c1_night_extra')) { return false; }
    ns().supplementary += 1;
    C.logActivity(CASE, 'a_c1_night_extra', 'Εργαστήριο', 'Απέκτησες μία συμπληρωματική νύχτα παρατήρησης.');
    return true;
  }

  /* ---------- Μοντέλο του πεδίου (επινοημένο) ---------- */
  var phase = {};
  Object.keys(N.moons).forEach(function (k) { phase[k] = Math.asin(N.moons[k].x0 / N.moons[k].a); });
  var TILT = Math.tan(N.tilt * Math.PI / 180);
  function ptById(id) { return find(N.points, id); }
  /* Θέση στο πλαίσιο του ουρανού (x δεξιά = δύση, y προς τα κάτω = νότος), για προσανατολισμό σωλήνα theta και νύχτα t. */
  function pos(pt, theta, t) {
    if (pt.kind === 'moon') {
      var m = N.moons[pt.body];
      var x = m.a * Math.sin(2 * Math.PI * t / m.period + phase[pt.body]);
      return { x: x, y: x * TILT };
    }
    var ph = (pt.phi + theta) * Math.PI / 180;
    return { x: pt.r * Math.sin(ph), y: -pt.r * Math.cos(ph) };
  }
  function pointsWhere(fn) { return N.points.filter(fn).map(function (p) { return p.id; }); }
  function fmtPos(p) {
    return (p.x < 0 ? 'Α ' : 'Δ ') + Math.abs(Math.round(p.x)) + ' · ' + (p.y < 0 ? 'Β ' : 'Ν ') + Math.abs(Math.round(p.y));
  }

  /* ---------- Σχεδίαση πεδίου (SVG) ---------- */
  function circle(x, y, r, attrs) {
    var a = { cx: x.toFixed(1), cy: y.toFixed(1), r: String(r) };
    Object.keys(attrs || {}).forEach(function (k) { a[k] = attrs[k]; });
    return svg('circle', a);
  }
  function buildField() {
    var el = svg('svg', { viewBox: '-120 -120 240 240', 'class': 'nt-field', role: 'img', focusable: 'false' });
    var defs = svg('defs', {});
    function grad(id, stops, cx, cy, r) {
      var g = svg('radialGradient', { id: id, cx: cx || '50%', cy: cy || '50%', r: r || '50%' });
      stops.forEach(function (s) { g.appendChild(svg('stop', { offset: s[0], 'stop-color': s[1], 'stop-opacity': s[2] == null ? 1 : s[2] })); });
      defs.appendChild(g);
    }
    grad('ntSky', [['0', '#1c2745'], ['1', '#080b16']]);
    grad('ntJup', [['0', '#f6dcae'], ['0.7', '#d9b27c'], ['1', '#a8794a']]);
    grad('ntGlow', [['0', '#fff6d6', 0.9], ['1', '#fff6d6', 0]]);
    grad('ntDiffuse', [['0', '#fff6d6', 0.55], ['0.6', '#fff6d6', 0.28], ['1', '#fff6d6', 0]]);
    el.appendChild(defs);
    el.appendChild(circle(0, 0, 118, { fill: 'url(#ntSky)', stroke: '#3d3326', 'stroke-width': 2 }));
    [['Β', 0, -97], ['Ν', 0, 105], ['Α', -100, 3], ['Δ', 100, 3]].forEach(function (c) {
      var t = svg('text', { x: c[1], y: c[2], 'class': 'nt-compass', 'text-anchor': 'middle' });
      t.textContent = c[0];
      el.appendChild(t);
    });
    [[-96, 0, 96, 0], [0, -96, 0, 96]].forEach(function (l) {
      el.appendChild(svg('line', { x1: l[0], y1: l[1], x2: l[2], y2: l[3], 'class': 'nt-cross' }));
    });
    var dyn = svg('g', {});
    el.appendChild(dyn);

    /* spec: { layers:[{theta,t,shape,labels}], tube, mag, omit:[ids], phantom:[ids], trails:'arc'|'line', alt } */
    function draw(spec) {
      while (dyn.firstChild) { dyn.removeChild(dyn.firstChild); }
      var mag = spec.mag || 8;
      var jr = 4.2 * Math.pow(mag / 8, 0.6);
      dyn.appendChild(circle(0, 0, jr.toFixed(1), { fill: 'url(#ntJup)' }));
      var layers = spec.layers, omit = spec.omit || [];
      var shown = N.points.filter(function (p) { return omit.indexOf(p.id) === -1; });
      if (spec.trails) {
        shown.forEach(function (pt) {
          var ps = layers.map(function (L) { return pos(pt, L.theta, L.t); });
          var moved = ps.some(function (p) { return Math.abs(p.x - ps[0].x) > 1 || Math.abs(p.y - ps[0].y) > 1; });
          if (!moved) { return; }
          var d = 'M' + ps[0].x.toFixed(1) + ' ' + ps[0].y.toFixed(1);
          for (var i = 1; i < ps.length; i++) {
            d += spec.trails === 'arc' && pt.kind === 'ghost'
              ? ' A' + pt.r + ' ' + pt.r + ' 0 0 1 ' + ps[i].x.toFixed(1) + ' ' + ps[i].y.toFixed(1)
              : ' L' + ps[i].x.toFixed(1) + ' ' + ps[i].y.toFixed(1);
          }
          dyn.appendChild(svg('path', { d: d, 'class': 'nt-trail' }));
        });
      }
      (spec.phantom || []).forEach(function (id) {
        var p = pos(ptById(id), 0, 0);
        dyn.appendChild(circle(p.x, p.y, 4.5, { 'class': 'nt-phantom' }));
        var t = svg('text', { x: (p.x + 6).toFixed(1), y: (p.y - 5).toFixed(1), 'class': 'nt-label nt-label-off' });
        t.textContent = id;
        dyn.appendChild(t);
      });
      layers.forEach(function (L) {
        shown.forEach(function (pt) {
          var p = pos(pt, L.theta, L.t);
          var diffuse = pt.kind === 'ghost' && mag > 8;
          var r = pt.kind === 'ghost' ? (mag <= 8 ? 2.6 : (mag <= 20 ? 7.5 : 10.5)) : 2.4;
          if (L.shape === 'ring') {
            dyn.appendChild(circle(p.x, p.y, r + 3.2, { 'class': 'nt-mark-ring' }));
          } else if (L.shape === 'diamond') {
            var s = r + 3.6;
            dyn.appendChild(svg('path', { d: 'M' + p.x.toFixed(1) + ' ' + (p.y - s).toFixed(1) + ' L' + (p.x + s).toFixed(1) + ' ' + p.y.toFixed(1) + ' L' + p.x.toFixed(1) + ' ' + (p.y + s).toFixed(1) + ' L' + (p.x - s).toFixed(1) + ' ' + p.y.toFixed(1) + ' Z', 'class': 'nt-mark-diamond' }));
          } else {
            dyn.appendChild(circle(p.x, p.y, (r * 2.6).toFixed(1), { fill: 'url(#ntGlow)', opacity: diffuse ? 0 : 0.5 }));
            dyn.appendChild(circle(p.x, p.y, r, diffuse ? { fill: 'url(#ntDiffuse)' } : { 'class': 'nt-star' }));
          }
          if (L.labels) {
            var t = svg('text', { x: (p.x + 6).toFixed(1), y: (p.y - 5).toFixed(1), 'class': 'nt-label' });
            t.textContent = pt.id;
            dyn.appendChild(t);
          }
        });
      });
      if (spec.tube != null) {
        var g = svg('g', { transform: 'rotate(' + spec.tube.toFixed(1) + ')' });
        g.appendChild(svg('polygon', { points: '0,-119 -5,-109 5,-109', 'class': 'nt-tube' }));
        dyn.appendChild(g);
      }
      el.setAttribute('aria-label', spec.alt || 'Οπτικό πεδίο του τηλεσκοπίου με τον Δία στο κέντρο. Τα δεδομένα υπάρχουν και σε πίνακα.');
    }
    return { el: el, draw: draw };
  }

  /* Πίνακας δεδομένων (εναλλακτική του σχήματος): θέση κάθε σημείου ως Α/Δ (ανατολικά/δυτικά) και Β/Ν (βόρεια/νότια). */
  function dataTable(layers, labels, colors) {
    var d = h('details', 'nt-data');
    d.appendChild(h('summary', null, 'Δεδομένα σε πίνακα'));
    var table = h('table', 'tw-table nt-table');
    var thead = h('thead'), hr = h('tr');
    ['Σημείο'].concat(labels).forEach(function (t,i) { var th = h('th', null, t); th.scope = 'col'; if(colors&&i>0)th.style.color=colors[i-1]; hr.appendChild(th); });
    thead.appendChild(hr); table.appendChild(thead);
    var tb = h('tbody');
    N.points.forEach(function (pt) {
      var tr = h('tr'); var th = h('th', null, pt.id); th.scope = 'row'; tr.appendChild(th);
      layers.forEach(function (L, i) {
        var td = h('td', null, fmtPos(pos(pt, L.theta, L.t)));
        td.setAttribute('data-label', labels[i]);
        tr.appendChild(td);
      });
      tb.appendChild(tr);
    });
    table.appendChild(tb);
    d.appendChild(table);
    d.appendChild(h('p', 'cx-muted', 'Α = ανατολικά, Δ = δυτικά, Β = βόρεια, Ν = νότια (απόσταση από τον Δία σε μονάδες του σχήματος).'));
    return d;
  }

  /* ---------- Καντράν προσανατολισμού σωλήνα ---------- */
  function buildDial(onTheta) {
    var el = svg('svg', { viewBox: '-14 0 218 190', 'class': 'nt-dial', 'aria-hidden': 'true', focusable: 'false' });
    el.appendChild(circle(95, 95, 74, { 'class': 'nt-dial-ring' }));
    [[0, '0°', 95, 12, 'middle'], [90, '90°', 176, 99, 'start'], [180, '180°', 95, 187, 'middle']].forEach(function (d) {
      var a = d[0] * Math.PI / 180;
      el.appendChild(svg('line', { x1: (95 + 64 * Math.sin(a)).toFixed(1), y1: (95 - 64 * Math.cos(a)).toFixed(1), x2: (95 + 74 * Math.sin(a)).toFixed(1), y2: (95 - 74 * Math.cos(a)).toFixed(1), 'class': 'nt-dial-tick' }));
      var t = svg('text', { x: d[2], y: d[3], 'text-anchor': d[4], 'class': 'nt-dial-label' });
      t.textContent = d[1];
      el.appendChild(t);
    });
    var knob = svg('g', {});
    knob.appendChild(svg('path', { d: UI.gearPath(95, 95, 54, 46, 12), 'class': 'tw-gear-body' }));
    knob.appendChild(svg('line', { x1: 95, y1: 95, x2: 95, y2: 54, 'class': 'tw-gear-spoke' }));
    knob.appendChild(circle(95, 95, 11, { 'class': 'tw-gear-hub' }));
    knob.appendChild(circle(95, 50, 4.5, { 'class': 'tw-gear-notch' }));
    el.appendChild(knob);
    var ref = circle(95, 95, 54, { 'class': 'tw-gear-ref' });
    el.appendChild(ref);
    var theta = 0;
    function set(t, final) {
      theta = Math.max(0, Math.min(180, t));
      knob.setAttribute('transform', 'rotate(' + theta.toFixed(1) + ' 95 95)');
      onTheta(theta, final);
    }
    UI.dragRotate(ref, function (d) { set(theta + d, false); }, function () { set(Math.round(theta / 90) * 90, true); });
    return { el: el, set: set, get: function () { return theta; } };
  }

  /* ---------- Κοινά στοιχεία φορμών ---------- */
  function segRow(name, legend, options) {
    var fs = h('fieldset', 'nt-seg');
    fs.appendChild(h('legend', null, legend));
    options.forEach(function (o) {
      var lab = h('label', 'nt-pill');
      var inp = document.createElement('input');
      inp.type = 'radio'; inp.name = name; inp.value = o.id;
      lab.appendChild(inp);
      lab.appendChild(h('span', null, o.text));
      fs.appendChild(lab);
    });
    return fs;
  }
  function classifyForm(cfg, onSubmit) {
    var form = h('form', 'cx-form nt-classify');
    form.setAttribute('novalidate', '');
    form.appendChild(h('p', null, cfg.prompt));
    N.points.forEach(function (pt) { form.appendChild(segRow('c' + pt.id, 'Σημείο ' + pt.id, cfg.options)); });
    form.appendChild(UI.submitButton(cfg.submit));
    form.addEventListener('change', function () { var e = form.querySelector('.cx-error'); if (e) { e.parentNode.removeChild(e); } });
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var vals = {}, missing = false;
      N.points.forEach(function (pt) { vals[pt.id] = UI.chosen(form, 'c' + pt.id); if (!vals[pt.id]) { missing = true; } });
      if (missing) { UI.error(form, 'Διάλεξε μία επιλογή για κάθε σημείο. Υπάρχει και η επιλογή «Δεν είμαι σίγουρος».'); return; }
      onSubmit(vals);
    });
    return form;
  }
  function groupsText(cfg, vals) {
    return cfg.options.map(function (o) {
      var ids = N.points.filter(function (p) { return vals[p.id] === o.id; }).map(function (p) { return p.id; });
      return o.group + ': ' + (ids.length ? listIds(ids) : '—');
    }).join('· ');
  }
  function feedbackBlock(cfg, sess) {
    var box = h('div', 'nt-feedback');
    box.appendChild(h('h4', 'cx-sub', 'Η ταξινόμησή σου και οι καταγραφές'));
    var ul = h('ul', 'nt-fb');
    N.points.forEach(function (pt) {
      var mine = sess.classification[pt.id], truth = cfg.truth(pt, sess);
      var mo = find(cfg.options, mine), to = find(cfg.options, truth);
      var txt;
      if (mine === truth) { txt = '✔ ' + mo.text + ' (συμφωνεί με τις καταγραφές)'; }
      else if (mine === 'unsure') { txt = 'Δεν ήσουν σίγουρος· στις καταγραφές: ' + to.text; }
      else { txt = '✖ ' + mo.text + ' · στις καταγραφές: ' + to.text; }
      ul.appendChild(h('li', null, 'Σημείο ' + pt.id + ': ' + txt));
    });
    box.appendChild(ul);
    return box;
  }

  /* ---------- Ρυθμίσεις ανά δραστηριότητα που ταξινομεί σημεία ---------- */
  var UNSURE = { id: 'unsure', text: 'Δεν είμαι σίγουρος', group: 'αβέβαια' };
  var CFG = {
    rotation: {
      obsId: 'o_rotation', head: function () { return 'Περιστροφή σωλήνα (0°, 90°, 180°)'; },
      prompt: 'Στο κοινό πλαίσιο αναφοράς, τι έκανε κάθε σημείο όταν στράφηκε ο σωλήνας;', submit: 'Κατάγραψε την ταξινόμηση',
      options: [{ id: 'fixed', text: 'Έμεινε στη θέση του', group: 'μένουν στη θέση τους' }, { id: 'follows', text: 'Ακολούθησε τον σωλήνα', group: 'ακολουθούν τον σωλήνα' }, UNSURE],
      truth: function (pt) { return pt.kind === 'moon' ? 'fixed' : 'follows'; },
      facts: function () { return 'Στο κοινό πλαίσιο αναφοράς, τα σημεία ' + listIds(pointsWhere(function (p) { return p.kind === 'ghost'; })) + ' άλλαξαν θέση μαζί με τον σωλήνα· τα ' + listIds(pointsWhere(function (p) { return p.kind === 'moon'; })) + ' έμειναν στη θέση τους.'; }
    },
    nights: {
      obsId: 'o_nights', head: function () { return 'Σύγκριση δύο νυχτών (προσανατολισμός 0°)'; },
      prompt: 'Σε σχέση με τον Δία, τι έκανε κάθε σημείο από τη μία νύχτα στην άλλη;', submit: 'Κατάγραψε την ταξινόμηση',
      options: [{ id: 'moves', text: 'Άλλαξε θέση', group: 'αλλάζουν θέση' }, { id: 'stays', text: 'Έμεινε στην ίδια θέση', group: 'μένουν στην ίδια θέση' }, UNSURE],
      truth: function (pt) { return pt.kind === 'moon' ? 'moves' : 'stays'; },
      facts: function () { return 'Σε σχέση με τον Δία, τα σημεία ' + listIds(pointsWhere(function (p) { return p.kind === 'moon'; })) + ' άλλαξαν θέση από τη μία νύχτα στην άλλη· τα ' + listIds(pointsWhere(function (p) { return p.kind === 'ghost'; })) + ' έμειναν στην ίδια θέση.'; }
    },
    lens: {
      obsId: 'o_lens', head: function (s) { return 'Φακός ματιού ' + find(N.lenses, s.lens).text; },
      prompt: 'Με αυτόν τον φακό, πώς εμφανίζεται κάθε σημείο;', submit: 'Κατάγραψε την ταξινόμηση',
      options: [{ id: 'point', text: 'Παραμένει σημειακό', group: 'παραμένουν σημειακά' }, { id: 'disk', text: 'Γίνεται διάχυτος δίσκος', group: 'γίνονται διάχυτοι δίσκοι' }, UNSURE],
      truth: function (pt, s) { return pt.kind === 'ghost' && find(N.lenses, s.lens).mag > 8 ? 'disk' : 'point'; },
      facts: function (s) {
        var L = find(N.lenses, s.lens);
        if (L.mag <= 8) { return 'Με φακό ' + L.text + ' κανένα σημείο δεν διέφερε αισθητά στην εμφάνιση από τα άλλα.'; }
        return 'Με φακό ' + L.text + ', τα σημεία ' + listIds(pointsWhere(function (p) { return p.kind === 'ghost'; })) + ' εμφανίστηκαν ως διάχυτοι δίσκοι· τα ' + listIds(pointsWhere(function (p) { return p.kind === 'moon'; })) + ' έμειναν σημειακά.';
      }
    }
  };

  function flashTo(node) { pendingFocus = node; }
  function rerender() { Engine.show(); }

  /* Ολοκλήρωση ταξινομικής δραστηριότητας: Journal + τεκμήριο (με το συγκεκριμένο αποτέλεσμα) + ολοκλήρωση. */
  function finishClassified(id, vals) {
    var cfg = CFG[id], sess = session(id), def = actDef(id);
    sess.classification = vals;
    sess.done = true;
    var facts = cfg.facts(sess);
    C.recordEntry(CASE, 'observations', cfg.head(sess) + '. ' + facts + ' Η ταξινόμησή σου: ' + groupsText(cfg, vals) + '.', cfg.obsId);
    C.collect(def.evidence, facts);
  }

  function legendLine(items) {
    var p = h('p', 'cx-muted nt-legend');
    p.textContent = items.join('   ');
    return p;
  }

  /* ---------- Δραστηριότητα: περιστροφή σωλήνα ---------- */
  var THETAS = [0, 90, 180];
  function renderRotation(sess) {
    var box = h('div', 'nt-body');
    var snaps = sess.snaps || (sess.snaps = []);
    var shapes = { 0: 'dot', 90: 'ring', 180: 'diamond' };
    var names = { 0: '● στις 0°', 90: '○ στις 90°', 180: '◇ στις 180°' };

    if (sess.done || snaps.length >= 3) {
      var layers = THETAS.map(function (th) { return { theta: th, t: 0, shape: shapes[th], labels: th === 0 }; });
      var f = buildField();
      f.draw({ layers: layers, trails: 'arc', alt: 'Συγκριτικό πεδίο: οι τρεις καταγραφές (0°, 90°, 180°) σχεδιασμένες πάνω στο ίδιο πλαίσιο αναφοράς. Τα δεδομένα υπάρχουν και σε πίνακα.' });
      box.appendChild(h('div', 'nt-field-wrap')).appendChild(f.el);
      var legend=h('p','nt-legend ec-rotation-legend','Κοινό πλαίσιο αναφοράς (Β πάνω, Α αριστερά): ');
      var colors=['#fff6d6','#9fc6ff','#ffb27a'];
      THETAS.forEach(function(th,i){var marker=h('span',null,names[th]);marker.style.color=colors[i];legend.appendChild(marker);});
      box.appendChild(legend);
      box.appendChild(dataTable(layers, ['0°', '90°', '180°'],colors));
      if (!sess.done) {
        box.appendChild(h('p', null, 'Οι τρεις καταγραφές έχουν μπει στο ίδιο πλαίσιο. Σύγκρινέ τες και ταξινόμησε κάθε σημείο.'));
        box.appendChild(classifyForm(CFG.rotation, function (vals) { finishClassified('rotation', vals); rerender(); }));
      } else {
        box.appendChild(feedbackBlock(CFG.rotation, sess));
        box.appendChild(h('p', 'cx-muted', 'Τι δείχνει και τι όχι: ' + C.catalog.evidence.ev_c1_rotation.limits));
      }
      return box;
    }

    /* Λήψη στιγμιοτύπων */
    box.appendChild(h('p', null, 'Στρέψε τον σωλήνα στις τρεις θέσεις και κατάγραψε ένα στιγμιότυπο σε κάθε μία. Το πεδίο σχεδιάζεται πάντα στο ίδιο πλαίσιο αναφοράς: βορράς πάνω, ανατολή αριστερά.'));
    var stage = h('div', 'tw-stage');
    var f2 = buildField();
    stage.appendChild(h('div', 'nt-field-wrap')).appendChild(f2.el);
    var side = h('div', 'tw-controls');
    var status = h('p', 'tw-status');
    var snapBtn = h('button', 'cx-submit', 'Καταγραφή στιγμιοτύπου');
    snapBtn.type = 'button';
    var radios = h('fieldset', 'cx-fieldset nt-theta');
    radios.appendChild(h('legend', null, 'Προσανατολισμός σωλήνα'));
    var dial;
    function refresh(theta, final) {
      view.theta = theta;
      f2.draw({ layers: [{ theta: theta, t: 0, shape: 'dot', labels: true }], tube: theta });
      var at = THETAS.indexOf(Math.round(theta)) !== -1 && Math.abs(theta - Math.round(theta)) < 0.01;
      snapBtn.disabled = !at || snaps.indexOf(Math.round(theta)) !== -1;
      snapBtn.textContent = at ? (snaps.indexOf(Math.round(theta)) !== -1 ? 'Στιγμιότυπο ' + Math.round(theta) + '° καταγράφηκε' : 'Καταγραφή στιγμιοτύπου στις ' + Math.round(theta) + '°') : 'Στρίψε μέχρι μια από τις θέσεις 0°, 90°, 180°';
      THETAS.forEach(function (th) { var r = radios.querySelector('input[value="' + th + '"]'); if (r) { r.checked = at && Math.round(theta) === th; } });
    }
    dial = buildDial(refresh);
    side.appendChild(dial.el);
    THETAS.forEach(function (th) {
      var lab = h('label', 'cx-option');
      var inp = document.createElement('input');
      inp.type = 'radio'; inp.name = 'nt-theta'; inp.value = String(th);
      inp.addEventListener('change', function () { dial.set(th, true); });
      lab.appendChild(inp); lab.appendChild(h('span', null, th + '°'));
      radios.appendChild(lab);
    });
    side.appendChild(radios);
    side.appendChild(snapBtn);
    status.setAttribute('aria-live', 'polite');
    function updateStatus() { status.textContent = 'Στιγμιότυπα: ' + THETAS.map(function (th) { return (snaps.indexOf(th) !== -1 ? '✔ ' : '☐ ') + th + '°'; }).join('  '); }
    updateStatus();
    side.appendChild(status);
    snapBtn.addEventListener('click', function () {
      var th = Math.round(view.theta);
      if (snaps.indexOf(th) !== -1) { return; }
      snaps.push(th);
      updateStatus();
      if (snaps.length >= 3) { rerender(); } else { refresh(view.theta, true); }
    });
    stage.appendChild(side);
    box.appendChild(stage);
    dial.set(THETAS.indexOf(view.theta) !== -1 ? view.theta : 0, true);
    return box;
  }

  /* ---------- Δραστηριότητα: δεύτερη νύχτα ---------- */
  function renderNights(sess) {
    var box = h('div', 'nt-body');
    var layers = [{ theta: 0, t: 0, shape: 'dot', labels: false }, { theta: 0, t: 1, shape: 'ring', labels: true }];
    var f = buildField();
    f.draw({ layers: layers, trails: 'line', alt: 'Συγκριτικό πεδίο δύο νυχτών στο ίδιο πλαίσιο αναφοράς (προσανατολισμός σωλήνα 0°). Τα δεδομένα υπάρχουν και σε πίνακα.' });
    box.appendChild(h('p', null, 'Δύο διαδοχικές νύχτες, με τον σωλήνα στις 0°. Το πεδίο σχεδιάζεται στο ίδιο πλαίσιο αναφοράς: βορράς πάνω, ανατολή αριστερά.'));
    box.appendChild(h('div', 'nt-field-wrap')).appendChild(f.el);
    var legend=h('p','nt-legend ep-nights');
    legend.appendChild(h('span',null,'● πρώτη νύχτα'));
    legend.appendChild(h('span',null,'○ δεύτερη νύχτα'));
    box.appendChild(legend);
    box.appendChild(dataTable(layers, ['Νύχτα 1', 'Νύχτα 2']));
    if (!sess.done) {
      box.appendChild(classifyForm(CFG.nights, function (vals) { finishClassified('nights', vals); rerender(); }));
    } else {
      box.appendChild(feedbackBlock(CFG.nights, sess));
      box.appendChild(h('p', 'cx-muted', 'Τι δείχνει και τι όχι: ' + C.catalog.evidence.ev_c1_nights.limits));
    }
    return box;
  }

  /* ---------- Δραστηριότητα: ισχυρότερος φακός ---------- */
  function renderLens(sess) {
    var box = h('div', 'nt-body');
    if (!sess.lens) {
      box.appendChild(h('p', null, 'Διάλεξε φακό ματιού και βάλε τον στον σωλήνα: σύρε τον από τη λαβή ⠿ πάνω στον σωλήνα ή επίλεξέ τον και πάτησε «Τοποθέτηση». Η επιλογή δεν αλλάζει αφού τοποθετηθεί.'));
      var row = h('div', 'nt-lenses');
      var tube = h('div', 'nt-tube-slot', 'Σωλήνας: κενή υποδοχή φακού ματιού');
      tube.setAttribute('data-drop', 'tube');
      var placeBtn = h('button', 'cx-submit', 'Τοποθέτηση στον σωλήνα');
      placeBtn.type = 'button'; placeBtn.hidden = true;
      function put(id) { sess.lens = id; view.lensSel = null; rerender(); }
      N.lenses.forEach(function (L) {
        var tok = h('div', 'nt-lens-tok');
        var grip = h('button', 'nt-grip', '⠿'); grip.type = 'button'; grip.setAttribute('aria-label', 'Σύρε τον φακό ' + L.text + ' στον σωλήνα');
        var pick = h('button', 'nt-pick', 'Φακός ' + L.text); pick.type = 'button';
        pick.setAttribute('aria-pressed', view.lensSel === L.id ? 'true' : 'false');
        pick.addEventListener('click', function () {
          view.lensSel = L.id;
          row.querySelectorAll('.nt-pick').forEach(function (b) { b.setAttribute('aria-pressed', b === pick ? 'true' : 'false'); });
          placeBtn.hidden = false; placeBtn.textContent = 'Τοποθέτηση του φακού ' + L.text + ' στον σωλήνα';
        });
        tok.appendChild(grip); tok.appendChild(pick);
        UI.dragToken(grip, { source: tok, canDrop: function (t) { return t === tube; }, onDrop: function () { put(L.id); } });
        row.appendChild(tok);
      });
      placeBtn.addEventListener('click', function () { if (view.lensSel) { put(view.lensSel); } });
      if (view.lensSel) { placeBtn.hidden = false; placeBtn.textContent = 'Τοποθέτηση του φακού ' + find(N.lenses, view.lensSel).text + ' στον σωλήνα'; }
      box.appendChild(row);
      box.appendChild(tube);
      box.appendChild(placeBtn);
      return box;
    }
    var L = find(N.lenses, sess.lens);
    var layers = [{ theta: 0, t: 0, shape: 'dot', labels: true }];
    var f = buildField();
    f.draw({ layers: layers, mag: L.mag, alt: 'Πεδίο με φακό ματιού ' + L.text + ', προσανατολισμός σωλήνα 0°. Τα δεδομένα υπάρχουν και σε πίνακα.' });
    box.appendChild(h('p', null, 'Φακός ' + L.text + ' στον σωλήνα. Δες πώς εμφανίζεται κάθε σημείο.'));
    box.appendChild(h('div', 'nt-field-wrap')).appendChild(f.el);
    box.appendChild(dataTable(layers, ['Θέση']));
    if (!sess.done) {
      box.appendChild(classifyForm(CFG.lens, function (vals) { finishClassified('lens', vals); rerender(); }));
    } else {
      box.appendChild(feedbackBlock(CFG.lens, sess));
      box.appendChild(h('p', 'cx-muted', 'Τι δείχνει και τι όχι: ' + C.catalog.evidence.ev_c1_lens.limits));
    }
    return box;
  }

  /* ---------- Δραστηριότητα: δεύτερος παρατηρητής (σφραγισμένη καταγραφή) ---------- */
  function renderObserver(sess) {
    var box = h('div', 'nt-body');
    if (!sess.prediction) {
      box.appendChild(h('p', null, 'Ο δεύτερος παρατηρητής κοιτά το ίδιο πεδίο με άλλο τηλεσκόπιο και έχει ήδη σφραγίσει την καταγραφή του. Πριν ανοίξει, δήλωσε τι περιμένεις να έχει σημειώσει.'));
      var form = h('form', 'cx-form');
      form.setAttribute('novalidate', '');
      form.appendChild(UI.radioGroup('op', 'Πόσα από τα έξι σημεία περιμένεις να καταγράψει ο δεύτερος παρατηρητής;', N.observerPredictions, ''));
      form.appendChild(h('p', 'tw-sealed-closed', '🔒 Καταγραφή δεύτερου παρατηρητή: κλειστή'));
      form.appendChild(UI.submitButton('Κλείδωσε την πρόβλεψη και άνοιξε τη σφραγίδα'));
      form.addEventListener('submit', function (ev) {
        ev.preventDefault();
        var c = UI.chosen(form, 'op');
        if (!c) { UI.error(form, 'Επίλεξε μία από τις επιλογές.'); return; }
        sess.prediction = c;
        sess.done = true;
        var ghosts = pointsWhere(function (p) { return p.kind === 'ghost'; }), moons = pointsWhere(function (p) { return p.kind === 'moon'; });
        var facts = 'Ο δεύτερος παρατηρητής κατέγραψε τα σημεία ' + listIds(moons) + ', στις ίδιες θέσεις με τη δική σου καταγραφή. Δεν κατέγραψε τα ' + listIds(ghosts) + '.';
        C.recordEntry(CASE, 'observations', 'Δεύτερος παρατηρητής (άλλο τηλεσκόπιο). Η πρόβλεψή σου: «' + find(N.observerPredictions, c).text.replace(/\.$/, '') + '». ' + facts, 'o_observer');
        C.collect('ev_c1_observer', facts);
        rerender();
      });
      box.appendChild(form);
      return box;
    }
    var ghosts = pointsWhere(function (p) { return p.kind === 'ghost'; });
    var layers = [{ theta: 0, t: 0, shape: 'dot', labels: true }];
    var f = buildField();
    f.draw({ layers: layers, omit: ghosts, phantom: ghosts, alt: 'Καταγραφή του δεύτερου παρατηρητή: τέσσερα σημεία στο πεδίο. Τα σημεία ' + listIds(ghosts) + ' δεν καταγράφηκαν και σημειώνονται με διακεκομμένο κύκλο.' });
    box.appendChild(h('h4', 'cx-sub', 'Η σφραγισμένη καταγραφή άνοιξε'));
    box.appendChild(h('div', 'nt-field-wrap')).appendChild(f.el);
    box.appendChild(legendLine(['● καταγράφηκε από τον δεύτερο παρατηρητή', '◌ δεν καταγράφηκε']));
    var table = h('table', 'tw-table nt-table');
    var thead = h('thead'), hr = h('tr');
    ['Σημείο', 'Δικό σου τηλεσκόπιο', 'Δεύτερος παρατηρητής'].forEach(function (t) { var th = h('th', null, t); th.scope = 'col'; hr.appendChild(th); });
    thead.appendChild(hr); table.appendChild(thead);
    var tb = h('tbody');
    N.points.forEach(function (pt) {
      var tr = h('tr'); var th = h('th', null, pt.id); th.scope = 'row'; tr.appendChild(th);
      var a = h('td', null, 'καταγράφηκε'); a.setAttribute('data-label', 'Δικό σου τηλεσκόπιο');
      var b = h('td', null, pt.kind === 'ghost' ? 'δεν καταγράφηκε' : 'καταγράφηκε'); b.setAttribute('data-label', 'Δεύτερος παρατηρητής');
      tr.appendChild(a); tr.appendChild(b); tb.appendChild(tr);
    });
    table.appendChild(tb);
    box.appendChild(table);
    box.appendChild(h('p', 'cx-comparison', 'Η πρόβλεψή σου: «' + find(N.observerPredictions, sess.prediction).text.replace(/\.$/, '') + '». Ο δεύτερος παρατηρητής κατέγραψε τέσσερα σημεία.'));
    box.appendChild(h('p', 'cx-muted', 'Τι δείχνει και τι όχι: ' + C.catalog.evidence.ev_c1_observer.limits));
    return box;
  }

  var RENDER = { rotation: renderRotation, nights: renderNights, lens: renderLens, observer: renderObserver };

  /* ---------- Κεντρική οθόνη: νύχτες και κάρτες δραστηριοτήτων ---------- */
  function renderHub(root) {
    var n = ns();
    root.appendChild(h('p', 'cx-mystery', 'Ο ουρανός είναι καθαρός. Μπορείς να πραγματοποιήσεις τις διαθέσιμες δοκιμές με όποια σειρά επιλέξεις.'));
    var st = h('p', 'tw-status', 'Διαθέσιμες δοκιμές: ' + left() + ' από ' + total());
    st.setAttribute('role', 'status');
    root.appendChild(st);

    var slots = h('ol', 'nt-slots');
    for (var i = 0; i < total(); i++) {
      var li = h('li', 'nt-slot');
      var used = n.used[i];
      li.setAttribute('data-n', String(i + 1));
      if (used) {
        li.appendChild(h('strong', null, 'Νύχτα ' + (i + 1) + ': '));
        li.appendChild(document.createTextNode(actDef(used).icon + ' ' + actDef(used).title));
      } else {
        li.appendChild(h('strong', null, 'Νύχτα ' + (i + 1) + ': '));
        li.appendChild(document.createTextNode('ελεύθερη'));
        if (i === n.used.length) { li.setAttribute('data-drop', 'night'); li.classList.add('nt-slot-next'); }
      }
      slots.appendChild(li);
    }
    root.appendChild(slots);

    var placeBtn = h('button', 'cx-submit', 'Τοποθέτηση');
    placeBtn.type = 'button'; placeBtn.hidden = true;
    function choose(id) { if (place(id)) { view.open = id; view.selected = null; rerender(); } }
    function selectCard(def, pick) {
      view.selected = def.id;
      root.querySelectorAll('.nt-pick').forEach(function (b) { b.setAttribute('aria-pressed', b === pick ? 'true' : 'false'); });
      placeBtn.hidden = false;
      placeBtn.textContent = 'Τοποθέτηση στη Νύχτα ' + (n.used.length + 1) + ': ' + def.title;
    }
    var cards = h('div', 'nt-cards');
    N.activities.forEach(function (def) {
      var card = h('div', 'nt-card');
      var s = session(def.id);
      card.appendChild(h('div', 'nt-card-title', def.icon + ' ' + def.title));
      card.appendChild(h('p', 'cx-muted', def.blurb));
      if (isUsed(def.id)) {
        card.classList.add('nt-card-used');
        card.appendChild(h('p', null, (s && s.done ? '✔ Ολοκληρώθηκε' : '⏳ Σε εξέλιξη') + ' (Νύχτα ' + (n.used.indexOf(def.id) + 1) + ')'));
        var open = h('button', 'cx-submit', s && s.done ? 'Δες το αποτέλεσμα' : 'Συνέχισε');
        open.type = 'button';
        open.addEventListener('click', function () { view.open = def.id; rerender(); });
        card.appendChild(open);
      } else if (left() > 0) {
        var head = h('div', 'nt-card-actions');
        var grip = h('button', 'nt-grip', '⠿'); grip.type = 'button'; grip.setAttribute('aria-label', 'Σύρε την κάρτα «' + def.title + '» σε ελεύθερη νύχτα');
        var pick = h('button', 'nt-pick', 'Επιλογή'); pick.type = 'button';
        pick.setAttribute('aria-pressed', view.selected === def.id ? 'true' : 'false');
        pick.addEventListener('click', function () { selectCard(def, pick); });
        head.appendChild(grip); head.appendChild(pick);
        card.appendChild(head);
        UI.dragToken(grip, {
          source: card,
          canDrop: function (t) { return t.getAttribute('data-drop') === 'night'; },
          onDrop: function () { choose(def.id); }
        });
      } else {
        card.classList.add('nt-card-locked');
        card.appendChild(h('p', 'cx-muted', 'Δεν υπάρχουν άλλες νέες δοκιμές.'));
      }
      cards.appendChild(card);
    });
    root.appendChild(cards);
    placeBtn.addEventListener('click', function () { if (view.selected) { choose(view.selected); } });
    if (view.selected && !isUsed(view.selected) && left() > 0) {
      var sd = actDef(view.selected);
      placeBtn.hidden = false;
      placeBtn.textContent = 'Τοποθέτηση στη Νύχτα ' + (n.used.length + 1) + ': ' + sd.title;
    }
    root.appendChild(placeBtn);
    if (!appendCompletion(root) && left() <= 0) {
      root.appendChild(h('p', 'cx-muted', 'Έχεις ανοίξει όλες τις διαθέσιμες δοκιμές. Όσες βρίσκονται σε εξέλιξη μπορούν να συνεχιστούν.'));
    }
  }
  function appendCompletion(root){
    if(!N.activities.every(function(def){return C.hasEvidence(def.evidence);}))return false;
    var done=h('div','ec-insight ec-night-completion');done.setAttribute('role','status');
    done.appendChild(h('strong',null,'Οι νυχτερινές δοκιμές ολοκληρώθηκαν.'));
    done.appendChild(h('p',null,'Οι καταγραφές σου βρίσκονται στον Φάκελο Υπόθεσης. Μπορείς να τις επανεξετάσεις ή να επιστρέψεις στο τραπέζι.'));
    var folder=h('button','cx-submit','Άνοιξε τον Φάκελο');folder.type='button';folder.onclick=function(){C.openPanel('folder');};done.appendChild(folder);
    var back=h('button','cx-submit','Επιστροφή στο τραπέζι');back.type='button';back.onclick=function(){Engine.play('Case1_Table');};done.appendChild(back);
    root.appendChild(done);return true;
  }

  function render() {
    var root = h('div', 'cx-workbench nt-wrap');
    if (view.open && isUsed(view.open)) {
      var def = actDef(view.open);
      var back = h('button', 'cx-submit', '← Πίσω στις νύχτες');
      back.type = 'button';
      back.addEventListener('click', function () { view.open = null; rerender(); });
      root.appendChild(back);
      var title = h('h3', 'cx-sub', def.icon + ' ' + def.title);
      title.tabIndex = -1;
      root.appendChild(title);
      flashTo(title);
      root.appendChild(RENDER[view.open](session(view.open)));
      if(C.hasEvidence(def.evidence))root.appendChild(C.evidenceButton(def.evidence));
      appendCompletion(root);
      if(setup.Discovery.modelOpen()&&!setup.Discovery.modelSeen())root.appendChild(h("p","cx-muted","Οι καταγραφές επιτρέπουν πλέον να εξεταστεί και η σχέση των μεταβολών τους. Στο τραπέζι υπάρχει το Tabula Motus."));
      return root;
    }
    renderHub(root);
    return root;
  }

  // Temporal comparison of two nights. It precedes the Tabula Motus station (8f), which replaced the former Medici board.
  function renderTemporal(){
    var root=h('div','cx-workbench nt-wrap');
    if(!isUsed('nights')){if(!place('nights')){root.appendChild(h('p',null,'Δεν υπάρχει διαθέσιμη καταγραφή.'));return root;}}
    root.appendChild(renderNights(session('nights')));return root;
  }
  function ensureRecorded(){
    N.activities.forEach(function(def){
      if(C.hasEvidence(def.evidence))return;
      var s=session(def.id);if(!s||!s.done||!isUsed(def.id))return;
      var cfg=CFG[def.id], obsId=cfg?cfg.obsId:'o_observer';
      if(cfg && (!s.classification||!N.points.every(function(p){return !!find(cfg.options,s.classification[p.id]);}) || (def.id==='lens'&&!find(N.lenses,s.lens))))return;
      if(!cfg&&!find(N.observerPredictions,s.prediction))return;
      var ob=C.latest(CASE,'observations',obsId);
      var facts=cfg?cfg.facts(s):'Ο δεύτερος παρατηρητής κατέγραψε τα σημεία '+listIds(pointsWhere(function(p){return p.kind==='moon';}))+' στις ίδιες θέσεις. Δεν κατέγραψε τα '+listIds(pointsWhere(function(p){return p.kind==='ghost';}))+'.';
      if(!ob)C.recordEntry(CASE,'observations',facts,obsId);
      C.collect(def.evidence,facts);
    });
  }
  return {
    render: render, renderTemporal:renderTemporal, place: place, grantSupplementary: grantSupplementary, ensureRecorded:ensureRecorded,
    nightsLeft: left, nightsTotal: total,
    usedActivities: function () { return ns().used.slice(); },
    pos: pos,
    reset: function () { view.open = null; view.selected = null; view.theta = 0; view.lensSel = null; },
    takePendingFocus: function () { var f = pendingFocus; pendingFocus = null; return f; }
  };
}());

/* <<c1night>>: σχεδιάζει το νυχτερινό εργαστήριο. */
Macro.add('c1night', {
  handler: function () {
    this.output.appendChild(setup.Night.render());
    setTimeout(function () { var f = setup.Night.takePendingFocus(); if (f) { f.focus(); } }, 0);
  }
});
jQuery(document).on(':passagestart', function (ev) {
  if (ev.passage && ev.passage.name !== 'Case1_Night') { setup.Night.reset(); }
});

Macro.add("c1temporal",{handler:function(){this.output.appendChild(setup.Night.renderTemporal());}});
