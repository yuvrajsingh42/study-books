/* Pure functions for Chapter 2, Networks. No page code here. Tested in tests/cases-net.js. */
(function (g) {
  var CSQ = g.CSQ = g.CSQ || {}, N = CSQ.net = {};
  function ones(s) { return s.split('1').length - 1; }
  N.ones = ones;
  N.mesh = function (n) { return n * (n - 1) / 2; };
  N.log2 = function (x) { var r = Math.log(x) / Math.LN2; return Math.abs(r - Math.round(r)) < 1e-9 ? Math.round(r) : r; };
  N.bitsPerLevel = function (L) { return Math.ceil(N.log2(L)); };
  N.nyquist = function (B, L) { return 2 * B * N.log2(L); };
  N.shannon = function (B, snr) { return B * N.log2(1 + snr); };
  N.dB = function (ratio) { return Math.round(1e10 * Math.log(ratio) / Math.LN10) / 1e9; };
  /* seconds; bits, bits per second, metres, metres per second */
  N.delay = function (bits, rate, dist, speed) { var t = bits / rate, p = dist / speed; return { trans: t, prop: p, total: t + p, a: p / t }; };
  N.storeForward = function (links, packets, t) { return (links + packets - 1) * t; };
  /* Line codes. Returns two half-bit levels for each bit. Start level is +1 for NRZ-I and differential Manchester; NRZ-L: 0 is high; Manchester as in 802.3: 1 goes up. */
  N.lineCode = function (code, bits) {
    var last = 1, amp = -1;
    return bits.split('').map(function (b) {
      if (code === 'UNI') return b === '1' ? [1, 1] : [0, 0];
      if (code === 'NRZ-L') return b === '1' ? [-1, -1] : [1, 1];
      if (code === 'NRZ-I') { if (b === '1') last = -last; return [last, last]; }
      if (code === 'MAN') return b === '1' ? [-1, 1] : [1, -1];
      if (code === 'DMAN') { if (b === '0') last = -last; var r = [last, -last]; last = -last; return r; }
      if (code === 'AMI') { if (b === '0') return [0, 0]; amp = -amp; return [amp, amp]; }
    });
  };
  N.fdm = function (n, w, guard) { return n * w + (n - 1) * guard; };
  N.cdma = function (codes, bits) { /* bits: 1, 0 or null (silent) */
    var sum = codes[0].map(function (x, i) { return codes.reduce(function (s, c, k) { return s + (bits[k] === null ? 0 : bits[k] ? c[i] : -c[i]); }, 0); });
    return { sum: sum, back: codes.map(function (c) { return c.reduce(function (s, x, i) { return s + x * sum[i]; }, 0) / c.length; }) };
  };
  N.stuff = function (b) { var o = '', n = 0; b.split('').forEach(function (x) { o += x; n = x === '1' ? n + 1 : 0; if (n === 5) { o += '0'; n = 0; } }); return o; };
  N.unstuff = function (b) { var o = '', n = 0; b.split('').forEach(function (x) { if (n === 5) { n = 0; return; } o += x; n = x === '1' ? n + 1 : 0; }); return o; };
  N.parity = function (b) { return String(ones(b) % 2); };
  /* CRC with every XOR step */
  N.crc = function (data, gen) {
    var r = (data + gen.slice(1).replace(/./g, '0')).split(''), steps = [];
    for (var i = 0; i < data.length; i++) if (r[i] === '1') { gen.split('').forEach(function (c, j) { r[i + j] = r[i + j] === c ? '0' : '1'; }); steps.push({ at: i, now: r.join('') }); }
    return { rem: r.slice(data.length).join(''), steps: steps, sent: data + r.slice(data.length).join('') };
  };
  N.crcOk = function (word, gen) { var n = gen.length - 1; return !/1/.test(N.crcDivide(word, gen).slice(-n)); };
  N.crcDivide = function (word, gen) { var r = word.split(''); for (var i = 0; i + gen.length <= r.length; i++) if (r[i] === '1') gen.split('').forEach(function (c, j) { r[i + j] = r[i + j] === c ? '0' : '1'; }); return r.join(''); };
  N.checksum = function (words) { var s = words.reduce(function (a, b) { return a + b; }, 0); while (s > 65535) s = (s & 65535) + Math.floor(s / 65536); return 65535 - s; };
  N.hammingBits = function (m) { var r = 0; while (Math.pow(2, r) < m + r + 1) r++; return r; };
  /* Even parity. Position 1 is written first. */
  N.hamming = function (data) {
    var r = N.hammingBits(data.length), n = data.length + r, w = [0], k = 0, i, p;
    for (i = 1; i <= n; i++) w[i] = i & (i - 1) ? +data[k++] : 0;
    for (p = 1; p <= n; p *= 2) { var s = 0; for (i = 1; i <= n; i++) if (i & p) s ^= w[i]; w[p] = s; }
    return w.slice(1).join('');
  };
  N.syndrome = function (w) { return w.split('').reduce(function (s, b, i) { return b === '1' ? s ^ (i + 1) : s; }, 0); };
  N.distance = function (a, b) { return a.split('').filter(function (x, i) { return x !== b[i]; }).length; };
  N.windowEff = function (W, a) { return Math.min(1, W / (1 + 2 * a)); };
  N.maxWindow = function (m) { return { gbn: Math.pow(2, m) - 1, sr: Math.pow(2, m - 1) }; };
  /* Frames 0..n-1, one of them lost the first time, sender may have W on the way. Returns the list of frames sent. */
  N.arq = function (kind, n, W, lost) {
    var sent = [], i, last;
    if (kind === 'SW') { for (i = 0; i < n; i++) { sent.push(i); if (i === lost) sent.push(i); } return sent; }
    last = Math.min(n - 1, lost + W - 1);
    for (i = 0; i <= last; i++) sent.push(i);
    if (kind === 'GBN') for (i = lost; i <= last; i++) sent.push(i); else sent.push(lost);
    for (i = last + 1; i < n; i++) sent.push(i);
    return sent;
  };
  N.aloha = function (kind, G) { return G * Math.exp(kind === 'pure' ? -2 * G : -G); };
  N.minFrame = function (rate, tp) { return Math.round(rate * 2 * tp); };
  /* IPv4 */
  N.ip = function (s) { var p = String(s).trim().split('.'); if (p.length !== 4 || p.some(function (x) { return !/^\d{1,3}$/.test(x) || +x > 255; })) return null; return p.reduce(function (n, x) { return n * 256 + +x; }, 0); };
  N.dot = function (n) { return [16777216, 65536, 256, 1].map(function (d) { return Math.floor(n / d) % 256; }).join('.'); };
  N.mask = function (p) { return N.dot(4294967296 - Math.pow(2, 32 - p)); };
  N.cls = function (s) { var b = Math.floor(N.ip(s) / 16777216); return b < 128 ? 'A' : b < 192 ? 'B' : b < 224 ? 'C' : b < 240 ? 'D' : 'E'; };
  N.isPrivate = function (s) { var n = N.ip(s); return [['10.0.0.0', 8], ['172.16.0.0', 12], ['192.168.0.0', 16]].some(function (x) { return N.subnet(N.dot(n), x[1]).net === x[0]; }); };
  N.subnet = function (s, p) { var size = Math.pow(2, 32 - p), a = N.ip(s), net = a - a % size; return { net: N.dot(net), broadcast: N.dot(net + size - 1), first: N.dot(net + 1), last: N.dot(net + size - 2), size: size, hosts: Math.max(0, size - 2), mask: N.mask(p) }; };
  N.route = function (dest, table) { return table.filter(function (r) { var p = r.split('/'); return N.subnet(dest, +p[1]).net === N.subnet(p[0], +p[1]).net; }).sort(function (a, b) { return b.split('/')[1] - a.split('/')[1]; })[0] || null; };
  N.fragment = function (total, mtu, head) { head = head || 20; var left = total - head, max = Math.floor((mtu - head) / 8) * 8, off = 0, out = []; if (total <= mtu) return [{ data: left, offset: 0, more: 0, total: total }]; while (left > 0) { var d = left > mtu - head ? max : left; out.push({ data: d, offset: off / 8, more: left > d ? 1 : 0, total: d + head }); off += d; left -= d; } return out; };
  N.ipv6 = function (s) {
    var a = s.split(':').map(function (x) { return x.replace(/^0+(?=.)/, '').toUpperCase(); }), best = [0, 0], i, j;
    for (i = 0; i < 8; i++) { for (j = i; j < 8 && a[j] === '0'; j++); if (j - i > best[1] && j - i > 1) best = [i, j - i]; }
    return best[1] ? a.slice(0, best[0]).join(':') + '::' + a.slice(best[0] + best[1]).join(':') : a.join(':');
  };
  /* links: [[a, b, cost]], both directions. Best distance and next hop to dest from every node. */
  N.sink = function (links, dest) {
    var d = {}, next = {}, done = {}; links.forEach(function (l) { d[l[0]] = d[l[1]] = Infinity; }); d[dest] = 0; var order = [];
    for (;;) {
      var u = Object.keys(d).filter(function (k) { return !done[k] && d[k] < Infinity; }).sort(function (a, b) { return d[a] - d[b] || (a < b ? -1 : 1); })[0]; if (!u) break; done[u] = 1; order.push(u);
      links.forEach(function (l) { [[l[0], l[1]], [l[1], l[0]]].forEach(function (e) { if (e[0] === u && d[u] + l[2] < d[e[1]]) { d[e[1]] = d[u] + l[2]; next[e[1]] = u; } }); });
    }
    return { dist: d, next: next, order: order };
  };
  /* One distance-vector step: via = [[neighbour, cost to it, its distance]] */
  N.dv = function (via) { return via.map(function (v) { return { hop: v[0], d: v[1] + v[2] }; }).sort(function (a, b) { return a.d - b.d; })[0]; };
  /* TCP congestion window at each round. events: {round: 'timeout' | 'dup'} happen at the end of that round. */
  N.cwnd = function (rounds, ssthresh, events) {
    var w = 1, out = [], s = ssthresh; events = events || {};
    for (var r = 1; r <= rounds; r++) {
      out.push({ round: r, cwnd: w, ssthresh: s, phase: w < s ? 'slow start' : 'congestion avoidance', event: events[r] || '' });
      if (events[r] === 'timeout') { s = Math.max(2, Math.floor(w / 2)); w = 1; } else if (events[r] === 'dup') { s = Math.max(2, Math.floor(w / 2)); w = s; } else w = w < s ? Math.min(2 * w, s) : w + 1;
    }
    return out;
  };
  /* Huffman code lengths and total bits. freq: {a: 5, ...} */
  N.huffman = function (freq) {
    var q = Object.keys(freq).map(function (k) { return { n: freq[k], s: k, kids: null }; }), codes = {};
    while (q.length > 1) { q.sort(function (a, b) { return a.n - b.n || (a.s < b.s ? -1 : 1); }); var a = q.shift(), b = q.shift(); q.push({ n: a.n + b.n, s: a.s + b.s, kids: [a, b] }); }
    (function walk(t, c) { if (t.kids) { walk(t.kids[0], c + '0'); walk(t.kids[1], c + '1'); } else codes[t.s] = c || '0'; })(q[0], '');
    return { codes: codes, bits: Object.keys(freq).reduce(function (s, k) { return s + freq[k] * codes[k].length; }, 0) };
  };
  N.rle = function (s) { return s.replace(/(.)\1*/g, function (m) { return m[0] + m.length; }); };
})(typeof globalThis !== 'undefined' ? globalThis : this);
