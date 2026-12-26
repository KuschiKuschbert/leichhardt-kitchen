/* Cleaning: the staff daily notebook and the approved M1 chef groups and repeat-task editor. Lazy on #/cleaning.
   Opening, choosing a week or Refresh requests one bounded range through the shared kitchen bridge. No polling,
   startup read, private persistent cache or guessed task schedule. See docs/cleaning-options/brief.md. */
(function () {
  'use strict';
  var P = window.LK_PREP, T = window.LK_TIME, B = P.book(), C = P.cleaning(), esc = window.LK_APP.esc;
  // how a cleaning day reads (js/cleaning-core.js): loaded just before this page; shared with the nightly Records count
  var K = window.LK_CLEANING_CORE;
  var OPEN = 253402178400000, DAYS = [[1, 'Mon'], [2, 'Tue'], [3, 'Wed'], [4, 'Thu'], [5, 'Fri'], [6, 'Sat'], [0, 'Sun']];
  var AREAS = ['Coldroom', 'Freezer', 'Dry store', 'Oven', 'Fryers', 'Behind equipment', 'Pass', 'Shelves'];
  var closeView = null, rangeRead = null, writeRevision = 0, changeAsked = '';
  var M = blank(), dayRows = false, generation = 0, recorder = '', context = '', picker = null, popup = null, savedTimer = null, boundaryTimer = null;
  function blank() { return { root: null, view: 'today', today: T.day(), week: monday(T.day()), selected: T.day(), tasks: [], done: [], state: 'idle', error: '', readAt: 0, readAgain: false, cache: Object.create(null), range: '', pending: Object.create(null), tickErrors: Object.create(null), editor: false, draft: null, original: '', editId: '', saveBusy: false, saveState: '', saveError: '', savedText: '', archiveBusy: '', suspended: false, expanded: Object.create(null), workDrafts: Object.create(null), flowErrors: Object.create(null), flowSaved: Object.create(null), refusals: Object.create(null), importBusy: false, importError: '', importText: '', temperatureOpen: false, lead: null, leadStale: false, workGroup: '', workPage: 0, workQuery: '', workFilter: 'all', repeatPage: 0, repeatQuery: '', repeatGroup: 'all', plan: { state: 'idle', w: {}, k: {}, d: null, error: '' }, weights: false, wDraft: {}, kDraft: {}, wBusy: false, wError: '', wSaved: 0, wFilter: 'all', daysOpen: false, dDraft: null, dBusy: false, dError: '', dSaved: 0, staff: { state: 'idle' }, sug: null, sugNote: '', newW: 0, newK: '', addLoad: '', back: null, sheet: null }; }
  function shift(day, n) { return T.day(T.at(day) + n * 86400000 + 43200000); }
  function monday(day) { return shift(day, -((T.dow(T.at(day)) + 6) % 7)); }
  function dates() { return DAYS.map(function (_, i) { return shift(M.week, i); }); }
  // A day in words: "Monday 30 November", or short ("Mon 30 Nov") for a row's small line
  function longDay(day, short) { var p = day.split('-'), size = short ? 'short' : 'long'; var words = new Date(+p[0], +p[1] - 1, +p[2], 12).toLocaleDateString('en-AU', { weekday: size, day: 'numeric', month: size }); return short ? words.replace(/,/g, '') : words; }
  function shortDay(day) { var p = day.split('-'); return p[2].replace(/^0/, '') + '/' + p[1].replace(/^0/, ''); }
  function ink(text, state) { return window.LK_MOTION ? window.LK_MOTION.label(text, 'save', state || 'busy') : esc(text); }
  function loading() { return window.LK_MOTION ? window.LK_MOTION.status('Loading cleaning...', { icon: 'prep', state: 'busy', rows: 3 }) : '<p class="hint" role="status">Loading cleaning...</p>'; }
  function shown() { return !!(M.root && document.body.contains(M.root)); }
  function dirtyDraft() { return !!(M.draft && JSON.stringify(M.draft) !== M.original); }
  function workDirty(draft) { return !!(draft && (draft.newEvent || JSON.stringify([draft.checked, draft.note]) !== draft.original)); }
  function dirty() { return sheetDirty() || dirtyDraft() || weighDirty() || daysDirty() || sugDirty() || !!(M.sug && M.sug.saving) || M.wBusy || M.dBusy || M.saveBusy || M.importBusy || !!M.archiveBusy || Object.keys(M.pending).length > 0 || Object.keys(M.workDrafts).some(function (key) { return workDirty(M.workDrafts[key]); }) || !!(picker && (picker.busy || picker.selected)); }
  function busy() { return M.wBusy || M.dBusy || !!(M.sug && M.sug.saving) || M.saveBusy || M.importBusy || !!M.archiveBusy || Object.keys(M.pending).length > 0; }
  function clearReads() { generation++; M.tasks = []; M.done = []; M.cache = Object.create(null); M.state = 'idle'; M.range = ''; M.error = ''; M.readAt = 0; }
  // what was typed goes first, so a step that throws never leaves it for the next person (24 Dec 2026)
  function reset() { var root = M.root; generation++; recorder = context = ''; M = blank(); M.root = root; clearTimeout(savedTimer); clearTimeout(boundaryTimer); if (C.discardAttempt) C.discardAttempt(); closePicker(true, true); }
  function access() {
    if (!C.allowed()) {
      var lock = B.workLock && B.workLock();
      // The sign-in roster arrives before private settings on unlock. Keep the same recorder's draft hidden
      // until those settings can decide access; a confirmed disabled switch still clears a staff view.
      if (recorder && (lock && C.identity() === recorder || C.identity() === recorder && !C.permissionsReady())) { if (!M.suspended) clearReads(); M.suspended = true; M.askWho = ''; context = ''; closePicker(true, true); }
      else reset();
      return false;
    }
    var id = C.identity(); if (recorder && recorder !== id) reset(); recorder = id;
    var next = C.context(); if (M.suspended || context && context !== next) { clearReads(); closePicker(true, true); }
    M.suspended = false; context = next;
    if (C.permissionsReady() && !C.chef()) { M.view = 'today'; M.editor = false; M.draft = null; M.original = ''; }
    return true;
  }
  function range() {
    if (closeView) return [closeView.day, closeView.day];
    // Setup reuses the loaded programme and its bounded range, including an existing post-save refresh.
    // A cleared permission/date context has no range and opens today's normal pair instead.
    if (M.view === 'setup' && C.chef() && M.range) return M.range.split('|');
    return M.view === 'week' && C.chef() ? [M.week, shift(M.week, 6)] : [T.day(), T.day()];
  }
  function useData(data) {
    M.tasks = data.tasks; M.done = data.done; M.carry = data.carry || { state: 'skip' }; M.readAt = data.readAt; M.state = 'ok'; M.error = '';
    if (M.lineReset) { M.openLines = {}; M.lineReset = false; }
    // The section the page opens on (25 Nov 2026): worked out when the list is read (open, Refresh, a save's reload), never
    // on a redraw, so the list cannot reorder under a thumb. An older book without the bridge gives none.
    M.lead = leadNow(); M.dishy = dishyNow();
    if (!closeView && M.view === 'setup' && C.chef()) loadPlan();
    Object.keys(M.workDrafts).forEach(function (key) { var d = M.workDrafts[key], r = M.done.filter(function (value) { return value.task === d.task && value.day === d.day && value.flow && value.flow.slot === d.slot; })[0]; if (r && JSON.stringify([d.checked.slice().sort(), d.note.trim()]) === JSON.stringify([r.flow.checked.slice().sort(), r.flow.note])) { if (M.flowErrors[key]) { var task = M.tasks.filter(function (value) { return value.id === d.task; })[0]; M.flowSaved[key] = 'Earlier save confirmed for ' + (task ? task.text : 'this clean') + '. Checked ' + T.clock(data.readAt) + '.'; } delete M.workDrafts[key]; delete M.flowErrors[key]; } });
  }
  // Concurrent requests for the same Cleaning range and device session share the server query.
  // Keep no resolved result here. A later final handover always goes back to the server.
  function readRange(from, to, withCarry) {
    var key = [C.context(), from, to, writeRevision, !!withCarry].join('|');
    if (rangeRead && rangeRead.key === key) return rangeRead.promise;
    var next = { key: key };
    next.promise = C.load(from, to, !!withCarry).finally(function () { if (rangeRead === next) rangeRead = null; });
    rangeRead = next;
    return next.promise;
  }
  function load(force, closeLines) {
    if (!shown() || !C.allowed() || !C.permissionsReady() || (closeView && closeAccess(closeView.day, closeView.sectionId))) return;
    var r = range(), key = r.join('|');
    // A load that would read nothing returns first (2 Dec 2026): the kitchen settings arriving while a tick sends
    // remount the page, and booking a read for after the save blanked the whole list to "Loading cleaning..." for nothing.
    if (!force && M.range === key && (M.state === 'loading' || M.state === 'ok')) return;
    // A requested refresh/unlock waits for this device's writes, so an older response cannot hide a new acknowledgement.
    if (busy()) { M.readAgain = true; return; }
    M.range = key;
    // a kept list whose carried jobs were not known yet reads again, so the list from 03:00 shows on the next open
    if (!force && M.cache[key] && !carryUnknown(M.cache[key].carry)) { useData(M.cache[key]); draw(); return; }
    // a Refresh closes the opened lines once its read lands (Cleaning by day); a read that never starts closes nothing
    if (closeLines) M.lineReset = true;
    var gen = ++generation, who = C.identity(); M.state = 'loading'; M.error = ''; draw();
    // One explicit server range read on opening/selection/Refresh. The bridge enforces the role and document limits.
    readRange(r[0], r[1], !closeView).then(function (data) {
      if (gen !== generation || !C.allowed() || C.identity() !== who) return;
      M.cache[key] = data; useData(data); M.tickErrors = Object.create(null); draw();
    }, function (error) {
      if (gen !== generation || !C.allowed() || C.identity() !== who) return;
      M.state = 'error'; M.error = clnErrWords(error); M.lineReset = false; draw();
      // a failed read tries once more by itself after 5 minutes or when the signal is back, whichever is first
      // (the consistency sweep, step 2, 20 Nov 2026); a refusal for size waits for a chef instead
      if (!error || error.code !== 'too-many') clnRetryArm(gen);
    });
  }
  /* The words for a failed cleaning read (the consistency sweep, step 2, 20 Nov 2026): never the database's own
     English, and No signal only when the signal is the cause, as the rest of the book (docs/design-patterns.md). */
  function clnErrWords(error) {
    var code = error && error.code;
    if (code === 'too-many') return 'Cleaning list is too large to show safely. Ask a chef to review the schedule.';
    if (navigator.onLine === false || code === 'unavailable' || code === 'deadline-exceeded') return 'No signal. Could not check the cleaning list.';
    return 'Could not load the cleaning list. Check the connection.';
  }
  var clnRetryT = 0, clnRetryOn = null;
  function clnRetryArm(gen) {
    clearTimeout(clnRetryT); if (clnRetryOn) window.removeEventListener('online', clnRetryOn);
    var go = function () { clearTimeout(clnRetryT); window.removeEventListener('online', clnRetryOn); clnRetryOn = null; if (gen === generation && M.state === 'error' && M.root && document.body.contains(M.root)) load(true); };
    clnRetryOn = function () { setTimeout(go, 1500); };
    clnRetryT = setTimeout(go, 5 * 60000); window.addEventListener('online', clnRetryOn);
  }
  // the failed-read line, the same on every page (js/prep.js readErr): Try again is the page's own Refresh
  function clnFailLine() { return window.LK_PREP && window.LK_PREP.readErr ? window.LK_PREP.readErr(M.error, null, 'data-cln="refresh"') : '<p class="p-err p-readerr" role="status">' + esc(M.error) + ' <button type="button" class="p-link" data-cln="refresh">Try again</button></p>'; }
  function due(task, day) { return C.due(task, day); }
  /* A missed weekly or monthly job stays due until done (owner, 16 Dec 2026, docs/cleaning-schedule.md): today only, from
     the list the 03:00 run wrote (C.carried() in js/prep.js). It joins today's list with "Not done since" on its line and
     can be ticked, but Night close never waits for it (closeLists() keeps to due jobs) and other days of the week never
     show it (today's column is today's list). A section's count on the page includes it, so a section can read "1 left"
     while Night close says Done: the job is still to do. */
  function carried(task, day) { return !!(C.carried && C.carried(task, day)); }
  function onList(task, day) { return due(task, day) || carried(task, day); }
  function carryUnknown(carry) { return !!carry && (carry.state === 'missing' || carry.state === 'unknown'); }
  function since(task, day) {
    var turn = carried(task, day) && M.carry && M.carry.c ? M.carry.c[task.id] : '';
    if (!K.isDay(turn)) return carried(task, day) ? 'Not done on its last turn' : '';
    return 'Not done since ' + longDay(turn, true);
  }
  /* The chef's line when today's carried list did not come in (the reviewer, 16 Dec 2026): the 03:00 run only warns in
     its log when it fails, so after 05:00 the chef sees it here. Before 05:00 a missing list is the normal night. Only on
     the chef's list: a chef can act on it (Refresh, or tell the owner); a cook's list simply shows no carried job. */
  function carryNote(day) {
    if (day !== T.day() || teamOn() === null || !carryUnknown(M.carry) || T.now() < T.at(day) + 5 * 3600000) return '';
    return '<p class="hint cln-carry-unknown" role="status">Missed jobs from earlier days are not known yet, so they are not on this list. Tap Refresh to check again.</p>';
  }
  function tasksOn(day) { return M.tasks.filter(function (task) { return onList(task, day); }); }
  function record(task, day) { return K.record(task, day, M.done); }
  function taskById(id) { return M.tasks.filter(function (task) { return task.id === id; })[0]; }
  function occurrence(task, day) { return day + '_' + task.id; }
  function hasPlan(task) { return !!(task && task.plan); }
  function flowKey(task, day, slot) { return occurrence(task, day) + '_' + slot; }
  // a planned job's checks that day (fixed, recorded, then unsaved drafts) and their counts: the shared core
  function flowList(task, day) { return K.slots(task, day, M.done, Object.keys(M.workDrafts).map(function (key) { return M.workDrafts[key]; })); }
  function flowRecord(task, day, slot) { var item = flowList(task, day).filter(function (entry) { return entry.slot === slot; })[0]; return item ? item.record : null; }
  function flowSummary(task, day) { return K.summary(task, flowList(task, day)); }
  function workTotals(tasks, day) {
    var total = 0, complete = 0, events = 0, awaiting = 0, blocked = 0;
    tasks.forEach(function (task) { if (hasPlan(task)) { var s = flowSummary(task, day); total += s.total; complete += s.complete; events += s.events ? 1 : 0; awaiting += s.awaiting; blocked += s.blocked; } else { total++; var r = record(task, day); if (r && r.done) complete++; } });
    return { total: total, complete: complete, events: events, awaiting: awaiting, blocked: blocked };
  }
  /* A heading's count holds its width through a tick (15 Dec 2026, the third Cleaning council's K2): at Extra large text
     "0 of 1" wrapped a long heading that "1 of 1" did not, and the rows under it moved up. Digits of one width, and the done
     number keeps room for as many digits as the total (9 of 10 to 10 of 10), inline so an older saved stylesheet keeps it. */
  function countBox(text, c) {
    var m = /^(\d+)( of |\/)/.exec(text), wide = m && String(c.total).length > m[1].length;
    return '<span class="cln-group-count" style="font-variant-numeric:tabular-nums">' + (wide ? '<span style="display:inline-block;min-width:' + String(c.total).length + 'ch;text-align:right">' + m[1] + '</span>' + esc(text.slice(m[1].length)) : esc(text)) + '</span>';
  }
  /* A count in words for a cook (15 Dec 2026). A job recorded each service, prep or use is never done, and its total is
     what has been recorded, so a list of only those jobs said "0 of 0" and read as nothing due (the floor clean at the
     end of the page). It says "Record each", then how many are recorded, as Night close does. */
  function countWords(c, jobs) { return jobs && c.events === jobs ? (c.complete ? c.complete + ' recorded' : 'Record each') : c.complete + ' of ' + c.total; }
  // the words for a planned job: the core's outcome, then Not sent, Due and To do from this phone and the day
  function flowState(task, day) {
    var s = flowSummary(task, day), outcome = K.outcome(s);
    if (M.pending[occurrence(task, day)]) return 'Not sent';
    if (outcome === 'blocked') return 'Unable to complete';
    if (outcome === 'awaiting') return 'Awaiting second check';
    if (outcome === 'done') return 'Done';
    if (day > T.day()) return 'Due';
    if (outcome === 'event') return s.complete + '/' + s.total + ' recorded; record each ' + (task.plan.timing === 'use' ? 'use' : task.plan.timing === 'service' ? 'service' : task.plan.timing === 'food' ? 'prep' : 'prep and service');
    return day < T.day() ? 'Missed' : since(task, day) || 'To do';
  }
  function workDraft(task, day, item) {
    var key = flowKey(task, day, item.slot), d = M.workDrafts[key], r = item.record;
    if (!d) { var checked = r && r.flow ? r.flow.checked.slice() : [], note = r && r.flow ? r.flow.note : ''; d = M.workDrafts[key] = { task: task.id, day: day, slot: item.slot, kind: item.kind, checked: checked, note: note, original: JSON.stringify([checked, note]) }; }
    return d;
  }
  function flowLabel(item, index) { return { daily: 'Daily clean', start: 'Start of day', close: 'End of day', service: 'After service', prep: 'After prep', use: 'After use' }[item.kind] + (['service', 'prep', 'use'].indexOf(item.kind) >= 0 ? ' ' + (index + 1) : ''); }
  function workEnabled(task, day) { return day === T.day() && C.canTick() && M.state === 'ok' && onList(task, day) && !M.pending[occurrence(task, day)]; }
  var FLOW_BUTTONS = {
    perform: { style: 'btn dark', label: 'Record done', pending: 'Recording...' },
    save: { style: 'p-link', label: 'Save checks', pending: 'Saving checks...' },
    block: { style: 'p-link', label: 'Unable to complete', pending: 'Saving reason...' },
    verify: { style: 'btn dark', label: 'Confirm second check', pending: 'Saving second check...' },
    reopen: { style: 'p-link', label: 'Reopen with reason', pending: 'Reopening...' }
  };
  function flowWaiting(label, words) {
    return ' aria-busy="true" data-cln-ready-label="' + esc(label) + '"><span>' + esc(words) + '</span>';
  }
  function flowButton(action, attrs, enabled, waiting) {
    var button = FLOW_BUTTONS[action];
    return '<button type="button" class="' + button.style + '" data-cln="flow-' + action + '"' + attrs + (enabled ? '' : ' disabled') +
      (waiting === action ? flowWaiting(button.label, button.pending) : '>' + button.label) + '</button>';
  }
  function flowPanel(task, day, item, index) {
    var key = flowKey(task, day, item.slot), r = item.record, state = r && r.flow.status || 'pending', d = workDraft(task, day, item), enabled = workEnabled(task, day), editable = enabled && state !== 'complete' && state !== 'awaiting', pending = M.pending[occurrence(task, day)], checked = d.checked, all = task.plan.checks.every(function (label) { return checked.indexOf(label) >= 0; });
    var waiting = pending && pending.slot === item.slot ? pending.control : '';
    var attrs = ' data-id="' + esc(task.id) + '" data-day="' + esc(day) + '" data-slot="' + esc(item.slot) + '" data-kind="' + esc(item.kind) + '"';
    var verify = state === 'awaiting' && (C.canVerify ? C.canVerify(task) : task.plan.verifiers.indexOf(B.who()) >= 0 && C.canTick()) && (enabled || pending), statusText = { pending: 'Checks pending', blocked: 'Unable to complete', awaiting: 'Awaiting second check', complete: 'Complete' }[state];
    var reopen = enabled && (C.chef() || r && r.doneById === B.who() && r.doneAt > 0 && T.now() >= r.doneAt && T.now() - r.doneAt < 120000);
    var checker = r && r.flow.verifiedBy ? C.workers().filter(function (person) { return person.id === r.flow.verifiedBy; })[0] : null;
    return '<section class="cln-occurrence" data-cln-occurrence="' + esc(key) + '"><h4>' + esc(flowLabel(item, index)) + '<span>' + esc(waiting ? 'Not sent' : statusText) + '</span></h4>' +
      '<div class="cln-checks">' + task.plan.checks.map(function (label, n) { return '<label><input type="checkbox" data-cln-check="' + n + '"' + attrs + (checked.indexOf(label) >= 0 ? ' checked' : '') + (editable ? '' : ' disabled') + '><span>' + esc(label) + '</span></label>'; }).join('') + '</div>' +
      '<label class="field cln-work-note"><span class="label">' + (state === 'complete' || state === 'awaiting' ? 'Reason to reopen' : 'Note or reason unable to complete') + '</span><textarea data-cln-note' + attrs + ' maxlength="500" rows="2"' + (enabled ? '' : ' disabled') + '>' + esc(d.note) + '</textarea></label>' +
      (r && r.doneAt ? '<p class="hint cln-performer">Recorded by ' + esc(completionText(r)) + (r.flow.verifiedBy ? '. Second check: ' + esc(checker ? checker.name : 'Recorded checker') + ' at ' + esc(T.clock(r.flow.verifiedAt)) : '') + '</p>' : '') +
      (task.plan.verification && !task.plan.verifiers.length ? '<p class="hint">Second checker not set. ' + (C.chef() && currentOf(task) ? '<button type="button" class="p-link" data-cln="change-job" data-id="' + esc(task.id) + '" data-day="' + esc(day) + '">Choose the checker</button>' : 'A chef can choose the checker in Repeat jobs.') + '</p>' : '') +
      (day === T.day() ? '<div class="btn-row cln-work-actions">' + (state === 'complete' || state === 'awaiting' ?
        (verify ? flowButton('verify', attrs, enabled, waiting) : '') + flowButton('reopen', attrs, reopen, waiting) :
        flowButton('perform', attrs, editable && all, waiting) + flowButton('save', attrs, editable && workDirty(d), waiting) + flowButton('block', attrs, editable, waiting)) +
        (workDirty(d) && !pending ? '<button type="button" class="p-link" data-cln="flow-discard"' + attrs + '>Undo unsaved checks</button>' : '') + '</div>' : '') +
      (M.flowErrors[key] ? '<p class="p-err" role="alert">' + esc(M.flowErrors[key]) + ' <button type="button" class="p-link" data-cln="refresh">Refresh to check</button></p>' : '') +
      (M.flowSaved[key] ? '<p class="lk-stamp" role="status">' + esc(M.flowSaved[key]) + '</p>' : '') + '</section>';
  }
  function planDetails(task, day) {
    var plan = task.plan, list = flowList(task, day), key = occurrence(task, day), kinds = plan.timing === 'service' ? ['service'] : plan.timing === 'prep-service' ? ['prep', 'service'] : plan.timing === 'food' ? ['prep'] : plan.timing === 'use' ? ['use'] : [];
    var waiting = M.pending[key], canAdd = workEnabled(task, day);
    return '<div class="cln-detail" id="cln-detail-' + esc(key) + '">' + (plan.method ? '<p class="cln-method"><b>Method</b> ' + esc(plan.method) + '</p>' : '') + '<p class="hint"><b>Responsible:</b> ' + esc(plan.responsibility) + '</p>' +
      (plan.review ? '<p class="cln-review"><b>Check the procedure:</b> ' + esc(plan.review) + '</p>' : '') +
      (kinds.length ? '<p class="hint">Record every ' + (plan.timing === 'prep-service' ? 'prep and service' : plan.timing === 'food' ? 'prep, plus opening and closing checks' : kinds[0]) + '. Each one counts once it is recorded.</p>' : '') +
      (task.guide && P.featOn('guides') ? '<a class="p-link cln-guide-link" href="#/guides/' + encodeURIComponent(task.guide) + '">How to: ' + esc(task.text) + '</a>' : '') +
      list.map(function (item, index) { return flowPanel(task, day, item, list.slice(0, index).filter(function (prior) { return prior.kind === item.kind; }).length); }).join('') +
      (day === T.day() && kinds.length ? '<div class="btn-row cln-add-occurrence">' + kinds.map(function (kind) {
        var adding = waiting && waiting.control === 'add' && waiting.kind === kind;
        return '<button type="button" class="btn" data-cln="flow-add" data-id="' + esc(task.id) + '" data-day="' + esc(day) + '" data-kind="' + kind + '"' +
          (canAdd ? '' : ' disabled') + (adding ? flowWaiting('Add ' + kind + ' clean', 'Adding ' + kind + ' clean...') : '>Add ' + kind + ' clean') + '</button>';
      }).join('') + '</div>' : '') + changeLink(task, day) + '</div>';
  }
  /* Change this job (head chef, 2 Dec 2026, Chef first: docs/cleaning-change-options/brief.md). A head chef or sous chef
     changes a job from the page where they see it: the link opens the existing editor in Repeat tasks on the job's
     current version, and Back to Today brings them back to this job. No read: the loaded tasks. Changes start tomorrow,
     as every cleaning edit does, so a job already changed today says so and opens the version that starts tomorrow. */
  function currentOf(task) { return M.tasks.filter(function (t) { return t.root === task.root && t.until === OPEN; })[0] || null; }
  function changedFromTomorrow(task) { var cur = currentOf(task); return !!(cur && cur.id !== task.id && cur.from > T.at(T.day())); }
  function changeLink(task, day) {
    if (!C.chef() || M.view === 'setup' || !currentOf(task)) return '';
    return '<p class="cln-change">' + (changedFromTomorrow(task) ? '<span class="hint">Already changed. The new version starts tomorrow.</span> ' : '') + '<button type="button" class="p-link" data-cln="change-job" data-id="' + esc(task.id) + '" data-day="' + esc(day) + '">Change this job</button></p>';
  }
  /* A tick the server has just confirmed gets a short green wash on its row (1 Dec 2026): the box already shows the tick
     with Not sent while it waits, so the wash is the moment it became saved. A redraw within the 1.2 s carries on from
     where it was (a negative delay); reduced motion shows nothing more. Memory only. */
  var SAVED_LIFE = 1200, savedAt = {};
  function savedCls(key) {
    var t = savedAt[key] ? Date.now() - savedAt[key] : SAVED_LIFE;
    if (t >= SAVED_LIFE) { delete savedAt[key]; return ''; }
    return ' is-saved-now" style="animation-delay:-' + Math.max(0, Math.round(t)) + 'ms';
  }
  /* A Pack down job with checks records in one tap, every check with it (head chef, 2 Dec 2026, after the service
     council: docs/felt-taps-options/brief.md, Pack down in one tap). Its checks show as one quiet line under its name, so
     the tap says yes to words the cook can see. Only a job not started takes it: one marked Unable to complete or waiting
     for a second check, one with a second check at all, or one with checks already saved or ticked on this device opens its
     details as before, so one tap never buries a reason or runs over work in hand. The server sees the same record. */
  function packTap(task, day, slot) {
    if (!packSection(task) || !task.plan.checks.length || task.plan.verification) return false;
    var r = flowRecord(task, day, slot), flow = r && r.flow, state = flow && flow.status || 'pending';
    if (state === 'complete') return true;   // done: the box undoes it, as a one-tap job's does (recorder, 2 minutes)
    if (state !== 'pending' || flow && flow.checked && flow.checked.length) return false;
    var d = M.workDrafts[flowKey(task, day, slot)];
    return !(d && d.checked && d.checked.length);
  }
  function packChecks(task) { return '<span class="cln-checks-line">' + esc(task.plan.checks.join(' · ')) + '</span>'; }
  function planRow(task, day, under) {
    var trim = dayRows && !!under && !C.chef(), key = occurrence(task, day), open = !!M.expanded[key], summary = flowSummary(task, day), completed = summary.done && flowList(task, day)[0].record, refusedRow = refusedHere(task, day), stateText = refusedRow ? 'Refused, try again' : completed ? completionText(completed) : sayState(flowState(task, day)), how = rhythm(task), at = trim && String(task.area || '').toLowerCase() === String(task.text || '').toLowerCase() ? '' : place(task, under), meta = (how ? how + ' · ' : '') + [at, C.chef() && !task.shared ? owner(task, day) : '', task.plan.responsibility.toLowerCase() === task.area.toLowerCase() || trim && task.plan.responsibility.toLowerCase() === String(under).toLowerCase() ? '' : task.plan.responsibility].filter(Boolean).map(function (part) { return part + ' · '; }).join('') + (trim && stateText === 'To do' ? '' : stateText) + (C.chef() && changedFromTomorrow(task) ? ' · Changed from tomorrow' : ''), slot = task.plan.timing === 'close' ? 'close' : 'daily', pack = packTap(task, day, slot), quick = (!task.plan.checks.length || pack) && !task.plan.verification && !summary.events, quickRecord = quick && flowRecord(task, day, slot), quickUndo = quickRecord && quickRecord.done && C.canUndo(quickRecord);
    if (trim) meta = meta.replace(/ · $/, '');
    var quickPending = quick && M.pending[key] && M.pending[key].control === 'quick';
    return '<li class="nb-row cln-row cln-plan-row' + (refusedRow ? ' is-refused' : '') + (summary.done ? ' is-done' : '') + (M.pending[key] ? ' is-pending' : '') + savedCls(key) + '" data-id="' + esc(task.id) + '" data-cln-row="' + esc(key) + '">' +
      '<button type="button" class="nb-box" data-cln="' + (quick ? 'flow-quick' : 'details') + '" data-id="' + esc(task.id) + '" data-day="' + esc(day) + '"' + (quick ? ' data-slot="' + slot + '" data-kind="' + slot + '" aria-pressed="' + summary.done + '"' + (workEnabled(task, day) && (!summary.done || quickUndo) ? '' : ' disabled') : ' aria-expanded="' + open + '" aria-controls="cln-detail-' + esc(key) + '"') + (quickPending ? ' aria-busy="true"' : '') + ' aria-label="' + esc((quick ? summary.done ? quickUndo ? 'Undo: ' : 'Done: ' : 'Mark done: ' : open ? 'Close checks: ' : 'Open checks: ') + task.text + '. ' + sayState(flowState(task, day))) + '">' + C.box(summary.done) + '</button>' +
      '<button type="button" class="nb-main cln-task-detail" data-cln="details" data-id="' + esc(task.id) + '" data-day="' + esc(day) + '" aria-expanded="' + open + '" aria-controls="cln-detail-' + esc(key) + '" aria-label="' + esc((open ? 'Close checks and method: ' : 'Open checks and method: ') + task.text) + '"><span class="nb-t">' + esc(task.text) + '</span>' + (pack ? packChecks(task) : '') + '<span ' + metaAttrs(task) + ' title="' + esc(meta) + '">' + esc(meta) + '</span><span class="cln-detail-cue" aria-hidden="true">' + (open ? '▴' : '▾') + '</span></button>' + (open ? planDetails(task, day) : '') + '</li>';
  }
  function owner(task, day) {
    if (task.shared) return 'Shared kitchen';
    var section = C.sections().filter(function (s) { return s.id === task.section; })[0];
    return day < T.day() ? task.sectionName || section && section.name || 'Section to assign' : section && section.name || (task.sectionName ? task.sectionName + ' (reassign)' : 'Section to assign');
  }
  /* How often a job comes round, for its small line: nothing for a nightly job, "Every Monday" for one weekday, "Mon, Wed,
     Fri" for several, "Every 4 weeks" or "Every 2 days" for a repeat. templateLabel() below is the chef's setup line (every
     day listed, with the first date); this is the short form a cook reads on the row (25 Nov 2026). */
  var TEMPERATURE = 'Temperature logs must be completed first thing in the morning and before dinner service. Record them in the venue\'s temperature log.';
  var REPEATS = 'Jobs after each service, prep or use: record each one. The count only knows the ones recorded.';
  var DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  function rhythm(task) {
    var repeat = task.plan && task.plan.repeat, days = Array.isArray(task.dows) ? task.dows : [];
    if (repeat) return repeat.days % 7 ? 'Every ' + repeat.days + ' days' : repeat.days === 7 ? 'Every week' : 'Every ' + repeat.days / 7 + ' weeks';
    if (days.length >= 7 || !days.length) return '';
    if (days.length === 1) return 'Every ' + (DAY_NAMES[days[0]] || '');
    return DAYS.filter(function (day) { return days.indexOf(day[0]) >= 0; }).map(function (day) { return day[1]; }).join(', ');
  }
  /* The small line's class. A line that says how often may wrap, so its state is never cut off. The style repeats
     .cln-often from css/app.css on purpose: this page is lazy and can be newer than the saved stylesheet on a phone. */
  function metaAttrs(task) { return 'class="nb-meta' + (rhythm(task) ? ' cln-often' : '') + '" style="white-space:normal;overflow:visible;text-overflow:clip"'; }
  /* Dishy (head chef, 5 Dec 2026): today's Night KP jobs go to the section on Dishy for the day's last service. Only on
     today's page, only how the page groups them: each job stays shared in its record, in the nightly count and in Night
     close. Fixed when the list is read, as the leading section is, so nothing moves under a thumb; none set (no saved
     team, Not set, No Dishy, a section taken off), the jobs stay in Shared kitchen. No read: the bridge's saved team. */
  function dishyNow() { var d = C.dishy ? C.dishy() : null; return d && d.id ? { id: d.id, name: d.name, service: d.service } : null; }
  function dishyJob(task) { return !!task.shared && /night kp/i.test(task.plan && task.plan.responsibility || ''); }
  function dishyGroups(grouped, day) {
    var d = M.dishy, shared = grouped.filter(function (group) { return !group.own && !group.pack && !group.floors && !group.dishy && group.name === 'Shared kitchen'; })[0];
    if (day !== T.day() || !d || !shared || !C.sections().some(function (x) { return x.id === d.id; })) return grouped;
    var jobs = shared.tasks.filter(dishyJob); if (!jobs.length) return grouped;
    var out = grouped.slice(), group = { name: 'Dishy: ' + d.name, dishy: d, sec: '', tasks: jobs }, mine = !C.chef() && M.lead && M.lead.id === d.id;
    shared.tasks = shared.tasks.filter(function (task) { return !dishyJob(task); });
    if (!shared.tasks.length) out.splice(out.indexOf(shared), 1);
    if (mine) out.unshift(group); else out.splice(shared.tasks.length ? out.indexOf(shared) : out.length, 0, group);
    return out;
  }
  function packSection(task) { var id = task.plan && task.plan.template || ''; return id.indexOf('pd-hot-') === 0 ? 'Hot larder' : id.indexOf('pd-grill-') === 0 ? 'Grill' : id.indexOf('pd-pans-') === 0 ? 'Pans' : id.indexOf('pd-fry-') === 0 ? 'Fryers, salads and dessert' : ''; }
  // Fryers, salads and dessert has its own numbered Pack down since 1 Dec 2026 (head chef), tied by its sc-fry- jobs
  var PACK_GROUPS = [['hot', 'Hot larder'], ['grill', 'Grill'], ['pans', 'Pans'], ['fry', 'Fryers, salads and dessert']];
  /* Which section the page opens on: the one this shared kitchen screen is set to (step 3, 26 Nov 2026), else the one this
     person is on today. own keeps the person's own section beside a screen's, for the words and the Pack down link. */
  function leadNow() {
    var own = C.section ? C.section() : null, screen = C.screenSection ? C.screenSection() : null;
    return screen ? { id: screen.id, name: screen.name, screen: true, own: own } : own;
  }
  /* What leads a cook's page that day, from the day's groups: the leading section (first), its groups (mine), the words
     beside its name (why), and on a station screen the Pack down group tied to the cook's own section when that is
     another one (mate: Go to Pack down names that group and goes there). The order comes from what was fixed when the
     list was read (M.lead); the words and the link follow the cook's section as it is now, since they move nothing.
     A screen's section with no cleaning that day, or one since taken off the kitchen's list, gives way to the cook's
     own, as on a screen with none set. No section, or no work for it: no first, and the page keeps its usual order. */
  function leadPlan(grouped) {
    var live = function (x) { return !!x && C.sections().some(function (section) { return section.id === x.id; }); };
    var has = function (x) { return grouped.filter(function (group) { return (group.own || group.pack) && group.sec === x.id; }); };
    var lead = C.chef() ? null : M.lead, first = live(lead) ? lead : null, mine = first ? has(first) : [], why = 'Your section today', mate = null, you = '';
    if (first && first.screen && mine.length) {
      var mateNow = C.section ? C.section() : null;
      if (live(mateNow) && mateNow.id !== first.id) { why = 'This screen. You are on ' + mateNow.name + ' today'; you = mateNow.name; mate = grouped.filter(function (group) { return group.pack && group.sec === mateNow.id; })[0] || null; }
      else why = 'This screen';
    } else if (lead && lead.screen && live(lead.own) && lead.own.id !== lead.id) { first = lead.own; mine = has(first); }
    // repeats: the day has jobs recorded after each service, prep or use, so Shared kitchen carries the plain hint (design M)
    var repeats = grouped.some(function (group) { return workTotals(group.tasks, T.day()).events; });
    return { first: mine.length ? first : null, mine: mine, why: why, mate: mate, you: you, repeats: repeats };
  }
  /* Which kitchen section a Pack down group belongs to (25 Nov 2026, step 2, docs/cleaning-schedule.md). Never by name: it
     is the section a chef chose for that group's section cleaning jobs at Load (the sc-hot-, sc-grill- and sc-pans- jobs),
     and only while every one of those jobs in force that day is saved to the same live section. One job moved, the group
     left on Shared kitchen, or the section removed: no link, and Pack down stays where it was. No read: the loaded tasks. */
  function packLinks(day, programme) {
    var at = T.at(day), live = C.sections().map(function (section) { return section.id; }), out = {};
    PACK_GROUPS.forEach(function (group) {
      var ids = (programme || M.tasks).filter(function (task) { return task.from <= at && task.until > at && task.plan && String(task.plan.template || '').indexOf('sc-' + group[0] + '-') === 0; }).map(function (task) { return task.shared ? '' : task.section; });
      if (ids.length && ids[0] && live.indexOf(ids[0]) >= 0 && ids.every(function (id) { return id === ids[0]; })) out[group[1]] = ids[0];
    });
    return out;
  }
  /* The order a chef cleans down in (owner, 8 Dec 2026, js/cleaning-schedule.js closeOrder): food first, then switch off,
     then top to bottom, floors last. A schedule file from before it (a tab that loaded it earlier) keeps the numbers. */
  function chefOrder(list, numbered) {
    var source = window.LK_CLEANING_SCHEDULE;
    // a Pack down group starts in number order (a job a chef added keeps its number's place), then takes the chef's order
    if (numbered) list = list.slice().sort(function (a, b) { return String(a.plan && a.plan.template || '').localeCompare(String(b.plan && b.plan.template || '')); });
    return source && source.inCloseOrder ? source.inCloseOrder(list) : list;
  }
  function groups(tasks, day, programme) {
    var out = [], ids = [], pack = tasks.filter(function (task) { return !!packSection(task); }), floors = [], links = packLinks(day, programme);
    tasks.forEach(function (task) { if (packSection(task)) return; if (pack.length && task.plan && task.plan.template === 'c03') { floors.push(task); return; } var id = task.shared ? '_shared' : task.section, i = ids.indexOf(id); if (i < 0) { ids.push(id); out.push({ name: owner(task, day), own: !task.shared, sec: task.shared ? '' : task.section, tasks: [] }); i = out.length - 1; } out[i].tasks.push(task); });
    out.sort(function (a, b) { return a.name === 'Shared kitchen' ? 1 : b.name === 'Shared kitchen' ? -1 : a.name.localeCompare(b.name); });
    out.forEach(function (group) { group.tasks = chefOrder(group.tasks); });
    PACK_GROUPS.forEach(function (info) {
      var name = info[1], list = chefOrder(pack.filter(function (task) { return packSection(task) === name; }), true);
      if (!list.length) return;
      /* One place per job, whoever is looking: a section's own nightly jobs follow its Pack down steps (so the kick oven
         door is wiped after the oven is turned off), and its section clean keeps the jobs that come round. Only where the
         group is tied to that section; otherwise they stay under the section's own heading. */
      var sec = links[name] || '', own = sec && out.filter(function (group) { return group.own && group.sec === sec; })[0];
      if (own) { list = chefOrder(list.concat(own.tasks.filter(function (task) { return !rhythm(task); }))); own.tasks = own.tasks.filter(function (task) { return !!rhythm(task); }); if (!own.tasks.length) out.splice(out.indexOf(own), 1); }
      out.push({ name: name, pack: true, sec: sec, tasks: list });
    });
    // the floor job stays last; when a chef gives it a section, that station's Night close ends with it (1 Dec 2026)
    if (floors.length) out.push({ name: 'Floors after shelving', floors: true, sec: floors[0].shared ? '' : floors[0].section || '', tasks: floors });
    return out;
  }
  /* The words a cook reads on a row recorded each time (Cleaning design M, 15 Dec 2026): "Record each prep" before any
     record, "1 of 2 recorded; record each prep" after, never "0/0". flowState() keeps its own words for its snapshot test. */
  function sayState(text) { return text.replace(/^0\/0 recorded; record each (.+)$/, 'Record each $1').replace(/^(\d+)\/(\d+) recorded;/, '$1 of $2 recorded;'); }
  function status(task, day) {
    if (hasPlan(task)) return sayState(flowState(task, day));
    var r = record(task, day), p = M.pending[occurrence(task, day)];
    return p ? 'Not sent' : r && r.done ? 'Done' : day < T.day() ? 'Missed' : day > T.day() ? 'Due' : since(task, day) || 'To do';
  }
  function completionText(r) { return (r.worker || r.doneBy || 'Recorded') + ' · ' + T.clock(r.doneAt); }
  /* Who a tick goes to on a shared screen (head chef, 1 Dec 2026: "Credit the PIN cook"). It goes to the cook whose PIN
     is on the screen, named once above the list, with no Who did this. Someone else turns Who did this back on for each
     tick until it is turned off, the screen locks or another cook signs in (it is kept with this sign-in only). Tonight's
     live ticks named the cook signed in every time (35 of 35). A personal device always records its own cook. */
  function askWho() { return !!M.askWho && M.askWho === C.identity(); }
  function nameOf(id) { var p = id && C.workers().filter(function (x) { return x.id === id; })[0]; return p ? p.name : ''; }
  function forWho(id) { var n = C.shared() && nameOf(id); return n ? ' for ' + n : ''; }
  function whoLine() {
    if (!C.shared() || !C.canTick() || M.state !== 'ok') return '';
    var ask = askWho(), me = nameOf(B.who());
    return '<p class="cln-who"><span>' + (ask ? 'Each tick asks who did it.' : me ? 'Ticks go to <strong>' + esc(me) + '</strong>.' : 'Ticks go to the cook signed in.') + '</span>' +
      ' <button type="button" class="p-link" data-cln="who-ask" aria-pressed="' + ask + '">Someone else</button></p>';
  }
  function canAct(task, day) { return day === T.day() && C.canTick() && onList(task, day) && M.state === 'ok' && !M.pending[occurrence(task, day)] && !M.tickErrors[occurrence(task, day)]; }
  /* A row's place on its small line, unless the heading above already says it: under Grill a Grill job reads "To do",
     not "Grill · To do" (head chef, 26 Nov 2026, design M, docs/cleaning-look-options/brief.md). Chefs keep it. */
  function place(task, under) { return under && String(task.area || '').toLowerCase() === String(under).toLowerCase() ? '' : task.area; }
  function row(task, day, under) {
    if (hasPlan(task)) return planRow(task, day, under);
    var r = record(task, day), key = occurrence(task, day), p = M.pending[key], complete = p ? !p.undo : !!(r && r.done), error = M.tickErrors[key];
    var can = canAct(task, day) && (!r || !r.done || C.canUndo(r)), state = status(task, day), at = place(task, under);
    var refusedRow = !p && refusedHere(task, day), how = rhythm(task), meta = (how ? how + ' · ' : '') + (at ? at + ' · ' : '') + (C.chef() ? owner(task, day) + ' · ' : '') + (p ? 'Not sent' : refusedRow ? 'Refused, try again' : r && r.done ? completionText(r) : day === T.day() ? since(task, day) || (dayRows && under && !C.chef() ? '' : 'To do today') : state);
    meta = meta.replace(/ · $/, '');
    var label = (r && r.done ? C.canUndo(r) && day === T.day() ? 'Undo: ' : 'Done: ' : 'Mark done: ') + task.text + '. ' + meta;
    return '<li class="nb-row cln-row' + (refusedRow ? ' is-refused' : '') + (complete ? ' is-done' : '') + (p ? ' is-pending' : '') + savedCls(key) + '" data-id="' + esc(task.id) + '" data-cln-row="' + esc(key) + '">' +
      '<button type="button" class="nb-box" data-cln="tick" data-id="' + esc(task.id) + '" data-day="' + esc(day) + '" aria-pressed="' + complete + '" aria-label="' + esc(label) + '"' + (can ? '' : ' disabled') + (p ? ' aria-busy="true"' : '') + '>' + C.box(complete) + '</button>' +
      '<div class="nb-main"><span class="nb-t">' + esc(task.text) + '</span><span ' + metaAttrs(task) + ' title="' + esc(meta) + '">' + esc(meta) + '</span>' +
      (error ? '<span class="cln-row-error" role="alert">' + esc(error) + ' <button type="button" class="p-link" data-cln="refresh">Refresh</button></span>' : '') + '</div>' +
      (task.guide && P.featOn('guides') ? '<a class="nb-go cln-how" href="#/guides/' + encodeURIComponent(task.guide) + '" aria-label="How to: ' + esc(task.text) + '">How to</a>' : '') + '</li>';
  }
  /* Cleaning by day (head chef, 1 Dec 2026, docs/cleaning-day-view-options/brief.md, the council's blend). Each station's
     lists are Night close's own (closeLists()): its numbered steps and nightly jobs are Pack down, the jobs that come
     round are its section clean. No read: the loaded tasks. Kitchen order, sections with work today only. */
  function dayStations(day) {
    return C.sections().map(function (s) { var lists = closeLists(M.tasks, day, s.id, true); return { id: s.id, name: s.name, pack: lists.pack, clean: lists.clean }; })
      .filter(function (s) { return s.pack.length || s.clean.length; });
  }
  function lineToggle(key) { return [].filter.call(M.root ? M.root.querySelectorAll('[data-cln="line"]') : [], function (b) { return b.getAttribute('data-group') === key; })[0] || null; }
  /* A save that did not go through for this phone's recorder (refused, or no signal: cleaning saves are transactions),
     while its error still shows (Night close, the council's mix,
     1 Dec 2026): never a check the phone made itself (Finish every required check, Write why). One rule for the day
     page's lines, its rows and Night close's steps. */
  function refusedHere(task, day) {
    if (recorder !== C.identity()) return false;
    var key = occurrence(task, day);
    // a flow error belongs to this job through its own draft, never by the start of its key (a job called oven_door)
    return !!(M.tickErrors[key] && M.refusals[key]) || Object.keys(M.flowErrors).some(function (id) { var d = M.workDrafts[id]; return !!(M.flowErrors[id] && M.refusals[id] && d && d.task === task.id && d.day === day); });
  }
  // what a closed line must still say in words: this phone's unsent, refused and unsaved work, and the day's held states
  function lineStates(list, day) {
    var unsent = 0, refused = 0, unsaved = 0, c = workTotals(list, day), own = recorder === C.identity();
    list.forEach(function (task) {
      var key = occurrence(task, day);
      if (own && M.pending[key]) unsent++;
      if (refusedHere(task, day)) refused++;
      if (own && Object.keys(M.workDrafts).some(function (id) { var d = M.workDrafts[id]; return d.task === task.id && d.day === day && workDirty(d); })) unsaved++;
    });
    return [[unsent, ' not sent', ''], [refused, ' refused, try again', ' is-bad'], [unsaved, ' with unsaved checks', ''], [c.awaiting, ' awaiting second check', ''], [c.blocked, ' unable to complete', ' is-bad']]
      .filter(function (x) { return x[0]; }).map(function (x) { return '<span class="cln-line-state' + x[2] + '">' + x[0] + esc(x[1]) + '</span>'; }).join('');
  }
  // the button keeps its shape with an older saved stylesheet (css/app.css is in the saved shell, this page is lazy)
  var LINE_STYLE = 'display:flex;flex-wrap:wrap;align-items:center;gap:.2rem .6rem;width:100%;min-height:52px;padding:.3rem 0;border:0;background:none;text-align:left;font:inherit;color:inherit;cursor:pointer';
  // grouped and plan: the day's groups and what leads, when draw() has already worked them out for the read line
  function daily(day, grouped, plan) {
    var tasks = tasksOn(day);
    if (!tasks.length) return '<div class="cln-empty"><p class="nb-empty">' + (M.tasks.length ? 'No cleaning jobs due on this day.' : 'No cleaning jobs set yet.') + '</p><p class="hint">' + (C.chef() ? 'Set the jobs, sections and repeat days in Repeat jobs.' : 'Your chef can set the jobs and repeat days.') + '</p>' + (C.chef() ? '<button type="button" class="btn" data-cln="setup">Set repeat jobs</button>' : '') + '</div>';
    var jump = 'cln-packdown-' + day, jumped = false;
    grouped = grouped || dishyGroups(groups(tasks, day), day); plan = plan || leadPlan(grouped);
    // one group: its heading, its count and its rows. title is the heading's words; the first Pack down heading takes the
    // id that Go to Pack down moves to when there is no one Pack down block (the leading section's layout)
    function groupHTML(group, i, title, tag, note) {
      var count = workTotals(group.tasks, day), heading = tag || (group.pack ? 'h4' : 'h3'), id = 'cln-group-' + i + '-' + day;
      if (note !== undefined && group.pack && !jumped && (!plan.mate || group === plan.mate)) { jumped = true; id = jump; }
      return '<section' + (group.pack ? ' class="cln-packdown-group" data-cln-packdown-group="' + esc(group.name) + '"' : '') + ' aria-labelledby="' + id + '"><' + heading + ' class="nb-hd" id="' + id + '"' + (id === jump ? ' tabindex="-1"' : '') + '><span>' + esc(title || group.name + (group.own ? ': section clean' : '')) + '</span>' + countBox(C.chef() ? count.complete + '/' + count.total + (count.events ? ' + repeats' : '') : countWords(count, group.tasks.length), count) + '</' + heading + '>' + (note ? '<p class="hint">' + esc(note) + '</p>' : '') + '<ul class="nb-rows">' + group.tasks.map(function (task) { return row(task, day, C.chef() || group.floors ? '' : group.name); }).join('') + '</ul></section>';
    }
    /* Your section first (25 Nov 2026), Cleaning by day (head chef, 1 Dec 2026, the council's blend): the station leads with
       its Pack down, then its section clean (beside it, at the top of the right column, from 1100 px). Every other station
       is one line with its count and, in words, anything not sent, refused, unsaved, awaiting a second check or unable to
       complete; a tap opens it in place until Refresh or another person. Shared kitchen stays open; floors with no section
       stay last. A chef, a cook with no section and a section with no cleaning keep the page's usual order below. */
    var lead = plan.first, stations = lead ? dayStations(day) : [], me = lead && stations.filter(function (s) { return s.id === lead.id; })[0];
    // dayRows: the rows of this layout leave out To do, the station a heading already names, a place that repeats the job
    if (me) try { dayRows = true; return stationDay(); } finally { dayRows = false; }
    function stationDay() {
      var at = function (group) { return grouped.indexOf(group); }, open = M.openLines || {}, live = C.sections().map(function (s) { return s.id; });
      var count = function (list) { return countWords(workTotals(list, day), list.length); }, countIn = function (list) { var c = workTotals(list, day); return countBox(countWords(c, list.length), c); };
      var rows = function (list, under) { return '<ul class="nb-rows">' + list.map(function (task) { return row(task, day, under); }).join('') + '</ul>'; };
      var sub = function (title, list, under, pack, id, note) { return '<section class="cln-station-list"' + (pack ? ' data-cln-packdown-group="' + esc(under) + '"' : '') + (id ? ' aria-labelledby="' + id + '"' : '') + '><h4 class="nb-hd cln-station-hd"' + (id ? ' id="' + id + '" tabindex="-1"' : '') + '><span>' + esc(title) + '</span>' + countIn(list) + '</h4>' + (note ? '<p class="hint">' + esc(note) + '</p>' : '') + rows(list, under) + '</section>'; };
      var line = function (key, name, pack, clean, under) {
        var list = pack.concat(clean), isOpen = !!open[key], body = 'cln-line-' + key;
        return '<section class="cln-line" data-cln-line="' + esc(key) + '"><h4 class="nb-hd cln-line-hd"><button type="button" class="cln-line-toggle" data-cln="line" data-group="' + esc(key) + '" aria-expanded="' + isOpen + '" aria-controls="' + esc(body) + '" style="' + LINE_STYLE + '"><span class="cln-line-name">' + esc(name) + '</span>' + countIn(list) + '' + lineStates(list, day) + '<span class="cln-line-cue" aria-hidden="true">' + (isOpen ? '▴' : '▾') + '</span></button></h4>' +
          '<div class="cln-line-body" id="' + esc(body) + '"' + (isOpen ? '>' + (pack.length ? sub('Pack down', pack, under, true) : '') + (clean.length ? sub('Section clean', clean, under) : '') : ' hidden>') + '</div></section>';
      };
      // Dishy (5 Dec 2026): the leading section's Dishy jobs follow its own lists; anyone else sees them as their own group
      var dishy = grouped.filter(function (group) { return group.dishy && group.dishy.id === me.id; })[0] || null;
      var you = plan.you && C.section ? C.section() : null, mate = you && stations.filter(function (s) { return s.id === you.id && s !== me; })[0];
      var html = '<section class="cln-mine" aria-labelledby="cln-mine-' + day + '">' + (plan.you ? '<div class="cln-you"><b>You: ' + esc(plan.you) + (mate && mate.pack.length ? ', pack down ' + count(mate.pack) : '') + '</b>' + (mate ? '<button type="button" class="btn" data-cln="pack-down-jump" data-group="' + esc(mate.id) + '" aria-controls="cln-line-' + esc(mate.id) + '">Go to ' + esc(mate.name) + (mate.pack.length ? ' pack down' : '') + '</button>' : '') + '</div>' : '') +
        '<h3 class="cln-mine-title' + (lead.screen ? ' is-screen' : '') + '" id="cln-mine-' + day + '"><span>' + esc(lead.screen ? 'This screen: ' + me.name : me.name) + '</span>' + (lead.screen ? '' : '<small>' + esc(plan.why + (me.pack.length && me.clean.length ? ' · section clean ' + count(me.clean) : '')) + '</small>') + '</h3>' +
        (me.pack.length ? sub('Pack down', me.pack, me.name, true, 'cln-packdown-' + day, 'Food away first, then top to bottom. Floors are last.') : '') +
        '<p class="hint cln-temp-line">' + esc(TEMPERATURE) + '</p></section>' +
        (me.clean.length ? '<div class="cln-own-clean">' + sub(me.name + ': section clean', me.clean, me.name, false, 'cln-own-clean-' + day) + '</div>' : '') +
        (dishy ? '<div class="cln-own-clean cln-dishy">' + sub('Dishy at ' + dishy.dishy.service, dishy.tasks, 'Dishy', false, 'cln-dishy-' + day) + '</div>' : '') + '<div class="cln-others">';
      // groups no live station holds: Shared kitchen stays open, a list with no section link or a removed section is a line
      var left = grouped.filter(function (group) { return group !== dishy && !(group.sec && live.indexOf(group.sec) >= 0); });
      left.filter(function (group) { return !group.own && !group.pack && !group.floors; }).forEach(function (group) { html += groupHTML(group, at(group), '', '', plan.repeats ? REPEATS : undefined); });
      // the rest: each other station in kitchen order, then a list no live station holds (no section link, a removed section)
      var total = workTotals(tasksOn(day), day), lines = stations.filter(function (s) { return s !== me; }).map(function (s) { return line(s.id, s.name, s.pack, s.clean, s.name); }).join('') +
        left.filter(function (group) { return group.own || group.pack; }).map(function (group) { return line('x-' + (group.pack ? 'pack-' : 'own-') + (group.sec || group.name), group.name + (group.pack ? ': pack down' : ''), group.pack ? group.tasks : [], group.pack ? [] : group.tasks, group.name); }).join('');
      if (lines) html += '<h3 class="cln-rest-title cln-station-rest"><span>Rest of the kitchen</span><small>' + total.complete + ' of ' + total.total + ' in the kitchen</small></h3>' + lines;
      html += left.filter(function (group) { return group.floors; }).map(function (group) { return groupHTML(group, at(group)); }).join('');
      return '<div class="cln-split cln-station">' + html + '</div></div>';
    }
    var regular = '', pack = '', floors = '';
    grouped.forEach(function (group, i) { var html = groupHTML(group, i); if (group.pack) pack += html; else if (group.floors) floors += html; else regular += html; });
    return regular + (pack ? '<section class="cln-packdown" aria-labelledby="cln-packdown-' + day + '"><h3 class="cln-packdown-title" id="cln-packdown-' + day + '" tabindex="-1">Pack down</h3><p class="hint">Finish overhead shelves and frames before the final floor clean. Keep each after-service floor check separate.' + (floors ? ' Floor checks follow this list.' : '') + '</p>' + pack + '</section>' : '') + floors;
  }
  var CHEF_GROUPS = [
    ['general', 'General cleaning', 'Shared and section jobs'],
    ['hot', 'Hot larder', 'Pack down'], ['grill', 'Grill', 'Pack down'], ['pans', 'Pans', 'Pack down'], ['fry', 'Fryers, salads and dessert', 'Pack down'],
    ['floor', 'Final floor clean', 'After overhead work; each service']
  ];
  function chefGroupId(task) { var code = task.plan && task.plan.template || ''; return code.indexOf('pd-hot-') === 0 ? 'hot' : code.indexOf('pd-grill-') === 0 ? 'grill' : code.indexOf('pd-pans-') === 0 ? 'pans' : code.indexOf('pd-fry-') === 0 ? 'fry' : code === 'c03' ? 'floor' : 'general'; }
  function chefGroups(tasks) { return CHEF_GROUPS.map(function (info) { var list = tasks.filter(function (task) { return chefGroupId(task) === info[0]; }); if (info[0] !== 'general' && info[0] !== 'floor') list = chefOrder(list, true); return { id: info[0], name: info[1], hint: info[0] === 'floor' && list.length && list.every(function (task) { return task.plan && task.plan.timing === 'close'; }) ? 'After overhead work; end of night' : info[2], tasks: list }; }).filter(function (group) { return group.tasks.length; }); }
  function taskWords(task, day) { return [task.text, task.area, owner(task, day), task.plan && task.plan.responsibility || '', task.plan && task.plan.method || ''].join(' ').toLowerCase(); }
  function matchesWords(task, query, day) { var words = query.toLowerCase().trim().split(/\s+/).filter(Boolean), text = taskWords(task, day); return words.every(function (word) { return text.indexOf(word) >= 0; }); }
  function taskDone(task, day) { return hasPlan(task) ? flowSummary(task, day).done : !!(record(task, day) && record(task, day).done); }
  function workMatches(tasks, day) { return tasks.filter(function (task) { var summary = hasPlan(task) ? flowSummary(task, day) : null; return matchesWords(task, M.workQuery, day) && (M.workFilter === 'all' || M.workFilter === 'remaining' && !taskDone(task, day) || M.workFilter === 'done' && taskDone(task, day) || M.workFilter === 'blocked' && summary && summary.blocked || M.workFilter === 'awaiting' && summary && summary.awaiting); }); }
  function pager(total, page, action, group) { var last = Math.max(0, Math.ceil(total / 6) - 1); if (!total) return ''; return '<div class="cln-pager"><span role="status" tabindex="-1">' + (page * 6 + 1) + '–' + Math.min(total, page * 6 + 6) + ' of ' + total + ' jobs</span><div><button type="button" class="btn" data-cln="' + action + '" data-cln-direction="previous" data-page="' + Math.max(0, page - 1) + '" data-group="' + esc(group || '') + '"' + (!page ? ' disabled' : '') + '>Previous</button><button type="button" class="btn" data-cln="' + action + '" data-cln-direction="next" data-page="' + Math.min(last, page + 1) + '" data-group="' + esc(group || '') + '"' + (page >= last ? ' disabled' : '') + '>Next</button></div></div>'; }
  function workSearch() { return '<div class="cln-searchbar"><label class="visually-hidden" for="cln-search">Find a job</label><input id="cln-search" type="search" class="search" data-cln-control="work-query" placeholder="Find a job" value="' + esc(M.workQuery) + '"><label class="visually-hidden" for="cln-status-filter">Show</label><select id="cln-status-filter" class="cln-filter" data-cln-control="work-filter">' + [['all', 'All jobs'], ['remaining', 'Still to review'], ['blocked', 'Unable to complete'], ['awaiting', 'Awaiting second check'], ['done', 'Done']].map(function (option) { return '<option value="' + option[0] + '"' + (M.workFilter === option[0] ? ' selected' : '') + '>' + option[1] + '</option>'; }).join('') + '</select></div>'; }
  function attention(tasks, day) {
    var blocked = [], awaiting = [];
    tasks.forEach(function (task) { if (!hasPlan(task)) return; var s = flowSummary(task, day); if (s.blocked) blocked.push(task); if (s.awaiting) awaiting.push(task); });
    if (!blocked.length && !awaiting.length) return '';
    function link(list, text) { return !list.length ? '' : '<button type="button" class="p-link" data-cln="exception" data-id="' + esc(list[0].id) + '" data-day="' + esc(day) + '">' + list.length + ' ' + text + '</button>'; }
    return '<div class="cln-attention"><b>Needs attention · ' + esc(longDay(day)) + '</b>' + link(blocked, 'unable to complete') + link(awaiting, 'awaiting second check') + '</div>';
  }
  function workNotices(tasks, day) {
    var changed = [], pending = [], failed = [];
    tasks.forEach(function (task) { var key = occurrence(task, day); if (Object.keys(M.workDrafts).some(function (id) { var draft = M.workDrafts[id]; return draft.task === task.id && draft.day === day && workDirty(draft); })) changed.push(task); if (M.pending[key]) pending.push(task); if (M.tickErrors[key] || Object.keys(M.flowErrors).some(function (id) { return id.indexOf(key + '_') === 0 && M.flowErrors[id]; })) failed.push(task); });
    if (!changed.length && !pending.length && !failed.length) return '';
    function link(list, label) { return !list.length ? '' : '<button type="button" class="p-link" data-cln="exception" data-id="' + esc(list[0].id) + '" data-day="' + esc(day) + '">' + list.length + ' ' + label + ': ' + esc(list[0].text) + '</button>'; }
    return '<div class="cln-work-notices" role="status"><b>Work kept on this device</b>' + link(changed, 'with unsaved checks') + link(pending, 'not sent') + link(failed, 'to retry') + '</div>';
  }
  function chefDaily(day) {
    var tasks = tasksOn(day), grouped = chefGroups(tasks), active = M.workQuery.trim() || M.workFilter !== 'all', html = firstDateNotice() + carryNote(day) + attention(tasks, day) + workSearch(), notices = workNotices(tasks, day);
    if (!tasks.length) return html + daily(day);
    if (active) {
      var matching = workMatches(grouped.reduce(function (list, group) { return list.concat(group.tasks); }, []), day); M.workPage = Math.max(0, Math.min(M.workPage, Math.ceil(matching.length / 6) - 1));
      return html + '<p class="hint cln-filter-note" role="status">' + matching.length + (matching.length === 1 ? ' job' : ' jobs') + ' found. <button type="button" class="p-link" data-cln="clear-work">Show the whole list</button></p>' + (matching.length ? '<ul class="nb-rows">' + matching.slice(M.workPage * 6, M.workPage * 6 + 6).map(function (task) { return row(task, day); }).join('') + '</ul>' + pager(matching.length, M.workPage, 'group-page', '') : '<p class="hint">No jobs match. Clear the search or choose All jobs.</p>') + notices;
    }
    return html + '<div class="cln-work-groups">' + grouped.map(function (group) {
      /* One way of counting on every group line (Cleaning design M, 15 Dec 2026): the jobs done once a day say how many
         are left; a group of jobs recorded each time says Record each, then how many are recorded. Never "0/0 done so
         far", never "28 jobs" beside "0/27". */
      var count = workTotals(group.tasks, day), open = M.workGroup === group.id, id = 'cln-fold-' + group.id;
      var once = group.tasks.filter(function (task) { return !(hasPlan(task) && flowSummary(task, day).events); }), each = group.tasks.length - once.length, onceCount = workTotals(once, day);
      var label = day > T.day() ? group.tasks.length + ' due' : once.length ? Math.max(0, onceCount.total - onceCount.complete) + ' left' : count.complete ? count.complete + ' recorded' : 'Record each';
      var extra = [count.blocked ? count.blocked + ' unable to complete' : '', count.awaiting ? count.awaiting + ' awaiting second check' : ''].filter(Boolean).join(' · ');
      var hint = group.hint + (each && once.length ? '. Some are recorded each time.' : '') + (extra ? (each && once.length ? ' ' : ' · ') + extra : '');
      var page = open ? Math.max(0, Math.min(M.workPage, Math.ceil(group.tasks.length / 6) - 1)) : 0; if (open) M.workPage = page;
      return '<section class="cln-fold' + (group.id !== 'general' && group.id !== 'floor' ? ' cln-packdown-group' : '') + '" data-cln-group="' + group.id + '"' + (group.id !== 'general' && group.id !== 'floor' ? ' data-cln-packdown-group="' + esc(group.name) + '"' : '') + '><h3 class="nb-hd"><button type="button" class="cln-fold-toggle" data-cln="group" data-group="' + group.id + '" aria-expanded="' + open + '" aria-controls="' + id + '"><span class="cln-fold-main"><strong>' + esc(group.name) + '</strong><small>' + esc(hint) + '</small></span><span class="cln-fold-count">' + esc(label) + '</span><span class="cln-fold-cue" aria-hidden="true">' + (open ? 'Close' : 'Open jobs') + '</span></button></h3><div class="cln-fold-body" id="' + id + '"' + (open ? '' : ' hidden') + '>' + (open ? '<ul class="nb-rows">' + group.tasks.slice(page * 6, page * 6 + 6).map(function (task) { return row(task, day); }).join('') + '</ul>' + pager(group.tasks.length, page, 'group-page', group.id) : '') + '</div></section>';
    }).join('') + '</div>' + notices + (grouped.some(function (group) { return ['hot', 'grill', 'pans', 'fry'].indexOf(group.id) >= 0; }) ? '<p class="hint">Pack down: ' + grouped.filter(function (group) { return ['hot', 'grill', 'pans', 'fry'].indexOf(group.id) >= 0; }).map(function (group) { return esc(group.name); }).join(', ') + '. Finish overhead shelves and frames before the final floor clean.' + (grouped.some(function (group) { return group.id === 'floor' && group.hint.indexOf('each service') >= 0; }) ? ' Keep each after-service floor check separate.' : '') + '</p>' : '');
  }
  function weekly() {
    var days = dates();
    // the ‹ and › are the book's step chips, as on Prep's day control (the consistency sweep, step 3, 20 Nov 2026)
    return '<div class="cln-week-nav"><button type="button" class="chip nav-step" data-cln="previous" aria-label="Previous week">‹</button><span>' + esc('Week commencing ' + shortDay(M.week)) + '</span><button type="button" class="chip nav-step" data-cln="next" aria-label="Next week">›</button><button type="button" class="p-link" data-cln="this-week">This week</button></div>' +
      '<p class="hint cln-legend">Look at one day at a time. Only today can be ticked.</p>' +
      (Object.keys(M.tickErrors).length ? '<p class="p-err" role="alert">' + esc(Object.keys(M.tickErrors).map(function (key) { return M.tickErrors[key]; }).join(' ')) + ' Refresh to check the list.</p>' : '') +
      '<div class="cln-day-pick chips" role="group" aria-label="Day to view">' + days.map(function (day, i) { return '<button type="button" class="chip" data-cln="day" data-day="' + day + '" aria-pressed="' + (M.selected === day) + '">' + DAYS[i][1] + '<small>' + shortDay(day) + '</small></button>'; }).join('') + '</div><div class="cln-week-day"><h3 class="cln-selected-day">' + esc(longDay(M.selected)) + '</h3>' + chefDaily(M.selected) + '</div>';
  }
  function templateLabel(task) { var label = DAYS.filter(function (day) { return task.dows.indexOf(day[0]) >= 0; }).map(function (day) { return day[1]; }).join(', '), repeat = task.plan && task.plan.repeat; return label + (repeat ? ' · Every ' + repeat.days + ' days' + (repeat.anchor ? ' from ' + shortDay(repeat.anchor) : '; start date not set') : ''); }
  function draftFor(task) { var draft = { text: task ? task.text : '', area: task ? task.area : '', section: task ? task.section : '', shared: !!(task && task.shared), dows: task ? task.dows.slice() : [], guide: task ? task.guide || '' : '' }; if (hasPlan(task)) draft.plan = JSON.parse(JSON.stringify(task.plan)); return draft; }
  /* Only people who can do the second check are offered. A saved checker who can no longer do it stays listed, ticked
     and marked, so the chef can untick them; Save says so until they do. */
  function checkerName(id) { var person = C.workers().filter(function (p) { return p.id === id; })[0]; return person ? person.name : 'A person no longer on the team'; }
  function cannotCheck(ids) { return C.canCheck ? ids.filter(function (id) { return !C.canCheck(id); }) : []; }
  function verifierChoices(ids, attribute) {
    var offered = (C.checkers ? C.checkers() : C.workers()).map(function (person) { return { id: person.id, name: person.name, ok: true }; });
    offered = offered.concat(ids.filter(function (id) { return !offered.some(function (person) { return person.id === id; }); }).map(function (id) { return { id: id, name: checkerName(id), ok: false }; }));
    return '<div class="cln-checks cln-verifiers">' + offered.map(function (person) { return '<label><input type="checkbox" ' + attribute + '="' + esc(person.id) + '"' + (ids.indexOf(person.id) >= 0 ? ' checked' : '') + (M.saveBusy || M.importBusy ? ' disabled' : '') + '><span>' + esc(person.name) + (person.ok ? '' : ' · cannot do the second check') + '</span></label>'; }).join('') + '</div>';
  }
  function planEditor(draft) {
    if (!draft.plan) return '';
    var plan = draft.plan, timings = [['daily', 'Once each day'], ['service', 'After each service'], ['prep-service', 'After prep and each service'], ['food', 'Start of day, end of night and after prep'], ['use', 'After each use'], ['close', 'End of day']];
    return '<label class="field" for="cln-method"><span class="label">Method</span><textarea id="cln-method" data-cln-plan="method" maxlength="1000" rows="3">' + esc(plan.method) + '</textarea></label>' +
      '<label class="field" for="cln-responsibility"><span class="label">Responsible role</span><input id="cln-responsibility" data-cln-plan="responsibility" maxlength="120" value="' + esc(plan.responsibility) + '"></label>' +
      '<label class="field" for="cln-checks"><span class="label">Required checks, one per line</span><textarea id="cln-checks" data-cln-plan="checks" rows="4">' + esc(plan.checks.join('\n')) + '</textarea><span class="hint">Up to 12 checks, 160 characters each.</span></label>' +
      '<label class="field" for="cln-timing"><span class="label">When to record</span><select id="cln-timing" data-cln-plan="timing">' + timings.map(function (item) { return '<option value="' + item[0] + '"' + (plan.timing === item[0] ? ' selected' : '') + '>' + item[1] + '</option>'; }).join('') + '</select></label>' +
      (plan.repeat ? '<div class="cln-fields"><label class="field" for="cln-repeat-days"><span class="label">Repeat every how many days?</span><input type="number" id="cln-repeat-days" data-cln-repeat="days" min="2" max="30" value="' + esc(String(plan.repeat.days)) + '"></label><label class="field" for="cln-repeat-anchor"><span class="label">First due date</span><input type="date" id="cln-repeat-anchor" data-cln-repeat="anchor" value="' + esc(plan.repeat.anchor) + '"><span class="hint">No due dates are generated until this date is set. Schedule edits start tomorrow.</span></label></div>' +
        // a repeat can go back to the ticked days (head chef, 16 Dec 2026: the grill drip tray every night, not every 2 days)
        '<button type="button" class="p-link" data-cln="repeat-off">Repeat on the ticked days instead</button>' : '') +
      '<label class="field" for="cln-review"><span class="label">Procedure clarification</span><textarea id="cln-review" data-cln-plan="review" maxlength="500" rows="2">' + esc(plan.review) + '</textarea></label>' +
      (plan.verification ? '<div><span class="label">Second checkers</span><p class="hint">Choose who does the second check. Other chefs are not added automatically.</p>' + verifierChoices(plan.verifiers, 'data-cln-verifier') + '</div>' : '');
  }
  function importPanel() {
    if (!window.LK_CLEANING_SCHEDULE || !C.importTasks) return '';
    return '<details class="cln-import"' + (M.importOpen ? ' open' : '') + '><summary>Cleaning schedule: 26 jobs</summary><p class="hint">Load the cleaning schedule, then check who does each job and how. Jobs you already have and anything already ticked stay as they are. Loading it again adds only the missing jobs.</p><span class="label">Second checkers for food labelling</span><p class="hint">Choose the people who check food labelling. If nobody is chosen, the checks wait until a checker is set.</p>' + verifierChoices(M.importVerifiers || [], 'data-cln-import-verifier') +
      '<button type="button" class="btn" data-cln="import-schedule"' + (busy() || dirtyDraft() || M.state !== 'ok' ? ' disabled' : '') + '>' + (M.importBusy ? 'Loading schedule...' : 'Load cleaning schedule') + '</button>' +
      (M.importError ? '<p class="p-err" role="alert">' + esc(M.importError) + '</p>' : '') + (M.importText ? '<p class="lk-stamp" role="status">' + esc(M.importText) + '</p>' : '') + '</details>' + packImportPanel() + sectionImportPanel();
  }
  function packImportPanel() {
    var source = window.LK_CLEANING_SCHEDULE;
    if (!source || !source.packDownDrafts || !C.importTasks) return '';
    return '<details class="cln-import cln-pack-import"' + (M.packImportOpen ? ' open' : '') + '><summary>Pack down: Hot larder, Grill and Pans</summary><p class="hint">Load ' + source.packDown.length + ' pack down jobs, in order. Check each method and who does it in Repeat jobs. Jobs you already have and anything already ticked stay as they are.</p><p class="hint">Clean overhead shelves and frames before the final floor clean. Check how often each job repeats and its first date in Repeat jobs.</p><button type="button" class="btn" data-cln="import-packdown"' + (busy() || dirtyDraft() || M.state !== 'ok' ? ' disabled' : '') + '>' + (M.importBusy && M.importKind === 'packdown' ? 'Loading pack down...' : 'Load pack down schedule') + '</button>' + (M.packImportError ? '<p class="p-err" role="alert">' + esc(M.packImportError) + '</p>' : '') + (M.packImportText ? '<p class="lk-stamp" role="status">' + esc(M.packImportText) + '</p>' : '') + '</details>';
  }
  /* Section cleaning (25 Nov 2026): the head chef's own jobs for each section. The chef says which kitchen section each
     group belongs to. The section with the same name is offered first and can be changed; a group left on Shared kitchen
     loads as shared. The choice is by section id, never by matching names later. */
  function sectionChoice(group) {
    var chosen = M.importSections && M.importSections[group.id], sections = C.sections();
    if (chosen !== undefined) return chosen === '_shared' || sections.some(function (s) { return s.id === chosen; }) ? chosen : '_shared';
    var same = sections.filter(function (s) { return String(s.name).trim().toLowerCase() === group.name.toLowerCase(); })[0];
    return same ? same.id : '_shared';
  }
  // Setup says which section each Pack down opens with for a cook on that section, and when one is not tied (packLinks())
  function packLinkLine() {
    if (!M.tasks.some(function (task) { return task.until === OPEN && task.plan && /^sc-(hot|grill|pans|fry)-/.test(task.plan.template || ''); })) return '';
    var links = packLinks(T.day()), sections = C.sections();
    // the fourth list (1 Dec 2026) is named only where a chef has added its steps; the first three always are, as before
    var named = PACK_GROUPS.filter(function (group) { return group[0] !== 'fry' || M.tasks.some(function (task) { return task.until === OPEN && packSection(task) === group[1]; }); });
    return '<p class="hint cln-pack-links">' + named.map(function (group) {
      var section = sections.filter(function (item) { return item.id === links[group[1]]; })[0];
      return esc(group[1]) + ' pack down ' + (section ? 'opens with ' + esc(section.name) : 'is not tied to a section');
    }).join('. ') + '. A Pack down is tied to a section only while all of its jobs are in that one section.</p>';
  }
  function sectionImportPanel() {
    var source = window.LK_CLEANING_SCHEDULE;
    if (!source || !source.sectionDrafts || !C.importTasks) return '';
    var sections = C.sections(), monthly = source.sectionClean.filter(function (entry) { return entry.plan.repeat; }).length;
    return '<details class="cln-import cln-section-import"' + (M.sectionImportOpen ? ' open' : '') + '><summary>Section cleaning: ' + source.sectionClean.length + ' jobs</summary>' +
      '<p class="hint">Load the weekly, monthly and extra daily jobs for each section. Jobs already in Pack down are not in this list. Each job is one tap and comes up on its own days. Loading it again adds only missing jobs.</p>' +
      '<p class="hint">The cleaning list has its own section names. Choose the kitchen\'s section for each one. One left on Shared kitchen is listed under Shared kitchen.</p><div class="cln-fields">' +
      source.sectionGroups.map(function (group) {
        var chosen = sectionChoice(group);
        return '<label class="field" for="cln-import-section-' + group.id + '"><span class="label">' + esc(group.name) + '</span><select id="cln-import-section-' + group.id + '" data-cln-import-section="' + group.id + '"' + (M.importBusy ? ' disabled' : '') + '><option value="_shared"' + (chosen === '_shared' ? ' selected' : '') + '>Shared kitchen</option>' +
          sections.map(function (s) { return '<option value="' + esc(s.id) + '"' + (chosen === s.id ? ' selected' : '') + '>' + esc(s.name) + '</option>'; }).join('') + '</select></label>';
      }).join('') + '</div>' + packLinkLine() + '<p class="hint">' + monthly + ' monthly jobs repeat every 4 weeks. They come up only after a chef sets their first date in Repeat jobs.</p>' +
      '<button type="button" class="btn" data-cln="import-section"' + (busy() || dirtyDraft() || M.state !== 'ok' ? ' disabled' : '') + '>' + (M.importBusy && M.importKind === 'section' ? 'Loading section cleaning...' : 'Load section cleaning') + '</button>' +
      (M.sectionImportError ? '<p class="p-err" role="alert">' + esc(M.sectionImportError) + '</p>' : '') + (M.sectionImportText ? '<p class="lk-stamp" role="status">' + esc(M.sectionImportText) + '</p>' : '') + '</details>';
  }
  /* A repeat job with no first date is never due and never counted, so a chef is told and taken to its date (25 Nov 2026). */
  function needFirstDate() { return M.tasks.filter(function (task) { return task.until === OPEN && task.plan && task.plan.repeat && !task.plan.repeat.anchor; }); }
  function firstDateNotice() {
    var list = C.chef() && M.state === 'ok' ? needFirstDate() : [];
    if (!list.length) return '';
    return '<div class="cln-attention cln-first-date" role="status"><b>' + list.length + (list.length === 1 ? ' repeat job needs' : ' repeat jobs need') + ' a first date</b><span class="hint">Not due until a chef sets it. Choose tomorrow or later: changes start tomorrow.</span>' +
      list.slice(0, 6).map(function (task) { return '<button type="button" class="p-link" data-cln="first-date" data-id="' + esc(task.id) + '">' + esc(task.text) + '</button>'; }).join('') + '</div>';
  }
  function earlierDrafts() { return Object.keys(M.workDrafts).filter(function (key) { return M.workDrafts[key].day < T.day() && workDirty(M.workDrafts[key]); }); }
  function earlierNotice() {
    if (!earlierDrafts().length) return M.earlierCleared ? '<p class="lk-stamp cln-earlier-status" role="status" tabindex="-1">' + esc(M.earlierCleared) + '</p>' : '';
    return '<div class="cln-earlier" role="status"><p class="hint">Unsaved cleaning checks from an earlier date are still kept on this screen. They have not been recorded or backdated.</p><button type="button" class="p-link' + (B.armed && B.armed('cln-discard-earlier') ? ' lk-del' : '') + '" data-cln="discard-earlier">' + (B.armed && B.armed('cln-discard-earlier') ? 'Tap again to undo earlier checks' : 'Undo earlier unsaved checks') + '</button></div>';
  }
  function saveButton() { var changed = dirtyDraft(), state = M.saveBusy ? 'busy' : M.saveState, text = state === 'busy' ? 'Saving...' : state === 'done' ? 'Saved' : state === 'error' ? 'Try again' : 'Save cleaning job'; return '<button type="submit" class="btn dark sv-btn" data-cln="save" data-idle="Save cleaning job" data-wide="Saving..."' + (state ? ' data-sv="' + state + '"' : '') + (M.saveBusy || !changed || M.state !== 'ok' || M.editId && !taskById(M.editId) ? ' disabled' : '') + (M.saveBusy ? ' aria-busy="true"' : '') + '><span class="sv-now">' + (state === 'busy' || state === 'done' ? ink(text, state === 'done' ? 'done' : 'busy') : text) + '</span></button>'; }
  function editorForm() {
    var d = M.draft, guides = C.guides(); if (!d) return '';
    return '<form id="cln-form" class="cln-form" novalidate><fieldset' + (M.saveBusy ? ' disabled' : '') + '><legend>' + (M.editId ? 'Edit cleaning job' : 'New cleaning job') + '</legend>' +
      '<label class="field" for="cln-text"><span class="label">What needs cleaning?</span><input id="cln-text" data-cln-field="text" type="text" maxlength="160" value="' + esc(d.text) + '" required></label>' +
      '<div class="cln-fields"><label class="field" for="cln-area"><span class="label">Area or equipment</span><input id="cln-area" data-cln-field="area" type="text" list="cln-areas" maxlength="80" value="' + esc(d.area) + '" required><datalist id="cln-areas">' + AREAS.map(function (area) { return '<option value="' + esc(area) + '">'; }).join('') + '</datalist></label>' +
      '<label class="field" for="cln-section"><span class="label">Responsible section</span><select id="cln-section" data-cln-field="section" required><option value="">Choose a section</option><option value="_shared"' + (d.shared ? ' selected' : '') + '>Shared kitchen</option>' + C.sections().map(function (s) { return '<option value="' + esc(s.id) + '"' + (!d.shared && d.section === s.id ? ' selected' : '') + '>' + esc(s.name) + '</option>'; }).join('') + '</select></label></div>' +
      addDayBlock(d) +
      planEditor(d) + (P.featOn('guides') && (guides.length || d.guide) ? '<label class="field" for="cln-guide"><span class="label">How-to guide (optional)</span><select id="cln-guide" data-cln-field="guide"><option value="">No guide</option>' + (d.guide && !guides.some(function (g) { return g.id === d.guide; }) ? '<option value="' + esc(d.guide) + '" selected>Current linked guide</option>' : '') + guides.map(function (g) { return '<option value="' + esc(g.id) + '"' + (d.guide === g.id ? ' selected' : '') + '>' + esc(g.title) + '</option>'; }).join('') + '</select></label>' : '') + '</fieldset>' +
      '<p class="cln-save-note' + (M.saveError ? ' p-err' : ' hint') + '" role="' + (M.saveError ? 'alert' : 'status') + '">' + esc(M.saveError || (M.saveBusy ? 'Saving cleaning job. Not saved yet.' : M.savedText)) + '</p><div class="btn-row">' + saveButton() + '<button type="button" class="btn" data-cln="revert"' + (M.saveBusy || !dirtyDraft() ? ' disabled' : '') + '>Undo unsaved changes</button><button type="button" class="p-link' + (B.armed && B.armed('cln-cancel') ? ' lk-del' : '') + '" data-cln="cancel-edit"' + (M.saveBusy ? ' disabled' : '') + '>' + (B.armed && B.armed('cln-cancel') ? 'Tap again to discard' : 'Cancel') + '</button></div></form>';
  }
  function repeatTasks() { return chefGroups(M.tasks.filter(function (task) { return task.until === OPEN; })).reduce(function (list, group) { return list.concat(group.tasks); }, []); }
  function repeatMatches() { return repeatTasks().filter(function (task) { return (M.repeatQuery.trim() || M.repeatGroup === 'all' || chefGroupId(task) === M.repeatGroup) && matchesWords(task, M.repeatQuery, T.day()); }); }
  function editorBlock(outside) { return '<div class="cln-editor">' + (outside ? '<p class="hint cln-editor-context">Your chosen job is outside this search or page. Its changes are kept here.</p>' : '') + '<h3 class="cln-editor-title">' + esc(M.editId ? M.draft.text || 'Edit cleaning job' : 'New cleaning job') + '</h3>' + editorForm() + '</div>'; }
  /* A new job's day (head chef, 26 Nov 2026, results by section, step 4c; docs/cleaning-schedule.md, A new job's day).
     Only in the Add form and only once Cleaning is on for the team: the council chose no offers on a job that already
     has a day (m5), and while Cleaning is off Suggest the days does it in bulk. The chef gives the weight (and a kind);
     the planner (js/cleaning-plan.js, lazy) suggests a day from the saved weights, kinds and what each day takes. The
     suggestion is a default the chef sees and presses, never saved on its own (c3: no day is chosen until pressed). A
     new job starts the day it is saved, so today's chip says so: pressed, the job is due at tonight's close. The weight
     saves in the job's own batch (cleaningSave in js/prep.js). No reads: the weights are the ones read with Repeat tasks. */
  function addOn() { return !!(M.draft && !M.editId && !M.draft.plan && C.chef() && teamOn() === true); }
  function addPlanner() {
    var Pl = window.LK_CLEANING_PLAN; if (Pl && Pl.api === 1) return Pl;
    if (M.addLoad) return null;   // loading, or failed until Try again
    var model = M; M.addLoad = 'loading';
    window.LK_APP.load('js/cleaning-plan.js?v=1').then(function () { if (M !== model) return; M.addLoad = window.LK_CLEANING_PLAN && window.LK_CLEANING_PLAN.api === 1 ? '' : 'error'; patchAddDay(); },
      function () { if (M !== model) return; M.addLoad = 'error'; patchAddDay(); });
    return null;
  }
  function addSecName(d) { var sec = C.sections().filter(function (x) { return x.id === d.section; })[0]; return d.shared ? '' : sec ? sec.name : null; }
  // the section's points each night before this job (light 1, medium 2, heavy 3; no weight counts medium), and the
  // suggestion for the new job: two runs of the pure planner over the jobs already in memory
  function addPlan(d) {
    var Pl = window.LK_CLEANING_PLAN, name = addSecName(d);
    if (!Pl || Pl.api !== 1 || M.plan.state !== 'ok' || name === null || d.dows.length >= 7) return null;
    var lv = M.plan.d || LEVEL_DEFAULT, opts = { level: lv, order: 'fewest', even: false, only: 'new', needWeight: true, twoHeavy: true, cap: 5 };
    var jobs = function () { return Pl.jobsFrom(weighJobs(), { w: M.plan.w, k: M.plan.k, key: jobKey, sec: function (task) { return task.shared ? '' : owner(task, T.day()); }, clock: sugClock() }); };
    var base = Pl.plan(jobs(), opts), has = name ? (base.load.sections[name] || [0, 0, 0, 0, 0, 0, 0]).slice() : null, out = { has: has, name: name };
    if (!M.newW || d.dows.length > 3) return out;
    var list = jobs(), job = { id: '_new', key: '_new', text: d.text, sec: name, kind: M.newK, w: M.newW, per: Math.max(1, d.dows.length), days: [], every: 0, move: true };
    list.push(job);
    var r = Pl.plan(list, opts), why = r.why._new || '';
    out.noFit = /No day fits/.test(why) || !(r.days._new || []).length;
    out.days = out.noFit ? [] : r.days._new.slice().sort(function (a, b) { return DAY_ORDER.indexOf(a) - DAY_ORDER.indexOf(b); });
    out.why = why; out.heaviest = (r.heaviest || []).indexOf('_new') >= 0;
    // c3: name the sections that clean the same kind that night ("Hot larder cleans its fridges on a Monday too")
    out.mates = M.newK && out.days.length ? list.filter(function (j) { return j.id !== '_new' && j.kind === M.newK && j.sec && j.sec !== name && (r.days[j.id] || j.days || []).indexOf(out.days[0]) >= 0; }).map(function (j) { return j.sec; }).filter(function (x, i, a) { return a.indexOf(x) === i; }) : [];
    return out;
  }
  function addTag(dow, p, lv, today) {
    if (p && p.days && p.days.indexOf(dow) >= 0) return 'suggested';
    if (dow === today) return 'today';
    if (lv[dow] === 1) return 'light only';
    return p && p.has ? 'has ' + p.has[dow] : '';
  }
  function levelWords(lv) {
    var at = function (n) { return DAY_ORDER.filter(function (d) { return lv[d] === n; }).map(function (d) { return DAY_NAME[d]; }); }, light = at(1), mid = at(2), and = function (a) { return a.length > 1 ? a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1] : a[0]; };
    return (light.length ? and(light) + (light.length > 1 ? ' take' : ' takes') + ' light jobs only. ' : '') + (mid.length ? and(mid) + (mid.length > 1 ? ' take' : ' takes') + ' up to medium. ' : '');
  }
  function addDayBlock(d) {
    var on = addOn(), p = null, lv = M.plan.d || LEVEL_DEFAULT, today = T.dow(T.at(T.day()));
    if (on && M.plan.state === 'ok' && addPlanner()) p = addPlan(d);
    var chips = DAYS.map(function (day) {
      var tag = on ? addTag(day[0], p, lv, today) : '';
      return '<button type="button" class="chip' + (on ? ' cln-day-chip' : '') + '"' + (on ? ' style="display:inline-flex;flex-direction:column;align-items:center;justify-content:center;min-height:52px;line-height:1.15"' : '') + ' data-cln="repeat" data-dow="' + day[0] + '" aria-pressed="' + (d.dows.indexOf(day[0]) >= 0) + '"' + (M.saveBusy ? ' disabled' : '') + '>' + (on ? '<span>' + day[1] + '</span> <small style="font-size:.72rem;font-weight:400">' + esc(tag || '\u00a0') + '</small>' : day[1]) + '</button>';
    }).join('');
    return '<div class="cln-add-day"><div><span class="label" id="cln-repeat-label">Repeat on</span><div class="chips cln-repeat" role="group" aria-labelledby="cln-repeat-label">' + chips + '</div></div>' + (on ? addDayMore(d, p, lv, today) : '') + '</div>';
  }
  function addDayMore(d, p, lv, today) {
    var n = d.dows.length, todayName = DAY_NAME[today], box = [], tonight;
    if (M.plan.state === 'error') return '<p class="hint cln-add-note" role="status">Could not read the weights, so the book cannot suggest a day. The job still saves; give it a weight later in Weights and days.</p>';
    if (M.plan.state !== 'ok') return '<p class="hint cln-add-note" role="status">' + ink('Reading the weights...') + '</p>';
    if (n >= 7) return '<p class="hint cln-add-note">A job on every day needs no weight. Weights are for weekly and monthly jobs.</p>';
    if (M.addLoad === 'error') box.push('<span class="hint">Could not open the day planner. Choose the days yourself. <button type="button" class="p-link" data-cln="add-planner">Try again</button></span>');
    else if (!window.LK_CLEANING_PLAN) box.push('<span class="hint">' + ink('Opening the day planner...') + '</span>');
    else if (!p) box.push('<span class="hint">Choose the responsible section, and the book suggests a day.</span>');
    else if (!M.newW) box.push('<span class="hint">Choose how long it takes, and the book suggests a day.</span>');
    else if (n > 3) box.push('<span class="hint">On 4 or more days a week the book does not suggest one.</span>');
    else if (p.noFit) box.push('<b>No day fits</b><span class="hint">No ' + (n > 1 ? 'set of days' : 'day') + ' takes a ' + WEIGHTS[M.newW].toLowerCase() + ' job here under the rules. Choose ' + (n > 1 ? 'the days' : 'a day') + ' yourself.</span>');
    else {
      var same = n > 0 && d.dows.slice().sort().join() === p.days.slice().sort().join();
      box.push('<b>Suggested: ' + esc(dayWords(p.days)) + '</b><span class="hint">' + esc(sentence(p.why)) + (p.mates.length && /of its kind/.test(p.why) ? ' ' + esc(p.mates.join(' and ') + (p.mates.length > 1 ? ' clean their ' : ' cleans its ') + M.newK.toLowerCase() + ' on a ' + DAY_NAME[p.days[0]] + ' too.') : '') + (p.heaviest ? ' Pick another day if that is too much.' : '') + ' ' + (same ? 'Chosen.' : n ? 'You chose ' + esc(dayWords(d.dows.slice().sort(function (a, b) { return DAY_ORDER.indexOf(a) - DAY_ORDER.indexOf(b); }))) + '.' : 'No day is chosen until you press one.') + '</span>');
    }
    // a new job starts the day it is saved: today's chip pressed makes it due at tonight's close
    tonight = d.dows.indexOf(today) >= 0 ? '<strong class="cln-add-tonight">' + todayName + ' is today: saved now, this job is due at tonight\'s close.</strong>' : p && p.days && p.days.indexOf(today) >= 0 ? '<strong class="cln-add-tonight">' + todayName + ' is today and the suggested day: pressed, this job is due at tonight\'s close.</strong>' : '<span class="hint">' + todayName + ' is today: a new job starts the day it is saved, so pressing ' + DAYS.filter(function (x) { return x[0] === today; })[0][1] + ' makes it due tonight.</span>';
    box.push(tonight);
    if (p && p.has) box.push('<span class="hint">Under each day: the points ' + esc(p.name) + ' already has that night (light 1, medium 2, heavy 3).</span>');
    var weight = '<div class="cln-add-weight"><span class="label" id="cln-weight-label">How long it takes</span><div class="chips" role="group" aria-labelledby="cln-weight-label">' + [1, 2, 3].map(function (w) { return '<button type="button" class="chip" data-cln="add-weight" data-w="' + w + '" aria-pressed="' + (M.newW === w) + '"' + (M.saveBusy ? ' disabled' : '') + '>' + WEIGHTS[w] + '</button>'; }).join('') + '</div>' +
      '<p class="hint">' + (M.newW ? 'Your call. ' + esc(levelWords(lv)) : 'Your call. The book needs it to suggest a day.') + '</p></div>';
    var kind = '<label class="field cln-add-kind" for="cln-add-kind"><span class="label">Kind of job (optional)</span><select id="cln-add-kind" data-cln-field="addkind"' + (M.saveBusy ? ' disabled' : '') + '><option value="">None</option>' + KINDS.map(function (x) { return '<option' + (x === M.newK ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') + '</select></label>';
    return '<div class="cln-sug cln-add-sug" aria-live="polite">' + box.join('') + '</div>' + weight + kind;
  }
  // the new job's day block brought up to date in place: the day chips, the weight chips and the kind keep their nodes
  // (focus and the kind's picker stay put), and the box keeps its live region, so a new suggestion is announced. Only
  // when what the form offers changes (the weights came in, a section chosen, every day pressed) is it drawn again.
  function patchAddDay() {
    var at = M.root && M.root.querySelector('.cln-add-day'); if (!at || !M.draft) return;
    var tmp = document.createElement('div'); tmp.innerHTML = addDayBlock(M.draft); var next = tmp.firstChild;
    var shape = function (el) { return [].map.call(el.querySelectorAll('[data-cln], select, .cln-add-sug, .cln-add-note'), function (x) { return x.tagName + (x.getAttribute('data-cln') || '') + (x.getAttribute('data-dow') || x.getAttribute('data-w') || '') + (x.className === 'cln-add-note' ? x.textContent : ''); }).join(); };
    if (shape(at) !== shape(next)) {
      var a = document.activeElement, dow = a && at.contains(a) && a.getAttribute('data-dow');
      at.replaceWith(next); if (dow) { var back = next.querySelector('[data-cln="repeat"][data-dow="' + dow + '"]'); if (back) back.focus({ preventScroll: true }); } return;
    }
    [].forEach.call(next.querySelectorAll('[data-cln="repeat"], [data-cln="add-weight"]'), function (b) {
      var attr = b.hasAttribute('data-dow') ? 'data-dow' : 'data-w', old = at.querySelector('[data-cln="' + b.getAttribute('data-cln') + '"][' + attr + '="' + b.getAttribute(attr) + '"]'); if (!old) return;
      old.setAttribute('aria-pressed', b.getAttribute('aria-pressed')); old.disabled = b.disabled; if (old.innerHTML !== b.innerHTML) old.innerHTML = b.innerHTML;
    });
    ['.cln-add-sug', '.cln-add-weight > .hint'].forEach(function (sel) { var o = at.querySelector(sel), n = next.querySelector(sel); if (o && n && o.innerHTML !== n.innerHTML) o.innerHTML = n.innerHTML; });
  }
  // what a new job's save carries: its weight and kind, only for a job that comes round weekly (1 to 6 days)
  function addWeigh() { return addOn() && M.newW && M.plan.state === 'ok' && M.draft.dows.length >= 1 && M.draft.dows.length <= 6 ? { w: M.newW, k: M.newK } : null; }
  /* Weights and days (head chef, 26 Nov 2026, results by section, step 3; docs/cleaning-schedule.md, Weights and days).
     Every weekly and monthly job (K.round(): the jobs whose row says how often) as one row by section, with Light,
     Medium and Heavy and an optional kind, and one Save. The weights live in one record keyed by each job's root id,
     so a job moved to another day keeps its weight: C.planRead (1 read when a chef opens Repeat tasks, and Refresh)
     and C.planSave (one merged write of the jobs changed). A failed read is never "no weight yet": the count waits and
     Save stays off. Unsaved weights are this page's work: they count as unsent, and go with a lock or a handover. */
  var WEIGHTS = ['', 'Light', 'Medium', 'Heavy'], KINDS = ['Shelves', 'Fridges', 'Behind equipment', 'Floors', 'Drawers', 'Equipment'];
  function jobKey(task) { return typeof task.root === 'string' && task.root ? task.root : task.id; }
  function weighJobs() { return K && K.round ? M.tasks.filter(function (task) { return task.until === OPEN && K.round(task); }) : []; }
  // only the values this page knows: a weight of 1 to 3, a kind from the list. Anything else in the record is left alone
  function planClean(data) {
    var w = {}, k = {}, dw = data && data.w && typeof data.w === 'object' ? data.w : {}, dk = data && data.k && typeof data.k === 'object' ? data.k : {};
    Object.keys(dw).forEach(function (key) { if ([1, 2, 3].indexOf(dw[key]) >= 0) w[key] = dw[key]; });
    Object.keys(dk).forEach(function (key) { if (KINDS.indexOf(dk[key]) >= 0) k[key] = dk[key]; });
    var d = data && Array.isArray(data.d) && data.d.length === 7 && data.d.every(function (v) { return v === 1 || v === 2 || v === 3; }) ? data.d.slice() : null;
    return { w: w, k: k, d: d };
  }
  function weightOf(task) { var key = jobKey(task); return M.wDraft[key] || M.plan.w[key] || 0; }
  function kindOf(task) { var key = jobKey(task); return key in M.kDraft ? M.kDraft[key] : M.plan.k[key] || ''; }
  function weighChanges() {
    var w = {}, k = {}, n = {};
    Object.keys(M.wDraft).forEach(function (key) { if (M.wDraft[key] !== (M.plan.w[key] || 0)) { w[key] = M.wDraft[key]; n[key] = 1; } });
    Object.keys(M.kDraft).forEach(function (key) { if (M.kDraft[key] !== (M.plan.k[key] || '')) { k[key] = M.kDraft[key]; n[key] = 1; } });
    return { w: w, k: k, jobs: Object.keys(n).length };
  }
  function weighDirty() { return weighChanges().jobs > 0; }
  function loadPlan(force) {
    if (!C.chef() || !C.planRead || M.plan.state === 'loading' || M.plan.again || (M.plan.state === 'ok' && !force)) return;
    var gen = generation, again = M.plan.state === 'ok';
    // read again (Refresh): the list and its unsaved changes stay on screen until the answer
    if (again) { M.plan.again = true; C.planRead().then(function (data) { if (gen !== generation) return; var c = planClean(data); M.plan = { state: 'ok', w: c.w, k: c.k, d: c.d, error: '' }; if (M.weights) draw(); else { patchNotice(); patchAddDay(); } },
      function () { if (gen !== generation) return; M.plan.again = false; if (M.weights) { M.wError = 'Could not check the weights again. These are the ones read before.'; patchWeigh(); } }); return; }
    M.plan.state = 'loading'; M.plan.error = '';
    // On Repeat tasks only the one line changes (patchNotice), so the page is not drawn again under the chef's hand
    C.planRead().then(function (data) { if (gen !== generation) return; var c = planClean(data); M.plan = { state: 'ok', w: c.w, k: c.k, d: c.d, error: '' }; if (M.weights) draw(); else { patchNotice(); patchAddDay(); } },
      function (error) { if (gen !== generation) return; M.plan.state = 'error'; M.plan.error = error && error.code === 'permission-denied' ? 'Only the head chef and the sous chefs can read the weights.' : navigator.onLine === false || error && (error.code === 'unavailable' || error.code === 'deadline-exceeded') ? 'No signal.' : 'Check the connection.'; if (M.weights) draw(); else { patchNotice(); patchAddDay(); } });
  }
  function patchNotice() {
    var at = M.root && M.root.querySelector('.cln-weights-notice, .cln-weights-link'); if (!at) return;   // no line on the page: nothing to show
    var had = at.contains(document.activeElement), html = weightsNotice();
    if (!html) { at.remove(); return; }
    at.outerHTML = html; if (had) { var link = M.root.querySelector('[data-cln="weights"]'); if (link) link.focus({ preventScroll: true }); }
  }
  // the line on Repeat tasks that opens the list: how many jobs still have no weight, once the weights are read
  function weightsNotice() {
    if (!C.planRead || M.state !== 'ok') return '';
    var jobs = weighJobs(); if (!jobs.length) return '';
    var link = '<button type="button" class="p-link" data-cln="weights">Weights and days</button>';
    var none = M.plan.state === 'ok' ? jobs.filter(function (task) { return !M.plan.w[jobKey(task)]; }).length : -1;
    if (none > 0) return '<div class="cln-attention cln-weights-notice" role="status"><b>' + none + (none === 1 ? ' weekly or monthly job has' : ' weekly and monthly jobs have') + ' no weight yet</b><span class="hint">Say how long each takes at close: light, medium or heavy.</span>' + link + '</div>';
    return '<p class="hint cln-weights-link">' + (M.plan.state === 'error' ? 'Could not read the weights. ' : M.plan.state === 'ok' ? 'Every weekly and monthly job has a weight. ' : '') + link + '</p>';
  }
  function weighRow(task) {
    var w = weightOf(task), kind = kindOf(task), id = esc(task.id), name = esc(task.text);
    return '<li class="cln-template-item cln-weigh-row" role="listitem" data-template="' + id + '"><div class="cln-template-summary"><div><b>' + name + '</b><small class="cln-weigh-meta">' + esc(rhythm(task)) + (w ? '' : ' · No weight yet') + '</small></div></div>' +
      '<div class="cln-weigh-ctl"><span class="chips" role="group" aria-label="How long ' + name + ' takes">' + [1, 2, 3].map(function (n) { return '<button type="button" class="chip" data-cln="weigh" data-id="' + id + '" data-w="' + n + '" aria-pressed="' + (w === n) + '"' + (M.wBusy ? ' disabled' : '') + '>' + WEIGHTS[n] + '</button>'; }).join('') + '</span>' +
      '<label class="cln-kind"><span class="visually-hidden">Kind of job, optional: ' + name + '</span><select data-cln-kind="' + id + '"' + (M.wBusy ? ' disabled' : '') + '><option value="">Kind (optional)</option>' + KINDS.map(function (x) { return '<option' + (x === kind ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') + '</select></label></div></li>';
  }
  function weighDock() {
    var c = weighChanges(), none = weighJobs().filter(function (task) { return !M.plan.w[jobKey(task)]; }).length;   // saved, like the No weight filter
    var say = M.wError ? '<span class="cln-weigh-err" role="alert">' + esc(M.wError) + '</span>' : M.wBusy ? 'Saving ' + c.jobs + (c.jobs === 1 ? ' job...' : ' jobs...') : c.jobs ? '<b>' + c.jobs + ' not saved.</b>' + (none ? ' ' + none + ' with no weight saved yet.' : '') : M.wSaved ? '<span class="lk-stamp">Saved</span> ' + esc(T.clock(M.wSaved)) + '.' + (none ? ' ' + none + ' with no weight yet.' : '') : none ? none + ' with no weight yet.' : 'Every job has a weight.';
    return '<div class="cln-weigh-dock sv-dock"><span class="hint" role="status">' + say + '</span><span class="btn-row">' + (c.jobs && !M.wBusy ? '<button type="button" class="btn" data-cln="weights-undo">Undo changes</button>' : '') +
      '<button type="button" class="btn dark" data-cln="weights-save"' + (c.jobs && !M.wBusy && M.plan.state === 'ok' ? '' : ' disabled') + '>' + (M.wBusy ? ink('Saving...') : 'Save ' + (c.jobs || '') + (c.jobs === 1 ? ' job' : ' jobs')) + '</button></span></div>';
  }
  function weightsPage() {
    var jobs = weighJobs(), st = M.plan.state;
    var head = '<section class="nb-page cln-plan cln-weights" aria-labelledby="rtitle"><header class="nb-ph"><div><h2 class="nb-title" id="rtitle" tabindex="-1">Cleaning</h2><p class="nb-date" id="cln-plan-title" tabindex="-1">Weights and days' + (M.state === 'ok' ? ' · ' + jobs.length + ' weekly and monthly jobs' : '') + '</p></div><button type="button" class="p-link" data-cln="weights-back">Back to Repeat jobs</button></header><div class="cln-plan-body">' + readLine();
    if (M.state === 'error') return head + clnFailLine() + '</div></section>';
    if (M.state !== 'ok' || st === 'loading' || st === 'idle') return head + loading() + '</div></section>';
    if (st === 'error') return head + '<div class="p-err" role="alert">Could not read the weights. ' + esc(M.plan.error) + ' <button type="button" class="chip" data-cln="weights-retry">Try again</button></div></div></section>';
    if (!jobs.length) return head + '<p class="hint" role="status">No weekly or monthly jobs yet. Add one, or load the section cleaning list in Repeat jobs.</p></div></section>';
    if (M.wFilter === 'changes' && !(M.sug && M.sug.state === 'ready')) M.wFilter = 'all';
    var none = jobs.filter(function (task) { return !M.plan.w[jobKey(task)]; }).length, shown = M.wFilter === 'none' ? jobs.filter(function (task) { return !M.plan.w[jobKey(task)]; }) : jobs;
    var groupsOf = {}, order = [];
    shown.forEach(function (task) { var name = owner(task, T.day()); if (!groupsOf[name]) { groupsOf[name] = []; order.push(name); } groupsOf[name].push(task); });
    order.sort(function (a, b) { return (a === 'Shared kitchen' ? 1 : 0) - (b === 'Shared kitchen' ? 1 : 0) || (a < b ? -1 : a > b ? 1 : 0); });
    var sugOn = !!(M.sug && M.sug.state === 'ready'), nChanges = sugOn ? sugPending().length + M.sug.saved.length : 0;
    return head + '<p class="hint">How long each weekly or monthly job takes at close: light, medium or heavy. Nightly jobs and the numbered Pack down steps are not here.</p>' + daysBlock() + sugBlock() +
      '<div class="chips cln-weigh-filter" role="group" aria-label="Show"><button type="button" class="chip" data-cln="weights-filter" data-f="all" aria-pressed="' + (M.wFilter === 'all') + '">All ' + jobs.length + '</button>' + (sugOn ? '<button type="button" class="chip" data-cln="weights-filter" data-f="changes" aria-pressed="' + (M.wFilter === 'changes') + '">Changes ' + nChanges + '</button>' : '') + '<button type="button" class="chip" data-cln="weights-filter" data-f="none" aria-pressed="' + (M.wFilter === 'none') + '">No weight ' + none + '</button></div>' +
      (M.wFilter === 'changes' ? sugRows() + sugDock() + '</div></section>' : (shown.length ? order.map(function (name) { return '<h3 class="nb-hd cln-weigh-h">' + esc(name) + '<span>' + groupsOf[name].length + (groupsOf[name].length === 1 ? ' job' : ' jobs') + '</span></h3><ul class="cln-templates cln-weigh-list" role="list">' + groupsOf[name].map(weighRow).join('') + '</ul>'; }).join('')
        : '<p class="hint" role="status">Every weekly and monthly job has a weight.</p>') +
      weighDock() + '</div></section>');
  }
  /* What each day takes (head chef, 26 Nov 2026: "sunday Monday Wednesday and Thursday are the heavy days in my pub but
     we can let the admin decide which days are heavy load days and learn then based on what days we have more staff
     on"). Each weekday takes jobs up to light, medium or heavy; Friday and Saturday light only (his rule, 26 Nov).
     Kept in the same record as d, Sunday first. Until it is saved, the page shows his days. The chefs who set the
     weights set the days too (head chef, 26 Nov 2026: "admin, headchef or sous chef of that venue, they will know best
     when their busy days are"), each venue its own. The book suggests from staffing: how many people were on
     each weekday in the last 30 days of plans and picks (C.staffing()). Busier days with more people take heavier
     jobs; Friday and Saturday stay light whatever the roster says. A suggestion is never saved on its own. */
  var LEVEL_DEFAULT = [3, 3, 2, 3, 3, 1, 1], DAY_ORDER = [1, 2, 3, 4, 5, 6, 0], QUIET = [5, 6], DAY_NAME = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  function dayLevels() { return M.dDraft || M.plan.d || LEVEL_DEFAULT; }
  function daysDirty() { return !!M.dDraft && JSON.stringify(M.dDraft) !== JSON.stringify(M.plan.d || LEVEL_DEFAULT); }
  function canDays() { return !!(C.chef && C.chef()); }
  // a suggestion for Sunday to Thursday: a day with as many people as the middle day, or more, takes heavy; fewer, medium
  function daySuggest(s) {
    if (!s || !s.fresh || !s.avg) return null;
    var days = [0, 1, 2, 3, 4].filter(function (d) { return s.n[d] >= 3 && s.avg[d] != null; });
    if (days.length < 3) return null;
    var sorted = days.map(function (d) { return s.avg[d]; }).sort(function (a, b) { return a - b; }), mid = sorted[Math.floor(sorted.length / 2)];
    var out = [null, null, null, null, null, 1, 1];
    days.forEach(function (d) { out[d] = s.avg[d] >= mid ? 3 : 2; });
    return out;
  }
  function loadStaff() {
    if (!canDays() || !C.staffing || M.staff.state === 'loading' || M.staff.state === 'ok') return;
    var model = M; M.staff = { state: 'loading' };
    C.staffing().then(function (s) { if (M !== model) return; M.staff = Object.assign({ state: 'ok' }, s); patchDays(); },
      function () { if (M !== model) return; M.staff = { state: 'error' }; patchDays(); });
  }
  // in one short line, heaviest first: "Heavy: Mon, Wed, Thu, Sun. Medium: Tue. Light: Fri, Sat."
  function daysSummary() { var lv = dayLevels(); return [3, 2, 1].map(function (n) { var on = DAY_ORDER.filter(function (d) { return lv[d] === n; }).map(function (d) { return DAY_NAME[d].slice(0, 3); }); return on.length ? WEIGHTS[n] + ': ' + on.join(', ') + '.' : ''; }).filter(Boolean).join(' '); }
  function daysBlock() {
    if (M.plan.state !== 'ok') return '';   // drawn only from a record read from the server, never from no answer
    var lv = dayLevels(), saved = !!M.plan.d, open = M.daysOpen;
    var html = '<div class="cln-days">' + '<button type="button" class="tm-fold cln-days-fold" data-cln="days-fold" aria-expanded="' + open + '">What each day takes' + (saved ? '' : ' (not saved yet)') + '</button>';
    if (!open) return html + '<p class="hint cln-days-sum">' + esc(daysSummary()) + '</p></div>';
    var s = M.staff, sug = s.state === 'ok' ? daySuggest(s) : null;
    var staffWords = function (d) {
      if (QUIET.indexOf(d) >= 0) return 'Light only.';
      if (s.state === 'loading' || s.state === 'idle') return 'Reading the team.';
      if (s.state === 'error') return 'Could not read the team.';
      if (s.none) return 'No team count yet.';
      if (!s.fresh) return 'The team count is not up to date.';
      if (!s.n[d] || s.n[d] < 3) return 'Not enough weeks yet.';
      return 'About ' + Math.round(s.avg[d]) + ' on' + (sug && sug[d] ? '. Suggests ' + WEIGHTS[sug[d]].toLowerCase() + '.' : '.');
    };
    html += '<p class="hint">Each day takes jobs up to that weight. The book suggests from how many people were on each day in the last 30 days of Today\'s team: a day with more people takes heavier jobs. Friday and Saturday stay light.</p>' +
      '<ul class="cln-day-list" role="list">' + DAY_ORDER.map(function (d) {
        var quiet = QUIET.indexOf(d) >= 0;
        return '<li class="cln-day-row"><b>' + DAY_NAME[d] + '</b>' +
          (quiet ? '<span class="cln-day-fixed">Light</span>' : '<span class="chips" role="group" aria-label="What ' + DAY_NAME[d] + ' takes">' + [1, 2, 3].map(function (n) { return '<button type="button" class="chip" data-cln="day-level" data-dow="' + d + '" data-w="' + n + '" aria-pressed="' + (lv[d] === n) + '"' + (M.dBusy ? ' disabled' : '') + '>' + WEIGHTS[n] + '</button>'; }).join('') + '</span>') +
          '<small class="cln-day-staff">' + esc(staffWords(d)) + '</small></li>';
      }).join('') + '</ul>';
    var useful = sug && [0, 1, 2, 3, 4].some(function (d) { return sug[d] && sug[d] !== lv[d]; });
    var say = M.dError ? '<span class="cln-weigh-err" role="alert">' + esc(M.dError) + '</span>' : M.dBusy ? 'Saving the days...' : daysDirty() ? '<b>Not saved.</b>' : M.dSaved ? '<span class="lk-stamp">Saved</span> ' + esc(T.clock(M.dSaved)) + '.' : saved ? '' : 'Not saved yet: these are the starting days.';
    return html + '<div class="cln-days-save"><span class="hint" role="status">' + say + '</span><span class="btn-row">' +
      (useful && !M.dBusy ? '<button type="button" class="btn" data-cln="days-suggest">Use the suggestions</button>' : '') +
      (daysDirty() && !M.dBusy ? '<button type="button" class="btn" data-cln="days-undo">Undo</button>' : '') +
      '<button type="button" class="btn dark" data-cln="days-save"' + ((daysDirty() || !saved) && !M.dBusy && M.plan.state === 'ok' ? '' : ' disabled') + '>' + (M.dBusy ? ink('Saving...') : 'Save the days') + '</button></span></div></div>';
  }
  function patchDays() { var at = M.root && M.root.querySelector('.cln-days'); if (at) { var had = at.contains(document.activeElement) && document.activeElement.getAttribute('data-cln'), dw = document.activeElement && document.activeElement.getAttribute('data-dow'), wv = document.activeElement && document.activeElement.getAttribute('data-w'); at.outerHTML = daysBlock(); if (had) { var back = [].filter.call(M.root.querySelectorAll('.cln-days [data-cln="' + had + '"]'), function (b) { return !b.disabled && (!dw || b.getAttribute('data-dow') === dw) && (!wv || b.getAttribute('data-w') === wv); })[0] || M.root.querySelector('.cln-days [data-cln="days-save"]:not([disabled])') || M.root.querySelector('[data-cln="days-fold"]'); if (back) back.focus({ preventScroll: true }); } } patchSug(); }
  function saveDays() {
    if (!canDays() || M.dBusy || M.plan.state !== 'ok' || !C.planSave) return;
    var d = dayLevels().slice(), model = M; M.dBusy = true; M.dError = ''; patchDays();
    C.planSave(null, null, d).then(function () { if (M !== model) return; M.plan.d = d; M.dDraft = null; M.dBusy = false; M.dSaved = T.now(); patchDays(); },
      function (error) { if (M !== model) return; M.dBusy = false; M.dError = error && error.code === 'no-answer' ? MAYBE : error && error.code === 'unauthenticated' ? 'Not saved: unlock with your PIN, then press Save the days. Your change is kept here.' : error && error.code === 'permission-denied' ? 'Refused: only the head chef and the sous chefs set the days. Nothing was saved.' : 'Not saved. ' + (navigator.onLine === false ? 'No signal. ' : '') + 'Press Save the days again.'; patchDays(); });
  }
  // a weight or a kind changes this page's work without drawing it again, so nothing moves under the thumb
  function patchWeigh() { var dock = M.root && M.root.querySelector('.cln-weigh-dock'); if (dock) dock.outerHTML = weighDock(); patchSug(); }
  // the Suggest block after a weight or a kind changed: a suggestion made from the old weights is dropped, in words
  function patchSug() {
    if (!M.root) return;
    var was = M.wFilter === 'changes', had = !!M.sug;
    if (M.sug && !M.sug.saving && (weighDirty() || daysDirty() || M.sug.levels && M.sug.levels !== JSON.stringify(M.plan.d || LEVEL_DEFAULT))) { sugDrop(M.sug.saved.length ? 'A weight or a day changed: saved changes stay. Save the weight, then press Suggest the days again.' : 'A weight or a day changed: save it, then press Suggest the days again.'); var chg = M.root.querySelector('[data-cln="weights-filter"][data-f="changes"]'); if (chg) chg.remove(); }
    if (was && had && !M.sug) { draw(); var sf = M.root.querySelector('.cln-sug-wrap [role="status"]'); if (sf) { sf.setAttribute('tabindex', '-1'); sf.focus({ preventScroll: true }); } return; }
    var at = M.root.querySelector('.cln-sug-wrap'); if (at) at.outerHTML = sugBlock();
  }
  function saveWeights() {
    var c = weighChanges(); if (!c.jobs || M.wBusy || M.plan.state !== 'ok' || !C.planSave) return;
    var model = M; M.wBusy = true; M.wError = ''; draw();
    C.planSave(c.w, c.k).then(function () {
      if (M !== model) return;
      Object.keys(c.w).forEach(function (key) { M.plan.w[key] = c.w[key]; }); Object.keys(c.k).forEach(function (key) { if (c.k[key]) M.plan.k[key] = c.k[key]; else delete M.plan.k[key]; });
      M.wDraft = {}; M.kDraft = {}; M.wBusy = false; M.wSaved = T.now(); draw();
    }, function (error) {
      if (M !== model) return;
      M.wBusy = false; M.wError = error && error.code === 'no-answer' ? MAYBE : error && error.code === 'unauthenticated' ? 'Not saved: unlock with your PIN, then press Save. Your changes are kept here.' : error && error.code === 'permission-denied' ? 'Refused: only the head chef and the sous chefs change the weights. Nothing was saved.' : 'Not saved. ' + (navigator.onLine === false ? 'No signal. ' : '') + 'Your changes are kept here: press Save again.'; draw();
    });
  }
  /* Suggest the days (head chef, 26 Nov 2026, results by section, step 4b; docs/cleaning-schedule.md, Suggest the days).
     Only while Cleaning is off for the team (C.teamOn() false): after switch-on a job's day changes one at a time in
     Repeat tasks. The planner (js/cleaning-plan.js) is lazy, loaded on the press. Fewest moves (the council's m3): a dated
     job moves when its day breaks a rule that is on, or to make its section's heaviest night lighter; a monthly job with
     no first date gets one, and Pick a date sets it by hand. It plans from the saved weights
     and the saved days only, never a guessed weight. Each change sits in its row with the old day and the reason, Keep
     (not where the old day breaks a day's level) and Another day; both plan the rest again. Nothing moves until Save:
     5 jobs at a time through C.moveTasks, each row saying Saved, Refused, Not sent or Waiting to send. No reads. */
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function teamOn() { return C.teamOn ? C.teamOn() : null; }
  function sugPending() { return M.sug && M.sug.changes ? M.sug.changes.filter(function (c) { var r = M.sug.rows[c.id]; return !r || r.st !== 'saved'; }) : []; }
  function sugDirty() { return !!(M.sug && M.sug.changes && sugPending().length); }
  function sugClock() { return { at: function (day) { return T.at(day); }, dow: function (ms) { return T.dow(ms); }, day: function (ms) { return T.day(ms); } }; }
  function sugRun() {
    var Pl = window.LK_CLEANING_PLAN, s = M.sug; if (!Pl || !s) return;
    var tasks = weighJobs(), jobs = Pl.jobsFrom(tasks, { w: M.plan.w, k: M.plan.k, key: jobKey, sec: function (task) { return task.shared ? '' : owner(task, T.day()); }, clock: sugClock() });
    // a monthly date the chef picked is his: it only counts toward that weekday, and is saved as picked
    jobs.forEach(function (j) { if (s.keep[j.id]) j.move = false; if (s.pick[j.id]) { j.move = false; j.days = [T.dow(T.at(s.pick[j.id]))]; } });
    s.levels = JSON.stringify(M.plan.d || LEVEL_DEFAULT);
    // fewest moves as the council chose it (m3): a dated job moves when its day breaks a rule, or to make its section's
    // heaviest night lighter (each with Keep where its old day takes it); planning again after a save moves nothing
    var opts = { level: M.plan.d || LEVEL_DEFAULT, order: 'fewest', even: true, needWeight: true, twoHeavy: s.twoHeavy, cap: s.cap ? 5 : false, avoid: s.avoid }, out = Pl.plan(jobs, opts);
    s.jobs = jobs; s.out = out; s.state = 'ready'; s.day = T.day();
    // what the plan as it stands still breaks, in words: a kept day, a night over 5 points, a job left where it was
    s.notes = Pl.check(jobs, out.days, opts);
    s.changes = Pl.changes(jobs, out, sugClock(), T.day());
    Object.keys(s.pick).forEach(function (id) { s.changes.push({ id: id, days: [T.dow(T.at(s.pick[id]))], was: [], anchor: s.pick[id], picked: true }); });
    s.noFit = jobs.filter(function (j) { return j.move && /No day fits/.test(out.why[j.id] || ''); }).map(function (j) { return j.id; });
  }
  function sugStart() {
    if (!C.chef() || teamOn() !== false || weighDirty() || daysDirty() || M.plan.state !== 'ok') return;
    M.sug = { state: 'loading', twoHeavy: true, cap: true, keep: {}, avoid: {}, pick: {}, rows: {}, saved: [], saving: false, error: '' }; M.sugNote = ''; draw();
    var model = M, go = function () { if (M !== model || !M.sug) return; sugRun(); M.wFilter = 'changes'; draw(); var h = M.root.querySelector('.cln-sug-sum'); if (h) h.focus({ preventScroll: true }); };
    if (window.LK_CLEANING_PLAN && window.LK_CLEANING_PLAN.api === 1) { go(); return; }
    window.LK_APP.load('js/cleaning-plan.js?v=1').then(function () { if (!window.LK_CLEANING_PLAN || window.LK_CLEANING_PLAN.api !== 1) throw new Error('planner'); go(); },
      function () { if (M !== model || !M.sug) return; M.sug.state = 'error'; draw(); });
  }
  function sugDrop(note) { M.sug = null; M.sugNote = note || ''; if (M.wFilter === 'changes') M.wFilter = 'all'; }
  function dayWords(days) { return days.map(function (d) { return DAY_NAME[d]; }).join(' and '); }
  function dateWords(day) { var p = day.split('-'); return DAY_NAME[T.dow(T.at(day))] + ' ' + (+p[2]) + ' ' + MONTHS[+p[1] - 1]; }
  function sentence(text) { return text ? text.charAt(0).toUpperCase() + text.slice(1) + '.' : ''; }
  // the block under What each day takes: the button, or why there is none
  function sugBlock() { return '<div class="cln-sug-wrap">' + sugInner() + '</div>'; }
  function sugInner() {
    var on = teamOn(); if (on === null || M.plan.state !== 'ok') return '';
    if (on) return '<div class="cln-attention cln-sug-off" role="status"><b>Cleaning is on</b><span class="hint">The book now suggests a day for new jobs only, in Add cleaning job. A job that has a day stays there until you open it and change it.</span></div>';
    var s = M.sug, wait = weighDirty() || daysDirty();
    if (!s) return '<div class="cln-sug-start">' + (M.sugNote ? '<p class="hint" role="status">' + esc(M.sugNote) + '</p>' : '') + '<p class="hint">Cleaning is off for the team, so the book can suggest a day for each weekly and monthly job. It moves as few as it can. Nothing moves until you save.</p>' +
      '<button type="button" class="btn" data-cln="sug-start"' + (wait ? ' disabled' : '') + '>Suggest the days</button>' + (wait ? '<p class="hint" role="status">Save the weights and the days first.</p>' : '') + '</div>';
    if (s.state === 'loading') return '<div class="cln-sug-start" role="status">' + ink('Working out the days...') + '</div>';
    if (s.state === 'error') return '<div class="cln-sug-start"><p class="p-err" role="alert">Could not open the day planner. Check the connection.</p><button type="button" class="btn" data-cln="sug-start">Try again</button></div>';
    var pend = sugPending(), moves = pend.filter(function (c) { return c.was.length; }).length, firsts = pend.length - moves, noW = s.out.noWeight.length;
    var head = s.saved.length ? s.saved.length + ' of ' + (s.saved.length + pend.length) + ' changes saved' : pend.length ? 'The book suggests ' + pend.length + (pend.length === 1 ? ' change' : ' changes') : 'Every weighed job\'s day already fits';
    var bits = [];
    if (moves) bits.push(moves + (moves === 1 ? ' job moves' : ' jobs move') + ' to another day.');
    if (firsts) bits.push(firsts + (firsts === 1 ? ' monthly job gets' : ' monthly jobs get') + ' a first date.');
    if (s.noFit.length) bits.push(s.noFit.length + (s.noFit.length === 1 ? ' job has' : ' jobs have') + ' no day that fits.');
    bits.push(s.saved.length ? 'A saved day starts tomorrow.' : 'Nothing is saved yet. A saved day starts tomorrow.');
    return '<div class="cln-attention cln-sug-sum" tabindex="-1" role="status"><b>' + esc(head) + '</b><span class="hint">' + esc(bits.join(' ')) + '</span>' +
      (s.notes.length ? '<span class="hint cln-sug-notes"><b>Still against a rule:</b> ' + esc(s.notes.slice(0, 4).join('. ') + '.' + (s.notes.length > 4 ? ' And ' + (s.notes.length - 4) + ' more.' : '')) + '</span>' : '') +
      (noW ? '<span class="hint">' + noW + (noW === 1 ? ' job has' : ' jobs have') + ' no weight yet, so ' + (noW === 1 ? 'it is' : 'they are') + ' not planned. The book never guesses a weight. <button type="button" class="p-link" data-cln="weights-filter" data-f="none">Weigh ' + (noW === 1 ? 'it' : 'them') + ' first</button></span>' : '') + '</div>' +
      '<div class="cln-sug-rules"><span class="label" id="cln-sug-rules-l">Suggested rules, yours to keep or drop</span><span class="chips" role="group" aria-labelledby="cln-sug-rules-l">' +
      '<button type="button" class="chip" data-cln="sug-rule" data-rule="twoHeavy" aria-pressed="' + s.twoHeavy + '"' + (s.saving ? ' disabled' : '') + '>No section gets two heavy jobs on one night</button>' +
      '<button type="button" class="chip" data-cln="sug-rule" data-rule="cap" aria-pressed="' + s.cap + '"' + (s.saving ? ' disabled' : '') + '>A section\'s night over 5 points is too heavy</button></span></div>';
  }
  function sugTag(r) {
    if (!r) return '';
    if (r.st === 'saved') return '<p class="cln-sug-state"><span class="lk-stamp">Saved</span> ' + esc(T.clock(r.at)) + '. Starts tomorrow.</p>';
    if (r.st === 'wait') return '<p class="cln-sug-state hint">Waiting to send.</p>';
    if (r.st === 'busy') return '<p class="cln-sug-state hint">' + ink('Sending...') + '</p>';
    if (r.st === 'unsent') return '<p class="cln-sug-state"><b>Not sent.</b> ' + esc(r.msg) + '</p>';
    return '<p class="cln-sug-state cln-weigh-err" role="alert">Refused. ' + esc(r.msg) + '</p>';
  }
  function sugRowFor(task, inner, state) {
    var w = weightOf(task), kind = kindOf(task);
    return '<li class="cln-template-item cln-sug-row" role="listitem" data-template="' + esc(task.id) + '"><div class="cln-template-summary"><div><b>' + esc(task.text) + '</b><small class="cln-weigh-meta">' + esc([owner(task, T.day()), rhythm(task), WEIGHTS[w] || 'No weight', kind].filter(Boolean).join(' · ')) + '</small></div></div>' +
      '<div class="cln-sug">' + inner + '</div>' + state + '</li>';
  }
  function sugRows() {
    var s = M.sug, Pl = s, busyNow = s.saving, rows = [];
    s.saved.forEach(function (x) { var task = taskById(x.taskId) || x.task; rows.push(sugRowFor(task, '<b>' + esc(x.title) + '</b><p class="hint">' + esc(sentence(x.why)) + '</p>', sugTag(s.rows[x.id]))); });
    s.changes.forEach(function (c) {
      var r = s.rows[c.id]; if (r && r.st === 'saved') return;
      var task = taskById(c.id); if (!task) return;
      var why = c.picked ? 'you picked this date' : Pl.out.why[c.id] || '', breaks = /^\w+ takes up to /.test(why), every = task.plan && task.plan.repeat ? task.plan.repeat.days : 0;
      var title = c.anchor ? dateWords(c.anchor) + ', then every ' + (every % 7 ? every + ' days' : every / 7 + ' weeks') : dayWords(c.days) + ', was ' + dayWords(c.was);
      // a monthly job: Pick a date (from tomorrow) as drawn in m3; a picked date offers Suggest again
      var pick = c.anchor ? '<label class="cln-sug-pick"><span class="label">Pick a date</span><input type="date" data-cln-sugdate="' + esc(c.id) + '" min="' + esc(shift(T.day(), 1)) + '" value="' + esc(c.anchor) + '"></label>' : '';
      var ctl = busyNow || r && r.st === 'busy' ? '' : pick + '<span class="btn-row">' + (c.was.length && !breaks ? '<button type="button" class="btn" data-cln="sug-keep" data-id="' + esc(c.id) + '">Keep ' + esc(dayWords(c.was)) + '</button>' : '') + (c.picked ? '<button type="button" class="btn" data-cln="sug-reset" data-id="' + esc(c.id) + '">Suggest again</button>' : '<button type="button" class="btn" data-cln="sug-other" data-id="' + esc(c.id) + '">Another day</button>') + '</span>';
      rows.push(sugRowFor(task, '<b>' + esc(title) + '</b><p class="hint">' + esc(sentence(why)) + '</p>' + ctl, sugTag(r)));
    });
    s.jobs.filter(function (j) { return s.keep[j.id] || s.noFit.indexOf(j.id) >= 0; }).forEach(function (j) {
      var task = taskById(j.id); if (!task) return;
      var title = s.keep[j.id] ? 'Stays on ' + dayWords(j.days) + '. You kept it.' : j.days.length ? 'No day fits. Left on ' + dayWords(j.days) + '.' : 'No day fits yet.';
      var why = s.keep[j.id] ? '' : (s.avoid[j.id] ? 'Every other day the rules allow was taken out with Another day.' : 'Every day breaks one of the rules that are on. Drop a suggested rule above, or change what each day takes.');
      rows.push(sugRowFor(task, '<b>' + esc(title) + '</b>' + (why ? '<p class="hint">' + esc(why) + '</p>' : '') + (busyNow ? '' : '<span class="btn-row"><button type="button" class="btn" data-cln="sug-reset" data-id="' + esc(j.id) + '">Suggest again</button></span>'), ''));
    });
    return rows.length ? '<ul class="cln-templates cln-weigh-list cln-sug-list" role="list">' + rows.join('') + '</ul>' : '<p class="hint" role="status">Nothing to change.</p>';
  }
  function sugDock() {
    var s = M.sug, pend = sugPending(), left = pend.filter(function (c) { var r = s.rows[c.id]; return !r || r.st !== 'refused'; }).length, failed = pend.length - left;
    var tried = pend.some(function (c) { return s.rows[c.id]; });
    var say = s.error ? '<span class="cln-weigh-err" role="alert">' + esc(s.error) + '</span>' : s.saving ? 'Saving ' + pend.length + (pend.length === 1 ? ' change' : ' changes') + ', 5 at a time...' : !pend.length ? (s.saved.length ? '<span class="lk-stamp">Saved</span> every change. They start tomorrow.' : 'Nothing to save.') : tried ? '<b>' + pend.length + ' not saved yet.</b>' + (failed ? ' ' + failed + ' refused: refresh, then suggest again.' : '') : '<b>Nothing is saved yet.</b>';
    var label = tried ? 'Send the rest' : 'Save ' + pend.length + (pend.length === 1 ? ' day' : ' days');
    return '<div class="cln-weigh-dock cln-sug-dock sv-dock"><span class="hint" role="status">' + say + '</span><span class="btn-row">' + (!s.saving ? '<button type="button" class="btn" data-cln="sug-drop">' + (pend.length ? 'Drop the suggestion' : 'Close') + '</button>' : '') +
      (pend.length ? '<button type="button" class="btn dark" data-cln="sug-save"' + (s.saving || !left ? ' disabled' : '') + '>' + (s.saving ? ink('Saving...') : esc(label)) + '</button>' : '') + '</span></div>';
  }
  // Save: 5 jobs at a time, one after another. A batch lands whole or not at all; a refused batch is tried one job at a
  // time to find the job the rules refuse. A lost answer stops here: Send the rest checks what landed first.
  function sugSave() {
    var s = M.sug; if (!s || s.saving || !C.moveTasks) return;
    if (s.day !== T.day()) { sugDrop('A new day began, so the suggestion was dropped. Press Suggest the days again.'); draw(); return; }
    if (teamOn() !== false) { s.error = 'Cleaning is on for the team now, so the book no longer moves days in bulk. Nothing more was saved.'; draw(); return; }
    var list = sugPending().filter(function (c) { var r = s.rows[c.id]; return !r || r.st !== 'refused'; }), model = M;
    if (!list.length) return;
    s.saving = true; s.error = ''; list.forEach(function (c) { s.rows[c.id] = { st: 'wait' }; }); draw();
    var title = function (c, task) { var every = task.plan && task.plan.repeat ? task.plan.repeat.days : 0; return c.anchor ? dateWords(c.anchor) + ', then every ' + (every % 7 ? every + ' days' : every / 7 + ' weeks') : dayWords(c.days) + ', was ' + dayWords(c.was); };
    var done = function (r, c) { var task = taskById(c.id); if (r.closed) putTask(r.closed); putTask(r.task); s.rows[c.id] = { st: 'saved', at: T.now() }; s.saved.push({ id: c.id, taskId: r.task.id, task: r.task, title: title(c, task || r.task), why: s.out.why[c.id] || '' }); };
    var stop = function (msg, st, from) { list.slice(from).forEach(function (c) { if (s.rows[c.id].st === 'wait' || s.rows[c.id].st === 'busy') s.rows[c.id] = { st: st, msg: msg }; }); };
    var send = function (batch) {
      batch.forEach(function (c) { s.rows[c.id] = { st: 'busy' }; }); draw();
      return C.moveTasks(batch.map(function (c) { var old = taskById(c.id); return { old: old, dows: c.anchor ? old.dows.slice() : c.days.slice(), anchor: c.anchor }; }))
        .then(function (results) { if (M !== model) return; results.forEach(function (r) { done(r, batch.filter(function (c) { return c.id === r.id; })[0]); }); });
    };
    var step = function (i) {
      if (M !== model) return null;
      if (i >= list.length) return null;
      // a job read again since (Refresh, or the page's own reload) may show this save already landed: its closed
      // revision names the new one, which came from the server, so it is Saved, never sent twice
      var batch = list.slice(i, i + 5).filter(function (c) {
        var t = taskById(c.id), n = t && t.until !== OPEN && t.next ? taskById(t.next) : null;
        if (t && t.until === OPEN) return true;
        if (n && n.prev === c.id && n.until === OPEN && (c.anchor ? n.plan && n.plan.repeat && n.plan.repeat.anchor === c.anchor : n.dows.slice().sort().join() === c.days.join())) { done({ task: n, closed: null }, c); return false; }
        s.rows[c.id] = { st: 'refused', msg: 'This job changed. Refresh, then suggest again.' }; return false;
      });
      if (!batch.length) return step(i + 5);
      return send(batch).then(function () { return step(i + 5); }, function (error) {
        if (M !== model) return null;
        (error && error.saved || []).forEach(function (r) { done(r, batch.filter(function (c) { return c.id === r.id; })[0]); });
        var code = error && error.code, ids = error && error.ids || [];
        if (ids.length && (code === 'stale' || code === 'invalid-argument')) {
          batch.forEach(function (c) { if (ids.indexOf(c.id) >= 0) s.rows[c.id] = { st: 'refused', msg: code === 'stale' ? 'This job changed. Refresh, then suggest again.' : 'This job cannot be saved as it is. Open it in Repeat jobs.' }; });
          var rest = batch.filter(function (c) { return ids.indexOf(c.id) < 0 && s.rows[c.id].st !== 'saved'; });
          return (rest.length ? send(rest) : Promise.resolve()).then(function () { return step(i + 5); }, function () { stop('Press Send the rest.', 'unsent', i); return null; });
        }
        if (code === 'permission-denied' && batch.length > 1) {
          // one at a time, to find the job the rules refuse; the others still save
          // every job of the batch is tried; one not sent stops the batches after it, which wait
          var lostOne = false, one = function (k) { if (k >= batch.length || M !== model) return Promise.resolve(); var c = batch[k]; if (s.rows[c.id].st === 'saved') return one(k + 1);
            return send([c]).then(function () { return one(k + 1); }, function (e) { if (M !== model) return null; if (e && e.code === 'permission-denied') s.rows[c.id] = { st: 'refused', msg: 'Refresh, then suggest again. Someone may have changed this job on another phone.' }; else { lostOne = true; s.rows[c.id] = { st: 'unsent', msg: (navigator.onLine === false ? 'No signal. ' : '') + 'Your choice is kept on this phone. Send the rest checks what landed first.' }; } return one(k + 1); }); };
          return one(0).then(function () { if (!lostOne) return step(i + 5); stop('Press Send the rest.', 'wait', i + 5); return null; });
        }
        if (code === 'permission-denied') { s.rows[batch[0].id] = { st: 'refused', msg: 'Refresh, then suggest again. Someone may have changed this job on another phone.' }; return step(i + 5); }
        if (code === 'cleaning-on') { s.error = 'Cleaning is on for the team now, so the book no longer moves days in bulk. Nothing more was saved.'; stop('Cleaning is on for the team.', 'refused', i); return null; }
        if (code === 'unauthenticated') { stop('Unlock with your PIN, then press Send the rest.', 'unsent', i); return null; }
        if (code === 'cancelled') { s.error = 'The day or the person on this phone changed. Nothing more was saved: press Send the rest.'; stop('Press Send the rest.', 'unsent', i); return null; }
        batch.forEach(function (c) { if (s.rows[c.id].st !== 'saved') s.rows[c.id] = { st: 'unsent', msg: (navigator.onLine === false ? 'No signal. ' : '') + 'Your choice is kept on this phone. Send the rest checks what landed first.' }; });
        return null;
      });
    };
    Promise.resolve(step(0)).then(function () { if (M !== model || !M.sug) return; s.saving = false; draw(); var st = M.root.querySelector('.cln-sug-dock [role="status"]'); if (st) { st.setAttribute('tabindex', '-1'); st.focus({ preventScroll: true }); } },
      function () { if (M !== model || !M.sug) return; s.saving = false; draw(); });
  }
  /* Use a spreadsheet (owner, 2 Dec 2026, docs/chef-uploads-options/brief.md, the council's mix). Download your list (a
     CSV every spreadsheet app opens), change or add rows, Bring it back: the book shows what it read in the list's
     place (new, changed "was, now", the same as a count, rows not read with the reason) and saves only the ticked rows,
     one job at a time through the editor's own save (C.saveTask): a new job starts today, a change tomorrow. Reads:
     none (the loaded jobs). js/sheet.js is lazy, loaded on the first press. */
  function sheetReview() { return !!(M.sheet && M.sheet.result && M.sheet.result.ok); }
  function sheetDirty() { return !!(M.sheet && (M.sheet.saving || sheetReview() && M.sheet.result.rows.some(function (r) { return r.on && !r.saved; }))); }
  function sheetBarHTML(count) {
    var sh = M.sheet, open = !!(sh && sh.open), busy = M.state !== 'ok' || M.saveBusy || !!M.archiveBusy;
    var body = !open ? '' : !(window.LK_SHEET && window.LK_SHEET.api === 1) ? '<p class="hint" role="status">' + (sh.loadError ? esc(sh.loadError) + ' <button type="button" class="p-link" data-cln="sheet">Try again</button>' : ink('Getting the spreadsheet ready...')) + '</p>' :
      '<p class="hint">1. Download your list. 2. Change or add rows in any spreadsheet app, and keep the headings. 3. Bring it back. The book shows what it read before anything is saved.</p>' +
      '<div class="btn-row"><button type="button" class="btn" data-cln="sheet-down"' + (busy ? ' disabled' : '') + '>Download your ' + count + (count === 1 ? ' job' : ' jobs') + '</button>' +
      '<label class="btn dark cln-sheet-file"><input type="file" class="visually-hidden" accept=".csv,text/csv" data-cln-sheet="file"' + (busy ? ' disabled' : '') + '>Bring it back</label></div>' +
      (sh.error ? '<p class="p-err" role="alert">' + esc(sh.error) + '</p>' : '') + (sh.doneText ? '<p class="cln-sheet-done" role="status"><span class="lk-stamp">Saved</span> ' + esc(sh.doneText) + '</p>' : '');
    return '<div class="cln-sheet"><button type="button" class="btn" data-cln="sheet" aria-expanded="' + open + '">Use a spreadsheet</button>' + body + '</div>';
  }
  function sheetRowHTML(r, i) {
    var d = r.draft, sec = d.shared ? 'Shared' : (C.sections().filter(function (s) { return s.id === d.section; })[0] || {}).name || '';
    var line = r.kind === 'changed' ? r.diffs.map(function (x) { return x.what + ': was ' + (x.was || 'empty') + ', now ' + (x.now || 'empty'); }).join(' · ') :
      (sec + ' · ' + window.LK_SHEET.daysText(d.dows)) + (r.kind === 'check' ? '. Close to "' + r.near + '", already on your list. Tick to add it anyway.' : '');
    var tag = r.saved ? 'Saved' : r.failed ? 'Not saved' : r.kind === 'new' ? 'New' : r.kind === 'changed' ? 'Changed' : 'Check';
    return '<li class="cln-sheet-row' + (r.failed ? ' is-refused' : '') + '"><label><input type="checkbox" data-cln-sheet="tick" data-i="' + i + '"' + (r.on ? ' checked' : '') + (r.saved || M.sheet.saving ? ' disabled' : '') + '><span><b>' + esc(d.text) + '</b><small>' + esc(line) + '</small>' +
      (r.failed ? '<small class="p-err">' + esc(r.failed) + '</small>' : '') + '</span></label><span class="cln-sheet-tag">' + tag + '</span></li>';
  }
  function sheetReviewHTML() {
    var sh = M.sheet, res = sh.result, rows = res.rows, ticked = rows.filter(function (r) { return r.on && !r.saved; });
    var nNew = rows.filter(function (r) { return r.kind !== 'changed'; }).length, nChg = rows.length - nNew;
    var parts = [nNew ? nNew + ' new' : '', nChg ? nChg + ' changed' : '', res.same ? res.same + ' the same' : '', res.bad.length ? res.bad.length + ' not read' : ''].filter(Boolean);
    var tNew = ticked.filter(function (r) { return r.kind !== 'changed'; }).length, tChg = ticked.length - tNew;
    var label = sh.saving ? ink('Saving ' + sh.saving + ' of ' + sh.total + '...') : !ticked.length ? 'Nothing to save' : !tChg ? 'Add ' + tNew + (tNew === 1 ? ' job' : ' jobs') : 'Save ' + ticked.length + (ticked.length === 1 ? ' change' : ' changes');
    return '<section class="cln-sheet-review" aria-labelledby="cln-sheet-h"><h3 class="h3" id="cln-sheet-h" tabindex="-1">Check what the book read</h3>' +
      '<p class="cln-sheet-count" role="status">' + esc(parts.join(' · ') || 'Nothing in this file') + '</p>' +
      '<div class="btn-row"><button type="button" class="btn dark" data-cln="sheet-save"' + (!ticked.length || sh.saving ? ' disabled' : '') + '>' + label + '</button><button type="button" class="btn" data-cln="sheet-cancel"' + (sh.saving ? ' disabled' : '') + '>' + (rows.some(function (r) { return r.saved; }) ? 'Done' : 'Cancel') + '</button></div>' +
      '<p class="hint">Adds to your list and changes the ticked jobs, never removes one. New jobs start today; changes start tomorrow.' + (sh.saving ? ' Not saved yet.' : '') + '</p>' +
      (res.bad.length ? '<div class="cln-attention cln-sheet-bad" role="note"><b>' + res.bad.length + (res.bad.length === 1 ? ' row not read, left out:' : ' rows not read, left out:') + '</b><ul>' + res.bad.map(function (b) { return '<li>Row ' + b.row + (b.text ? ' (' + esc(b.text) + ')' : '') + ': ' + esc(b.why) + '.</li>'; }).join('') + '</ul><span class="hint">Fix them in the sheet and bring it back again.</span></div>' : '') +
      (res.same ? '<p class="hint">' + res.same + (res.same === 1 ? ' job is the same as your list: nothing to do.' : ' jobs are the same as your list: nothing to do.') + '</p>' : '') +
      (rows.length ? '<ul class="cln-sheet-list">' + rows.map(sheetRowHTML).join('') + '</ul>' : '') + '</section>';
  }
  function sheetOpen() {
    if (!C.chef()) return;
    if (M.sheet && M.sheet.open && !sheetReview()) { M.sheet.open = false; draw(); return; }
    M.sheet = M.sheet || {}; M.sheet.open = true; M.sheet.error = ''; M.sheet.loadError = ''; draw();
    if (window.LK_SHEET && window.LK_SHEET.api === 1) return;
    var model = M;
    window.LK_APP.load('js/sheet.js?v=1').then(function () { if (M !== model || !M.sheet) return; if (!(window.LK_SHEET && window.LK_SHEET.api === 1)) M.sheet.loadError = 'Reload the book to use a spreadsheet.'; draw(); },
      function () { if (M !== model || !M.sheet) return; M.sheet.loadError = 'Could not get the spreadsheet ready. Check the signal.'; draw(); });
  }
  function sheetDown() {
    if (!window.LK_SHEET || M.state !== 'ok' || !B.csv) return;
    B.csv('cleaning-jobs-' + T.day() + '.csv', window.LK_SHEET.cleaningRows(repeatTasks(), C.sections()));
  }
  function sheetFile(input) {
    var file = input.files && input.files[0], model = M; input.value = '';
    if (!file || !M.sheet || !window.LK_SHEET) return;
    if (M.state !== 'ok') { M.sheet.error = 'Refresh cleaning first. Nothing was read.'; draw(); return; }
    if (file.size > 1024 * 1024) { M.sheet.error = 'This file is too big for a cleaning list (over 1 MB). Nothing was read.'; draw(); return; }
    var reader = new FileReader();
    reader.onload = function () {
      if (M !== model || !M.sheet) return;
      var res = window.LK_SHEET.cleaningRead(String(reader.result || ''), repeatTasks(), C.sections());
      M.sheet.doneText = '';
      if (!res.ok) { M.sheet.error = res.why + ' Nothing was saved.'; M.sheet.result = null; draw(); return; }
      M.sheet.error = ''; M.sheet.result = res; draw();
      var h = M.root && M.root.querySelector('#cln-sheet-h'); if (h) h.focus();
    };
    reader.onerror = function () { if (M !== model || !M.sheet) return; M.sheet.error = 'Could not open this file. Nothing was read.'; draw(); };
    reader.readAsText(file);
  }
  /* A failed save in plain words, never the database's own (the reviewer, 15 Dec 2026: a tick another screen had
     already made showed "Missing or insufficient permissions."). A refusal most often means the job changed on another
     screen, so the words send the cook to Refresh, which reads it again. refused: the words for a refusal here. */
  var MAYBE = 'It may not be saved. Tap Refresh to check before you try again. Your changes are kept.';   // pageFree() in js/prep.js
  function why(error, fallback, refused) {
    var code = error && error.code;
    if (code === 'no-answer') return MAYBE;
    // refused while the screen was locked, and told after the PIN (tellNo() in js/prep.js): not the job's words or days
    // One whose answer was lost keeps the page's own words: it may be saved
    if (error && error.told && !error.unsure) return 'Not saved. Tap Refresh, then try again.';
    return code === 'stale' ? 'This changed on another screen. Tap Refresh, then try again.'
      : code === 'permission-denied' ? refused || 'Refused: nothing was saved. It may have changed on another screen. Tap Refresh, then try again.'
      : code === 'invalid-argument' ? 'The book could not save this as it is. Check its words and days.'
      : code === 'too-many' ? 'Too many jobs to load at once. Nothing was loaded.'
      : fallback;
  }
  function sheetSave() {
    var sh = M.sheet; if (!C.chef() || !sheetReview() || sh.saving) return;
    var todo = sh.result.rows.filter(function (r) { return r.on && !r.saved; }), model = M, i = 0, added = 0, changed = 0;
    if (!todo.length) return;
    sh.total = todo.length;
    function next() {
      if (M !== model) return;
      if (i >= todo.length) {
        sh.saving = 0; var failed = todo.filter(function (r) { return r.failed; }).length;
        var words = [added ? added + (added === 1 ? ' new job' : ' new jobs') : '', changed ? changed + (changed === 1 ? ' change' : ' changes') : ''].filter(Boolean).join(' and ');
        if (!failed) { sh.doneText = (words ? words + ' saved from the spreadsheet.' : '') + (changed ? ' Changes start tomorrow.' : ''); sh.result = null; sh.open = true; P.toast('Saved ' + words + '.'); }
        draw(); return;
      }
      var r = todo[i++]; sh.saving = i; r.failed = ''; draw();
      var old = r.old ? currentOf(r.old) : null;
      if (r.old && !old) { r.failed = 'This job is no longer on your list. Download your list again.'; next(); return; }
      // each row keeps its own uncertain send: the row's words and days are its key (C.saveTask's key)
      C.saveTask(r.draft, old, null, 'sheet:' + JSON.stringify(r.draft)).then(function (result) {
        if (M !== model) return; if (result.closed) putTask(result.closed); putTask(result.task); r.saved = true; if (old) changed++; else added++; next();
      }, function (error) {
        if (M !== model) return;
        r.failed = error && error.code === 'no-answer' ? MAYBE : error && error.code === 'stale' ? 'Someone else changed this job. Download your list again.' : error && error.code === 'invalid-argument' && !error.told ? 'The book could not save this row as it is. Check its words and days.' : 'Not saved. Check the signal and save again.';
        next();
      });
    }
    next();
  }
  function editor() {
    if (!C.chef() || !M.editor) return '';
    if (M.weights) return weightsPage();
    var current = repeatTasks(), matching = repeatMatches(), d = M.draft; M.repeatPage = Math.max(0, Math.min(M.repeatPage, Math.ceil(matching.length / 6) - 1));
    var shownTasks = matching.slice(M.repeatPage * 6, M.repeatPage * 6 + 6), inline = d && M.editId && shownTasks.some(function (task) { return task.id === M.editId; });
    var items = shownTasks.map(function (task, i) { return '<li class="cln-template-item" role="listitem" data-template="' + esc(task.id) + '"><div class="cln-template-summary" style="--cln-row:' + (i + 1) + '"><div><b>' + esc(task.text) + '</b><small>' + esc(task.area + ' · ' + owner(task, T.day())) + '</small><small>' + esc(templateLabel(task)) + (task.from > T.at(T.day()) ? ' · Starts ' + esc(shortDay(T.day(task.from))) : '') + '</small></div><div class="cln-template-actions"><button type="button" class="p-link" data-cln="edit" data-id="' + esc(task.id) + '"' + (M.saveBusy || M.archiveBusy ? ' disabled' : '') + '>Edit</button><button type="button" class="p-link" data-cln="archive" data-id="' + esc(task.id) + '"' + (M.saveBusy || M.archiveBusy ? ' disabled' : '') + '>' + (M.archiveBusy === task.id ? ink('Archiving...') : B.armed && B.armed('cln-archive-' + task.id) ? 'Tap again to archive' : 'Archive') + '</button></div></div>' + (d && M.editId === task.id ? editorBlock(false) : '') + '</li>'; }).join('');
    if (d && !inline) items = '<li class="cln-template-item cln-new-editor" role="listitem">' + editorBlock(!!M.editId) + '</li>' + items;
    if (!d) items += '<li class="cln-template-item cln-new-editor" role="listitem"><div class="cln-editor"><p class="hint">Choose Edit beside a job, or Add cleaning job. One editor opens here.</p></div></li>';
    if (sheetReview()) return '<section class="nb-page cln-plan" aria-labelledby="rtitle"><header class="nb-ph"><div><h2 class="nb-title" id="rtitle" tabindex="-1">Cleaning</h2><p class="nb-date" id="cln-plan-title" tabindex="-1">Repeat jobs · from a spreadsheet</p></div></header><div class="cln-plan-body">' + sheetReviewHTML() + '</div></section>';
    return '<section class="nb-page cln-plan" aria-labelledby="rtitle"><header class="nb-ph"><div><h2 class="nb-title" id="rtitle" tabindex="-1">Cleaning</h2><p class="nb-date" id="cln-plan-title" tabindex="-1">Repeat jobs' + (M.state === 'ok' ? ' · ' + current.length + ' current jobs' : '') + '</p></div><button type="button" class="p-link" data-cln="hide-setup">Back to Today</button></header><div class="cln-plan-body">' + readLine() + earlierNotice() +
      '<p class="hint">New jobs start today. Changes and archiving start tomorrow. Anything already ticked stays as it is.</p>' + firstDateNotice() + weightsNotice() + workNotices(tasksOn(T.day()), T.day()) +
      (M.state === 'error' ? clnFailLine() : M.state !== 'ok' ? loading() : '') +
      (M.saveError && !d ? '<p class="p-err" role="alert">' + esc(M.saveError) + '</p>' : '') +
      '<div class="cln-repeat-browser"><div class="cln-searchbar"><label class="visually-hidden" for="cln-repeat-search">Find a repeat job or area</label><input type="search" class="search" id="cln-repeat-search" data-cln-control="repeat-query" placeholder="Find a repeat job or area" value="' + esc(M.repeatQuery) + '"><button type="button" class="btn dark" data-cln="add"' + (M.state !== 'ok' || M.saveBusy || M.archiveBusy ? ' disabled' : '') + '>Add cleaning job</button></div>' + sheetBarHTML(current.length) + '<label class="field" for="cln-repeat-group"><span class="label">Show</span><select id="cln-repeat-group" data-cln-control="repeat-group"><option value="all">Every job</option>' + CHEF_GROUPS.map(function (group) { return '<option value="' + group[0] + '"' + (M.repeatGroup === group[0] ? ' selected' : '') + '>' + esc(group[1]) + '</option>'; }).join('') + '</select></label>' + (M.repeatQuery.trim() ? '<p class="hint cln-repeat-scope" role="status">Searching every job. Clear the search to show one list again.</p>' : '') + pager(matching.length, M.repeatPage, 'repeat-page', M.repeatGroup) +
      (!matching.length ? '<p class="hint" role="status">' + (current.length ? 'No jobs match this search or group.' : M.state === 'ok' ? 'No repeat jobs set yet. Add a job or load a schedule below.' : 'The job list is not ready yet. Your draft is kept.') + '</p>' : '') + '<ul class="cln-templates cln-repeat-layout" role="list">' + items + '</ul></div><div class="cln-setup-imports">' + importPanel() + '</div></div></section>';
  }
  /* In the header (head): a cook whose own section leads the page (Cleaning design M, 15 Dec 2026). The count goes from
     the header; each list keeps its count beside its heading. The inline style keeps it on the steel cover with an older
     saved stylesheet too, with no box of its own. */
  function readLine(packDown, own, head) {
    return '<div class="cln-readline"' + (head ? ' style="flex:none;flex-direction:column;align-items:flex-end;justify-content:flex-end;gap:0;min-height:0;background:none"' : '') + '><span class="hint">' + (M.state === 'ok' ? 'Checked ' + esc(T.clock(M.readAt)) : 'Cleaning, with who and when') + '</span>' +
      (packDown ? '<button type="button" class="p-link" data-cln="pack-down-jump" aria-controls="cln-packdown-' + T.day() + '">Go to ' + (own ? esc(own) + ' pack down' : 'Pack down') + '</button>' : '') +
      '<button type="button" class="p-link" data-cln="refresh"' + (M.state === 'loading' || busy() ? ' disabled' : '') + '>Refresh</button></div>';
  }
  /* The count in a cook's header, in plain ink, only when no section of theirs leads the page: the day's. A cook whose
     section leads reads each list's count beside its heading instead (Cleaning design M, 15 Dec 2026). Not the
     handwritten done count: that stays the chefs'. */
  function staffCount(totals) {
    return '<div class="cln-progress cln-count"><b>' + totals.complete + ' of ' + totals.total + '</b><small>done today</small></div>';
  }
  // The station uses the same ordered groups, task rows, slots and worker picker as Cleaning.
  // An unavailable list or an unlinked pack-down group cannot confirm an empty section.
  function closeAccess(day, sectionId) {
    if (!C.allowed() || !C.permissionsReady()) return 'Cleaning unavailable';
    if (day !== T.day()) return 'This cleaning day has ended';
    if (!sectionId || !C.sections().some(function (section) { return section.id === sectionId; })) return 'Choose a kitchen section';
    return '';
  }
  function closeStatus(label) { return { checked: false, total: 0, done: 0, label: label }; }
  function closeLists(tasks, day, sectionId, withCarried) {
    var dueGroups = groups(tasks.filter(function (task) { return withCarried ? onList(task, day) : due(task, day); }), day, tasks);
    var lists = { pack: [], clean: [], unlinked: false, numbered: false };
    /* Every section packs down (head chef, 1 Dec 2026): its numbered steps and its own nightly jobs are Pack down, the
       jobs that come round (weekly, monthly) are Cleaning. A station with no numbered list of its own still waits on an
       unlinked one, as before: the book cannot tell whose list that is. */
    dueGroups.forEach(function (group) {
      if (group.pack && !group.sec) lists.unlinked = true;
      if (group.sec !== sectionId) return;
      if (group.pack) lists.numbered = true;
      group.tasks.forEach(function (task) { lists[group.pack || !rhythm(task) ? 'pack' : 'clean'].push(task); });
    });
    return lists;
  }
  function closeStep(tasks, day, records, unavailable) {
    var result = closeStatus(unavailable), blocked = false, pass = false, event = false, unsent = false, refused = false, unsaved = false;
    var own = recorder === C.identity(), localDrafts = own ? Object.values(M.workDrafts) : [];
    result.total = tasks.length;
    tasks.forEach(function (task) {
      var key = occurrence(task, day);
      if (refusedHere(task, day)) { refused = true; return; }
      var draft = localDrafts.some(function (d) { return d.task === task.id && d.day === day && (workDirty(d) || M.flowErrors[flowKey(task, day, d.slot)]); });
      // checks ticked here but not recorded yet are a draft on this screen, not a save on its way (1 Dec 2026: they said Not sent)
      if (own && (M.pending[key] || M.tickErrors[key])) { unsent = true; return; }
      if (draft) { unsaved = true; return; }
      if (!hasPlan(task)) {
        var r = K.record(task, day, records);
        if (r && r.done) result.done++;
        return;
      }
      var summary = K.summary(task, K.slots(task, day, records));
      if (summary.done) result.done++;
      blocked = blocked || summary.blocked > 0;
      pass = pass || summary.awaiting > 0;
      /* A job recorded after each service, prep or use never holds the close (owner, 15 Dec 2026): nobody knows how many
         there will be, so it is never done. It is left out of the count and keeps its own on Cleaning; a record of it
         that was refused, not sent, unable to complete or waiting on a second check still holds the step. */
      if (summary.events) { event = true; result.total--; }
    });
    result.events = event;
    result.checked = !unavailable && !refused && !unsent && !unsaved && !blocked && !pass && result.done === result.total;
    result.label = unavailable || (refused ? 'Refused, try again' : unsent ? 'Not sent' : unsaved ? 'Not recorded' : blocked ? 'Unable to complete' : pass ? 'Awaiting second check' :
      !tasks.length ? 'No jobs due' : result.checked ? 'Done' : result.done + ' of ' + result.total + ' done');
    return result;
  }
  function closeSnapshot(day, sectionId, tasks, records, reason, lists) {
    var progress = { day: day, sectionId: sectionId, pack: closeStatus(reason), clean: closeStatus(reason) };
    if (reason) return progress;
    lists = lists || closeLists(tasks, day, sectionId);
    var at = T.at(day);
    var unset = tasks.some(function (task) { return task.from <= at && task.until > at; }) ? '' : 'No cleaning schedule set';
    progress.pack = closeStep(lists.pack, day, records, unset || (!lists.numbered && lists.unlinked ? 'Pack down needs a section link' : ''));
    progress.clean = closeStep(lists.clean, day, records, unset);
    return progress;
  }
  function closeReadReason(day, sectionId) {
    var unavailable = closeAccess(day, sectionId);
    if (unavailable) return unavailable;
    if (M.state === 'error') return 'Cleaning could not be checked';
    return M.state === 'ok' && M.range === [day, day].join('|') && recorder === C.identity() && context === C.context() ? '' : 'Checking cleaning';
  }
  function closeProgress(day, sectionId) {
    return closeSnapshot(day, sectionId, M.tasks, M.done, closeReadReason(day, sectionId));
  }
  async function readCloseProgress(day, sectionId) {
    var reason = closeAccess(day, sectionId);
    if (reason) return closeSnapshot(day, sectionId, [], [], reason);
    var session = C.context(), revision = writeRevision;
    try {
      // Final handover verifies both bounded queries from the server once; the active book and its inputs stay put.
      var data = await readRange(day, day);
      reason = closeAccess(day, sectionId) || (session !== C.context() ? 'Cleaning unavailable' : '');
      if (revision !== writeRevision) reason = 'The jobs changed. Recheck cleaning.';
      // A stable, collapsed station list can show the same fresh result as its step count.
      // Leave open procedures, drafts and worker pickers in place for their own Refresh.
      if (!reason && shown() && closeView && closeView.day === day && closeView.sectionId === sectionId &&
          M.state === 'ok' && M.range === [day, day].join('|') && !dirty() && !picker && !M.root.querySelector('.cln-task-detail[aria-expanded="true"]') &&
          (M.tasks !== data.tasks || M.done !== data.done)) {
        M.cache[M.range] = data; useData(data); draw();
      }
      return closeSnapshot(day, sectionId, data.tasks, data.done, reason);
    } catch (error) { return closeSnapshot(day, sectionId, [], [], clnErrWords(error)); }
  }
  function reportClose(progress) {
    if (!closeView || typeof closeView.onProgress !== 'function') return;
    var key = JSON.stringify(progress);
    if (key === closeView.last) return;
    closeView.last = key;
    closeView.onProgress(progress);
  }
  /* Night close's step (29 Nov 2026). compact (the council's mix, 1 Dec 2026, docs/night-close-look-options/brief.md): the
     guide names the step and shows its state, so the page holds the station's rows in the day page's words, the floor
     reminder on Pack down, and a reason in words only when there is one (a link missing, the day ended, a failed read).
     An older guide asks for no compact view and keeps the count line and Refresh. */
  var CLOSE_COUNTS = /^(\d+ of \d+ done|Done|No jobs due|Not sent|Not recorded|Refused, try again|Unable to complete|Awaiting second check|Record each)$/;
  function drawClose() {
    var day = closeView.day, sectionId = closeView.sectionId, step = closeView.step, compact = !!closeView.compact;
    var reason = closeReadReason(day, sectionId);
    var lists = reason ? null : closeLists(M.tasks, day, sectionId);
    var progress = closeSnapshot(day, sectionId, M.tasks, M.done, reason, lists), state = progress[step];
    var sec = compact ? C.sections().filter(function (s) { return s.id === sectionId; })[0] : null, rows = !reason && lists[step].length;
    var body;
    if (M.state === 'error' && !closeAccess(day, sectionId)) body = clnFailLine();
    else if (!rows) body = compact && !reason ? '<p class="hint">Nothing due tonight for this section.</p>' : '';
    else {
      dayRows = compact;
      try { body = whoLine() + (compact && step === 'pack' ? '<p class="hint">Food away first, then top to bottom. Floors are last.</p>' : '') + '<ul class="nb-rows">' + lists[step].map(function (task) { return row(task, day, sec ? sec.name : undefined); }).join('') + '</ul>'; }
      finally { dayRows = false; }
    }
    var quiet = compact && CLOSE_COUNTS.test(state.label);
    var refresh = !reason && !compact ? ' <button type="button" class="p-link" data-cln="refresh">Refresh</button>' : '';
    M.root.innerHTML = '<section class="cln-page cln-body' + (compact ? ' cln-close' : '') + '" aria-label="' + (step === 'pack' ? 'Pack down' : 'Cleaning') + '"><p class="hint' + (quiet ? ' visually-hidden' : '') + '" role="status">' + esc(state.label) + refresh + '</p>' + body + '</section>';
    return progress;
  }
  function draw() {
    if (!shown()) return;
    if (!C.allowed()) { M.root.innerHTML = ''; if (closeView) reportClose(closeProgress(closeView.day, closeView.sectionId)); return; }
    if (M.readAgain && !busy()) { M.readAgain = false; load(true); return; }
    // Change this job asked from Night close: the trip to Cleaning opens the editor on that job once the jobs are read
    if (changeAsked && !closeView && M.state === 'ok' && C.chef()) { var asked = M.tasks.filter(function (t) { return t.id === changeAsked; })[0]; changeAsked = ''; if (asked && !dirtyDraft()) { M.back = null; M.repeatQuery = ''; M.repeatGroup = 'all'; startEditor(asked); return; } }
    /* A section that becomes known after the list was read is taken once: the cook answers Your section today, or the
       Today's team plan arrives. It never replaces a section already leading, and never while a tick is sending, so the
       list cannot reorder under a thumb (docs/cleaning-schedule.md, Your section first). */
    if (M.state === 'ok' && !busy()) { if (!M.dishy) M.dishy = dishyNow(); if (M.leadStale || !M.lead) M.lead = leadNow(); else if (M.lead.screen && !M.lead.own && C.section) M.lead.own = C.section(); M.leadStale = false; }
    var active = document.activeElement, focusAttribute = active && ['data-cln-field', 'data-cln-plan', 'data-cln-repeat', 'data-cln-control'].filter(function (attribute) { return active.hasAttribute(attribute); })[0], field = focusAttribute && active.getAttribute(focusAttribute), action = active && M.root.contains(active) && active.getAttribute('data-cln');
    var focusAttrs = {}; if (action) ['data-id', 'data-day', 'data-dow', 'data-group', 'data-page', 'data-cln-direction'].forEach(function (attribute) { if (active.hasAttribute(attribute)) focusAttrs[attribute] = active.getAttribute(attribute); }); if (action === 'group-page' || action === 'repeat-page') delete focusAttrs['data-page'];
    var pos = focusAttribute && typeof active.selectionStart === 'number' ? [active.selectionStart, active.selectionEnd] : null;
    var progress;
    if (closeView) progress = drawClose(); else drawBook();
    if (busy()) Array.prototype.forEach.call(M.root.querySelectorAll('[data-cln="refresh"], [data-cln="today"], [data-cln="week"], [data-cln="setup"], [data-cln="previous"], [data-cln="next"], [data-cln="this-week"]'), function (button) { button.disabled = true; });
    if (window.LK_UX) window.LK_UX.enhance(M.root);
    if (focusAttribute) { var el = Array.prototype.filter.call(M.root.querySelectorAll('input, textarea, select'), function (element) { return element.getAttribute(focusAttribute) === field; })[0]; if (el && !el.disabled) { el.focus({ preventScroll: true }); if (pos && el.setSelectionRange) el.setSelectionRange(pos[0], pos[1]); } }
    else if (action) { var button = Array.prototype.filter.call(M.root.querySelectorAll('[data-cln="' + action + '"]'), function (element) { return Object.keys(focusAttrs).every(function (attribute) { return element.getAttribute(attribute) === focusAttrs[attribute]; }); })[0]; if (button && !button.disabled && button.getClientRects().length) button.focus({ preventScroll: true }); else if (button && (action === 'group-page' || action === 'repeat-page')) { var count = button.closest('.cln-pager').querySelector('[role="status"]'); if (count) count.focus({ preventScroll: true }); } }
    armBoundary();
    if (progress) reportClose(progress);
  }
  function drawBook() {
    var today = tasksOn(T.day()), totals = workTotals(today, T.day()), chef = C.chef(), week = chef && M.view === 'week', setup = chef && M.view === 'setup';
    // a cook's day: its groups and what leads, worked out once for the read line and the list
    var staffGroups = !chef && M.state === 'ok' && today.length ? dishyGroups(groups(today, T.day()), T.day()) : null, staffPlan = staffGroups ? leadPlan(staffGroups) : null, staffLead = !!(staffPlan && staffPlan.first), staffHint = staffLead && staffGroups.some(function (group) { return !group.own && !group.pack && !group.floors; });
    var toolbar = chef ? '<div class="cln-toolbar"><div class="chips" role="group" aria-label="Cleaning view"><button type="button" class="chip" data-cln="today" aria-pressed="' + (!week && !setup) + '">Today</button><button type="button" class="chip" data-cln="week" aria-pressed="' + week + '">Week</button><button type="button" class="chip" data-cln="setup" aria-pressed="' + setup + '" aria-expanded="' + setup + '" aria-controls="cln-plan-title">Repeat jobs</button></div>' + (!setup && M.draft ? '<button type="button" class="p-link cln-draft-return" data-cln="setup">' + (dirtyDraft() ? 'Unsaved repeat job' : 'Return to repeat job') + '</button>' : '') + '</div>' : '';
    M.root.innerHTML = '<div class="nb-wrap cln-page' + (chef ? ' cln-chef-page' : '') + '" data-cln-view="' + (setup ? 'setup' : week ? 'week' : 'today') + '">' + toolbar + (setup ? editor() :
      '<section class="nb-page cln-book" aria-labelledby="rtitle"><header class="nb-ph"><div><h2 class="nb-title" id="rtitle" tabindex="-1">Cleaning</h2><span class="nb-date">' + esc(week ? 'Week commencing ' + longDay(M.week) : longDay(T.day())) + '</span></div>' + (!week && M.state === 'ok' && today.length ? (chef ? '<div class="nb-prog cln-progress">' + totals.complete + '/' + totals.total + '<small>' + (totals.events ? 'done so far' : 'done today') + '</small></div>' : staffLead ? readLine(false, '', true) : staffCount(totals)) : '') + '</header>' + (!week && staffLead ? '' : readLine(!chef && M.state === 'ok' && today.some(packSection) && !staffLead, staffPlan && staffPlan.mate && staffPlan.mate.name)) + (week || setup ? '' : whoLine()) +
      (staffLead ? '' : '<div class="cln-temperature"><button type="button" class="p-link" data-cln="temperature" aria-expanded="' + M.temperatureOpen + '">Temperature logs: morning and before dinner service</button>' + (M.temperatureOpen ? '<p class="hint">Temperature logs must be completed first thing in the morning and before dinner service. The temperature log is not connected here. Record readings in the venue\'s temperature log. Cleaning checks do not record or validate temperatures.</p>' : '') + '</div>') + earlierNotice() +
      (!week && M.state === 'ok' && (totals.events && !staffHint || totals.awaiting || totals.blocked) ? '<p class="hint cln-coverage">' + (totals.events && !staffHint ? REPEATS + ' ' : '') + (totals.awaiting ? totals.awaiting + ' awaiting second check. ' : '') + (totals.blocked ? totals.blocked + ' unable to complete.' : '') + '</p>' : '') +
      '<div class="nb-body cln-body">' + (M.state === 'error' ? clnFailLine() : M.state !== 'ok' ? loading() : week ? weekly() : chef ? chefDaily(T.day()) : daily(T.day(), staffGroups, staffPlan)) + '</div></section>') + '</div>';
  }
  // A detour returns after the book confirms its save. Opening details or starting a new occurrence keeps the job open.
  function jobSaved() {
    if (!closeView && shown() && C.allowed()) window.dispatchEvent(new CustomEvent('lk:night-book-saved', { detail: { book: 'cleaning' } }));
  }
  function putDone(value) {
    writeRevision++;
    function put(list) { var index = list.map(function (r) { return r.id; }).indexOf(value.id); if (index < 0) list.push(value); else list[index] = value; }
    put(M.done); Object.keys(M.cache).forEach(function (key) { var data = M.cache[key]; if (data.done !== M.done && value.day >= data.from && value.day <= data.to) put(data.done); });
  }
  function putTask(value) {
    writeRevision++;
    var index = M.tasks.map(function (task) { return task.id; }).indexOf(value.id); if (index < 0) M.tasks.push(value); else M.tasks[index] = value;
    M.cache = Object.create(null);
  }
  function importSchedule(kind) {
    if (!C.chef() || !C.importTasks || busy() || dirtyDraft() || M.state !== 'ok') return;
    var model = M, pack = kind === 'packdown', section = kind === 'section', source = window.LK_CLEANING_SCHEDULE, templates = pack ? source.packDownDrafts() : section ? source.sectionDrafts() : source.drafts();
    // which panel this load reports in: M.importError and so on, M.packImport..., M.sectionImport...
    var slot = pack ? 'packImport' : section ? 'sectionImport' : 'import';
    templates.forEach(function (task) { if (task.plan.verification) task.plan.verifiers = (M.importVerifiers || []).slice(); });
    if (section) templates.forEach(function (task) {
      var id = source.sectionGroupOf(task), group = source.sectionGroups.filter(function (item) { return item.id === id; })[0], chosen = group ? sectionChoice(group) : '_shared';
      if (chosen !== '_shared') { task.shared = false; task.section = chosen; }
    });
    M.importBusy = true; M.importKind = kind || 'cleaning'; M[slot + 'Error'] = M[slot + 'Text'] = ''; M[slot + 'Open'] = true; draw();
    C.importTasks(templates).then(function (data) {
      if (M !== model) return; M.importBusy = false; M.cache = Object.create(null); M.range = data.from + '|' + data.to; useData(data); M.importVerifiers = [];
      var waiting = section ? needFirstDate().length : 0;
      var message = 'Loaded ' + (pack ? 'pack down schedule' : section ? 'section cleaning' : 'cleaning schedule') + ': ' + data.imported + ' added, ' + data.skipped + ' already present. ' + (data.named && data.named.length ? data.named.length + ' already on your list by name, not added: ' + data.named.join(', ') + '. ' : '') + (waiting ? waiting + (waiting === 1 ? ' repeat job needs' : ' repeat jobs need') + ' a first date in Repeat jobs. ' : '') + 'Review responsibilities and procedures before releasing it to the team.';
      M[slot + 'Text'] = message; draw();
      if (M.view === 'week') load(true);
    }, function (error) { if (M !== model) return; M.importBusy = false; M[slot + 'Error'] = why(error, 'Could not load the schedule. Your choices are kept. Try again.'); draw(); });
  }
  function flowAction(task, day, slot, kind, action, workerId, control) {
    if (!hasPlan(task) || !workEnabled(task, day)) return;
    var item = flowList(task, day).filter(function (entry) { return entry.slot === slot; })[0] || { slot: slot, kind: kind, record: null }, d = workDraft(task, day, item), key = flowKey(task, day, slot), model = M;
    if (action === 'perform' && !task.plan.checks.every(function (label) { return d.checked.indexOf(label) >= 0; })) { delete M.refusals[key]; M.flowErrors[key] = 'Finish every required check before recording this clean.'; draw(); return; }
    if ((action === 'block' || action === 'reopen') && !d.note.trim()) { delete M.refusals[key]; M.flowErrors[key] = action === 'block' ? 'Write why this clean cannot be completed.' : 'Write a reason before reopening this clean.'; draw(); return; }
    if (action === 'perform' && C.shared() && !workerId && askWho()) { openPicker(task, day, { slot: slot, kind: kind, control: control }); return; }
    var sheet = picker, options = { slot: slot, kind: kind, checked: d.checked.slice(), note: d.note.trim() };
    M.pending[occurrence(task, day)] = { slot: slot, kind: kind, control: control || action }; delete M.flowErrors[key]; delete M.flowSaved[key]; delete M.refusals[key];
    if (sheet) { sheet.selected = workerId; sheet.busy = true; sheet.error = ''; drawPicker(); }
    draw();
    C.act(task, day, item.record, action, workerId || B.who(), options).then(function (value) {
      if (M !== model) return; delete M.pending[occurrence(task, day)]; if (action === 'perform' && value.flow && value.flow.status !== 'awaiting') savedAt[occurrence(task, day)] = Date.now(); if (M.workDrafts[key]) M.workDrafts[key].newEvent = false; if (!value.recovered || !value.changed) delete M.workDrafts[key]; putDone(value);
      var by = forWho(workerId || B.who());
      var words = action === 'perform' ? value.flow.status === 'awaiting' ? 'Recorded ' + task.text + by + '. Awaiting second check.' : 'Recorded ' + task.text + ' done' + by + '.' : action === 'verify' ? 'Second check saved for ' + task.text + '.' : action === 'block' ? 'Recorded unable to complete: ' + task.text + '.' : action === 'reopen' ? 'Reopened ' + task.text + '.' : 'Saved checks for ' + task.text + '.';
      if (value.recovered && value.changed) words = 'Earlier save confirmed for ' + task.text + '. Your further changes are kept.';
      if (value.advanced) { words = 'Earlier save confirmed for ' + task.text + '. This clean has changed again.'; delete M.refusals[key]; M.flowErrors[key] = 'Refresh to check before continuing. Your further changes are kept.'; }
      M.flowSaved[key] = words + ' Saved ' + T.clock(T.now()) + '.';
      // a recorded job folds shut, so the next job is in reach (1 Dec 2026: each stayed open, about 500 px); the toast and
      // the row's name and time say what was saved
      if ((action === 'perform' || action === 'verify') && control !== 'add' && !value.advanced && !(value.recovered && value.changed) && flowSummary(task, day).done) delete M.expanded[occurrence(task, day)];
      draw();
      if (picker === sheet && sheet) { sheet.busy = false; closePicker(); }
      if (C.allowed()) P.toast(words);
      if (control !== 'add' && !value.advanced && !(value.recovered && value.changed)) jobSaved();
    }, function (error) {
      if (M !== model) return; delete M.pending[occurrence(task, day)]; M.refusals[key] = true; M.flowErrors[key] = error && error.code === 'stale' ? 'This clean changed on another screen. Refresh before trying again. Your checks are kept.' : why(error, 'Could not save this clean. Your checks are kept. Try again.', 'Refused: not saved. It may have changed on another screen. Tap Refresh to check. Your checks are kept.');
      if (picker === sheet && sheet) { sheet.busy = false; sheet.error = M.flowErrors[key]; sheet.failed = true; drawPicker(); }
      draw();
    });
  }
  function addFlow(task, day, kind) {
    if (!workEnabled(task, day)) return;
    var slot = C.newSlot(kind); M.expanded[occurrence(task, day)] = true; workDraft(task, day, { slot: slot, kind: kind, record: null }).newEvent = true;
    flowAction(task, day, slot, kind, 'save', null, 'add');
  }
  function patchWork(task, day, item) {
    var key = flowKey(task, day, item.slot), panel = M.root && M.root.querySelector('[data-cln-occurrence="' + key + '"]'); if (!panel) return;
    var d = workDraft(task, day, item), all = task.plan.checks.every(function (label) { return d.checked.indexOf(label) >= 0; }), perform = panel.querySelector('[data-cln="flow-perform"]'), saveChecks = panel.querySelector('[data-cln="flow-save"]');
    if (perform) perform.disabled = !workEnabled(task, day) || !all;
    if (saveChecks) saveChecks.disabled = !workEnabled(task, day) || !workDirty(d);
    delete M.flowErrors[key]; delete M.flowSaved[key];
    Array.prototype.forEach.call(panel.querySelectorAll('.p-err, .lk-stamp'), function (el) { el.remove(); });
    var discard = panel.querySelector('[data-cln="flow-discard"]'), actions = panel.querySelector('.cln-work-actions');
    if (workDirty(d) && !discard && actions) actions.insertAdjacentHTML('beforeend', '<button type="button" class="p-link" data-cln="flow-discard" data-id="' + esc(task.id) + '" data-day="' + esc(day) + '" data-slot="' + esc(item.slot) + '" data-kind="' + esc(item.kind) + '">Undo unsaved checks</button>');
    else if (!workDirty(d) && discard) discard.remove();
  }
  function changeWork(input) {
    var task = taskById(input.getAttribute('data-id')), day = input.getAttribute('data-day'), slot = input.getAttribute('data-slot');
    if (!hasPlan(task) || !workEnabled(task, day)) return;
    var item = flowList(task, day).filter(function (entry) { return entry.slot === slot; })[0]; if (!item) return;
    var d = workDraft(task, day, item);
    if (input.hasAttribute('data-cln-note')) d.note = input.value;
    else { var label = task.plan.checks[+input.getAttribute('data-cln-check')], at = d.checked.indexOf(label); if (input.checked && at < 0) d.checked.push(label); else if (!input.checked && at >= 0) d.checked.splice(at, 1); }
    patchWork(task, day, item);
    if (closeView) reportClose(closeProgress(closeView.day, closeView.sectionId));
  }
  function changePlan(input) {
    if (!M.draft || !M.draft.plan || M.saveBusy) return;
    if (input.hasAttribute('data-cln-verifier')) { var id = input.getAttribute('data-cln-verifier'), ids = M.draft.plan.verifiers, at = ids.indexOf(id); if (input.checked && at < 0) ids.push(id); else if (!input.checked && at >= 0) ids.splice(at, 1); }
    else if (input.hasAttribute('data-cln-repeat')) { var repeatKey = input.getAttribute('data-cln-repeat'); M.draft.plan.repeat[repeatKey] = repeatKey === 'days' ? +input.value : input.value; }
    else { var key = input.getAttribute('data-cln-plan'); M.draft.plan[key] = key === 'checks' ? input.value.split('\n').map(function (line) { return line.trim(); }).filter(Boolean) : input.value; }
    M.saveError = M.savedText = M.saveState = ''; patchSave();
  }
  function tick(task, day, workerId) {
    if (!canAct(task, day)) return;
    var before = record(task, day); if (before && before.done) { if (C.canUndo(before)) undo(before, task.text); else { P.toast('This tick can no longer be undone.'); draw(); } return; }
    if (C.shared() && !workerId && askWho()) { openPicker(task, day); return; }
    var key = occurrence(task, day), model = M, sheet = picker; M.pending[key] = { undo: false }; delete M.tickErrors[key];
    if (sheet) { sheet.selected = workerId; sheet.busy = true; sheet.error = ''; drawPicker(); }
    draw();
    C.tick(task, day, before, workerId || B.who()).then(function (value) {
      if (M !== model) return; delete M.pending[key]; putDone(value); savedAt[key] = Date.now();
      draw(); if (picker === sheet && sheet) { sheet.busy = false; closePicker(); }
      if (C.allowed()) P.toast('Marked ' + task.text + ' done' + forWho(workerId || B.who()), C.canUndo(value) ? { label: 'Undo', fn: function () { undo(value, task.text); } } : null);
      jobSaved();
    }, function (error) {
      if (M !== model) return; delete M.pending[key]; var message = why(error, 'Could not confirm this tick. Refresh to check before trying again.', 'Refused: not ticked. It may have been ticked on another screen. Tap Refresh to check.');
      M.tickErrors[key] = message; M.refusals[key] = true;
      if (picker === sheet && sheet) { sheet.busy = false; sheet.error = message; sheet.failed = true; drawPicker(); }
      draw();
    });
  }
  function undo(value, text) {
    if (!C.allowed() || !C.canUndo(value)) { P.toast('This tick can no longer be undone. Refresh to check the list.', null, 0, 'bad'); return; }
    var key = value.day + '_' + value.task, model = M; if (M.pending[key]) return; M.pending[key] = { undo: true }; delete M.tickErrors[key]; draw();
    C.undo(value).then(function (next) { if (M !== model) return; delete M.pending[key]; putDone(next); draw(); if (C.allowed()) P.toast('Undone: ' + text); jobSaved(); }, function (error) { if (M !== model) return; delete M.pending[key]; M.tickErrors[key] = why(error, 'Could not undo this tick. Refresh to check the list.', 'Refused: not undone. It may have changed on another screen. Tap Refresh to check.'); M.refusals[key] = true; draw(); });
  }
  /* Back to Today after Change this job: the same group and page, the job's details open, and the job in view. The row
     may now be the version that starts tomorrow only from tomorrow, so it is found by its date and root, not its id. */
  function backToJob(back) {
    var target = M.root && (M.root.querySelector('#cln-detail-' + back.key) || Array.prototype.filter.call(M.root.querySelectorAll('[data-cln-row]'), function (el) { return el.getAttribute('data-cln-row') === back.key; })[0]);
    if (target) { target.setAttribute('tabindex', '-1'); target.focus({ preventScroll: true }); target.scrollIntoView({ block: 'nearest' }); }
  }
  function startEditor(task) {
    if (!C.chef() || M.saveBusy || M.archiveBusy) return;
    if (dirtyDraft()) { M.saveError = 'Save or undo your unsaved changes before choosing another job.'; draw(); return; }
    M.editor = true; M.view = 'setup'; M.editId = task ? task.id : ''; if (task) { var selectedIndex = repeatMatches().map(function (item) { return item.id; }).indexOf(task.id); if (selectedIndex >= 0) M.repeatPage = Math.floor(selectedIndex / 6); } M.draft = draftFor(task); M.original = JSON.stringify(M.draft); M.newW = 0; M.newK = ''; M.saveError = M.savedText = M.saveState = ''; draw();
    var field = M.root.querySelector('#cln-text'); if (field) field.focus();
  }
  function patchSave() {
    if (!shown()) return; var btn = M.root.querySelector('[data-cln="save"]'); if (btn) P.btnPatch(btn, saveButton());
    var revert = M.root.querySelector('[data-cln="revert"]'); if (revert) revert.disabled = M.saveBusy || !dirtyDraft();
    var note = M.root.querySelector('.cln-save-note'); if (note) { note.textContent = M.saveError || M.savedText; note.classList.toggle('p-err', !!M.saveError); note.setAttribute('role', M.saveError ? 'alert' : 'status'); }
  }
  function changeControl(input) {
    if (!C.chef()) return; var key = input.getAttribute('data-cln-control');
    if (key === 'work-query') { M.workQuery = input.value; M.workPage = 0; }
    else if (key === 'work-filter') { M.workFilter = input.value; M.workPage = 0; }
    else if (key === 'repeat-query') { M.repeatQuery = input.value; M.repeatPage = 0; }
    else if (key === 'repeat-group') { M.repeatGroup = input.value; M.repeatPage = 0; }
    draw();
  }
  function changeField(input) {
    if (!M.draft || M.saveBusy) return; var key = input.getAttribute('data-cln-field');
    if (key === 'addkind') { if (M.newK !== input.value) { M.newK = KINDS.indexOf(input.value) >= 0 ? input.value : ''; patchAddDay(); } return; }
    if (key === 'section') { M.draft.shared = input.value === '_shared'; M.draft.section = M.draft.shared ? '' : input.value; }
    else M.draft[key] = input.value;
    M.saveError = M.savedText = M.saveState = ''; clearTimeout(savedTimer); patchSave();
    if (key === 'section' && addOn()) patchAddDay();
  }
  function save() {
    if (!C.chef() || !M.draft || !dirtyDraft() || M.saveBusy) return;
    if (M.state !== 'ok' || M.editId && !taskById(M.editId)) { M.saveError = 'Refresh cleaning before saving this job. Your changes are kept.'; draw(); return; }
    var d = M.draft, error = !d.text.trim() ? 'Write the cleaning job.' : !d.area.trim() ? 'Choose or write the area or equipment.' : !d.shared && !C.sections().some(function (s) { return s.id === d.section; }) ? 'Choose the responsible section.' : !d.dows.length ? 'Choose at least one repeat day.' : d.plan && d.plan.repeat && !(Number.isInteger(d.plan.repeat.days) && d.plan.repeat.days >= 2 && d.plan.repeat.days <= 30) ? 'Repeat every 2 to 30 days, whole days only.' : d.plan && d.plan.verification && cannotCheck(d.plan.verifiers).length ? cannotCheck(d.plan.verifiers).map(checkerName).join(', ') + ' cannot do the second check. Untick them, or give them Tick in Staff.' : '';
    if (error) { M.saveError = error; M.saveState = 'error'; draw(); return; }
    var model = M, old = M.editId ? taskById(M.editId) : null, weigh = old ? null : addWeigh(), today = T.dow(T.at(T.day())); M.saveBusy = true; M.saveError = M.savedText = ''; M.saveState = 'busy'; draw();
    // a new job's weight goes in the job's own batch (step 4c): both land, or neither
    C.saveTask(Object.assign({}, d, { text: d.text.trim(), area: d.area.trim(), dows: d.dows.slice() }), old, weigh).then(function (result) {
      if (M !== model) return; M.saveBusy = false; if (result.closed) putTask(result.closed); putTask(result.task); M.editId = result.task.id;
      var root = jobKey(result.task), landed = result.weighed, note = '';
      if (landed) { M.plan.w[root] = landed.w; if (landed.k) M.plan.k[root] = landed.k; }
      // an earlier send landed after its answer was lost, with another weight or none: the weight chosen now is sent apart
      if (result.recovered && weigh && (!landed || landed.w !== weigh.w || landed.k !== weigh.k) && C.planSave) {
        var w1 = {}, k1 = {}; w1[root] = weigh.w; k1[root] = weigh.k;
        C.planSave(w1, k1).then(function () { M.plan.w[root] = weigh.w; if (weigh.k) M.plan.k[root] = weigh.k; else delete M.plan.k[root]; },
          function () { if (M !== model) return; M.savedText += ' Its weight did not save: set it in Weights and days.'; patchSave(); });
      }
      M.newW = 0; M.newK = '';
      if (landed && !result.recovered) note = ' ' + WEIGHTS[landed.w] + (landed.k ? ', ' + landed.k.toLowerCase() : '') + ': its weight is saved.';
      if (result.recovered) { M.original = JSON.stringify(draftFor(result.task)); M.saveState = ''; M.savedText = 'Earlier save confirmed. Your further changes are kept; save them to apply from tomorrow.'; draw(); return; }
      var tonight = !old && result.task.from <= T.at(T.day()) && result.task.dows.indexOf(today) >= 0;
      M.draft = draftFor(result.task); M.original = JSON.stringify(M.draft); M.saveState = 'done'; M.savedText = 'Saved ' + result.task.text + '. ' + (result.task.from > T.at(T.day()) ? 'Starts tomorrow.' : tonight ? 'Starts today: due at tonight\'s close.' : 'Starts today.') + note; draw();
      savedTimer = setTimeout(function () { if (M === model && M.saveState === 'done') { M.saveState = ''; patchSave(); } }, 1400);
    }, function (error) { if (M !== model) return; M.saveBusy = false; M.saveState = 'error'; M.saveError = error && error.code === 'stale' ? 'Someone else changed this job. Tap Refresh, then open it again. Your changes are kept.' : weigh && error && error.code === 'permission-denied' ? 'Refused: nothing was saved, neither the job nor its weight. Your changes are kept.' : why(error, 'Could not save. Your changes are kept. Try again.', 'Refused: nothing was saved. Tap Refresh, then open the job again. Your changes are kept.'); draw(); });
  }
  function archive(task) {
    if (!C.chef() || dirtyDraft() || busy()) { if (dirtyDraft()) { M.saveError = 'Save or undo your unsaved changes before archiving.'; draw(); } return; }
    if (B.arm && !B.arm('cln-archive-' + task.id, draw)) return;
    var model = M; M.archiveBusy = task.id; M.saveError = ''; draw();
    C.archiveTask(task).then(function (closed) { if (M !== model) return; M.archiveBusy = ''; putTask(closed); if (M.editId === task.id) { M.draft = null; M.original = ''; M.editId = ''; } draw(); if (C.allowed()) P.toast('Archived ' + task.text + ' from tomorrow'); }, function (error) { if (M !== model) return; M.archiveBusy = ''; M.saveError = why(error, 'Could not archive this job. Try again.'); draw(); });
  }
  function pickerValid() { return !!(picker && C.allowed() && C.context() === picker.context && C.identity() === picker.identity && T.day() === picker.day && shown() && C.canTick()); }
  function closePicker(noBack, force) {
    if (!popup || picker && picker.busy && !force) return;
    var old = picker; picker = null; popup.remove(); popup = null; B.ovDone('cleaning', noBack); document.documentElement.classList.toggle('sheet-open', !!document.querySelector('.sheet'));
    if (!force && old && shown()) { var next = M.root.querySelector('[data-cln="tick"][data-id="' + old.task.id + '"], [data-cln="details"][data-id="' + old.task.id + '"], [data-cln="flow-quick"][data-id="' + old.task.id + '"]'); if (next && !next.disabled) next.focus({ preventScroll: true }); }
    if (!force && C.sheetNext) C.sheetNext();
  }
  function pickerBack() { if (picker && picker.busy) { B.ovPush('cleaning', pickerBack); B.say('The cleaning tick is still saving.'); } else closePicker(true); }
  function drawPicker() {
    if (!popup || !picker) return; if (!pickerValid()) { closePicker(true, true); return; }
    var all = C.workers(), recent = C.recent(), first = [], rest;
    recent.forEach(function (id) { var p = all.filter(function (person) { return person.id === id; })[0]; if (p && first.indexOf(p) < 0) first.push(p); }); rest = all.filter(function (p) { return first.indexOf(p) < 0; });
    var off = picker.busy || picker.failed;
    function names(people, cls) { return '<div class="pt-names ' + cls + '">' + people.map(function (p) { return '<button type="button" class="chip" data-cln-person="' + esc(p.id) + '"' + (off ? ' disabled' : '') + '>' + (picker.busy && picker.selected === p.id ? ink(p.name) : esc(p.name)) + '</button>'; }).join('') + '</div>'; }
    var active = document.activeElement, personFocus = active && popup.contains(active) && active.getAttribute('data-cln-person'), actionFocus = active && popup.contains(active) && active.getAttribute('data-cln-picker');
    var pane = popup.querySelector('.pt-sheet'), html = '<div class="sheet-grip" aria-hidden="true"></div><h3 id="cln-who-title">Who did this?</h3><p class="pt-item">' + esc(picker.task.text) + ' <span>' + esc(picker.task.area) + '</span></p>' +
      (first.length ? '<p class="hint">Signed in on this device today</p>' + names(first, 'cln-recent') : '') + (rest.length ? (first.length ? '<button type="button" class="p-link pt-others-button" data-cln-picker="others" aria-expanded="' + picker.others + '"' + (off ? ' disabled' : '') + '>Others...</button>' : '') + (picker.others || !first.length ? names(rest, 'cln-others') : '') : '') +
      (!all.length ? '<p class="p-err" role="status">No eligible kitchen names are available. Close and check the staff list.</p>' : '') +
      (picker.busy ? '<p class="pt-status" role="status">' + ink('Recording... Not saved yet.') + '</p>' : '') + (picker.error ? '<p class="p-err pt-status" role="alert">' + esc(picker.error) + '</p><button type="button" class="btn" data-cln-picker="refresh">Close and refresh</button>' : '') +
      '<button type="button" class="btn sheet-x" data-cln-picker="cancel"' + (picker.busy ? ' disabled' : '') + '>Cancel</button>';
    if (pane.lkHTML !== html) { pane.innerHTML = html; pane.lkHTML = html; }
    pane.setAttribute('aria-busy', String(picker.busy)); if (picker.busy) pane.focus({ preventScroll: true });
    else if (personFocus || actionFocus) { var next = Array.prototype.filter.call(pane.querySelectorAll('[data-cln-person], [data-cln-picker]'), function (el) { return personFocus ? el.getAttribute('data-cln-person') === personFocus : el.getAttribute('data-cln-picker') === actionFocus; })[0]; if (next && !next.disabled) next.focus({ preventScroll: true }); }
  }
  function openPicker(task, day, flowItem) {
    if (picker || C.sheetBusy && C.sheetBusy() || !canAct(task, day)) return;
    picker = { task: task, day: day, flow: flowItem || null, identity: C.identity(), context: C.context(), selected: '', busy: false, error: '', failed: false, others: false };
    popup = document.createElement('div'); popup.id = 'cln-worker-sheet'; popup.innerHTML = '<div class="sheet-bg" data-cln-picker="cancel"></div><section class="sheet pt-sheet" role="dialog" aria-modal="true" aria-labelledby="cln-who-title" tabindex="-1"></section>'; document.body.appendChild(popup); B.ovPush('cleaning', pickerBack); document.documentElement.classList.add('sheet-open'); drawPicker();
    var first = popup.querySelector('[data-cln-person], button[data-cln-picker="cancel"]'); if (first) first.focus({ preventScroll: true });
  }
  function click(event) {
    var button = event.target.closest && event.target.closest('[data-cln]'); if (!button || !M.root || !M.root.contains(button) || button.disabled || !C.allowed()) return;
    if (checkDay()) { event.preventDefault(); return; }
    var action = button.getAttribute('data-cln'), id = button.getAttribute('data-id'), task = id && taskById(id); event.preventDefault();
    if (busy() && ['refresh', 'today', 'week', 'setup', 'first-date', 'previous', 'next', 'this-week'].indexOf(action) >= 0) { P.toast('Wait for the cleaning change to save.'); return; }
    if (M.weights && weighDirty() && ['weights-back', 'today', 'week', 'setup', 'hide-setup'].indexOf(action) >= 0) { M.wError = 'Save your weight changes, or Undo changes, before leaving.'; patchWeigh(); var sv = M.root.querySelector('[data-cln="weights-save"]'); if (sv) sv.focus(); }
    else if (M.weights && (sugDirty() || M.sug && M.sug.saving) && ['weights-back', 'today', 'week', 'setup', 'hide-setup'].indexOf(action) >= 0) { M.sug.error = M.sug.saving ? 'Wait for the save to finish.' : 'Save the days, or Drop the suggestion, before leaving.'; M.wFilter = 'changes'; draw(); var sb = M.root.querySelector('[data-cln="sug-save"]:not([disabled])') || M.root.querySelector('.cln-sug-dock [role="status"]'); if (sb) { sb.setAttribute('tabindex', sb.tagName === 'BUTTON' ? '0' : '-1'); sb.focus(); } }
    else if (M.weights && daysDirty() && ['weights-back', 'today', 'week', 'setup', 'hide-setup'].indexOf(action) >= 0) { M.dError = 'Save the days, or Undo, before leaving.'; patchDays(); var sd = M.root.querySelector('[data-cln="days-save"]'); if (sd) sd.focus(); }
    else if (action === 'tick' && task) tick(task, button.getAttribute('data-day'));
    else if (action === 'who-ask' && C.shared()) { M.askWho = askWho() ? '' : C.identity(); draw(); var whoButton = M.root.querySelector('[data-cln="who-ask"]'); if (whoButton) whoButton.focus({ preventScroll: true }); }
    else if (action === 'change-job' && C.chef() && task && closeView) {
      /* In Night close the job is changed on a trip to Cleaning (Back to Night close returns), never inside the guide. */
      var closeTo = currentOf(task); if (!closeTo) return; changeAsked = closeTo.id;
      if (window.LK_NIGHT && window.LK_NIGHT.openBook) window.LK_NIGHT.openBook('cleaning'); else location.hash = '#/cleaning';
    }
    else if (action === 'change-job' && C.chef() && task) { var changeTo = currentOf(task); if (!changeTo || dirtyDraft() || M.saveBusy || M.archiveBusy) { if (dirtyDraft()) { M.view = 'setup'; M.editor = true; M.saveError = 'Save or undo your unsaved changes first.'; draw(); } return; } M.back = { view: M.view, day: button.getAttribute('data-day'), key: occurrence(task, button.getAttribute('data-day')), group: M.workGroup, page: M.workPage, query: M.workQuery, filter: M.workFilter, selected: M.selected, week: M.week }; M.repeatQuery = ''; M.repeatGroup = 'all'; startEditor(changeTo); }
    else if (action === 'sheet') sheetOpen();
    else if (action === 'sheet-down') sheetDown();
    else if (action === 'sheet-save') sheetSave();
    else if (action === 'sheet-cancel' && M.sheet && !M.sheet.saving) { M.sheet.result = null; draw(); }
    else if (action === 'details' && hasPlan(task)) { var detailDay = button.getAttribute('data-day'), detailKey = occurrence(task, detailDay); M.expanded[detailKey] = !M.expanded[detailKey]; draw(); }
    else if (action === 'week-details' && hasPlan(task) && C.chef()) { M.selected = button.getAttribute('data-day'); M.expanded[occurrence(task, M.selected)] = true; draw(); var detail = M.root.querySelector('#cln-detail-' + occurrence(task, M.selected)); if (detail) { detail.setAttribute('tabindex', '-1'); detail.focus({ preventScroll: true }); } }
    else if (action === 'group' && C.chef()) { var group = button.getAttribute('data-group'); M.workGroup = M.workGroup === group ? '' : group; M.workPage = 0; draw(); }
    else if (action === 'group-page' && C.chef()) { M.workPage = Math.max(0, +button.getAttribute('data-page') || 0); draw(); }
    else if (action === 'repeat-page' && C.chef()) { M.repeatPage = Math.max(0, +button.getAttribute('data-page') || 0); draw(); }
    else if (action === 'clear-work' && C.chef()) { M.workQuery = ''; M.workFilter = 'all'; M.workPage = 0; draw(); }
    else if (action === 'exception' && C.chef() && task) { var exceptionDay = button.getAttribute('data-day'); if (M.view === 'setup') { M.view = exceptionDay === T.day() ? 'today' : 'week'; M.selected = exceptionDay; M.week = monday(exceptionDay); } M.workQuery = ''; M.workFilter = 'all'; M.workGroup = chefGroupId(task); var exceptionGroup = chefGroups(tasksOn(exceptionDay)).filter(function (group) { return group.id === M.workGroup; })[0]; M.workPage = exceptionGroup ? Math.max(0, Math.floor(exceptionGroup.tasks.map(function (item) { return item.id; }).indexOf(task.id) / 6)) : 0; M.expanded[occurrence(task, exceptionDay)] = true; if (M.range !== range().join('|') || M.state === 'idle' || M.state === 'error') load(); draw(); var target = M.root.querySelector('#cln-detail-' + occurrence(task, exceptionDay)) || Array.prototype.filter.call(M.root.querySelectorAll('[data-cln-row]'), function (element) { return element.getAttribute('data-cln-row') === occurrence(task, exceptionDay); })[0]; if (target) { target.setAttribute('tabindex', '-1'); target.focus({ preventScroll: true }); target.scrollIntoView({ block: 'nearest' }); } }
    else if (action === 'temperature') { M.temperatureOpen = !M.temperatureOpen; draw(); }
    else if (action === 'pack-down-jump' && button.getAttribute('data-group')) {
      var lineKey = button.getAttribute('data-group'); M.openLines = M.openLines || {}; M.openLines[lineKey] = true; draw();
      var lineButton = lineToggle(lineKey); if (lineButton) { lineButton.focus({ preventScroll: true }); lineButton.scrollIntoView({ block: 'start' }); }
    }
    // the redraw replaces the button: focus goes back to it, so a keyboard or switch stays on the line it opened
    else if (action === 'line') { var key = button.getAttribute('data-group'); M.openLines = M.openLines || {}; M.openLines[key] = !M.openLines[key]; draw(); var again = lineToggle(key); if (again) again.focus({ preventScroll: true }); }
    else if (action === 'pack-down-jump') {
      var packHeading = M.root.querySelector('#cln-packdown-' + T.day()) || M.root.querySelector('.cln-packdown-title');
      if (packHeading) { packHeading.focus({ preventScroll: true }); packHeading.scrollIntoView({ block: 'start' }); }
    }
    else if (action === 'discard-earlier') { if (!earlierDrafts().length || B.arm && !B.arm('cln-discard-earlier', draw)) return; earlierDrafts().forEach(function (key) { delete M.workDrafts[key]; delete M.flowErrors[key]; delete M.flowSaved[key]; }); M.earlierCleared = 'Undone: earlier unsaved cleaning checks. Saved records were kept.'; draw(); var confirmation = M.root.querySelector('.cln-earlier-status'); if (confirmation) confirmation.focus({ preventScroll: true }); P.toast('Undone: earlier unsaved cleaning checks'); }
    else if (action === 'import-schedule') importSchedule();
    else if (action === 'import-packdown') importSchedule('packdown');
    else if (action === 'import-section') importSchedule('section');
    else if (action === 'first-date' && C.chef() && task) { M.repeatQuery = ''; M.repeatGroup = 'all'; startEditor(task); var firstDate = M.root.querySelector('#cln-repeat-anchor'); if (firstDate) firstDate.focus(); }
    else if (action === 'flow-add' && hasPlan(task)) addFlow(task, button.getAttribute('data-day'), button.getAttribute('data-kind'));
    else if (action === 'flow-discard' && hasPlan(task)) { var discardKey = flowKey(task, button.getAttribute('data-day'), button.getAttribute('data-slot')); delete M.workDrafts[discardKey]; delete M.flowErrors[discardKey]; draw(); }
    else if (action === 'flow-quick' && hasPlan(task)) { var quickDay = button.getAttribute('data-day'), quickSlot = button.getAttribute('data-slot'), quickKind = button.getAttribute('data-kind'), quickCurrent = flowRecord(task, quickDay, quickSlot); if (quickCurrent && quickCurrent.done) { if (!C.canUndo(quickCurrent)) return; workDraft(task, quickDay, { slot: quickSlot, kind: quickKind, record: quickCurrent }).note = 'Undo by recorder'; flowAction(task, quickDay, quickSlot, quickKind, 'reopen', null, 'quick'); } else { if (task.plan.checks.length) { if (!packTap(task, quickDay, quickSlot)) { M.expanded[occurrence(task, quickDay)] = true; draw(); return; } workDraft(task, quickDay, { slot: quickSlot, kind: quickKind, record: quickCurrent }).checked = task.plan.checks.slice(); } flowAction(task, quickDay, quickSlot, quickKind, 'perform', null, 'quick'); } }
    else if (hasPlan(task) && ['flow-save', 'flow-block', 'flow-perform', 'flow-verify', 'flow-reopen'].indexOf(action) >= 0) flowAction(task, button.getAttribute('data-day'), button.getAttribute('data-slot'), button.getAttribute('data-kind'), action.slice(5));
    else if (action === 'refresh') { if (M.sug && !M.sug.saving) sugDrop('Refreshed: the jobs were read again, so press Suggest the days again.'); load(true, true); if (M.view === 'setup' && C.chef() && !M.wBusy) loadPlan(true); }
    else if (action === 'weights' && C.chef()) { M.weights = true; M.wError = ''; draw(); loadPlan(); var wh = M.root.querySelector('#cln-plan-title'); if (wh) wh.focus(); }
    else if (action === 'weights-back' && C.chef()) { M.weights = false; draw(); var wb = M.root.querySelector('[data-cln="weights"]'); if (wb) wb.focus(); else { var rh = M.root.querySelector('#cln-plan-title'); if (rh) rh.focus(); } }
    else if (action === 'weights-retry' && C.chef()) { M.plan.state = 'idle'; loadPlan(); draw(); }
    else if (action === 'weights-filter' && C.chef()) { var wf = button.getAttribute('data-f'); M.wFilter = wf === 'none' ? 'none' : wf === 'changes' && M.sug ? 'changes' : 'all'; draw(); var fc = M.root.querySelector('.cln-weigh-filter [data-f="' + M.wFilter + '"]'); if (fc) fc.focus({ preventScroll: true }); }
    else if (action === 'weights-undo' && C.chef() && !M.wBusy) { M.wDraft = {}; M.kDraft = {}; M.wError = ''; draw(); }
    else if (action === 'weights-save' && C.chef()) saveWeights();
    else if (action === 'sug-start' && C.chef()) sugStart();
    else if (action === 'sug-save' && C.chef()) sugSave();
    else if (action === 'sug-drop' && C.chef() && M.sug && !M.sug.saving) { var had = M.sug.saved.length; sugDrop(had ? 'Saved changes stay. The rest was dropped.' : 'Suggestion dropped. Nothing was saved.'); draw(); var ss = M.root.querySelector('[data-cln="sug-start"]'); if (ss) ss.focus(); }
    else if (['sug-rule', 'sug-keep', 'sug-other', 'sug-reset'].indexOf(action) >= 0 && C.chef() && M.sug && M.sug.state === 'ready' && !M.sug.saving) {
      var sid = button.getAttribute('data-id'), sg2 = M.sug, focusId = sid;
      if (action === 'sug-rule') { var rule = button.getAttribute('data-rule'); if (rule === 'twoHeavy' || rule === 'cap') sg2[rule] = !sg2[rule]; }
      else if (action === 'sug-keep') sg2.keep[sid] = true;
      else if (action === 'sug-other') { var ch2 = sg2.changes.filter(function (c) { return c.id === sid; })[0]; if (ch2) sg2.avoid[sid] = (sg2.avoid[sid] || []).concat(ch2.days); }
      else { delete sg2.keep[sid]; delete sg2.avoid[sid]; delete sg2.pick[sid]; }
      sg2.error = ''; sugRun(); draw();
      // focus stays with the job that was changed, or the rule pressed
      var back2 = action === 'sug-rule' ? M.root.querySelector('[data-cln="sug-rule"][data-rule="' + button.getAttribute('data-rule') + '"]') : Array.prototype.filter.call(M.root.querySelectorAll('.cln-sug-row'), function (row) { return row.getAttribute('data-template') === focusId; })[0];
      if (back2) { var bt = back2.matches('button') ? back2 : back2.querySelector('button') || back2; if (!bt.matches('button')) bt.setAttribute('tabindex', '-1'); bt.focus({ preventScroll: true }); }
    }
    else if (action === 'days-fold' && C.chef()) { M.daysOpen = !M.daysOpen; patchDays(); if (M.daysOpen) loadStaff(); var df = M.root.querySelector('[data-cln="days-fold"]'); if (df) df.focus({ preventScroll: true }); }
    else if (action === 'day-level' && canDays() && !M.dBusy) { var dl = dayLevels().slice(), dd = +button.getAttribute('data-dow'); if (QUIET.indexOf(dd) < 0) { dl[dd] = +button.getAttribute('data-w'); M.dDraft = dl; M.dError = ''; M.dSaved = 0; patchDays(); } }
    else if (action === 'days-suggest' && canDays() && !M.dBusy) { var sg = daySuggest(M.staff), dn = dayLevels().slice(); if (sg) { [0, 1, 2, 3, 4].forEach(function (x) { if (sg[x]) dn[x] = sg[x]; }); M.dDraft = dn; M.dError = ''; M.dSaved = 0; patchDays(); } }
    else if (action === 'days-undo' && canDays() && !M.dBusy) { M.dDraft = null; M.dError = ''; patchDays(); }
    else if (action === 'days-save' && canDays()) saveDays();
    else if (action === 'weigh' && C.chef() && task && !M.wBusy) {
      var wk = jobKey(task), wv = +button.getAttribute('data-w');
      M.wDraft[wk] = wv; M.wError = ''; M.wSaved = 0;
      Array.prototype.forEach.call(button.parentNode.querySelectorAll('[data-cln="weigh"]'), function (chip) { chip.setAttribute('aria-pressed', String(+chip.getAttribute('data-w') === wv)); });
      var meta = button.closest('.cln-weigh-row').querySelector('.cln-weigh-meta'); if (meta) meta.textContent = rhythm(task);
      patchWeigh();
    }
    else if (action === 'today' || action === 'week') { M.back = null; M.view = action === 'week' && C.chef() ? 'week' : 'today'; draw(); load(); }
    else if (C.chef() && (action === 'previous' || action === 'next' || action === 'this-week')) { M.week = action === 'this-week' ? monday(T.day()) : shift(M.week, action === 'previous' ? -7 : 7); M.selected = M.week <= T.day() && T.day() <= shift(M.week, 6) ? T.day() : M.week; draw(); load(); }
    else if (action === 'day' && C.chef()) { M.selected = button.getAttribute('data-day'); M.workPage = 0; draw(); }
    else if (action === 'setup' && C.chef()) { M.back = null; M.editor = true; M.view = 'setup'; M.weights = false; draw(); if (M.state === 'idle') load(); else loadPlan(); var heading = M.root.querySelector('#cln-plan-title'); if (heading) heading.focus(); }
    else if (action === 'hide-setup' && C.chef()) { if (dirtyDraft() || M.saveBusy) { M.saveError = 'Save or undo your unsaved changes before closing.'; draw(); } else { var back = M.back; M.back = null; M.editor = false; M.view = back && back.view === 'week' ? 'week' : 'today'; if (back) { M.workGroup = back.group; M.workPage = back.page; M.workQuery = back.query; M.workFilter = back.filter; M.selected = back.selected; M.week = back.week; M.expanded[back.key] = true; } draw(); load(); if (back) backToJob(back); } }
    else if (action === 'add') startEditor(null);
    else if (action === 'edit' && task) startEditor(task);
    else if (action === 'archive' && task) archive(task);
    else if (action === 'repeat' && M.draft && !M.saveBusy) { var dow = +button.getAttribute('data-dow'), i = M.draft.dows.indexOf(dow); if (i < 0) M.draft.dows.push(dow); else M.draft.dows.splice(i, 1); M.draft.dows.sort(); M.saveError = M.savedText = M.saveState = ''; if (addOn()) patchAddDay(); else button.setAttribute('aria-pressed', String(i < 0)); patchSave(); }
    else if (action === 'repeat-off' && M.draft && M.draft.plan && M.draft.plan.repeat && !M.saveBusy) {
      delete M.draft.plan.repeat; M.saveError = M.saveState = ''; M.savedText = 'Now on the ticked days, not every few days. Check the method words: they may still say every few days. Save to start it tomorrow.'; draw();
      var said = M.root.querySelector('.cln-save-note'); if (said) { said.setAttribute('tabindex', '-1'); said.focus(); }
    }
    else if (action === 'add-weight' && M.draft && !M.saveBusy && addOn()) { var wv = +button.getAttribute('data-w'); M.newW = M.newW === wv ? 0 : wv; patchAddDay(); }
    else if (action === 'add-planner' && addOn()) { M.addLoad = ''; patchAddDay(); }
    else if (action === 'revert' && !M.saveBusy) { if (C.discardAttempt) C.discardAttempt(); M.draft = JSON.parse(M.original); M.newW = 0; M.newK = ''; M.saveError = M.savedText = M.saveState = ''; draw(); }
    else if (action === 'cancel-edit' && !M.saveBusy) { if (dirtyDraft() && B.arm && !B.arm('cln-cancel', draw)) return; if (C.discardAttempt) C.discardAttempt(); M.draft = null; M.original = ''; M.editId = ''; M.saveError = M.savedText = M.saveState = ''; draw(); }
    else if (action === 'save') save();
  }
  // One local deadline, for midnight or the next Undo expiry. No read at an Undo expiry and no timer polling.
  // A changed Queensland date invalidates the old view once, then opens the new day's bounded range.
  function armBoundary() {
    clearTimeout(boundaryTimer); if (!shown() || !C.allowed()) return;
    var next = T.at(shift(T.day(), 1)); M.done.forEach(function (r) { if (C.canUndo(r)) next = Math.min(next, r.doneAt + 120000); });
    boundaryTimer = setTimeout(function () { if (!checkDay()) draw(); }, Math.max(25, next - T.now() + 25));
  }
  function checkDay() {
    if (M.today === T.day()) { armBoundary(); return false; }
    if (M.sug && !M.sug.saving) sugDrop('A new day began, so the suggestion was dropped. Press Suggest the days again.');
    M.today = T.day(); M.selected = T.day(); M.week = monday(T.day()); closePicker(true, true); clearReads(); draw(); load(); return true;
  }
  function mount(root, close) { closeView = close || null; if (!C.act || !C.importTasks || !C.due || !window.LK_CLEANING_SCHEDULE || !K || K.api !== 1) { root.innerHTML = '<p class="hint" role="status">Reload the book to use the current cleaning schedule.</p><button type="button" class="btn dark" data-act="reload">Reload</button>'; return; } access(); M.root = root; checkDay(); draw(); load(); }
  function mountClose(root, options) {
    if (!options || ['pack', 'clean'].indexOf(options.step) < 0) return;
    mount(root, { day: options.day, sectionId: options.sectionId, step: options.step, compact: !!options.compact, onProgress: options.onProgress });
  }
  function unmount() { closeView = null; closePicker(true, true); clearTimeout(boundaryTimer); M.root = null; generation++; if (M.state === 'loading') M.state = 'idle'; }
  document.addEventListener('click', click);
  document.addEventListener('input', function (event) { if (M.root && M.root.contains(event.target) && event.target.hasAttribute('data-cln-field')) changeField(event.target); });
  document.addEventListener('change', function (event) { if (M.root && M.root.contains(event.target) && event.target.hasAttribute('data-cln-field')) changeField(event.target); });
  document.addEventListener('change', function (event) {
    var el = event.target; if (!M.root || !M.root.contains(el) || !el.hasAttribute('data-cln-sheet')) return;
    if (el.getAttribute('data-cln-sheet') === 'file') sheetFile(el);
    else if (el.getAttribute('data-cln-sheet') === 'tick' && sheetReview() && !M.sheet.saving) { var r = M.sheet.result.rows[+el.getAttribute('data-i')]; if (r && !r.saved) { r.on = el.checked; draw(); } }
  });
  document.addEventListener('input', function (event) { if (!M.root || !M.root.contains(event.target)) return; if (event.target.hasAttribute('data-cln-note') || event.target.hasAttribute('data-cln-check')) changeWork(event.target); else if (event.target.hasAttribute('data-cln-plan') || event.target.hasAttribute('data-cln-repeat')) changePlan(event.target); });
  document.addEventListener('change', function (event) {
    if (!M.root || !M.root.contains(event.target)) return;
    if (event.target.hasAttribute('data-cln-check')) changeWork(event.target);
    else if (event.target.hasAttribute('data-cln-verifier') || event.target.hasAttribute('data-cln-plan') || event.target.hasAttribute('data-cln-repeat')) changePlan(event.target);
    else if (event.target.hasAttribute('data-cln-import-section') && !M.importBusy) (M.importSections || (M.importSections = {}))[event.target.getAttribute('data-cln-import-section')] = event.target.value;
    else if (event.target.hasAttribute('data-cln-import-verifier') && !M.importBusy) { var id = event.target.getAttribute('data-cln-import-verifier'), ids = M.importVerifiers || (M.importVerifiers = []), at = ids.indexOf(id); if (event.target.checked && at < 0) ids.push(id); else if (!event.target.checked && at >= 0) ids.splice(at, 1); }
  });
  document.addEventListener('toggle', function (event) { if (event.target.classList && event.target.classList.contains('cln-import')) { if (event.target.classList.contains('cln-pack-import')) M.packImportOpen = event.target.open; else if (event.target.classList.contains('cln-section-import')) M.sectionImportOpen = event.target.open; else M.importOpen = event.target.open; } }, true);
  document.addEventListener('input', function (event) { if (M.root && M.root.contains(event.target) && event.target.hasAttribute('data-cln-control') && event.target.tagName === 'INPUT') changeControl(event.target); });
  document.addEventListener('change', function (event) { if (M.root && M.root.contains(event.target) && event.target.hasAttribute('data-cln-control') && event.target.tagName === 'SELECT') changeControl(event.target); });
  // Pick a date on a monthly job's suggestion: a real date from tomorrow; the rest is planned again around it
  document.addEventListener('change', function (event) {
    var el = event.target; if (!M.root || !M.root.contains(el) || !el.hasAttribute('data-cln-sugdate') || !C.chef() || !M.sug || M.sug.state !== 'ready' || M.sug.saving) return;
    var id = el.getAttribute('data-cln-sugdate'), v = el.value;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || T.day(T.at(v)) !== v || v <= T.day()) { M.sug.error = 'Pick a date from tomorrow.'; draw(); return; }
    M.sug.pick[id] = v; delete M.sug.avoid[id]; M.sug.error = ''; sugRun(); draw();
    var back = M.root.querySelector('[data-cln-sugdate="' + id + '"]'); if (back) back.focus({ preventScroll: true });
  });
  // a job's kind on Weights and days: kept as this page's work, no redraw (see patchWeigh)
  document.addEventListener('change', function (event) {
    var el = event.target; if (!M.root || !M.root.contains(el) || !el.hasAttribute('data-cln-kind') || !C.chef() || M.wBusy) return;
    var task = taskById(el.getAttribute('data-cln-kind')); if (!task) return;
    M.kDraft[jobKey(task)] = KINDS.indexOf(el.value) >= 0 ? el.value : ''; M.wError = ''; M.wSaved = 0; patchWeigh();
  });
  document.addEventListener('submit', function (event) { if (event.target.id === 'cln-form') { event.preventDefault(); save(); } });
  document.addEventListener('click', function (event) {
    if (!popup || !popup.contains(event.target)) return; var button = event.target.closest('[data-cln-person], [data-cln-picker]'); if (!button || button.disabled) return; event.preventDefault();
    var action = button.getAttribute('data-cln-picker'), person = button.getAttribute('data-cln-person');
    if (action === 'cancel') closePicker();
    else if (action === 'others' && picker && !picker.busy) { picker.others = !picker.others; drawPicker(); var first = popup.querySelector('.cln-others button'); if (first) first.focus({ preventScroll: true }); }
    else if (action === 'refresh') { closePicker(); load(true); }
    else if (person && pickerValid() && !picker.busy && !picker.failed) { if (picker.flow) flowAction(picker.task, picker.day, picker.flow.slot, picker.flow.kind, 'perform', person, picker.flow.control); else tick(picker.task, picker.day, person); }
  });
  document.addEventListener('keydown', function (event) { if (!popup) return; if (event.key === 'Escape') { event.preventDefault(); closePicker(); } if (event.key === 'Tab') { var pane = popup.querySelector('.pt-sheet'); if (picker.busy) { event.preventDefault(); pane.focus({ preventScroll: true }); } else B.trapTab(event, pane, 'button:not([disabled]), input:not([disabled])'); } });
  ['lk-access', 'lk-who', 'lk-admin', 'lk-cfg', 'lk-feat'].forEach(function (name) { window.addEventListener(name, function () { var open = access(); draw(); if (open && shown()) { drawPicker(); load(); } }); });
  window.addEventListener('lk-clock', checkDay);
  // Closing the tab asks from one place, the beforeunload in js/prep.js (24 Dec 2026). A page opened before that has a
  // js/prep.js that does not ask for this form, so the form asks itself there
  window.addEventListener('beforeunload', function (ev) { if (!(window.LK_PREP && window.LK_PREP.closeAsks) && dirty() && !(window.LK_UPDATE && window.LK_UPDATE.letGo && window.LK_UPDATE.letGo())) { ev.preventDefault(); ev.returnValue = ''; } });
  window.addEventListener('focus', function () { if (shown()) checkDay(); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden && shown()) checkDay(); });
  // This screen's section was changed, here or in another tab on this device: take it at the next draw that is not
  // waiting on a tick (draw() reads M.leadStale), so the change is never dropped and never lands mid-tick
  window.addEventListener('lk-device-section', function () { M.leadStale = true; if (shown() && M.state === 'ok') draw(); });
  window.LK_CLEANING = { api: 2, sheetAway: function () { closePicker(false, true); }, mount: mount, mountClose: mountClose, closeProgress: closeProgress, readCloseProgress: readCloseProgress, unmount: unmount, reset: reset, dirty: dirty, busy: busy, overlay: function () { return !!popup; } };
})();
