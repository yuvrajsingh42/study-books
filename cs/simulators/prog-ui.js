/* Programs on the page: V.code shows a program, the widget "trace" walks through it line by line. */
(function (g) {
  var CSQ = g.CSQ, V = CSQ.view;
  V.esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); };
  V.code = function (s, on) { return '<pre class="prog" tabindex="0"><code>' + s.split('\n').map(function (l, i) { return '<span class="ln' + (on && [].concat(on).indexOf(i + 1) !== -1 ? ' now' : '') + '">' + (V.esc(l) || ' ') + '</span>'; }).join('') + '</code></pre>'; };
  V.screen = function (s) { return '<p class="screen"><span class="small">Screen</span><samp>' + (V.esc(s) || ' ') + '</samp></p>'; };
  /* boxes with names below: [['x', 5], ...]; changed ones are marked */
  V.vars = function (now, old) { var k = Object.keys(now); return k.length ? '<div class="varbox">' + k.map(function (n) { return '<span class="' + (old && n in old && old[n] === now[n] ? '' : 'new') + '"><b>' + V.esc(now[n]) + '</b><small>' + V.esc(n) + '</small></span>'; }).join('') + '</div>' : ''; };
  if (!g.document || !CSQ.widgets) return;
  var U = CSQ.ui, el = U.el;
  /* {code, steps: [[line, {variables}, screen so far, note]]} */
  CSQ.widgets.trace = function (host, c) {
    var at = 0, box = el('div', { 'aria-live': 'polite' }), back = el('button', { type: 'button', onclick: function () { go(at - 1); } }, 'Back'), next = el('button.primary', { type: 'button', onclick: function () { go(at + 1); } }, 'Next line'), pos = el('span.small');
    function go(n) {
      at = n; var s = c.steps[n], old = n ? c.steps[n - 1][1] : {};
      box.innerHTML = V.code(c.code, s[0]) + V.vars(s[1], old) + V.screen(s[2]) + '<p>' + s[3] + '</p>';
      var l = box.querySelector('.now'), p = box.querySelector('pre'); if (l) p.scrollTop = l.offsetTop - p.clientHeight / 2;
      back.disabled = !n; next.disabled = n === c.steps.length - 1; pos.textContent = (n + 1) + ' of ' + c.steps.length;
      if (n === c.steps.length - 1) U.earn((CSQ.pageId || location.search) + ':play', 10, 'You tried the simulator.');
    }
    U.fill(host, box, el('div.tracebar', null, back, next, pos)); go(0);
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
