/* Progress: points, streak, finished lessons, mistake notebook.
   The rules are pure functions (tested); only load() and save() touch localStorage. */
(function (g) {
  var CSQ = g.CSQ = g.CSQ || {};
  var KEY = 'csquest.v1', GAPS = [1, 3, 7, 21];

  function blank() { return { v: 1, points: 0, awards: {}, days: [], lessons: {}, mistakes: {}, boss: {} }; }

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function dayStr(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function addDays(s, n) { var p = s.split('-').map(Number); return dayStr(new Date(p[0], p[1] - 1, p[2] + n, 12)); }

  /* Each award counts once, so repeating a page cannot collect points again. */
  function award(st, key, pts, today) {
    touch(st, today);
    if (Object.prototype.hasOwnProperty.call(st.awards, key)) return 0;
    st.awards[key] = pts; st.points += pts; return pts;
  }
  function touch(st, today) { if (st.days.indexOf(today) === -1) { st.days.push(today); st.days.sort(); } }

  /* Days in a row. Today not studied yet does not break the streak until the day is over. */
  function streak(st, today) {
    var d = st.days.indexOf(today) !== -1 ? today : addDays(today, -1), n = 0;
    while (st.days.indexOf(d) !== -1) { n++; d = addDays(d, -1); }
    return n;
  }

  /* Wrong: come back after 1 day. Then each correct review moves to 3, 7 and 21 days, then it is cleared. */
  function wrong(st, qid, today) { st.mistakes[qid] = { stage: 0, due: addDays(today, GAPS[0]) }; }
  function reviewed(st, qid, ok, today) {
    if (!ok) return wrong(st, qid, today);
    var m = st.mistakes[qid]; if (!m) return;
    m.stage++;
    if (m.stage >= GAPS.length) delete st.mistakes[qid]; else m.due = addDays(today, GAPS[m.stage]);
  }
  function due(st, today) { return Object.keys(st.mistakes).filter(function (q) { return st.mistakes[q].due <= today; }).sort(); }

  /* Check a backup before trusting it. Returns a clean copy or null. */
  function clean(o) {
    if (!o || typeof o !== 'object' || o.v !== 1 || !Array.isArray(o.days)) return null;
    var s = blank(), DAY = /^\d{4}-\d\d-\d\d$/, k;
    for (k in o.awards || {}) if (typeof o.awards[k] === 'number' && o.awards[k] >= 0 && isFinite(o.awards[k])) { s.awards[k] = o.awards[k]; s.points += o.awards[k]; }
    s.days = o.days.filter(function (d, i) { return DAY.test(d) && o.days.indexOf(d) === i; }).sort();
    for (k in o.lessons || {}) if (o.lessons[k] && typeof o.lessons[k] === 'object') s.lessons[k] = { done: o.lessons[k].done === true, step: Math.max(1, Math.min(10, o.lessons[k].step | 0)) };
    for (k in o.mistakes || {}) { var m = o.mistakes[k]; if (m && GAPS[m.stage] && DAY.test(m.due)) s.mistakes[k] = { stage: m.stage, due: m.due }; }
    for (k in o.boss || {}) { var b = o.boss[k]; if (b && isFinite(b.got) && isFinite(b.max) && typeof b.got === 'number' && typeof b.max === 'number') s.boss[k] = { got: b.got, max: b.max }; }
    return s;
  }

  var state = null, okToSave = true;
  function load() {
    if (state) return state;
    try { state = clean(JSON.parse(g.localStorage.getItem(KEY))); } catch (e) { okToSave = false; }
    return state = state || blank();
  }
  function save() {
    try { g.localStorage.setItem(KEY, JSON.stringify(load())); okToSave = true; } catch (e) { okToSave = false; }
    if (g.document) g.document.dispatchEvent(new CustomEvent('csq:progress'));
  }

  CSQ.store = {
    GAPS: GAPS, blank: blank, dayStr: dayStr, addDays: addDays, award: award, touch: touch, streak: streak,
    wrong: wrong, reviewed: reviewed, due: due, clean: clean, load: load, save: save,
    today: function () { return dayStr(new Date()); },
    canSave: function () { load(); return okToSave; },
    replace: function (s) { state = s; save(); }
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
