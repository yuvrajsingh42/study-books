/* Pictures for Chapter 2, drawn from net-logic.js. They extend CSQ.view. */
(function (g) {
  var CSQ = g.CSQ, N = CSQ.net, V = CSQ.view;
  function t(x, y, s, a, c) { return '<text x="' + x + '" y="' + y + '" text-anchor="' + (a || 'middle') + '"' + (c ? ' class="' + c + '"' : '') + '>' + s + '</text>'; }
  V.t = t;
  /* nodes: {A: [x, y]}, links: [[a, b, cost]], on: ['A-B'] thick links with arrow from A to B, root: coloured node */
  V.graph = function (h, nodes, links, on, root) {
    on = on || [];
    function line(l) {
      var i = on.indexOf(l[0] + '-' + l[1]) !== -1, j = on.indexOf(l[1] + '-' + l[0]) !== -1, a = nodes[j ? l[1] : l[0]], b = nodes[j ? l[0] : l[1]], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, r = 17, m = [(a[0] + b[0]) / 2 - dy / L * 11, (a[1] + b[1]) / 2 + dx / L * 11 + 4];
      return '<line class="s-edge' + (i || j ? ' on" marker-end="url(#arr)' : '') + '" x1="' + (a[0] + dx / L * r) + '" y1="' + (a[1] + dy / L * r) + '" x2="' + (b[0] - dx / L * r) + '" y2="' + (b[1] - dy / L * r) + '"/>' + (l[2] == null ? '' : t(m[0], m[1], l[2]));
    }
    return V.svg(h, 'Network with ' + Object.keys(nodes).length + ' nodes: ' + links.map(function (l) { return l[0] + ' to ' + l[1] + (l[2] == null ? '' : ' cost ' + l[2]); }).join(', '), links.map(line).join('') + Object.keys(nodes).map(function (k) { var p = nodes[k]; return '<circle class="' + (k === root ? 'g1' : 's-box') + '" cx="' + p[0] + '" cy="' + p[1] + '" r="16"/>' + t(p[0], p[1] + 5, k); }).join(''));
  };
  /* Messages between two sides. rows: [[ '>' or '<', text, lost? ]] */
  V.ladder = function (a, b, rows) {
    var h = 44 + rows.length * 42;
    return V.svg(h, a + ' and ' + b + ': ' + rows.map(function (r) { return (r[0] === '>' ? a : b) + ' sends ' + r[1] + (r[2] ? ', lost' : ''); }).join('; '), t(40, 16, a) + t(300, 16, b) + '<line class="s-line" x1="40" y1="24" x2="40" y2="' + (h - 4) + '"/><line class="s-line" x1="300" y1="24" x2="300" y2="' + (h - 4) + '"/>' + rows.map(function (r, i) {
      var y = 48 + i * 42, x1 = r[0] === '>' ? 44 : 296, x2 = r[0] === '>' ? 296 : 44; if (r[2]) x2 = x1 + (x2 - x1) * .6;
      return V.line(x1, y, x2, y + 14, !r[2]) + t(170, y - 4, r[1]) + (r[2] ? t(x2 + (r[0] === '>' ? 10 : -10), y + 20, '\u2715') : '');
    }).join(''));
  };
  V.wave = function (code, bits) {
    var s = N.lineCode(code, bits), w = 300 / bits.length, y = function (v) { return 60 - v * 26; }, d = '', x = 30;
    s.forEach(function (p) { p.forEach(function (v) { d += (d ? 'L' : 'M') + x + ' ' + y(v); x += w / 2; d += 'L' + x + ' ' + y(v); }); });
    return V.svg(100, code + ' signal for ' + bits, bits.split('').map(function (b, i) { return t(30 + (i + .5) * w, 18, b) + '<line class="s-grid" x1="' + (30 + i * w) + '" y1="24" x2="' + (30 + i * w) + '" y2="96"/>'; }).join('') + '<line class="s-grid" x1="30" y1="60" x2="330" y2="60"/>' + t(14, 38, '+') + t(14, 64, '0') + t(14, 92, '\u2212') + '<path class="s-wave" d="' + d + '"/>');
  };
  /* Line chart. pts: [[x, y]], o: {mx, my, x, y, mark: [x, y], steps} */
  V.plot = function (lists, o) {
    var X = function (v) { return 34 + v / o.mx * 290; }, Y = function (v) { return 118 - v / o.my * 100; };
    return V.svg(150, o.label, '<line class="s-line" x1="34" y1="118" x2="330" y2="118"/><line class="s-line" x1="34" y1="12" x2="34" y2="118"/>' + t(182, 146, o.x) + t(30, 20, o.top || o.my, 'end') + t(30, 122, '0', 'end') + (o.ticks || []).map(function (k) { return t(X(k), 132, k, 'middle', 'tick'); }).join('') + lists.map(function (p, i) { return '<path class="s-wave w' + i + '" d="' + p.map(function (q, j) { return (j ? 'L' : 'M') + X(q[0]).toFixed(1) + ' ' + Y(q[1]).toFixed(1); }).join('') + '"/>'; }).join('') + (o.mark ? '<circle class="s-now" cx="' + X(o.mark[0]) + '" cy="' + Y(o.mark[1]) + '" r="6"/>' : ''));
  };
  /* A sine wave: f cycles, height 0..1, start in degrees */
  V.sine = function (f, amp, ph) { var d = ''; for (var i = 0; i <= 150; i++) d += (i ? 'L' : 'M') + (20 + i * 2) + ' ' + (60 - 48 * amp * Math.sin(2 * Math.PI * f * i / 150 + ph * Math.PI / 180)).toFixed(1); return V.svg(120, 'Wave with ' + f + ' cycles in one second', '<line class="s-grid" x1="20" y1="60" x2="320" y2="60"/><path class="s-wave" d="' + d + '"/>'); };
  /* Cells with colours: groups of bits. parts: [[text, class]] */
  V.cells = function (s, cls) { return '<div class="cells num">' + String(s).split('').map(function (c, i) { return '<span class="' + (cls ? cls(i, c) : '') + '">' + c + '</span>'; }).join('') + '</div>'; };
  /* Binary tree of {k, l, r}. cls(k, node): colour, sub(node): small text beside the box */
  V.tree = function (root, cls, sub) {
    var P = [], E = '', B = '', D = 0, w;
    (function f(n, d) { if (!n) return; f(n.l, d + 1); P.push([n, d]); D = Math.max(D, d); f(n.r, d + 1); })(root, 0);
    w = Math.min(44, 332 / Math.max(P.length, 1));
    var X = function (n) { for (var i = 0; i < P.length; i++) if (P[i][0] === n) return [170 + (i - (P.length - 1) / 2) * w, 6 + P[i][1] * 46]; }, b = Math.min(32, w - 2);
    P.forEach(function (p) {
      var n = p[0], a = X(n);
      [n.l, n.r].forEach(function (c) { if (c) { var q = X(c); E += '<line class="s-line" x1="' + a[0] + '" y1="' + (a[1] + 26) + '" x2="' + q[0] + '" y2="' + q[1] + '"/>'; } });
      B += V.box(a[0] - b / 2, a[1], b, 26, n.k, (cls && cls(n.k, n)) || 'g0') + (sub ? t(a[0], a[1] + 38, sub(n), 'middle', 'tick') : '');
    });
    return V.svg(38 + D * 46 + (sub ? 10 : 0), 'Binary tree with ' + P.length + ' nodes, root ' + (root ? root.k : 'none'), E + B);
  };
  /* Graph with one-letter nodes. pos: {A: [x, y]}, E: [['A', 'B', w]], o: {dir: arrows, on: ['AB'], off: ['AC'], cls(k), sub(k)} */
  V.net = function (h, pos, E, o) {
    o = o || {}; var has = function (l, e) { return !!l && (l.indexOf(e[0] + e[1]) !== -1 || (!o.dir && l.indexOf(e[1] + e[0]) !== -1)); };
    return V.svg(h, 'Graph: ' + E.map(function (e) { return e[0] + (o.dir ? ' to ' : ' and ') + e[1] + (e[2] == null ? '' : ' weight ' + e[2]); }).join(', '), E.map(function (e) {
      var a = pos[e[0]], b = pos[e[1]], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, two = o.dir && E.some(function (f) { return f[0] === e[1] && f[1] === e[0]; }), s = two ? 6 : 0, ox = -dy / L * s, oy = dx / L * s, r = 17;
      return '<line class="s-edge' + (has(o.on, e) ? ' on' : has(o.off, e) ? ' off' : '') + '"' + (o.dir ? ' marker-end="url(#arr)"' : '') + ' x1="' + (a[0] + dx / L * r + ox) + '" y1="' + (a[1] + dy / L * r + oy) + '" x2="' + (b[0] - dx / L * r + ox) + '" y2="' + (b[1] - dy / L * r + oy) + '"/>' + (e[2] == null ? '' : t((a[0] + b[0]) / 2 - dy / L * (11 + s), (a[1] + b[1]) / 2 + dx / L * (11 + s) + 4, String(e[2]).replace('-', '\u2212')));
    }).join('') + Object.keys(pos).map(function (k) { var p = pos[k]; return '<circle class="' + ((o.cls && o.cls(k)) || 's-box') + '" cx="' + p[0] + '" cy="' + p[1] + '" r="16"/>' + t(p[0], p[1] + 5, k) + (o.sub ? t(p[0], p[1] + (E.some(function (e) { var q = e[0] === k ? e[1] : e[1] === k ? e[0] : null; return q && pos[q][0] === p[0] && pos[q][1] > p[1]; }) ? -20 : 28), o.sub(k), 'middle', 'tick') : ''); }).join(''));
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
