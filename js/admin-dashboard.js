/* The admin Dashboard (3 Nov 2026, head chef: The Pass board with three written headlines on top).
   Reads one record, analysis/dashboard, written by the nightly analysis job (scripts/dashboard.mjs), plus
   analysis/health and, since 14 Dec 2026, analysis/jobs (the overnight check): 3 reads when the page first opens, kept
   in this access context's memory until Refresh or a change of person. Nothing is saved on the device. Every number links to the report it came from.
   Waste is counted in lines and amounts, never prices. Delivery temperatures are not judged here. */
(function () {
  'use strict';
  var API = 1, api, context = '', state;
  var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var HEAT = 5;
  function reset() { context = ''; state = { period: 30, data: undefined, health: null, jobs: undefined, error: false, loading: false, req: 0, loans: undefined, watch: undefined, add: null, saving: false, msg: '' }; }
  reset();
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function valid() { return !!(api && api.allowed() && api.context() === context); }
  function bind(adapter) {
    if (adapter) api = adapter;
    if (!api || !api.allowed()) { reset(); return false; }
    if (context !== api.context()) { reset(); context = api.context(); }
    return true;
  }
  function redraw() { if (valid()) api.draw(); }

  /* ---------- reading the record: everything from Firestore is checked by type before use ---------- */
  function n(v) { return typeof v === 'number' && isFinite(v) && v >= 0 ? v : 0; }
  function str(v, max) { return typeof v === 'string' ? v.slice(0, max || 80) : ''; }
  function counts(o) { var out = {}; if (o && typeof o === 'object') Object.keys(o).slice(0, 60).forEach(function (k) { if (n(o[k])) out[str(k)] = n(o[k]); }); return out; }
  function mins(o) {
    var out = {};
    if (o && typeof o === 'object') Object.keys(o).slice(0, 60).forEach(function (k) { if (Array.isArray(o[k])) out[str(k)] = o[k].filter(function (m) { return n(m) > 0; }).slice(0, 2000); });
    return out;
  }
  /* A renamed section's old name counts under its name now (head chef, 13 Nov 2026, docs/section-renames.md): the
     nightly record keeps the names lines were written under, and the book's api.secNow() folds them here. An older
     book sends no secNow, and every name stays as written. */
  function fold(k) { var f = api && typeof api.secNow === 'function' ? api.secNow(k) : k; return str(f) || k; }
  function secCounts(o) { var c = counts(o), out = {}; Object.keys(c).forEach(function (k) { var f = fold(k); out[f] = (out[f] || 0) + c[k]; }); return out; }
  function secMins(o) { var m = mins(o), out = {}; Object.keys(m).forEach(function (k) { var f = fold(k); out[f] = (out[f] || []).concat(m[k]).slice(0, 2000); }); return out; }
  /* The cleaning count on a day's row, as far as the Inbox needs it (26 Nov 2026): not counted, an older count, or the
     number missed with the weekly and monthly jobs one by one (their key, name, section and state). Who did a job and
     who was on a section are left out here: the Inbox names no person. */
  function cleanCount(c) {
    if (!c || typeof c !== 'object') return null;
    if (c.nc) return { nc: true };
    if (!c.rn || typeof c.rn !== 'object') return { old: true };
    var r = !c.cut && Array.isArray(c.r) ? c.r.slice(0, 40).filter(function (x) { return x && str(x.k, 120) && str(x.t); }).map(function (x) { return { k: str(x.k, 120), t: str(x.t), s: str(x.s, 40), sn: str(x.sn, 40), st: str(x.st, 1) }; }) : null;
    return { miss: n(c.rn.miss), rN: n(c.rN), r: r };
  }
  // Chef looked (2 Dec 2026): the Pack down stations a night kept with something unusual, by id; null when not kept
  function closeOdd(pk) { return pk && pk.v === 1 && Array.isArray(pk.s) ? pk.s.filter(function (x) { return x && /^(hot|grill|pans|fry)$/.test(x.g) && x.q !== 1; }).map(function (x) { return x.g; }) : null; }
  function clean(d) {
    if (!d || !Array.isArray(d.days)) return null;
    var days = d.days.filter(function (r) { return r && /^\d{4}-\d{2}-\d{2}$/.test(r.day); }).map(function (r) {
      var p = r.p || {}, w = r.w || {}, x = r.x || {};
      return { day: r.day, p: { n: n(p.n), w: n(p.w), t: n(p.t), r: n(p.r), sec: secCounts(p.sec), mins: secMins(p.mins), who: counts(p.who) },
        w: { n: n(w.n), reason: counts(w.reason), sec: secCounts(w.sec), items: (Array.isArray(w.items) ? w.items : []).slice(0, 400).filter(function (i) { return i && str(i.t); }).map(function (i) { return { t: str(i.t), u: str(i.u, 40), a: n(i.a), n: n(i.n) }; }) },
        x: { out: n(x.out), in: n(x.in) }, c: cleanCount(r.fs && r.fs.c), pk: closeOdd(r.fs && r.fs.pk) };
    }).sort(function (a, b) { return a.day < b.day ? -1 : a.day > b.day ? 1 : 0; });
    var nd = d.needs && typeof d.needs === 'object' ? { links: n(d.needs.links) } : null;
    return { at: n(d.at), from: str(d.from, 10), to: str(d.to, 10), days: days, needs: nd, cleanFrom: /^\d{4}-\d{2}-\d{2}$/.test(d.cleanFrom) ? d.cleanFrom : '' };
  }
  function load(force) {
    // A failed read waits for Refresh: never an automatic retry loop.
    if (!valid() || state.loading || (!force && (state.data !== undefined || state.error))) return;
    var req = ++state.req;
    state.loading = true; state.error = false; state.loans = undefined; state.watch = undefined; state.jobs = undefined;
    // The watch list: one read of dashwatch/main, with the records above. A failed read says so; nothing is kept.
    if (api.watchGet) api.watchGet().then(function (d) { if (valid() && req === state.req) { state.watch = cleanWatch(d); redraw(); } }, function () { if (valid() && req === state.req) { state.watch = 'error'; redraw(); } });
    // Needs you: transfers not returned, one query of the open loans (one read each, at least 1) with the records above.
    if (api.loans) api.loans().then(function (list) { if (valid() && req === state.req) { state.loans = Array.isArray(list) ? list : 'error'; redraw(); } }, function () { if (valid() && req === state.req) { state.loans = 'error'; redraw(); } });
    // Backup and overnight checks (14 Dec 2026): analysis/jobs, one read with the two below, caught on its own. null when
    // there is no record yet, 'error' when the read failed or the record is damaged: never read as fine.
    var jp = api.get('analysis/jobs').then(function (d) { return cleanJobs(d); }, function () { return 'error'; }).catch(function () { return 'error'; });
    // On open, then only on Refresh: one read of each record, never a timer.
    Promise.all([api.get('analysis/dashboard'), api.get('analysis/health').catch(function () { return null; }), jp]).then(function (res) {
      if (!valid() || req !== state.req) return;
      state.loading = false; state.data = clean(res[0]); state.health = res[1] && typeof res[1] === 'object' ? res[1] : null; state.jobs = res[2]; state.looks = undefined;
      // Chef looked (2 Dec 2026): only when last night was kept with something unusual, its looks (shared with Records)
      var ly = state.data && dayBefore(api.today()), lr = ly && state.data.days.filter(function (x) { return x.day === ly; })[0];
      if (api.closeLooks && lr && lr.pk && lr.pk.length) api.closeLooks(ly, !!force).then(function (v) { if (valid() && req === state.req) { state.looks = v && typeof v === 'object' ? v : 'error'; redraw(); } }, function () { if (valid() && req === state.req) { state.looks = 'error'; redraw(); } });
      redraw();
    }, function () {
      if (!valid() || req !== state.req) return;
      // A failed read is shown as failed, never as zero, and nothing is kept.
      state.loading = false; state.error = true; state.data = undefined;
      redraw();
      // the overnight checks still say what they read when the numbers could not load
      jp.then(function (j) { if (valid() && req === state.req) { state.jobs = j; redraw(); } });
    });
  }

  /* ---------- sums over a period ---------- */
  function rowsOf(len, back) { var d = state.data.days, end = d.length - (back || 0); return end - len < 0 ? null : d.slice(end - len, end); }
  function sum(rows, f) { return rows.reduce(function (s, r) { return s + f(r); }, 0); }
  function pct(rows) { var all = sum(rows, function (r) { return r.p.n; }); return all ? Math.round(100 * sum(rows, function (r) { return r.p.t; }) / all) : null; }
  function median(list) { if (!list.length) return null; var v = list.slice().sort(function (a, b) { return a - b; }); return v[Math.floor(v.length / 2)]; }
  function allMins(rows, sec) { var out = []; rows.forEach(function (r) { Object.keys(r.p.mins).forEach(function (k) { if (!sec || k === sec) out = out.concat(r.p.mins[k]); }); }); return out; }
  function dur(m) { if (m == null) return 'No ticks'; m = Math.round(m); var h = Math.floor(m / 60), r = m % 60; return h ? h + ' h' + (r ? ' ' + r + ' min' : '') : r + ' min'; }
  function dow(day) { return new Date(day + 'T12:00:00Z').getUTCDay(); }
  function dayLabel(day) { var d = new Date(day + 'T12:00:00Z'); return DAYS[d.getUTCDay()].slice(0, 3) + ' ' + d.getUTCDate() + ' ' + MON[d.getUTCMonth()]; }
  function shortDay(day) { var d = new Date(day + 'T12:00:00Z'); return d.getUTCDate() + ' ' + MON[d.getUTCMonth()]; }
  function weeks(rows) { var out = []; for (var i = rows.length % 7; i < rows.length; i += 7) out.push(rows.slice(i, i + 7)); return out; }
  // the admin page's own name from js/prep.js (A_TAB_NAMES); a phone still on an older saved book has no pageName yet
  function pageName(t) { return api.pageName ? api.pageName(t) : { waste: 'Wastage', cutoffs: 'Order deadlines' }[t] || 'Prep list'; }
  function reasonName(k) { return k === 'none' ? 'No reason given' : api.reasonName ? api.reasonName(k) : k; }
  function top(o) { var k = Object.keys(o).sort(function (a, b) { return o[b] - o[a] || (a < b ? -1 : 1); })[0]; return k ? [k, o[k]] : null; }
  function addTo(o, from) { Object.keys(from).forEach(function (k) { o[k] = (o[k] || 0) + from[k]; }); return o; }

  /* ---------- small marks ---------- */
  function delta(val, before, goodUp, unit, fmt, label) {
    if (val == null || before == null) return '<span class="dsh-delta dsh-flat">' + esc(label || 'Nothing to compare yet') + '</span>';
    var diff = val - before, show = fmt ? fmt(Math.abs(diff)) : String(Math.abs(Math.round(diff)));
    if (Math.abs(diff) < 0.5) return '<span class="dsh-delta dsh-flat">Same as before</span>';
    var better = goodUp ? diff > 0 : diff < 0;
    return '<span class="dsh-delta ' + (better ? 'dsh-good' : 'dsh-bad') + '"><span aria-hidden="true">' + (diff > 0 ? '&#9650;' : '&#9660;') + '</span> ' +
      (diff > 0 ? 'Up ' : 'Down ') + esc(show + (unit || '')) + ', ' + (better ? 'better' : 'worse') + '</span>';
  }
  function spark(vals) {
    var v = vals.filter(function (x) { return x != null; });
    if (v.length < 2) return '<span class="dsh-spark" aria-hidden="true"></span>';
    var max = Math.max.apply(null, v), min = Math.min.apply(null, v); if (max === min) { max += 1; min -= 1; }
    var pts = [], last = null;
    vals.forEach(function (x, i) { if (x == null) return; var px = (i / (vals.length - 1)) * 100, py = 30 - ((x - min) / (max - min)) * 26 - 2; pts.push(px.toFixed(2) + ' ' + py.toFixed(2)); last = [px, py]; });
    var d = 'M' + pts.join(' L');
    return '<span class="dsh-spark" aria-hidden="true"><svg viewBox="0 0 100 30" preserveAspectRatio="none" focusable="false"><path class="dsh-spark-area" d="' + d + ' L' + last[0].toFixed(2) + ' 30 L' + pts[0].split(' ')[0] + ' 30 Z"/><path class="dsh-spark-line" d="' + d + '"/></svg><i style="left:' + last[0].toFixed(2) + '%;top:' + (last[1] / 30 * 100).toFixed(2) + '%"></i></span>';
  }
  function niceMax(v) { if (v <= 0) return 4; var p = Math.pow(10, Math.floor(Math.log(v) / Math.LN10)), m = [1, 2, 2.5, 5, 10]; for (var i = 0; i < m.length; i++) if (m[i] * p >= v) return m[i] * p; return 10 * p; }
  function num(x) { return Math.round(x * 10) / 10; }

  /* ---------- the three headlines (fixed rules, the same every night) ---------- */
  function headlines() {
    var out = [], d = state.data.days, last = d[d.length - 1];
    if (last && last.p.n >= 3) {
      var same = d.filter(function (r) { return dow(r.day) === dow(last.day) && r.p.n >= 3; }).slice(-8), p = Math.round(100 * last.p.t / last.p.n);
      var others = same.slice(0, -1).map(function (r) { return Math.round(100 * r.p.t / r.p.n); }), name = DAYS[dow(last.day)];
      var tone = 'flat', note = '';
      if (others.length >= 3) {
        if (p > Math.max.apply(null, others)) { tone = 'good'; note = 'The best ' + name + ' in ' + same.length + ' weeks.'; }
        else if (p < Math.min.apply(null, others)) { tone = 'bad'; note = 'The lowest ' + name + ' in ' + same.length + ' weeks.'; }
        else note = 'A usual ' + name + ': the middle of the last ' + same.length + ' was ' + median(others.concat([p])) + '%.';
      }
      out.push({ tone: tone, tag: (tone === 'good' ? 'Better' : tone === 'bad' ? 'Worse' : 'Steady') + ', ' + name, open: 'insights',
        h: p + '% of ' + name + '\'s prep list was ticked off.', p: (note ? note + ' ' : '') + last.p.t + ' of ' + last.p.n + ' lines, ' + last.p.r + ' rolled over from earlier days.' });
    }
    var w7 = rowsOf(7, 0), w14 = rowsOf(7, 7);
    if (w7 && w14) {
      var a = sum(w7, function (r) { return r.w.n; }), b = sum(w14, function (r) { return r.w.n; });
      if (a || b) {
        var reasons = w7.reduce(function (o, r) { return addTo(o, r.w.reason); }, {}), secs = w7.reduce(function (o, r) { return addTo(o, r.w.sec); }, {}), tr = top(reasons), ts = top(secs);
        out.push({ tone: a > b ? 'bad' : a < b ? 'good' : 'flat', tag: (a > b ? 'Worse' : a < b ? 'Better' : 'Steady') + ', last 7 days', open: 'waste',
          h: a === b ? 'Waste is the same as the week before: ' + a + ' lines.' : 'Waste is ' + (a > b ? 'up' : 'down') + ': ' + a + ' lines in the last 7 days, ' + b + ' the 7 before.',
          p: a ? 'The most common reason was ' + reasonName(tr[0]) + ' (' + tr[1] + ' of ' + a + ').' + (ts ? ' ' + ts[0] + ' logged the most (' + ts[1] + ').' : '') : 'No waste was logged in the last 7 days.' });
      }
    }
    if (w7) {
      var bySec = {};
      w7.forEach(function (r) { Object.keys(r.p.mins).forEach(function (k) { bySec[k] = (bySec[k] || []).concat(r.p.mins[k]); }); });
      var slow = Object.keys(bySec).filter(function (k) { return bySec[k].length >= 3; }).map(function (k) { return [k, median(bySec[k])]; }).sort(function (x, y) { return y[1] - x[1]; });
      if (slow.length >= 2) {
        var before = w14 ? allMins(w14, slow[0][0]) : [], was = before.length >= 3 ? median(before) : null, fast = slow[slow.length - 1];
        var change = was == null ? '' : Math.abs(was - slow[0][1]) < 5 ? ' About the same as the week before.' : ' ' + dur(Math.abs(was - slow[0][1])) + (slow[0][1] < was ? ' quicker' : ' slower') + ' than the week before.';
        out.push({ tone: was == null || Math.abs(was - slow[0][1]) < 5 ? 'flat' : slow[0][1] < was ? 'good' : 'bad', tag: 'Slowest section, last 7 days', open: 'insights',
          h: slow[0][0] + ' was the slowest section to tick: typical ' + dur(slow[0][1]) + '.', p: 'From writing a line to ticking it, last 7 days.' + change + ' ' + fast[0] + ' was quickest at ' + dur(fast[1]) + '.' });
      }
    }
    return out.slice(0, 3);
  }
  function headlinesHTML() {
    var h = headlines();
    if (!h.length) return '';
    return '<section class="dsh-heads" aria-label="What changed"><h3 class="dsh-h">What changed</h3><div class="dsh-head-list">' + h.map(function (x) {
      return '<article class="dsh-head"><p class="dsh-tag dsh-tag-' + x.tone + '">' + esc(x.tag) + '</p><h4>' + esc(x.h) + '</h4><p>' + esc(x.p) + '</p><button type="button" class="dsh-more" data-dsh="open" data-t="' + x.open + '">' + 'Open ' + esc(pageName(x.open)) + '</button></article>';
    }).join('') + '</div></section>';
  }

  /* ---------- Last N days against the N before (head chef, 10 Nov 2026, docs/admin-dashboard-restyle-options/brief.md):
     one table in place of the five tiles, the same numbers Insights counts, the change in words by today's delta() rule.
     Each measure's name opens its report. ---------- */
  function cmpHTML(cur, prev, len) {
    var cmp = !!prev, noPrev = 'No earlier ' + len + ' days to compare', none = 'No earlier ' + len + ' days';
    function tot(rows, f) { return rows ? sum(rows, f) : null; }
    var p = pct(cur), pp = cmp ? pct(prev) : null, tm = median(allMins(cur)), tp = cmp ? median(allMins(prev)) : null;
    var rf = function (x) { return x.p.r; }, wf = function (x) { return x.w.n; }, of = function (x) { return x.x.out; }, inf = function (x) { return x.x.in; };
    var r = tot(cur, rf), rp = cmp ? tot(prev, rf) : null, w = tot(cur, wf), wp = cmp ? tot(prev, wf) : null;
    var xo = tot(cur, of), xop = cmp ? tot(prev, of) : null, xi = tot(cur, inf), xip = cmp ? tot(prev, inf) : null;
    // transfers are neither better nor worse: the difference in words only
    function plain(v, b) { if (b == null) return '<span class="dsh-delta dsh-flat">' + esc(noPrev) + '</span>'; var d = v - b; return '<span class="dsh-delta dsh-flat">' + (!d ? 'Same as before' : (d > 0 ? 'Up ' : 'Down ') + Math.abs(d)) + '</span>'; }
    function pc(v) { return v == null ? 'No lines' : v + '%'; }
    var rows = [
      ['insights', 'Prep list ticked off', pc(p), cmp ? pc(pp) : none, delta(p, pp, true, ' pts', null, noPrev)],
      ['insights', 'Lines rolled over', String(r), cmp ? String(rp) : none, delta(r, rp, false, '', null, noPrev)],
      ['insights', 'Typical time to tick', dur(tm), cmp ? dur(tp) : none, delta(tm, tp, false, '', dur, noPrev)],
      ['waste', 'Wastage lines', String(w), cmp ? String(wp) : none, delta(w, wp, false, '', null, noPrev)],
      ['transfers', 'Transfers out', String(xo), cmp ? String(xop) : none, plain(xo, xop)],
      ['transfers', 'Transfers in', String(xi), cmp ? String(xip) : none, plain(xi, xip)]
    ];
    return '<section class="dsh-cmp" aria-label="' + esc('Last ' + len + ' days against the ' + len + ' before') + '"><h3 class="a-ch-h">Last ' + len + ' days against the ' + len + ' before</h3>' +
      '<div class="a-tablewrap" tabindex="0" role="region" aria-label="Comparison table, scrolls sideways"><table class="a-table a-plain dsh-cmp-t" data-ux-table="off"><thead><tr><th scope="col">Measure</th><th scope="col">Last ' + len + ' days</th><th scope="col">' + len + ' days before</th><th scope="col">Change</th></tr></thead><tbody>' +
      rows.map(function (x) { return '<tr><th scope="row"><button type="button" class="dsh-more" data-dsh="open" data-t="' + x[0] + '">' + esc(x[1]) + '</button></th><td>' + esc(x[2]) + '</td><td>' + esc(x[3]) + '</td><td>' + x[4] + '</td></tr>'; }).join('') +
      '</tbody></table></div><p class="hint">Change is the exact difference. Same as before only when nothing changed.</p></section>';
  }

  /* ---------- charts ---------- */
  function reasonsHTML(cur, prev) {
    var a = cur.reduce(function (o, r) { return addTo(o, r.w.reason); }, {}), b = prev ? prev.reduce(function (o, r) { return addTo(o, r.w.reason); }, {}) : null;
    var keys = Object.keys(a).concat(b ? Object.keys(b) : []).filter(function (k, i, all) { return all.indexOf(k) === i; }).sort(function (x, y) { return (a[y] || 0) - (a[x] || 0) || (b ? (b[y] || 0) - (b[x] || 0) : 0); }).slice(0, 6);
    var body;
    if (!keys.length) body = '<p class="hint">No waste was logged in this period.</p>';
    else {
      var max = niceMax(Math.max.apply(null, keys.map(function (k) { return Math.max(a[k] || 0, b ? b[k] || 0 : 0); })));
      body = '<div class="dsh-bars">' + keys.map(function (k) {
        var tip = reasonName(k) + ': ' + (a[k] || 0) + ' lines' + (b ? ', ' + (b[k] || 0) + ' the period before' : '');
        return '<div class="dsh-bar" tabindex="0" data-dsh-tip="' + esc(tip) + '"><span class="dsh-bar-name">' + esc(reasonName(k)) + '</span><span class="dsh-track"><span class="dsh-fill" style="width:' + ((a[k] || 0) / max * 100).toFixed(1) + '%"></span>' +
          (b ? '<span class="dsh-was" style="left:' + ((b[k] || 0) / max * 100).toFixed(1) + '%"></span>' : '') + '</span><span class="dsh-bar-val">' + (a[k] || 0) + '</span></div>';
      }).join('') + '</div>';
    }
    return '<div class="dsh-panel"><div class="dsh-panel-head"><h3 class="a-ch-h">Wastage by reason</h3><button type="button" class="dsh-more" data-dsh="open" data-t="waste">Open Wastage</button></div>' +
      '<p class="hint">Lines logged.' + (b ? ' The dark mark is the period before.' : '') + '</p>' + body + '<div class="dsh-tip" role="status" hidden></div></div>';
  }
  function heatHTML(cur) {
    var tot = {}, per = {}, cnt = [0, 0, 0, 0, 0, 0, 0];
    cur.forEach(function (r) { var d = dow(r.day); cnt[d]++; Object.keys(r.p.sec).forEach(function (s) { tot[s] = (tot[s] || 0) + r.p.sec[s]; (per[s] = per[s] || [0, 0, 0, 0, 0, 0, 0])[d] += r.p.sec[s]; }); });
    var secs = Object.keys(tot).sort(function (x, y) { return tot[y] - tot[x]; });
    if (secs.length > 6) {
      var other = [0, 0, 0, 0, 0, 0, 0]; secs.slice(5).forEach(function (s) { per[s].forEach(function (v, i) { other[i] += v; }); });
      per['Other sections'] = other; secs = secs.slice(0, 5).concat(['Other sections']);
    }
    var order = [1, 2, 3, 4, 5, 6, 0], max = 0;
    secs.forEach(function (s) { order.forEach(function (d) { if (cnt[d]) max = Math.max(max, per[s][d] / cnt[d]); }); });
    var body = !secs.length ? '<p class="hint">No prep lines in this period.</p>' : '<div class="dsh-heat" style="--dsh-cols:' + order.length + '"><span></span>' + order.map(function (d) { return '<span class="dsh-heat-d"><abbr title="' + DAYS[d] + '">' + DAYS[d].charAt(0) + '</abbr></span>'; }).join('') +
      secs.map(function (s) {
        return '<span class="dsh-heat-s">' + esc(s) + '</span>' + order.map(function (d) {
          if (!cnt[d]) return '<span class="dsh-cell dsh-cell-none" tabindex="0" data-dsh-tip="' + esc(s + ', ' + DAYS[d] + ': no ' + DAYS[d] + ' in this period') + '">-</span>';
          var v = per[s][d] / cnt[d], step = max ? Math.min(HEAT, 1 + Math.floor(v / max * (HEAT - 0.001))) : 1;
          return '<span class="dsh-cell dsh-h' + step + '" tabindex="0" data-dsh-tip="' + esc(s + ', ' + DAYS[d] + ': ' + num(v) + ' lines a day on average') + '">' + Math.round(v) + '</span>';
        }).join('');
      }).join('') + '</div>';
    return '<div class="dsh-panel"><div class="dsh-panel-head"><h3 class="a-ch-h">Load by weekday</h3><button type="button" class="dsh-more" data-dsh="open" data-t="insights">Open ' + esc(pageName('insights')) + '</button></div>' +
      '<p class="hint">Prep lines written, on average per day. Darker is busier.</p>' + body + '<div class="dsh-tip" role="status" hidden></div></div>';
  }
  // Five rows need no search or sort: data-ux-table tells the shared report-table controls (js/controls.js) to leave it.
  function itemsHTML(cur, prev) {
    function agg(rows) { var m = {}; rows.forEach(function (r) { r.w.items.forEach(function (i) { var k = i.t.toLowerCase(); var a = m[k] = m[k] || { t: i.t, n: 0, amt: {} }; a.n += i.n; if (i.a) a.amt[i.u] = (a.amt[i.u] || 0) + i.a; }); }); return m; }
    var a = agg(cur), b = prev ? agg(prev) : null;
    var keys = Object.keys(a).sort(function (x, y) { return a[y].n - a[x].n || (x < y ? -1 : 1); }).slice(0, 5);
    var body = !keys.length ? '<p class="hint">No waste was logged in this period.</p>' : '<div class="dsh-scroll" tabindex="0" role="region" aria-label="Most wasted items, scrolls sideways"><table class="dsh-items" data-ux-table="none"><thead><tr><th scope="col">Item</th><th scope="col">Lines</th><th scope="col">Amount</th>' + (b ? '<th scope="col">Lines before</th>' : '') + '</tr></thead><tbody>' +
      keys.map(function (k) {
        var x = a[k], amt = Object.keys(x.amt).map(function (u) { return num(x.amt[u]) + (u ? ' ' + u : ''); }).join(', ') || 'Not recorded', was = b ? (b[k] ? b[k].n : 0) : null;
        return '<tr><th scope="row">' + esc(x.t) + '</th><td>' + x.n + '</td><td>' + esc(amt) + '</td>' + (b ? '<td>' + was + (x.n > was ? ' <span class="dsh-delta dsh-bad"><span aria-hidden="true">&#9650;</span> more now</span>' : x.n < was ? ' <span class="dsh-delta dsh-good"><span aria-hidden="true">&#9660;</span> fewer now</span>' : '') + '</td>' : '') + '</tr>';
      }).join('') + '</tbody></table></div>';
    return '<div class="dsh-panel"><div class="dsh-panel-head"><h3 class="a-ch-h">Most wasted</h3><button type="button" class="dsh-more" data-dsh="open" data-t="waste">All items</button></div><p class="hint">By lines logged. Amounts as typed, by unit.</p>' + body + '</div>';
  }

  /* ---------- To do (4 Nov 2026, design B, docs/admin-pages-options/brief.md): what is waiting, at the top of Today.
     The open kitchen mail is listed with the Kitchen mail page's own rows, ticked off and given a new "how soon" in
     place; every other row opens its page. Shown before the numbers, so it never waits for the nightly record. ---------- */
  var MAIL_MAX = 8;
  // the kitchen day before a kitchen day: plain date arithmetic on the day the book gave (api.today()), like dow() and daysSince()
  function dayBefore(day) { return new Date(Date.parse(day + 'T12:00:00Z') - 86400000).toISOString().slice(0, 10); }
  function daysSince(day, today) { return Math.max(0, Math.round((Date.parse(today + 'T12:00:00Z') - Date.parse(day + 'T12:00:00Z')) / 86400000)); }
  /* One Inbox row: its state word, title, detail and the button to the page where it is done. The laptop picked-row pane
     (8 Nov 2026) was removed on 10 Nov 2026 (head chef, docs/admin-dashboard-restyle-options/brief.md): it repeated the row. */
  function needRow(kind, tag, title, detail, open, label) {
    var tagCls = 'dsh-tag dsh-tag-' + (kind === 'due' ? 'bad' : kind === 'att' ? 'att' : kind === 'ok' ? 'good' : 'flat');
    return '<li class="dsh-need dsh-need-' + kind + '"><span class="dsh-need-mark" aria-hidden="true"></span><div><p class="' + tagCls + '">' + esc(tag) + '</p><p class="dsh-need-title">' + esc(title) + '</p>' +
      (detail ? '<p class="dsh-need-detail">' + esc(detail) + '</p>' : '') + '</div>' + (open ? '<button type="button" class="btn' + (kind === 'att' ? ' dark' : '') + '" data-dsh="open" data-t="' + open + '">' + esc(label) + '</button>' : '') + '</li>';
  }
  /* Cleaning results by section, step 2 (head chef, 26 Nov 2026, docs/cleaning-tracking-options/brief.md): last
     night's weekly and monthly jobs that nobody ticked, as one row for the night. Built from the board this page
     already holds (no read). It names sections and jobs, never a person: a missed job is its section's. It says only
     what the count knows: nothing while Cleaning is not switched on (no cleanFrom), nothing for a day the count does
     not cover or an older count, "not counted yet" for a night the run has not reached, and a number without
     sections when the jobs were not kept one by one. The button opens that night in Records and is drawn only when
     this shell can do that (api.openRecords). */
  function cleanNeed(dd, today) {
    if (!dd || !dd.cleanFrom || !Array.isArray(dd.days)) return null;
    var y = dayBefore(today);
    if (y < dd.cleanFrom) return null;
    var say = function (day, o) { return new Date(day + 'T12:00:00Z').toLocaleDateString('en-AU', Object.assign({ timeZone: 'UTC' }, o)); };
    var when = say(y, { weekday: 'long', day: 'numeric', month: 'long' });
    var row = dd.days.filter(function (r) { return r.day === y; })[0], c = row && row.c;
    if (!c) return { html: needRow('wait', 'Not counted yet', 'Cleaning, last night', 'The nightly run has not counted ' + when + ' yet. It runs at 03:00.', '', '') };
    if (c.nc || c.old) return null;
    if (!c.miss) return { clear: true };
    var m = c.miss, jobs = m === 1 ? ' weekly or monthly job' : ' weekly or monthly jobs';
    // the jobs one by one, only when the count kept every one of them: otherwise the number, with no sections
    var list = c.r && c.rN <= c.r.length ? c.r.filter(function (x) { return x.st === 'm'; }) : [];
    var title = m + jobs.replace(' job', ' cleaning job') + ' missed last night', detail = when + '.';
    if (list.length === m) {
      var secs = [], by = {};
      list.forEach(function (x) { if (!by[x.s]) { by[x.s] = []; secs.push(x.s); } by[x.s].push(x); });
      var name = function (s) { return api.secName ? api.secName(s, by[s][0].sn) : (s ? by[s][0].sn || 'A section' : 'Shared kitchen'); };
      // the same job missed on an earlier night that kept it, by its key: the latest one
      var also = function (x) { var d = ''; dd.days.forEach(function (r) { if (r.day < y && r.day > d && r.c && r.c.r && r.c.r.some(function (j) { return j.k === x.k && j.st === 'm'; })) d = r.day; }); return d ? ' (also missed ' + say(d, { weekday: 'short', day: 'numeric', month: 'short' }).replace(',', '') + ')' : ''; };
      // one place named in the title; with more, the detail names each (a shared job has no section, so no count of sections)
      if (secs.length === 1) title = name(secs[0]) + ': ' + m + jobs + ' missed last night';
      var shown = 0;
      detail += ' ' + secs.map(function (s) { var js = by[s].filter(function () { return shown++ < 4; }); return js.length ? name(s) + ': ' + js.map(function (x) { return x.t + also(x); }).join('; ') + '.' : ''; }).filter(Boolean).join(' ') + (m > 4 ? ' And ' + (m - 4) + ' more.' : '');
    }
    detail += ' Not ticked by midnight.';
    return { html: '<li class="dsh-need dsh-need-miss"><span class="dsh-need-mark" aria-hidden="true"></span><div><p class="dsh-tag dsh-tag-att">Missed</p><p class="dsh-need-title">' + esc(title) + '</p><p class="dsh-need-detail">' + esc(detail) + '</p></div>' +
      (api.openRecords ? '<button type="button" class="btn" data-dsh="records" data-day="' + y + '" data-at="' + n(dd.at) + '">Open that night</button>' : '') + '</li>' };
  }
  /* Chef looked (head chef, 2 Dec 2026, docs/close-look-options/brief.md): last night's Pack down stations with something
     unusual and no look yet, as one row that opens the night in Records at its close. A quiet night, a night not kept, or
     a night with every look saved puts nothing here. Names no person. */
  function closeNeed(dd, today) {
    if (!dd || !api.closeLooks || !api.openRecords) return '';
    var y = dayBefore(today), row = dd.days.filter(function (r) { return r.day === y; })[0];
    if (!row || !row.pk || !row.pk.length) return '';
    if (state.looks === undefined) return '';
    var name = function (g) { return (api.closeName && api.closeName(g)) || g; };
    var left = state.looks === 'error' ? row.pk : row.pk.filter(function (g) { return !state.looks[g]; });
    if (!left.length) return '';
    var title = state.looks === 'error' ? 'Last night\'s close: could not check the looks' : 'Last night\'s close: ' + left.length + (left.length === 1 ? ' section' : ' sections') + ' to look at';
    return '<li class="dsh-need dsh-need-att"><span class="dsh-need-mark" aria-hidden="true"></span><div><p class="dsh-tag dsh-tag-att">To look at</p><p class="dsh-need-title">' + esc(title) + '</p><p class="dsh-need-detail">' + esc(left.map(name).join(', ') + '. Something unusual in the Pack down.') + '</p></div>' +
      '<button type="button" class="btn dark" data-dsh="records" data-w="close" data-day="' + y + '" data-at="' + n(dd.at) + '">Look at last night</button></li>';
  }
  /* ---------- Backup and overnight checks (owner chose design M, 14 Dec 2026, docs/nightly-jobs-options/brief.md) ----------
     The overnight check (scripts/overnight-check.cjs) writes analysis/jobs after the night's jobs: for the backup, the
     prep and order suggestions (learn), the nightly numbers (analysis), the lock check and the safety rules, whether the
     newest run that did work passed. One row says the worst problem. For the book's owner a failed backup, lock check or
     rules publish is red and first, a stale check first too, the rest last. A later venue's head chef sees it quiet and
     last: the owner fixes it. No read of its own: the record comes with the numbers (load()). */
  var GH = 'https://github.com/KuschiKuschbert/leichhardt-kitchen/actions/';
  // the only addresses a button may open: a job's run, or a workflow's page, in this repository
  var GH_RX = /^https:\/\/github\.com\/KuschiKuschbert\/leichhardt-kitchen\/actions\/(runs\/\d+\/job\/\d+|workflows\/[a-z-]+\.yml)$/;
  var JOB_FILE = { backup: 'nightly-backup.yml', learn: 'nightly-learning.yml', analysis: 'nightly-learning.yml', lock: 'lock-probe.yml', rules: 'publish-rules.yml' };
  var JOB_NAME = { backup: 'The nightly backup', learn: 'The nightly numbers', analysis: 'The nightly numbers', lock: 'The lock check', rules: 'The safety rules' };
  var JOB_ST = ['ok', 'failed', 'none', 'missing'], HOUR = 3600000;
  function ghUrl(v) { return typeof v === 'string' && GH_RX.test(v) ? v : ''; }
  // the record, checked by type: a damaged one is 'error', a job not in it or with a state it does not know is 'missing' (never a pass)
  function cleanJobs(d) {
    if (d == null) return null;
    if (typeof d !== 'object' || d.v !== 1 || !d.jobs || typeof d.jobs !== 'object' || !n(d.at)) return 'error';
    var out = { at: n(d.at), jobs: {} };
    Object.keys(JOB_FILE).forEach(function (k) {
      var j = d.jobs[k] && typeof d.jobs[k] === 'object' ? d.jobs[k] : {}, st = JOB_ST.indexOf(j.st) >= 0 ? j.st : 'missing';
      out.jobs[k] = { st: st, last: n(j.last), good: n(j.good), url: st === 'failed' ? ghUrl(j.url) : '' };
    });
    return out;
  }
  // the day of a time as api.clock() says it, without the time ("Sun 13 Dec"): a second problem drops the worst one's time
  function dayOf(at) { return api.clock(at).replace(/ at \d\d?:\d\d$/, ''); }
  /* What is wrong, worst first: the backup, lock check and rules failed (red), the numbers and suggestions failed, the
     backup, numbers and lock check not run (late, judged here by the kitchen clock), and a job the check could not find.
     The older signs count too when the record does not already say so: analysis/health says the run failed after the
     numbers were made, or the numbers are more than 36 hours old. */
  function jobProblems(J, dd, h) {
    var t0 = api.now(), j = J ? J.jobs : {}, out = [];
    var t = function (at, full) { return full ? api.clock(at) : dayOf(at); };
    var page = function (k) { return GH + 'workflows/' + JOB_FILE[k]; };
    var failed = function (k) { return !!j[k] && j[k].st === 'failed'; };
    var late = function (k, hrs) { return !!j[k] && (j[k].st === 'ok' || j[k].st === 'none') && t0 - j[k].last > hrs * HOUR; };
    var nums = function (full, good) { return dd ? 'The numbers here are from ' + t(dd.at, full) + '.' : good ? 'Last good: ' + t(good, full) + '.' : ''; };
    var copy = function (full) { return j.backup.good ? 'No copy since ' + t(j.backup.good, full) + '.' : 'No good copy found.'; };
    var good = function (k, full, word) { return j[k].good ? ' ' + (word || 'Last good') + ': ' + t(j[k].good, full) + '.' : ''; };
    var add = function (k, red, tag, title, det, also, url) { out.push({ k: k, red: red, tag: tag, title: title, det: det, also: also, url: url }); };
    if (failed('backup')) add('backup', true, 'Failed', 'The nightly backup failed', copy, 'The backup failed too.', j.backup.url);
    if (failed('lock')) add('lock', true, 'Failed', 'The lock check failed', function (f) { return 'It checks private pages stay private.' + good('lock', f); }, 'The lock check failed too.', j.lock.url);
    if (failed('rules')) add('rules', true, 'Failed', 'Publishing the safety rules failed', function (f) { return 'They decide who may read what.' + good('rules', f); }, 'The safety rules failed too.', j.rules.url);
    var hFailed = !!dd && !!h && h.status === 'failed' && n(h.at) > dd.at, ddOld = !!dd && t0 - dd.at > 36 * HOUR, numsBad = failed('analysis') || hFailed;
    if (numsBad) add('analysis', false, 'Failed', 'The nightly numbers did not update', function (f) { return nums(f, j.analysis && j.analysis.good); }, 'The nightly numbers did not update either.', failed('analysis') ? j.analysis.url : page('analysis'));
    // "The numbers here did." only when the check saw them pass and they are not old: never beside a sentence that says otherwise
    var numsOk = !!j.analysis && j.analysis.st === 'ok' && !ddOld;
    if (failed('learn') && !numsBad) add('learn', false, 'Failed', 'Prep and order suggestions did not update', function (f) { return ((numsOk ? 'The numbers here did.' : '') + good('learn', f, 'Last good suggestions')).trim(); }, 'Prep and order suggestions did not update either.', j.learn.url);
    if (late('backup', 27)) add('backup', false, 'Not run', 'The nightly backup did not run', copy, 'The backup did not run either.', page('backup'));
    // numbers more than 36 hours old still say so when the suggestions failed too (late() is never true for a failed job)
    if ((late('learn', 27) || ddOld) && !numsBad) add('learn', false, 'Not run', 'The nightly numbers did not run', function (f) { return nums(f, j.learn && j.learn.good); }, 'The nightly numbers did not run either.', page('learn'));
    if (late('lock', 8 * 24)) add('lock', false, 'Not run', 'The lock check did not run', function (f) { return 'It checks private pages stay private, every Monday at 04:00.' + good('lock', f); }, 'The lock check did not run either.', page('lock'));
    var named = {};
    Object.keys(JOB_FILE).forEach(function (k) {
      if (!j[k] || j[k].st !== 'missing' || named[JOB_NAME[k]]) return;
      named[JOB_NAME[k]] = 1;
      add(k, false, 'Not checked', JOB_NAME[k] + ' could not be checked', function () { return 'The overnight check could not find it in GitHub.'; }, JOB_NAME[k] + ' could not be checked either.', page(k));
    });
    return out;
  }
  // an Inbox row with Open in GitHub (its own action: api.open opens book pages only), or the page's own Refresh
  function ghRow(kind, tag, title, detail, url, refresh) {
    var b = ghUrl(url) ? '<button type="button" class="btn' + (kind === 'att' ? ' dark' : '') + '" data-dsh="gh" data-u="' + esc(url) + '">Open in GitHub</button>' :
      refresh ? '<button type="button" class="btn" data-dsh="refresh">Refresh</button>' : '';
    return needRow(kind, tag, title, detail, '', '').replace(/<\/li>$/, b + '</li>');
  }
  // { first: a row before the others, last: a row after them, fine: the words for the quiet line }; nothing while it loads
  function jobsNeed() {
    var J = state.jobs, fix = api.canFix ? api.canFix() : null;
    if (J === undefined) return {};
    // a later venue's head chef, or while it is not known yet whose kitchen this is: quiet, last, no button
    var later = function (title, detail) { return { last: needRow('wait', 'Owner to fix', title, detail + ' The book\'s owner fixes this. Tell them if it is still here tomorrow.', '', '') }; };
    var rec = J && J !== 'error' ? J : null;
    if (rec && api.now() - rec.at > 36 * HOUR) {
      var sd = 'None since ' + dayOf(rec.at) + ', so the backup is not checked.';
      return fix === true ? { first: ghRow('att', 'Not run', 'Overnight checks not run', sd, GH + 'workflows/overnight-check.yml') } : later('Overnight checks not run', sd);
    }
    var ps = jobProblems(rec, state.data || null, state.health);
    if (!ps.length) {
      if (J === 'error') return { last: ghRow('wait', 'Not checked', 'Backup and overnight checks', 'Could not read them, so nothing here says they are fine.', '', true) };
      if (J === null) return { last: needRow('wait', 'Not checked yet', 'Backup and overnight checks', 'The first check runs tonight, after 05:00.', '', '') };
      // fine: said only when the check ran after the latest backup
      var hm = (api.clock(rec.at).match(/\d\d?:\d\d$/) || [''])[0];
      return { fine: rec.at >= rec.jobs.backup.last ? 'Backup and overnight checks fine, last checked ' + (dayOf(rec.at) === dayOf(api.now()) ? 'today at ' + hm : api.clock(rec.at)) + '.' : '' };
    }
    var w = ps[0], many = ps.length > 1;
    var detail = [w.det(!many), many ? ps[1].also : '', ps.length > 2 ? 'And ' + (ps.length - 2) + ' more.' : '', J === 'error' ? 'The other checks could not be read.' : ''].filter(Boolean).join(' ');
    if (fix !== true) return later(w.title, detail);
    return w.red ? { first: ghRow('due', w.tag, w.title, detail, w.url) } : { last: ghRow('att', w.tag, w.title, detail, w.url) };
  }
  function needsHTML(inbox) {
    var nd = api.needs ? api.needs() : {}, rows = [], mailDetails = '', clear = [], today = api.today();
    // Today's team (7 Nov 2026): not set yet for today, from what js/prep.js already read (no read of its own); an older
    // book sends nothing here and the row stays away
    if (nd.team === 'unset') rows.push(needRow('att', 'Not set', 'Today\'s team', 'Who is on which shift, their sections and breaks.', 'team', 'Set today\'s team'));
    else if (nd.team === 'error') rows.push(needRow('wait', 'Not checked', 'Today\'s team', 'Could not load today\'s team. The book tries again by itself.', 'team', 'Open Today\'s team'));
    else if (nd.team === 'set' && nd.dishy && nd.dishy.length) rows.push(needRow('flat', 'Not set', 'Dishy for ' + nd.dishy.join(' and '), 'Which section does the dishes. Set it on Today\'s team.', 'team', 'Set Dishy'));
    else if (nd.team === 'set') clear.push('today\'s team');
    // Kitchen mail: the open messages the panel already read when the book opened.
    if (nd.mail === undefined) {} else if (nd.mail === 'error') rows.push(needRow('wait', 'Not checked', 'Kitchen mail', 'Could not load the mail. The book tries again by itself.', 'mail', 'Open mail'));
    else if (nd.mail === 'loading') rows.push(needRow('wait', 'Checking', 'Kitchen mail', 'Still loading.', '', ''));
    else if (nd.mail.n) {
      // the rows come from js/prep.js (mlRow, every field through esc()); an older book without mailRows keeps the one line
      var mr = api.mailRows ? api.mailRows(MAIL_MAX) : null;
      // red only while a mail is new, or one marked Today or Food safety is still open; read mail that can wait is the quiet
      // waiting row (head chef, 27 Nov 2026, step 4: red every day stopped meaning anything). An older book without urg
      // keeps the red.
      var urg = nd.mail.urg === undefined ? nd.mail.n : nd.mail.urg, hot = !!(nd.mail.fresh || urg);
      var mailRow = needRow(hot ? 'due' : 'wait', nd.mail.fresh ? 'New' : 'Open', nd.mail.n + ' kitchen mail' + (nd.mail.n === 1 ? '' : 's') + ' open',
        nd.mail.fresh ? nd.mail.fresh + ' not read yet.' : urg ? 'All read. ' + urg + ' marked Today or Food safety.' : 'All read, not done yet.', 'mail', mr ? 'All kitchen mail' : 'Open mail');
      var details = mr && mr.html ? '<li class="dsh-todo-mail"><ul class="dsh-ml" aria-label="Open kitchen mail, most urgent first">' + mr.html + '</ul>' + (mr.more ? '<p class="hint">' + n(mr.more) + ' more in Kitchen mail.</p>' : '') + '</li>' : '';
      // In the Inbox, the priority queue comes first in the document, including for keyboard and screen-reader users.
      if (inbox) mailDetails = details;
      rows.push(mailRow + (inbox ? '' : details));
    }
    else clear.push('kitchen mail');
    // Meeting minutes: who still has to sign the latest, and actions past their date.
    if (nd.minutes === 'error') rows.push(needRow('wait', 'Not checked', 'Meeting minutes', 'Could not load the sign-offs.', 'minutes', 'Open minutes'));
    else if (nd.minutes === 'loading') rows.push(needRow('wait', 'Checking', 'Meeting minutes', 'Still loading the sign-offs.', '', ''));
    else if (nd.minutes) {
      if (nd.minutes.chase) rows.push(needRow(nd.minutes.late ? 'due' : 'wait', nd.minutes.late ? 'Late' : 'To sign', 'Minutes of ' + nd.minutes.label + ': ' + nd.minutes.chase + ' still to sign', nd.minutes.signed + ' of ' + (nd.minutes.signed + nd.minutes.chase) + ' signed.', 'minutes', 'Open minutes'));
      else clear.push('minutes');
      if (nd.minutes.overdue) rows.push(needRow('due', 'Overdue', nd.minutes.overdue + ' meeting action' + (nd.minutes.overdue === 1 ? '' : 's') + ' past the date', 'From the minutes of ' + nd.minutes.label + '.', 'minutes', 'Open minutes'));
    }
    // The Review desk queues, counted by the nightly run with the Review desk's own code (counts only).
    var q = state.data && state.data.needs;
    if (q) {
      if (q.links) rows.push(needRow('wait', 'To review', q.links + ' name link' + (q.links === 1 ? '' : 's') + ' to check', 'Names the team wrote that are not matched to a recipe or supplier item yet. Counted at ' + api.clock(state.data.at) + '.', 'references', 'Match item names'));
      else clear.push('item links');
      // training reviews: retired with the written assessments on 10 Nov 2026 (needs.training is no longer published since 13 Nov 2026)
    }
    // Cleaning: last night's weekly and monthly jobs, from the board (26 Nov 2026)
    var cn = cleanNeed(state.data, today);
    if (cn && cn.html) rows.push(cn.html); else if (cn && cn.clear) clear.push('last night\'s weekly and monthly cleaning');
    var lk = closeNeed(state.data, today);
    if (lk) rows.push(lk);
    // Transfers not returned: lent or borrowed before today and still open.
    if (state.loans === undefined) rows.push(needRow('wait', 'Checking', 'Transfers', 'Still loading.', '', ''));
    else if (state.loans === 'error') rows.push(needRow('wait', 'Not checked', 'Transfers', 'Could not load the open transfers.', 'transfers', 'Open Transfers'));
    else {
      var open = state.loans.filter(function (x) { return x && /^\d{4}-\d{2}-\d{2}$/.test(x.date) && x.date < today && !x.deleted && !x.returned; }).sort(function (a, b) { return a.date < b.date ? -1 : 1; });
      if (open.length) {
        var o = open[0], who = str(o.venue, 40);
        rows.push(needRow('wait', 'Not back', open.length + ' transfer' + (open.length === 1 ? '' : 's') + ' not returned', 'Oldest: ' + (str(o.text) || 'an item') + (who ? (o.dir === 'in' ? ' from ' : ' to ') + who : '') + ', ' + daysSince(o.date, today) + ' days.', 'transfers', 'Open Transfers'));
      } else clear.push('transfers');
    }
    // Backup and overnight checks (14 Dec 2026): one row, in place of the Nightly run row. The owner's red row (and a
    // stale check) goes first, before Today's team; every other form goes last.
    var jn = jobsNeed();
    if (jn.first) rows.unshift(jn.first);
    if (jn.last) rows.push(jn.last);
    var ok = clear.length || jn.fine ? '<p class="dsh-clear"><span class="dsh-dot" aria-hidden="true"></span>' + (clear.length ? 'Nothing waiting for ' + esc(clear.join(', ').replace(/, ([^,]*)$/, ' or $1')) + '. ' : '') + (jn.fine ? esc(jn.fine) : '') + '</p>' : '';
    // the Inbox count beside Inbox in the laptop rail: the rows that need a look, not the ones still loading
    state.count = rows.filter(function (r) { return r.indexOf('>Checking<') < 0; }).length;
    var title = inbox ? 'Inbox' : 'To do';
    var out = rows.length ? '<ul class="dsh-need-list">' + rows.join('') + mailDetails + '</ul>' : '';
    // the Inbox's own head only repeats the page's title just above it: from 720 px, where the page's intro line shows its
    // count, it is kept for screen readers and not drawn (head chef, 27 Nov 2026, step 4); a phone keeps it, count and all
    return '<section class="dsh-panel dsh-needs" aria-label="' + title + '"><div class="dsh-panel-head' + (inbox ? ' dsh-head-echo' : '') + '"><h3 class="a-ch-h">' + title + '</h3><span class="hint">' + (rows.length ? rows.length + ' to look at' : 'All clear') + '</span></div>' +
      out + ok + '</section>';
  }

  /* ---------- The week ahead: functions, order cut-offs and how busy each weekday usually is ---------- */
  function usual() {
    // written prep lines per weekday, the last 28 finished days of the nightly numbers
    var rows = state.data.days.slice(-28), sumW = [0, 0, 0, 0, 0, 0, 0], cnt = [0, 0, 0, 0, 0, 0, 0];
    rows.forEach(function (r) { var d = dow(r.day); sumW[d] += r.p.w; cnt[d]++; });
    var avg = sumW.map(function (v, i) { return cnt[i] ? v / cnt[i] : null; }), have = avg.filter(function (v) { return v != null; });
    var mean = have.length ? have.reduce(function (a, b) { return a + b; }, 0) / have.length : 0;
    return { avg: avg, max: Math.max.apply(null, have.concat([1])), mean: mean };
  }
  function weekHTML() {
    var w = api.week ? api.week() : null;
    if (!w) return '';
    var u = usual(), quiet = [], body = w.days.map(function (d, i) {
      var name = i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : DAYS[d.dow];
      var items = d.fns.map(function (f) {
        return '<li class="dsh-wk-fn"><span class="dsh-wk-kind">' + (f.draft ? 'Draft' : 'Function') + '</span><a href="#/fn/' + encodeURIComponent(f.id) + '">' + esc(f.name) + '</a>' +
          (f.start ? ', ' + esc(f.start) : '') + ', ' + (f.guests == null ? 'guests not known yet' : f.guests + ' guests') + '</li>';
      }).concat((d.cuts || []).map(function (c) { return '<li class="dsh-wk-cut"><span class="dsh-wk-kind">Cut-off</span>' + esc(c.name) + ' ' + esc(c.at) + ', ' + esc(c.what) + '</li>'; }));
      var a = u.avg[d.dow], busy = a != null && u.mean && a >= u.mean * 1.2;
      if (busy) items.push('<li class="dsh-wk-busy"><span class="dsh-wk-kind">Usually busy</span>About ' + Math.round(a) + ' prep lines</li>');
      // a day with nothing on joins one quiet line under the list (head chef, 10 Nov 2026)
      if (!items.length) { quiet.push(i === 0 ? 'today' : i === 1 ? 'tomorrow' : DAYS[d.dow].slice(0, 3) + ' ' + Number(d.day.slice(8))); return ''; }
      return '<li class="dsh-wk-day"><p class="dsh-wk-d">' + esc(name) + '<small>' + esc(dayLabel(d.day)) + '</small></p>' +
        (items.length ? '<ul>' + items.join('') + '</ul>' : '<p class="dsh-wk-none">Nothing booked</p>') +
        (a != null ? '<span class="dsh-wk-load" role="img" aria-label="' + esc('Usual prep load on ' + DAYS[d.dow] + ': about ' + Math.round(a) + ' lines') + '"><i style="width:' + Math.round(100 * a / u.max) + '%"></i></span>' : '<span></span>') + '</li>';
    }).join('');
    var note = w.fns === 'error' ? '<p class="p-err" role="status">Could not load the functions. The days below show cut-offs only.</p>' :
      w.fns === 'offline' ? '<p class="hint" role="status">No signal. Functions show when the phone is back online.</p>' :
      w.fns === 'loading' ? '<p class="hint" role="status">Loading the functions...</p>' : w.fns === 'none' ? '<p class="hint">Functions are not loaded on this device.</p>' : '';
    var cutNote = w.days[0].cuts === null ? '<p class="hint">Cut-offs could not be worked out on this device.</p>' : '';
    return '<section class="dsh-panel dsh-week" aria-label="The week ahead"><div class="dsh-panel-head"><h3 class="a-ch-h">The week ahead</h3><span class="dsh-wk-links"><a class="dsh-more" href="#/fn">Functions</a><button type="button" class="dsh-more" data-dsh="open" data-t="cutoffs">' + esc(pageName('cutoffs')) + '</button></span></div>' +
      note + cutNote + '<p class="dsh-legend"><span><i class="dsh-c-load"></i>Usual prep load for the weekday, last 4 weeks</span></p>' + (body ? '<ul class="dsh-wk">' + body + '</ul>' : '') + (quiet.length ? '<p class="hint dsh-wk-quiet">Nothing booked ' + esc(quiet.join(', ').replace(/, ([^,]*)$/, ' and $1')) + '.</p>' : '') + '</section>';
  }

  /* ---------- The watch list: pinned sections, wasted items and people, with their trend (4 Nov 2026) ---------- */
  var WATCH_MAX = 12, WATCH_KINDS = [['sec', 'Section'], ['item', 'Wasted item'], ['person', 'Person']];
  // Every key from Firestore is checked: a known kind, a short string, no repeats, at most 12.
  function cleanWatch(d) {
    var list = d && Array.isArray(d.list) ? d.list : [], out = [];
    list.forEach(function (k) { if (typeof k === 'string' && k.length <= 200 && /^(sec|item|person):./.test(k) && out.indexOf(k) < 0 && out.length < WATCH_MAX) out.push(k); });
    return { list: out, v: d && typeof d.v === 'number' && d.v >= 0 ? Math.floor(d.v) : 0 };
  }
  function watchParts(k) { var i = k.indexOf(':'), t = k.slice(0, i), v = k.slice(i + 1); return { t: t, v: t === 'sec' ? fold(v) : v }; }
  function personName(id) { var p = (api.people ? api.people() : []).filter(function (x) { return x.id === id; })[0]; return p ? p.name : ''; }
  function itemKey(i) { return (i.t.toLowerCase() + '|' + i.u.toLowerCase()).slice(0, 190); }
  function itemOptions() {
    var m = {};
    state.data.days.forEach(function (r) { r.w.items.forEach(function (i) { var k = itemKey(i), a = m[k] = m[k] || { k: k, label: i.t + (i.u ? ' (' + i.u + ')' : ''), n: 0 }; a.n += i.n; }); });
    return Object.keys(m).map(function (k) { return m[k]; }).sort(function (a, b) { return b.n - a.n || (a.label < b.label ? -1 : 1); });
  }
  function watchOptions(t) {
    if (t === 'sec') {
      var secs = (api.sections ? api.sections() : []).slice();
      state.data.days.forEach(function (r) { Object.keys(r.p.sec).forEach(function (k) { if (secs.indexOf(k) < 0) secs.push(k); }); });
      return secs.map(function (x) { return { k: 'sec:' + x, label: x }; });
    }
    if (t === 'item') return itemOptions().map(function (o) { return { k: 'item:' + o.k, label: o.label }; });
    return (api.people ? api.people() : []).filter(function (p) { return p.id; }).map(function (p) { return { k: 'person:' + p.id, label: p.name || 'Unnamed' }; });
  }
  function watchLabel(k) {
    var w = watchParts(k);
    if (w.t === 'sec') return w.v;
    if (w.t === 'person') return personName(w.v) || 'Former team member';
    var o = itemOptions().filter(function (x) { return x.k === w.v; })[0];
    return o ? o.label : w.v.split('|')[0];
  }
  function watchSeries(k, rows) {
    var w = watchParts(k);
    if (w.t === 'sec') return rows.map(function (r) { return r.p.sec[w.v] || 0; });
    if (w.t === 'person') return rows.map(function (r) { return r.p.who[w.v] || 0; });
    return rows.map(function (r) { return sum(r.w.items.filter(function (i) { return itemKey(i) === w.v; }), function (i) { return i.n; }); });
  }
  function watchLine(k, cur, prev, len) {
    var w = watchParts(k), tot = sum(watchSeries(k, cur), function (x) { return x; }), was = prev ? sum(watchSeries(k, prev), function (x) { return x; }) : null;
    var before = was == null ? '' : ' The ' + len + ' days before: ' + was + '.';
    if (w.t === 'sec') {
      var t = median(allMins(cur, w.v)), wl = sum(cur, function (r) { return r.w.sec[w.v] || 0; });
      return num(tot / cur.length) + ' prep lines a day' + (t != null ? ', typical ' + dur(t) + ' to tick' : '') + ', ' + wl + ' waste line' + (wl === 1 ? '' : 's') + '.' + (was == null ? '' : ' The ' + len + ' days before: ' + num(was / prev.length) + ' lines a day.');
    }
    if (w.t === 'person') return tot + ' line' + (tot === 1 ? '' : 's') + ' ticked off.' + before;
    var amt = {}; cur.forEach(function (r) { r.w.items.forEach(function (i) { if (itemKey(i) === w.v && i.a) amt[i.u] = (amt[i.u] || 0) + i.a; }); });
    var a = Object.keys(amt).map(function (u) { return num(amt[u]) + (u ? ' ' + u : ''); }).join(', ');
    return tot + ' waste line' + (tot === 1 ? '' : 's') + (a ? ', ' + a : '') + '.' + before;
  }
  function watchHTML(cur, prev, len) {
    var w = state.watch, head = '<div class="dsh-panel-head"><h3 class="a-ch-h">Watch list, last ' + len + ' days</h3><span class="hint">' + (w && w.list ? w.list.length + ' of ' + WATCH_MAX : '') + '</span></div>';
    var msg = state.msg ? '<p class="' + (/^Could not|^Not saved/.test(state.msg) ? 'p-err' : 'hint') + '" role="status">' + esc(state.msg) + '</p>' : '';
    if (w === undefined) return '<section class="dsh-panel dsh-watch" aria-label="Watch list">' + head + '<p class="hint" role="status">Loading the watch list...</p></section>';
    if (w === 'error') return '<section class="dsh-panel dsh-watch" aria-label="Watch list">' + head + '<p class="p-err" role="status">Could not load the watch list. Tap Refresh to try again.</p></section>';
    var rows = w.list.map(function (k, i) {
      var kind = (WATCH_KINDS.filter(function (x) { return x[0] === watchParts(k).t; })[0] || ['', ''])[1];
      return '<li class="dsh-wl"><div><p class="dsh-tag dsh-tag-flat">' + esc(kind) + '</p><p class="dsh-need-title">' + esc(watchLabel(k)) + '</p><p class="dsh-need-detail">' + esc(watchLine(k, cur, prev, len)) + '</p></div>' +
        spark(len === 90 ? weeks(cur).map(function (g) { return sum(watchSeries(k, g), function (x) { return x; }); }) : watchSeries(k, cur)) +
        '<button type="button" class="btn lk-del" data-dsh="unwatch" data-v="' + i + '"' + (state.saving ? ' disabled' : '') + ' aria-label="' + esc('Stop watching ' + watchLabel(k)) + '">Remove</button></li>';
    }).join('');
    var add = '';
    if (state.add) {
      var q = state.add.q.toLowerCase(), opts = watchOptions(state.add.t).filter(function (o) { return w.list.indexOf(o.k) < 0 && (!q || o.label.toLowerCase().indexOf(q) >= 0); });
      add = '<div class="dsh-wl-add" role="group" aria-label="Add to the watch list"><div class="dsh-periods">' + WATCH_KINDS.map(function (x) { return '<button type="button" class="chip" data-dsh="watch-type" data-v="' + x[0] + '" aria-pressed="' + (state.add.t === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>' +
        '<label class="label" for="dsh-watch-q">Find</label><input class="search" id="dsh-watch-q" data-k="dsh-watch-q" autocomplete="off" value="' + esc(state.add.q) + '">' +
        (opts.length ? '<ul class="dsh-wl-opts">' + opts.slice(0, 8).map(function (o) { return '<li><button type="button" class="chip" data-dsh="watch-pick" data-v="' + esc(o.k) + '"' + (state.saving ? ' disabled' : '') + '>' + esc(o.label) + '</button></li>'; }).join('') + '</ul>' + (opts.length > 8 ? '<p class="hint">' + (opts.length - 8) + ' more. Type to narrow the list.</p>' : '') : '<p class="hint">Nothing to add here.</p>') +
        '<div class="btn-row"><button type="button" class="btn" data-dsh="watch-cancel">Done</button></div></div>';
    }
    var addBtn = !state.add && w.list.length < WATCH_MAX ? '<button type="button" class="btn" data-dsh="watch-add"' + (state.saving ? ' disabled' : '') + '>Add to the watch list</button>' : '';
    return '<section class="dsh-panel dsh-watch" aria-label="Watch list">' + head + msg +
      (rows ? '<ul class="dsh-wl-list">' + rows + '</ul>' : '<p class="hint">Pin a section, a wasted item or a person to follow its trend here.</p>') + add + addBtn + '</section>';
  }
  function watchSet(list, done) {
    if (state.saving || !state.watch || state.watch === 'error') return;
    state.saving = true; state.msg = 'Saving...'; redraw();
    api.watchSave(list, state.watch.v).then(function (v) {
      if (!valid()) return;
      state.saving = false; state.watch = { list: list, v: v }; state.msg = done; redraw();
    }, function (e) {
      if (!valid()) return;
      state.saving = false;
      state.msg = e && e.code === 'stale' ? 'Not saved: the watch list changed on another device. Tap Refresh, then try again.' : 'Could not save the watch list. Check the signal and try again.';
      redraw();
    });
  }

  /* ---------- the page ---------- */
  function freshHTML() {
    var h = state.health, d = state.data, failed = h && h.status === 'failed' && n(h.at) > d.at;
    return '<p class="dsh-fresh' + (failed ? ' dsh-fresh-bad' : '') + '" role="status"><span class="dsh-dot" aria-hidden="true"></span>' +
      (failed ? 'The last nightly run did not finish. These numbers are from ' + esc(api.clock(d.at)) + '.' : 'Numbers from the nightly run, ' + esc(api.clock(d.at)) + '.') + '</p>';
  }
  function toolsHTML() {
    return '<div class="dsh-tools"><div class="dsh-periods" role="group" aria-label="Period">' + [7, 30, 90].map(function (p) {
      return '<button type="button" class="chip" data-dsh="period" data-v="' + p + '" aria-pressed="' + (state.period === p) + '">' + p + ' days</button>';
    }).join('') + '</div><button type="button" class="chip" data-dsh="refresh"' + (state.loading ? ' disabled' : '') + '>Refresh</button></div>';
  }
  /* ---------- The Inbox (redesign step 8, 8 Nov 2026, admin B as the head chef chose): today's numbers on top, then
     everything that needs the head chef. The numbers are the same nightly record the Dashboard reads (no read of its own),
     each a tap into its report; the functions come from the live list the book already keeps. A record not loaded or
     not read says so in words, never 0. ---------- */
  function dayTile(open, lab, num, sub, tone, href) {
    // spaces between the parts, so the button's name reads "Waste, last 7 days 21 lines ..." and not run together
    var inner = '<span class="dsh-dtile-lab">' + esc(lab) + '</span> <span class="dsh-dtile-num">' + num + '</span> <span class="dsh-dtile-sub' + (tone ? ' dsh-' + tone : '') + '">' + esc(sub) + '</span>';
    return href ? '<a class="dsh-dtile" href="' + href + '">' + inner + '</a>' : '<button type="button" class="dsh-dtile" data-dsh="open" data-t="' + open + '" data-days="7">' + inner + '</button>';
  }
  function dayHTML() {
    var d = state.data, body;
    if (state.loading && d === undefined) body = '<p class="hint" role="status">Loading the numbers...</p>';
    else if (state.error) body = '<p class="p-err" role="status">Could not load the numbers. Check the connection and tap Refresh.</p>';
    else if (!d) body = '<p class="hint" role="status">The numbers come from the nightly run at 03:00. They will be here after the next run.</p>';
    else if (!d.days.length) body = '<p class="hint" role="status">No finished kitchen days in the nightly numbers yet.</p>';
    else {
      var last = d.days[d.days.length - 1], p = last.p.n ? Math.round(100 * last.p.t / last.p.n) : null;
      var w7 = d.days.slice(-7), w14 = rowsOf(7, 7), a = sum(w7, function (r) { return r.w.n; }), b = w14 ? sum(w14, function (r) { return r.w.n; }) : null;
      var tiles = [
        dayTile('insights', 'Prep ticked, ' + DAYS[dow(last.day)], p == null ? 'No lines' : p + '<small>%</small>', last.p.t + ' of ' + last.p.n + ' lines, ' + last.p.r + ' rolled over'),
        dayTile('waste', 'Waste, last ' + w7.length + ' days', a + '<small> line' + (a === 1 ? '' : 's') + '</small>', b == null ? 'Lines logged, not dollars' : a > b ? (a - b) + ' more than the 7 days before' : a < b ? (b - a) + ' fewer than the 7 days before' : 'The same as the 7 days before', b == null || a === b ? '' : a > b ? 'up' : 'down')
      ];
      var w = api.week ? api.week() : null;
      if (w && w.days && w.days[0]) {
        var fns = w.days[0].fns.filter(function (f) { return !f.draft; }), guests = sum(fns, function (f) { return f.guests == null ? 0 : f.guests; });
        var unknown = fns.some(function (f) { return f.guests == null; }), say = { loading: 'Loading the functions', error: 'Could not load the functions', offline: 'No signal', none: 'Not loaded on this device' }[w.fns];
        var who = unknown ? (guests ? guests + ' guests known so far' : 'Guests not known yet') : guests + ' guests';
        tiles.push(dayTile('', 'Functions today', say ? '<small>' + esc(say) + '</small>' : String(fns.length), say ? '' : fns.length ? who + (fns[0].start ? ', the first at ' + fns[0].start : '') : 'None booked', '', '#/fn'));
      }
      body = '<div class="dsh-dtiles">' + tiles.join('') + '</div>' + freshHTML();
    }
    return '<section class="dsh-panel dsh-day" aria-label="Today\'s numbers"><div class="dsh-panel-head"><h3 class="a-ch-h">Today\'s numbers</h3><button type="button" class="chip" data-dsh="refresh"' + (state.loading ? ' disabled' : '') + '>Refresh</button></div>' + body + '</section>';
  }
  function render(adapter) {
    if (!bind(adapter)) return '';
    load(false);
    // Opened once on this device: from now on the panel returns to the last page used (lk.dash.intro, never out of date).
    if (api.seen) api.seen();
    // Since redesign step 8 the panel asks for the Inbox or the Dashboard; an older book asks for neither and gets both, as before
    var view = api.view === 'inbox' || api.view === 'dashboard' ? api.view : 'all';
    if (view === 'inbox') return '<section class="set-block dsh dsh-inbox">' + needsHTML(true) + dayHTML() + '</section>';
    var head = '<section class="set-block dsh">' + (view === 'all' ? needsHTML(false) : '') + toolsHTML();
    if (state.loading && state.data === undefined) return head + api.wait('Loading the dashboard...') + '</section>';
    if (state.error) return head + '<p class="p-err" role="status">Could not load the dashboard numbers. Check the connection and tap Refresh.</p></section>';
    if (!state.data) return head + '<p class="hint" role="status">The dashboard numbers come from the nightly run at 03:00. They will be here after the next run.</p></section>';
    if (!state.data.days.length) return head + freshHTML() + '<p class="hint" role="status">No finished kitchen days in the nightly numbers yet.</p></section>';
    var len = state.period, have = state.data.days.length, cur = rowsOf(Math.min(len, have), 0), prev = rowsOf(len, len);
    return head + freshHTML() + '<p class="hint dsh-range">' + esc(dayLabel(cur[0].day) + ' to ' + dayLabel(cur[cur.length - 1].day)) +
      (have < len ? '. Only ' + have + ' finished days so far.' : prev ? ', compared with the ' + len + ' days before.' : '. The nightly run keeps 90 days, so there is no earlier period to compare.') + ' Today is counted tonight.</p>' +
      headlinesHTML() + weekHTML() + cmpHTML(cur, have >= len ? prev : null, len) + watchHTML(cur, have >= len ? prev : null, len) + chartsHTML(cur, have >= len ? prev : null, len) + '</section>';
  }
  /* The charts wait behind one button (head chef, 10 Nov 2026): wastage reasons, most wasted and load by weekday. Open or
     shut is kept in this module's memory (state.charts), so a redraw (a functions list change, a period) keeps it. */
  function chartsHTML(cur, prev, len) {
    var open = !!state.charts;
    return '<section class="dsh-charts" aria-label="Charts"><button type="button" class="dsh-charts-btn" data-dsh="charts" aria-expanded="' + open + '" aria-controls="dsh-charts-body"><span class="dsh-charts-t">Charts, last ' + len + ' days</span>' +
      '<span class="dsh-charts-s">' + (open ? 'Hide the charts' : 'Show wastage reasons, most wasted and load by weekday') + '</span></button>' +
      '<div class="dsh-grid" id="dsh-charts-body"' + (open ? '' : ' hidden') + '>' + (open ? reasonsHTML(cur, prev) + heatHTML(cur) + itemsHTML(cur, prev) : '') + '</div></section>';
  }

  /* ---------- the bar tooltips: pointer, touch and focus ---------- */
  function tipFor(el, show) {
    var panel = el.closest('.dsh-panel'), tip = panel && panel.querySelector(':scope > .dsh-tip'); if (!tip) return;
    if (!show) { tip.hidden = true; return; }
    var pr = panel.getBoundingClientRect(), er = el.getBoundingClientRect();
    tip.textContent = el.getAttribute('data-dsh-tip'); tip.hidden = false;
    tip.style.left = Math.min(pr.width - 12, Math.max(12, er.left - pr.left + er.width / 2)) + 'px'; tip.style.top = (er.top - pr.top) + 'px';
    tip.classList.toggle('dsh-tip-left', er.left - pr.left > pr.width * 0.6);
  }
  function inside(el) { return valid() && el && el.closest && el.closest('.dsh'); }
  document.addEventListener('pointerout', function (e) {
    var bar = inside(e.target) && e.target.closest('[data-dsh-tip]'); if (bar && !bar.contains(e.relatedTarget)) tipFor(bar, false);
  });
  document.addEventListener('pointerover', function (e) { var bar = inside(e.target) && e.target.closest('[data-dsh-tip]'); if (bar) tipFor(bar, true); });
  document.addEventListener('focusin', function (e) {
    if (!inside(e.target)) return;
    if (e.target.matches('[data-dsh-tip]')) tipFor(e.target, true);
  });
  document.addEventListener('focusout', function (e) { if (!inside(e.target)) return; if (e.target.matches('[data-dsh-tip]')) tipFor(e.target, false); });

  function click(el) {
    if (!valid()) return;
    var a = el.getAttribute('data-dsh');
    if (a === 'charts') { state.charts = !state.charts; redraw(); setTimeout(function () { var b = document.querySelector('[data-dsh="charts"]'); if (b) b.focus(); }, 0); return; }
    if (a === 'period') { var v = +el.getAttribute('data-v'); if ([7, 30, 90].indexOf(v) >= 0) { state.period = v; redraw(); } return; }
    if (a === 'refresh') { if (!state.loading) { state.data = undefined; state.msg = ''; load(true); redraw(); } return; }
    if (a === 'watch-add') { state.add = { t: 'sec', q: '' }; state.msg = ''; redraw(); return; }
    if (a === 'watch-cancel') { state.add = null; redraw(); return; }
    if (a === 'watch-type') { var t = el.getAttribute('data-v'); if (state.add && WATCH_KINDS.some(function (x) { return x[0] === t; })) { state.add.t = t; state.add.q = ''; redraw(); } return; }
    if (a === 'watch-pick') {
      var k = el.getAttribute('data-v') || '', w = state.watch;
      if (!w || w === 'error' || w.list.indexOf(k) >= 0 || w.list.length >= WATCH_MAX || !/^(sec|item|person):./.test(k) || k.length > 200) return;
      watchSet(w.list.concat([k]), 'Added ' + watchLabel(k) + ' to the watch list.'); return;
    }
    if (a === 'unwatch') {
      var i = +el.getAttribute('data-v'), w2 = state.watch;
      if (!w2 || w2 === 'error' || !(i >= 0 && i < w2.list.length)) return;
      var gone = watchLabel(w2.list[i]);
      watchSet(w2.list.filter(function (x, j) { return j !== i; }), 'Stopped watching ' + gone + '.'); return;
    }
    // a tile of today's numbers on the Inbox says its own period (data-days="7"), the Dashboard's follow the period chips
    // Open in GitHub (14 Dec 2026): the address is checked again against the only ones it may be, then opened in a new tab
    if (a === 'gh') { var u = el.getAttribute('data-u') || ''; if (GH_RX.test(u)) window.open(u, '_blank', 'noopener'); return; }
    if (a === 'records') { if (api.openRecords) api.openRecords(el.getAttribute('data-day') || '', +el.getAttribute('data-at') || 0, el.getAttribute('data-w') || ''); return; }
    if (a === 'open') { var t = el.getAttribute('data-t'); if (['insights', 'waste', 'transfers', 'mail', 'minutes', 'cutoffs', 'references', 'team'].indexOf(t) >= 0) api.open(t, el.getAttribute('data-days') === '7' ? 7 : state.period); }
  }
  // Typing in the watch list's Find box narrows the choices (the admin panel keeps focus and cursor through redraws).
  document.addEventListener('input', function (e) { if (valid() && state.add && e.target && e.target.id === 'dsh-watch-q') { state.add.q = String(e.target.value || '').slice(0, 80); redraw(); } });
  // count(): the Inbox rows from the last draw, for the laptop rail (null before the first), no read of its own
  window.LK_DASH = { API: API, render: render, click: click, reset: reset, count: function () { return valid() && typeof state.count === 'number' ? state.count : null; } };
})();
