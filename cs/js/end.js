/* End of a chapter: revision sheet, boss battle, written questions. Opened as chapters/end.html?ch=1&part=boss
   The data comes from CSQ.chapterEnd({...}) in data/ch01end.js. Questions have ids like 1.B.7. */
(function () {
  var CSQ = window.CSQ, S = CSQ.store, U = CSQ.ui, el = U.el;
  var PARTS = { sheet: 'Revision sheet', boss: 'Boss battle', written: 'Written questions' };
  function html(s, tag) { var n = document.createElement(tag || 'div'); n.innerHTML = s; return n; } /* only used on the book's own text */
  function read(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function keep(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }

  CSQ.openEnd = function (main, ch, part) {
    var c = CSQ.chapters[+ch - 1], f = CSQ.ends[ch];
    if (!c || !f || !PARTS[part]) { U.topbar('../'); main.append(el('h1', null, 'This page is not ready yet'), el('p', null, el('a', { href: '../index.html' }, 'Back to the map'))); return; }
    document.title = PARTS[part] + ': ' + c.name + ' | CS Quest'; U.topbar('../', PARTS[part]);
    CSQ.loadFiles('../', [f], function () {
      main.append(el('nav.row.endnav', { 'aria-label': 'End of chapter' }, Object.keys(PARTS).map(function (p) { return el('a.btn' + (p === part ? '.primary' : ''), { href: 'end.html?ch=' + ch + '&part=' + p, 'aria-current': p === part ? 'page' : null }, PARTS[p]); })));
      ({ sheet: sheet, boss: boss, written: written })[part](main, CSQ.ends_data[ch], c);
    });
  };

  function sheet(main, d, c) {
    main.append(el('div.sheet', null, el('h1', null, c.name + ' on one page'), html(d.sheet)),
      CSQ.web ? el('p.small', null, 'To print this sheet, use the PDF book. A web page like this one cannot print.') : el('div.row', null, el('button.primary', { type: 'button', onclick: function () { print(); } }, 'Print this page')));
  }

  /* ---- boss battle ---- */
  function boss(main, d, c) {
    var KEY = 'csquest.boss.' + d.ch, run = read(KEY), ids = d.questions.map(function (q) { return q.id; }), total = CSQ.bossMinutes(), clock, box = el('div');
    var best = (S.load().boss || {})[d.ch];
    main.append(el('h1', null, 'Boss battle: ' + c.name), box);
    if (run && run.order && run.order.length === ids.length && run.order.every(function (o) { return CSQ.questions[o[0]]; })) play(); else intro();

    function intro() {
      U.fill(box, el('p', null, d.questions.length + ' new questions in ' + total + ' minutes. Ten for each exam. You see the answers only at the end, as in the real test.'),
        el('div.scroll', { tabindex: '0' }, el('table.compare.num', null, html('<tr><th>Part</th><th>Right</th><th>Wrong</th></tr>', 'thead'), el('tbody', null, CSQ.bossParts.map(function (p) { return el('tr', null, el('td', null, p.name), el('td', null, '+' + p.right), el('td', null, p.wrong ? '\u2212' + -p.wrong : '0')); })))),
        el('p.small', null, 'NABARD takes away one quarter of the marks of a question for a wrong answer (advertisement of December 2026). In the real paper some questions carry 2 marks and some 1 mark. Here each NABARD question carries 1 mark. All questions are exam-style, not from past papers.'),
        best ? el('p', null, 'Your best result: ', el('strong', null, best.got + ' of ' + best.max + ' marks'), '.') : null,
        el('button.primary', { type: 'button', onclick: function () { run = { end: Date.now() + total * 60000, at: 0, order: d.questions.map(function (q) { return [q.id, U.shuffle([0, 1, 2, 3])]; }), ans: {} }; keep(KEY, run); play(); } }, 'Start the clock'));
    }
    function partOf(i) { return CSQ.bossParts[Math.floor(i / 10)]; }
    function play() {
      var time = el('strong.clock', { role: 'timer' }), say = el('p.small', { 'aria-live': 'polite' }), qbox = el('div'), dots = el('div.palette', { role: 'group', 'aria-label': 'Go to a question' }), warned = false, sure = false;
      U.fill(box, el('div.bosshead', null, time, el('span', null)), qbox, el('h2', null, 'All questions'), dots, say);
      function tick() {
        var left = Math.max(0, Math.ceil((run.end - Date.now()) / 1000));
        time.textContent = Math.floor(left / 60) + ':' + ('0' + left % 60).slice(-2) + ' left';
        if (left <= 300 && !warned) { warned = true; time.classList.add('late'); say.textContent = 'Five minutes or less are left.'; }
        if (!left) finish(true);
      }
      clock = setInterval(tick, 1000); show(); if (clock) tick();
      function show() {
        var i = run.at, o = run.order[i], q = CSQ.questions[o[0]], p = partOf(i);
        box.querySelector('.bosshead span').textContent = p.name + ', +' + p.right + ' / ' + (p.wrong ? '\u2212' + -p.wrong : '0');
        U.fill(qbox, el('article.mcq', null, el('p.mcq-tag', null, 'Question ' + (i + 1) + ' of ' + run.order.length + '. Exam-style'),
          q.passage ? el('p.passage', null, U.rich(q.passage)) : null, q.code ? el('pre.prog', { tabindex: '0' }, el('code', null, q.code)) : null, el('p.question', null, U.rich(q.stem)),
          el('div.options', null, o[1].map(function (k, n) { return el('button.option', { type: 'button', 'aria-pressed': String(run.ans[q.id] === k), onclick: function () { if (run.ans[q.id] === k) delete run.ans[q.id]; else run.ans[q.id] = k; keep(KEY, run); show(); } }, el('span.letter', null, 'ABCD'[n]), el('span', null, q.options[k].t)); })),
          el('p.small', null, 'Tap the chosen answer again to leave the question empty.')),
          el('div.pager', null, i ? el('button', { type: 'button', onclick: function () { go(i - 1); } }, 'Back') : null, i < run.order.length - 1 ? el('button.primary', { type: 'button', onclick: function () { go(i + 1); } }, 'Next') : el('button.primary', { type: 'button', onclick: ask }, 'Finish the battle')));
        U.fill(dots, run.order.map(function (x, n) { return el('button' + (run.ans[x[0]] != null ? '.seen' : ''), { type: 'button', 'aria-label': 'Question ' + (n + 1) + (run.ans[x[0]] != null ? ', answered' : ', empty'), 'aria-current': n === i ? 'step' : null, onclick: function () { go(n); } }, String(n + 1)); }));
      }
      function go(n) { run.at = n; sure = false; keep(KEY, run); show(); box.scrollIntoView({ block: 'start' }); }
      function ask() {
        var open = run.order.length - Object.keys(run.ans).length;
        if (open && !sure) { sure = true; say.textContent = open + (open === 1 ? ' question is' : ' questions are') + ' still empty. Tap "Finish the battle" again to finish anyway.'; U.toast(say.textContent); return; }
        finish(false);
      }
    }
    function finish(late) {
      clearInterval(clock); clock = null; keep(KEY, null);
      var st = S.load(), r = CSQ.bossScore(run.order.map(function (o) { var k = run.ans[o[0]]; return k == null ? null : !!CSQ.questions[o[0]].options[k].ok; }));
      run.order.forEach(function (o) { var k = run.ans[o[0]]; if (k == null || !CSQ.questions[o[0]].options[k].ok) S.wrong(st, o[0], S.today()); });
      st.boss = st.boss || {}; var old = st.boss[d.ch]; if (!old || r.got > old.got) st.boss[d.ch] = { got: r.got, max: r.max };
      S.touch(st, S.today()); S.save(); if (Object.keys(run.ans).length) U.earn('boss:' + d.ch, 100, 'Boss battle finished.');
      U.fill(box, el('p.verdict' + (r.got >= r.max * .6 ? '.good' : '.bad'), null, (late ? 'The time is over. ' : '') + 'You got ' + r.got + ' of ' + r.max + ' marks.'),
        el('div.scroll', { tabindex: '0' }, el('table.compare.num', null, html('<tr><th>Part</th><th>Right</th><th>Wrong</th><th>Empty</th><th>Marks</th></tr>', 'thead'), el('tbody', null, r.parts.map(function (p, i) { return el('tr', null, el('td', null, CSQ.bossParts[i].name), el('td', null, String(p.right)), el('td', null, String(p.wrong)), el('td', null, String(p.empty)), el('td', null, p.got + ' of ' + p.max)); })))),
        el('p', null, r.bad ? 'Wrong and empty questions are now in your mistake notebook. They come back tomorrow.' : 'No mistakes at all.'),
        el('div.row', null, el('button', { type: 'button', onclick: function () { best = S.load().boss[d.ch]; intro(); window.scrollTo(0, 0); } }, 'Fight again'), el('a.btn', { href: '../index.html' }, 'Back to the map')),
        el('h2', null, 'Every question explained'),
        run.order.map(function (o, i) {
          var q = CSQ.questions[o[0]], k = run.ans[o[0]], ok = k != null && q.options[k].ok;
          return el('details.review', null, el('summary', null, (i + 1) + '. ' + (k == null ? 'Empty' : ok ? 'Right' : 'Wrong') + ': ', U.rich(q.stem)), q.passage ? el('p.passage', null, U.rich(q.passage)) : null, q.code ? el('pre.prog', { tabindex: '0' }, el('code', null, q.code)) : null,
            el('ul.whys', null, o[1].map(function (n, z) { var x = q.options[n]; return el('li', null, el('strong', null, 'ABCD'[z] + '. ' + x.t + (x.ok ? ' (correct)' : '') + (n === k ? ' (your choice)' : '') + ' '), x.why); })));
        }));
      window.scrollTo(0, 0);
    }
  }

  /* ---- written questions ---- */
  function written(main, d) {
    main.append(el('h1', null, 'Written questions'), el('p', null, 'NABARD style. Write first, then look. Plan about 20 minutes: 3 for notes, 15 for writing, 2 for checking.'));
    d.written.forEach(function (w, i) {
      var KEY = 'csquest.written.' + d.ch + '.' + (i + 1), count = el('p.small', { 'aria-live': 'polite' }), out = el('div'), t = el('textarea', { rows: '12', 'aria-label': 'Your answer to question ' + (i + 1), oninput: function () { keep(KEY, t.value); words(); } });
      t.value = read(KEY) || '';
      function words() { var n = (t.value.match(/\S+/g) || []).length; count.textContent = n + ' words. Your text is saved in this browser only.'; }
      words();
      var b = el('button.primary', { type: 'button', onclick: function () { b.remove(); show(); } }, 'Show the model answer');
      function show() {
        var sum = el('p.score', { role: 'status' }), got = {};
        function add() { var g = w.points.reduce(function (n, p, k) { return n + (got[k] ? p[1] : 0); }, 0), m = w.points.reduce(function (n, p) { return n + p[1]; }, 0); sum.textContent = 'Your own estimate: ' + g + ' of ' + m + ' marks.'; }
        U.fill(out, el('h3', null, 'Model answer'), html(w.model), el('h3', null, 'Marking points'), el('p', null, 'Read your own answer again. Tick only what you really wrote.'),
          w.points.map(function (p, k) { return el('label.tick', null, el('input', { type: 'checkbox', onchange: function (e) { got[k] = e.target.checked; add(); } }), ' ' + p[0] + ' (' + p[1] + (p[1] === 1 ? ' mark)' : ' marks)')); }), sum);
        add(); U.earn('written:' + d.ch + '.' + (i + 1), 20, 'You compared your answer.');
      }
      main.append(el('section.written', null, el('h2', null, 'Question ' + (i + 1)), el('p.question', null, w.q), t, count, b, out));
    });
  }
})();
