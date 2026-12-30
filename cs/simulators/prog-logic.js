/* Programming: pure calculations, no page access. Tested in tests/cases-prog.js and against a real C compiler (tests/programs.py). */
(function (root) {
  var CSQ = root.CSQ = root.CSQ || {}, P = CSQ.prog = {};
  var LEX = /\s*("(?:\\.|[^"])*"|'(?:\\.|[^'])'|0[xX][0-9a-fA-F]+|\d+\.\d*|\.\d+|\d+|[A-Za-z_]\w*|<<=|>>=|\.\.\.|->|\+\+|--|<<|>>|<=|>=|==|!=|&&|\|\||[-+*\/%&|^]=|\S)/g;
  P.toks = function (s) { var r = [], m; LEX.lastIndex = 0; while ((m = LEX.exec(s))) r.push(m[1]); return r; };
  /* C expressions with whole numbers (32 bits) and doubles. P.value returns {v, f (is double), text, steps, undef}. */
  var BP = { '*': 10, '/': 10, '%': 10, '+': 9, '-': 9, '<<': 8, '>>': 8, '<': 7, '<=': 7, '>': 7, '>=': 7, '==': 6, '!=': 6, '&': 5, '^': 4, '|': 3, '&&': 2, '||': 1 };
  function parse(src, vars) {
    var t = P.toks(src), i = 0;
    function prim() {
      var x = t[i++], e;
      if (x === '(') { if (/^(int|float|double)$/.test(t[i]) && t[i + 1] === ')') { x = t[i]; i += 2; return { un: '(' + x + ')', a: prim() }; } e = tern(); if (t[i++] !== ')') throw new Error('Bracket missing'); return { par: e }; }
      if (x === '-' || x === '!' || x === '~' || x === '+') return { un: x, a: prim() };
      if (/^'/.test(x)) return { v: x === "'\\0'" ? 0 : x === "'\\n'" ? 10 : x.charCodeAt(1) };
      if (/^0[xX]/.test(x)) return { v: parseInt(x, 16) | 0 };
      if (/^\d*\.\d*$/.test(x) && x !== '.') return { v: +x, f: true };
      if (/^\d+$/.test(x)) return { v: x.length > 1 && x[0] === '0' ? parseInt(x, 8) : +x };
      if (vars && x in vars) return typeof vars[x] === 'object' ? { v: vars[x].v, f: vars[x].f } : { v: vars[x] };
      throw new Error('Not understood: ' + x);
    }
    function bin(min) { var a = prim(), o; while ((o = t[i]) in BP && BP[o] >= min) { i++; a = { op: o, a: a, b: bin(BP[o] + 1) }; } return a; }
    function tern() { var c = bin(1); if (t[i] !== '?') return c; i++; var a = tern(); if (t[i++] !== ':') throw new Error(': missing'); return { q: c, a: a, b: tern() }; }
    var r = tern(); if (i < t.length) throw new Error('Not understood: ' + t[i]); return r;
  }
  var num = function (n) { return 'v' in n; };
  P.show = function (v, f) { return f && Number.isInteger(v) ? v + '.0' : '' + (f ? +v.toPrecision(6) : v); };
  function str(n) { return num(n) ? P.show(n.v, n.f) : n.par ? '(' + str(n.par) + ')' : n.un ? n.un + str(n.a) : n.q ? str(n.q) + ' ? ' + str(n.a) + ' : ' + str(n.b) : str(n.a) + ' ' + n.op + ' ' + str(n.b); }
  function calc(o, x, y) {
    var a = x.v, b = y.v, f = !!(x.f || y.f), B = function (z) { return { v: z ? 1 : 0 }; };
    if ((o === '/' || o === '%') && !f && b === 0) throw new Error('Division by zero');
    if (o === '%') { if (f) throw new Error('% needs whole numbers'); return { v: a % b | 0 }; }
    if (o === '+') return f ? { v: a + b, f: true } : { v: a + b | 0 }; if (o === '-') return f ? { v: a - b, f: true } : { v: a - b | 0 };
    if (o === '*') return f ? { v: a * b, f: true } : { v: Math.imul(a, b) }; if (o === '/') return f ? { v: a / b, f: true } : { v: a / b | 0 };
    if (o === '<') return B(a < b); if (o === '>') return B(a > b); if (o === '<=') return B(a <= b); if (o === '>=') return B(a >= b); if (o === '==') return B(a === b); if (o === '!=') return B(a !== b);
    if (f) throw new Error(o + ' needs whole numbers');
    return { v: o === '&' ? a & b : o === '|' ? a | b : o === '^' ? a ^ b : o === '<<' ? a << b : a >> b };
  }
  /* one step: the leftmost operation that is ready */
  function step(n) {
    var s;
    if (n.par) { if (num(n.par)) return [n.par]; s = step(n.par); return num(s[0]) ? s : [{ par: s[0] }, s[1]]; }
    if (n.un) {
      if (!num(n.a)) { s = step(n.a); return [{ un: n.un, a: s[0] }, s[1]]; }
      var a = n.a; if (n.un === '~' && a.f) throw new Error('~ needs whole numbers');
      return [n.un === '-' ? { v: -a.v, f: a.f } : n.un === '+' ? a : n.un === '!' ? { v: a.v ? 0 : 1 } : n.un === '~' ? { v: ~a.v } : n.un === '(int)' ? { v: Math.trunc(a.v) } : { v: a.v, f: true }];
    }
    if (n.q) { if (!num(n.q)) { s = step(n.q); return [{ q: s[0], a: n.a, b: n.b }, s[1]]; } return [n.q.v ? n.a : n.b, 'The other side is not calculated.']; }
    if (!num(n.a)) { s = step(n.a); return [{ op: n.op, a: s[0], b: n.b }, s[1]]; }
    if (n.op === '&&' || n.op === '||') { var l = !!n.a.v; if (l === (n.op === '||')) return [{ v: l ? 1 : 0 }, num(n.b) ? '' : 'Short circuit: the right side is not calculated.']; if (num(n.b)) return [{ v: n.b.v ? 1 : 0 }]; }
    if (!num(n.b)) { s = step(n.b); return [{ op: n.op, a: n.a, b: s[0] }, s[1]]; }
    return [calc(n.op, n.a, n.b)];
  }
  /* a minus sign before a number is no step of its own */
  function fold(n) { if (num(n)) return n; ['par', 'a', 'b', 'q'].forEach(function (k) { if (n[k]) n[k] = fold(n[k]); }); return n.un === '-' && num(n.a) ? { v: -n.a.v, f: n.a.f } : n; }
  P.value = function (src, vars) { var n = fold(parse(src, vars)), out = [], r, k = 0; while (!num(n) && k++ < 60) { r = step(n); n = r[0]; out.push([str(n), r[1] || '']); } return { v: n.v, f: !!n.f, text: P.show(n.v, n.f), steps: out }; };
  /* whole numbers with n bits */
  P.wrap = function (x, bits, signed) { var m = Math.pow(2, bits), r = ((x % m) + m) % m; return signed && r >= m / 2 ? r - m : r; };
  P.bits = function (x, n) { var s = ''; for (var i = n - 1; i >= 0; i--) s += Math.floor(P.wrap(x, n) / Math.pow(2, i)) % 2; return s; };
  /* structure layout on a 64-bit system */
  P.SIZE = { char: 1, short: 2, int: 4, float: 4, double: 8, long: 8, pointer: 8 };
  P.layout = function (types) { var at = 0, big = 1, off = [], cells = []; types.forEach(function (t, k) { var s = P.SIZE[t]; big = Math.max(big, s); while (at % s) { cells.push(-1); at++; } off.push(at); for (var i = 0; i < s; i++) cells.push(k); at += s; }); while (at % big) { cells.push(-1); at++; } var m = Math.max.apply(null, types.map(function (t) { return P.SIZE[t]; })); return { off: off, size: at, cells: cells, pad: cells.filter(function (c) { return c < 0; }).length, union: m }; };
  /* macro with one parameter: plain replacement of text */
  P.macro = function (param, body, arg) { return body.replace(new RegExp('\\b' + param + '\\b', 'g'), function () { return arg; }); };
  /* Python slice */
  P.slice = function (s, a, b, c) { var n = s.length, o = [], i; c = c == null ? 1 : c; function fix(x, lo, hi) { return x < 0 ? Math.max(x + n, lo) : Math.min(x, hi); } if (c > 0) { a = a == null ? 0 : fix(a, 0, n); b = b == null ? n : fix(b, 0, n); for (i = a; i < b; i += c) o.push(s[i]); } else { a = a == null ? n - 1 : fix(a, -1, n - 1); b = b == null ? -1 : fix(b, -1, n - 1); for (i = a; i > b; i += c) o.push(s[i]); } return typeof s === 'string' ? o.join('') : o; };
  P.pydiv = function (a, b) { var q = Math.floor(a / b); return [q, a - q * b]; };
})(typeof globalThis !== 'undefined' ? globalThis : this);
