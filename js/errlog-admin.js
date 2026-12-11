/* The admin's error log (11 Dec 2026, docs/error-log.md): Kitchen setup, Error log. Loaded only when that page opens.
   Reads the last 14 days of errors once (one query, at most 300 records) and on Refresh, never with a listener.
   The records are grouped by their fingerprint (fp: the same error in the same place, or the same kind of event),
   so one error seen on five devices over three days is one row. Mark fixed and Open again change the records of
   that row only. Everything read from Firestore goes through esc(). */
(function () {
  'use strict';
  var api, context = '', state;
  function reset() { context = ''; state = { rows: null, loading: false, failed: false, busy: false, msg: '', bad: false, ask: 0 }; }
  reset();
  function esc(s) { return api.esc(s); }
  function valid() { return !!(api && api.allowed() && api.context() === context); }
  function bind(adapter) {
    if (adapter) api = adapter;
    if (!api || !api.allowed()) { reset(); return false; }
    if (context !== api.context()) { reset(); context = api.context(); }
    return true;
  }
  function redraw() { if (valid()) api.draw(); }
  function button(action, text, value, cls) {
    return '<button type="button" class="btn' + (cls ? ' ' + cls : '') + '" data-el="' + action + '"' + (value != null ? ' data-value="' + esc(value) + '"' : '') + (state.busy ? ' disabled' : '') + '>' + esc(text) + '</button>';
  }
  function load() {
    if (state.loading) return;
    var mine = ++state.ask; state.loading = true; state.failed = false;
    api.list().then(function (rows) {
      if (!valid() || mine !== state.ask) return;
      state.rows = rows; state.loading = false; redraw();
    }, function () {
      if (!valid() || mine !== state.ask) return;
      // a failed read is never shown as "no errors": the list says it could not load
      state.loading = false; state.failed = true; redraw();
    });
  }
  function tally(into, key, n) { if (key) into[key] = (into[key] || 0) + (n || 1); }
  function top(o, max) {
    return Object.keys(o).sort(function (a, b) { return o[b] - o[a] || a.localeCompare(b); }).slice(0, max || 3)
      .map(function (k) { return k + (o[k] > 1 ? ' (' + o[k] + ')' : ''); }).join(', ') + (Object.keys(o).length > (max || 3) ? ', and more' : '');
  }
  function groups() {
    var m = {};
    (state.rows || []).forEach(function (r) {
      if (!r || !r.fp) return;
      var n = typeof r.n === 'number' && r.n > 0 ? r.n : 1;
      var g = m[r.fp] || (m[r.fp] = { fp: r.fp, kind: r.kind, msg: r.msg, src: r.src, n: 0, days: {}, first: r.day, last: 0, pages: {}, devs: {}, vers: {}, roles: {}, detail: '', by: '', open: [], all: [], fixed: 0, back: false, doneAt: 0, doneBy: '' });
      g.n += n; g.days[r.day] = 1; if (r.day < g.first) g.first = r.day;
      if ((r.last || 0) >= g.last) { g.last = r.last || 0; g.detail = r.stack || g.detail; g.by = r.by || g.by; }
      tally(g.pages, r.page, n); tally(g.devs, r.dev, n); tally(g.vers, r.ver, n); tally(g.roles, r.role, n);
      g.all.push(r.id);
      // a record marked fixed keeps doneAt; an open one with doneAt happened again after the fix (Open again clears it)
      if (r.done) { g.fixed++; if ((r.doneAt || 0) > g.doneAt) { g.doneAt = r.doneAt || 0; g.doneBy = r.doneBy || ''; } } else { g.open.push(r.id); if (r.doneAt) g.back = true; }
    });
    return Object.keys(m).map(function (k) {
      var g = m[k];
      // open, fixed, or back: it happened again after it was marked fixed (on that record, or on a later day's)
      g.state = !g.open.length ? 'fixed' : g.back || g.fixed ? 'back' : 'open';
      return g;
    });
  }
  var KIND = { error: 'Error', promise: 'Failed task', caught: 'Caught error', event: 'Event' };
  function stateWord(g) {
    if (g.state === 'fixed') return '<span class="dsh-tag dsh-tag-good el-state">Fixed ' + esc(api.clock(g.doneAt)) + '</span>';
    if (g.state === 'back') return '<span class="dsh-tag dsh-tag-bad el-state">Came back after it was marked fixed</span>';
    return '<span class="dsh-tag dsh-tag-att el-state">Open</span>';
  }
  function card(g) {
    var days = Object.keys(g.days).length, lines = [];
    lines.push('Seen ' + g.n + (g.n === 1 ? ' time' : ' times') + ' on ' + days + (days === 1 ? ' day' : ' days') + '. Last ' + api.clock(g.last) + (g.first !== api.today() ? ', first ' + api.dayLabel(g.first) : '') + '.');
    if (Object.keys(g.pages).length) lines.push('Pages: ' + top(g.pages));
    if (Object.keys(g.devs).length) lines.push('Devices: ' + top(g.devs));
    if (Object.keys(g.roles).length) lines.push('Signed in as: ' + top(g.roles));
    if (Object.keys(g.vers).length) lines.push('Book version: ' + top(g.vers, 2));
    var sender = g.by && api.person ? api.person(g.by) : '';
    if (sender) lines.push('Last sent from ' + sender + '\'s session.');
    return '<li class="el-row" data-fp="' + esc(g.fp) + '"><div class="el-head"><span class="dsh-tag el-kind">' + esc(KIND[g.kind] || g.kind) + '</span>' + stateWord(g) + '</div>' +
      '<p class="el-msg">' + esc(g.msg) + '</p>' + (g.src ? '<p class="hint el-src">Where: ' + esc(g.src) + '</p>' : '') +
      lines.map(function (l) { return '<p class="hint el-line">' + esc(l) + '</p>'; }).join('') +
      (g.detail ? '<details class="a-how el-detail"><summary>' + (g.kind === 'event' ? 'What happened, last time' : 'Technical detail, last time') + '</summary><pre class="el-pre">' + esc(g.detail) + '</pre></details>' : '') +
      '<div class="btn-row el-acts">' + (g.state === 'fixed' ? button('reopen', 'Open again', g.fp) : button('fixed', 'Mark fixed', g.fp, 'dark')) + '</div></li>';
  }
  function statusHTML() {
    if (state.busy) return '<p class="hint el-status" role="status" aria-live="polite">Saving. Keep this page open until it is saved.</p>';
    return state.msg ? '<p class="' + (state.bad ? 'p-err' : 'ai-outcome') + ' el-status" role="status" aria-live="polite">' + esc(state.msg) + '</p>' : '';
  }
  function listHTML() {
    if (state.failed) return '<p class="p-err" role="status">Could not read the error log. Check the connection and tap Refresh. This does not mean there are no errors.</p>';
    if (!state.rows) return '<p class="hint" role="status">Reading the last 14 days...</p>';
    var all = groups();
    var opener = function (g) { return g.state !== 'fixed'; };
    return (state.rows.length >= 300 ? '<p class="hint el-cap" role="note">Showing the newest 300 records. Older ones in these 14 days are left out.</p>' : '') + api.listHTML({
      key: 'el-groups', items: all, step: 20, tools: 6, noun: ['error', 'errors'], ph: 'Search message, page or device', empty: 'Nothing in the last 14 days.',
      find: function (g) { return g.msg + ' ' + g.src + ' ' + Object.keys(g.pages).join(' ') + ' ' + Object.keys(g.devs).join(' ') + ' ' + (KIND[g.kind] || ''); },
      filters: [['open', 'Open', opener], ['errors', 'Errors', function (g) { return g.kind !== 'event' && opener(g); }], ['events', 'Events', function (g) { return g.kind === 'event' && opener(g); }], ['fixed', 'Fixed', function (g) { return g.state === 'fixed'; }], ['all', 'All']],
      sorts: [['new', 'Last seen first', function (a, b) { return b.last - a.last; }], ['most', 'Seen most', function (a, b) { return b.n - a.n || b.last - a.last; }]],
      card: card
    });
  }
  function mark(fp, done) {
    var g = groups().filter(function (x) { return x.fp === fp; })[0];
    if (!g || state.busy) return;
    var ids = done ? g.open : g.all, mine = context;
    state.busy = true; state.msg = ''; redraw();
    api.mark(ids, done).then(function () {
      if (mine !== context || !valid()) return;
      var at = window.LK_TIME ? LK_TIME.now() : Date.now();   // the book's one clock, as the record that was saved
      (state.rows || []).forEach(function (r) { if (ids.indexOf(r.id) >= 0) { r.done = !!done; r.doneAt = done ? at : 0; r.doneBy = ''; } });
      state.busy = false; state.bad = false;
      state.msg = (done ? 'Marked fixed: ' : 'Open again: ') + String(g.msg).slice(0, 80) + '.';
      redraw();
    }, function () {
      if (mine !== context || !valid()) return;
      state.busy = false; state.bad = true; state.msg = 'Not saved. ' + String(g.msg).slice(0, 80) + ' is as it was. Check the connection and try again.'; redraw();
    });
  }
  function click(el) {
    if (!el || !valid()) return false;
    var action = el.getAttribute('data-el'), value = el.getAttribute('data-value');
    if (state.busy) return true;
    if (action === 'refresh') { state.msg = ''; state.rows = null; state.loading = false; load(); redraw(); return true; }
    if (action === 'fixed') { mark(value, true); return true; }
    if (action === 'reopen') { mark(value, false); return true; }
    return false;
  }
  window.LK_ERRLOG = {
    API: 1, reset: reset, click: click,
    render: function (adapter) {
      if (!bind(adapter)) return '';
      if (!state.rows && !state.loading && !state.failed) load();
      return '<section class="set-block el-log"><div class="el-top"><h3 class="a-ch-h">Error log</h3>' + button('refresh', state.loading ? 'Reading...' : 'Refresh') + '</div>' +
        '<p class="hint">Errors on the kitchen devices, and events worth a look: lock screens, sign-outs, a sign-in lost, the book reloading or redrawing again and again. The last 14 days. One row is the same thing seen again, on any device. Each device keeps its errors until someone signs in with their PIN, then sends them.</p>' +
        statusHTML() + listHTML() + '</section>';
    }
  };
})();
