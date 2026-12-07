/* === setup.UI: κοινά εργαλεία διεπαφής (DOM, χωρίς wiki markup) ===
   Όλο το κείμενο μπαίνει ως text node, ώστε να μην ερμηνεύεται ως HTML. */
setup.UI = (function () {
  'use strict';
  var SVGNS = 'http://www.w3.org/2000/svg';
  function h(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) { e.className = cls; }
    if (text != null) { e.textContent = text; }
    return e;
  }
  function svg(tag, attrs) {
    var e = document.createElementNS(SVGNS, tag);
    Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    return e;
  }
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

  /* Περιστροφή με σύρσιμο γύρω από το κέντρο του στοιχείου el (ποντίκι, αφή, στυλό).
     Καλεί onDelta(μοίρες) με τη διαφορά γωνίας· onEnd() όταν αφεθεί. Δεν έχει δική του κατάσταση. */
  function dragRotate(el, onDelta, onEnd) {
    var last = null;
    function angle(ev) {
      var r = el.getBoundingClientRect();
      return Math.atan2(ev.clientY - (r.top + r.height / 2), ev.clientX - (r.left + r.width / 2)) * 180 / Math.PI;
    }
    el.addEventListener('pointerdown', function (ev) {
      last = angle(ev);
      try { el.setPointerCapture(ev.pointerId); } catch (e) { /* αγνοείται */ }
      ev.preventDefault();
    });
    el.addEventListener('pointermove', function (ev) {
      if (last === null) { return; }
      var a = angle(ev), d = a - last;
      if (d > 180) { d -= 360; }
      if (d < -180) { d += 360; }
      last = a;
      onDelta(d);
    });
    function end() { if (last !== null) { last = null; if (onEnd) { onEnd(); } } }
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
  }

  /* Σύρσιμο «κομματιού» (κάρτα, φακός) πάνω σε στόχους με data-drop.
     handle: το σημείο που πιάνει ο παίκτης (λαβή)· opts.source: το στοιχείο που αντιγράφεται ως «φάντασμα»·
     opts.canDrop(target) και opts.onDrop(target). Ο παίκτης πάντα έχει και εναλλακτική χωρίς σύρσιμο (επιλογή + κουμπί). */
  function dragToken(handle, opts) {
    var src = opts.source || handle;
    handle.addEventListener('pointerdown', function (ev) {
      if (ev.button !== undefined && ev.button !== 0) { return; }
      var rect = src.getBoundingClientRect();
      var ghost = src.cloneNode(true);
      ghost.classList.add('ui-drag-ghost');
      ghost.removeAttribute('id');
      ghost.style.width = rect.width + 'px';
      var offX = ev.clientX - rect.left, offY = ev.clientY - rect.top, hover = null;
      document.body.appendChild(ghost);
      src.classList.add('ui-dragging');
      try { handle.setPointerCapture(ev.pointerId); } catch (e) { /* αγνοείται */ }
      ev.preventDefault();
      function place(e) { ghost.style.left = (e.clientX - offX) + 'px'; ghost.style.top = (e.clientY - offY) + 'px'; }
      function targetAt(e) {
        var el = document.elementFromPoint(e.clientX, e.clientY);
        var t = el && el.closest ? el.closest('[data-drop]') : null;
        return t && opts.canDrop(t) ? t : null;
      }
      function move(e) {
        place(e);
        var t = targetAt(e);
        if (t !== hover) {
          if (hover) { hover.classList.remove('ui-drop-hover'); }
          if (t) { t.classList.add('ui-drop-hover'); }
          hover = t;
        }
      }
      function finish(e, drop) {
        handle.removeEventListener('pointermove', move);
        handle.removeEventListener('pointerup', up);
        handle.removeEventListener('pointercancel', cancel);
        if (ghost.parentNode) { ghost.parentNode.removeChild(ghost); }
        src.classList.remove('ui-dragging');
        if (hover) { hover.classList.remove('ui-drop-hover'); }
        var t = drop ? targetAt(e) : null;
        hover = null;
        if (t) { opts.onDrop(t); }
      }
      function up(e) { finish(e, true); }
      function cancel(e) { finish(e, false); }
      place(ev);
      handle.addEventListener('pointermove', move);
      handle.addEventListener('pointerup', up);
      handle.addEventListener('pointercancel', cancel);
    });
  }

  /* Περίγραμμα γραναζιού (SVG path): κέντρο cx,cy, εξωτερική/εσωτερική ακτίνα, αριθμός δοντιών. */
  function gearPath(cx, cy, rOut, rIn, teeth) {
    var step = 2 * Math.PI / teeth, d = '';
    for (var i = 0; i < teeth; i++) {
      var a = i * step;
      var pts = [[a - step * 0.30, rIn], [a - step * 0.17, rOut], [a + step * 0.17, rOut], [a + step * 0.30, rIn]];
      for (var k = 0; k < 4; k++) {
        d += (i === 0 && k === 0 ? 'M' : 'L') + (cx + pts[k][1] * Math.cos(pts[k][0])).toFixed(1) + ' ' + (cy + pts[k][1] * Math.sin(pts[k][0])).toFixed(1) + ' ';
      }
    }
    return d + 'Z';
  }

  return { h: h, svg: svg, gearPath: gearPath, radioGroup: radioGroup, chosen: chosen, submitButton: submitButton, error: error, dragRotate: dragRotate, dragToken: dragToken };
}());
