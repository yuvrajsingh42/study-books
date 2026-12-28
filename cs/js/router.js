/* Web version only: shows home, lessons and chapter ends inside one page. Addresses: #home, #lesson-1-45, #boss-1 */
(function () {
  var CSQ = window.CSQ, load = CSQ.loadFiles, clocks = [], every = window.setInterval, shown = null;
  CSQ.web = true;
  CSQ.loadFiles = function (root, names, cb) { var at = shown; load('', names, function () { if (at === shown) cb(); }); };
  window.setInterval = function () { var t = every.apply(window, arguments); clocks.push(t); return t; }; /* a page that is left must not go on counting */
  function tpl(id) { return document.getElementById(id).content.cloneNode(true); }
  function nameOf(href) {
    var m;
    if ((m = /lesson\.html\?id=(\d+)\.(\d+)$/.exec(href))) return 'lesson-' + m[1] + '-' + m[2];
    if ((m = /end\.html\?ch=(\d+)&part=(\w+)$/.exec(href))) return m[2] + '-' + m[1];
    if (/01-34-page-replacement\.html$/.test(href)) return 'lesson-1-34';
    return /index\.html$/.test(href) ? 'home' : null;
  }
  function show() {
    var h = location.hash.slice(1) || 'home', m, b = document.body;
    if (h === shown) return;
    if (!/^(home|lesson-\d+-\d+|(sheet|boss|written)-\d+)$/.test(h)) { if (shown) return; h = 'home'; }
    shown = h; clocks.forEach(clearInterval); clocks = [];
    [].slice.call(b.children).forEach(function (x) { if (!/^(TEMPLATE|SCRIPT)$/.test(x.tagName) && !x.classList.contains('toast')) x.remove(); });
    b.className = ''; delete b.dataset.crumb; document.title = 'CS Quest'; delete CSQ.pageId;
    if (h === 'home') { b.className = 'home'; b.append(tpl('t-home')); CSQ.runHome(); }
    else if (h === 'lesson-1-34') { var t = document.getElementById('t-34'); b.className = t.dataset.class; b.dataset.crumb = t.dataset.crumb; b.append(tpl('t-34')); CSQ.startLesson('1.34'); }
    else {
      var main = document.createElement('main'); main.className = 'lesson'; main.id = 'page'; b.append(main);
      if ((m = /^lesson-(\d+)-(\d+)$/.exec(h))) { CSQ.pageId = '?id=' + m[1] + '.' + m[2]; CSQ.openLesson(main, m[1] + '.' + m[2]); }
      else { m = h.split('-'); b.className = 'end'; CSQ.openEnd(main, m[1], m[0]); }
    }
    window.scrollTo(0, 0);
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]'); if (!a || a.download) return;
    var href = a.getAttribute('href'), to = nameOf(href);
    if (to) { e.preventDefault(); location.hash = to; show(); }
    else if (href.charAt(0) === '#') { e.preventDefault(); var x = document.getElementById(href.slice(1)); if (x) x.scrollIntoView(); }
  });
  window.addEventListener('hashchange', show); show();
})();
