// A missed weekly or monthly cleaning job stays due until done (owner, 16 Dec 2026): the 03:00 run's carried list
// (scripts/cleaning-carry.mjs). Pure checks, no emulator: which job is carried, under which revision id, since when.
const assert = require('node:assert/strict');
(async () => {
  const C = await import('../scripts/cleaning-carry.mjs'), R = await import('../scripts/records-core.mjs');
  let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
  const MON = '2026-12-14', TUE = '2026-12-15', WED = '2026-12-16', THU = '2026-12-17';
  assert.deepEqual([MON, WED, THU].map(d => R.dow(R.at(d))), [1, 3, 4], 'the week of 14 December 2026 starts on a Monday');
  const OPEN = 253402178400000, START = '2026-11-01';
  const plan = (o = {}) => Object.assign({ template: '', method: '', responsibility: '', checks: ['Clean'], timing: 'daily', verification: false, verifiers: [], review: '' }, o);
  const job = (id, o = {}) => Object.assign({ id, root: id, text: id, from: R.at('2026-11-01'), until: OPEN, dows: [1], plan: plan() }, o);
  const rec = (task, day, status = 'complete', slot = 'daily') => ({ day, task, done: status === 'complete', flow: { slot, kind: slot, status, checked: ['Clean'], note: status === 'blocked' ? 'Fryer on' : '', verifiedBy: '', verifiedAt: 0 } });
  const list = (tasks, records, today = WED, start = START) => C.carryList(C.candidates(tasks, today, start), records);

  // a weekly Monday job missed on Monday is carried on Tuesday and Wednesday, keyed by today's revision, since Monday
  ok(JSON.stringify(list([job('wk')], [])) === JSON.stringify({ wk: MON }), 'missed on its Monday: carried on Wednesday, since Monday');
  ok(JSON.stringify(list([job('wk')], [], TUE)) === JSON.stringify({ wk: MON }), 'and on Tuesday');
  ok(JSON.stringify(list([job('wk')], [rec('wk', MON)])) === '{}', 'done on its turn: not carried');
  ok(JSON.stringify(list([job('wk')], [rec('wk', TUE)])) === '{}', 'done late on Tuesday, a carried day: not carried on Wednesday');
  ok(JSON.stringify(list([job('wk')], [rec('wk', MON, 'awaiting')])) === '{}', 'done and awaiting its second check: not carried');
  ok(JSON.stringify(list([job('wk')], [rec('wk', MON, 'blocked')])) === '{}', 'Unable to complete on its turn: not carried, a chef answered it (owner, 17 Dec 2026)');
  ok(JSON.stringify(list([job('wk')], [rec('wk', MON, 'pending')])) === JSON.stringify({ wk: MON }), 'half the checks saved: still carried');
  ok(JSON.stringify(list([job('wk')], [rec('wk', TUE, 'blocked')])) === '{}', 'Unable to complete on a carried day: the carry ends');
  ok(JSON.stringify(list([job('wk')], [], '2026-12-21')) === '{}', 'today is its next turn: not carried, it is due as usual');
  ok(JSON.stringify(list([job('wk')], [], '2026-12-22')) === JSON.stringify({ wk: '2026-12-21' }), 'missed again on the next Monday: carried since that Monday, the old carry ended');

  // two turns a week: the carry ends at Thursday; missed on Thursday, it starts again from Thursday
  const two = job('two', { dows: [1, 4] });
  ok(JSON.stringify(list([two], [])) === JSON.stringify({ two: MON }), 'Monday and Thursday job missed on Monday: carried on Wednesday');
  ok(JSON.stringify(list([two], [], THU)) === '{}', 'Thursday is its turn: not carried');
  ok(JSON.stringify(list([two], [], '2026-12-18')) === JSON.stringify({ two: THU }), 'missed on Thursday: carried on Friday since Thursday');
  // the real one (owner, 17 Dec 2026): the grill and OZ tank deep clean on Sunday and Thursday
  const ozDraft = require('../js/cleaning-schedule.js').packDownDrafts().find(t => t.plan.template === 'pd-grill-02');
  const oz = job('oz', { dows: ozDraft.dows, plan: plan({ timing: ozDraft.plan.timing }) });
  ok(JSON.stringify(list([oz], [])) === JSON.stringify({ oz: '2026-12-13' }) && JSON.stringify(list([oz], [], THU)) === '{}' && JSON.stringify(list([oz], [rec('oz', TUE, 'complete', 'close')])) === '{}',
    'the OZ tank missed on Sunday: carried on Wednesday since Sunday, due once on Thursday as its own turn, and done on Tuesday ends it');

  // an edit mid-carry: Tuesday's edit starts a new revision on Wednesday; the list names the new revision, since Monday
  const old = job('ed-1', { root: 'ed', until: R.at(WED), next: 'ed-2' }), now = job('ed-2', { root: 'ed', from: R.at(WED), prev: 'ed-1', text: 'Edited' });
  ok(JSON.stringify(list([old, now], [])) === JSON.stringify({ 'ed-2': MON }), 'edited mid-carry: the list names the revision in force today, since Monday');
  ok(JSON.stringify(list([old, now], [rec('ed-1', TUE)])) === '{}', 'done on Tuesday under Tuesday\'s revision: not carried');
  ok(JSON.stringify(list([old, now], [rec('ed-2', TUE)])) === JSON.stringify({ 'ed-2': MON }), 'a record under the wrong revision for that day does not count');
  // moved to Wednesday: today is its turn under the new revision, so it is due as usual
  ok(JSON.stringify(list([old, job('ed-2', { root: 'ed', from: R.at(WED), dows: [3] })], [])) === '{}', 'moved onto today: due as usual, not carried');

  // an event job for a while between its turn and today (reviewer, 16 Dec 2026): not carried, and the run does not fail
  const ev = [job('fs-a', { root: 'fs', until: R.at('2026-12-08'), next: 'fs-b', plan: plan({ timing: 'close' }) }),
    job('fs-b', { root: 'fs', from: R.at('2026-12-08'), until: R.at('2026-12-10'), dows: [5], plan: plan({ timing: 'service' }) }),
    job('fs-c', { root: 'fs', from: R.at('2026-12-10'), plan: plan({ timing: 'close' }) })];
  ok(C.candidates(ev, '2026-12-12', START).length === 0 && JSON.stringify(list(ev, [], '2026-12-12')) === '{}', 'a job that was an event job between its turn and today: not carried');
  ok(JSON.stringify(C.recordIds(ev[1], '2026-12-08')) === '[]', 'an event revision has no fixed check to read, and asking does not fail');
  // a job that has ended, a nightly job, an event job, and a job before the carry started
  ok(JSON.stringify(list([job('end', { until: R.at(WED) })], [])) === '{}', 'ended before today: not carried');
  ok(JSON.stringify(list([job('night', { dows: [0, 1, 2, 3, 4, 5, 6] })], [])) === '{}', 'a nightly job is never carried');
  ok(JSON.stringify(list([job('ev', { plan: plan({ timing: 'service' }) })], [])) === '{}', 'an event job is never carried');
  ok(JSON.stringify(list([job('wk')], [], WED, TUE)) === '{}', 'a turn before the carry started is not carried');
  ok(JSON.stringify(list([job('wk')], [], WED, MON)) === JSON.stringify({ wk: MON }), 'a turn on the day it started is');

  // monthly: every 4 weeks from its first date; an unset first date never carries
  const month = a => job('m', { dows: [1], plan: plan({ repeat: { days: 28, anchor: a } }) });
  ok(JSON.stringify(list([month('2026-11-30')], [], '2026-12-27')) === JSON.stringify({ m: '2026-11-30' }), 'a monthly job missed on 30 November is carried on 27 December, the day before its next turn');
  ok(JSON.stringify(list([month('2026-11-30')], [], '2026-12-28')) === '{}', 'and not on 28 December, its next turn');
  ok(JSON.stringify(list([month('2026-11-30')], [rec('m', '2026-12-10')], '2026-12-27')) === '{}', 'done on 10 December, a carried day: not carried after');
  ok(JSON.stringify(list([month('')], [], WED)) === '{}', 'a monthly job with no first date is never carried');
  // a repeat of 30 days (not whole weeks) is not a weekly or monthly job
  ok(JSON.stringify(list([job('r30', { dows: [0, 1, 2, 3, 4, 5, 6], plan: plan({ repeat: { days: 30, anchor: '2026-12-01' } }) })], [], WED)) === '{}', 'a 30-day repeat is not weekly or monthly: not carried');

  // a food job is an event job in the core (never Missed), so it is never carried; an old job with no plan is done by its one tick
  const food = job('fd', { plan: plan({ timing: 'food' }) }), close = job('cl', { plan: plan({ timing: 'close' }) });
  ok(JSON.stringify(list([food], [])) === '{}', 'a food job is never carried');
  ok(JSON.stringify(list([close], [])) === JSON.stringify({ cl: MON }) && JSON.stringify(list([close], [rec('cl', MON, 'complete', 'close')])) === '{}', 'an end-of-day job: carried when missed, not when its close check is done');
  const plain = job('pl'); delete plain.plan;
  ok(JSON.stringify(list([plain], [{ day: MON, task: 'pl', done: true }])) === '{}' && JSON.stringify(list([plain], [])) === JSON.stringify({ pl: MON }), 'an old job with no plan: its tick ends it, no tick carries it');

  // the record ids the run reads: exactly those the book writes
  ok(JSON.stringify(C.recordIds(close, MON)) === JSON.stringify([MON + '_cl__close']) && JSON.stringify(C.recordIds(plain, MON)) === JSON.stringify([MON + '_pl']) && JSON.stringify(C.recordIds(job('wk'), MON)) === JSON.stringify([MON + '_wk__daily']), 'record ids: day_task__slot, or day_task for a job with no plan');
  // the turn is read first, the days since only for a job nobody did on its turn
  const k = C.candidates([job('wk')], WED, START)[0];
  ok(k.turn === MON && k.days.map(d => d.day).join() === MON + ',' + TUE && k.today.id === 'wk', 'candidate: its turn, then each day to yesterday');
  console.log('PASS cleaning carry: ' + n + ' checks');
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });
