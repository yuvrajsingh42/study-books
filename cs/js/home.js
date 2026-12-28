/* Home page: passbook, revision due today, map, lesson lists, backup. */
window.CSQ.runHome = function () {
  var CSQ = window.CSQ, S = CSQ.store, U = CSQ.ui, el = U.el, $ = function (id) { return document.getElementById(id); };
  U.topbar('');
  function builtIn(c) { return c.lessons.map(function (l, i) { return c.n + '.' + (i + 1); }).filter(function (id) { return CSQ.built[id]; }); }
  function doneIn(c) { return c.lessons.filter(function (l, i) { var r = S.load().lessons[c.n + '.' + (i + 1)]; return r && r.done; }).length; }

  function passbook() {
    var st = S.load(), total = CSQ.chapters.reduce(function (n, c) { return n + c.lessons.length; }, 0), done = CSQ.chapters.reduce(function (n, c) { return n + doneIn(c); }, 0), today = S.today(), week = [];
    for (var i = 6; i >= 0; i--) { var d = S.addDays(today, -i), on = st.days.indexOf(d) !== -1; week.push(el('span' + (on ? '.on' : ''), { title: d + (on ? ': studied' : ': no study') }, 'SMTWTFS'[new Date(d + 'T12:00').getDay()])); }
    U.fill($('passbook'), el('p.pb-title', null, 'Passbook'),
      row('Points', st.points), row('Day streak', S.streak(st, today)), row('Lessons finished', done + ' of ' + total), row('Mistakes to revise', Object.keys(st.mistakes).length),
      el('div.week', { role: 'img', 'aria-label': 'Studied on ' + st.days.filter(function (d) { return d >= S.addDays(today, -6); }).length + ' of the last 7 days' }, week));
    function row(a, b) { return el('div.pb-row', null, el('span', null, a), el('strong', null, String(b))); }
    var ids = Object.keys(CSQ.built).sort(function (a, b) { a = a.split('.'); b = b.split('.'); return a[0] - b[0] || a[1] - b[1]; }), next = ids.filter(function (id) { return !(st.lessons[id] && st.lessons[id].done); })[0] || ids[0], seen = st.lessons[next];
    var c = CSQ.chapters[+next.split('.')[0] - 1], name = c.lessons[+next.split('.')[1] - 1][0];
    U.fill($('start'), el('a.btn.primary', { href: CSQ.urlOf(next) }, (seen ? seen.done ? 'Read again: ' : 'Continue: ' : 'Start: ') + name.split(':')[0]));
  }

  /* Load only the lesson files that hold today's questions. */
  function due() {
    var need = S.due(S.load(), S.today()).map(CSQ.fileOf).filter(Boolean);
    CSQ.loadFiles('', need, showDue);
  }
  function showDue() {
    var ids = S.due(S.load(), S.today()).filter(function (q) { return CSQ.questions[q]; }), host = $('due');
    if (!ids.length) return U.fill(host);
    var i = 0, box = el('div');
    function show() {
      if (i >= ids.length) { U.fill(box, el('p.verdict.good', null, 'Revision finished for today.')); passbook(); return; }
      var nx = el('button', { type: 'button', hidden: true, onclick: function () { i++; show(); } }, i + 1 < ids.length ? 'Next question' : 'Finish');
      U.fill(box, CSQ.quizCard(CSQ.questions[ids[i]], { review: true, number: i + 1, onanswer: function () { nx.hidden = false; passbook(); } }).root, nx);
    }
    U.fill(host, el('h2', null, 'Mistake notebook'), el('p', null, ids.length === 1 ? 'One old mistake is ready for another try.' : ids.length + ' old mistakes are ready for another try.'), box);
    show();
  }

  var rooms = [];
  function map() {
    var host = $('map'), NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'), path = document.createElementNS(NS, 'path');
    svg.setAttribute('aria-hidden', 'true'); svg.append(path); host.append(svg);
    rooms = CSQ.chapters.map(function (c) {
      var b = el('button.room' + (builtIn(c).length ? '.open' : ''), { type: 'button', 'aria-pressed': 'false', onclick: function () { room(c, true); } },
        el('span.coin', null, String(c.n)), el('span.lbl', null, el('span.place', null, c.place), el('span.topic', null, c.name), el('span.state', null, builtIn(c).length ? 'Open' : 'Coming later')));
      host.append(b); return b;
    });
    function layout() {
      var cols = host.clientWidth < 620 ? 2 : host.clientWidth < 900 ? 3 : 5;
      host.style.gridTemplateColumns = 'repeat(' + cols + ', minmax(0, 1fr))';
      rooms.forEach(function (r, i) { var y = Math.floor(i / cols), x = i % cols; r.style.gridRow = y + 1; r.style.gridColumn = (y % 2 ? cols - 1 - x : x) + 1; });
      var o = host.getBoundingClientRect(), pts = rooms.map(function (r) { var q = r.querySelector('.coin').getBoundingClientRect(); return [q.left + q.width / 2 - o.left, q.top + q.height / 2 - o.top]; });
      svg.setAttribute('viewBox', '0 0 ' + o.width + ' ' + o.height); path.setAttribute('d', 'M' + pts.map(function (p) { return p.join(' '); }).join('L'));
    }
    layout(); new ResizeObserver(layout).observe(host);
  }

  function room(c, jump) {
    rooms.forEach(function (r, i) { r.setAttribute('aria-pressed', String(i === c.n - 1)); });
    var host = $('rooms'), groups = c.groups || [[null, 1]];
    U.fill(host, el('h2', null, c.place + ': ' + c.name),
      el('p', null, c.lessons.length ? c.lessons.length + ' lessons. ' + doneIn(c) + ' finished, ' + builtIn(c).length + ' ready to open.' : 'Full mock tests for all three exams. These come after the chapters.'),
      groups.map(function (g, k) {
        var from = g[1], to = groups[k + 1] ? groups[k + 1][1] - 1 : c.lessons.length;
        if (!c.lessons.length) return null;
        return el('div.group', null, g[0] ? el('h3', null, g[0]) : null, el('ol.lessons', { start: from }, c.lessons.slice(from - 1, to).map(function (l, i) {
          var id = c.n + '.' + (from + i), rec = S.load().lessons[id], url = CSQ.urlOf(id);
          return el('li' + (url ? '.ready' : ''), null, el('span.no', null, id), url ? el('a', { href: url }, l[0]) : el('span', null, l[0]), l[1] ? el('span.key', null, 'Important topic') : null, rec && rec.done ? el('span.done', null, 'Finished') : null);
        })));
      }),
      CSQ.ends[c.n] ? el('div.group', null, el('h3', null, 'Finish the chapter'), el('ul.lessons', null, [['sheet', 'One-page revision sheet', 'Print it or read it before the exam'], ['boss', 'Boss battle: 30 questions with a clock', S.load().boss[c.n] ? 'Best: ' + S.load().boss[c.n].got + ' of ' + S.load().boss[c.n].max + ' marks' : ''], ['written', 'Two written questions', 'NABARD style, with model answers']].map(function (p) { return el('li.ready', null, el('span.no', null, '\u2605'), el('a', { href: 'chapters/end.html?ch=' + c.n + '&part=' + p[0] }, p[1]), p[2] ? el('span.done', null, p[2]) : null); }))) : null);
    if (jump) { host.focus({ preventScroll: true }); host.scrollIntoView({ block: 'start' }); }
  }

  function openBackup(t) {
    var s = null, msg = $('backup-msg'); try { s = S.clean(JSON.parse(t)); } catch (x) { }
    if (!s) { msg.textContent = 'This is not a CS Quest backup. Your progress was not changed.'; return; }
    U.fill(msg, 'Replace the progress in this browser (' + S.load().points + ' points) with the backup (' + s.points + ' points)? ',
      el('button', { type: 'button', onclick: function () { S.replace(s); passbook(); due(); room(CSQ.chapters[0]); msg.textContent = 'Backup opened. Your progress is back.'; } }, 'Yes, replace it'), ' ',
      el('button', { type: 'button', onclick: function () { msg.textContent = 'Nothing was changed.'; } }, 'No'));
  }
  $('export').addEventListener('click', function () {
    var text = JSON.stringify(S.load(), null, 1);
    if (CSQ.web) { /* the web page may not start a download, so the backup is text to copy */
      var box = el('textarea', { rows: '5', readonly: '', 'aria-label': 'Backup text' }); box.value = text;
      var copy = el('button', { type: 'button', onclick: function () { box.select(); navigator.clipboard.writeText(text).then(function () { copy.textContent = 'Copied'; }, function () { copy.textContent = 'Select the text and copy it'; }); } }, 'Copy');
      U.fill($('backup-msg'), 'Copy this text and keep it in a note or a message to yourself. ', box, copy); return;
    }
    var a = el('a', { href: URL.createObjectURL(new Blob([text], { type: 'application/json' })), download: 'cs-quest-backup-' + S.today() + '.json' });
    document.body.append(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000); $('backup-msg').textContent = 'Backup file made. Look in your downloads folder.';
  });
  $('import').addEventListener('change', function (e) {
    var f = e.target.files[0]; if (!f) return;
    f.text().then(openBackup).finally(function () { e.target.value = ''; });
  });
  if (CSQ.web) {
    $('export').textContent = 'Show my backup text';
    var paste = el('textarea', { id: 'paste', rows: '3', 'aria-label': 'Paste backup text here', placeholder: 'Paste backup text here' });
    $('backup-msg').before(paste, el('button', { type: 'button', id: 'paste-go', onclick: function () { openBackup(paste.value); } }, 'Open pasted backup'));
  }

  passbook(); due(); map(); room(CSQ.chapters[0]);
};
