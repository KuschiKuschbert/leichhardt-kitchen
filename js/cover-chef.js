/* Lunch and dinner covers for the head chef (step 2 of each cook's line from the covers, 13 Dec 2026,
   docs/cover-stats-options/brief.md, Chosen; docs/kbsnap.md). Lazy: loaded by js/prep.js when the admin Inbox or the
   head chef's Today at a glance opens. Shows last night's numbers from KBSnap's report, a record held for the head
   chef's look, the switch for the team's morning lines, and the last 7 days with a Change on each.
   Reads (through the book's adapter): kbsnap/days, kbsnap/team and kbsnap/fixes, 3 reads when the card first shows and
   on Refresh, kept in memory. Writes: kbsnap/fixes only, through the book's W(), after reading it again (1 read) so a
   save made from an old copy is refused. The night job reads fixes and never writes it. */
(function () {
  'use strict';
  var api = null, context = null, st = { state: '', days: null, mail: null, team: null, fixes: null, edit: '', say: '', sayAt: '', busy: false };
  var LUNCH = 'l', DINNER = 'd', DAY = /^\d{4}-\d{2}-\d{2}$/;
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function int(v, max) { return typeof v === 'number' && Math.floor(v) === v && v >= 0 && v <= max ? v : null; }
  // one service, checked by type: { i, k, f, at } or null
  function svc(s) {
    if (!s || typeof s !== 'object' || int(s.i, 5000) === null) return null;
    return { i: s.i, k: int(s.k, 240), f: int(s.f, 240), at: typeof s.at === 'string' && /^\d\d:\d\d$/.test(s.at) ? s.at : '' };
  }
  function valid() { return !!api && api.allowed() && context === api.context(); }
  function reset() { st = { state: '', days: null, mail: null, team: null, fixes: null, edit: '', say: '', sayAt: '', busy: false }; }
  function bind(a) {
    if (a) api = a;
    if (!api || !api.allowed()) { reset(); return false; }
    if (context !== api.context()) { reset(); context = api.context(); }
    return true;
  }
  function redraw() { if (valid()) api.draw(); }
  function load(again) {
    if (st.state === 'loading' || (st.state && !again)) return;
    st.state = 'loading';
    var at = context;
    Promise.all(['kbsnap/days', 'kbsnap/team', 'kbsnap/fixes'].map(function (p) { return api.get(p); })).then(function (r) {
      if (at !== context) return;
      st.days = r[0] && r[0].days && typeof r[0].days === 'object' ? r[0].days : null;
      st.mail = r[0] ? { okAt: +r[0].okAt || 0, failedAt: +r[0].failedAt || 0 } : null;   // from the same read, no new one
      st.team = r[1] || null;
      // a save that finished while this read was out is newer: keep it
      var got = r[2] || null;
      if (!st.fixes || (got && typeof got.v === 'number' && got.v >= (st.fixes.v || 0))) st.fixes = got;
      st.state = 'ok'; redraw();
    }, function () { if (at !== context) return; st.state = 'error'; redraw(); });
  }

  // the numbers for a day, the head chef's fix laid over KBSnap's
  function fixesOf() { var f = st.fixes || {}; return { teamOn: f.teamOn === true, days: f.days && typeof f.days === 'object' ? f.days : {}, release: f.release && typeof f.release === 'object' ? f.release : {}, v: int(f.v, 1e9) || 0 }; }
  function numsOf(day) {
    var e = st.days && st.days[day] || {}, f = fixesOf().days[day] || null, o = {};
    [LUNCH, DINNER].forEach(function (k) { o[k] = svc(f && k in f ? f[k] : e[k]); });
    o.fixed = !!f;
    return o;
  }
  function total(n) { return n.l && n.d ? n.l.i + n.d.i : null; }
  function svcWords(name, s) {
    if (!s) return name + ' not read';
    return name + ' ' + s.i + ' meals' + (s.k !== null ? ', kitchen ' + s.k + ' min' : '') + (s.f !== null ? ', front of house ' + s.f + ' min' : '');
  }
  // days with numbers up to yesterday (a service read, lunch or dinner): the 14-day check counts these, so a kitchen
  // closed for a lunch or a whole day still gets there
  function daysRead() {
    var y = api.shift(api.today(), -1);
    return Object.keys(st.days || {}).filter(function (d) { var n = numsOf(d); return DAY.test(d) && d <= y && (n.l || n.d); }).length;
  }

  // the night job could not read KBSnap's email (failedAt later than okAt): the numbers held are older
  function mailFailed() { return !!st.mail && st.mail.failedAt > st.mail.okAt; }
  // the newest day up to yesterday with numbers (a lunch or dinner read), or ''
  function newestRead() {
    var y = api.shift(api.today(), -1);
    return Object.keys(st.days || {}).filter(function (d) { var n = numsOf(d); return DAY.test(d) && d <= y && (n.l || n.d); }).sort().pop() || '';
  }
  // one quiet line above the numbers when the email could not be read
  function mailHTML() {
    if (!mailFailed()) return '';
    var newest = newestRead();
    return '<p class="hint ev-old cov-mail" role="status">Could not read KBSnap\'s email last night. ' + (newest ? 'The numbers below are from ' + esc(api.dayShort(newest)) + '.' : 'Nothing has come in yet.') + '</p>';
  }
  /* KBSnap 2.12 (docs/kbsnap-helper-screens-options/brief.md, the mix): one screen at each venue sends the report. The
     night job names the screens when two or more sent one day's report (days[d].two). The top line names the newest
     such day in the last 7, and how many days it happened, with the fix on the extra screen. From the read the card
     already makes. */
  var COUNT = ['', 'One', 'Two', 'Three', 'Four', 'Five'];
  function twoNames(d) {
    var t = st.days && st.days[d] && st.days[d].two;
    if (!Array.isArray(t)) return [];
    return t.filter(function (x) { return typeof x === 'string' && /^[A-Za-z0-9][A-Za-z0-9 ._'()-]{0,39}$/.test(x); }).slice(0, 5);
  }
  function twoHTML() {
    var hit = [], d = api.shift(api.today(), -1);
    for (var i = 0; i < 7; i++, d = api.shift(d, -1)) if (twoNames(d).length > 1) hit.push(d);
    if (!hit.length) return '';
    var names = twoNames(hit[0]), list = names.length === 2 ? names.join(' and ') : names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1];
    return '<p class="cov-two" role="status"><b>' + COUNT[names.length] + ' screens sent the covers report ' +
      (hit.length > 1 ? 'on ' + hit.length + ' days this week, the last on ' : 'on ') + esc(api.dayShort(hit[0])) + ':</b> ' + esc(list) +
      '. Only one should. On the one that should not send: the KB icon by the clock, Settings, More settings, untick Send the daily report from this screen.</p>';
  }
  // last night's numbers; after a night the email could not be read, the newest day that has numbers
  function yesterdayHTML() {
    var y = (mailFailed() && newestRead()) || api.shift(api.today(), -1), n = numsOf(y), t = total(n);
    return '<p class="cov-y"><b>' + esc(api.dayShort(y)) + ':</b> ' + (t !== null ? '<span class="cov-n">' + t + '</span> meals. ' : '') +
      esc(svcWords('Lunch', n.l)) + '. ' + esc(svcWords('Dinner', n.d)) + '.' + (n.fixed ? ' <small>Changed by you.</small>' : '') + '</p>';
  }
  function heldHTML() {
    var held = st.team && Array.isArray(st.team.held) ? st.team.held : [], rel = fixesOf().release;
    return held.filter(function (h) { return h && DAY.test(h.day) && !rel[h.day] && int(h.i, 10000) !== null; }).slice(0, 8).map(function (h) {
      return '<div class="cov-held" role="group" aria-label="Held for your look"><p><b>Held for your look:</b> ' + esc(api.dayShort(h.day)) + ', ' + h.i +
        ' meals is a third more than the best so far' + (int(h.best, 10000) !== null ? ' (' + h.best + ')' : '') + '. The team sees it only once you say it is right.</p>' +
        '<button type="button" class="btn dark" data-cov="release" data-day="' + esc(h.day) + '"' + (st.busy ? ' disabled' : '') + '>It is right, show the team</button> ' +
        '<button type="button" class="btn" data-cov="edit" data-day="' + esc(h.day) + '">Change</button></div>';
    }).join('');
  }
  function switchHTML() {
    var f = fixesOf(), n = daysRead();
    if (f.teamOn) return '<p class="cov-on">The team\'s morning lines are on. <button type="button" class="p-link" data-cov="off"' + (st.busy ? ' disabled' : '') + '>Turn them off</button></p>';
    return '<div class="cov-gate"><p>The team\'s morning lines are off. Check KBSnap\'s numbers against the photos in its emails. Once 14 days match, turn the lines on.</p>' +
      '<p class="hint">' + (n === 1 ? '1 day' : n + ' days') + ' of numbers so far.</p>' +
      '<button type="button" class="btn dark" data-cov="on"' + (n < 14 || st.busy ? ' disabled' : '') + '>Turn on the team\'s lines</button>' +
      (n < 14 ? ' <small>Ready after ' + (14 - n) + ' more day' + (14 - n === 1 ? '' : 's') + '.</small>' : '') + '</div>';
  }
  function editHTML(day) {
    var n = numsOf(day), box = function (k, f, label, v, max) {
      if (st.typed && st.typed.day === day && (k + f) in st.typed) v = st.typed[k + f];
      return '<label class="cov-box"><span>' + label + '</span><input type="number" inputmode="numeric" min="0" max="' + max + '" data-cov-in="' + k + f + '" value="' + (v === null || v === undefined ? '' : esc(v)) + '"></label>';
    };
    var row = function (k, name) { var s = n[k] || {}; return '<div class="cov-edit-row"><b>' + name + '</b>' + box(k, 'i', 'Meals', s.i, 5000) + box(k, 'k', 'Kitchen min', s.k, 240) + box(k, 'f', 'Front of house min', s.f, 240) + '</div>'; };
    return '<form class="cov-edit" data-cov-form="' + esc(day) + '"><p class="hint">' + esc(api.dayShort(day)) + '. Leave Meals empty for a service that was not read.</p>' + row(LUNCH, 'Lunch') + row(DINNER, 'Dinner') +
      '<div class="cov-edit-act"><button type="submit" class="btn dark"' + (st.busy ? ' disabled' : '') + '>Save</button> <button type="button" class="btn" data-cov="cancel">Cancel</button>' +
      (n.fixed ? ' <button type="button" class="p-link" data-cov="unfix" data-day="' + esc(day) + '">Put back KBSnap\'s numbers</button>' : '') + '</div></form>';
  }
  function weekHTML() {
    var rows = [], d = api.shift(api.today(), -1);
    for (var i = 0; i < 7; i++, d = api.shift(d, -1)) {
      var n = numsOf(d), cell = function (s) { return s ? s.i : '<i>Not read</i>'; },
        both = function (k) { var a = n.l && n.l[k] !== null ? n.l[k] : '-', b = n.d && n.d[k] !== null ? n.d[k] : '-'; return a === '-' && b === '-' ? '' : a + ' / ' + b + ' min'; };
      rows.push('<tr><th scope="row">' + esc(api.dayShort(d)) + (n.fixed ? ' <small>changed</small>' : '') + '</th><td>' + cell(n.l) + '</td><td>' + cell(n.d) + '</td><td>' + both('k') + '</td><td>' + both('f') + '</td><td><button type="button" class="p-link" data-cov="edit" data-day="' + d + '">Change</button></td></tr>' +
        (st.edit === d ? '<tr><td colspan="6">' + editHTML(d) + '</td></tr>' : ''));
    }
    var open = !!st.edit && st.edit >= api.shift(api.today(), -7);
    return '<details class="cov-fold"' + (open || st.openFold ? ' open' : '') + '><summary>Last 7 days and Change</summary><div class="cov-scroll"><table class="cov-t"><thead><tr><th>Day</th><th>Lunch meals</th><th>Dinner meals</th><th>Kitchen, lunch / dinner</th><th>Front of house, lunch / dinner</th><th></th></tr></thead><tbody>' + rows.join('') + '</tbody></table></div></details>';
  }
  function render(adapter) {
    if (!bind(adapter)) return '';
    load(false);
    var head = '<section class="set-block cov" aria-label="Lunch and dinner covers"><div class="dsh-panel-head"><h3 class="a-ch-h">Lunch and dinner covers</h3><button type="button" class="chip" data-cov="refresh"' + (st.state === 'loading' ? ' disabled' : '') + '>Refresh</button></div>';
    var say = st.say ? '<p class="cov-say" role="status">' + esc(st.say) + '</p>' : '<p class="cov-say" role="status"></p>';
    if (st.state === 'loading' || !st.state) return head + '<p class="hint" role="status">Loading the covers...</p></section>';
    if (st.state === 'error') return head + '<p class="p-err" role="status">Could not load the covers. Check the connection and tap Refresh.</p></section>';
    if (!st.days || !Object.keys(st.days).length) return head + (mailHTML() || '<p class="hint" role="status">KBSnap\'s numbers come in each night at 03:00. None have come in yet.</p>') + '</section>';
    var held = heldHTML(), editHeld = st.edit && st.edit < api.shift(api.today(), -7) ? editHTML(st.edit) : '';
    return head + twoHTML() + mailHTML() + yesterdayHTML() + held + editHeld + switchHTML() + say + weekHTML() + '</section>';
  }

  // a save: read fixes again, refuse when another device changed it, then write through the book's W()
  function save(change, done) {
    if (st.busy) return;
    st.busy = true; st.say = 'Saving...'; redraw();
    var at = context;
    api.saveFixes(fixesOf().v, function (cur) {
      var f = { teamOn: cur.teamOn === true, days: Object.assign({}, cur.days || {}), release: Object.assign({}, cur.release || {}) };
      change(f);
      // keep the record small: fixes for the last 370 days, releases for the last 30 (the night job holds 8)
      var keepFix = api.shift(api.today(), -370), keepRel = api.shift(api.today(), -30);
      Object.keys(f.days).forEach(function (d) { if (!DAY.test(d) || d < keepFix) delete f.days[d]; });
      Object.keys(f.release).forEach(function (d) { if (!DAY.test(d) || d < keepRel) delete f.release[d]; });
      return f;
    }).then(function (saved) {
      if (at !== context) return;
      st.fixes = saved; st.busy = false; st.edit = ''; st.typed = null; st.say = done; redraw();
    }, function (e) {
      if (at !== context) return;
      st.busy = false;
      st.say = e && e.code === 'stale' ? 'Not saved: this was changed on another device. Tap Refresh and try again.'
        : e && (e.code === 'permission-denied' || e.code === 'permission') ? 'Not saved: only the head chef, on their own PIN, can change the covers.'
        : 'Not saved. Check the connection and try again.';
      redraw();
    });
  }
  function boxVal(form, key, max) {
    var el = form.querySelector('[data-cov-in="' + key + '"]'), v = el ? el.value.trim() : '';
    if (v === '') return null;
    var n = Number(v);
    return Math.floor(n) === n && n >= 0 && n <= max ? n : NaN;
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-cov]');
    if (!b || !valid() || !b.closest('.cov')) return;
    var what = b.getAttribute('data-cov'), day = b.getAttribute('data-day') || '';
    if (what === 'refresh') { st.say = ''; load(true); redraw(); }
    else if (what === 'edit' && DAY.test(day)) { st.edit = day; st.typed = { day: day }; st.openFold = true; st.say = ''; redraw(); }
    else if (what === 'cancel') { st.edit = ''; st.typed = null; st.say = ''; redraw(); }
    else if (what === 'release' && DAY.test(day)) save(function (f) { f.release[day] = api.now(); }, 'Saved. The team hears about ' + api.dayShort(day) + ' tomorrow morning.');
    else if (what === 'unfix' && DAY.test(day)) save(function (f) { delete f.days[day]; }, 'Saved. ' + api.dayShort(day) + ' is back to KBSnap\'s numbers.');
    else if (what === 'on') save(function (f) { f.teamOn = true; }, 'Saved. The team\'s lines start tomorrow morning.');
    else if (what === 'off') save(function (f) { f.teamOn = false; }, 'Saved. The team\'s lines stop from tomorrow morning.');
  });
  // what the head chef types and whether the fold is open live here, so a redraw of the page keeps them
  document.addEventListener('input', function (e) {
    var el = e.target, form = el && el.closest && el.closest('[data-cov-form]');
    if (!form || !valid() || !el.hasAttribute('data-cov-in')) return;
    var day = form.getAttribute('data-cov-form');
    if (!st.typed || st.typed.day !== day) st.typed = { day: day };
    st.typed[el.getAttribute('data-cov-in')] = el.value;
  });
  document.addEventListener('toggle', function (e) {
    var el = e.target;
    if (el && el.classList && el.classList.contains('cov-fold') && valid()) st.openFold = el.open;
  }, true);
  document.addEventListener('submit', function (e) {
    var form = e.target.closest && e.target.closest('[data-cov-form]');
    if (!form || !valid()) return;
    e.preventDefault();
    var day = form.getAttribute('data-cov-form'), out = {}, bad = false;
    [LUNCH, DINNER].forEach(function (k) {
      var i = boxVal(form, k + 'i', 5000), kk = boxVal(form, k + 'k', 240), f = boxVal(form, k + 'f', 240);
      if ([i, kk, f].some(function (v) { return v !== v; })) bad = true;
      if (i === null && (kk !== null || f !== null)) bad = 'meals';
      var was = numsOf(day)[k];
      out[k] = i === null ? null : { i: i, k: kk, f: f, at: was && was.at || '' };   // an empty time stays unknown, never 0
    });
    if (bad === 'meals') { st.say = 'Not saved: type the meals for a service with times, or clear its times too.'; redraw(); return; }
    if (bad || !DAY.test(day)) { st.say = 'Not saved: meals are whole numbers up to 5000, minutes up to 240.'; redraw(); return; }
    var t = out.l && out.d ? out.l.i + out.d.i : null;
    // Fix from tomorrow (owner, 14 Dec 2026): once the night job wrote this morning's lines (kbsnap/team is dated today),
    // a change to last night's number reaches the team from tomorrow; before it runs, this morning's lines use it
    var was = total(numsOf(day)), sent = fixesOf().teamOn && !!st.team && st.team.day === api.today() && day === api.shift(api.today(), -1) && t !== was;
    save(function (f) { f.days[day] = out; }, 'Saved: ' + api.dayShort(day) + (t !== null ? ', ' + t + ' meals.' : '.') +
      (sent ? ' Today\'s lines already went out with the old number. Tomorrow\'s use yours.' : ' The team\'s lines use it from tomorrow morning.'));
  });
  window.LK_COVERS = { API: 1, render: render };
})();
