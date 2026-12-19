/* === Φάκελος Ι: Έγγραφα του Γραφείου (Increment 3c) ===
   - Επιστολή του Cremonini: σφραγισμένη με κερί. Ο παίκτης στρίβει τη σφραγίδα (σύρσιμο, δεξιόστροφα) ή πατά κουμπί.
     Το σπάσιμο δίνει το τεκμήριο ev_c1_letter και μία εγγραφή στο Activity Log (a_c1_letter_open, μοναδική).
   - Σημειωματάριο: ανοίγει κατευθείαν και δίνει το τεκμήριο ev_c1_notes.
   - Και στα δύο, ο παίκτης διαλέγει ποιες φράσεις θα καρφιτσώσει στον Φάκελο (όριο: catalog.cases.case1.pinLimit).
     Δεν υπάρχουν «σωστές» φράσεις. Τα κείμενα βρίσκονται στο catalog (documents), όχι εδώ.
   - Όλα τα κείμενα μπαίνουν ως text nodes. Το βουλοκέρι έχει πάντα εναλλακτική με κουμπί. */
setup.Docs = (function () {
  'use strict';
  var C = setup.Codex, UI = setup.UI, h = UI.h, svg = UI.svg;
  var CASE = 'case1';
  var D = C.catalog.cases.case1.documents;
  var SEAL = { x: 210, y: 128, R: 34 };
  var BREAK_AT = 70; /* μοίρες δεξιόστροφης στροφής που σπάνε το κερί */

  function reduced() { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
  function clear(node) { while (node.firstChild) { node.removeChild(node.firstChild); } }
  function shortText(t) {
    var w = String(t).split(/\s+/);
    return w.slice(0, 8).join(' ') + (w.length > 8 ? '…' : '');
  }
  function goButton(label, passage) {
    var b = h('button', 'dc-go', label);
    b.type = 'button';
    b.addEventListener('click', function () { Engine.play(passage); });
    return b;
  }

  /* ---------- Σφραγίδα: γεωμετρία ---------- */
  function rho(th) { return SEAL.R + 2.2 * Math.sin(5 * th) + 1.4 * Math.sin(9 * th + 1); }
  function pt(th) { var r = rho(th); return [SEAL.x + r * Math.sin(th), SEAL.y - r * Math.cos(th)]; }
  function fmt(p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }
  var ZIG = [[SEAL.x + 4, SEAL.y - SEAL.R * 0.5], [SEAL.x - 5, SEAL.y], [SEAL.x + 4, SEAL.y + SEAL.R * 0.5]]; /* ρωγμή, από πάνω προς τα κάτω */
  function halfPath(side) {
    var N = 18, pts = [], i;
    if (side === 'r') {
      for (i = 0; i <= N; i++) { pts.push(pt(Math.PI * i / N)); }
      return 'M' + pts.map(fmt).join(' L') + ' L' + ZIG.slice().reverse().map(fmt).join(' L') + ' Z';
    }
    for (i = 0; i <= N; i++) { pts.push(pt(Math.PI + Math.PI * i / N)); }
    return 'M' + pts.map(fmt).join(' L') + ' L' + ZIG.map(fmt).join(' L') + ' Z';
  }
  function crackPath() { return 'M' + fmt(pt(0)) + ' L' + ZIG.map(fmt).join(' L') + ' L' + fmt(pt(Math.PI)); }

  function sealedArt() {
    var el = svg('svg', { viewBox: '0 0 420 260', 'class': 'dc-letter-art', role: 'img', focusable: 'false',
      'aria-label': 'Σφραγισμένη επιστολή. Στη σφραγίδα από κόκκινο κερί υπάρχει το γράμμα C.' });
    el.appendChild(svg('rect', { x: 20, y: 20, width: 380, height: 220, rx: 6, 'class': 'dc-paper-bg' }));
    el.appendChild(svg('polygon', { points: '20,20 400,20 210,140', 'class': 'dc-flap' }));
    el.appendChild(svg('path', { d: 'M20 240 L210 128 L400 240', 'class': 'dc-fold' }));
    [[120, 195, 300, 195], [150, 215, 270, 215]].forEach(function (l) {
      el.appendChild(svg('line', { x1: l[0], y1: l[1], x2: l[2], y2: l[3], 'class': 'dc-ink' }));
    });
    var body = svg('g', { 'class': 'dc-seal-body' });
    body.appendChild(svg('path', { d: halfPath('l'), 'class': 'dc-wax dc-half dc-half-l' }));
    body.appendChild(svg('path', { d: halfPath('r'), 'class': 'dc-wax dc-half dc-half-r' }));
    body.appendChild(svg('circle', { cx: SEAL.x, cy: SEAL.y, r: 22, 'class': 'dc-wax-ring' }));
    var mark = svg('text', { x: SEAL.x, y: SEAL.y + 8, 'text-anchor': 'middle', 'class': 'dc-wax-mark' });
    mark.textContent = 'C';
    body.appendChild(mark);
    el.appendChild(body);
    var crack = svg('path', { d: crackPath(), 'class': 'dc-crack' });
    el.appendChild(crack);
    var hit = svg('circle', { cx: SEAL.x, cy: SEAL.y, r: 42, 'class': 'dc-seal-hit' });
    el.appendChild(hit);
    return { el: el, body: body, crack: crack, hit: hit };
  }

  /* ---------- Σφραγισμένη όψη ---------- */
  function renderSealed(stage, onBroken) {
    stage.appendChild(h('p', 'dc-intro', 'Στο γραφείο σε περιμένει μια επιστολή από την Πάδοβα, κλεισμένη με κόκκινο κερί. Την έστειλε ο Cesare Cremonini, καθηγητής Φυσικής Φιλοσοφίας.'));
    stage.appendChild(h('p', 'dc-intro', 'Για να τη διαβάσεις, σπάσε το βουλοκέρι: σύρε τη σφραγίδα κυκλικά, δεξιόστροφα, ή πάτησε το κουμπί.'));
    var art = sealedArt();
    var wrap = h('div', 'dc-sealed-art');
    wrap.appendChild(art.el);
    stage.appendChild(wrap);
    var status = h('p', 'dc-msg');
    status.setAttribute('role', 'status');
    var actions = h('div', 'dc-actions');
    var btn = h('button', 'dc-go', 'Σπάσε το βουλοκέρι');
    btn.type = 'button';
    actions.appendChild(btn);
    actions.appendChild(goButton('← Πίσω στο Γραφείο', 'Case1_Desk'));
    stage.appendChild(actions);
    stage.appendChild(status);

    var acc = 0, broken = false;
    function twist(a) {
      art.body.setAttribute('transform', 'rotate(' + (a * 0.5).toFixed(1) + ' ' + SEAL.x + ' ' + SEAL.y + ')');
      art.crack.style.opacity = a > 0 ? Math.min(1, a / BREAK_AT).toFixed(2) : '';
    }
    function doBreak() {
      if (broken) { return; }
      broken = true;
      C.logActivity(CASE, 'a_c1_letter_open', 'Γραφείο', 'Έσπασες το βουλοκέρι της επιστολής του Cremonini.');
      C.collect('ev_c1_letter');
      art.body.setAttribute('transform', '');
      art.crack.style.opacity = '';
      art.el.classList.add('dc-broken');
      btn.disabled = true;
      status.textContent = 'Το βουλοκέρι έσπασε. Η επιστολή ανοίγει.';
      setTimeout(onBroken, reduced() ? 0 : 800);
    }
    UI.dragRotate(art.hit, function (d) {
      if (broken) { return; }
      acc = Math.max(0, Math.min(BREAK_AT, acc + d));
      twist(acc);
      if (acc >= BREAK_AT) { doBreak(); }
    }, function () { if (!broken) { acc = 0; twist(0); } });
    btn.addEventListener('click', doBreak);
  }

  /* ---------- Ανοιχτή όψη (κείμενο με καρφίτσωμα) ---------- */
  function renderOpened(stage, docId, focus) {
    var doc = D[docId];
    var title = h('h3', 'cx-sub', (docId === 'letter' ? '✉️ ' : '📖 ') + doc.title);
    title.appendChild(h('small','archive-credit',docId==='letter'?'Επινοημένη επιστολή':'Ανασύνθεση σημειώσεων'));
    title.tabIndex = -1;
    stage.appendChild(title);
    var lim = C.pinLimit();
    stage.appendChild(h('p', 'cx-muted', docId==='letter'?'Τι ακριβώς αμφισβητεί ο Cremonini; Εντόπισε τις διαφορετικές ενστάσεις του και πάτησε την καρφίτσα δίπλα στις σχετικές φράσεις. Θα τις χρειαστείς για να οργανώσεις τους ελέγχους σου.':'Εδώ βρίσκεις τις αρχικές παρατηρήσεις του Γαλιλαίου. Όταν καρφιτσώνεις μια σημαντική φράση, τη συγκεντρώνεις στον δικό σου Φάκελο Υπόθεσης.'));
    if(docId==='letter')stage.appendChild(h('small','cx-muted','Δύο φράσεις μπορεί να εκφράζουν την ίδια ένσταση. Μια ένσταση μπορεί να είναι βάσιμη: δεν χρειάζεται να την απορρίψεις, χρειάζεται να την εξετάσεις.'));

    var paper = h('div', 'dc-paper');
    var pins = [];
    doc.blocks.forEach(function (b) {
      if (b.kind === 'p') {
        var p = h('p');
        b.segs.forEach(function (seg) {
          if (!seg.pin) { p.appendChild(document.createTextNode(seg.text)); return; }
          var span = h('span', 'dc-seg');
          span.appendChild(document.createTextNode(seg.text));
          var btn = h('button', 'dc-pin');
          btn.type = 'button';
          btn.setAttribute('aria-label', 'Καρφίτσωμα στον Φάκελο: «' + shortText(seg.text) + '»');
          btn.addEventListener('click', function () { toggle(seg.pin); });
          span.appendChild(btn);
          pins.push({ id: seg.pin, span: span, btn: btn });
          p.appendChild(span);
        });
        paper.appendChild(p);
      } else if (b.kind === 'sign') {
        paper.appendChild(h('p', 'dc-sign', '— ' + b.text));
      } else if (b.kind === 'aside') {
        var a = h('div', 'dc-aside');
        a.appendChild(h('strong', null, b.label + ': '));
        a.appendChild(document.createTextNode(b.text));
        paper.appendChild(a);
      }
    });
    stage.appendChild(paper);

    var count = h('p', 'dc-count');
    var msg = h('p', 'dc-msg');
    msg.setAttribute('role', 'status');
    stage.appendChild(count);
    stage.appendChild(msg);

    function update() {
      var n = C.pinned().length;
      if(labLink){labLink.hidden=!setup.Discovery.labOpen();if(!setup.Discovery.labOpen()&&C.isPinned('l_stick')&&C.isPinned('l_stay'))msg.textContent='Αυτές οι δύο φράσεις αφορούν την ίδια αμφιβολία. Υπάρχει και διαφορετικό σημείο σύγκρουσης;';}
      pins.forEach(function (o) {
        var on = C.isPinned(o.id);
        o.btn.setAttribute('aria-pressed', on ? 'true' : 'false');
        o.btn.setAttribute('aria-disabled', !on && n >= lim ? 'true' : 'false');
        o.btn.textContent = on ? '✔ Καρφιτσώθηκε' : '📌 Καρφίτσωσε';
        o.span.classList.toggle('is-pinned', on);
      });
      count.textContent = 'Καρφιτσωμένες σημειώσεις: ' + n + ' από ' + lim;
    }
    function toggle(id) {
      msg.textContent = '';
      if (C.isPinned(id)) { C.unpinNote(id); }
      else if (C.pinNote(id) === 'full') { msg.textContent = 'Ο Φάκελος χωράει ' + lim + ' σημειώσεις. Ξεκαρφίτσωσε μία για να βάλεις άλλη.'; }
      update();
      if(setup.Discovery)setup.Discovery.refresh();
    }
    var labLink=docId==='letter'?goButton('Στο Τραπέζι Πειραμάτων','Case1_Table'):null;
    update();

    var actions = h('div', 'dc-actions');if(labLink)actions.appendChild(labLink);
    actions.appendChild(goButton('← Πίσω στο Γραφείο', 'Case1_Desk'));
    var folder=h('button','dc-go','Άνοιξε τον Φάκελο');folder.type='button';folder.onclick=function(){var last=C.pinned().filter(function(p){return p.docId===docId;}).slice(-1)[0];C.openPanel(last?'journal':'evidence',last?last.id:(docId==='letter'?'ev_c1_letter':'ev_c1_notes'));};actions.appendChild(folder);stage.appendChild(actions);

    if (focus) { title.focus(); }
  }

  function render(docId) {
    if (!D[docId]) { throw new Error('Άγνωστο έγγραφο: ' + docId); }
    var wrap = h('div', 'cx-workbench dc-wrap');
    var stage = h('div', 'dc-stage');
    wrap.appendChild(stage);
    function show(focus) {
      clear(stage);
      if (docId === 'letter' && !C.did('a_c1_letter_open')) { renderSealed(stage, function () { show(true); }); return; }
      if (docId === 'notebook') { C.collect('ev_c1_notes'); }
      renderOpened(stage, docId, focus);
      if (setup.Discovery) { setup.Discovery.refresh(); }
    }
    show(false);
    return wrap;
  }

  return { render: render, sealBreakAt: BREAK_AT };
}());

/* <<c1doc "letter"|"notebook">>: σχεδιάζει ένα έγγραφο του Γραφείου. */
Macro.add('c1doc', {
  handler: function () { this.output.appendChild(setup.Docs.render(String(this.args[0]))); }
});
