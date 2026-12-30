/* Pure functions for Chapter 3, Security. No page code here. Tested in tests/cases-sec.js. */
(function (g) {
  var CSQ = g.CSQ = g.CSQ || {}, S = CSQ.sec = {}, AZ = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  function mod(a, m) { return ((a % m) + m) % m; }
  S.shift = function (s, k) { return s.replace(/[A-Z]/g, function (c) { return AZ[mod(AZ.indexOf(c) + k, 26)]; }); };
  S.vig = function (s, key, back) { return s.split('').map(function (c, i) { var k = AZ.indexOf(key[i % key.length]); return S.shift(c, back ? -k : k); }).join(''); };
  S.affine = function (s, a, b) { return s.replace(/[A-Z]/g, function (c) { return AZ[(a * AZ.indexOf(c) + b) % 26]; }); };
  /* rows of the zigzag */
  S.railRows = function (s, n) { var rows = [], r = 0, d = 1, i; for (i = 0; i < n; i++) rows.push(''); s.split('').forEach(function (c) { rows[r] += c; if (r === 0) d = 1; if (r === n - 1) d = -1; if (n > 1) r += d; }); return rows; };
  S.rail = function (s, n) { return S.railRows(s, n).join(''); };
  S.columnar = function (s, key) { while (s.length % key.length) s += 'X'; return key.split('').map(function (c, i) { return [c, i]; }).sort(function (a, b) { return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] - b[1]; }).map(function (k) { return s.split('').filter(function (c, i) { return i % key.length === k[1]; }).join(''); }).join(''); };
  S.playfair = function (s, key) {
    var q = (key + AZ).replace(/J/g, 'I').split('').filter(function (c, i, a) { return a.indexOf(c) === i; }), o = '', i;
    for (i = 0; i < s.length; i += 2) {
      var a = q.indexOf(s[i]), b = q.indexOf(s[i + 1]), ra = a / 5 | 0, ca = a % 5, rb = b / 5 | 0, cb = b % 5;
      o += ra === rb ? q[ra * 5 + (ca + 1) % 5] + q[rb * 5 + (cb + 1) % 5] : ca === cb ? q[(ra + 1) % 5 * 5 + ca] + q[(rb + 1) % 5 * 5 + cb] : q[ra * 5 + cb] + q[rb * 5 + ca];
    }
    return o;
  };
  S.gcd = function (a, b) { return b ? S.gcd(b, a % b) : a; };
  S.pow = function (b, e, m) { var r = 1 % m; b = b % m; while (e > 0) { if (e % 2) r = r * b % m; b = b * b % m; e = Math.floor(e / 2); } return r; };
  /* the d with e * d mod f = 1, or 0 when there is none */
  S.inv = function (e, f) { for (var d = 1; d < f; d++) if (e * d % f === 1) return d; return 0; };
  S.rsa = function (p, q, e) { var f = (p - 1) * (q - 1); return { n: p * q, phi: f, ok: e > 1 && e < f && S.gcd(e, f) === 1, d: S.inv(e, f) }; };
  S.dh = function (p, b, x, y) { var A = S.pow(b, x, p), B = S.pow(b, y, p); return { A: A, B: B, keyA: S.pow(B, x, p), keyB: S.pow(A, y, p) }; };
  S.pairs = function (n) { return n * (n - 1) / 2; };
  S.aesRounds = function (k) { return k / 32 + 6; };
  /* a toy block cipher for 4-bit blocks (0..15), only to show the modes */
  S.toyE = function (k, b) { return ((b ^ k) * 7 + 3) % 16; };
  S.toyD = function (k, c) { return mod((c - 3) * 7, 16) ^ k; };
  S.mode = function (m, bl, k, iv) { var prev = iv; return bl.map(function (b, i) { if (m === 'ECB') return S.toyE(k, b); if (m === 'CBC') return prev = S.toyE(k, b ^ prev); return b ^ S.toyE(k, (iv + i) % 16); }); };
  S.unmode = function (m, c, k, iv) { return c.map(function (x, i) { if (m === 'ECB') return S.toyD(k, x); if (m === 'CBC') return S.toyD(k, x) ^ (i ? c[i - 1] : iv); return x ^ S.toyE(k, (iv + i) % 16); }); };
  /* a toy hash with 16 bits; real ones have 256 */
  S.toyHash = function (s, key) { var h = 5381; (String(key || '') + s).split('').forEach(function (c) { h = (h * 33 ^ c.charCodeAt(0)) >>> 0; }); h = (h ^ h >>> 16) & 65535; return ('000' + h.toString(16).toUpperCase()).slice(-4); };
  /* levels are numbers; model 'BLP' or 'BIBA'; act 'read' or 'write' */
  S.may = function (model, act, person, object) { var up = object > person, down = object < person; return model === 'BLP' ? !(act === 'read' ? up : down) : !(act === 'read' ? down : up); };
  /* rules: [{from, to, ports, act}]; the first match wins; returns the index from 0 */
  S.firewall = function (rules, k) { for (var i = 0; i < rules.length; i++) { var r = rules[i]; if ((r.from === 'any' || r.from === k.from) && (r.to === 'any' || r.to === k.to) && (r.ports === 'any' || r.ports.indexOf(k.port) !== -1)) return i; } return -1; };
  S.loginSql = function (n, p) { return "SELECT * FROM users WHERE name='" + n + "' AND pin='" + p + "'"; };
  S.ale = function (value, factor, perYear) { return value * factor * perYear; };
})(typeof globalThis !== 'undefined' ? globalThis : this);
