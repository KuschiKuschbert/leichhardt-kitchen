/* Delivery temperatures. Loaded only on #/deliveries. One live query for today's receipts while this page is open;
   a past date costs one query on selection or Refresh. No polling, history scan or persistent private cache. */
(function () {
  'use strict';
  var P = window.LK_PREP, T = window.LK_TIME, esc = window.LK_APP.esc, B = P.book();
  var generation = 0, stop = null, watchKey = '', context = '', recorder = '', timer = null, readAgain = null;
  var M = blank();
  // Optional in lazy files: an older saved shell keeps its existing text feedback.
  function inkLabel(text, icon, state) { return window.LK_MOTION ? window.LK_MOTION.label(text, icon || 'save', state || 'busy') : esc(text); }
  function loading(text, icon, rows) { return window.LK_MOTION ? window.LK_MOTION.status(text, { icon: icon, state: 'busy', rows: rows || 0 }) : '<p class="hint" role="status">' + esc(text) + '</p>'; }
  // What came in? (3 Nov 2026, head chef chose design A): Chilled, Frozen or Both. It starts on Chilled every time and
  // lives in this form's memory only. A box that is not showing saves null, exactly like an empty box before.
  var MODES = [['chilled', 'Chilled'], ['frozen', 'Frozen'], ['both', 'Both']];
  function form() { var day = T.day(), time = T.clock(); return { day: day, time: time, initial: day + '|' + time, supplier: '', chilled: '', frozen: '', note: '', mode: 'chilled' }; }
  // readWords: what a failed read of the records says (readWords()), drawn while state is 'error'
  function blank() { return { root: null, form: form(), day: T.day(), to: T.day(), sup: '', followToday: true, rows: [], state: 'idle', readWords: '', error: '', invalid: [], message: '', busy: false, attempt: null, suspended: false, showTime: false, showNote: false, cache: Object.create(null) }; }
  function shows(name) { return M.form.mode === 'both' || M.form.mode === name; }
  function modeName(m) { return (MODES.filter(function (x) { return x[0] === m; })[0] || MODES[0])[1]; }
  function allowed() { return P.privateAccess(); }
  function admin() { return allowed() && P.ownerHere() && P.state.level === 'owner'; }
  // the form is the person's, so a new device sign-in keeps it (25 Dec 2026). What was read goes by the sign-in too (key())
  function identity() { return B.person ? B.person() : [B.pin(), P.state.who || B.who() || 'owner'].join('|'); }
  function key() { return allowed() ? identity() + '|' + (P.state.uid || '') + '|' + (admin() ? 'admin' : 'person') : ''; }
  // A privacy lock keeps the original person's work in memory. Permission changes still stop reads and writes.
  function dirty() { return !!M.attempt || M.busy || !!(M.form.supplier.trim() || M.form.chilled.trim() || M.form.frozen.trim() || M.form.note.trim() || M.form.day + '|' + M.form.time !== M.form.initial); }
  function retainedLock() { var lock = B.workLock && B.workLock(); return !!(recorder && lock && identity() === recorder); }
  // the book's one two-tap helper (js/prep.js arm()), drawing this page again; an older book acts on the first tap
  function arm(k) { return B.arm ? B.arm(k, draw) : true; }
  function armed(k) { return !!(B.armed && B.armed(k)); }
  function unwatch() { var end = stop; stop = null; watchKey = ''; if (end) end(); }
  // what was typed goes first, so a step that throws never leaves it for the next person (24 Dec 2026)
  function reset() { var root = M.root; generation++; context = recorder = ''; M = blank(); M.root = root; clearTimeout(timer); againStop(); unwatch(); }
  function clearReads() { generation++; unwatch(); againStop(); clearTimeout(timer); M.rows = []; M.cache = Object.create(null); M.state = 'idle'; }
  /* A failed read, one look on every page (the consistency sweep, step 2, 20 Nov 2026, docs/design-patterns.md, A
     page): one red line with role status that says what could not be read, and Try again, which is Refresh's own
     data-dl="refresh". LK_PREP.readErr() draws it; an older js/prep.js without it gets the same markup here. */
  function readLine(words) {
    var at = 'data-dl="refresh"';
    return P.readErr ? P.readErr(words, null, at) : '<p class="p-err p-readerr" role="status">' + esc(words) + ' <button type="button" class="p-link" ' + at + '>Try again</button></p>';
  }
  // No signal only when the signal is the cause: the phone says it is offline, or the server did not answer
  function noSignal(e) { return navigator.onLine === false || !!e && (e.code === 'unavailable' || e.code === 'deadline-exceeded'); }
  function readWords(e) {
    var back = e && e.code === 'resource-exhausted' ? (T.quotaBack ? T.quotaBack() : 0) || -1 : 0;
    return (noSignal(e) ? 'No signal. ' : '') + 'Could not read the delivery records.' + (back ? ' The book has used up today\'s free reads. They come back ' + (back > 0 ? 'at ' + T.clock(back) : 'later today') + '.' : '');
  }
  /* A failed read also tries once more by itself (the consistency sweep, step 2, 20 Nov 2026): after 5 minutes or a
     moment after the phone is back online, whichever comes first, like retrySoon() in js/prep.js. One timer, armed
     only by a failed read, so nothing is read when nothing failed. The try costs what Refresh costs (one query, or
     today's listener again) and arms again only if it fails too. A new read, leaving the page or a new sign-in
     clears it. Time passing on the phone. */
  var AGAIN_MS = 5 * 60000;
  function againArm() { againStop(); readAgain = { g: generation, t: setTimeout(againRun, AGAIN_MS) }; }
  function againStop() { if (readAgain) clearTimeout(readAgain.t); readAgain = null; }
  function againRun() { var a = readAgain; againStop(); if (a && a.g === generation && M.root && document.body.contains(M.root) && M.state === 'error') load(true); }
  /* Admin history (design A, step 3, 3 Nov 2026): From and To, up to 92 days, one query on a change or Refresh.
     Staff and ordinary roles always view today only. */
  var MAX_DAYS = 92;
  function shiftDay(day, n) { return T.day(T.at(day) + n * 86400000 + 43200000); }
  function span() { return Math.round((T.at(M.to) - T.at(M.day)) / 86400000) + 1; }
  function single() { return M.day === M.to; }
  function inView(day) { return day >= M.day && day <= M.to; }
  // a day as people read it: "Sunday 8 November" (the day given, not today's clock)
  function longDay(d) { var p = String(d || '').split('-'); return p.length === 3 ? new Date(+p[0], p[1] - 1, +p[2], 12).toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'long' }) : String(d || ''); }
  function shownRows() { return M.sup ? M.rows.filter(function (r) { return same(r.supplier, M.sup); }) : M.rows; }
  function suppliersIn(list) { var seen = Object.create(null); return list.map(function (r) { return String(r.supplier || '').trim(); }).filter(function (n) { var k = n.toLowerCase(); if (!n || seen[k]) return false; seen[k] = 1; return true; }).sort(function (a, b) { return a.localeCompare(b); }); }
  function csvRows() {
    return [['Date', 'Time', 'Supplier', 'Chilled (°C)', 'Frozen (°C)', 'Items / notes', 'Received by']].concat(shownRows().slice().reverse().map(function (r) {
      return [r.day, T.clock(r.receivedAt), r.supplier, typeof r.chilled === 'number' ? r.chilled : '', typeof r.frozen === 'number' ? r.frozen : '', r.note || '', r.receivedBy || ''];
    }));
  }
  function access() {
    if (!allowed()) {
      if (retainedLock()) { if (!M.suspended) clearReads(); M.suspended = true; context = ''; }
      else reset();
      return false;
    }
    var id = identity();
    if (recorder && recorder !== id) reset();
    recorder = id;
    var next = key();
    if (M.suspended || context && context !== next) clearReads();
    M.suspended = false; context = next;
    return true;
  }
  function unmount() { M.root = null; unwatch(); againStop(); clearTimeout(timer); timer = null; }
  function validDay(day) { return /^\d{4}-\d{2}-\d{2}$/.test(day) && T.day(T.at(day)) === day; }
  function temp(text) {
    var s = String(text).trim().replace(',', '.');
    if (!s) return null;
    return /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(s) && isFinite(+s) && +s >= -100 && +s <= 100 ? +s : NaN;
  }
  function validation() {
    var d = M.form, c = shows('chilled') ? temp(d.chilled) : null, f = shows('frozen') ? temp(d.frozen) : null;
    function problem(fields, message) { return { fields: fields, message: message }; }
    if (!d.supplier.trim() || d.supplier.trim().length > 80) return problem(['supplier'], 'Enter the supplier name (up to 80 characters).');
    if (!validDay(d.day) || d.day > T.day() || !admin() && d.day !== T.day()) return problem(['day'], 'Use today\'s date. Admin can record earlier deliveries.');
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(d.time)) return problem(['time'], 'Enter the delivery time in 24-hour format.');
    if (receivedAt(d) > T.now() + 60000) return problem(['time'], 'The delivery time cannot be in the future.');
    if (d.mode === 'both' && (c === null || f === null)) return problem([c === null ? 'chilled' : 'frozen'], 'Enter both readings, or pick Chilled or Frozen.');
    if (c === null && f === null) return problem([d.mode === 'frozen' ? 'frozen' : 'chilled'], 'Enter the ' + (d.mode === 'frozen' ? 'frozen' : 'chilled') + ' reading.');
    if (isNaN(c) || isNaN(f)) return problem([isNaN(c) ? 'chilled' : 'frozen'], 'Enter a temperature from -100 to 100 °C. Negative and decimal readings are accepted.');
    if (d.note.trim().length > 300) return problem(['note'], 'Keep the items / notes to 300 characters.');
    return null;
  }
  function receivedAt(d) { var p = d.time.split(':'); return T.at(d.day, +p[0] * 60 + +p[1]); }
  function errorAttrs(name, help) {
    var invalid = M.invalid.indexOf(name) >= 0, described = (help || '') + (invalid ? (help ? ' ' : '') + 'dl-save-note' : '');
    return (invalid ? ' aria-invalid="true"' : '') + (described ? ' aria-describedby="' + described + '"' : '');
  }
  function field(name, label, type, extra, help) {
    return '<label class="dl-field" for="dl-' + name + '"><span class="label">' + label + '</span><input id="dl-' + name + '" data-dl-field="' + name + '" type="' + type + '" value="' + esc(M.form[name]) + '"' + (extra || '') + errorAttrs(name, help) + '></label>';
  }
  /* A temperature box with its own − key (3 Nov 2026): both boxes use the number pad, which has no minus sign on an
     iPhone. The key adds or takes away the leading minus in the box, so what is typed stays the one truth and a
     keyboard can still type it. It never starts pressed. */
  function tempField(name, label) {
    var v = M.form[name], neg = /^\s*-/.test(v);
    return '<label class="dl-field" for="dl-' + name + '"' + (shows(name) ? '' : ' hidden') + '><span class="label">' + label + '</span><span class="dl-temp">' +
      '<button type="button" class="dl-sign" data-dl="sign" data-for="' + name + '" aria-pressed="' + neg + '" aria-label="Below zero (' + label.replace(/ \(°C\)$/, '').toLowerCase() + ')">−</button>' +
      '<input id="dl-' + name + '" data-dl-field="' + name + '" type="text" inputmode="decimal" maxlength="8" placeholder="' + (name === 'frozen' ? 'e.g. 18, tap − first' : 'e.g. 3.5') + '" value="' + esc(v) + '"' + errorAttrs(name, 'dl-temp-help') + '>' +
      '<span class="dl-unit" aria-hidden="true">°C</span></span></label>';
  }
  // A frozen reading above zero says its sign plainly: a typing guard for a missed − key, not an acceptance limit.
  function signNote() { var f = temp(M.form.frozen); return shows('frozen') && typeof f === 'number' && f > 0 ? 'Reads as +' + f + ' °C. Tap − if it is below zero.' : ''; }
  // A reading typed into a box that is not showing is kept here but not saved; say so rather than drop it quietly.
  function hiddenNote() {
    var d = M.form, out = [];
    ['chilled', 'frozen'].forEach(function (n) { if (!shows(n) && d[n].trim()) out.push('The ' + n + ' reading (' + d[n].trim() + ' °C) is not saved with ' + modeName(d.mode) + '. Pick Both to keep it.'); });
    return out.join(' ');
  }
  /* Suppliers due today by the order cut-offs (config/main, already on the phone: no new read). A Functions-only login
     cannot read config/main, so it gets the plain box. A chip fills the box with the exact name, so the receipts match. */
  function due(day) {
    var list = []; try { list = B.cuts ? B.cuts() || [] : []; } catch (e) { list = []; }
    var dow = T.dow(T.at(validDay(day) ? day : T.day())), seen = Object.create(null);
    return list.filter(function (s) { return s && typeof s.name === 'string' && s.name.trim() && Array.isArray(s.dd) && s.dd.indexOf(dow) >= 0; })
      .map(function (s) { return s.name.trim(); }).filter(function (n) { var k = n.toLowerCase(); if (seen[k]) return false; seen[k] = 1; return true; });
  }
  function same(a, b) { return String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase(); }
  function whenText(d) { return validDay(d.day) && d.day !== T.day() ? (B.dayShort ? B.dayShort(T.at(d.day)) : d.day) + ', ' + d.time : d.time + ' today'; }
  /* Deliveries as arrivals (redesign step 3, 8 Nov 2026, head chef; Flighty, as drawn in every-page.html e-delivery):
     the time on the left, a dot on a line (hollow while it waits for the connection), the supplier, and each reading as a
     stamp. A reading not taken is left out, never shown as 0. The same record and words as before; no reads. */
  function row(r) {
    var reads = (typeof r.chilled === 'number' ? '<div><dt>Chilled</dt><dd>' + esc(r.chilled) + ' °C</dd></div>' : '') +
      (typeof r.frozen === 'number' ? '<div><dt>Frozen</dt><dd>' + esc(r.frozen) + ' °C</dd></div>' : '');
    return '<li class="dl-receipt' + (r.pending ? ' is-pending' : '') + '"><time class="dl-at">' + esc(T.clock(r.receivedAt)) + '</time><span class="dl-dot" aria-hidden="true"></span>' +
      '<div class="dl-rb"><div class="dl-receipt-head"><b>' + esc(r.supplier) + '</b></div>' + (reads ? '<dl class="dl-readings">' + reads + '</dl>' : '') +
      (r.note ? '<p class="dl-note">' + esc(r.note) + '</p>' : '') + '<p class="hint">Received by ' + esc(r.receivedBy) +
      (r.pending ? ' · Waiting for connection' : '') + '</p></div></li>';
  }
  function draw() {
    if (!M.root || !document.body.contains(M.root)) return;
    if (!allowed()) { M.root.innerHTML = ''; return; }
    // a box keeps its focus and caret; a button too (29 Oct 2026: after the first Enter on Clear form the focus went to
    // the page, so a keyboard never reached "Tap again to clear")
    var d = M.form, old = document.activeElement, focus = old && old.getAttribute('data-dl-field'), btn = !focus && old && M.root.contains(old) && old.getAttribute('data-dl');
    // the button's own choice too (a supplier chip, a What came in? choice, a − key), so focus returns to the same one
    var btnKey = btn && (old.getAttribute('data-name') || old.getAttribute('data-mode') || old.getAttribute('data-for') || '');
    var pos = focus && typeof old.selectionStart === 'number' ? [old.selectionStart, old.selectionEnd] : null;
    var recordsFocused = old && old.id === 'dl-records' && M.root.contains(old);
    var off = M.busy || M.attempt, dueNow = due(d.day), today = single() && M.day === T.day();
    var dueTodayNames = today ? due(T.day()) : [];
    var waiting = today && M.state === 'ok' ? dueTodayNames.filter(function (n) { return !M.rows.some(function (r) { return same(r.supplier, n); }); }) : [];
    var timeOpen = M.showTime || M.invalid.indexOf('day') >= 0 || M.invalid.indexOf('time') >= 0, noteOpen = M.showNote || !!d.note.trim() || M.invalid.indexOf('note') >= 0;
    M.root.innerHTML = '<div class="dl-page"><header class="dl-heading"><div class="dl-heading-line"><span class="eyebrow">Kitchen records</span>' +
      '<button type="button" class="linkish dl-records-jump" data-dl="records">Go to delivery records</button></div><h1>Delivery received</h1><p class="hint">Record the measured food temperature on arrival. All times are Queensland time (AEST).</p></header>' +
      '<form id="dl-form" class="dl-form" novalidate><fieldset' + (off ? ' disabled' : '') + '><legend class="sr-only">Delivery details</legend>' +
      '<div class="dl-when-line"><span><span class="visually-hidden">Receiving as </span><b>' + esc(P.whoName() || 'Admin') + '</b> · ' + esc(whenText(d)) + '</span>' +
      '<button type="button" class="p-x" data-dl="time" aria-expanded="' + timeOpen + '" aria-controls="dl-when">' + (timeOpen ? 'Hide time' : 'Change time') + '</button></div>' +
      '<div id="dl-when" class="dl-pair"' + (timeOpen ? '' : ' hidden') + '>' + field('day', 'Date', 'date', ' max="' + T.day() + '"' + (!admin() ? ' min="' + T.day() + '" readonly' : '') + ' required') + field('time', 'Time', 'time', ' step="60" required') + '</div>' +
      field('supplier', 'Supplier', 'text', ' maxlength="80" autocomplete="organization" required') +
      (dueNow.length ? '<div class="chips dl-due-pick" role="group" aria-labelledby="dl-due-l"><span class="hint" id="dl-due-l">Due ' + (d.day === T.day() ? 'today' : 'that day') + ':</span>' +
        dueNow.map(function (n) { return '<button type="button" class="chip" data-dl="sup" data-name="' + esc(n) + '" aria-pressed="' + same(d.supplier, n) + '">' + esc(n) + '</button>'; }).join('') + '</div>' : '') +
      '<div class="dl-what"><span class="label" id="dl-what-l">What came in?</span><div class="seg" role="radiogroup" aria-labelledby="dl-what-l">' +
        MODES.map(function (m) { var on = d.mode === m[0]; return '<button type="button" class="seg-b" role="radio" data-dl="mode" data-mode="' + m[0] + '" aria-checked="' + on + '" tabindex="' + (on ? 0 : -1) + '">' + m[1] + '</button>'; }).join('') + '</div>' +
        '<p id="dl-temp-help" class="hint">Use Both for a mixed delivery.</p></div>' +
      '<div class="dl-pair dl-temps' + (d.mode === 'both' ? '' : ' one') + '">' + tempField('chilled', 'Chilled (°C)') + tempField('frozen', 'Frozen (°C)') + '</div>' +
      '<p id="dl-sign-note" class="hint dl-sign-note" aria-live="polite">' + esc(signNote()) + '</p>' +
      (hiddenNote() ? '<p class="hint dl-hidden-note">' + esc(hiddenNote()) + '</p>' : '') +
      (noteOpen ? '<label class="dl-field" for="dl-note"><span class="label">Items / notes <span class="hint">(optional)</span></span><textarea id="dl-note" data-dl-field="note" maxlength="300" rows="2" placeholder="Items checked, condition or action taken"' + errorAttrs('note') + '>' + esc(d.note) + '</textarea></label>' :
        '<div><button type="button" class="p-x dl-add-note" data-dl="note" aria-expanded="false" aria-controls="dl-note">Add items or notes (optional)</button></div>') +
      '</fieldset>' +
      '<div class="dl-dock"><p id="dl-save-note" class="' + (M.error ? 'dl-error' : 'dl-message') + '" role="' + (M.error ? 'alert' : 'status') + '">' + (M.error ? esc(M.error) : M.busy ? 'Saving...' : M.message ? inkLabel(M.message, 'save', 'done') : '') + '</p>' +
      '<div class="btn-row dl-actions"><button class="btn dark ink-busy-button" type="submit" data-dl="save"' + (M.busy ? ' disabled aria-busy="true"' : '') + '>' + (M.busy ? inkLabel('Saving...') : M.attempt ? 'Check and retry save' : 'Save delivery') + '</button>' +
      (!M.attempt ? '<button class="btn' + (armed('dl-clear') ? ' lk-del' : '') + '" type="button" data-dl="clear"' + (M.busy ? ' disabled' : '') + '>' + (armed('dl-clear') ? 'Tap again to clear' : 'Clear form') + '</button>' : '') + '</div></div>' +
      '<p class="hint">Saved readings are kept as recorded.</p></form>' +
      '<section class="dl-history" aria-labelledby="dl-records"><div class="dl-history-head"><h2 id="dl-records" tabindex="-1">' + (today ? 'Today\'s deliveries' : 'Delivery records') + '</h2><button class="btn" type="button" data-dl="refresh">Refresh</button></div>' +
      (admin() ? '<div class="dl-range"><label class="dl-field dl-filter" for="dl-view-day"><span class="label">From</span><input type="date" id="dl-view-day" value="' + esc(M.day) + '" max="' + T.day() + '"></label>' +
        '<label class="dl-field dl-filter" for="dl-view-to"><span class="label">To</span><input type="date" id="dl-view-to" value="' + esc(M.to) + '" min="' + esc(M.day) + '" max="' + T.day() + '"></label></div>' +
        (M.state === 'ok' && suppliersIn(M.rows).length > 1 ? '<label class="dl-field dl-filter" for="dl-sup-filter"><span class="label">Supplier</span><select id="dl-sup-filter"><option value="">All suppliers</option>' + suppliersIn(M.rows).map(function (n) { return '<option value="' + esc(n) + '"' + (same(n, M.sup) ? ' selected' : '') + '>' + esc(n) + '</option>'; }).join('') + '</select></label>' : '') : '') +
      '<p class="hint">' + esc(single() ? longDay(M.day) : M.day + ' to ' + M.to + ' (' + span() + ' days)') + (M.state === 'ok' && admin() ? ' · ' + shownRows().length + (shownRows().length === 1 ? ' delivery' : ' deliveries') : '') + '</p>' +
      (admin() && B.csv && M.state === 'ok' && shownRows().length ? '<div class="btn-row"><button class="btn" type="button" data-dl="csv">Download CSV</button></div>' : '') + (M.state === 'error' ? readLine(M.readWords || 'Could not read the delivery records.') :
        // no signal, not loaded yet: a neutral note, not a failure (the consistency sweep, step 2, 20 Nov 2026,
        // docs/colour-coding.md: waiting stays neutral) that says what still works, then only this phone's receipts
        // still waiting to send. The listener stays on and brings the list when the signal is back: no retry needed
        M.state === 'offline' ? '<p class="dl-offline" role="status">No signal. Today\'s deliveries show when the phone is back online. What you type in the form is kept: save it then.</p>' + (M.rows.length ? '<ol class="dl-receipts">' + M.rows.map(row).join('') + '</ol>' : '') :
        M.state !== 'ok' ? loading('Loading deliveries...', 'orders', 3) :
        (shownRows().length ? '<ol class="dl-receipts">' + (today ? shownRows().slice().reverse() : shownRows()).map(row).join('') + '</ol>' : '<p class="hint">' + (M.sup ? 'No deliveries from this supplier in these dates.' : single() ? 'No deliveries recorded for this date.' : 'No deliveries recorded in these dates.') + '</p>') +
        // only once the server answered for today: a supplier due by the cut-offs with no receipt of that exact name yet
        (waiting.length ? '<p class="dl-waiting"><b>Not received yet today:</b> ' + waiting.map(esc).join(', ') + '</p>' : '')) + '</section></div>';
    if (recordsFocused) M.root.querySelector('#dl-records').focus({ preventScroll: true });
    else if (focus) { var el = M.root.querySelector('[data-dl-field="' + focus + '"]'); if (el) { el.focus({ preventScroll: true }); if (pos) el.setSelectionRange(pos[0], pos[1]); } }
    else if (btn) {
      var bt = Array.prototype.filter.call(M.root.querySelectorAll('[data-dl="' + btn + '"]'), function (x) { return !btnKey || (x.getAttribute('data-name') || x.getAttribute('data-mode') || x.getAttribute('data-for') || '') === btnKey; })[0];
      if (bt && bt.getClientRects().length) bt.focus({ preventScroll: true });
    }
  }
  function rows(snap) {
    return snap.docs.map(function (d) { return Object.assign({}, d.data(), { id: d.id, pending: !!(d.metadata && d.metadata.hasPendingWrites) }); })
      .sort(function (a, b) { return b.receivedAt - a.receivedAt || b.recordedAt - a.recordedAt; });
  }
  function load(force) {
    if (!M.root || !allowed()) return;
    if (!admin()) { M.day = M.to = T.day(); M.sup = ''; }
    var wk = key() + '|' + M.day + '|' + M.to;
    if (!force && watchKey === wk && M.state !== 'error') return;
    // Refresh or Try again tapped while this same read is still out: it is coming, so no second read (20 Nov 2026)
    if (force && watchKey === wk && M.state === 'loading') return;
    unwatch(); againStop(); watchKey = wk;
    var g = ++generation, date = M.day, to = M.to, ck = date + '|' + to, live = date === T.day() && to === date;
    M.rows = []; M.state = 'loading'; draw();
    // Past records are immutable. Reuse a complete successful query of past days in this sign-in only, unless Refresh
    // is tapped. A range that reaches today is read again, since today can still change.
    if (to < T.day() && !force && M.cache[ck]) { M.rows = M.cache[ck]; M.state = 'ok'; draw(); return; }
    B.ready().then(function () {
      if (g !== generation || !allowed() || !M.root) return;
      // One query: today's listener, one past day, or the admin's From to To range (up to 92 days)
      var f = B.fs(), q = date === to ? f.query(B.colRef('deliveries'), f.where('day', '==', date)) : f.query(B.colRef('deliveries'), f.where('day', '>=', date), f.where('day', '<=', to)), last = {};
      // No signal (27 Oct 2026): Today's first answer can come from the copy in memory, which holds at most this
      // phone's unsent receipts. That is not loaded yet, never "no deliveries": 'offline' until the server answers
      // (LK_PREP.book().listSnap sets last.st; an older js/prep.js without it keeps the old behaviour). Every
      // snapshot is drawn, so "Waiting for connection" goes once a receipt is sent.
      var done = function (sn) {
        if (g !== generation || !allowed() || !M.root) return;
        if (live && B.listSnap) B.listSnap(sn, M.state, last);
        M.rows = rows(sn); M.state = last.st === 'offline' ? 'offline' : 'ok'; if (to < T.day()) M.cache[ck] = M.rows; draw();
      };
      // a failed read: the line that says so with Try again, and one try by itself later (againArm())
      var failed = function (e) { if (g !== generation) return; M.rows = []; M.state = 'error'; M.readWords = readWords(e); againArm(); draw(); };
      if (live) stop = f.onSnapshot(q, { includeMetadataChanges: true }, done, failed);
      else return f.getDocsFromServer(q).then(done, failed);
    }).catch(function (e) { if (g === generation) { M.state = 'error'; M.readWords = readWords(e); againArm(); draw(); } });
  }
  // the words name what was saved and when it came in (action-feedback rule 2): "Saved: Bidfresh delivery, 14:02"
  function saidSaved(d) { return 'Saved: ' + (String(d.supplier || '').trim() || 'the') + ' delivery, ' + T.clock(d.receivedAt) + '.'; }
  function confirmed(attempt) {
    if (M.attempt !== attempt || recorder !== identity()) return;
    // A late acknowledgement may arrive during the PIN lock. Remember it without revealing the receipt or
    // announcing success, then finish once this same identity has a valid session again.
    attempt.acknowledged = true;
    if (!allowed()) return;
    M.attempt = null; M.busy = false; M.form = form(); M.showTime = M.showNote = false; M.error = ''; M.invalid = []; M.message = saidSaved(attempt.data);
    Object.keys(M.cache).forEach(function (k) { var p = k.split('|'); if (attempt.data.day >= p[0] && attempt.data.day <= p[1]) delete M.cache[k]; });
    // shown at once in a past view that covers its day; today's live list gets it from the listener
    if (inView(attempt.data.day) && !(single() && M.day === T.day())) { M.rows = [Object.assign({ id: attempt.id, pending: false }, attempt.data)].concat(M.rows.filter(function (r) { return r.id !== attempt.id; })).sort(function (a, b) { return b.receivedAt - a.receivedAt || b.recordedAt - a.recordedAt; }); if (M.to < T.day()) M.cache[M.day + '|' + M.to] = M.rows; M.state = 'ok'; }
    draw(); B.say(M.message);
    var first = M.root && M.root.querySelector('#dl-supplier'); if (first) first.focus({ preventScroll: true });
  }
  function save() {
    if (!allowed() || M.busy) return;
    var problem = M.attempt ? null : validation();
    M.error = problem ? problem.message : ''; M.invalid = problem ? problem.fields : []; M.message = '';
    if (problem) {
      draw();
      var invalid = M.root.querySelector('[data-dl-field="' + M.invalid[0] + '"]');
      if (invalid) { invalid.focus({ preventScroll: true }); invalid.scrollIntoView({ block: 'center' }); }
      return;
    }
    var attempt = M.attempt, id = recorder, hold = M, token = {}, writeContext = B.writeContext ? B.writeContext() : null; M.saveToken = token; M.busy = true; draw();
    B.ready().then(function () {
      if (M !== hold || id !== identity() || !allowed()) throw { code: 'context' };
      if (!attempt) {
        var by = B.who() || 'owner';
        // A time in the next minute is allowed, and the rules need the record time on or after it.
        var at = receivedAt(M.form);
        attempt = { id: B.fs().doc(B.colRef('deliveries')).id, data: { day: M.form.day, receivedAt: at, recordedAt: Math.max(T.now(), at), supplier: M.form.supplier.trim(),
          chilled: shows('chilled') ? temp(M.form.chilled) : null, frozen: shows('frozen') ? temp(M.form.frozen) : null, note: M.form.note.trim(), receivedBy: P.whoName() || 'Admin', receivedById: by, by: by } };
        M.attempt = attempt;
      }
      var ref = B.docRef('deliveries', attempt.id);
      // Retry checks this exact id first (one server read). A lost acknowledgement never becomes a second receipt.
      return B.fromServer(ref).then(function (sn) {
        if (M !== hold || id !== identity() || !allowed()) throw { code: 'context' };
        if (sn.exists()) {
          var data = sn.data(), same = Object.keys(attempt.data).every(function (k) { return data[k] === attempt.data[k]; });
          if (!same) throw { code: 'conflict' };
          return;
        }
        return B.W([['set', ref, attempt.data]], writeContext);
      });
    }).then(function () { confirmed(attempt); }, function (e) {
      if (M !== hold || id !== identity() || attempt && M.attempt !== attempt) return;
      M.busy = false;
      // e.told: refused while the screen was locked (tellNo() in js/prep.js). The first send may have got there with its
      // answer lost, and only the second was refused, so the try is kept: Save looks for that same delivery first
      if (e && (e.code === 'permission-denied' && !e.told || e.code === 'conflict')) M.attempt = null;
      M.error = e && e.told && !e.unsure ? 'Not saved. Your details are kept. Tap Check and retry save: it looks for this same delivery first.' : e && e.code === 'permission-denied' ? 'The save was refused. Your details are kept. Sign in again or ask the head chef to check delivery access.' :
        'The save could not be confirmed. Your details are kept. Reconnect and retry to check the same delivery.';
      draw();
    });
    // Firestore can hold a write while offline. Keep its exact id and payload, and handle a late acknowledgement above.
    setTimeout(function () { if (M === hold && M.saveToken === token && M.busy && id === identity()) { M.busy = false; M.error = 'Still waiting for confirmation. Your details are kept. Reconnect and retry to check the same delivery.'; draw(); } }, 10000);
  }
  function tick() {
    clearTimeout(timer);
    if (!M.root) return;
    if (!allowed()) { access(); draw(); return; }
    var current = T.day();
    if (M.followToday && M.day !== current) { M.day = M.to = current; load(); }
    // an untouched form follows the clock; the What came in? choice stays as picked
    if (!dirty() && (M.form.day !== current || M.form.time !== T.clock())) { var mode = M.form.mode; M.form = form(); M.form.mode = mode; draw(); }
    timer = setTimeout(tick, 30000);
  }
  function mount(root) {
    access(); M.root = root;
    if (M.attempt && M.attempt.acknowledged) confirmed(M.attempt);
    draw(); load(); tick();
  }
  document.addEventListener('focusin', function (e) { var field = e.target.getAttribute && e.target.getAttribute('data-dl-field'); if (M.root && M.root.contains(e.target) && ['time', 'chilled', 'frozen'].indexOf(field) >= 0 && e.target.value) e.target.select(); });
  document.addEventListener('submit', function (e) { if (M.root && M.root.contains(e.target) && e.target.id === 'dl-form') { e.preventDefault(); save(); } });
  document.addEventListener('input', function (e) {
    var field = e.target.getAttribute('data-dl-field');
    if (allowed() && M.root && M.root.contains(e.target) && field && !M.busy && !M.attempt) {
      M.form[field] = e.target.value; M.message = '';
      // Clear an identified field error only when one of its correction fields changes. Ordinary typing keeps its caret.
      if (M.invalid.indexOf(field) >= 0) { M.invalid = []; M.error = ''; draw(); }
      else if (!M.error) { var note = M.root.querySelector('#dl-save-note'); if (note) note.textContent = ''; }
      if (field === 'chilled' || field === 'frozen') {
        var key = M.root.querySelector('[data-dl="sign"][data-for="' + field + '"]'), sn = M.root.querySelector('#dl-sign-note');
        if (key) key.setAttribute('aria-pressed', /^\s*-/.test(e.target.value) ? 'true' : 'false');
        if (sn) sn.textContent = signNote();
      }
      if (field === 'supplier') Array.prototype.forEach.call(M.root.querySelectorAll('[data-dl="sup"]'), function (c) { c.setAttribute('aria-pressed', same(c.getAttribute('data-name'), e.target.value) ? 'true' : 'false'); });
    }
  });
  document.addEventListener('click', function (e) {
    if (!M.root || !M.root.contains(e.target) || !allowed()) return;
    var el = e.target.closest('[data-dl]'); if (!el) return;
    var act = el.getAttribute('data-dl');
    if (act === 'records') {
      var records = M.root.querySelector('#dl-records');
      records.focus({ preventScroll: true }); records.scrollIntoView({ block: 'start' });
      return;
    }
    // Refresh, and Try again on a failed read (the same action); load() ignores a tap while the read is out
    if (act === 'refresh') load(true);
    // the book's shared CSV boundary (docs/report-exports.md): numbers stay numbers, text is marked safe; no read
    if (act === 'csv' && admin() && B.csv && M.state === 'ok') { B.csv('leichhardt-deliveries-' + M.day + (single() ? '' : '-to-' + M.to) + (M.sup ? '-' + M.sup.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') : '') + '.csv', csvRows()); return; }
    // a typed supplier, reading or note asks first (the book's two-tap helper); an untouched form clears in one tap
    if (act === 'clear' && !M.busy && !M.attempt) { if (dirty() && !arm('dl-clear')) return; M.form = form(); M.showTime = M.showNote = false; M.error = ''; M.invalid = []; M.message = ''; draw(); }
    if (M.busy || M.attempt) return;
    var d = M.form;
    // What came in? Values stay in memory when a box hides; hiddenNote() says they will not be saved
    if (act === 'mode' && d.mode !== el.getAttribute('data-mode')) {
      d.mode = el.getAttribute('data-mode'); M.message = '';
      if (M.invalid.some(function (f) { return f === 'chilled' || f === 'frozen'; })) { M.invalid = []; M.error = ''; }
      draw();
    }
    if (act === 'sup') {
      d.supplier = el.getAttribute('data-name') || ''; M.message = '';
      if (M.invalid.indexOf('supplier') >= 0) { M.invalid = []; M.error = ''; }
      draw();
    }
    if (act === 'sign') {
      var name = el.getAttribute('data-for'), v = d[name] || '';
      d[name] = /^\s*-/.test(v) ? v.replace(/^\s*-/, '') : '-' + v.replace(/^\s*\+?/, '');
      if (M.invalid.indexOf(name) >= 0) { M.invalid = []; M.error = ''; }
      M.message = ''; draw();
      // straight on to the digits: the box takes the focus with the caret at the end
      var box = M.root.querySelector('#dl-' + name); if (box) { box.focus({ preventScroll: true }); box.setSelectionRange(box.value.length, box.value.length); }
    }
    if (act === 'time') { M.showTime = !M.showTime; draw(); if (M.showTime) { var t = M.root.querySelector('#dl-time'); if (t) t.focus({ preventScroll: true }); } }
    if (act === 'note') { M.showNote = true; draw(); var n = M.root.querySelector('#dl-note'); if (n) n.focus({ preventScroll: true }); }
  });
  // What came in? is one radio group: the arrow keys move the choice, like the book's other switches
  document.addEventListener('keydown', function (e) {
    var b = e.target.closest && e.target.closest('[data-dl="mode"]');
    if (!b || !M.root || !M.root.contains(b) || !/^(ArrowLeft|ArrowRight|ArrowUp|ArrowDown|Home|End)$/.test(e.key)) return;
    e.preventDefault();
    var all = Array.prototype.slice.call(M.root.querySelectorAll('[data-dl="mode"]')), at = all.indexOf(b);
    var next = all[e.key === 'Home' ? 0 : e.key === 'End' ? all.length - 1 : (at + (/^(ArrowLeft|ArrowUp)$/.test(e.key) ? -1 : 1) + all.length) % all.length];
    next.focus({ preventScroll: true }); next.click();
  });
  document.addEventListener('change', function (e) {
    if (!M.root || !M.root.contains(e.target) || !admin()) return;
    var id = e.target.id, date = e.target.value;
    if (id === 'dl-sup-filter') { M.sup = date; draw(); return; }
    if (id !== 'dl-view-day' && id !== 'dl-view-to') return;
    if (!validDay(date) || date > T.day()) { draw(); return; }
    // the other end follows so From is never after To, and the range stays within 92 days
    if (id === 'dl-view-day') { M.day = date; if (M.to < date) M.to = date; if (span() > MAX_DAYS) M.to = shiftDay(date, MAX_DAYS - 1) > T.day() ? T.day() : shiftDay(date, MAX_DAYS - 1); }
    else { M.to = date; if (M.day > date) M.day = date; if (span() > MAX_DAYS) M.day = shiftDay(date, -(MAX_DAYS - 1)); }
    M.followToday = M.day === T.day() && M.to === T.day(); M.sup = ''; load();
  });
  ['lk-access', 'lk-who', 'lk-admin', 'lk-cfg'].forEach(function (name) { window.addEventListener(name, function () { var open = access(); if (open && M.attempt && M.attempt.acknowledged) confirmed(M.attempt); draw(); if (open && M.root && document.body.contains(M.root)) { load(); tick(); } }); });
  window.addEventListener('lk-clock', tick);
  // back online: a failed read tries once more, a moment later so Firestore has its connection back (againArm())
  window.addEventListener('online', function () { if (readAgain) setTimeout(againRun, 1500); });
  // Closing the tab asks from one place, the beforeunload in js/prep.js (24 Dec 2026). A page opened before that has a
  // js/prep.js that does not ask for this form, so the form asks itself there
  window.addEventListener('beforeunload', function (ev) { if (!(window.LK_PREP && window.LK_PREP.closeAsks) && dirty() && !(window.LK_UPDATE && window.LK_UPDATE.letGo && window.LK_UPDATE.letGo())) { ev.preventDefault(); ev.returnValue = ''; } });
  window.LK_DELIVERY = { api: 2, mount: mount, unmount: unmount, reset: reset, dirty: dirty };
})();
