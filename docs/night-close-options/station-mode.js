// Interaction model for the fictional station. All identities, books and PIN checks are local fixtures.
'use strict';

const stationLockAfter = 10 * 60_000;
const stationReturnAfter = 2 * 60_000;
const stationPages = ['clean', 'prep', 'tomorrow', 'waste', 'orders'];
let deadlineTimer, unlocking = false, selectedPerson = '';

function stationHasEntry() {
  if (s.page === 'prep') return s.entryOpen || prepPicker !== null;
  const k = {clean:s.cleanTab || 0, waste:2, tomorrow:3, orders:4}[s.page];
  if (k === undefined) return false;
  const local = workLocal(s.section, k);
  return workHasInput(local.form) || !!local.who || local.block !== undefined || Object.keys(local.edits).length > 0;
}

function returnToStation() {
  s.page = 'close';
  s.trip = false;
  s.pickerOpen = false;
  s.autoEntry = false;
  s.section = s.station;
  prepPicker = null;
}

function startStation(fromTimer) {
  s.foreground = true;
  s.takeoverPending = false;
  s.section = s.station;
  s.guideSection = s.station;
  returnToStation();
  openSection(fromTimer);
}

function stationTrip(book) {
  if (!s.foreground || s.trip || !stationPages.includes(book)) return;
  s.pickerOpen = false;
  s.trip = true;
  s.autoEntry = false;
  s.page = book;
  s.lastTouch = Date.now();
  remember(); draw(); focusWork();
}

function stationSaved() {
  if (s.foreground && s.trip) returnToStation();
  remember(); draw(); deliver();
}

function lockStation(reason) {
  if (reason === 'day') stopClock();
  saveDrafts();
  writeFixture('tab','prep-form.' + sessionKey(),{entryOpen:s.entryOpen, draft:s.draft});
  s.locked = reason;
  if (reason === 'day') minute = 1440 + 240;
  s.pickerOpen = false;
  unlocking = false;
  selectedPerson = '';
  prepPicker = null;
  editor = null;
  heldEditor = null;
  remember(); draw();
  frame.querySelector('#st-lock-title')?.focus();
}

function unlockStation() {
  if (!unlocking || !['Cook 1','Cook 2'].includes(selectedPerson)) return;
  const changed = selectedPerson !== s.currentUser;
  const nextDay = s.locked === 'day';
  s.currentUser = selectedPerson;
  s.locked = false;
  s.lastTouch = Date.now();
  unlocking = false;
  selectedPerson = '';
  drafts = readFixture('tab','draft.' + sessionKey(),{});
  Object.assign(s,readFixture('tab','prep-form.' + sessionKey(),{entryOpen:false, draft:''}));
  if (nextDay) {
    s.newDay = true;
    s.foreground = s.takeoverPending = s.trip = s.started = s.entryOpen = false;
    s.draft = '';
    s.page = 'home';
  } else if (s.foreground || (s.device === 'shared' && due() && !s.released)) {
    if (changed || !s.started) {
      const first = steps.findIndex((_,i) => !statusFor(i,s.station).done);
      s.step = Math.max(0,first);
    }
    s.foreground = s.started = s.seen = true;
    s.takeoverPending = false;
    returnToStation();
  }
  remember(); draw(); deliver(); focusWork();
}

function checkStationTime(now = Date.now()) {
  if (s.locked || s.newDay || s.device !== 'shared') return false;
  const elapsed = now - s.lastTouch;
  if (elapsed >= stationLockAfter) {
    lockStation('idle');
    return true;
  }
  if (s.trip && elapsed >= stationReturnAfter && !stationHasEntry()) {
    returnToStation(); remember(); draw(); focusWork();
    return true;
  }
  return false;
}

function armStationTime() {
  clearTimeout(deadlineTimer);
  if (s.locked || s.newDay || s.device !== 'shared') return;
  const timeout = s.trip && !stationHasEntry() ? stationReturnAfter : stationLockAfter;
  deadlineTimer = setTimeout(() => { if (!checkStationTime()) armStationTime(); }, Math.max(1,s.lastTouch + timeout - Date.now()));
}

function stationTouch(event) {
  if (!event.isTrusted || s.locked || editor || !event.target.closest?.('.nt-kitchen')) return;
  if (checkStationTime()) {
    event.preventDefault();
    event.stopImmediatePropagation();
    return;
  }
  const now = Date.now();
  if (now - s.lastTouch > 500 || event.type !== 'pointermove') {
    s.lastTouch = now;
    remember(); armStationTime();
  }
}

function stationAction(action, btn) {
  if (s.locked) {
    if (action === 'unlock') unlocking = true;
    if (action === 'choose-person' && unlocking) selectedPerson = btn.dataset.person;
    if (action === 'confirm-pin') { unlockStation(); return; }
    draw();
    if (action === 'unlock') frame.querySelector('#st-lock-title')?.focus();
    if (action === 'choose-person') frame.querySelector('[data-station="confirm-pin"]')?.focus();
    return;
  }
  if (action === 'switch-cook') { lockStation('idle'); return; }
  if (action === 'finish-entry' && s.takeoverPending) { startStation(true); return; }
  if (!s.foreground) return;
  switch (action) {
    case 'books': s.pickerOpen = !s.pickerOpen; break;
    case 'dismiss-picker': s.pickerOpen = false; break;
    case 'open-book': stationTrip(btn.dataset.book); return;
    case 'return': returnToStation(); break;
    case 'see-handover': s.page = 'recap'; break;
    case 'leave-finished':
      if (checkCount(s.station) !== steps.length) return;
      s.foreground = false; s.released = true; s.page = 'home'; break;
    default: return;
  }
  remember(); draw();
  if (s.pickerOpen) frame.querySelector('#st-picker-title')?.focus();
  else if (action === 'dismiss-picker') frame.querySelector('[data-station="books"]')?.focus();
  else focusWork();
}

function stationHeader(context) {
  return '<header class="ns-shell ns-top st-header"><div class="ns-title-group"><div class="ns-brand">' + serviceMark +
    '<span class="ns-venue-mobile">Leichhardt</span><span class="ns-brand-text"><span>Leichhardt Hotel Kitchen</span><b>Kitchen Book</b></span></div></div>' +
    '<div class="ns-tools"><span class="ns-context"><b>' + esc(s.station) + '</b><time data-service-time>' + esc(context.timeText) +
    '</time></span><button class="st-user" type="button" data-station="switch-cook" aria-label="Lock screen or change cook">' +
    serviceMarks.chef + esc(s.currentUser) + ' · Change cook</button></div></header>';
}

function stationHeaderElement() {
  const template = (document.ownerDocument || document).createElement('template');
  template.innerHTML = stationHeader(ctx());
  return template.content.firstElementChild;
}
