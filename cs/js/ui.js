/* Small helpers shared by every page: element builder, theme, top bar, messages. */
(function () {
  var CSQ = window.CSQ = window.CSQ || {}, S = CSQ.store;

  /* el('p.big', {id:'x', onclick:fn}, 'text', child) */
  function el(spec, attrs) {
    var parts = spec.split('.'), n = document.createElement(parts[0] || 'div');
    if (parts.length > 1) n.className = parts.slice(1).join(' ');
    for (var k in attrs || {}) {
      var v = attrs[k];
      if (v === false || v == null) continue;
      if (k.slice(0, 2) === 'on') n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v === true ? '' : v);
    }
    add(n, Array.prototype.slice.call(arguments, 2));
    return n;
  }
  function add(n, kids) {
    kids.forEach(function (c) {
      if (c == null || c === false) return;
      if (Array.isArray(c)) add(n, c); else n.appendChild(c.nodeType ? c : document.createTextNode(c));
    });
  }
  function fill(n) { n.textContent = ''; add(n, Array.prototype.slice.call(arguments, 1)); return n; }

  /* *word* in question text becomes bold. Everything else stays plain text. */
  function rich(t) { return t.split(/\*([^*]+)\*/).map(function (p, i) { return i % 2 ? el('strong', null, p) : p; }); }

  var THEME = 'csquest.theme';
  function theme() { try { return localStorage.getItem(THEME); } catch (e) { return null; } }
  function isDark() { var t = document.documentElement.dataset.theme; return t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches; }
  if (theme()) document.documentElement.dataset.theme = theme();

  function topbar(root, crumb) {
    var pts = el('span.tb-num'), day = el('span.tb-num');
    var btn = el('button.quiet', { type: 'button', onclick: function () {
      var t = isDark() ? 'light' : 'dark'; document.documentElement.dataset.theme = t;
      try { localStorage.setItem(THEME, t); } catch (e) { }
      label();
    } });
    function label() { btn.textContent = isDark() ? 'Light' : 'Dark'; btn.setAttribute('aria-label', 'Use ' + btn.textContent.toLowerCase() + ' colours'); }
    function draw() { var st = S.load(); pts.textContent = st.points; day.textContent = S.streak(st, S.today()); }
    var bar = el('header.topbar', null,
      el('a.brand', { href: root + 'index.html' }, 'CS Quest'), crumb ? el('span.crumb', null, crumb) : null,
      el('span.tb-stat', null, pts, ' points'), el('span.tb-stat', { title: 'Days in a row' }, 'Streak ', day), btn);
    document.body.insertBefore(bar, document.body.firstChild);
    document.addEventListener('csq:progress', draw); draw(); label();
    if (!S.canSave()) bar.after(el('p.warn', null, 'This browser is not letting the book save. Your progress will be lost when you close the page. Private browsing is the usual reason.'));
  }

  function earn(key, pts, why) {
    var got = S.award(S.load(), key, pts, S.today()); S.save();
    if (got) toast('+' + got + ' points. ' + why);
    return got;
  }
  var box, timer;
  function toast(msg) {
    if (!box) { box = el('div.toast', { role: 'status' }); document.body.appendChild(box); }
    box.textContent = msg; box.classList.add('on'); clearTimeout(timer);
    timer = setTimeout(function () { box.classList.remove('on'); }, 2600);
  }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  CSQ.ui = { el: el, fill: fill, rich: rich, topbar: topbar, earn: earn, toast: toast, shuffle: shuffle };
  CSQ.widgets = CSQ.widgets || {};
})();
