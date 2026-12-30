/* One MCQ card, used by lessons, practice and the mistake notebook.
   Question: {id, stem, trap?, passage?, options:[{t, ok?, why}], twin?} */
(function () {
  var CSQ = window.CSQ, S = CSQ.store, U = CSQ.ui, el = U.el;
  CSQ.questions = CSQ.questions || {};
  CSQ.addQuestions = function (list) { list.forEach(function (q) { CSQ.questions[q.id] = q; if (q.twin) CSQ.questions[q.twin.id] = q.twin; }); };

  /* opt: {number, points, onanswer(ok), review} */
  function card(q, opt) {
    opt = opt || {};
    var answered = false, locked = !!q.trap, chosen = null;
    var stem = el('div.stem'), out = el('div.feedback', { 'aria-live': 'polite' }), hint = el('p.lock');
    var check = el('button.primary', { type: 'button', disabled: true, onclick: submit }, 'Check my answer');
    var btns = U.shuffle(q.options).map(function (o, i) {
      var b = el('button.option', { type: 'button', 'aria-pressed': 'false', disabled: locked }, el('span.letter', null, 'ABCD'[i]), el('span', null, o.t));
      b.opt = o; b.letter = 'ABCD'[i];
      b.addEventListener('click', function () {
        if (answered) return;
        chosen = b; btns.forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); check.disabled = false;
      });
      return b;
    });
    drawStem();
    var root = el('article.mcq', null, el('p.mcq-tag', null, (opt.number ? 'Question ' + opt.number + '. ' : '') + 'Exam-style'), stem, hint, el('div.options', null, btns), check, out);

    function drawStem() {
      U.fill(stem, q.passage ? el('p.passage', null, U.rich(q.passage)) : null, q.code ? el('pre.prog', { tabindex: '0' }, el('code', null, q.code)) : null);
      var p = el('p.question');
      if (!locked) { hint.textContent = ''; U.fill(p, U.rich(q.trap ? q.stem.replace(q.trap, '*' + q.trap + '*') : q.stem)); }
      else {
        hint.textContent = 'Slow down. One word here changes the answer. Tap that word to unlock the options.';
        q.stem.split(/(\s+)/).forEach(function (w) {
          if (!w.trim()) return p.appendChild(document.createTextNode(w));
          p.appendChild(el('button.word', { type: 'button', onclick: function () {
            if (w.replace(/[^A-Za-z'-]/g, '') === q.trap) {
              locked = false; btns.forEach(function (b) { b.disabled = false; }); drawStem(); hint.textContent = 'Yes. Keep "' + q.trap + '" in mind while you read each option.';
              btns[0].focus({ preventScroll: true });
            } else hint.textContent = '"' + w.replace(/[^\w-]/g, '') + '" is an ordinary word. Look for the word that changes what is being asked.';
          } }, w));
        });
      }
      stem.appendChild(p);
    }

    function submit() {
      if (answered || !chosen) return;
      answered = true; check.remove();
      var ok = !!chosen.opt.ok, st = S.load();
      btns.forEach(function (b) {
        b.disabled = true;
        if (b.opt.ok) { b.classList.add('right'); b.appendChild(el('span.mark', null, 'Correct')); }
        else if (b === chosen) { b.classList.add('wrong'); b.appendChild(el('span.mark', null, 'Your choice')); }
      });
      if (opt.review) S.reviewed(st, q.id, ok, S.today()); else if (!ok) S.wrong(st, q.id, S.today());
      S.touch(st, S.today()); S.save();
      if (ok) U.earn('q:' + q.id, opt.points || 10, 'Correct answer.');
      var right = btns.filter(function (b) { return b.opt.ok; })[0];
      U.fill(out,
        el('p.verdict' + (ok ? '.good' : '.bad'), null, ok ? 'Correct. ' + right.opt.why : 'Not this time. ' + chosen.opt.why),
        ok ? null : el('p', null, el('strong', null, 'The answer is ' + right.letter + '. '), right.opt.why),
        el('details', null, el('summary', null, 'Why each option is right or wrong'), el('ul.whys', null, btns.map(function (b) { return el('li', null, el('strong', null, b.letter + '. ' + b.opt.t + ' '), b.opt.why); }))),
        !ok && q.twin && !opt.review ? el('p.again', null, 'Now try a similar one:') : null,
        !ok && !opt.review ? el('p.small', null, 'Saved in your mistake notebook. It comes back tomorrow.') : null);
      if (!ok && q.twin && !opt.review) root.after(card(q.twin, { points: 5 }).root);
      if (opt.onanswer) opt.onanswer(ok);
    }
    return { root: root };
  }

  CSQ.widgets.quiz = function (host) {
    var ids = host.dataset.ids.split(' '), right = 0, done = 0, score = el('p.score', { role: 'status' });
    ids.forEach(function (id, i) {
      host.appendChild(card(CSQ.questions[id], { number: i + 1, onanswer: function (ok) {
        done++; if (ok) right++;
        score.textContent = done < ids.length ? done + ' of ' + ids.length + ' answered.' : 'You got ' + right + ' of ' + ids.length + ' right on the first try.';
        if (done === ids.length) host.dispatchEvent(new CustomEvent('quiz:done', { bubbles: true }));
      } }).root);
    });
    host.appendChild(score);
  };
  CSQ.quizCard = card;
})();
