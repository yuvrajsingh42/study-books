/* Turns lesson data into a lesson page. The same data also makes the print book.
   Lesson files call CSQ.lesson({...}). See data/ch01a.js for the format. */
(function (g) {
  var CSQ = g.CSQ = g.CSQ || {};
  CSQ.lessons = CSQ.lessons || {};

  /* Short question form: [stem, [[right, why], [wrong, why], [wrong, why], [wrong, why]], extra, twin]
     The first option is the right one; the quiz card shuffles them. extra: {trap, passage, c}. c() recomputes the right answer. */
  function expand(id, a) {
    var x = a[2] || {}, q = { id: id, stem: a[0], options: a[1].map(function (o, i) { return i ? { t: o[0], why: o[1] } : { t: o[0], ok: true, why: o[1] }; }) };
    for (var k in x) q[k] = x[k];
    if (a[3]) q.twin = expand(id + 'b', a[3]);
    return q;
  }
  CSQ.lesson = function (L) {
    CSQ.lessons[L.id] = L;
    L.questions = L.q.concat(L.extra || []).map(function (a, i) { return expand(L.id + '.' + (i + 1), a); });
    CSQ.addQuestions(L.questions);
  };
  /* End of a chapter: ten boss questions for each exam. Ids look like 1.B.7. */
  CSQ.ends_data = {};
  CSQ.bossParts = [{ name: 'UGC NET style', right: 2, wrong: 0, sec: 72 }, { name: 'NABARD style', right: 1, wrong: -.25, sec: 60 }, { name: 'ASRB style', right: 3, wrong: -1, sec: 72 }];
  CSQ.bossMinutes = function () { return CSQ.bossParts.reduce(function (n, p) { return n + p.sec * 10; }, 0) / 60; };
  /* answers: 30 values, true = right, false = wrong, null = empty */
  CSQ.bossScore = function (answers) {
    var r = { got: 0, max: 0, bad: 0 };
    r.parts = CSQ.bossParts.map(function (p, i) { var a = answers.slice(i * 10, i * 10 + 10), x = { right: a.filter(function (v) { return v === true; }).length, wrong: a.filter(function (v) { return v === false; }).length, max: 10 * p.right }; x.empty = 10 - x.right - x.wrong; x.got = x.right * p.right + x.wrong * p.wrong; r.got += x.got; r.max += x.max; r.bad += x.wrong + x.empty; return x; });
    return r;
  };
  CSQ.chapterEnd = function (E) { E.questions = E.ugc.concat(E.nabard, E.asrb).map(function (a, i) { return expand(E.ch + '.B.' + (i + 1), a); }); CSQ.ends_data[E.ch] = E; CSQ.addQuestions(E.questions); };
  /* The data file that holds a question */
  CSQ.fileOf = function (q) { var p = q.split('.'), f = p[1] === 'B' ? CSQ.ends[p[0]] : CSQ.built[p[0] + '.' + p[1]]; return f && (/\.html$/.test(f) ? 'ch01-34' : f); };
  /* Load lesson files one after another, then call back. Works from file:// because it uses script tags. */
  CSQ.loadFiles = function (root, names, cb) {
    names = names.filter(function (n, i) { return names.indexOf(n) === i; });
    (function next() {
      if (!names.length) return cb();
      var s = document.createElement('script'); s.src = root + 'data/' + names.shift() + '.js'; s.onload = s.onerror = next; document.head.appendChild(s);
    })();
  };
  CSQ.urlOf = function (id) { var b = CSQ.built[id]; return !b ? null : /\.html$/.test(b) ? b : 'chapters/lesson.html?id=' + id; };
  if (!g.document) return;

  var U = CSQ.ui, el = U.el;
  function html(s, tag) { var n = document.createElement(tag || 'div'); n.innerHTML = s; return n; } /* only used on the book's own text */
  function wid(w) { var h = el('div.panel'); if (w) CSQ.widgets[w[0]](h, w[1] || {}); return h; }
  function step(nav, h, kids, extra) { return el('section.step', { 'data-nav': nav, 'data-extra': extra ? '1' : null }, el('h2', null, h), kids); }
  function terms(t) { return t ? el('dl.terms', null, t.map(function (x) { return el('div', null, el('dt', null, x[0], x[1] ? [' ', el('span', { lang: 'hi' }, '(' + x[1] + ')')] : null), html(x[2], 'dd')); })) : null; }
  function confuse(rows) {
    return el('div.scroll', { tabindex: '0', role: 'region', 'aria-label': 'Comparison table' }, el('table.compare.pairs', null, html('<tr><th scope="col">This</th><th scope="col">Not this</th><th scope="col">How to tell</th></tr>', 'thead'),
      el('tbody', null, rows.map(function (r) { return el('tr', null, html('<strong>' + r[0] + '</strong>', 'td'), html('<strong>' + r[1] + '</strong>', 'td'), html(r[2], 'td')); }))));
  }
  CSQ.bookParts = { html: html, terms: terms, confuse: confuse };

  function quiz(L, from, to) { var h = el('div', { 'data-ids': L.questions.slice(from, to).map(function (q) { return q.id; }).join(' ') }); CSQ.widgets.quiz(h); return h; }

  function build(main, L) {
    var ch = CSQ.chapters[+L.id.split('.')[0] - 1], no = L.id.split('.')[1], ids = ch.lessons.map(function (x, i) { return ch.n + '.' + (i + 1); }), nx = ids.slice(ids.indexOf(L.id) + 1).filter(function (i) { return CSQ.built[i]; })[0];
    document.title = L.id + ' ' + L.title + ' | CS Quest'; document.body.dataset.crumb = L.id + ' ' + L.title;
    var trapHost = el('div', { 'data-items': (L.trap.words || []).join('\n') }); if (L.trap.words) CSQ.widgets.trapWords(trapHost);
    main.append(
      el('header.lesson-head', null, el('p.where', null, ch.name + ', lesson ' + no), el('h1', null, L.title),
        el('p.facts', null, el('span', null, 'About ' + (L.min || 10) + ' minutes'), L.key ? el('span.key', null, 'Important topic') : null, el('span', null, L.exams || 'UGC NET, NABARD, ASRB'))),
      el('nav.steps', { 'aria-label': 'Lesson steps' }),
      step('Puzzle', L.puzzle.h, [html(L.puzzle.p), (function () { var h = el('div'); CSQ.widgets.guess(h, { opts: L.puzzle.opts, key: L.id }); return h; })()]),
      step('Story', L.story.h, [html(L.story.p), L.story.fig ? html(L.story.fig, 'figure') : null, L.story.w ? wid(L.story.w) : null, terms(L.story.terms)]),
      step('Meaning', 'What it means, in two lines', [el('p.meaning', null, html(L.mean[0], 'span'), el('br'), html(L.mean[1], 'span')), L.mean[2] ? html(L.mean[2]) : null]),
      step('Play', L.play.h, [html(L.play.p), wid(L.play.w)]),
      step('Solved example', L.solve.h, [html(L.solve.p), wid(['reveal', { steps: L.solve.steps, key: L.id }])]),
      step('Memory trick', L.trick.h, [html(L.trick.p), el('h3', null, 'When the trick fails'), el('ul', null, L.trick.fails.map(function (f) { return html(f, 'li'); }))]),
      step('Don\u2019t confuse', 'Pairs that look the same', [confuse(L.confuse)]),
      step('Exam trap', 'Where marks are lost', [html(L.trap.p, 'div'), L.trap.words ? el('p', null, 'Now slow down. Tap the one word that changes the answer.') : null, trapHost]),
      step('5 questions', 'Five questions, easy to exam level', [quiz(L, 0, 5)]),
      step('Summary', 'Three lines to remember', [el('ol.three', null, L.sum.map(function (s) { return html(s, 'li'); })), el('div.row', null, el('button.primary', { id: 'finish', type: 'button' }, 'Finish this lesson'), nx ? el('a.btn', { href: '../' + CSQ.urlOf(nx) }, 'Go to lesson ' + nx) : CSQ.ends[ch.n] ? el('a.btn', { href: 'end.html?ch=' + ch.n + '&part=boss' }, 'Go to the boss battle') : el('a.btn', { href: '../index.html' }, 'Back to the map'))]),
      L.extra ? step('More practice', L.key ? 'More practice for an important topic' : 'More practice', [quiz(L, 5)], true) : '',
      step('Reference', 'Reference: the full topic', [html(L.ref)], true));
    main.querySelectorAll('.step:nth-of-type(8) > div:first-of-type').forEach(function (d) { d.classList.add('trap'); });
    CSQ.startLesson(L.id);
  }
  CSQ.openLesson = function (main, id) {
    var f = CSQ.built[id];
    if (!f || /\.html$/.test(f)) { main.append(el('h1', null, 'This lesson is not ready yet'), el('p', null, el('a', { href: '../index.html' }, 'Back to the map'))); return; }
    CSQ.loadFiles('../', [f], function () { build(main, CSQ.lessons[id]); });
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
