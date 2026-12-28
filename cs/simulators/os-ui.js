/* Chapter 1 simulators drawn from os-logic.js: CPU scheduling, disk, banker, memory fit. */
(function (g) {
  var CSQ = g.CSQ, O = CSQ.os, V = CSQ.view = CSQ.view || {};
  function f2(x) { return String(Math.round(x * 100) / 100); }
  function td(a, t) { return a.map(function (x) { return '<' + (t || 'td') + '>' + x + '</' + (t || 'td') + '>'; }).join(''); }
  V.f2 = f2;
  V.table = function (head, rows) { return '<div class="scroll" tabindex="0"><table class="compare num"><thead><tr>' + td(head, 'th') + '</tr></thead><tbody>' + rows.map(function (r) { return '<tr>' + td(r) + '</tr>'; }).join('') + '</tbody></table></div>'; };
  var NAME = { FCFS: 'FCFS', SJF: 'SJF', SRTF: 'SRTF', PRIO: 'Priority, non-preemptive', PRIOP: 'Priority, preemptive', RR: 'Round Robin' };
  V.gantt = function (r) {
    var w = 326 / r.end;
    return '<svg class="gantt" viewBox="0 0 340 62" role="img" aria-label="Gantt chart: ' + r.gantt.map(function (x) { return (x.id || 'idle') + ' ' + x.s + ' to ' + x.e; }).join(', ') + '">' + r.gantt.map(function (x) {
      return '<rect class="' + (x.id ? 'g' + (r.rows.map(function (q) { return q.id; }).indexOf(x.id) % 5) : 'gi') + '" x="' + (5 + x.s * w) + '" y="6" width="' + (x.e - x.s) * w + '" height="32"/>' + ((x.e - x.s) * w > 13 ? '<text x="' + (5 + (x.s + x.e) / 2 * w) + '" y="27" text-anchor="middle">' + (x.id || '-') + '</text>' : '') + '<text class="tick" x="' + (x.e === r.end ? 338 : 5 + x.e * w) + '" y="54" text-anchor="' + (x.e === r.end ? 'end' : 'middle') + '">' + x.e + '</text>';
    }).join('') + '<text class="tick" x="5" y="54" text-anchor="middle">0</text></svg>';
  };
  V.sched = function (algo, procs, o) {
    var r = O.schedule(algo, procs, o), pr = /PRIO/.test(algo);
    return '<p class="label">' + NAME[algo] + (o && o.q ? ', time quantum ' + o.q : '') + '</p>' + V.gantt(r) + V.table(['Process', 'Arrival', 'Burst'].concat(pr ? ['Priority'] : [], ['Finish', 'Turnaround', 'Waiting']), r.rows.map(function (x) { return [x.id, x.at, x.bt].concat(pr ? [x.pr] : [], [x.ct, x.tat, x.wt]); })) + '<p class="count">Average waiting time <strong>' + f2(r.awt) + '</strong>. Average turnaround time <strong>' + f2(r.atat) + '</strong>.</p>';
  };
  V.procs = function (bt, at, pr) { return bt.map(function (b, i) { return { id: 'P' + (i + 1), bt: b, at: at ? at[i] : 0, pr: pr ? pr[i] : 0 }; }); };
  V.disk = function (algo, q, head, last, dir, stops) {
    var r = O.disk(algo, q, head, last, dir); if (stops) { r.path = r.path.slice(0, stops); r.moves = r.moves.slice(0, stops - 1); r.total = r.moves.reduce(function (a, b) { return a + b; }, 0); }
    var X = function (c) { return 12 + c / last * 316; }, h = 34 + r.path.length * 17;
    return '<svg class="gantt" viewBox="0 0 340 ' + h + '" role="img" aria-label="Head path: ' + r.path.join(', ') + '"><line class="s-line" x1="12" x2="328" y1="12" y2="12"/><text class="tick" x="12" y="9" text-anchor="middle">0</text><text class="tick" x="326" y="9" text-anchor="end">' + last + '</text><polyline class="s-path" points="' + r.path.map(function (c, i) { return X(c) + ',' + (26 + i * 17); }).join(' ') + '"/>' + r.path.map(function (c, i) { return '<circle class="s-now" cx="' + X(c) + '" cy="' + (26 + i * 17) + '" r="4"/><text class="tick" x="' + (X(c) + (c > last * .85 ? -8 : 8)) + '" y="' + (30 + i * 17) + '" text-anchor="' + (c > last * .85 ? 'end' : 'start') + '">' + c + '</text>'; }).join('') + '</svg><p>Path: ' + r.path.join(' \u2192 ') + '</p><p class="count">' + (r.moves.join(' + ') || '0') + ' = <strong>' + r.total + '</strong> cylinders</p>';
  };
  V.bank = function (A, M, avail) {
    var N = O.need(M, A), s = O.safety(A, N, avail);
    return V.table(['Process', 'Allocated', 'Maximum', 'Need'], A.map(function (a, i) { return ['P' + i, a.join(' '), M[i].join(' '), N[i].join(' ')]; })) + '<p>Available: <strong>' + avail.join(' ') + '</strong></p>' + V.table(['Check', 'Need', 'Free now', 'Result'], s.steps.map(function (x) { return ['P' + x.p, x.need.join(' '), x.before.join(' '), x.ok ? 'Runs and returns. Free: ' + x.work.join(' ') : 'Must wait']; })) + '<p class="count">' + (s.safe ? 'Safe. Order: <strong>' + s.seq.map(function (p) { return 'P' + p; }).join(', ') + '</strong>' : '<strong>Unsafe.</strong> ' + s.stuck.map(function (p) { return 'P' + p; }).join(', ') + ' cannot be sure to finish.') + '</p>';
  };
  V.fit = function (algo, holes, procs) {
    var r = O.fit(algo, holes, procs), max = Math.max.apply(null, holes), cls = 0;
    return holes.map(function (h, i) {
      var used = procs.filter(function (_, k) { return r.place[k] === i; });
      return '<div class="hole"><span>Gap ' + h + '</span><span class="holebar" style="width:' + 68 * h / max + '%">' + used.map(function (p) { return '<span class="g' + (procs.indexOf(p) % 5) + '" style="width:' + 100 * p / h + '%">' + p + '</span>'; }).join('') + '</span></div>';
    }).join('') + '<p class="count">Left over in each gap: ' + r.left.join(', ') + '. ' + (r.place.indexOf(-1) < 0 ? 'Everyone got a place.' : 'Must wait: <strong>' + procs.filter(function (_, k) { return r.place[k] < 0; }).join(', ') + '</strong>.') + '</p>';
  };
  /* Small drawings. row: cells [text, class, small text below]. flow: boxes from top to bottom with arrows. stack: layers. */
  function svg(h, label, body) { return '<svg viewBox="0 0 340 ' + h + '" role="img" aria-label="' + String(label).replace(/<[^>]*>/g, '').replace(/"/g, '') + '">' + body + '</svg>'; }
  function ink(c) { return /^g\d/.test(c || '') ? ' style="fill:#1a2522"' : c === 's-box on' ? ' class="s-ontext"' : c === 's-blue' ? ' class="s-bluetext"' : ''; }
  V.svg = svg;
  V.box = function (x, y, w, h, t, c) { var L = String(t).split('/n'); return '<rect class="' + (c || 's-box') + '" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="4"/>' + L.map(function (s, i) { return '<text' + ink(c) + ' x="' + (x + w / 2) + '" y="' + (y + h / 2 + 5 + (i - (L.length - 1) / 2) * 15) + '" text-anchor="middle">' + s + '</text>'; }).join(''); };
  V.line = function (a, b, c, d, on) { return '<line class="s-edge' + (on ? ' on' : '') + '" x1="' + a + '" y1="' + b + '" x2="' + c + '" y2="' + d + '" marker-end="url(#arr)"/>'; };
  V.row = function (cells, label) { var w = 336 / cells.length, sub = cells.some(function (c) { return c[2] != null; }); return svg(sub ? 56 : 38, label || cells.map(function (c) { return c[0]; }).join(', '), cells.map(function (c, i) { return V.box(2 + i * w, 3, w - 2, 32, c[0], c[1]) + (c[2] != null ? '<text class="tick" x="' + (2 + i * w + w / 2 - 1) + '" y="50" text-anchor="middle">' + c[2] + '</text>' : ''); }).join('')); };
  V.flow = function (items, on) { return svg(items.length * 46 - 12, items.join(', then '), items.map(function (t, i) { return V.box(20, 2 + i * 46, 300, 30, t, i === on ? 's-box on' : 's-box') + (i ? V.line(170, i * 46 - 13, 170, i * 46 + 1) : ''); }).join('')); };
  V.stack = function (items) { return svg(items.length * 32 + 2, items.join(', '), items.map(function (t, i) { return V.box(20, 1 + i * 32, 300, 30, t, 'g' + i % 5); }).join('')); };
  V.bars = function (rows, max, unit) { return '<div class="bars">' + rows.map(function (r) { return '<div class="bar wide"><span>' + r[0] + '</span><span class="track"><span class="fillbar" style="width:' + Math.max(1, 100 * r[1] / max) + '%"></span></span><span>' + f2(r[1]) + (unit || '') + '</span></div>'; }).join('') + '</div>'; };
  V.frames = function (algo, refs, n) {
    var s = CSQ.paging.simulate(algo, refs, n), k = [], i; for (i = 0; i < n; i++) k.push(i);
    return '<div class="scroll" tabindex="0"><table class="frames"><thead><tr><th>Page</th>' + td(refs, 'th') + '</tr></thead><tbody>' + k.map(function (j) { return '<tr><th>Frame ' + (j + 1) + '</th>' + s.steps.map(function (x) { return '<td' + (!x.hit && x.slot === j ? ' class="new"' : '') + '>' + (x.frames[j] == null ? '' : x.frames[j]) + '</td>'; }).join('') + '</tr>'; }).join('') + '<tr class="result"><th>Fault</th>' + s.steps.map(function (x) { return '<td class="' + (x.hit ? 'h">hit' : 'f">F') + '</td>'; }).join('') + '</tr></tbody></table></div><p class="count">' + s.name + ', ' + n + (n === 1 ? ' frame' : ' frames') + ': <strong>' + s.faults + '</strong> faults</p>';
  };
  V.size = function (b) { var u = ['bytes', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB'], i = 0; while (b >= 1024 && i < 6) { b /= 1024; i++; } return f2(b) + ' ' + u[i]; };
  if (!g.document || !CSQ.widgets) return;

  var U = CSQ.ui, el = U.el, DN = { FCFS: 'FCFS', SSTF: 'SSTF', SCAN: 'SCAN', LOOK: 'LOOK', CSCAN: 'C-SCAN', CLOOK: 'C-LOOK' };
  function earn(t) { U.earn((CSQ.pageId || location.search) + ':play', 10, t); }
  function seg(label, opts, cur, fn) { var bs = opts.map(function (o) { return el('button', { type: 'button', 'aria-pressed': String(o[0] === cur), onclick: function (e) { bs.forEach(function (b) { b.setAttribute('aria-pressed', String(b === e.currentTarget)); }); fn(o[0]); } }, o[1]); }); return el('div', null, el('p.label', null, label), el('div.seg', { role: 'group', 'aria-label': label }, bs)); }

  /* Disk head. Mode "drive": the learner taps the next stop. Mode "show": the finished path. */
  CSQ.widgets.disk = function (host, c) {
    var s = { algo: c.algos[0], dir: c.dir || -1, q: [98, 183, 37, 122, 14, 124, 65, 67], head: 53, last: 199, mode: 'drive' }, at, slips;
    var out = el('div'), say = el('p.feedback', { 'aria-live': 'polite' }), err = el('p.bad'), box = el('div');
    var qi = el('input', { type: 'text', value: s.q.join(' '), 'aria-label': 'Queue of cylinders', onchange: read }), hi = el('input', { type: 'number', value: s.head, 'aria-label': 'Head position', onchange: read });
    function read() {
      var a = qi.value.trim().split(/[\s,]+/), h = +hi.value, bad = !a[0] || a.length > 12 || a.some(function (x) { return !/^\d{1,3}$/.test(x) || +x > s.last; });
      err.textContent = bad ? 'Type 1 to 12 whole numbers from 0 to 199.' : hi.value === '' || h < 0 || h > s.last || h % 1 ? 'The head must be a whole number from 0 to 199.' : '';
      if (!err.textContent) { s.q = a.map(Number).filter(function (x, i, z) { return z.indexOf(x) === i; }); s.head = h; start(); }
    }
    function start() { at = 0; slips = 0; say.textContent = s.mode === 'drive' ? 'You are the head at ' + s.head + '. Tap your next stop.' : ''; draw(); }
    function hint(want, got) {
      var h = plan().path[at];
      if (s.algo === 'FCFS') return 'FCFS follows the order of arrival. Look at the queue again.';
      if (s.algo === 'SSTF') return got + ' is ' + Math.abs(got - h) + ' away. Another request is only ' + Math.abs(want - h) + ' away.';
      if (want === 0 || want === s.last) return DN[s.algo] + ' goes to the end of the disk first.';
      return 'Think of the direction. ' + DN[s.algo] + (/^C/.test(s.algo) ? ' serves in one direction only.' : ' turns only after the last request on this side.');
    }
    function plan() { return O.disk(s.algo, s.q, s.head, s.last, s.dir); }
    function draw() {
      var p = plan(), end = at >= p.path.length - 1;
      if (s.mode === 'show') { out.innerHTML = V.disk(s.algo, s.q, s.head, s.last, s.dir); return U.fill(box); }
      out.innerHTML = V.disk(s.algo, s.q, s.head, s.last, s.dir, at + 1);
      if (end) { say.textContent = 'Finished with ' + p.total + ' cylinders' + (slips ? ' and ' + slips + (slips === 1 ? ' slip.' : ' slips.') : ', no slips.'); earn('You drove the disk head.'); return U.fill(box, el('button', { type: 'button', onclick: start }, 'Drive again')); }
      var done = p.path.slice(1, at + 1), opts = s.q.filter(function (x) { return done.indexOf(x) < 0; });
      if (/SCAN/.test(s.algo)) [0, s.last].forEach(function (e) { if (opts.indexOf(e) < 0 && done.indexOf(e) < 0 && e !== s.head) opts = opts.concat(e); });
      U.fill(box, el('div.row', null, opts.map(function (x) { return el('button', { type: 'button', onclick: function () { var w = p.path[at + 1]; if (x !== w) { slips++; say.textContent = hint(w, x); return; } at++; say.textContent = 'Right: ' + p.path[at - 1] + ' to ' + x + ' is ' + p.moves[at - 1] + ' cylinders.'; draw(); } }, String(x), s.q.indexOf(x) < 0 ? ' (end)' : ''); }), el('button.quiet', { type: 'button', onclick: function () { at++; say.textContent = 'Next stop: ' + p.path[at] + '.'; draw(); } }, 'Show me')));
    }
    host.append(seg('Method', c.algos.map(function (a) { return [a, DN[a]]; }), s.algo, function (v) { s.algo = v; start(); }));
    if (c.dir) host.append(seg('The head is moving', [[-1, 'towards 0'], [1, 'towards 199']], s.dir, function (v) { s.dir = v; start(); }));
    host.append(seg('Mode', [['drive', 'I drive'], ['show', 'Show the whole path']], s.mode, function (v) { s.mode = v; start(); }), el('label.label', null, 'Queue ', qi), el('label.label', null, 'Head at ', hi), err, say, box, out);
    start();
  };

  /* Permission switches for owner, group and others */
  CSQ.widgets.perm = function (host, c) {
    var m = [7, 5, 0], out = el('div', { 'aria-live': 'polite' }), goals = c.goals.slice(), rows = ['Owner', 'Group', 'Others'];
    var grid = el('div.permgrid', null, rows.map(function (r, i) { return el('div', null, el('strong', null, r), [[4, 'r'], [2, 'w'], [1, 'x']].map(function (p) { return el('button', { type: 'button', 'aria-label': r + ' ' + p[1], 'aria-pressed': String(!!(m[i] & p[0])), onclick: function (e) { m[i] ^= p[0]; e.currentTarget.setAttribute('aria-pressed', String(!!(m[i] & p[0]))); draw(true); } }, p[1])  ; })); }));
    function draw(used) {
      var o = m.join(''), g0 = goals[0], ok = g0 && O.octalToRwx(o) === g0; if (ok) goals.shift();
      out.innerHTML = '<p>' + rows.map(function (r, i) { return r + ': ' + ([4, 2, 1].filter(function (b) { return m[i] & b; }).join(' + ') || '0') + ' = <strong>' + m[i] + '</strong>'; }).join('<br>') + '</p><p class="count"><code>chmod ' + o + ' file</code> gives <code>' + O.octalToRwx(o) + '</code></p>' + (ok ? '<p class="verdict good">Yes, ' + g0 + ' is ' + o + '.</p>' : '') + (goals.length ? '<p class="ask">Your task: set <code>' + goals[0] + '</code></p>' : '<p class="ask">All tasks done. Play freely.</p>');
      if (used && !goals.length) earn('You set every permission.');
    }
    host.append(grid, out); draw();
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
