/* Runs one lesson page: mounts widgets, step-by-step or whole-page view, finish button. */
(function () {
  var CSQ = window.CSQ, S = CSQ.store, U = CSQ.ui, el = U.el, W = CSQ.widgets;

  /* Train the eye: tap the word that changes the question. data-items = "WORD|sentence|why" separated by newlines. */
  W.trapWords = function (host) {
    host.dataset.items.trim().split('\n').forEach(function (line) {
      var p = line.trim().split('|'), out = el('p.feedback', { 'aria-live': 'polite' }), left = el('p.question');
      p[1].split(' ').forEach(function (w) {
        left.append(el('button.word', { type: 'button', onclick: function (e) {
          var ok = w.replace(/[^A-Za-z'-]/g, '') === p[0];
          if (ok) e.currentTarget.classList.add('found');
          out.textContent = ok ? 'Yes. ' + p[2] : 'Not this one. Which word would flip or change the answer?';
        } }, w), ' ');
      });
      host.append(el('div.trapcard', null, left, out));
    });
  };

  CSQ.startLesson = function (id) {
    U.topbar('../', document.body.dataset.crumb);
    var st = S.load(), steps = [].slice.call(document.querySelectorAll('section.step')), nav = document.querySelector('nav.steps'), cur = 0, whole = false;
    [].forEach.call(document.querySelectorAll('[data-widget]'), function (h) { W[h.dataset.widget](h); });
    var rec = st.lessons[id] || (st.lessons[id] = { done: false, step: 1 });

    var dots = steps.map(function (s, i) {
      var name = s.dataset.nav, b = el('button', { type: 'button', onclick: function () { go(i); } }, s.dataset.extra ? name : el('span', { 'aria-hidden': 'true' }, String(i + 1)));
      b.setAttribute('aria-label', s.dataset.extra ? name : 'Step ' + (i + 1) + ', ' + name); b.title = name; return b;
    });
    var view = el('button.quiet', { type: 'button', onclick: function () { whole = !whole; apply(); if (whole) steps[cur].scrollIntoView(); } });
    U.fill(nav, el('div.dots', null, dots)); document.querySelector('.lesson-head').append(view);
    steps.forEach(function (s, i) {
      if (i === steps.length - 1) return;
      s.append(el('div.pager', null, i ? el('button', { type: 'button', onclick: function () { go(i - 1); } }, 'Back') : null, el('button.primary', { type: 'button', onclick: function () { go(i + 1); } }, 'Next: ' + steps[i + 1].dataset.nav)));
    });
    var fin = document.getElementById('finish');
    if (fin) fin.addEventListener('click', function () { rec.done = true; U.earn('lesson:' + id, 20, 'Lesson finished.'); S.save(); done(); });
    function done() { if (rec.done && fin) { fin.disabled = true; fin.textContent = 'Lesson finished'; } }

    function apply() {
      document.body.classList.toggle('whole', whole);
      steps.forEach(function (s, i) { s.classList.toggle('current', i === cur); });
      dots.forEach(function (d, i) { if (i === cur) d.setAttribute('aria-current', 'step'); else d.removeAttribute('aria-current'); d.classList.toggle('seen', i < cur); });
      var box = dots[0].parentNode; box.scrollLeft = dots[cur].offsetLeft - box.offsetLeft - box.clientWidth / 2 + 20;
      view.textContent = whole ? 'One step at a time' : 'Show whole lesson';
    }
    function go(i) {
      cur = i; if (i < 10) { rec.step = i + 1; S.save(); } apply();
      var h = steps[i].querySelector('h2'); h.tabIndex = -1; h.focus({ preventScroll: true }); if (whole) steps[i].scrollIntoView(); else window.scrollTo(0, 0);
    }
    if (!rec.done) cur = rec.step - 1;
    apply(); done();
  };
})();
