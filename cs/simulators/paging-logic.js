/* Page replacement logic. Pure functions: no page elements, no storage.
   Tested in tests/cases.js against known answers. */
(function (g) {
  var CSQ = g.CSQ = g.CSQ || {};
  var NAMES = { FIFO: 'FIFO', LRU: 'LRU', OPT: 'Optimal', CLOCK: 'Second chance' };

  /* Turn "7 0 1, 2" into [7,0,1,2]. Returns {refs, error}. */
  function parseRefs(text) {
    var parts = String(text).trim().split(/[\s,]+/).filter(Boolean);
    if (!parts.length) return { refs: [], error: 'Type at least one page number.' };
    if (parts.length > 30) return { refs: [], error: 'Use 30 page numbers or fewer.' };
    for (var i = 0; i < parts.length; i++) {
      if (!/^\d{1,2}$/.test(parts[i])) return { refs: [], error: '"' + parts[i] + '" is not a page number. Use whole numbers from 0 to 99.' };
    }
    return { refs: parts.map(Number), error: '' };
  }

  function nextUse(refs, page, after) {
    var k = refs.indexOf(page, after + 1);
    return k === -1 ? Infinity : k;
  }

  /* algo: FIFO | LRU | OPT | CLOCK. refs: page numbers. n: number of frames.
     Every step records what an examiner's table needs, plus the facts used to pick the victim. */
  function simulate(algo, refs, n) {
    if (!NAMES[algo]) throw new Error('Unknown algorithm ' + algo);
    if (!(n >= 1)) throw new Error('Need at least one frame');
    var slots = [], hand = 0, steps = [], faults = 0, replacements = 0;
    refs.forEach(function (page, t) {
      var at = -1, i;
      for (i = 0; i < slots.length; i++) if (slots[i].page === page) at = i;
      var step = { t: t, page: page, hit: at !== -1, victim: null, slot: at, tie: false, facts: null };
      if (step.hit) {
        slots[at].used = t; slots[at].bit = 1;
      } else {
        faults++;
        if (slots.length < n) {
          slots.push({ page: page, loaded: t, used: t, bit: 1 });
          step.slot = slots.length - 1;
        } else {
          step.facts = slots.map(function (s) {
            return { page: s.page, loaded: s.loaded, used: s.used, next: nextUse(refs, s.page, t), bit: s.bit };
          });
          var v = 0;
          if (algo === 'CLOCK') {
            while (slots[hand].bit === 1) { slots[hand].bit = 0; hand = (hand + 1) % n; }
            v = hand; hand = (hand + 1) % n;
          } else {
            for (i = 1; i < n; i++) if (better(algo, step.facts[i], step.facts[v])) v = i;
            if (algo === 'OPT') step.tie = step.facts.filter(function (f) { return f.next === step.facts[v].next; }).length > 1;
          }
          replacements++;
          step.victim = slots[v].page; step.slot = v;
          slots[v] = { page: page, loaded: t, used: t, bit: 1 };
        }
      }
      step.frames = []; step.bits = [];
      for (i = 0; i < n; i++) { step.frames.push(slots[i] ? slots[i].page : null); step.bits.push(slots[i] ? slots[i].bit : null); }
      steps.push(step);
    });
    return { algo: algo, name: NAMES[algo], refs: refs.slice(), n: n, steps: steps, faults: faults, hits: refs.length - faults, replacements: replacements };
  }

  /* Is a a better page to remove than b? */
  function better(algo, a, b) {
    if (algo === 'FIFO') return a.loaded < b.loaded;
    if (algo === 'LRU') return a.used < b.used;
    if (a.next !== b.next) return a.next > b.next;
    return a.loaded < b.loaded; /* Optimal tie: the older page leaves. The fault count is the same either way. */
  }

  /* Effective access time in nanoseconds. faultNs is the full time of a faulting access. */
  function eat(p, memNs, faultNs) { return (1 - p) * memNs + p * faultNs; }

  function randomRefs(len, pages, rnd) {
    rnd = rnd || Math.random;
    var out = [];
    while (out.length < len) {
      var x = 1 + Math.floor(rnd() * pages);
      if (x !== out[out.length - 1]) out.push(x);
    }
    return out;
  }

  CSQ.paging = { NAMES: NAMES, parseRefs: parseRefs, simulate: simulate, eat: eat, randomRefs: randomRefs };
})(typeof globalThis !== 'undefined' ? globalThis : this);
