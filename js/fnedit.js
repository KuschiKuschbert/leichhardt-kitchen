/*
  Leichhardt Kitchen Book: Manage functions (#/functions), for function managers only (21 Oct 2026)
  ===================================================================================================
  Loaded by js/app.js the first time the page opens for someone ticked for Functions (staff phones never download it).
  A function manager enters a function once: the date, the event start, the guests, the platters from the book's
  Functions section, when they go out (all at once or in rounds), notes and a kitchen comment. Confirmed functions
  show in the kitchen's band under the top bar (js/functions.js).

  Pages: #/functions (the list), #/functions/new (a new function), #/functions/<id> (change one).
  Clicks use data-fe, typing data-ff (the field it changes), classes fe-.

  Saving: one batch through the prep book's W() (the writer's id and PIN proof): functions/<id>, its earlier version in
  functions/<id>/hist/<v>, and the contact in fncontact/<id>. The version on the server is read first, so two managers
  never overwrite each other without saying so, and a double tap cannot make a second copy (the rules refuse a
  version that is not the next one). What is typed is kept on this device (lk.fe.draft.<id>) until the save is confirmed.
*/
(function () {
  'use strict';

  var API = 12;   // with FE_API in js/app.js: 12 knows whose a kept draft is, whichever sign-in the device had (js/prep.js draftMine())
  var FN = window.LK_FN, M = FN.M, P = window.LK_PREP, esc = FN.esc, T = window.LK_TIME;
  // Optional in lazy files: an older saved shell keeps its existing text feedback.
  function inkLabel(text, icon, state) { return window.LK_MOTION ? window.LK_MOTION.label(text, icon || 'save', state || 'busy') : esc(text); }
  function loading(text, icon, rows) { return window.LK_MOTION ? window.LK_MOTION.status(text, { icon: icon, state: 'busy', rows: rows || 0 }) : '<p class="hint" role="status">' + esc(text) + '</p>'; }
  function B() { return P.book(); }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { if (v == null || v === '') localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} }
  function clone(x) { return JSON.parse(JSON.stringify(x)); }
  function now() { return T.now(); }
  var LIST_STALE = 30 * 60000;   // Manage functions reads its whole list again at a change once it is this old (changed())
  function today() { return T.day(); }
  var E = { root: null, sub: [], list: null, listErr: false, q: '', chip: 'draft', back: '#/fn', ed: null, pending: {}, pendAt: null, armed: '', armTimer: null, removing: {}, identity: '', turn: 0, suspended: false };
  function identity() { var api = B(); return api.identity ? api.identity() : [api.pin(), api.who()].join('|'); }
  function turn() { var api = B(); return api.handOver ? api.handOver() : 0; }   // the hand-overs so far (js/prep.js)
  function workLock() { var api = B(); return api.workLock ? api.workLock() : null; }
  function owned(owner) { var lock = workLock(); return E.identity === owner && (identity() === owner || lock && lock.identity === owner); }
  function active() { return !!(E.root && document.body.contains(E.root) && !workLock() && E.identity === identity() && P.fnOK()); }
  /* The book's one two-tap helper (js/prep.js arm(), armed() and unarm(), through LK_PREP.book(), 11 Nov 2026), drawing
     this page again. Keys start fe: so they never meet a prep page's. A book without unarm() is older than this file:
     the page keeps its own copy then, so FE_API stays as it is. */
  function shared() { var b = B(); return b.arm && b.armed && b.unarm ? b : null; }
  function arm(k) {
    var b = shared(); if (b) return b.arm('fe:' + k, draw);
    if (E.armed === k) { E.armed = ''; clearTimeout(E.armTimer); return true; }
    E.armed = k; clearTimeout(E.armTimer); E.armTimer = setTimeout(function () { E.armed = ''; draw(); }, 4000);
    draw(); return false;
  }
  function armed(k) { var b = shared(); return b ? !!b.armed('fe:' + k) : E.armed === k; }
  function unarm() { var b = shared(); if (b) b.unarm(); E.armed = ''; clearTimeout(E.armTimer); }
  var toastEl = null, toastTimer = null;
  /* bad: a failure (5 Nov 2026, docs/action-feedback.md): red, with OK, and it stays until OK or the next slip, never on a
     timer (before, "Not changed" looked like news and went after 4 s) */
  function toast(msg, confirmed, bad) {
    if (!active()) return;
    B().say(msg);
    if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'p-toasts fe-toasts'; document.body.appendChild(toastEl); }
    toastEl.innerHTML = '<div class="p-toast' + (bad ? ' p-toast-bad' : ' p-toast-plain') + '" role="presentation"><span class="p-toast-msg">' + (confirmed ? inkLabel(msg, 'save', 'done') : esc(msg)) + '</span>' +
      (bad ? '<button type="button" class="p-toast-btn" data-fe-ok="1">OK</button>' : '') + '</div>';
    var ok = toastEl.querySelector('[data-fe-ok]'); if (ok) ok.addEventListener('click', function () { toastEl.innerHTML = ''; });
    clearTimeout(toastTimer); if (!bad) toastTimer = setTimeout(function () { if (toastEl) toastEl.innerHTML = ''; }, 4000);
  }
  function newId(name) {
    var s = String(name || 'function').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 24) || 'function';
    return s + '-' + now().toString(36) + Math.floor(Math.random() * 1296).toString(36);
  }
  function stamp(ms) { return ms ? M.dayName(M.kday(ms)) + ' ' + M.kclock(ms) : ''; }
  // the person's own, whichever sign-in the device had (js/prep.js draftMine(), draftSlot()); an older book has neither
  function mine(v) { var api = B(); return api.draftMine ? api.draftMine(v) : v === identity(); }
  function draftKey(k) { var api = B(), key = 'lk.fe.draft.' + k; return api.draftSlot ? api.draftSlot(key) : key; }

  /* ---------- the form's model: what is typed (strings), and the saved shape worked out from it ---------- */
  function blank() {
    return { name: '', date: '', startT: '', loc: '', guests: '', gu: false, st: false, cname: '', phone: '', email: '', mode: 'all', foodDate: '', foodT: '', foodSet: false,
      n: '3', gap: '30', rounds: [], lines: [], notes: '', kc: '', custom: false, diet: dietBlank() };
  }
  // the dietary needs boxes as typed, one per need in M.NEEDS order; '' is not entered (never 0)
  function dietBlank() { var o = {}; M.NEEDS.forEach(function (n) { o[n[0]] = ''; }); return o; }
  // an older draft kept on this phone has no boxes yet
  function dietOf(d) { return Object.assign(dietBlank(), d && d.diet || {}); }
  // a saved function (and its contact) back into the form
  function fromDoc(f, c) {
    var d = blank(), n = (f.rounds || []).length;
    d.name = f.name || ''; d.date = f.date || ''; d.startT = f.start ? M.kclock(f.start) : ''; d.st = !!f.st; d.loc = f.loc || ''; d.guests = f.guests ? String(f.guests) : ''; d.gu = !!f.gu;
    d.cname = (c && c.cname) || ''; d.phone = (c && c.phone) || ''; d.email = (c && c.email) || '';
    d.mode = f.mode || 'all'; d.notes = f.notes || ''; d.kc = f.kc || '';
    var counts = M.dietRead(f.diet); M.NEEDS.forEach(function (n) { d.diet[n[0]] = counts[n[0]] ? String(counts[n[0]]) : ''; });
    // a round with no time yet (at 0: the start is TBC) comes back on the function's date with an empty time. Before, it
    // came back as 01/01/1970 10:00 and the next Save changes was refused (13 Nov 2026).
    d.rounds = (f.rounds || []).map(function (r) { return r.at ? { d: M.kday(r.at), t: M.kclock(r.at), note: r.note || '' } : { d: d.date, t: '', note: r.note || '' }; });
    if (d.rounds.length) { d.foodDate = d.rounds[0].d; d.foodT = d.rounds[0].t; d.foodSet = f.rounds[0].at !== f.start; }
    d.n = String(Math.max(2, n)); d.gap = n > 1 && f.rounds[0].at && f.rounds[1].at ? String(Math.max(1, Math.round((f.rounds[1].at - f.rounds[0].at) / M.MIN))) : '30';
    if (d.mode === 'stag') markHand(d);
    d.lines = (f.lines || []).map(function (l) { return { rid: l.rid, name: l.name, unit: l.unit || 'platter', spec: l.spec || '', fp: l.fp || '', qty: String(l.qty), a: M.fromU(l.u, Math.max(1, n)) }; });
    d.custom = d.mode === 'stag' && d.lines.some(function (l) { return JSON.stringify(l.a) !== JSON.stringify(M.even(+l.qty || 0, n)); });
    return d;
  }
  // Times are typed (head chef, 18 Nov 2026, docs/fn-time-picker-options/brief.md), replacing the device clock of 26 Oct:
  // 1830, 18:30, 18.30, 0630, 18 and 6:30pm are read as they are, always 24-hour; 1 to 11 with no am or pm (630, 6) is
  // asked, never guessed. A time is kept as typed until it is clear, so nothing saves or prints a guess.
  var TBOX = ' type="text" inputmode="numeric" autocomplete="off" spellcheck="false" maxlength="8" placeholder="1830"';
  function p2(n) { return (n < 10 ? '0' : '') + n; }
  function readT(v) {
    var t = String(v == null ? '' : v).trim().toLowerCase().replace(/\s+/g, '');
    if (!t) return { k: 'empty' };
    var ap = /(am|pm|a|p)$/.exec(t); if (ap) t = t.slice(0, -ap[1].length);
    var m = /^(\d{1,2})(?:[:.h]?(\d{2}))?$/.exec(t);
    if (!m) return { k: 'bad' };
    var h = +m[1], mi = m[2] == null ? 0 : +m[2];
    if (h > 23 || mi > 59) return { k: 'bad' };
    if (ap) { if (h < 1 || h > 12) return { k: 'bad' }; h = h % 12 + (ap[1][0] === 'p' ? 12 : 0); return { k: 'ok', t: p2(h) + ':' + p2(mi) }; }
    if (h >= 1 && h <= 11 && !/^0/.test(m[1])) return { k: 'amb', a: p2(h) + ':' + p2(mi), p: p2(h + 12) + ':' + p2(mi) };
    return { k: 'ok', t: p2(h) + ':' + p2(mi) };
  }
  function cleanT(v) { return /^\d\d:\d\d$/.test(String(v)) && M.hmMin(v) === M.hmMin(v); }
  function partOf(t) { var h = +String(t).slice(0, 2); return h < 5 ? 'after midnight' : h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening'; }
  // only a clear HH:MM is a time: "630" or "6:30" waiting for morning or evening is not 06:30 (M.hmMin would read it so)
  function atOf(ymd, hm) { var m = cleanT(hm) ? M.hmMin(hm) : NaN; return M.isYmd(ymd) && m === m ? M.kat(ymd, m) : 0; }
  function int(s) { var t = String(s == null ? '' : s).trim(); return /^\d+$/.test(t) ? +t : (t === '' ? 0 : NaN); }
  // the saved shape (without who and when): what the rules and the kitchen read
  function toDoc(e) {
    var d = e.d, n = d.rounds.length;
    var f = {
      status: e.status, name: d.name.trim().slice(0, 80), date: M.isYmd(d.date) ? d.date : '', start: d.st ? 0 : atOf(d.date, d.startT), st: !!d.st, loc: d.loc.trim().slice(0, 60),
      guests: d.gu ? 0 : int(d.guests), gu: !!d.gu, mode: d.mode, notes: d.notes.trim().slice(0, 1000), kc: d.kc.replace(/\s+$/, '').slice(0, 2000),
      // always sent, '' when none: once a booking has counts the rules refuse a save without them
      diet: M.dietText(dietCounts(d)),
      rounds: d.rounds.map(function (r) { return { at: atOf(r.d, r.t), note: String(r.note || '').trim().slice(0, 80) }; }),
      lines: d.lines.map(function (l) { return { rid: l.rid, name: l.name, unit: l.unit, spec: l.spec, fp: l.fp, qty: int(l.qty), u: M.toU(l.a.slice(0, n).map(function (x) { var v = int(x); return v >= 0 ? v : 0; })) }; })
    };
    return M.derive(f);
  }
  // everything wrong for confirming: the schedule's problems, the typed numbers and the contact
  function check(e) {
    var d = e.d, f = toDoc(e), tp = timeProblems(d), has = function (k) { return tp.some(function (x) { return x.k === k; }); };
    var out = M.problems(f).filter(function (x) { return !(x.k === 'start' && has('startT')) && !(x.k === 'rounds' && has('foodT')); });
    // one guests message: the schedule's own when it has one, else the save limit (up to 2000)
    if (!out.some(function (x) { return x.k === 'guests'; })) out = out.concat(guestProblems(d));
    out = out.concat(dietProblems(d));
    d.lines.forEach(function (l, i) {
      if (int(l.qty) !== int(l.qty)) out.push({ k: 'qty' + i, t: M.short(l.name) + ': whole platters only.' });
      l.a.forEach(function (x, r) { var v = int(x); if (r < d.rounds.length && (v !== v || v < 0)) out.push({ k: 'a' + i + '_' + r, t: M.short(l.name) + ', round ' + (r + 1) + ': a whole number, 0 or more.' }); });
    });
    d.rounds.forEach(function (r, i) { if (!atOf(r.d, r.t) && !(d.st && d.mode === 'all' && !String(r.t).trim()) && !has('rt' + i) && !(i === 0 && has('foodT'))) out.push({ k: 'round' + i, t: 'Round ' + (i + 1) + ': set its date and time.' }); });
    out = out.concat(tp);
    if (d.mode === 'stag' && !(int(d.gap) >= 1)) out.push({ k: 'gap', t: 'The gap between rounds is 1 minute or more.' });
    return out.concat(contactProblems(d));
  }
  // guests the book cannot save: checked on every save, a draft too, since the rules take only a whole number up to
  // 2000 (before, a draft sent "1.5" as NaN and the refusal blamed Functions access, 13 Nov 2026)
  // the typed boxes as numbers: an empty box is left out (int('') is 0, which would save as none)
  function dietCounts(d) {
    var dd = dietOf(d), out = {};
    M.NEEDS.forEach(function (n) { var t = String(dd[n[0]] == null ? '' : dd[n[0]]).trim(); if (t) out[n[0]] = int(t); });
    return out;
  }
  // a box that is not 1 to 2000 stops every save, a draft too (the rules refuse it); 0 says to leave it empty
  function dietProblems(d) {
    var dd = dietOf(d), out = [];
    M.NEEDS.forEach(function (n) {
      var t = String(dd[n[0]] == null ? '' : dd[n[0]]).trim(), v = int(t), w = n[1].charAt(0).toUpperCase() + n[1].slice(1);
      if (!t || (v >= 1 && v <= M.DIET_MAX)) return;
      out.push({ k: 'dt_' + n[0], t: v === 0 ? w + ': leave it empty when nobody asked.' : w + ': a whole number up to ' + M.DIET_MAX + '.' });
    });
    return out;
  }
  function guestProblems(d) {
    var v = int(d.guests);
    return !d.gu && String(d.guests == null ? '' : d.guests).trim() && !(v >= 0 && v <= 2000) ? [{ k: 'guests', t: 'Guests: a whole number up to 2000.' }] : [];
  }
  // a typed time the book will not guess: checked on every save and print, a draft too (18 Nov 2026)
  function timeProblems(d) {
    var out = [];
    function one(k, v, name) {
      var r = readT(v);
      if (r.k === 'amb') out.push({ k: k, t: name + ': ' + r.a + ' or ' + r.p + '? Pick morning or evening.' });
      else if (r.k === 'bad') out.push({ k: k, t: name + ': cannot read "' + String(v).trim() + '". Type it like 1830.' });
    }
    if (!d.st) one('startT', d.startT, 'Event start');
    one('foodT', d.foodT, d.mode === 'all' ? 'Food goes out at' : 'First round at');
    d.rounds.forEach(function (r, i) { if (i || r.t !== d.foodT) one('rt' + i, r.t, 'Round ' + (i + 1)); });
    return out;
  }
  function contactProblems(d) {
    var out = [];
    if (d.phone.trim() && !/^[0-9 +()-]{6,20}$/.test(d.phone.trim())) out.push({ k: 'phone', t: 'Phone: numbers, spaces, + ( ) and - only.' });
    if (d.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email.trim())) out.push({ k: 'email', t: 'Email: that does not look like an email address.' });
    return out;
  }
  var CONTACT_FIELDS = ['cname', 'phone', 'email'];
  function contactChanges(d, saved) {
    saved = saved || {};
    return CONTACT_FIELDS.filter(function (k) { return d[k] !== (saved[k] || ''); });
  }

  /* ---------- the schedule: worked out again when what it is made from changes, never over a grid set by hand ---------- */
  /* A round time set by hand (h on the round, never saved) stays when the first round, Rounds or the gap changes; the line
     under the gap says so and Work the times out again moves it, with a second tap (head chef, 18 Nov 2026, C in
     docs/fn-time-picker-options/brief.md). Before, retime() put every round back on the gap with no word, and the wrong
     round time reached the pass. The saved function has no marker: a round off the first round plus the gap is one set by
     hand (fromDoc(), and a draft kept on this device), so it holds after Save and reopen. */
  function gridAt(d, i) { var first = atOf(d.foodDate, d.foodT), gap = int(d.gap) >= 1 ? int(d.gap) : 30; return first ? first + i * gap * M.MIN : 0; }
  function offGrid(d, i) {
    var r = d.rounds[i] || {}, t = String(r.t == null ? '' : r.t).trim(), at = t && atOf(r.d, t);
    // a time typed but not read yet stays as typed, so it counts as set by hand
    return i > 0 && !!t && (at ? at !== gridAt(d, i) : true);
  }
  function markHand(d) { d.rounds.forEach(function (r, i) { if (offGrid(d, i)) r.h = true; }); }
  function handOf(d) { var out = []; d.rounds.forEach(function (r, i) { if (i && r.h) out.push(i); }); return out; }
  function retime(e) {
    var d = e.d;
    if (!d.foodSet) { d.foodDate = d.date; d.foodT = cleanT(d.startT) ? d.startT : ''; }
    if (d.mode === 'all') {
      d.rounds = [{ d: d.foodDate, t: d.foodT, note: (d.rounds[0] || {}).note || '' }];
      d.lines.forEach(function (l) { l.a = [Math.max(0, int(l.qty) || 0)]; });
      return;
    }
    var n = Math.min(M.MAX_ROUNDS, Math.max(2, int(d.n) || 2)), gap = int(d.gap) >= 1 ? int(d.gap) : 30, first = atOf(d.foodDate, d.foodT), old = d.rounds;
    d.rounds = [];
    for (var i = 0; i < n; i++) {
      var at = first ? first + i * gap * M.MIN : 0, o = old[i] || {};
      if (i && o.h) d.rounds.push({ d: o.d, t: o.t, note: o.note || '', h: true });
      else d.rounds.push({ d: at ? M.kday(at) : d.foodDate, t: at ? M.kclock(at) : '', note: o.note || '' });
    }
    realloc(e);
  }
  function realloc(e) {
    var d = e.d, n = d.rounds.length;
    d.lines.forEach(function (l) {
      if (!e.d.custom) l.a = M.even(Math.max(0, int(l.qty) || 0), n);
      else { var a = l.a.slice(0, n); while (a.length < n) a.push(0); l.a = a; }
    });
  }
  // days from one date to another (whole kitchen days)
  function daysTo(from, to) { return Math.round((M.kat(to, 0) - M.kat(from, 0)) / M.DAY); }
  // the date moved: every time on the function moves with it, so 18:30 stays 18:30 (a reschedule). Each round keeps its
  // day after the event date, so food at 00:30 the next day stays on the next day. While there is no date (a copy, or the
  // date taken out) a round keeps that day count in o until a date is picked (13 Nov 2026).
  function moveDate(e, to) {
    var d = e.d, from = d.date, known = M.isYmd(from);
    if (!M.isYmd(to)) { if (known) d.rounds.forEach(function (r) { if (M.isYmd(r.d)) r.o = daysTo(from, r.d); }); d.date = to; return; }
    var shift = known ? daysTo(from, to) : 0;
    d.date = to;
    d.rounds.forEach(function (r) { r.d = known && M.isYmd(r.d) ? M.addDays(r.d, shift) : M.addDays(to, +r.o || 0); delete r.o; });
    d.foodDate = known && M.isYmd(d.foodDate) ? M.addDays(d.foodDate, shift) : d.rounds.length ? d.rounds[0].d : to;
  }

  /* ---------- the list (#/functions) ---------- */
  function loadList() {
    E.list = E.list || 'loading'; E.listErr = false; draw();
    var api = B(), owner = E.identity, asked = E.listAsk = (E.listAsk || 0) + 1;   // the read on its way (changed() waits for it)
    api.ready().then(function () {
      var fs = api.fs();
      return fs.getDocs(fs.query(api.colRef('functions'), fs.orderBy('date', 'desc'), fs.limit(400)));
    }).then(function (sn) {
      if (asked === E.listAsk) E.listAsk = 0;
      if (!owned(owner)) return;
      // A local Firestore snapshot may arrive before its write is acknowledged. Keep that card visible and disabled.
      E.list = sn.docs.map(function (x) { return E.removing[x.id] || M.derive(Object.assign({ id: x.id }, x.data())); }); E.listAt = now(); draw();
    }, function () { if (asked === E.listAsk) E.listAsk = 0; if (!owned(owner)) return; E.listErr = true; if (E.list === 'loading') E.list = null; draw(); });
  }
  /* One list of what is coming up (owner, 13 Dec 2026): Functions and events (#/fn) shows the confirmed functions to
     everyone, with New function and Drafts on top for someone who may book. This page keeps what that one does not:
     drafts, past, cancelled and deleted functions, and a search through all of them (All). Its Coming up chip went, as
     it was the same functions a second time. */
  var CHIPS = [['draft', 'Drafts'], ['past', 'Past'], ['cancelled', 'Cancelled'], ['deleted', 'Deleted'], ['all', 'All']];
  function inChip(f, c) {
    var t = today(), done = f.date && f.date < t;
    if (c === 'deleted') return !!f.removed;
    if (f.removed) return false;
    if (c === 'up') return f.status !== 'cancelled' && (!f.date || !done);
    if (c === 'draft') return f.status === 'draft';
    if (c === 'past') return f.status !== 'cancelled' && !!done;
    if (c === 'cancelled') return f.status === 'cancelled';
    return true;
  }
  function listHTML() {
    var head = '<div class="fe-head"><h2 id="rtitle" tabindex="-1">Drafts and past functions</h2><div class="btn-row"><a class="btn dark" href="#/functions/new">New function</a><a class="btn" href="#/fn">Functions and events</a></div></div>';
    if (E.list === 'loading' || (!E.list && !E.listErr)) return head + loading('Loading functions...', 'chef', 3);
    if (!E.list) return head + '<p class="p-err" role="alert">Could not load the functions. Check the signal.</p><div class="btn-row"><button type="button" class="btn" data-fe="reload">Try again</button></div>';
    var drafts = Object.keys(localStorage || {}).filter(function (k) { return k.indexOf('lk.fe.draft.') === 0; });
    var ov = M.overlaps(E.list), q = E.q.trim().toLowerCase();
    var rows = E.list.filter(function (f) { return inChip(f, E.chip) && (!q || (f.name + ' ' + f.loc).toLowerCase().indexOf(q) >= 0); });
    rows.sort(function (a, b) { return E.chip === 'past' ? (b.date || '').localeCompare(a.date || '') || b.first - a.first : (a.date || '9').localeCompare(b.date || '9') || a.first - b.first; });
    var byName = {}; E.list.forEach(function (f) { byName[f.id] = f.name; });
    var groups = {}, order = [];
    rows.forEach(function (f) { var k = f.date || ''; if (!groups[k]) { groups[k] = []; order.push(k); } groups[k].push(f); });
    var body = order.map(function (k) {
      var tot = M.dayTotals(groups[k])[k] || [];
      return '<section class="fe-day"><h3>' + esc(k ? M.dayName(k) + (k === today() ? ' (today)' : '') : 'No date yet') + '</h3><ul class="fe-rows">' + groups[k].map(function (f) {
        var st = f.removed ? '<span class="fn-tag fn-t-off">Deleted</span>' : f.status === 'draft' ? '<span class="fn-tag">Draft</span>' : f.status === 'cancelled' ? '<span class="fn-tag fn-t-off">Cancelled</span>' : '<span class="fn-tag fn-t-ok">Confirmed</span>';
        var o = (ov[f.id] || []).map(function (id) { return byName[id]; });
        return '<li><a class="fe-row" href="#/functions/' + encodeURIComponent(f.id) + '"><span class="fe-r1"><b>' + esc(f.name || 'No name yet') + '</b> ' + st + (lsGet(draftKey(f.id)) ? ' <span class="fn-tag">Not saved</span>' : '') + '</span>' +
          '<span class="fe-r2">' + (f.start || f.st ? 'Starts ' + esc(M.when(f.start, f.date)) + ' · food ' + esc(M.when(f.first, f.date)) : 'No times yet') + (f.loc ? ' · ' + esc(f.loc) : '') + (f.gu || f.guests ? ' · ' + M.guestsText(f) : '') + ' · ' + M.totalQty(f) + ' platters' + (f.mode === 'stag' ? ', ' + (f.rounds || []).length + ' rounds' : '') + '</span>' +
          (o.length ? '<span class="fe-ov">Food times overlap with ' + esc(o.join(', ')) + '</span>' : '') + '</a>' + rowActions(f) + '</li>';
      }).join('') + '</ul>' + (tot.length ? '<p class="fe-dtot">Confirmed for the day: ' + tot.map(function (r) { return r.qty + ' ' + esc(M.short(r.name)); }).join(', ') + '</p>' : '') + '</section>';
    }).join('');
    return head + (drafts.indexOf(draftKey('new')) >= 0 ? '<p class="fe-note">A new function you started is not saved yet. <a href="#/functions/new">Carry on with it</a>.</p>' : '') +
      '<div class="fe-list-tools"><div class="field"><label class="label" for="fe-q">Search</label><input id="fe-q" class="search" data-ff="q" value="' + esc(E.q) + '" placeholder="Name or place" autocomplete="off"></div>' +
      '<div class="chips scroll" role="group" aria-label="Show">' + CHIPS.map(function (c) { return '<button type="button" class="chip" data-fe="chip" data-v="' + c[0] + '" aria-pressed="' + (E.chip === c[0]) + '">' + c[1] + ' <span class="lv-n">' + E.list.filter(function (f) { return inChip(f, c[0]); }).length + '</span></button>'; }).join('') + '</div></div>' +
      (body || '<p class="hint">' + (E.chip === 'draft' && !q ? 'No drafts. A new function stays here until it is confirmed.' : 'No functions here.') + '</p>') + (E.listAt ? '<p class="hint">Read ' + esc(stamp(E.listAt)) + '. <button type="button" class="linkish" data-fe="reload">Read again</button></p>' : '');
  }

  // Keep the card link and its actions separate: cancelling or deleting never opens the form.
  function removeHTML(f, form) {
    if (!P.fnOK() || !f || !f.id || (!f.removed && f.status === 'confirmed')) return '';
    var busy = E.removing[f.id] || FN.statusBusy(f.id), restore = !!f.removed, confirm = armed('remove:' + f.id);
    return '<button type="button" class="linkish' + (restore ? '' : ' lk-del') + '" data-fe="' + (restore ? 'restore-row' : form ? 'remove' : 'remove-row') + '" data-id="' + esc(f.id) + '"' +
      (busy ? ' disabled' : '') + ' aria-label="' + esc((restore ? 'Restore ' : confirm ? 'Tap again to delete ' : 'Delete ') + f.name) + '">' +
      (busy ? inkLabel('Saving...') : restore ? (form ? 'Restore function' : 'Restore') : confirm ? 'Tap again to delete function' : form ? 'Delete function' : 'Delete') + '</button>';
  }
  function rowActions(f) {
    var actions = (f.removed ? '' : FN.statusHTML(f, 'fe', true)) + removeHTML(f);
    return actions ? '<div class="fn-card-actions">' + actions + '</div>' : '';
  }
  // One server read only on Delete/Restore. Preserve the saved record and contacts, never form edits.
  // History and the next version are atomic; a stale screen, failed read or changed access saves nothing.
  function setRemoved(view, removed) {
    if (!view || !P.fnOK() || E.removing[view.id] || FN.statusBusy(view.id)) return;
    if (removed ? view.removed || view.status === 'confirmed' : !view.removed) return;
    var api = B(), id = view.id, me = api.who(), owner = E.identity, context = api.writeContext ? api.writeContext() : null;
    E.removing[id] = view; unarm(); draw();
    api.ready().then(function () { return api.fromServer(api.docRef('functions', id)); }).then(function (sn) {
      if (!owned(owner)) throw { code: 'context' };
      if (!sn.exists()) throw new Error('This function is no longer available. Read the list again.');
      var before = sn.data();
      if (before.v !== view.v || !!before.removed !== !!view.removed || before.status !== view.status) throw new Error('This function changed. Read the latest copy before trying again.');
      var lock = workLock();
      if ((!P.fnOK() || api.who() !== me) && !(context && lock && lock.identity === owner)) throw new Error('Your access changed. The function has not been changed.');
      var f = clone(before), t = now(), what = removed ? 'Deleted from list' : 'Restored to cancelled list';
      f.removed = removed; f.status = 'cancelled'; f.od = ''; f.v = before.v + 1; f.upd = t; f.by = me;
      // Keep canAt unchanged: restoration must never enable cancellation Undo or reactivate service.
      f.chg = [{ at: t, by: me, what: what }].concat((before.chg || []).slice(0, 7));
      M.derive(f);
      f.effects = M.effects(f, id);
      var ops = [['set', api.docRef('functions', id), f], ['set', api.fs().doc(api.db(), 'kitchens', api.pin(), 'functions', id, 'hist', String(before.v)), { was: before, at: t, what: what }]];
      return api.W(ops, context).then(function () { return Object.assign({ id: id }, f); });
    }).then(function (f) {
      if (!owned(owner)) return;
      delete E.removing[id];
      if (Array.isArray(E.list)) E.list = E.list.filter(function (x) { return x.id !== id; }).concat([f]);
      // The saved draft was explicitly deleted. Other drafts and customer contact records stay untouched.
      if (removed) lsSet(draftKey(id), '');
      var kept = false, e = E.ed;
      if (e && e.id === id) {
        if (removed) { E.ed = null; if (active()) window.LK_APP.returnTo(E.back); }
        else if (e.d && e.saved) {
          flushPending();
          kept = dirty();
          if (kept) {
            // Restore can move the draft forward only if the booking still has its starting words.
            if (draftBase(e) === draftStatus(e) + bookingWords(f)) {
              var legacyContactV = e.legacyContactV;
              clearDraftBase(e); e.legacyContactV = legacyContactV; e.v = f.v;
            } else keepDraftBase(e);
            e.restored = true; e.review = false; e.savedAt = ''; e.msg = ''; e.shown = [];
            showSavedStatus(e, f); keep();
          } else takeSavedForm(e, f);
        }
      }
      toast(removed ? 'Deleted from the list. History is kept. Restore it from Deleted.' :
        'Restored to Cancelled. Review and confirm it before service.' + (kept ? ' Your changes are still in the form and have not been saved.' : ''));
      draw();
    }).catch(function (err) {
      if (!owned(owner)) return;
      delete E.removing[id];
      toast(err.code ? 'Not changed. Check your access and signal, then read the list again.' : err.message || 'Not changed. Read the list and try again.', false, true); draw();
    });
  }

  /* ---------- open a function in the form ---------- */
  function openNew(copyOf) {
    var kept = lsGet(draftKey('new')), e = null;
    if (kept && !copyOf) { try { e = JSON.parse(kept); if (!mine(e.identity)) e = null; } catch (x) { e = null; } }
    if (!e) {
      e = { id: newId(''), isNew: true, v: 0, status: 'draft', saved: null, savedC: null, d: blank() };
      if (copyOf) {
        // each round keeps its day after the event date (o), so the date picked next puts food after midnight on the next day
        e.d = clone(copyOf); e.d.date = ''; e.d.foodDate = ''; e.d.rounds.forEach(function (r) { r.o = M.isYmd(copyOf.date) && M.isYmd(r.d) ? daysTo(copyOf.date, r.d) : +r.o || 0; r.d = ''; }); e.d.kc = copyOf.kc; e.d.name = copyOf.name + ' (copy)';
        toast('Copied as a new draft. Pick its date, then confirm.');
      }
    }
    e.restored = !!kept && !copyOf;
    e.contactOpen = contactProblems(e.d).length > 0;
    // Duplicate takes the kept one's place (it asked first), so it has seen none
    if (e.restored) sawDraft(e, kept);
    E.ed = e; keep(); draw();
    focusF('name');
  }
  // fresh: Load theirs opens the saved booking, never a draft another tab still has there
  function openId(id, fresh) {
    var kept = fresh ? null : lsGet(draftKey(id)), api = B(), owner = E.identity, contactFromServer = false;
    var opening = E.ed = { id: id, loading: true }; draw();
    api.ready().then(function () {
      var fs = api.fs();
      var g = function (ref, contact) {
        return fs.getDocFromServer(ref).then(function (snap) {
          if (contact) contactFromServer = true;
          return snap;
        }, function () { return fs.getDoc(ref); });
      };
      return Promise.all([g(api.docRef('functions', id)), g(api.docRef('fncontact', id), true).catch(function () { return null; })]);
    }).then(function (r) {
      if (E.ed !== opening || !owned(owner)) return;
      if (!r[0].exists()) { E.ed = { id: id, missing: true }; draw(); return; }
      var f = M.derive(Object.assign({ id: id }, r[0].data())), snap = r[1], meta = snap && snap.metadata;
      var c = snap && snap.exists() ? snap.data() : {};
      // A failed server read can fall back to an empty copy. Only a current answer can verify an empty contact.
      var verified = meta ? meta.fromCache === false && !meta.hasPendingWrites : contactFromServer;
      var contactRead = !snap ? 'unavailable' : verified ? 'verified' : 'unverified';
      var e = { id: id, isNew: false, v: f.v, status: f.status, saved: f, savedC: c, contactRead: contactRead, d: fromDoc(f, c) };
      if (kept) {
        try {
          var k = JSON.parse(kept);
          if (k && k.d && mine(k.identity)) restoreDraft(e, k);
        } catch (x) {}
      }
      sawDraft(e, kept);
      e.contactOpen = contactRead !== 'verified' || e.legacyContactV != null || contactProblems(e.d).length > 0;
      E.ed = e; draw();
    }, function () { if (E.ed === opening && owned(owner)) { E.ed = { id: id, failed: true }; draw(); } });
  }
  function restoreDraft(e, kept) {
    if (Array.isArray(kept.contactEdits)) {
      // Restore only contact fields this manager changed. The rest belongs to the freshly loaded contact.
      CONTACT_FIELDS.forEach(function (k) { if (kept.contactEdits.indexOf(k) < 0) kept.d[k] = e.d[k]; });
    } else if (kept.v != null && (kept.v !== e.v || e.contactRead !== 'verified') && contactChanges(kept.d, e.savedC).length) {
      // An older local draft has no field intents. Keep its values and let the existing conflict check ask before replacing.
      e.legacyContactV = kept.v;
    }
    e.d = kept.d;
    if (e.d.mode === 'stag' && Array.isArray(e.d.rounds)) markHand(e.d);
    // Show the saved status even though the typed words and their starting copy still belong to the draft.
    // Keep the starting version when the booking changed or Cancel was done on a newer copy.
    // Another contact alone does not ask. A draft from before base was kept cannot say what changed,
    // so it asks about any newer version, and its base stays unknown (keep()).
    if (kept.v != null && kept.v !== e.v && (kept.statusConflict || kept.base !== baseOf(e.saved))) {
      e.v = kept.v; e.base = kept.base; e.baseChanges = kept.baseChanges; e.baseStatus = kept.status; e.statusConflict = kept.statusConflict;
    }
    e.restored = true;
  }
  function bookingWords(f) { return plain(fromDoc(f, {})); }
  function baseOf(f) { return f.status + bookingWords(f); }
  function draftBase(e) { return e.v === e.saved.v ? baseOf(e.saved) : e.base; }
  function draftStatus(e) { return e.baseStatus || e.status; }
  function keepDraftBase(e) {
    e.base = draftBase(e); e.baseChanges = draftChanges(e); e.baseStatus = draftStatus(e);
  }
  // Keep the author and time of the changes already in the draft's starting copy. The booking only prepends to its list.
  function draftChanges(e) {
    if (e.v !== e.saved.v) return e.baseChanges;
    return (e.saved.chg || []).map(function (c) { return [c.by, c.at]; });
  }
  function clearDraftBase(e) {
    e.base = undefined; e.baseChanges = undefined; e.baseStatus = undefined; e.statusConflict = false; e.legacyContactV = null;
  }
  /* The same function open in two tabs has one place for its draft (30 Dec 2026). seen is the draft this form last read
     or wrote there, as it was stored, and seenD the form's words at that time; neither is stored. The last words typed
     are the ones kept. A stored draft's typed is a stamp that only typing changes: a cancel, a status change or a refresh
     writes it again as it is, whatever else it carries. A tab with nothing new typed never writes over, and never
     removes, a draft that is not the one it has seen. A booking with nothing unsaved keeps no draft. */
  function slot(e) { return draftKey(e.isNew ? 'new' : e.id); }
  function sawDraft(e, raw) { e.seen = raw || null; e.seenD = JSON.stringify(e.d); }
  function wordsOf(raw) { try { return plain(JSON.parse(raw).d); } catch (x) { return ''; } }
  // a draft with no stamp (kept by an older book) goes by its words
  function typedOf(raw) { try { return JSON.parse(raw).typed || wordsOf(raw); } catch (x) { return ''; } }
  function sameDraft(a, b) { return typedOf(a) === typedOf(b) || wordsOf(a) === wordsOf(b); }
  function otherDraft(e) { var raw = lsGet(slot(e)); return !!raw && !sameDraft(raw, e.seen); }
  // where the words in this form are: the draft on the device can be another tab's newer one
  function keptWords(e) {
    return otherDraft(e) && dirty() ? 'Newer changes from another tab are kept on this device, not these. Keep this tab open.' : 'Your changes are kept on this device.';
  }
  function keep() {
    var e = E.ed;
    if (!e || !e.d || workLock() || !owned(E.identity) || E.turn !== turn()) return;
    if (otherDraft(e) && JSON.stringify(e.d) === e.seenD) return;
    // nothing unsaved (typed and taken back): kept, these words would come back over what another tab saves next
    if (!e.isNew && !dirty()) { forget(e); sawDraft(e, null); return; }
    var typed = e.seen && JSON.stringify(e.d) === e.seenD ? typedOf(e.seen) : now().toString(36) + Math.random().toString(36).slice(2, 8);
    var legacy = e.legacyContactV != null, raw = JSON.stringify({
      identity: E.identity, id: e.id, isNew: e.isNew, v: legacy ? e.legacyContactV : e.v,
      status: draftStatus(e), d: e.d, base: e.isNew ? undefined : draftBase(e),
      baseChanges: e.isNew || legacy ? undefined : draftChanges(e), statusConflict: e.statusConflict || undefined,
      saved: e.isNew ? null : undefined, contactEdits: legacy ? undefined : contactChanges(e.d, e.savedC), typed: typed
    });
    // the same draft is not written again: leaving a tab sends its box once more, just as the other tab may be typing
    if (raw !== e.seen || !lsGet(slot(e))) lsSet(slot(e), raw);
    sawDraft(e, raw);
  }
  // a new form keeps its empty draft, so an empty one left by another tab goes with the save too
  function forget(e) { if (!otherDraft(e) || e.isNew && keptNew() == null) lsSet(slot(e), ''); e.seen = null; }
  function showSavedStatus(e, saved) {
    e.saved = saved; e.status = saved.status; e.hist = null; e.conflict = null;
  }
  function takeSavedForm(e, saved) {
    if (!workLock() && owned(E.identity)) forget(e);
    E.pending = {}; e.d = fromDoc(saved, e.savedC); sawDraft(e, e.seen); e.v = saved.v;
    e.restored = false; e.savedAt = ''; e.review = false; e.msg = ''; e.shown = [];
    clearDraftBase(e); showSavedStatus(e, saved);
  }
  /* a new function typed on this device and not saved yet, by this person: its name ('' when it has none yet), or null.
     Opening New function keeps an empty one at once, so only something typed counts. Duplicate asks for a second tap
     before it takes the new draft's place (21 Dec 2026, docs/fn-next-options/brief.md). */
  function keptNew() {
    var kept = lsGet(draftKey('new')), k = null;
    try { k = kept ? JSON.parse(kept) : null; } catch (x) { k = null; }
    var d = k && k.d;
    if (!d || !mine(k.identity)) return null;
    var typed = ['name', 'date', 'startT', 'loc', 'guests', 'cname', 'phone', 'email', 'notes', 'kc'].some(function (f) { return String(d[f] || '').trim() !== ''; });
    if (!typed && !(Array.isArray(d.lines) && d.lines.length) && !dietTyped(d)) return null;
    return String(d.name || '').trim();
  }
  function dirty() {
    var e = E.ed; if (!e || !e.d) return false;
    // a new form: anything typed in it (28 Oct 2026: also the place, guests, times and the contact, since Save draft is
    // off until something is in it)
    if (e.isNew) { var n = e.d; return !!(['name', 'date', 'startT', 'loc', 'guests', 'cname', 'phone', 'email', 'kc', 'notes'].some(function (k) { return String(n[k] || '').trim(); }) || dietTyped(n) || n.lines.length || n.gu || n.st); }
    return plain(e.d) !== plain(fromDoc(e.saved, e.savedC)) || e.status !== e.saved.status;
  }
  function dietTyped(d) { var dd = dietOf(d); return M.NEEDS.some(function (n) { return String(dd[n[0]] == null ? '' : dd[n[0]]).trim() !== ''; }); }
  // the form as text without the set-by-hand markers, which are never saved; the dietary boxes as typed, trimmed, so an
  // older draft with no boxes and a form with all of them empty read the same
  function plain(d) { return JSON.stringify(d, function (k, v) { if (k === 'h') return undefined; if (k === 'diet') { var dd = dietOf({ diet: v }); return M.NEEDS.map(function (n) { return String(dd[n[0]] == null ? '' : dd[n[0]]).trim(); }).join(','); } return v; }); }

  /* ---------- the form ---------- */
  /* Dietary needs (the mix M, owner 21 Dec 2026): how many guests have each need, beside the notes, in M.NEEDS order.
     An empty box is not entered and the kitchen reads "not entered", never "none". */
  function dietHTML(d) {
    var dd = dietOf(d);
    return '<section class="set-block fe-diet"><span class="label" id="fe-diet-l">Dietary needs: how many guests</span>' +
      '<div class="fe-diet-g" role="group" aria-labelledby="fe-diet-l">' + M.NEEDS.map(function (n) {
        var k = 'dt_' + n[0], err = (E.ed.shown || []).some(function (x) { return x.k === k; }), w = n[1].charAt(0).toUpperCase() + n[1].slice(1);
        return '<label class="fe-diet-n" for="fe-' + k + '"><span>' + esc(w) + '</span><input id="fe-' + k + '" class="search' + (err ? ' fe-bad' : '') + '" data-ff="' + k + '" type="text" inputmode="numeric" ' +
          'autocomplete="off" maxlength="4" value="' + esc(dd[n[0]]) + '"' + (err ? ' aria-invalid="true" aria-describedby="fe-e-' + k + '"' : '') + '></label>' + fieldErr(k);
      }).join('') + '</div><span class="hint">Leave a need empty when nobody asked. Empty shows as "not entered", never "none".</span></section>';
  }
  function fieldErr(k) { var e = E.ed, p = (e.shown || []).filter(function (x) { return x.k === k; })[0]; return p ? '<span class="fe-err" id="fe-e-' + k + '">' + esc(p.t) + '</span>' : ''; }
  function inp(k, label, val, attrs, hint) {
    var err = (E.ed.shown || []).some(function (x) { return x.k === k; });
    return '<div class="field fe-f"><label class="label" for="fe-' + k + '">' + label + '</label><input id="fe-' + k + '" class="search" data-ff="' + k + '" value="' + esc(val) + '"' + (attrs || '') +
      (err ? ' aria-invalid="true" aria-describedby="fe-e-' + k + '"' : '') + '>' + (hint ? '<span class="hint">' + hint + '</span>' : '') + fieldErr(k) + '</div>';
  }
  // guests: a number, or ticked Not known yet (the box empties and waits until it is unticked)
  // the event start: a 24-hour time, or ticked TBC (the food times then wait too, unless one is typed)
  // a typed time box (18 Nov 2026): .fe-tsay reads the time back while it is typed where there is no list; once the box
  // is left, an unclear time asks Morning or evening? with a chip for each, and one it cannot read says so in red
  function tboxHTML(k, val, extra, err) {
    var r = readT(val), say = r.k === 'amb' || r.k === 'bad', list = k === 'startT' || k === 'foodT';
    return '<span class="fe-tcell"><input id="fe-' + k + '" class="search fe-time' + (r.k === 'amb' ? ' is-ask' : r.k === 'bad' ? ' is-bad' : '') + '" data-ff="' + k + '"' + TBOX +
      (list ? ' role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="fe-tl"' : '') + ' value="' + esc(val) + '"' + (extra || '') +
      (say || err ? ' aria-invalid="true" aria-describedby="fe-e-' + (say ? k : err) + '"' : ' aria-describedby="fe-ts-' + k + '"') + '>' +
      '<span class="fe-tsay" id="fe-ts-' + k + '" aria-live="polite"></span>' +
      (r.k === 'amb' ? '<span class="fe-tq" id="fe-e-' + k + '"><b>Morning or evening?</b><span class="fe-tamb">' + [[r.a, 'morning'], [r.p, 'evening']].map(function (c) { return '<button type="button" class="chip" data-fe="tpick" data-k="' + k + '" data-v="' + c[0] + '">' + c[0] + ' ' + c[1] + '</button>'; }).join('') + '</span></span>' : '') +
      (r.k === 'bad' ? '<span class="fe-err" id="fe-e-' + k + '">Cannot read "' + esc(String(val).trim()) + '". Type it like 1830.</span>' : '') + '</span>';
  }
  function startHTML(d) {
    var err = (E.ed.shown || []).some(function (x) { return x.k === 'start'; });
    return '<div class="field fe-f"><label class="label" for="fe-startT">Event start</label><div class="fe-gu">' + tboxHTML('startT', d.st ? '' : d.startT, d.st ? ' disabled' : '', err ? 'start' : '') +
      '<label class="a-check"><input type="checkbox" data-ff="st"' + (d.st ? ' checked' : '') + '> TBC</label></div>' +
      (d.st ? '<span class="hint">The kitchen sees "TBC" and the function shows all day. It can still be confirmed (all at once); fill the time in when it is known.</span>' : '') + fieldErr('start') + '</div>';
  }
  function guestsHTML(d) {
    var err = (E.ed.shown || []).some(function (x) { return x.k === 'guests'; });
    return '<div class="field fe-f"><label class="label" for="fe-guests">Guests</label><div class="fe-gu"><input id="fe-guests" class="search fe-num" data-ff="guests" type="number" inputmode="numeric" min="1" step="1" value="' + esc(d.gu ? '' : d.guests) + '"' + (d.gu ? ' disabled' : '') +
      (err ? ' aria-invalid="true" aria-describedby="fe-e-guests"' : '') + '><label class="a-check"><input type="checkbox" data-ff="gu"' + (d.gu ? ' checked' : '') + '> Not known yet</label></div>' +
      fieldErr('guests') + '</div>';
  }
  function addPlatter(v) { var e = E.ed; if (!e || !e.d) return; var d = e.d;
      var c = FN.catalogue().filter(function (x) { return x.rid === v; })[0]; if (!c || d.lines.length >= M.MAX_LINES) return;
      d.lines.push({ rid: c.rid, name: c.name, unit: c.unit, spec: c.spec, fp: c.fp, qty: '1', a: [] }); e.pq = '';
      retime(e); keep(); draw(); var q = E.root.querySelector('[data-ff="qty' + (d.lines.length - 1) + '"]'); if (q) { q.focus(); q.select(); } return;
  }
  function linesHTML(e) {
    var d = e.d, cat = FN.catalogue(), have = {}, q = (e.pq || '').trim().toLowerCase();
    d.lines.forEach(function (l) { have[l.rid] = 1; });
    var out = '<ul class="fe-lines">' + d.lines.map(function (l, i) {
      var r = FN.recipeOf(l.rid), now_ = cat.filter(function (c) { return c.rid === l.rid; })[0];
      var flag = !r ? '<span class="fe-flag">No longer in the book. Check with the head chef.</span>' : now_ && l.fp && now_.fp !== l.fp ? '<span class="fe-flag">Changed in the book since it was booked: ' + esc(now_.name) + '. Check it still suits.</span>' : '';
      return '<li class="fe-line"><div class="fe-ln"><b>' + esc(l.name) + '</b><small>' + esc(l.spec) + '</small>' + flag + '</div>' +
        '<div class="fe-lq"><label class="visually-hidden" for="fe-qty' + i + '">How many ' + esc(l.name) + '</label><input id="fe-qty' + i + '" class="search fe-num" type="number" inputmode="numeric" min="1" max="' + M.MAX_QTY + '" step="1" data-ff="qty' + i + '" value="' + esc(l.qty) + '"' + ((e.shown || []).some(function (x) { return x.k === 'qty' + i; }) ? ' aria-invalid="true"' : '') + '><span>' + esc(M.unitOf(l, +l.qty)) + '</span></div>' +
        '<button type="button" class="p-x' + (armed('rm' + i) ? ' lk-del' : '') + '" data-fe="rmline" data-i="' + i + '" aria-label="Take ' + esc(l.name) + ' off">' + (armed('rm' + i) ? 'Tap again' : 'Take off') + '</button>' + fieldErr('qty' + i) + '</li>';
    }).join('') + '</ul>';
    var left = cat.filter(function (c) { return !have[c.rid] && (!q || c.name.toLowerCase().indexOf(q) >= 0); });
    if (d.lines.length < M.MAX_LINES) {
      out += '<div class="fe-pick"><label class="label" for="fe-platter">Add a platter</label><select id="fe-platter" data-ff="pickline" aria-label="Add a platter"><option value="">Choose a platter</option>' + cat.filter(function (c) { return !have[c.rid]; }).map(function (c) { return '<option value="' + esc(c.rid) + '">' + esc(c.name) + '</option>'; }).join('') + '</select></div>';
    } else out += '<p class="hint">At most ' + M.MAX_LINES + ' kinds of platter on one function.</p>';
    return out + fieldErr('lines');
  }
  function gridHTML(e) {
    var d = e.d, n = d.rounds.length;
    if (!d.lines.length || !n) return '';
    var head = '<tr><th scope="col">Round</th>' + d.lines.map(function (l) { return '<th scope="col">' + esc(M.short(l.name)) + '</th>'; }).join('') + '<th scope="col">Total</th></tr>';
    var rows = d.rounds.map(function (r, ri) {
      var t = d.lines.reduce(function (s, l) { return s + (int(l.a[ri]) || 0); }, 0), nextDay = d.date && r.d && r.d !== d.date;
      return '<tr' + (t ? '' : ' class="is-empty"') + '><th scope="row"><div class="fe-rrow"><span class="fe-rn">' + (ri + 1) + '</span>' +
        '<label class="visually-hidden" for="fe-rt' + ri + '">Round ' + (ri + 1) + ' time</label>' + tboxHTML('rt' + ri, r.t) +
        (nextDay ? '<small class="fe-nd">' + esc(M.dayName(r.d)) + (r.d === M.addDays(d.date, 1) ? ' (next day)' : '') + '</small>' : '') +
        '<label class="visually-hidden" for="fe-rn' + ri + '">Round ' + (ri + 1) + ' note</label><input id="fe-rn' + ri + '" class="search fe-rnote" data-ff="rn' + ri + '" value="' + esc(r.note) + '" placeholder="Note (optional)" maxlength="80">' +
        (t ? '' : '<button type="button" class="p-x lk-del" data-fe="rmround" data-i="' + ri + '">Remove round</button>') + '</div></th>' +
        d.lines.map(function (l, li) { return '<td><label class="visually-hidden" for="fe-a' + li + '_' + ri + '">' + esc(M.short(l.name)) + ', round ' + (ri + 1) + '</label><input id="fe-a' + li + '_' + ri + '" class="search fe-num" type="number" inputmode="numeric" min="0" step="1" data-ff="a' + li + '_' + ri + '" value="' + esc(l.a[ri] == null ? 0 : l.a[ri]) + '"></td>'; }).join('') +
        '<td><b>' + t + '</b></td></tr>';
    }).join('');
    var foot = '<tr class="fn-tot"><th scope="row">Placed of booked</th>' + d.lines.map(function (l) {
      var placed = l.a.slice(0, n).reduce(function (s, x) { return s + (int(x) || 0); }, 0), q = int(l.qty) || 0;
      return '<td class="' + (placed === q ? 'is-ok' : 'is-bad') + '"><b>' + placed + ' of ' + q + '</b>' + (placed < q ? '<small>' + (q - placed) + ' to place</small>' : placed > q ? '<small>' + (placed - q) + ' too many</small>' : '') + '</td>';
    }).join('') + '<td></td></tr>';
    return '<div class="fn-tw"><table class="fn-table fe-grid"><caption class="visually-hidden">Platters in each round</caption><thead>' + head + '</thead><tbody>' + rows + foot + '</tbody></table></div>';
  }
  function serviceHTML(e) {
    var d = e.d, out = '<div class="seg fe-mode" role="radiogroup" aria-label="How the platters go out">' + [['all', 'All at once'], ['stag', 'Staggered']].map(function (m) {
      return '<button type="button" class="seg-b" role="radio" data-fe="mode" data-v="' + m[0] + '" aria-checked="' + (d.mode === m[0]) + '">' + m[1] + '</button>';
    }).join('') + '</div>';
    out += '<div class="fe-row2">' + inp('foodDate', d.mode === 'all' ? 'Food goes out on' : 'First round on', d.foodDate, ' type="date"') + '<div class="field fe-f"><label class="label" for="fe-foodT">' + (d.mode === 'all' ? 'Food goes out at' : 'First round at') + '</label>' + tboxHTML('foodT', d.foodT) + (d.foodSet ? '' : '<span class="hint">Same as the event start until you change it.</span>') + '</div></div>';
    if (d.mode === 'stag') {
      out += '<div class="fe-row2">' + inp('n', 'Rounds', d.n, ' type="number" inputmode="numeric" min="2" max="' + M.MAX_ROUNDS + '" step="1"') + inp('gap', 'Minutes between rounds', d.gap, ' type="number" inputmode="numeric" min="1" max="600" step="5"') + '</div>' + handHTML(d) +
        '<p class="hint">' + (d.custom ? 'Split by hand. Changing the rounds keeps your numbers; ' : 'Split evenly, earlier rounds first (5 over 3 is 2, 2, 1). Type in the grid to split by hand. ') + '<button type="button" class="linkish' + (armed('even') ? ' lk-del' : '') + '" data-fe="even">' + (armed('even') ? 'Tap again to split evenly' : 'Split evenly again') + '</button></p>' + gridHTML(e);
    } else if (d.lines.length) {
      out += '<p class="fe-allline">All at ' + esc(cleanT(d.foodT) ? d.foodT : 'a time to come') + ': ' + esc(d.lines.map(function (l) { return (int(l.qty) || 0) + ' ' + M.short(l.name); }).join(', ')) + '</p>';
    }
    var f = toDoc(e);
    if (f.start && f.first && f.first !== f.start) out += '<p class="hint">Event starts ' + esc(M.when(f.start, f.date)) + '; food from ' + esc(M.when(f.first, f.date)) + '. The kitchen sees both.</p>';
    return out + fieldErr('rounds') + fieldErr('gap');
  }
  // "Round 3 set by hand (19:15). Changing the first round, Rounds or the gap keeps it; Work the times out again"
  function handHTML(d) {
    var hs = handOf(d); if (!hs.length) return '';
    var one = hs.length === 1, g = one && gridAt(d, hs[0]);
    var names = and(hs.map(function (i) { return String(i + 1); })), times = and(hs.map(function (i) { return d.rounds[i].t || 'no time'; }));
    var go = one ? 'Tap again: round ' + names + (g ? ' goes to ' + M.kclock(g) : ' follows the gap') : 'Tap again: rounds ' + names + ' follow the gap';
    return '<p class="hint fe-hand">' + esc((one ? 'Round ' : 'Rounds ') + names + ' set by hand (' + times + '). Changing the first round, Rounds or the gap keeps ' + (one ? 'it' : 'them') + '; ') +
      '<button type="button" class="linkish' + (armed('regrid') ? ' lk-del' : '') + '" data-fe="regrid">' + esc(armed('regrid') ? go : 'Work the times out again') + '</button></p>';
  }
  function and(xs) { return xs.length < 2 ? xs.join('') : xs.slice(0, -1).join(', ') + ' and ' + xs[xs.length - 1]; }
  function liveHTML(e) {
    var f = toDoc(e), probs = check(e), tot = M.totalQty(f);
    return '<div class="fe-bar-t"><b>' + tot + ' ' + (tot === 1 ? 'platter' : 'platters') + '</b>' + (f.rounds.length ? ' · ' + (!f.first && !f.st ? (f.mode === 'all' ? 'time to come' : f.rounds.length + ' rounds, time to come') : f.mode === 'all' ? 'all at ' + esc(M.when(f.first, f.date)) : f.rounds.length + ' rounds from ' + esc(M.when(f.first, f.date))) : '') +
      (f.gu || f.guests ? ' · ' + M.guestsText(f) : '') + (probs.length ? ' · <span class="fe-bad">' + probs.length + ' to fix before confirming</span>' : e.status !== 'confirmed' ? ' · <span class="fe-good">Ready to confirm</span>' : '') + '</div>';
  }
  function reviewHTML(e) {
    var f = toDoc(e);
    f.id = e.id; f.kcBy = B().who(); f.kcAt = now(); f.by = B().who(); f.upd = now(); f.chg = [];
    return '<section class="set-block fe-review" aria-labelledby="fe-rv-h"><h3 id="fe-rv-h" tabindex="-1">Check before confirming</h3><p class="hint">This is what the kitchen will see. Confirming puts it in the band under the top bar from 00:00 on ' + esc(M.dayName(f.date)) + '.</p>' +
      // only what the kitchen sees: the sheet without its own buttons (an older js/functions.js ignores bare, so its
      // buttons are cut off from the button row on, 13 Nov 2026)
      FN.sheetHTML(f, false, true).replace(/<div class="btn-row(?: fn-acts)?">[\s\S]*$/, '') + msgHTML(e) +
      '<div class="btn-row"><button type="button" class="btn dark ink-busy-button" data-fe="confirm"' + (e.saving ? ' disabled aria-busy="true"' : '') + '>' + (e.saving ? inkLabel('Saving...') : e.status === 'cancelled' ? 'Put it back on' : 'Confirm function') + '</button><button type="button" class="btn" data-fe="print">Print function</button></div></section>';
  }
  function contactSummary(e) {
    if (e.contactRead === 'unavailable') return 'Contact unavailable';
    if (e.contactRead === 'unverified') return 'Contact not verified';
    if (e.legacyContactV != null) return 'Contact from older draft';
    var d = e.d;
    return d.cname.trim() || (d.phone || d.email ? 'Contact details entered' : 'No contact added');
  }
  function contactAction(e) {
    if (e.contactOpen) return 'Hide contact';
    return e.d.cname || e.d.phone || e.d.email || e.contactRead && e.contactRead !== 'verified' ? 'Edit contact' : 'Add contact';
  }
  function contactHTML(e) {
    var d = e.d;
    var note = e.contactRead === 'unavailable' ? 'The contact could not be read on this phone. It stays as it is unless you type a new one. Sign out and in again with your PIN to see it.' :
      e.contactRead === 'unverified' ? 'The saved contact has not been verified. Reopen the booking when you have a signal.' :
      e.legacyContactV != null ? 'These details are from the draft on this device. Check them before replacing the saved contact.' : '';
    return '<div class="fe-contact"><div class="fe-contact-row"><span><span class="label">Booking contact</span> <span class="fe-sum">' + esc(contactSummary(e)) + '</span></span>' +
      '<button type="button" class="btn" data-fe="contact" aria-expanded="' + !!e.contactOpen + '" aria-controls="fe-contact-fields">' + contactAction(e) + '</button></div>' +
      (note ? '<p class="hint fe-cmiss">' + esc(note) + '</p>' : '') + '<div id="fe-contact-fields"' + (e.contactOpen ? '' : ' hidden') + '>' +
      inp('cname', 'Contact name', d.cname, ' maxlength="80" autocomplete="off"') + '<div class="fe-row2">' + inp('phone', 'Phone (optional)', d.phone, ' type="tel" maxlength="30" autocomplete="off"') + inp('email', 'Email (optional)', d.email, ' type="email" maxlength="120" autocomplete="off"') + '</div></div></div>';
  }
  function editHTML() {
    var e = E.ed;
    if (e.loading) return loading('Opening the function...', 'chef', 3);
    if (e.missing) return '<section class="set-block"><h2 id="rtitle" tabindex="-1">Function not found</h2><p>It may have a different link.</p></section>';
    if (e.failed) return '<section class="set-block"><h2 id="rtitle" tabindex="-1">Could not open the function</h2><p>Check the signal and try again.</p><div class="btn-row"><button type="button" class="btn dark" data-fe="reopen">Try again</button></div></section>';
    var d = e.d, s = e.saved, st = e.status;
    if (s && s.removed) return '<div class="fe-head"><h2 id="rtitle" tabindex="-1">' + esc(s.name || 'Function') +
      '</h2><span class="fn-tag fn-t-off">Deleted</span></div><p>This function is removed from the list. Its booking and history are kept. Restoring it leaves it cancelled.</p>' +
      (dirty() ? '<p class="fe-note" role="status">Your changes were not saved' + (otherDraft(e) ? '. ' + keptWords(e) : ' and are kept on this device.') + '</p>' : '') +
      '<div class="btn-row">' + removeHTML(s) + '</div>' + histHTML(e);
    if (e.review) return '<div class="fe-head"><h2 id="rtitle" tabindex="-1">' + esc(d.name || 'New function') + '</h2></div>' + reviewHTML(e);
    var stTag = st === 'draft' ? '<span class="fn-tag">Draft: the kitchen does not see it</span>' : st === 'cancelled' ? '<span class="fn-tag fn-t-off">Cancelled</span>' : '<span class="fn-tag fn-t-ok">Confirmed: in the kitchen\'s band on the day</span>';
    var out = '<div class="fe-head"><h2 id="rtitle" tabindex="-1">' + esc(e.isNew ? 'New function' : (s.name || 'Function')) + '</h2><div class="btn-row">' + stTag + (e.savedAt && !dirty() ? '<span class="lk-stamp">Saved ' + esc(e.savedAt) + '</span>' : '') + '<button type="button" class="btn" data-fe="print"' + (e.saving ? ' disabled' : '') + '>Print function</button></div></div>' +
      (e.restored ? '<p class="fe-note">Changes not saved yet were kept on this device and are back in the form. <button type="button" class="linkish lk-del" data-fe="drop">' + (armed('drop') ? 'Tap again to drop them' : 'Drop them') + '</button></p>' : '') +
      (!e.isNew ? '<p class="hint">Last changed by ' + esc(FN.nameOf(s.by)) + ', ' + esc(stamp(s.upd)) + '. Version ' + s.v + '.</p>' : '') +
      // three plain wrappers, in the page's own order (head chef, 26 Nov 2026, docs/foh-layout-options/brief.md): from
      // 1150 px The function, the notes and the comment sit on the left and Platters and When they go out on the right;
      // below that the wrappers take no room (display: contents), so a phone and the tablet read as before
      '<div class="fe-body"><section class="set-block"><span class="label">The function</span>' + inp('name', 'Name or reference', d.name, ' maxlength="80" autocomplete="off" placeholder="Smith birthday"') +
      '<div class="fe-row2">' + inp('date', 'Date', d.date, ' type="date"') + startHTML(d) + '</div>' +
      '<div class="fe-row2">' + guestsHTML(d) + inp('loc', 'Room, area or table (optional)', d.loc, ' maxlength="60" list="fe-locs" autocomplete="off" aria-label="Room"') + '</div>' +
      '<datalist id="fe-locs">' + locs().map(function (l) { return '<option value="' + esc(l) + '">'; }).join('') + '</datalist>' + contactHTML(e) + '</section>' +
      '<div class="fe-out"><section class="set-block"><span class="label">Platters</span><span class="hint">Whole platters, as booked. Guests never change them.</span>' + linesHTML(e) + '</section>' +
      '<section class="set-block"><span class="label">When the platters go out</span>' + serviceHTML(e) + '</section></div>' +
      '<div class="fe-side">' + dietHTML(d) + '<section class="set-block"><span class="label">Service and dietary notes</span><label class="visually-hidden" for="fe-notes">Service and dietary notes</label><textarea id="fe-notes" class="search fe-ta" data-ff="notes" maxlength="1000" rows="3" placeholder="Two guests coeliac: keep their platter apart.">' + esc(d.notes) + '</textarea></section>' +
      '<section class="set-block fe-kcb"><span class="label">Kitchen comment</span><span class="hint">The kitchen reads this with your name and the time. No phone numbers or emails.</span>' +
      '<label class="visually-hidden" for="fe-kc">Kitchen comment</label><textarea id="fe-kc" class="search fe-ta" data-ff="kc" maxlength="2000" rows="4">' + esc(d.kc) + '</textarea>' +
      (s && s.kc ? '<span class="hint">Saved comment by ' + esc(FN.nameOf(s.kcBy)) + ', ' + esc(stamp(s.kcAt)) + '.</span>' : '') + '</section></div></div>' +
      // the bar holds the Save buttons, like the recipe editor's (the consistency sweep, step 3, head chef 20 Nov 2026): the
      // summary (#fe-live, drawn again while typing, so the buttons are never replaced under a finger), Saving... or the red
      // reason, a conflict, each right above the Save that was tapped, then Save. Duplicate, Cancel function and History
      // stay at the foot.
      '<div class="fe-bar sv-dock"><div class="fe-live" id="fe-live">' + liveHTML(e) + '</div>' + stateHTML(e) + conflictHTML(e) + saveRowHTML(e) + '</div>' +
      problemsHTML(e) + moreRowHTML(e) + (e.isNew ? '' : histHTML(e));
    return out;
  }
  function msgHTML(e) { return conflictHTML(e) + stateHTML(e); }
  function conflictHTML(e) {
    var out = '';
    if (e.conflict) {
      var c = e.conflict;
      var stays = c.doc && (c.doc.status === 'draft' ? 'as a draft' : c.doc.status);
      var words = c.status ? '<b>' + esc(c.status) + '</b> Your changes are not saved yet. ' + esc(c.details || 'Keep mine saves your changes and keeps the function ' + stays + '.')
        : c.self
        ? '<b>This function changed after you opened it.</b> The last save was by you, ' + esc(stamp(c.when)) + ', version ' + c.v + '. Saving now would put your copy over the newer one.' + (c.also ? ' ' + esc(c.also) + ' also changed it.' : '')
        : '<b>Someone else saved this function</b> (' + esc(c.who || 'another device') + ', ' + esc(stamp(c.when)) + ', version ' + c.v + ') after you opened it. Saving now would put your copy over theirs.';
      out += '<div class="fe-conflict" role="alert"><p>' + words + '</p>' +
        '<div class="btn-row"><button type="button" class="btn' + (armed('theirs') ? ' lk-del' : '') + '" data-fe="theirs">' + (armed('theirs') ? 'Tap again: your changes go' : 'Load theirs (yours here go)') + '</button><button type="button" class="btn dark" data-fe="mine">Keep mine and save over theirs</button></div></div>';
    }
    return out;
  }
  // Saving..., the waiting line, or the red reason a save failed
  function stateHTML(e) {
    var out = '';
    if (e.saving) out += '<p class="fe-saving" role="status">' + esc(e.saving) + '</p>';
    if (e.msg) out += '<p class="p-err" role="alert">' + esc(e.msg) + '</p>';
    return out;
  }
  function problemsHTML(e) {
    if (!e.shown || !e.shown.length) return '';
    return '<div class="fe-probs" role="alert"><b>Before it can be confirmed:</b><ul>' + e.shown.map(function (p) { return '<li><button type="button" class="linkish" data-fe="goto" data-v="' + esc(p.k) + '">' + esc(p.t) + '</button></li>'; }).join('') + '</ul></div>';
  }
  // the Save buttons, in the bar
  function saveRowHTML(e) {
    var st = e.status, dis = e.saving || E.removing[e.id] || FN.statusBusy(e.id) ? ' disabled' : '', b = [];
    // Save draft and Save changes are off with nothing to save (saveSync() keeps them in step while typing)
    var sdis = e.saving ? ' disabled aria-busy="true"' : dis || (!canSave() ? ' disabled' : '');
    var again = e.saveFailed && !e.saving ? 'Try again' : '';
    if (st === 'draft') { b.push('<button type="button" class="btn dark" data-fe="review"' + dis + '>Check and confirm</button>'); b.push('<button type="button" class="btn ink-busy-button" data-fe="save"' + sdis + '>' + (e.saving ? inkLabel('Saving...') : again || 'Save draft') + '</button>'); }
    else if (st === 'confirmed') b.push('<button type="button" class="btn dark ink-busy-button" data-fe="save"' + sdis + '>' + (e.saving ? inkLabel('Saving...') : again || 'Save changes') + '</button>');
    else {
      b.push('<button type="button" class="btn dark" data-fe="review"' + dis + '>Put it back on</button>');
      b.push('<button type="button" class="btn ink-busy-button" data-fe="save"' + sdis + '>' + (e.saving ? inkLabel('Saving...') : again || 'Save changes') + '</button>');
    }
    return '<div class="btn-row fe-btns">' + b.join('') + '</div>';
  }
  // the rest, at the foot of the form: Duplicate, Cancel function or Delete, Drop my changes
  function moreRowHTML(e) {
    var more = [];
    if (!e.isNew) {
      var kn = armed('dup') ? keptNew() : null;
      more.push('<button type="button" class="btn' + (kn != null ? ' lk-del' : '') + '" data-fe="dup">' + (kn != null ? 'Tap again: the new function ' + (kn ? esc('"' + kn + '" ') : '') + 'not saved yet goes' : 'Duplicate') + '</button>');
    }
    if (!e.isNew && e.saved) { more.push(FN.statusHTML(e.saved, 'fe')); more.push(removeHTML(e.saved, true)); }
    if (dirty()) more.push('<button type="button" class="btn lk-del" data-fe="drop">' + (armed('drop') ? 'Tap again to drop your changes' : 'Drop my changes') + '</button>');
    return more.length ? '<div class="btn-row">' + more.join('') + '</div>' : '';
  }
  function histHTML(e) {
    var h = e.hist;
    if (!h) return '<section class="set-block"><span class="label">History</span><div class="btn-row"><button type="button" class="btn" data-fe="hist">Show every change</button></div></section>';
    if (h === 'loading') return '<section class="set-block"><span class="label">History</span>' + loading('Loading...', 'chef', 2) + '</section>';
    if (h === 'error') return '<section class="set-block"><span class="label">History</span><p class="p-err">Could not load the history.</p></section>';
    var rows = [{ v: e.saved.v, by: e.saved.by, at: e.saved.upd, what: ((e.saved.chg || [])[0] || {}).what || '' }].concat(h);
    return '<section class="set-block"><span class="label">History</span><ul class="fn-chg">' + rows.map(function (x) { return '<li><span>Version ' + x.v + ', ' + esc(stamp(x.at)) + ', ' + esc(FN.nameOf(x.by)) + '</span> ' + esc(x.what || (x.v === 1 ? 'Started' : '')) + '</li>'; }).join('') + '</ul></section>';
  }
  function locs() { var s = {}; (Array.isArray(E.list) ? E.list : FN.list()).forEach(function (f) { if (f.loc) s[f.loc] = 1; }); return Object.keys(s).sort(); }
  function loadHist() {
    var e = E.ed, api = B(); e.hist = 'loading'; draw();
    api.ready().then(function () { var fs = api.fs(); return fs.getDocs(fs.collection(api.db(), 'kitchens', api.pin(), 'functions', e.id, 'hist')); }).then(function (sn) {
      if (E.ed !== e) return;
      // each record is the version before a save: who made that version and what the next save changed
      e.hist = sn.docs.map(function (x) { var r = x.data(), w = r.was || {}; return { v: w.v || +x.id, by: w.by, at: w.upd, what: ((w.chg || [])[0] || {}).what || '' }; }).sort(function (a, b) { return b.v - a.v; });
      draw();
    }, function () { if (E.ed === e) { e.hist = 'error'; draw(); } });
  }

  /* ---------- saving ---------- */
  function historyAfterDraft(e, server, expected) {
    if (e.isNew || !server || expected !== e.v || server.v <= expected) return [];
    var base = draftChanges(e);
    if (!Array.isArray(base)) return [];
    // An entry missing from the starting copy was added later. Do not compare clocks from different devices.
    return (server.chg || []).filter(function (c) {
      return !base.some(function (b) { return b[0] === c.by && b[1] === c.at; });
    });
  }
  function changedDetails(c) {
    return !!c.what && !/^(Cancelled|Confirmed|Back on|Back to draft|New function|Cancellation undone|Deleted from list|Restored to cancelled list)$/.test(c.what);
  }
  function statusConflictWords(e, f, me) {
    if (!f) return '';
    var words = {
      cancelled: { history: /^(Cancelled|Deleted from list|Restored to cancelled list)(;|$)/, did: 'cancelled this function', who: f.canBy, at: f.canAt },
      confirmed: { history: /^(Confirmed|Back on|Cancellation undone)(;|$)/, did: 'confirmed this function', who: f.confBy, at: f.confAt },
      draft: { history: /^(Back to draft|New function)(;|$)/, did: 'moved this function back to draft' }
    }[f.status];
    if (!words) return '';
    var change = (f.chg || []).find(function (c) { return words.history.test(c.what); });
    var action = change && change.what.split(';')[0];
    var removal = action === 'Deleted from list' ? 'deleted this function' :
      action === 'Restored to cancelled list' ? 'restored this function to the cancelled list' : '';
    // After the editor's own Undo, keep the usual self-save warning if their open form already shows that status.
    var ownUndo = me && f.by === me && action === 'Cancellation undone';
    if (f.status === e.status && (f.status === draftStatus(e) || ownUndo)) {
      if (!removal) return '';
      var base = draftChanges(e);
      if (Array.isArray(base) ? base.some(function (b) { return b[0] === change.by && b[1] === change.at; }) : change !== f.chg[0]) return '';
    }
    var by = change ? change.by : words.who, at = change ? change.at : words.at;
    if (!at) return 'This function is now ' + (f.status === 'draft' ? 'a draft' : f.status) + '. The last save was by ' + FN.nameOf(f.by) + (f.upd ? ', ' + stamp(f.upd) : '') + '.';
    var when = M.kclock(at);
    if (M.kday(at) !== today()) when += ' on ' + M.dayName(M.kday(at));
    var name = by == null ? 'Someone' : me && by === me ? 'You' : FN.nameOf(by);
    return name + ' ' + (removal || words.did) + ' at ' + when + '.';
  }
  function showProblems(e, probs, message) {
    e.shown = probs; e.review = false;
    if (message) e.msg = message;
    if (active()) { draw(); goto(probs[0].k); }
  }
  function save(kind, keepingMine) {
    var e = E.ed;
    if (!e || e.saving || E.removing[e.id] || (e.saved && e.saved.removed)) return;
    // nothing changed: Save is off, and a button left on by an older page saves nothing either (a new version for
    // nothing, or an empty draft). Confirm and Put it back on change the status, so they still save.
    flushPending();
    if (kind === 'save' && !dirty()) { draw(); return; }
    e.msg = ''; e.saveFailed = false; keep();
    if (!P.fnOK()) { e.msg = 'Not saved: you are not ticked for Functions any more. ' + keptWords(e); draw(); return; }
    var probs = kind === 'confirm' ? check({ d: e.d, status: 'confirmed' })
      : guestProblems(e.d).concat(dietProblems(e.d), timeProblems(e.d), contactProblems(e.d));
    var confirmedNow = 'Not saved. This function is confirmed now. Fix these first.';
    if (probs.length) { showProblems(e, probs, keepingMine && e.status === 'confirmed' ? confirmedNow : ''); return; }
    var api = B(), id = e.id, me = api.who(), owner = E.identity, submitted = clone(e.d), context = api.writeContext ? api.writeContext() : null;
    var contactSubmitted = false;
    e.saving = 'Saving...'; e.shown = []; draw();
    var slow = setTimeout(function () { if (E.ed === e && e.saving) { e.saving = 'Waiting for the signal. ' + keptWords(e); draw(); } }, 5000);
    api.ready().then(function () {
      var fs = api.fs();
      return (api.fromServer ? api.fromServer(api.docRef('functions', id)) : fs.getDocFromServer(api.docRef('functions', id))).then(function (sn) { return sn.exists() ? Object.assign({ id: id }, sn.data()) : null; }, function () { return 'offline'; });
    }).then(function (server) {
      if (E.ed !== e || !owned(owner)) return null;
      var lock = workLock();
      if (!P.fnOK() && !(context && lock && lock.identity === owner)) throw { code: 'permission-denied' };
      if (server && server.removed) {
        clearTimeout(slow);
        e.saving = '';
        flushPending();
        if (dirty()) {
          keepDraftBase(e); e.statusConflict = true; e.review = false;
          showSavedStatus(e, server); keep();
        } else takeSavedForm(e, server);
        draw(); return null;
      }
      if (server === null && !e.isNew) {
        clearTimeout(slow); e.saving = ''; e.conflict = null;
        e.msg = 'This function is no longer available. ' + keptWords(e);
        draw(); return null;
      }
      var sv = server === 'offline' ? e.v : (server ? server.v : 0);
      if (e.legacyContactV != null && (server === 'offline' || e.contactRead !== 'verified')) {
        clearTimeout(slow); e.saving = '';
        e.msg = 'Not saved. Reopen the booking with a signal to check the contact from your older draft.';
        draw(); return null;
      }
      var expected = e.legacyContactV != null ? e.legacyContactV : e.v;
      if (server !== 'offline' && sv !== expected) {
        clearTimeout(slow); e.saving = '';
        var self = !!(me && server && server.by === me);
        var status = statusConflictWords(e, server, me), history = historyAfterDraft(e, server, expected);
        var recent = status ? history.filter(changedDetails) : history;
        var other = self && recent.find(function (c) { return c.by && c.by !== me && api.nameOf(c.by); });
        var also = other ? api.nameOf(other.by) : '', details = '';
        if (status && !e.isNew) {
          var start = draftBase(e);
          if (start !== draftStatus(e) + bookingWords(server)) {
            var last = recent[0], name = start && (self ? also : last && api.nameOf(last.by));
            details = name ? name + ' also changed the details. Keep mine puts your copy over theirs.' :
              'The details changed too. Keep mine puts your copy over them.';
          }
        }
        e.conflict = { v: sv, who: server ? FN.nameOf(server.by) : '', when: server && server.upd, doc: server,
          self: self, also: also, status: status, details: details };
        draw(); return null;
      }
      var prev = server === 'offline' ? e.saved : server, t = now();
      // The ordinary Save, including Keep mine, only saves the words. Validate against the status being written.
      var next = kind === 'confirm' ? 'confirmed' : kind === 'cancel' ? 'cancelled' : prev ? prev.status : 'draft';
      if (kind === 'save' && next === 'confirmed') {
        var needs = check({ d: submitted, status: next });
        if (needs.length) { clearTimeout(slow); e.saving = ''; showProblems(e, needs, keepingMine ? confirmedNow : ''); return null; }
      }
      var f = toDoc({ d: submitted, status: next });
      f.v = sv + 1; f.upd = t;
      f.cBy = prev ? prev.cBy || '' : me; f.cAt = prev ? prev.cAt || 0 : t;
      if (prev && prev.confAt) { f.confBy = prev.confBy || ''; f.confAt = prev.confAt; }
      if (next === 'confirmed' && !(prev && prev.status === 'confirmed')) { f.confBy = me; f.confAt = t; }
      if (next === 'cancelled') {
        if (prev && prev.status === 'cancelled') {
          if (prev.canBy != null) f.canBy = prev.canBy;
          if (prev.canAt != null) f.canAt = prev.canAt;
        } else { f.canBy = me; f.canAt = t; }
      }
      // the kitchen's Clear for everyone stays as it is: the rules refuse a save that drops or changes it (9 Dec 2026)
      if (prev && prev.seen) f.seen = prev.seen;
      // the kitchen comment keeps its own author: only a change to it says who and when
      if (prev && (prev.kc || '') === f.kc) { f.kcBy = prev.kcBy || ''; f.kcAt = prev.kcAt || 0; } else { f.kcBy = f.kc ? me : ''; f.kcAt = f.kc ? t : 0; if (!f.kc) f.kcBy = me; }
      // a confirmed function moved to another time: the kitchen gets a notice in the old window, and counts it once
      f.was = {};
      if (prev && prev.status === 'confirmed' && next === 'confirmed' && (prev.from !== f.from || prev.until !== f.until) && prev.date !== f.date) f.was = { date: prev.date, start: prev.start, first: prev.first, from: prev.from, until: prev.until };
      else if (prev && prev.was && prev.was.until && next === 'confirmed' && prev.date !== prev.was.date) f.was = prev.was;
      M.derive(f);
      // the order day: kept while the date stays, worked out again when it moves. A function confirmed before ordering
      // came in (no od) and not moved gets none, so nothing old is ordered twice.
      if (f.status === 'confirmed' && M.isYmd(f.date)) f.od = prev && prev.status === 'confirmed' && prev.date === f.date ? (prev.od || '') : M.orderOn(f.date, today());
      else f.od = '';
      f.effects = M.effects(f, id);
      var stockOps = FN.orderOps(api, prev, f, id, t);
      // Use the same stock revision as the dated reminder, including when quantities change back to an earlier order.
      if (f.od && stockOps.length) f.stockAt = t;
      else if (prev && (prev.stockAt || prev.canAt)) f.stockAt = Math.max(prev.stockAt || 0, prev.canAt || 0);
      var what = M.changes(prev && prev.status ? prev : null, f).join('; ').slice(0, 300);
      f.chg = (prev && prev.chg || []).slice(0, 7);
      if (what && (f.status !== 'draft' || (prev && prev.status !== 'draft'))) f.chg.unshift({ at: t, by: me, what: what });
      var ops = [['set', api.docRef('functions', id), f]];
      if (prev && prev.v) {
        var was = clone(prev); delete was.id;
        ops.push(['set', api.fs().doc(api.db(), 'kitchens', api.pin(), 'functions', id, 'hist', String(prev.v)), { was: was, at: t, what: what }]);
      }
      // the contact is written only when it changed (22 Oct 2026, review S9), so a phone that could not read it never
      // saves blanks over it
      var con = { cname: submitted.cname.trim().slice(0, 80), phone: submitted.phone.trim().slice(0, 30), email: submitted.email.trim().slice(0, 120) }, conWas = e.savedC || {};
      contactSubmitted = contactChanges(con, conWas).length > 0;
      if (contactSubmitted) ops.push(['set', api.docRef('fncontact', id), Object.assign(con, { upd: t })]);
      return api.W(ops.concat(FN.prepOps(api, prev, f, id, t), stockOps), context).then(function () { return f; });
    }).then(function (f) {
      clearTimeout(slow);
      if (!f || E.ed !== e || !owned(owner)) return;
      flushPending();
      var changed = JSON.stringify(e.d) !== JSON.stringify(submitted);
      f.id = id; if (me) f.by = me;
      var wasNew = e.isNew;
      forget(e);
      e.isNew = false; e.v = f.v; e.status = f.status; e.saved = f; e.savedC = { cname: submitted.cname.trim(), phone: submitted.phone.trim(), email: submitted.email.trim() };
      if (!changed) { e.d = fromDoc(f, e.savedC); sawDraft(e, null); }
      if (wasNew || contactSubmitted) e.contactRead = 'verified';
      clearDraftBase(e);
      e.saving = ''; e.conflict = null; e.review = false; e.restored = false; e.hist = null;
      // the page goes back to its top, as before: the stamp beside the status says the save went through (5 Nov 2026)
      e.savedAt = M.kclock(f.upd);
      if (Array.isArray(E.list)) { E.list = E.list.filter(function (x) { return x.id !== id; }).concat([f]); }
      toast(kind === 'confirm' ? 'Confirmed. The kitchen sees it on the day.' : kind === 'cancel' ? 'Cancelled. The kitchen is told.' :
        f.status === 'confirmed' ? 'Saved. The kitchen sees the change now.' : f.status === 'cancelled' ?
          'Changes saved. The function is still cancelled.' : 'Draft saved. The kitchen does not see it yet.', true);
      if (wasNew) e.canonical = true;
      if (changed) keep();
      if (active()) { canonical(); draw(); var h = E.root.querySelector('#rtitle'); if (h) h.focus({ preventScroll: true }); window.scrollTo(0, 0); }
    }).catch(function (err) {
      clearTimeout(slow); if (E.ed !== e || !owned(owner)) return; e.saving = ''; e.saveFailed = true;
      var code = err && err.code;
      e.msg = code === 'permission-denied' ? 'Not saved: the book refused it. You may not be ticked for Functions any more, or someone saved it just now. ' + keptWords(e) : 'Not saved. Check the signal and try again. ' + keptWords(e);
      if (E.ed === e) draw();
    });
  }
  function goto(k) {
    if (CONTACT_FIELDS.indexOf(k) >= 0 && E.ed && !E.ed.contactOpen) { E.ed.contactOpen = true; draw(); }
    var el = E.root && (E.root.querySelector('[data-ff="' + k + '"]') || E.root.querySelector('#fe-e-' + k));
    if (!el && /^alloc\d+$/.test(k)) el = E.root.querySelector('[data-ff^="a' + k.slice(5) + '_"]');
    if (!el && /^round\d+$/.test(k)) el = E.root.querySelector('[data-ff="rt' + k.slice(5) + '"]');
    if (!el && (k === 'lines' || k === 'rounds')) el = E.root.querySelector(k === 'lines' ? '#fe-pq' : '[data-fe="mode"]');
    if (!el) return;
    el.scrollIntoView({ block: 'center' }); if (el.focus) el.focus({ preventScroll: true });
  }

  /* ---------- drawing and events ---------- */
  function draw() {
    if (!active() || E.drawing) return;
    E.drawing = true;
    try { drawNow(); } finally { E.drawing = false; }
    feBarWatch();
  }
  /* The slip after a save sits above the bar (the consistency sweep, step 3, 20 Nov 2026): the bar now holds Save and
     its height follows its words and the fonts, so the slip's lift (--toast-lift in css/app.css) reads the bar's own
     height from --fe-bar-h, kept right by a ResizeObserver, instead of a fixed guess. */
  var feBarObs = null, feBarEl = null;
  function feBarSize() { var h = feBarEl && feBarEl.isConnected ? feBarEl.offsetHeight : 0; if (h) document.documentElement.style.setProperty('--fe-bar-h', h + 'px'); else document.documentElement.style.removeProperty('--fe-bar-h'); }
  function feBarWatch() {
    var bar = E.root && E.root.querySelector('.fe-bar');
    if (bar === feBarEl) { feBarSize(); return; }
    if (feBarObs) feBarObs.disconnect();
    feBarEl = bar;
    if (bar && window.ResizeObserver) { feBarObs = new ResizeObserver(feBarSize); feBarObs.observe(bar); }
    feBarSize();
  }
  function drawNow() {
    var a = document.activeElement, k = a && E.root.contains(a) && a.getAttribute('data-ff'), ss = k && a.selectionStart, se = k && a.selectionEnd;
    // a morning or evening chip keeps the focus through a redraw too (a late change from the box redraws once more)
    var tp = !k && a && E.root.contains(a) && a.getAttribute('data-fe') === 'tpick' ? '[data-fe="tpick"][data-k="' + a.getAttribute('data-k') + '"][data-v="' + a.getAttribute('data-v') + '"]' : '';
    var html = E.sub.length ? (E.ed ? editHTML() : '') : listHTML();
    E.root.innerHTML = '<div class="fe-wrap">' + html + '</div>';
    window.dispatchEvent(new Event('lk-nav'));
    var tlWas = TL.k; TL.k = ''; TL.cur = -1;
    if (tp) { var c = E.root.querySelector(tp); if (c) c.focus({ preventScroll: true }); }
    if (k) { var el = E.root.querySelector('[data-ff="' + k + '"]'); if (el) { el.focus({ preventScroll: true }); try { if (ss != null) el.setSelectionRange(ss, se); } catch (x) {} if (tlWas === k && document.activeElement === el && tlWanted(el)) tlShow(el); } }
  }
  function live() { var el = E.root && E.root.querySelector('#fe-live'); if (el && E.ed && E.ed.d) el.innerHTML = liveHTML(E.ed); }
  function setField(k, v, structural, quiet, late) {
    if (k === 'q') { E.q = v; draw(); return; }
    var e = E.ed; if (!e || !e.d) return;
    var d = e.d, m;
    if (k === 'pq') { e.pq = v; draw(); return; }
    if (k === 'startT' || k === 'foodT' || /^rt\d+$/.test(k)) { var rd = readT(v); v = rd.k === 'ok' ? rd.t : String(v == null ? '' : v).trim(); }
    // rounds that have times (worked out or typed by hand) move with the date, each by the same days, so a round typed
    // as 20:00 stays 20:00. Only rounds with no times yet are worked out again from the start (13 Nov 2026).
    if (k === 'date') { var timed = d.rounds.some(function (r) { return cleanT(r.t); }); moveDate(e, v); if (!d.foodSet && !timed) retime(e); else if (d.mode === 'stag') realloc(e); }
    else if (k === 'startT') { d.startT = v; if (!d.foodSet) retime(e); }
    else if (k === 'foodDate' || k === 'foodT') { d[k] = v; d.foodSet = true; retime(e); }
    else if (k === 'n' || k === 'gap') { d[k] = v; if (structural) retime(e); }
    else if ((m = /^qty(\d+)$/.exec(k))) { d.lines[+m[1]].qty = v; if (structural || d.mode === 'all') { if (d.mode === 'all') retime(e); else realloc(e); } }
    else if ((m = /^a(\d+)_(\d+)$/.exec(k))) { d.lines[+m[1]].a[+m[2]] = v; d.custom = true; }
    else if ((m = /^rt(\d+)$/.exec(k))) { d.rounds[+m[1]].t = v; if (+m[1] === 0) { d.foodT = v; d.foodSet = true; } else if (offGrid(d, +m[1])) d.rounds[+m[1]].h = true; else delete d.rounds[+m[1]].h; }
    else if ((m = /^rn(\d+)$/.exec(k))) { d.rounds[+m[1]].note = v; }
    else if (k === 'st') { d.st = !!v; if (v) d.startT = ''; retime(e); }
    else if (k === 'gu') { d.gu = !!v; if (v) d.guests = ''; }
    else if ((m = /^dt_([a-z]+)$/.exec(k)) && M.NEEDS.some(function (n) { return n[0] === m[1]; })) { d.diet = dietOf(d); d.diet[m[1]] = String(v == null ? '' : v).slice(0, 5); }
    else if (k in d) d[k] = v;
    if (CONTACT_FIELDS.indexOf(k) >= 0 && E.root) {
      var summary = E.root.querySelector('.fe-contact .fe-sum');
      if (summary) summary.textContent = contactSummary(e);
    }
    if (e.shown && e.shown.length) e.shown = check({ d: d, status: 'confirmed' }).filter(function (p) { return e.shown.some(function (s) { return s.k === p.k; }); });
    // typed before another tab kept its words, and only taken now: not newer than those
    if (late && otherDraft(e) && !sameDraft(lsGet(slot(e)), E.pendAt)) e.seenD = JSON.stringify(d);
    keep();
    if (!quiet) { if (structural) draw(); else { live(); saveSync(); } }
  }
  // something to save: a change, or a date or time typed and not taken yet (it is taken when the box is left or Save
  // is tapped, flushPending())
  function pendingDirty() {
    var e = E.ed;
    if (!e || !e.d) return false;
    return Object.keys(E.pending).some(function (k) {
      var round = /^rt(\d+)$/.exec(k), current = round ? (e.d.rounds[+round[1]] || {}).t : e.d[k];
      return String(E.pending[k]) !== String(current == null ? '' : current);
    });
  }
  function canSave() { return dirty() || pendingDirty(); }
  // typing draws only the live part: Save draft or Save changes follows here
  function saveSync() {
    var e = E.ed, b = E.root && E.root.querySelector('[data-fe="save"]');
    if (b && e && e.d) b.disabled = !!(e.saving || E.removing[e.id] || FN.statusBusy(e.id)) || !canSave();
    var st = E.root && E.root.querySelector('.fe-head .lk-stamp'); if (st && e && dirty()) st.remove();
  }
  function onInput(ev) {
    if (!E.root || !E.root.contains(ev.target)) return;
    var k = ev.target.getAttribute('data-ff'); if (!k) return;
    // a box that loses focus while the page redraws sends its change late: take it once the redraw is done
    if (ev.target.type === 'checkbox') { if (ev.type === 'change') setField(k, ev.target.checked, true); return; }
    var late = k in E.pending;
    if (E.drawing) { var v = ev.target.value, editor = E.ed, owner = E.identity; setTimeout(function () { if (E.ed === editor && owned(owner)) setField(k, v, true, false, late); }, 0); return; }
    // what changes the page's shape waits for the change event (so typing "12" does not redraw at "1")
    var shape = /^(date|startT|foodDate|foodT|n|gap|qty\d+|a\d+_\d+|rt\d+)$/.test(k);
    if (ev.type === 'input' && shape) { if (/^(a\d+_\d+|qty\d+)$/.test(k)) { setField(k, ev.target.value, false); } else { E.pending[k] = ev.target.value; if (E.ed && E.ed.d) E.pendAt = lsGet(slot(E.ed)); saveSync(); if (/^(startT|foodT|rt\d+)$/.test(k)) tTyping(ev.target); } return; }
    delete E.pending[k];
    setField(k, ev.target.value, ev.type === 'change' && shape, false, late);
  }
  // the device's sign-in is about to change (js/prep.js): a date or time still in its box is taken. Rounds and Minutes
  // between rounds stay as they were until their box is left
  function take() {
    Object.keys(E.pending).forEach(function (k) {
      if (!/^(date|startT|foodDate|foodT|rt\d+)$/.test(k)) return;
      var v = E.pending[k]; delete E.pending[k]; setField(k, v, true, true, true);
    });
  }
  // Browser Back can leave a date or time box before its change event. Keep that last entry too.
  function flushPending() {
    var pending = E.pending; E.pending = {};
    Object.keys(pending).forEach(function (k) { setField(k, pending[k], true, true, true); });
  }
  /* ---------- the time list (head chef, 18 Nov 2026): on a laptop, Event start and First round at show a list of times
     every 15 minutes under the box while it has focus, narrowed by what is typed ("18" opens at 18:00, "630" leaves
     06:30 and 18:30). Typing still works on its own and odd minutes are typed. A phone, a tablet and the round boxes say
     the time back under the box instead (the list would sit under a phone's keyboard, and the round grid scrolls). The
     list is drawn into the box's own cell, and again after a redraw only while that box still has focus. ---------- */
  var TL = { k: '', cur: -1, hold: '' };   // hold: a box given its focus back after a pick opens no list
  var QUARTERS = []; for (var tq = 0; tq < 96; tq++) QUARTERS.push(p2(Math.floor(tq / 4)) + ':' + p2(tq % 4 * 15));
  function tlWanted(el) {
    var k = el && el.getAttribute && el.getAttribute('data-ff');
    return (k === 'startT' || k === 'foodT') && !el.disabled && !!window.matchMedia && window.matchMedia('(min-width: 768px) and (pointer: fine)').matches;
  }
  function tlBox(k) { return E.root && E.root.querySelector('[data-ff="' + k + '"]'); }
  function tlClose() {
    var o = document.getElementById('fe-tl'); if (o) o.remove();
    var b = TL.k && tlBox(TL.k); if (b) { b.setAttribute('aria-expanded', 'false'); b.removeAttribute('aria-activedescendant'); }
    TL.k = ''; TL.cur = -1;
  }
  function tsay(el) {
    var s = document.getElementById('fe-ts-' + el.getAttribute('data-ff')); if (!s) return;
    var v = el.value.trim(), r = readT(v);
    s.innerHTML = !v ? '' : r.k === 'ok' ? '<b>' + r.t + '</b> ' + partOf(r.t) : r.k === 'amb' ? r.a + ' or ' + r.p + '?' : '';
  }
  function tlShow(el) {
    var k = el.getAttribute('data-ff'), v = el.value, r = readT(v), dg = String(v).replace(/\D/g, ''), near = '', items;
    // one digit is the start of an hour ("1" lists 10:00 to 19:45 and 1 and 13 o'clock); "630" is the two it could be
    if (r.k === 'amb' && dg.length >= 3) items = [r.a, r.p];
    else if (r.k === 'ok' && dg.length !== 1) { items = QUARTERS; near = r.t.slice(0, 3) + p2(Math.floor(+r.t.slice(3) / 15) * 15); }
    else if (dg) items = QUARTERS.filter(function (t) { var c = t.replace(':', ''); return c.indexOf(dg) === 0 || String(+t.slice(0, 2) % 12 || 12).concat(t.slice(3)).indexOf(dg) === 0; });
    else items = QUARTERS;
    if (!items.length) { tlClose(); return; }
    var box = document.getElementById('fe-tl');
    if (!box || TL.k !== k) {
      tlClose();
      box = document.createElement('div'); box.id = 'fe-tl'; box.className = 'fe-tl'; box.setAttribute('role', 'listbox'); box.setAttribute('aria-label', 'Times');
      el.parentNode.appendChild(box);
      // an older saved app.css has no list styles: no list then, rather than 96 bare lines in the form
      if (getComputedStyle(box).position !== 'absolute') { box.remove(); return; }
      box.style.top = (el.offsetTop + el.offsetHeight + 6) + 'px';
    }
    TL.k = k; TL.cur = -1;
    box.innerHTML = items.map(function (t, i) { return '<div role="option" id="fe-tl-' + i + '" class="fe-tl-o' + (t === near ? ' is-near' : '') + '" data-t="' + t + '" aria-selected="false"><b>' + t + '</b><span>' + partOf(t) + '</span></div>'; }).join('');
    el.setAttribute('aria-expanded', 'true'); el.removeAttribute('aria-activedescendant');
    var n = box.querySelector('.is-near') || (!dg && box.querySelector('[data-t="18:00"]'));
    box.scrollTop = n ? n.offsetTop - box.clientHeight / 2 + n.offsetHeight / 2 : 0;
    var s = document.getElementById('fe-ts-' + k); if (s) s.innerHTML = '';
  }
  function tTyping(el) { if (tlWanted(el)) tlShow(el); else { tlClose(); tsay(el); } }
  function tlMove(el, step) {
    var box = document.getElementById('fe-tl'), o = box ? box.querySelectorAll('.fe-tl-o') : [];
    if (!o.length) return;
    if (TL.cur < 0) { var n = box.querySelector('.is-near'); TL.cur = n ? Array.prototype.indexOf.call(o, n) : step > 0 ? 0 : o.length - 1; }
    else TL.cur = Math.max(0, Math.min(o.length - 1, TL.cur + step));
    Array.prototype.forEach.call(o, function (x, i) { x.classList.toggle('is-cur', i === TL.cur); x.setAttribute('aria-selected', String(i === TL.cur)); });
    o[TL.cur].scrollIntoView({ block: 'nearest' }); el.setAttribute('aria-activedescendant', o[TL.cur].id);
  }
  function tlPick(t) {
    var k = TL.k; tlClose(); if (!k || !E.ed || !E.ed.d) return;
    var el = tlBox(k); if (el) el.value = t;
    delete E.pending[k]; TL.hold = k; setField(k, t, true); focusF(k); TL.hold = '';
  }
  // a redraw gives the focus back to the box: drawNow() opens the list again only if it was open
  // a box already asking (or refusing) shows its question, not the list, until something new is typed in it
  function tlAsking(el) { return /\bis-(ask|bad)\b/.test(el.className); }
  document.addEventListener('focusin', function (ev) { if (!E.drawing && E.root && E.root.contains(ev.target) && tlWanted(ev.target) && !tlAsking(ev.target) && TL.hold !== ev.target.getAttribute('data-ff')) tlShow(ev.target); });
  document.addEventListener('focusout', function (ev) { if (TL.k && ev.target.getAttribute && ev.target.getAttribute('data-ff') === TL.k) tlClose(); });
  document.addEventListener('keydown', function (ev) {
    var k = ev.target.getAttribute && ev.target.getAttribute('data-ff');
    if (!k || !E.root || !E.root.contains(ev.target)) return;
    // Tab from "630": the redraw that asks would drop the focus, so it goes to the first chip, the answer still to give
    if (ev.key === 'Tab' && !ev.shiftKey && /^(startT|foodT|rt\d+)$/.test(k) && readT(ev.target.value).k === 'amb') {
      ev.preventDefault(); tlClose(); delete E.pending[k]; setField(k, ev.target.value, true);
      var c = E.root.querySelector('[data-fe="tpick"][data-k="' + k + '"]'); if (c) c.focus({ preventScroll: true }); return;
    }
    if (!tlWanted(ev.target)) return;
    if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') { ev.preventDefault(); if (TL.k !== k) tlShow(ev.target); tlMove(ev.target, ev.key === 'ArrowDown' ? 1 : -1); }
    else if (ev.key === 'Enter' && TL.k === k && TL.cur >= 0) { ev.preventDefault(); var o = document.getElementById('fe-tl-' + TL.cur); if (o) tlPick(o.getAttribute('data-t')); }
    else if (ev.key === 'Escape' && TL.k === k) { ev.preventDefault(); ev.stopPropagation(); tlClose(); }
  }, true);
  // a press on the list keeps the focus in the box, so leaving the box (and its redraw) never takes the pick away
  document.addEventListener('pointerdown', function (ev) { if (ev.target.closest && ev.target.closest('#fe-tl')) ev.preventDefault(); });
  document.addEventListener('click', function (ev) {
    var o = ev.target.closest && ev.target.closest('#fe-tl .fe-tl-o');
    if (o) { tlPick(o.getAttribute('data-t')); return; }
    if (E.root && E.root.contains(ev.target) && tlWanted(ev.target) && !tlAsking(ev.target) && !TL.k) tlShow(ev.target);
  });
  document.addEventListener('input', onInput);
  document.addEventListener('change', function (event) { if (E.root && E.root.contains(event.target) && event.target.matches('[data-ff="pickline"]')) addPlatter(event.target.value); });
  document.addEventListener('change', onInput);
  // Keep focus in a typed time until Print or Cancel reads it. A blur's structural redraw would replace the button before
  // its click arrives. Keyboard activation still uses the same click handler and flushPending().
  document.addEventListener('pointerdown', function (ev) {
    var el = ev.target.closest && ev.target.closest('[data-fe="print"], [data-fe="tpick"], [data-fe="status"], [data-fe="remove"], [data-fe="remove-row"], [data-fe="restore-row"]');
    if (el && E.root && E.root.contains(el)) ev.preventDefault();
  });
  document.addEventListener('click', function (ev) {
    var el = ev.target.closest && ev.target.closest('[data-fe]');
    if (!el || !E.root || !E.root.contains(el)) return;
    var a = el.getAttribute('data-fe'), v = el.getAttribute('data-v'), i = +el.getAttribute('data-i'), e = E.ed;
    if (a === 'chip') { E.chip = v; draw(); return; }
    if (a === 'reload') { loadList(); return; }
    if (a === 'reopen') { openId(e.id); return; }
    if (a === 'remove-row' || a === 'restore-row' || a === 'remove') {
      if (e && e.saving) return;
      var rid = el.getAttribute('data-id'), row = e && e.id === rid ? e.saved : Array.isArray(E.list) && E.list.filter(function (f) { return f.id === rid; })[0];
      if (!row || !P.fnOK()) return;
      if (a === 'restore-row' || arm('remove:' + rid)) setRemoved(row, a !== 'restore-row');
      else if (E.root) {
        // The confirmation redraw replaces the button. Keep keyboard focus on that same action.
        var buttons = E.root.querySelectorAll('[data-fe="' + a + '"]');
        Array.prototype.some.call(buttons, function (button) { if (button.getAttribute('data-id') !== rid) return false; button.focus({ preventScroll: true }); return true; });
      }
      return;
    }
    if (a === 'status') {
      if ((e && e.saving) || E.removing[el.getAttribute('data-id')]) return;
      flushPending();
      var id = el.getAttribute('data-id'), target = e && e.id === id ? e.saved : Array.isArray(E.list) && E.list.filter(function (f) { return f.id === id; })[0];
      if (target) FN.setStatus(target, v === 'undo'); return;
    }
    if (!e || !e.d) return;
    var d = e.d;
    if (a === 'contact') {
      e.contactOpen = !e.contactOpen;
      draw();
      E.root.querySelector('[data-fe="contact"]').focus({ preventScroll: true });
      return;
    }
    if (a === 'print') {
      if (e.saving) return;
      if (!FN.print) { toast('Reload the book to update function printing. ' + keptWords(e)); return; }
      flushPending();
      var tp = timeProblems(d); if (tp.length) { e.shown = tp; draw(); goto(tp[0].k); return; }
      var f = Object.assign({}, e.saved || {}, toDoc(e), { id: e.id, v: e.v });
      FN.print([f], { unsaved: e.isNew || dirty(), fromForm: true }, el); return;
    }
    if (a === 'tpick') { var tk = el.getAttribute('data-k'); delete E.pending[tk]; TL.hold = tk; setField(tk, v, true); focusF(tk); TL.hold = ''; return; }
    if (a === 'addline') { addPlatter(v); return; }
    if (a === 'rmline') { if (!arm('rm' + i)) return; d.lines.splice(i, 1); keep(); draw(); return; }
    if (a === 'mode') { d.mode = v; if (v === 'stag' && int(d.n) < 2) d.n = '3'; d.custom = false; retime(e); keep(); draw(); return; }
    // a split typed by hand goes back to even: a second tap first (29 Oct 2026), there is no Undo
    if (a === 'even') { if (d.custom && !arm('even')) return; d.custom = false; realloc(e); keep(); draw(); return; }
    if (a === 'rmround') { d.rounds.splice(i, 1); d.lines.forEach(function (l) { l.a.splice(i, 1); }); d.n = String(d.rounds.length); d.custom = true; if (d.rounds.length < 2) { d.mode = 'all'; retime(e); } else { if (!i) { d.foodDate = d.rounds[0].d; d.foodT = d.rounds[0].t; d.foodSet = true; delete d.rounds[0].h; } markHand(d); } keep(); draw(); return; }
    // the round times set by hand go back on the first round plus the gap: a second tap first, there is no Undo
    if (a === 'regrid') {
      var hs = handOf(d); if (!hs.length || !arm('regrid')) return;
      d.rounds.forEach(function (r) { delete r.h; }); retime(e); keep(); draw();
      toast((hs.length === 1 ? 'Round ' : 'Rounds ') + and(hs.map(function (x) { return String(x + 1); })) + ' back on the gap: ' + and(hs.map(function (x) { return (d.rounds[x] || {}).t || 'no time'; })) + '.');
      var gb = E.root.querySelector('[data-ff="gap"]'); if (gb) gb.focus({ preventScroll: true }); return;
    }
    if (a === 'goto') { goto(v); return; }
    if (a === 'save') { save('save'); return; }
    if (a === 'review') {
      flushPending();
      var probs = check({ d: d, status: 'confirmed' });
      if (probs.length) { e.shown = probs; draw(); goto(probs[0].k); return; }
      e.reviewY = window.scrollY; e.review = true; e.shown = []; draw(); var h = E.root.querySelector('#fe-rv-h'); if (h) { h.focus({ preventScroll: true }); h.scrollIntoView({ block: 'start' }); } return;
    }
    if (a === 'confirm') { save('confirm'); return; }
    if (a === 'dup') { if (keptNew() != null && !arm('dup')) return; var src = clone(d); history.pushState(null, '', '#/functions/new'); if (window.LK_APP && window.LK_APP.noteRoute) window.LK_APP.noteRoute(false); E.sub = ['new']; openNew(src); return; }
    if (a === 'drop') { if (!arm('drop')) return; forget(e); if (e.isNew) { E.ed = null; window.LK_APP.returnTo(E.back); return; } e.d = fromDoc(e.saved, e.savedC); sawDraft(e, null); e.v = e.saved.v; e.status = e.saved.status; clearDraftBase(e); e.restored = false; e.shown = []; draw(); return; }
    // their version over the changes typed here: a second tap first, like Drop my changes (29 Oct 2026)
    if (a === 'theirs') { if (dirty() && !arm('theirs')) return; forget(e); E.ed = null; openId(e.id, true); return; }
    if (a === 'mine' && e.conflict && e.conflict.doc && !e.saving) {
      flushPending();
      e.v = e.conflict.v; e.saved = e.conflict.doc; e.status = e.saved.status;
      e.conflict = null; e.review = false; e.hist = null; clearDraftBase(e);
      if (dirty()) save('save', true);
      else {
        forget(e); e.restored = false; e.savedAt = ''; draw();
        toast('No changes to save. The booking already has your changes.');
      }
      return;
    }
    if (a === 'hist') { loadHist(); return; }
  });
  function focusF(k) { var el = E.root && E.root.querySelector('[data-ff="' + k + '"]'); if (el) el.focus({ preventScroll: true }); }
  // the last entry is kept
  // Closing the tab asks from one place, the beforeunload in js/prep.js (24 Dec 2026). A page opened before that has a
  // js/prep.js that does not ask for this form, so the form asks itself there
  window.addEventListener('beforeunload', function (ev) { flushPending(); if (!(window.LK_PREP && window.LK_PREP.closeAsks) && dirty() && !(window.LK_UPDATE && window.LK_UPDATE.letGo && window.LK_UPDATE.letGo())) { ev.preventDefault(); ev.returnValue = ''; } });

  function mount(root, route) {
    var owner = identity(), sub = route.sub || [];
    if (!P.fnOK() || workLock()) return;
    // Past, cancelled and deleted at the foot of Functions and events opens this list on Past (#/functions/past, never
    // a function's id: those always end in a time code, newId())
    if (sub[0] === 'past' && sub.length === 1) {
      E.chip = 'past'; sub = []; history.replaceState(history.state, '', '#/functions');
      if (window.LK_APP && window.LK_APP.noteRoute) window.LK_APP.noteRoute(true);
    }
    // where a form goes back to: this list when it was opened from here, else Functions and events, where New function,
    // a draft's Carry on and Change this function are (owner, 13 Dec 2026)
    if (sub.length && !E.sub.length) E.back = E.root && !E.ed ? '#/functions' : '#/fn';
    if (E.identity && (E.identity !== owner || E.turn !== turn())) drop();
    E.identity = owner; E.turn = turn();
    var sameRoute = JSON.stringify(sub) === JSON.stringify(E.sub), same = E.root === root && sameRoute;
    if (E.ed && sameRoute) {
      if (E.suspended && E.ed.saved) E.ed.checkStatusOnReturn = true;
      E.root = root; E.suspended = false; refreshUnlockedStatus(); canonical(); draw(); return;
    }
    if (!same) flushPending();
    E.root = root;
    if (same && (E.ed || !sub.length)) { draw(); return; }
    E.sub = sub;
    if (!sub.length) { E.ed = null; loadList(); return; }
    if (!Array.isArray(E.list)) loadList();
    if (sub[0] === 'new') openNew(); else openId(sub[0]);
  }
  // A returning form can use the booking already on the kitchen's live list. Its draft still starts on the old version.
  function refreshUnlockedStatus() {
    var e = E.ed, live = e && e.checkStatusOnReturn && !e.saving && FN.live && FN.live();
    if (!live) return false;
    var saved = live.find(function (f) { return f.id === e.id; });
    e.checkStatusOnReturn = false;
    if (!saved || saved.v <= e.saved.v) return false;
    flushPending();
    if (!dirty()) { takeSavedForm(e, saved); return true; }
    if (saved.status === e.status && !saved.removed) return false;
    keepDraftBase(e);
    showSavedStatus(e, saved); e.statusConflict = true; e.review = false; keep();
    return true;
  }
  function canonical() {
    var e = E.ed;
    if (!e || !e.canonical || !active()) return;
    history.replaceState(history.state, '', '#/functions/' + encodeURIComponent(e.id));
    if (window.LK_APP && window.LK_APP.noteRoute) window.LK_APP.noteRoute(true);
    E.sub = [e.id]; e.canonical = false;
  }
  function drop() { unarm(); E.pending = {}; E.ed = null; E.list = null; E.listAsk = 0; E.removing = {}; E.sub = []; E.identity = ''; E.suspended = false; E.root = null; }
  function unmount() {
    var hadRoot = !!E.root, lock = workLock();
    flushPending(); E.root = null; feBarWatch();
    if (lock && lock.identity === E.identity || E.suspended && E.identity === identity()) E.suspended = true;
    else { E.sub = []; E.ed = null; E.suspended = false; }
    if (toastEl) toastEl.innerHTML = '';
    if (hadRoot) window.dispatchEvent(new Event('lk-nav'));
  }
  function back() {
    if (!E.root || !document.body.contains(E.root) || !E.sub.length) return false;
    var e = E.ed;
    if (e && e.saving) return true;
    flushPending();
    if (e && e.review) {
      e.review = false; draw(); window.scrollTo(0, e.reviewY || 0);
      var el = E.root.querySelector('[data-fe="review"]'); if (el) el.focus({ preventScroll: true });
      return true;
    }
    window.LK_APP.returnTo(E.back); return true;
  }
  window.LK_FE = {
    api: API, mount: mount, unmount: unmount,
    // a hand-over (leave() in js/prep.js, 29 Oct 2026): a date or time typed and not taken yet goes with the person.
    // Before, the page closing after the sign-out took it and kept the whole form as a draft again
    drop: drop,
    take: take,
    back: back,
    backLabel: function () { return !E.root || !document.body.contains(E.root) || !E.sub.length ? '' : E.ed && E.ed.review ? 'Back to the form' : 'Back to all functions'; },
    backDisabled: function () { return !!(E.root && document.body.contains(E.root) && E.ed && E.ed.saving); },
    dirty: canSave,
    hasDraft: function () { return canSave() || Object.keys(localStorage || {}).some(function (k) { return k.indexOf('lk.fe.draft.') === 0; }); },
    // the kitchen's functions changed (another manager saved, a booking came in): the list follows; an open form keeps
    // what is typed. The live list (js/functions.js live(): today and later, removed ones included) is laid over the
    // list on the page, with no reads (7 Nov 2026, docs/firestore-usage.md). It read every booking again, up to 400, on
    // every functions event: a booking changed, any change to config/main, coming back to the app, the signal coming or
    // going. The whole list is read again on open, on Read again, and at a change once the list is 30 minutes old.
    changed: function () {
      if (!E.root) return;
      if (E.sub.length) { if (refreshUnlockedStatus()) draw(); return; }
      if (E.list === 'loading' || E.listAsk) return;
      var live = FN.live ? FN.live() : null;
      if (!live || !Array.isArray(E.list) || now() - (E.listAt || 0) > LIST_STALE || live.length >= 150) { loadList(); return; }
      var by = {}, start = T.at(T.day(), 0); live.forEach(function (f) { by[f.id] = f; });
      // a booking from today on that left the live list was deleted (derive() sets a deleted one's kq to 0) or moved into
      // the past on another phone: the whole list is read again, which says which. So is a live list cut at its 150.
      if (E.list.some(function (x) { return !x.removed && !E.removing[x.id] && x.kq >= start && !by[x.id]; })) { loadList(); return; }
      E.list = E.list.filter(function (x) { return !by[x.id]; }).concat(live.map(function (f) { return E.removing[f.id] || f; }));
      draw();
    },
    statusChanged: function (id, saved, beforeVersion) {
      if (!E.root) return;
      if (saved && Array.isArray(E.list)) E.list = E.list.filter(function (f) { return f.id !== id; }).concat([saved]);
      var e = E.ed;
      if (saved && e && e.id === id && e.d && e.saved && saved.v >= e.saved.v) {
        flushPending();
        var changed = dirty();
        if (!changed && !e.saving) takeSavedForm(e, saved);
        else {
          // Cancel and Undo can carry a draft across their own version, starting from the copy it was typed on.
          var follows = beforeVersion != null && beforeVersion === e.v && e.legacyContactV == null && !e.saving;
          if (follows) { e.v = saved.v; e.baseStatus = undefined; }
          else if (saved.v !== e.v) {
            keepDraftBase(e);
            // Undo can put the same words back. Reopening must still ask about a status change that started on a newer copy.
            if (beforeVersion != null || saved.status !== e.saved.status) e.statusConflict = true;
          }
          showSavedStatus(e, saved);
          if (changed) keep();
        }
      }
      draw();
    }
  };
})();
