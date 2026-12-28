/* Reusable things to touch: guess, reveal, sort, order, slides, calc, machine, threads. */
(function () {
  var CSQ = window.CSQ, U = CSQ.ui, el = U.el, W = CSQ.widgets, n = 0;
  function html(s, tag) { var d = document.createElement(tag || 'div'); d.innerHTML = s; return d; }
  function note(tag) { return el((tag || 'div') + '.feedback', { 'aria-live': 'polite' }); }
  function key() { return CSQ.pageId || location.search; }

  /* Puzzle. opts: [[text, feedback, true if best]] */
  W.guess = function (host, c) {
    var out = note(), bs = c.opts.map(function (o) {
      return el('button.option', { type: 'button', 'aria-pressed': 'false', onclick: function (e) {
        bs.forEach(function (b) { b.setAttribute('aria-pressed', String(b === e.currentTarget)); });
        U.fill(out, el('p.verdict' + (o[2] ? '.good' : '.bad'), null, o[1]), o[2] ? null : el('p', null, 'Try another choice and compare.'));
        U.earn(c.key + ':puzzle', 5, 'You made a guess.');
      } }, el('span', null, o[0]));
    });
    host.append(el('div.options', null, bs), out);
  };

  /* Solved example. steps: [text] shows a step; [question, [choices], right index, text] asks first. */
  W.reveal = function (host, c) {
    var i = 0, list = el('ol.worked'), box = el('div'), out = note('p');
    function show(s) { list.append(html(s, 'li')); i++; draw(); }
    function draw() {
      out.textContent = '';
      if (i >= c.steps.length) { U.fill(box, el('p.verdict.good', null, 'Solved.'), el('button', { type: 'button', onclick: function () { i = 0; list.textContent = ''; draw(); } }, 'Solve it again')); U.earn(c.key + ':solved', 10, 'You worked through the example.'); return; }
      var s = c.steps[i];
      if (s.length === 1) return U.fill(box, el('button.primary', { type: 'button', onclick: function () { show(s[0]); } }, i ? 'Next step' : 'Start'));
      U.fill(box, html(s[0], 'p'), el('div.row', null, s[1].map(function (t, k) { return el('button', { type: 'button', onclick: function () { if (k === s[2]) show(s[3]); else out.textContent = 'Not ' + t + '. Look again, or tap "Show me".'; } }, t); }), el('button.quiet', { type: 'button', onclick: function () { show(s[3]); } }, 'Show me')));
      box.firstChild.className = 'ask';
    }
    host.append(list, box, out); draw();
  };

  /* Sort cards into boxes: tap a card then a box, or drag. items: [[text, box index, why]] */
  W.sort = function (host, c) {
    var held = null, left = c.items.length, slips = 0, out = note('p'), tray = el('div.row.cards');
    function pick(b) { held = b; tray.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); }
    var bins = c.bins.map(function (name, k) {
      var inside = el('ul.inbin'), b = el('button.bin', { type: 'button', onclick: function () { drop(k, inside); } }, name), wrap = el('div.binwrap', { ondragover: function (e) { e.preventDefault(); }, ondrop: function (e) { e.preventDefault(); drop(k, inside); } }, b, inside);
      return wrap;
    });
    function drop(k, inside) {
      if (!held) { out.textContent = 'First tap a card, then tap a box.'; return; }
      var it = held.item;
      if (it[1] !== k) { slips++; out.textContent = '"' + it[0] + '" does not belong there. ' + (it[2] || 'Try another box.'); return; }
      inside.append(el('li', null, it[0])); held.remove(); held = null; left--;
      out.textContent = 'Yes. ' + (it[2] || '');
      if (!left) { out.textContent = 'All sorted' + (slips ? ' with ' + slips + (slips === 1 ? ' slip.' : ' slips.') : ', no slips.'); U.earn(key() + ':play', 10, 'You sorted them all.'); }
    }
    U.shuffle(c.items).forEach(function (it) { var b = el('button', { type: 'button', draggable: 'true', 'aria-pressed': 'false', onclick: function () { pick(b); }, ondragstart: function (e) { e.dataTransfer.setData('text/plain', it[0]); pick(b); } }, it[0]); b.item = it; tray.append(b); });
    host.append(tray, el('div.bins', null, bins), out);
  };

  /* Put cards in order by tapping the next one. items in the right order. */
  W.order = function (host, c) {
    var i = 0, list = el('ol.worked'), out = note('p'), tray = el('div.options');
    U.shuffle(c.items).forEach(function (t) { tray.append(el('button.option', { type: 'button', onclick: function (e) {
      if (t[0] !== c.items[i][0]) { out.textContent = '"' + t[0] + '" comes later. What must happen before it?'; return; }
      list.append(html('<strong>' + t[0] + '</strong> ' + (t[1] || ''), 'li')); e.currentTarget.remove(); i++; out.textContent = 'Right.';
      if (i === c.items.length) { out.textContent = 'Correct order.'; U.earn(key() + ':play', 10, 'You found the order.'); }
    } }, t[0])); });
    host.append(el('p.label', null, c.ask || 'Tap what happens first, then next, and so on.'), list, tray, out);
  };

  /* Picture story with Back and Next. frames: [[caption, picture html]] */
  W.slides = function (host, c) {
    var i = 0, pic = el('div.slide'), cap = note('p'), no = el('span.small');
    var back = el('button', { type: 'button', onclick: function () { i--; draw(); } }, 'Back'), next = el('button.primary', { type: 'button', onclick: function () { i++; draw(); } }, 'Next');
    function draw() { var f = c.frames[i]; pic.innerHTML = f[1]; cap.innerHTML = f[0]; no.textContent = i + 1 + ' of ' + c.frames.length; back.disabled = !i; next.disabled = i === c.frames.length - 1; if (next.disabled) U.earn(key() + ':play', 10, 'You reached the end.'); }
    host.append(pic, cap, el('div.row', null, back, next, no)); draw();
  };

  /* Sliders and choices that redraw a result. inputs: [key, label, min, max, start, step] or [key, label, [[value, text]...], start] */
  W.calc = function (host, c) {
    var v = {}, out = el('div.calcout', { 'aria-live': 'polite' });
    var fs = c.inputs.map(function (f) {
      var id = 'c' + (++n);
      if (Array.isArray(f[2])) {
        v[f[0]] = f[3] == null ? f[2][0][0] : f[3];
        var bs = f[2].map(function (o) { return el('button', { type: 'button', 'aria-pressed': String(o[0] === v[f[0]]), onclick: function (e) { v[f[0]] = o[0]; bs.forEach(function (b) { b.setAttribute('aria-pressed', String(b === e.currentTarget)); }); draw(true); } }, o[1]); });
        return el('div', null, el('p.label', null, f[1]), el('div.seg', { role: 'group', 'aria-label': f[1] }, bs));
      }
      v[f[0]] = f[4]; var o = el('output', { 'for': id }, String(f[4]));
      return el('div.range', null, el('label', { 'for': id }, f[1] + ': ', o), el('input', { id: id, type: 'range', min: f[2], max: f[3], step: f[5] || 1, value: f[4], oninput: function (e) { v[f[0]] = +e.target.value; o.textContent = e.target.value; draw(true); } }));
    });
    function draw(used) { out.innerHTML = c.out(v); if (used) U.earn(key() + ':play', 10, 'You tried the simulator.'); }
    host.append(el('div.fields', null, fs), out); draw();
  };

  /* State machine. states: [[id, x, y]], edges: [[from, to, event, explanation]] */
  W.machine = function (host, c) {
    var at = c.start, seen = {}, out = note('p'), pic = el('div'), row = el('div.row'), hist = el('p.small');
    var trail = [at];
    function draw() {
      var pos = {}; c.states.forEach(function (s) { pos[s[0]] = s; });
      pic.innerHTML = '<svg viewBox="0 0 340 ' + (c.h || 200) + '" role="img" aria-label="State diagram. Now in ' + at + '">' + CSQ.arrowDefs + c.edges.map(function (e) {
        var a = pos[e[0]], b = pos[e[1]], dx = b[1] - a[1], dy = b[2] - a[2], L = Math.hypot(dx, dy), two = c.edges.some(function (z) { return z[0] === e[1] && z[1] === e[0]; }), ox = two ? -dy / L * 8 : 0, oy = two ? dx / L * 8 : 0, cut = Math.min(Math.abs(dx) > .01 ? 42 * L / Math.abs(dx) : 1e9, Math.abs(dy) > .01 ? 18 * L / Math.abs(dy) : 1e9);
        return '<line class="s-edge' + (seen[e[0] + e[1]] ? ' on' : '') + '" marker-end="url(#arr)" x1="' + (a[1] + ox + dx / L * cut) + '" y1="' + (a[2] + oy + dy / L * cut) + '" x2="' + (b[1] + ox - dx / L * cut) + '" y2="' + (b[2] + oy - dy / L * cut) + '"/>';
      }).join('') + c.states.map(function (s) { return '<g class="s-state' + (s[0] === at ? ' on' : '') + '"><rect x="' + (s[1] - 40) + '" y="' + (s[2] - 16) + '" width="80" height="32" rx="8"/><text x="' + s[1] + '" y="' + (s[2] + 5) + '" text-anchor="middle">' + s[0] + '</text></g>'; }).join('') + '</svg>';
      U.fill(row, c.edges.filter(function (e) { return e[0] === at; }).map(function (e) { return el('button', { type: 'button', onclick: function () { seen[e[0] + e[1]] = 1; at = e[1]; trail.push(at); out.innerHTML = e[3]; draw(); if (Object.keys(seen).length === c.edges.length) U.earn(key() + ':play', 10, 'You used every arrow.'); } }, e[2]); }), el('button.quiet', { type: 'button', onclick: function () { at = c.start; trail = [at]; out.textContent = c.intro || ''; draw(); } }, 'Start again'));
      hist.textContent = 'Path: ' + trail.slice(-7).join(' \u2192 ') + '. Arrows used: ' + Object.keys(seen).length + ' of ' + c.edges.length + '.';
    }
    out.textContent = c.intro || ''; host.append(pic, out, row, hist); draw();
  };
  /* One arrowhead for the whole page. It must not sit inside a hidden step, or browsers will not draw it. */
  CSQ.arrowDefs = '';
  document.body.insertAdjacentHTML('beforeend', '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerUnits="userSpaceOnUse" markerWidth="11" markerHeight="11" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" class="s-head"/></marker></defs></svg>');

  /* You are the scheduler: run two or more programs line by line in any order.
     threads: [{name, lines: [[text, fn(vars, self)]]}]. fn returns 'wait' to block, a number to jump, or nothing. */
  W.threads = function (host, c) {
    var v, T, log, out = note('p'), view = el('div.threads'), vars = el('p.vars'), row = el('div.row');
    function reset() { v = JSON.parse(JSON.stringify(c.vars)); T = c.threads.map(function (t) { return { pc: 0, wait: false, me: {} }; }); log = []; out.textContent = c.intro || 'Tap a name to run its next line.'; draw(); }
    function run(i) {
      var t = T[i], line = c.threads[i].lines[t.pc], r = line[1] ? line[1](v, t.me) : null;
      if (r === 'wait') { t.wait = true; out.textContent = c.threads[i].name + ' has to wait at: ' + line[0]; }
      else { t.wait = false; out.textContent = c.threads[i].name + ' ran: ' + line[0]; t.pc = typeof r === 'number' ? r : t.pc + 1; }
      log.push(c.threads[i].name[0]);
      var m = c.check && c.check(v, T); if (m) { out.innerHTML = m; }
      if (T.every(function (x, k) { return x.pc >= c.threads[k].lines.length; })) { if (c.end) out.innerHTML = c.end(v); U.earn(key() + ':play', 10, 'You ran every line.'); }
      draw();
    }
    function draw() {
      vars.textContent = Object.keys(v).filter(function (k) { return k[0] !== '_'; }).map(function (k) { return k + ' = ' + (typeof v[k] === 'object' ? JSON.stringify(v[k]) : v[k]); }).join('    ');
      U.fill(view, c.threads.map(function (t, i) { return el('div', null, el('h3', null, t.name, Object.keys(T[i].me).length ? el('span.small', null, ' ' + Object.keys(T[i].me).map(function (k) { return k + ' = ' + T[i].me[k]; }).join(', ')) : null), el('ol.code', null, t.lines.map(function (l, k) { return el('li' + (k === T[i].pc ? T[i].wait ? '.waiting' : '.now' : k < T[i].pc ? '.past' : ''), null, l[0]); }))); }));
      U.fill(row, c.threads.map(function (t, i) { return el('button.primary', { type: 'button', disabled: T[i].pc >= t.lines.length, onclick: function () { run(i); } }, 'Run ' + t.name); }), el('button', { type: 'button', onclick: reset }, 'Start again'));
    }
    host.append(vars, view, row, out); reset();
  };
})();
