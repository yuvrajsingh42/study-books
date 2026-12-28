/* Operating system calculations for Chapter 1. Pure functions, tested in tests/cases-os.js. */
(function (g) {
  var CSQ = g.CSQ = g.CSQ || {};

  /* CPU scheduling. procs: [{id, at, bt, pr}], whole numbers. algo: FCFS SJF SRTF PRIO PRIOP RR.
     A smaller pr number means higher priority unless o.highBig is true.
     RR: a process arriving at the moment a time slice ends joins the queue before the process that was stopped. */
  function schedule(algo, procs, o) {
    o = o || {};
    var P = procs.map(function (p, i) { return { id: p.id, at: p.at, bt: p.bt, pr: p.pr || 0, left: p.bt, i: i, first: -1, ct: 0 }; });
    var t = 0, gantt = [], run = null, slice = 0, queue = [], done = 0;
    var pre = algo === 'SRTF' || algo === 'PRIOP';
    function key(p) { return algo === 'FCFS' ? p.at : algo === 'SJF' ? p.bt : algo === 'SRTF' ? p.left : o.highBig ? -p.pr : p.pr; }
    function admit() { P.filter(function (p) { return p.at === t; }).sort(function (a, b) { return a.i - b.i; }).forEach(function (p) { queue.push(p); }); }
    function best() { return queue.reduce(function (b, p) { return !b || key(p) < key(b) || (key(p) === key(b) && (p.at < b.at || (p.at === b.at && p.i < b.i))) ? p : b; }, null); }
    function take(p) { queue.splice(queue.indexOf(p), 1); run = p; slice = 0; if (p.first < 0) p.first = t; }
    admit();
    while (done < P.length) {
      if (algo === 'RR') { if (run && slice === o.q) { queue.push(run); run = null; } if (!run && queue.length) take(queue[0]); }
      else {
        if (run && pre) { var b = best(); if (b && key(b) < key(run)) { queue.push(run); run = null; take(b); } }
        if (!run && queue.length) take(best());
      }
      var id = run ? run.id : null, last = gantt[gantt.length - 1];
      if (last && last.id === id && last.e === t && !(algo === 'RR' && slice === 0 && id)) last.e++; else gantt.push({ id: id, s: t, e: t + 1 });
      t++; if (run) { run.left--; slice++; }
      admit();
      if (run && run.left === 0) { run.ct = t; done++; run = null; }
    }
    var rows = P.map(function (p) { return { id: p.id, at: p.at, bt: p.bt, pr: p.pr, ct: p.ct, tat: p.ct - p.at, wt: p.ct - p.at - p.bt, rt: p.first - p.at }; });
    function avg(k) { return rows.reduce(function (s, r) { return s + r[k]; }, 0) / rows.length; }
    var busy = P.reduce(function (s, p) { return s + p.bt; }, 0);
    return { algo: algo, gantt: gantt, rows: rows, awt: avg('wt'), atat: avg('tat'), art: avg('rt'), end: t, use: busy / t };
  }

  /* Disk scheduling. dir: -1 toward 0, 1 toward the last cylinder. The return jump of C-SCAN and C-LOOK is counted.
     SCAN goes to the end of the disk before turning; LOOK turns at the last request. */
  function disk(algo, queue, head, last, dir) {
    var up = function (a, b) { return a - b; }, lo = queue.filter(function (x) { return x < head; }).sort(up), hi = queue.filter(function (x) { return x >= head; }).sort(up), path = [head], rest;
    if (dir < 0) { lo = queue.filter(function (x) { return x <= head; }).sort(up); hi = queue.filter(function (x) { return x > head; }).sort(up); }
    var ahead = dir > 0 ? hi : lo.slice().reverse(), behind = dir > 0 ? lo : hi, edge = dir > 0 ? last : 0, far = dir > 0 ? 0 : last;
    if (algo === 'FCFS') path = path.concat(queue);
    else if (algo === 'SSTF') { rest = queue.slice(); var h = head; while (rest.length) { var k = 0; rest.forEach(function (x, i) { if (Math.abs(x - h) < Math.abs(rest[k] - h)) k = i; }); h = rest.splice(k, 1)[0]; path.push(h); } }
    else {
      path = path.concat(ahead);
      if (behind.length) {
        if (algo === 'SCAN') path = path.concat([edge], dir > 0 ? behind.slice().reverse() : behind);
        else if (algo === 'LOOK') path = path.concat(dir > 0 ? behind.slice().reverse() : behind);
        else if (algo === 'CSCAN') path = path.concat([edge, far], dir > 0 ? behind : behind.slice().reverse());
        else if (algo === 'CLOOK') path = path.concat(dir > 0 ? behind : behind.slice().reverse());
        else throw new Error('Unknown algorithm ' + algo);
      }
    }
    path = path.filter(function (x, i) { return !i || x !== path[i - 1] || (queue.indexOf(x) !== -1 && !(i > 1 && /SCAN/.test(algo) && (x === 0 || x === last))); });
    var moves = path.slice(1).map(function (x, i) { return Math.abs(x - path[i]); });
    return { algo: algo, path: path, moves: moves, total: moves.reduce(function (a, b) { return a + b; }, 0) };
  }

  /* Banker's algorithm. Scans processes in circular order, as exam solutions do. */
  function le(a, b) { return a.every(function (x, i) { return x <= b[i]; }); }
  function plus(a, b, s) { return a.map(function (x, i) { return x + (s || 1) * b[i]; }); }
  function need(max, alloc) { return max.map(function (m, i) { return plus(m, alloc[i], -1); }); }
  function safety(alloc, needs, avail) {
    var work = avail.slice(), left = alloc.map(function (_, i) { return i; }), seq = [], steps = [], miss = 0;
    while (left.length && miss < left.length) {
      var p = left.shift(), ok = le(needs[p], work), before = work.slice();
      if (ok) { work = plus(work, alloc[p]); seq.push(p); miss = 0; } else { left.push(p); miss++; }
      steps.push({ p: p, ok: ok, need: needs[p], before: before, work: work.slice() });
    }
    return { safe: !left.length, seq: seq, steps: steps, stuck: left.sort() };
  }
  function request(alloc, max, avail, p, req) {
    var n = need(max, alloc);
    if (!le(req, n[p])) return { ok: false, why: 'more than its need' };
    if (!le(req, avail)) return { ok: false, why: 'not enough available' };
    var a2 = alloc.map(function (r, i) { return i === p ? plus(r, req) : r; }), s = safety(a2, need(max, a2), plus(avail, req, -1));
    return { ok: s.safe, why: s.safe ? 'safe' : 'unsafe', seq: s.seq, avail: plus(avail, req, -1) };
  }

  /* Contiguous memory. algo: FIRST BEST WORST NEXT. Splits holes. */
  function fit(algo, holes, procs) {
    var h = holes.slice(), from = 0, place = procs.map(function (p) {
      var c = -1;
      for (var k = 0; k < h.length; k++) { var i = algo === 'NEXT' ? (from + k) % h.length : k; if (h[i] < p) continue; if (c < 0 || (algo === 'BEST' && h[i] < h[c]) || (algo === 'WORST' && h[i] > h[c])) c = i; }
      if (c >= 0) { h[c] -= p; from = c; } return c;
    });
    return { place: place, left: h };
  }

  /* Paging and segmentation */
  function translate(addr, size, table) { var p = Math.floor(addr / size), d = addr % size, f = table[p]; return { page: p, offset: d, frame: f, phys: f == null ? null : f * size + d }; }
  function pageMath(vbits, pageBytes, entry) { var off = Math.log2(pageBytes), pages = Math.pow(2, vbits - off), size = pages * entry, per = pageBytes / entry; return { offset: off, pageBits: vbits - off, pages: pages, tableBytes: size, levels: Math.ceil((vbits - off) / Math.log2(per)) }; }
  function segment(table, s, d) { var x = table[s]; return !x || d >= x.limit ? null : x.base + d; }
  function tlb(hit, t, m, levels) { levels = levels || 1; return hit * (t + m) + (1 - hit) * (t + (levels + 1) * m); }

  /* fork(): each call doubles the processes when every process reaches it. */
  function forks(n) { return { total: Math.pow(2, n), children: Math.pow(2, n) - 1 }; }

  /* Disk times in milliseconds */
  function diskTime(seek, rpm, sectors, n) { var rot = 60000 / rpm; return { rotation: rot, latency: rot / 2, transfer: rot * (n || 1) / sectors, total: seek + rot / 2 + rot * (n || 1) / sectors }; }

  /* Largest file through an inode */
  function inode(block, ptr, direct, s, d, t) { var k = block / ptr; return { per: k, blocks: direct + s * k + d * k * k + t * k * k * k, bytes: (direct + s * k + d * k * k + t * k * k * k) * block }; }

  /* Permissions */
  function octalToRwx(o) { return String(o).split('').map(function (c) { c = +c; return (c & 4 ? 'r' : '-') + (c & 2 ? 'w' : '-') + (c & 1 ? 'x' : '-'); }).join(''); }
  function rwxToOctal(s) { return s.match(/.{3}/g).map(function (x) { return (x[0] === 'r' ? 4 : 0) + (x[1] === 'w' ? 2 : 0) + (x[2] === 'x' ? 1 : 0); }).join(''); }
  function umask(mask, dir) { var b = dir ? 7 : 6; return ('00' + mask).slice(-3).split('').map(function (m) { return b & ~(+m); }).join(''); }

  /* Smallest number of units that can never deadlock when n processes each need up to m */
  function noDeadlock(n, m) { return n * (m - 1) + 1; }

  CSQ.os = { schedule: schedule, disk: disk, need: need, safety: safety, request: request, fit: fit, translate: translate, pageMath: pageMath, segment: segment, tlb: tlb, forks: forks, diskTime: diskTime, inode: inode, octalToRwx: octalToRwx, rwxToOctal: rwxToOctal, umask: umask, noDeadlock: noDeadlock };
})(typeof globalThis !== 'undefined' ? globalThis : this);
