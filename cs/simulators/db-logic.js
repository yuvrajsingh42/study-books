/* Pure functions for Chapter 4, DBMS and SQL. No page code here. Tested in tests/cases-db.js. */
(function (g) {
  var CSQ = g.CSQ = g.CSQ || {}, D = CSQ.db = {};
  /* the example tables of the whole chapter */
  D.branch = [[1, 'Main', 'Sundarpur'], [2, 'Market', 'Sundarpur'], [3, 'River', 'Rampur'], [4, 'Hill', 'Devgarh']];
  D.member = [[101, 'Asha', 1, 45], [102, 'Bala', 1, 30], [103, 'Chitra', 2, 52], [104, 'Dev', 3, 28], [105, 'Esha', null, 36]];
  D.loan = [[1, 101, 'Crop', 50000], [2, 101, 'Gold', 20000], [3, 102, 'Crop', 30000], [4, 103, 'House', 400000], [5, 104, 'Crop', null]];
  /* join tables a and b on a[i] = b[j]; NULL never matches */
  D.join = function (kind, a, i, b, j) {
    var out = [], usedB = {}, na = a[0].map(function () { return null; }), nb = b[0].map(function () { return null; });
    a.forEach(function (x) { var hit = false; b.forEach(function (y, k) { if (kind === 'CROSS' || x[i] !== null && y[j] !== null && x[i] === y[j]) { hit = true; usedB[k] = 1; out.push(x.concat(y)); } }); if (!hit && (kind === 'LEFT' || kind === 'FULL')) out.push(x.concat(nb)); });
    if (kind === 'RIGHT' || kind === 'FULL') b.forEach(function (y, k) { if (!usedB[k]) out.push(na.concat(y)); });
    return out;
  };
  D.agg = function (l) { var v = l.filter(function (x) { return x !== null; }), s = v.reduce(function (a, b) { return a + b; }, 0); return { all: l.length, count: v.length, sum: v.length ? s : null, avg: v.length ? s / v.length : null, min: v.length ? Math.min.apply(null, v) : null, max: v.length ? Math.max.apply(null, v) : null }; };
  D.like = function (s, p) { return new RegExp('^' + p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/%/g, '.*').replace(/_/g, '.') + '$').test(s); };
  /* three-valued logic: true, false, null = unknown */
  D.and3 = function (a, b) { return a === false || b === false ? false : a === null || b === null ? null : true; };
  D.or3 = function (a, b) { return a === true || b === true ? true : a === null || b === null ? null : false; };
  D.not3 = function (a) { return a === null ? null : !a; };
  D.cmp3 = function (a, op, b) { return a === null || b === null ? null : op === '=' ? a === b : op === '<>' ? a !== b : op === '>' ? a > b : a < b; };
  D.notIn = function (v, l) { return l.reduce(function (r, x) { return D.and3(r, D.cmp3(v, '<>', x)); }, true); };
  /* functional dependencies as text: 'A>B BC>D' */
  D.fds = function (s) { return s.split(' ').filter(Boolean).map(function (x) { return x.split('>'); }); };
  var has = function (big, small) { return small.split('').every(function (c) { return big.indexOf(c) !== -1; }); }, norm = function (s) { return s.split('').filter(function (c, i, a) { return a.indexOf(c) === i; }).sort().join(''); };
  D.steps = function (x, s) { var out = [[norm(x), '']], ch = true; x = norm(x); while (ch) { ch = false; D.fds(s).forEach(function (f) { if (has(x, f[0]) && !has(x, f[1])) { x = norm(x + f[1]); out.push([x, f[0] + ' → ' + f[1]]); ch = true; } }); } return out; };
  D.closure = function (x, s) { var t = D.steps(x, s); return t[t.length - 1][0]; };
  D.subsets = function (a) { var o = [], i, n = a.length; for (i = 1; i < 1 << n; i++) o.push(a.split('').filter(function (c, k) { return i >> k & 1; }).join('')); return o.sort(function (p, q) { return p.length - q.length || (p < q ? -1 : 1); }); };
  D.keys = function (a, s) { var k = []; D.subsets(a).forEach(function (x) { if (D.closure(x, s).length === a.length && !k.some(function (y) { return has(x, y); })) k.push(x); }); return k; };
  D.superKeys = function (a, s) { return D.subsets(a).filter(function (x) { return D.closure(x, s).length === a.length; }).length; };
  D.nf = function (a, s) {
    var ks = D.keys(a, s), prime = norm(ks.join('')), bc = true, t3 = true, t2 = true;
    D.fds(s).forEach(function (f) { var sup = D.closure(f[0], s).length === a.length; f[1].split('').forEach(function (c) { if (f[0].indexOf(c) !== -1 || sup) return; bc = false; if (prime.indexOf(c) === -1) t3 = false; }); });
    ks.forEach(function (k) { D.subsets(k).forEach(function (p) { if (p.length < k.length) D.closure(p, s).split('').forEach(function (c) { if (p.indexOf(c) === -1 && prime.indexOf(c) === -1) t2 = false; }); }); });
    return bc ? 'BCNF' : t3 ? '3NF' : t2 ? '2NF' : '1NF';
  };
  D.lossless = function (r, q, s) { var c = r.split('').filter(function (x) { return q.indexOf(x) !== -1; }).join(''), z = D.closure(c, s); return c !== '' && (has(z, r) || has(z, q)); };
  /* schedules as text: 'R1(A) W2(A) C1' */
  D.ops = function (s) { return s.split(' ').filter(Boolean).map(function (x) { var m = /^([RWCA])(\d)(?:\((\w)\))?$/.exec(x); return { a: m[1], t: +m[2], x: m[3] || '' }; }); };
  D.conflict = function (p, q) { return p.t !== q.t && p.x !== '' && p.x === q.x && (p.a === 'W' || q.a === 'W'); };
  D.edges = function (s) { var o = D.ops(s), e = []; o.forEach(function (p, i) { o.slice(i + 1).forEach(function (q) { var k = p.t + '>' + q.t; if (D.conflict(p, q) && e.indexOf(k) === -1) e.push(k); }); }); return e.sort(); };
  /* serial order such as [1, 2], or null when the graph has a cycle */
  D.serial = function (s) { var e = D.edges(s), n = D.ops(s).map(function (p) { return p.t; }).filter(function (t, i, a) { return a.indexOf(t) === i; }).sort(), out = []; while (n.length) { var f = n.filter(function (t) { return !e.some(function (k) { return +k[2] === t && n.indexOf(+k[0]) !== -1; }); }); if (!f.length) return null; out.push(f[0]); n.splice(n.indexOf(f[0]), 1); } return out; };
  D.recoverable = function (s) {
    var o = D.ops(s), end = {}, rec = true, cas = true, str = true; o.forEach(function (p, i) { if (p.a === 'C' || p.a === 'A') end[p.t] = { i: i, a: p.a }; });
    o.forEach(function (p, i) { if (!p.x) return; var w = o.slice(0, i).filter(function (q) { return q.a === 'W' && q.x === p.x && !(end[q.t] && end[q.t].a === 'A' && end[q.t].i < i); }).pop(); if (!w || w.t === p.t) return; var e = end[w.t], done = e && e.i < i; if (!done) { str = false; if (p.a === 'R') cas = false; } if (p.a === 'R' && end[p.t] && end[p.t].a === 'C' && !(e && e.a === 'C' && e.i < end[p.t].i)) rec = false; });
    return !rec ? 'not recoverable' : !cas ? 'recoverable' : !str ? 'cascadeless' : 'strict';
  };
  /* index of the first lock after an unlock, or -1 */
  D.twoPL = function (l) { var u = false, k = -1; l.forEach(function (x, i) { if (x[0] === 'U') u = true; else if (u && k < 0) k = i; }); return k; };
  D.lockOk = function (held, want) { return held === 'none' || held === 'S' && want === 'S'; };
  D.prevent = function (scheme, want, hold) { var older = want < hold; return scheme === 'wait-die' ? (older ? 'waits' : 'is rolled back') : (older ? 'wounds the other' : 'waits'); };
  D.stamp = function (r, w, t, act, thomas) { if (act === 'read') return t < w ? { act: 'rollback', r: r, w: w } : { act: 'allowed', r: Math.max(r, t), w: w }; if (t < r) return { act: 'rollback', r: r, w: w }; if (t < w) return { act: thomas ? 'ignored' : 'rollback', r: r, w: w }; return { act: 'allowed', r: r, w: t }; };
  /* log: 'S1 C1 CP S2 ...' up to the crash; answer for each transaction */
  D.recover = function (s) { var o = {}, l = s.split(' '), cp = l.lastIndexOf('CP'); l.forEach(function (x, i) { var t = x.slice(1); if (x[0] === 'S') o[t] = 'undo'; else if (x !== 'CP' && x[0] === 'C') o[t] = i < cp ? 'nothing' : 'redo'; }); return o; };
  /* B-tree of order m = most children; a node is {k: keys, c: children} */
  D.btree = function (m, list) {
    var root = { k: [], c: [] }, log = [];
    function put(n, v) { var i = 0; while (i < n.k.length && v > n.k[i]) i++; if (!n.c.length) n.k.splice(i, 0, v); else { var up = put(n.c[i], v); if (up) { n.k.splice(i, 0, up.v); n.c.splice(i, 1, up.l, up.r); } } if (n.k.length < m) return null; var h = m - 1 >> 1; log.push(n.k[h]); return { v: n.k[h], l: { k: n.k.slice(0, h), c: n.c.slice(0, h + 1) }, r: { k: n.k.slice(h + 1), c: n.c.slice(h + 1) } }; }
    list.forEach(function (v) { log = []; var up = put(root, v); if (up) root = { k: [up.v], c: [up.l, up.r] }; });
    return { root: root, up: log };
  };
  D.levels = function (t) { var o = [], l = [t]; while (l.length) { o.push(l.map(function (n) { return n.k; })); l = [].concat.apply([], l.map(function (n) { return n.c; })); } return o; };
  D.rules = function (m) { var h = Math.ceil(m / 2); return { maxC: m, maxK: m - 1, minC: h, minK: h - 1 }; };
  D.mostKeys = function (m, h) { return Math.pow(m, h) - 1; };
  D.fewKeys = function (m, h) { return 2 * Math.pow(Math.ceil(m / 2), h - 1) - 1; };
  D.orderB = function (block, key, data, ptr) { return Math.floor((block + key + data) / (ptr + key + data)); };
  D.orderPlus = function (block, key, ptr) { return Math.floor((block + key) / (ptr + key)); };
  D.file = function (n, rec, block, entry) { var b = Math.floor(block / rec), bl = Math.ceil(n / b), fan = Math.floor(block / entry), ix = Math.ceil(bl / fan), lv = 1, k = ix; while (k > 1) { k = Math.ceil(k / fan); lv++; } return { bfr: b, blocks: bl, scan: Math.ceil(Math.log2(bl)), fan: fan, index: ix, primary: Math.ceil(Math.log2(ix)) + 1, multi: lv + 1 }; };
  D.cost = function (kind, br, bs, nr) { return kind === 'nested' ? nr * bs + br : kind === 'block' ? br * bs + br : kind === 'merge' ? br + bs : 3 * (br + bs); };
  D.cuboids = function (lv) { return lv.reduce(function (a, l) { return a * (l + 1); }, 1); };
  D.count = function (b, set) { return b.filter(function (t) { return set.every(function (x) { return t.indexOf(x) !== -1; }); }).length; };
  D.rule = function (b, x, y) { var both = D.count(b, [x, y]), cx = D.count(b, [x]), cy = D.count(b, [y]); return { sup: both / b.length, conf: both / cx, lift: both / cx / (cy / b.length) }; };
  D.kmeans = function (v, c) { var out = [], old = ''; for (;;) { var gr = c.map(function () { return []; }); v.forEach(function (x) { var b = 0; c.forEach(function (y, i) { if (Math.abs(x - y) < Math.abs(x - c[b])) b = i; }); gr[b].push(x); }); if (JSON.stringify(gr) === old) return out; old = JSON.stringify(gr); c = gr.map(function (l, i) { return l.length ? l.reduce(function (a, b) { return a + b; }, 0) / l.length : c[i]; }); out.push({ groups: gr, centres: c }); } };
  D.hdfs = function (mb, block, copies) { var n = Math.ceil(mb / block); return { blocks: n, last: mb - (n - 1) * block, all: n * copies, disk: mb * copies }; };
  D.words = function (parts) { var map = parts.map(function (p) { return p.split(' ').map(function (w) { return [w, 1]; }); }), sh = {}; [].concat.apply([], map).forEach(function (x) { (sh[x[0]] = sh[x[0]] || []).push(1); }); var k = Object.keys(sh).sort(); return { map: map, shuffle: k.map(function (w) { return [w, sh[w]]; }), reduce: k.map(function (w) { return [w, sh[w].length]; }) }; };
  D.quorum = function (n, r, w) { return r + w > n; };
})(typeof globalThis !== 'undefined' ? globalThis : this);
