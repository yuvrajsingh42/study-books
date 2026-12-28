/* Page replacement widgets: scene, puzzle, simulator, step coach, solution table, practice machine. */
(function () {
  var CSQ = window.CSQ, P = CSQ.paging, U = CSQ.ui, el = U.el, W = CSQ.widgets;

  function nth(t) { return 'request ' + (t + 1); }
  function list(a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; }

  /* One sentence that says what happened at a step and why. */
  function explain(algo, s) {
    if (s.hit) return 'File ' + s.page + ' is already on the desk. Hit.' + (algo === 'FIFO' ? ' FIFO does not care: its arrival time stays the same.' : '');
    if (s.victim === null) return 'File ' + s.page + ' is not on the desk. Fault. A tray is empty, so nobody leaves.';
    var f = s.facts, head = 'File ' + s.page + ' is not on the desk. Fault. ';
    if (algo === 'FIFO') return head + 'Arrival times: ' + list(f.map(function (x) { return x.page + ' at ' + nth(x.loaded); })) + '. File ' + s.victim + ' came first, so it leaves.';
    if (algo === 'LRU') return head + 'Look left. Last used: ' + list(f.map(function (x) { return x.page + ' at ' + nth(x.used); })) + '. File ' + s.victim + ' has waited longest, so it leaves.';
    if (algo === 'OPT') return head + 'Look right. Next needed: ' + list(f.map(function (x) { return x.page + (x.next === Infinity ? ' never again' : ' at ' + nth(x.next)); })) + '. File ' + s.victim + ' leaves.' + (s.tie ? ' There is a tie here. Either choice gives the same number of faults.' : '');
    return head + 'The hand gives a second chance to files with bit 1 and removes the first file with bit 0: file ' + s.victim + '.';
  }

  /* Tray picture. pick(page) makes the files clickable. */
  function trays(frames, o) {
    o = o || {};
    return el('div.desk', { role: 'group', 'aria-label': 'Desk with ' + frames.length + ' trays' }, frames.map(function (p, i) {
      var cls = 'span.tray' + (p === null ? '.empty' : '') + (i === o.fresh ? '.fresh' : '') + (i === o.hit ? '.hit' : '');
      var kid = p === null ? el('span.none', null, 'empty') : o.pick ? el('button.file', { type: 'button', 'aria-label': 'Send file ' + p + ' back', onclick: function () { o.pick(p); } }, String(p)) : el('span.file', null, String(p));
      return el(cls, null, kid, el('span.tray-name', null, 'Tray ' + (i + 1)));
    }));
  }
  function strip(refs, now, o) {
    return el('ol.strip', { 'aria-label': 'Order of requests' }, refs.map(function (r, i) {
      return el('li' + (i < now ? '.past' : i === now ? '.now' : ''), i === now ? { 'aria-current': 'step' } : null, o && o.hideFuture && i > now ? '?' : String(r));
    }));
  }

  /* The table examiners expect: requests across, frames down, F for fault. */
  function table(res, upto) {
    upto = upto == null ? res.steps.length : upto;
    var st = res.steps, rows = [];
    for (var f = 0; f < res.n; f++) rows.push(el('tr', null, el('th', { scope: 'row' }, 'Tray ' + (f + 1)), st.map(function (s, i) {
      var v = i < upto && s.frames[f] !== null ? String(s.frames[f]) + (res.algo === 'CLOCK' && s.bits[f] ? '\u2022' : '') : '';
      return el('td' + (i < upto && !s.hit && s.slot === f ? '.new' : ''), null, v);
    })));
    return el('div.scroll', { tabindex: '0', role: 'region', 'aria-label': res.name + ' table' }, el('table.frames', null,
      el('thead', null, el('tr', null, el('th', { scope: 'col' }, 'Request'), res.refs.map(function (r) { return el('th', { scope: 'col' }, String(r)); }))),
      el('tbody', null, rows, el('tr.result', null, el('th', { scope: 'row' }, 'Result'), st.map(function (s, i) { return el('td' + (i < upto ? s.hit ? '.h' : '.f' : ''), null, i < upto ? s.hit ? 'hit' : 'F' : ''); })))));
  }
  function totals(res) { return res.name + ': ' + res.faults + ' faults, ' + res.hits + ' hits, ' + res.replacements + ' replacements.'; }

  /* 1. Puzzle: send one file back, future is visible. */
  W.deskPuzzle = function (host) {
    var after = [0, 3, 0, 4, 2, 3, 0, 3, 2, 1, 2, 0, 1, 7, 0, 1], out = el('div.feedback', { 'aria-live': 'polite' }), desk = el('div');
    var note = {
      7: 'Best choice. File 7 is needed again only at the 14th customer from now. Files 0 and 1 are needed sooner.',
      0: 'File 0 looks safe to remove because it sits in the middle. But the very next customer wants it, so you would walk straight back to the store room.',
      1: 'A sensible guess: file 1 is not needed soon. But file 7 is needed even later, so 7 is the better one to send back.'
    };
    function pick(p) {
      U.fill(out, el('p.verdict' + (p === 7 ? '.good' : '.bad'), null, note[p]), p === 7 ? el('p', null, 'You just used the Optimal method, before learning its name.') : el('p', null, 'Tap another file and compare.'));
      U.earn('1.34:puzzle', 5, 'You made a guess.');
    }
    U.fill(desk, trays([7, 0, 1], { pick: pick }));
    host.append(desk, el('p.label', null, 'The next customers will ask for these files, in this order:'), strip(after, -1), out);
  };

  /* 2. Scene: desk = RAM, store room = disk. */
  W.scene = function (host) {
    var NS = 'http://www.w3.org/2000/svg';
    function s(tag, a, text) { var n = document.createElementNS(NS, tag); for (var k in a) n.setAttribute(k, a[k]); if (text) n.textContent = text; return n; }
    var svg = s('svg', { viewBox: '0 0 340 194', role: 'img', 'aria-label': 'A small desk with three trays on the left. A big store room with many files on the right.' });
    function box(x, y, n, cls) { var gr = s('g', { class: cls }); gr.append(s('path', { d: 'M' + x + ' ' + (y + 5) + 'h12l4 -5h16v26h-32z' }), s('text', { x: x + 16, y: y + 21, 'text-anchor': 'middle' }, String(n))); return gr; }
    svg.append(s('rect', { x: 8, y: 92, width: 142, height: 12, class: 's-wood' }), s('rect', { x: 18, y: 104, width: 9, height: 48, class: 's-wood' }), s('rect', { x: 131, y: 104, width: 9, height: 48, class: 's-wood' }));
    svg.append(s('rect', { x: 206, y: 24, width: 126, height: 128, class: 's-rack' }));
    [66, 108].forEach(function (y) { svg.append(s('line', { x1: 206, x2: 332, y1: y, y2: y, class: 's-line' })); });
    [[2, 214, 34], [3, 253, 34], [4, 292, 34], [5, 214, 76], [6, 253, 76], [8, 292, 76], [9, 214, 118], [1, 253, 118], [0, 292, 118]].forEach(function (f) { svg.append(box(f[1], f[2], f[0], 's-file')); });
    svg.append(s('text', { x: 79, y: 174, 'text-anchor': 'middle', class: 's-cap' }, 'Desk = RAM'), s('text', { x: 79, y: 188, 'text-anchor': 'middle', class: 's-cap' }, 'fast, small'), s('text', { x: 269, y: 188, 'text-anchor': 'middle', class: 's-cap' }, 'slow, big'), s('text', { x: 269, y: 174, 'text-anchor': 'middle', class: 's-cap' }, 'Store room = disk'));
    var desk = [box(16, 64, 7, 's-file'), box(63, 64, 0, 's-file'), box(110, 64, 1, 's-file')]; svg.append.apply(svg, desk);
    var mover = box(214, 76, 5, 's-file s-move'); mover.style.visibility = 'hidden'; svg.append(mover);
    var out = el('p.feedback', { 'aria-live': 'polite' }, 'Tap a button to serve a customer.');
    host.append(svg, el('div.row', null,
      el('button', { type: 'button', onclick: function () { mover.style.visibility = 'hidden'; desk[1].classList.remove('s-hit'); void desk[1].getBoundingClientRect(); desk[1].classList.add('s-hit'); desk[0].style.opacity = 1; out.textContent = 'File 0 is on the desk. Served at once. This is a page hit.'; } }, 'Customer wants file 0'),
      el('button', { type: 'button', onclick: function () {
        desk[1].classList.remove('s-hit'); mover.style.visibility = 'visible'; mover.classList.remove('s-go'); void mover.getBoundingClientRect(); mover.classList.add('s-go'); desk[0].style.opacity = 0;
        out.textContent = 'File 5 is not on the desk. This is a page fault. A slow walk to the store room, and one file had to leave to make space.';
      } }, 'Customer wants file 5')), out);
  };

  /* 4. Simulator, with a mode where the learner picks the victim. */
  W.pagingSim = function (host) {
    var DEF = '7 0 1 2 0 3 0 4 2 3 0 3 2 1 2 0 1 7 0 1', id = 'sim' + Math.random().toString(36).slice(2, 7);
    var algo = 'FIFO', n = 3, refs = P.parseRefs(DEF).refs, res, pos = 0, timer = null, mine = null;
    var input = el('input', { id: id + 'r', type: 'text', inputmode: 'numeric', value: DEF, autocomplete: 'off', onchange: read });
    var err = el('p.bad', { role: 'alert' }), nOut = el('output', { 'for': id + 'n' }, '3');
    var range = el('input', { id: id + 'n', type: 'range', min: 1, max: 6, value: 3, oninput: function () { n = +range.value; nOut.textContent = n; reset(); } });
    var modes = [['FIFO', 'FIFO'], ['LRU', 'LRU'], ['OPT', 'Optimal'], ['ME', 'I choose']].map(function (m) {
      var b = el('button', { type: 'button', 'aria-pressed': String(m[0] === algo), onclick: function () { algo = m[0]; modes.forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); reset(); } }, m[1]); return b;
    });
    var view = el('div'), say = el('p.say', { 'aria-live': 'polite' }), tab = el('div'), cmp = el('div');
    var play = el('button', { type: 'button', onclick: function () { if (timer) stop(); else { if (pos >= refs.length) reset(); timer = setInterval(step, 1100); play.textContent = 'Pause'; step(); } } }, 'Play');
    var next = el('button.primary', { type: 'button', onclick: function () { stop(); step(); } }, 'Next step');
    var back = el('button', { type: 'button', onclick: function () { stop(); if (pos) { pos--; draw(); } } }, 'Back');
    var again = el('button', { type: 'button', onclick: reset }, 'Start again');

    function stop() { clearInterval(timer); timer = null; play.textContent = 'Play'; }
    function read() { var r = P.parseRefs(input.value); err.textContent = r.error; if (!r.error) { refs = r.refs; reset(); } }
    function reset() {
      stop(); pos = 0; cmp.textContent = '';
      res = algo === 'ME' ? null : P.simulate(algo, refs, n);
      mine = { frames: Array(n).fill(null), faults: 0, waiting: false, steps: [], reps: 0 };
      draw();
    }
    function step() {
      if (algo === 'ME') return myStep();
      if (pos < refs.length) { pos++; draw(); }
      if (pos >= refs.length) finish();
    }
    function finish() {
      stop();
      U.earn('1.34:sim', 10, 'You ran the simulator to the end.');
      compare();
    }
    function compare(own) {
      var rs = ['FIFO', 'LRU', 'OPT'].map(function (a) { return P.simulate(a, refs, n); }), rows = rs.map(function (r) { return [r.name, r.faults]; });
      if (own != null) rows.unshift(['You', own]);
      var max = Math.max.apply(null, rows.map(function (r) { return r[1]; }));
      U.fill(cmp, el('p.label', null, 'Page faults for the same requests and ' + n + (n === 1 ? ' tray' : ' trays') + ' (fewer is better)'), el('div.bars', null, rows.map(function (r) {
        return el('div.bar', null, el('span', null, r[0]), el('span.track', null, el('span.fillbar', { style: 'width:' + 100 * r[1] / max + '%' })), el('strong', null, String(r[1])));
      })));
    }
    /* "I choose": hits and free trays happen alone; the learner only picks who leaves. */
    function myStep() {
      if (mine.waiting || pos >= refs.length) return;
      var p = refs[pos], at = mine.frames.indexOf(p), free = mine.frames.indexOf(null);
      if (at !== -1) { mine.last = { hit: at, msg: 'File ' + p + ' is already on the desk. Hit.' }; pos++; }
      else if (free !== -1) { mine.frames[free] = p; mine.faults++; mine.last = { fresh: free, msg: 'File ' + p + ' goes into an empty tray. Fault.' }; pos++; }
      else { mine.waiting = true; stop(); }
      draw(); if (pos >= refs.length) end();
    }
    function myPick(v) {
      var at = mine.frames.indexOf(v), p = refs[pos]; mine.frames[at] = p; mine.faults++; mine.waiting = false;
      mine.last = { fresh: at, msg: 'You sent back file ' + v + ' and brought file ' + p + '. Fault.' }; pos++; draw(); if (pos >= refs.length) end();
    }
    function end() {
      stop(); var best = P.simulate('OPT', refs, n).faults; compare(mine.faults);
      say.textContent = mine.faults === best ? 'You matched Optimal with ' + best + ' faults. No method can do better.' : 'You had ' + mine.faults + ' faults. The best possible is ' + best + '. Start again and look further to the right before you choose.';
      U.earn('1.34:me', 10, 'You played the whole queue yourself.');
    }
    function draw() {
      var me = algo === 'ME', s = !me && pos ? res.steps[pos - 1] : null, last = me ? mine.last : null;
      U.fill(view, strip(refs, me ? pos : pos - 1),
        trays(me ? mine.frames : s ? s.frames : Array(n).fill(null), me ? { pick: mine.waiting ? myPick : null, fresh: mine.waiting ? -1 : last && last.fresh, hit: mine.waiting ? -1 : last && last.hit } : { fresh: s && !s.hit ? s.slot : -1, hit: s && s.hit ? s.slot : -1 }),
        el('p.count', null, 'Faults so far: ', el('strong', null, String(me ? mine.faults : pos ? res.steps.slice(0, pos).filter(function (x) { return !x.hit; }).length : 0))));
      say.textContent = me ? mine.waiting ? 'Customer wants file ' + refs[pos] + '. The desk is full. Tap the file you want to send back.' : last ? last.msg : 'Tap "Next step". When the desk is full, you decide who leaves.' : s ? explain(algo, s) : 'The desk is empty. Tap "Next step" to serve the first customer.';
      U.fill(tab, me ? null : table(res, pos));
      back.hidden = me; back.disabled = !pos; next.disabled = pos >= refs.length || (me && mine.waiting); play.disabled = me && mine.waiting;
    }
    host.append(el('div.seg', { role: 'group', 'aria-label': 'Method' }, modes),
      el('div.fields', null, el('div', null, el('label', { 'for': id + 'n' }, 'Trays (frames): ', nOut), range), el('div', null, el('label', { 'for': id + 'r' }, 'Requests (you can change them)'), input, err)),
      view, say, el('div.row', null, next, play, back, again, el('button', { type: 'button', onclick: function () { compare(); } }, 'Compare all three')), cmp, tab);
    reset();
  };

  /* 5. Coach: learner predicts every step of a solved example. */
  W.coach = function (host) {
    var refs = P.parseRefs(host.dataset.refs).refs, n = +host.dataset.frames, algo, res, pos, phase, body = el('div'), msg = el('p.say', { 'aria-live': 'polite' }), slips;
    var RULE = { FIFO: 'FIFO: remove the file that arrived first.', LRU: 'LRU: remove the file whose last use is furthest to the left.', OPT: 'Optimal: remove the file whose next use is furthest to the right.' };
    var tabs = ['FIFO', 'LRU', 'OPT'].map(function (a) { return el('button', { type: 'button', onclick: function () { start(a); } }, P.NAMES[a]); });
    function start(a) { algo = a; res = P.simulate(a, refs, n); pos = 0; phase = 'hit'; slips = 0; tabs.forEach(function (b) { b.setAttribute('aria-pressed', b.textContent === P.NAMES[a]); }); msg.textContent = RULE[a]; draw(); }
    function advance(note) { msg.textContent = (note || '') + explain(algo, res.steps[pos]); pos++; phase = 'hit'; draw(); }
    function guessHit(h) {
      var s = res.steps[pos];
      if (h !== s.hit) { slips++; msg.textContent = s.hit ? 'Look at the trays again. File ' + s.page + ' is already there.' : 'Look at the trays again. File ' + s.page + ' is not in any of them.'; return; }
      if (!s.hit && s.victim !== null) { phase = 'victim'; msg.textContent = 'Right, a fault. The desk is full. ' + RULE[algo] + ' Tap that file.'; draw(); } else advance('Right. ');
    }
    function guessVictim(p) {
      var s = res.steps[pos]; if (p === s.victim) return advance('Right. ');
      slips++;
      var f = s.facts.filter(function (x) { return x.page === p; })[0], v = s.facts.filter(function (x) { return x.page === s.victim; })[0];
      if (algo === 'OPT' && f.next === v.next) return msg.textContent = 'File ' + p + ' is also a valid choice: this is a tie. Both are never needed again. We follow the older one, file ' + s.victim + '.';
      msg.textContent = algo === 'FIFO' ? 'Not file ' + p + '. It arrived at ' + nth(f.loaded) + '. Someone arrived earlier.' : algo === 'LRU' ? 'Not file ' + p + '. It was last used at ' + nth(f.used) + '. Someone has waited longer.' : 'Not file ' + p + '. It is needed again at ' + nth(f.next) + '. Someone is needed later than that, or never.';
    }
    function draw() {
      var done = pos >= refs.length, prev = pos ? res.steps[pos - 1] : null, fr = prev ? prev.frames : Array(n).fill(null);
      U.fill(body, strip(refs, done ? refs.length : pos), trays(fr, { pick: phase === 'victim' ? guessVictim : null }),
        done ? el('div', null, el('p.verdict.good', null, 'Answer. ' + totals(res)), el('p', null, slips ? 'You had ' + slips + (slips === 1 ? ' slip' : ' slips') + ' on the way. Try it again for a clean run.' : 'A clean run. No slips.')) :
          phase === 'victim' ? el('div.row', null, el('button', { type: 'button', onclick: function () { slips++; advance(); } }, 'Show me')) :
            el('div', null, el('p.ask', null, 'Step ' + (pos + 1) + '. Customer wants file ' + refs[pos] + '. Hit or fault?'), el('div.row', null, el('button', { type: 'button', onclick: function () { guessHit(true); } }, 'Hit'), el('button', { type: 'button', onclick: function () { guessHit(false); } }, 'Fault'), el('button', { type: 'button', onclick: function () { slips++; advance(); } }, 'Show me'))),
        table(res, pos));
      if (done) U.earn('1.34:coach:' + algo, 10, 'Solved with ' + P.NAMES[algo] + '.');
    }
    host.append(el('div.seg', { role: 'group', 'aria-label': 'Method' }, tabs), msg, body); start('FIFO');
  };

  /* Finished tables for the reference section. Computed here, never typed by hand. */
  W.solution = function (host) {
    var r = P.simulate(host.dataset.algo, P.parseRefs(host.dataset.refs).refs, +host.dataset.frames);
    host.append(table(r), el('p.count', null, totals(r)));
  };

  /* Endless practice with a checked answer. */
  W.pagingDrill = function (host) {
    var q, ASK = { faults: 'page faults', hits: 'page hits', replacements: 'page replacements' }, body = el('div');
    function make() {
      var a = ['FIFO', 'LRU', 'OPT'][Math.floor(Math.random() * 3)], n = Math.random() < .7 ? 3 : 4, k = ['faults', 'faults', 'hits', 'replacements'][Math.floor(Math.random() * 4)], r;
      do r = P.simulate(a, P.randomRefs(n === 3 ? 10 : 12, n + 2), n); while (r.hits < 2 || r.replacements < 2);
      q = { r: r, k: k }; draw();
    }
    function draw() {
      var inp = el('input', { type: 'number', min: 0, max: 30, inputmode: 'numeric', 'aria-label': 'Your answer' }), out = el('div.feedback', { 'aria-live': 'polite' });
      var form = el('form.row', { onsubmit: function (e) {
        e.preventDefault(); if (inp.value === '') return; var v = +inp.value, r = q.r, good = v === r[q.k], tip = '';
        if (!good) {
          tip = Object.keys(ASK).filter(function (k) { return r[k] === v; }).map(function (k) { return 'You counted ' + ASK[k] + '. The question asks for ' + ASK[q.k] + '.'; })[0];
          tip = tip || ['FIFO', 'LRU', 'OPT'].filter(function (a) { return a !== r.algo && P.simulate(a, r.refs, r.n)[q.k] === v; }).map(function (a) { return 'That is the answer for ' + P.NAMES[a] + '. The question says ' + r.name + '.'; })[0] || 'Compare your table with this one, column by column. The first difference is the mistake.';
        }
        inp.disabled = true; form.querySelector('button').disabled = true;
        U.fill(out, el('p.verdict' + (good ? '.good' : '.bad'), null, good ? 'Correct.' : 'The answer is ' + r[q.k] + '. ' + tip), table(r), el('p.count', null, totals(r)));
      } }, inp, el('button.primary', { type: 'submit' }, 'Check'));
      U.fill(body, el('p.question', null, 'Exam-style. Requests: ', el('strong', null, q.r.refs.join(' ')), '. Frames: ', el('strong', null, String(q.r.n)), ', all empty at the start. How many ', el('strong', null, ASK[q.k]), ' with ', el('strong', null, q.r.name), '?'), form, out);
    }
    host.append(body, el('button', { type: 'button', onclick: make }, 'New question')); make();
  };

  CSQ.pagingExplain = explain;
})();
