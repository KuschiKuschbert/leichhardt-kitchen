/* A missed weekly or monthly cleaning job stays due until done (owner, 16 Dec 2026, the open questions council:
   docs/cleaning-sections-options/open-questions-council.md; docs/cleaning-schedule.md, A missed weekly or monthly job
   stays due). The 03:00 run (nightly-analysis.mjs) works out today's carried list fresh and writes
   cleaningCarry/<today>: { day, c: { <revision id in force today>: <the missed turn's day> }, at }. firestore.rules
   (cleanDue, cleanCarried) lets a job on that list be ticked today, off its turn. No phone can write the list.

   A job is carried today when, for its root (a moved or edited job is a new revision with the same root):
   - its revision in force today is a weekly or monthly job (core.round) with a fixed check (not an event job), and
     today is not its turn: the carry ends at its next turn, when it is due as usual;
   - its last turn, T, is at most 30 days back (the rules cap a repeat at 30 days), on or after the day the carry
     started (analysis/carry.from, the first night this ran);
   - nobody finished it on T or on any day since: Done, Awaiting second check or Unable to complete ends the carry
     (owner, 17 Dec 2026: Unable is a chef's answer, with its note in Records); Missed or half the checks keeps it.
     A carried tick is saved under that day's revision id, so each day is read against the revision in force that day.
   It runs whether or not Cleaning is on for the team (owner, 17 Dec 2026): where only chefs use Cleaning, their
   missed jobs carry too. Records counts a day only while Cleaning is on for the team, so there the carry shows on the
   page and not in Records.
   The list's key is the revision in force today: the only id the rules can match. The value is T, for "Not done since".

   Reads (one run a night): analysis/carry (1), the job revisions in force in the last 31 days (one
   query, one read each, about 100), and each needed tick record by its exact id: every carried candidate's turn
   (about 30 a night), then each day since its turn only for a job missed on it. A record that is not
   there still costs a read. A normal night is about 150 reads; MAX_REFS caps it. Any failed read writes nothing, so
   the page reads "not known yet" rather than an empty list. The safe way to be wrong is to leave a job out. */
import { createRequire } from 'node:module';
import { at, qldDay, due } from './records-core.mjs';
const core = createRequire(import.meta.url)('../js/cleaning-core.js');
export const BACK = 30;        // the furthest a turn can be: the rules allow a repeat of 2 to 30 days
export const KEEP = 15;        // days a carried list is kept; the run deletes the week from 15 to 21 days back by name
export const MAX_REFS = 3000;  // tick records read in one run, at most
const SLOTS = { daily: ['daily'], close: ['close'] }; // the fixed checks; food, service, prep and use are event jobs (never Missed)
export const shift = (day, n) => qldDay(at(day) + n * 86400000);
// The revision of a root in force at the start of a day, or null.
function inForce(list, day) { const t = at(day); return list.find(r => r.from <= t && r.until > t) || null; }
// A job the list can carry: weekly or monthly, and done by one fixed check (an event job is never missed).
function carriable(task) { return !!task && core.round(task) && (!task.plan || !!SLOTS[task.plan.timing]); }
// The exact tick record ids a revision has on a day: day_task for a job with no plan, day_task__slot otherwise.
export function recordIds(task, day) { return task.plan ? (SLOTS[task.plan.timing] || []).map(s => day + '_' + task.id + '__' + s) : [day + '_' + task.id]; }
// Finished on a day: done, awaiting its second check, or Unable to complete (blocked, owner 17 Dec 2026). Missed, or
// only some of the checks saved: not finished, so the carry goes on.
export function finished(task, day, records) { const s = core.past(task, day, records.filter(r => r && r.day === day && r.task === task.id)).state; return s === 'done' || s === 'awaiting' || s === 'blocked'; }

/* Each root that could be carried today: { root, today: revision in force today, turn: T, days: [{ day, task }] from
   T to yesterday, each with the revision in force that day }. start: the first day a turn may count. */
export function candidates(tasks, today, start) {
  const roots = {}, out = [];
  (tasks || []).forEach(t => { if (t && typeof t.id === 'string') (roots[t.root || t.id] = roots[t.root || t.id] || []).push(t); });
  Object.keys(roots).sort().forEach(root => {
    const list = roots[root], now = inForce(list, today);
    if (!carriable(now) || due(now, today)) return;
    for (let n = 1; n <= BACK; n++) {
      const day = shift(today, -n), task = inForce(list, day);
      if (!task || !due(task, day)) continue;
      if (!carriable(task) || day < start) return;
      // a day whose revision had no fixed check (an event job for a while) ends the carry: nothing there to have missed
      const days = [];
      for (let d = day; d < today; d = shift(d, 1)) { const rev = inForce(list, d); if (!rev) continue; if (!carriable(rev)) return; days.push({ day: d, task: rev }); }
      out.push({ root, today: now, turn: day, days });
      return;
    }
  });
  return out;
}
// Today's carried list from the candidates and the tick records read for them: { <revision id today>: T }.
export function carryList(cands, records) {
  const c = {};
  cands.forEach(k => { if (!k.days.some(d => finished(d.task, d.day, records))) c[k.today.id] = k.turn; });
  return c;
}

/* The run: reads, works out and writes today's list. Throws on any failed read, so nothing is written. Returns what it
   did for the log, never a name or a path: { written, carried, reads }. */
export async function writeCarry(K, options = {}) {
  const when = options.at || Date.now(), today = qldDay(when);
  let reads = 0;
  const startSnap = await K.collection('analysis').doc('carry').get();
  reads += 1;
  const isDay = d => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d);
  // the first night: the carry starts today, so no turn from before this ran is carried
  const from = startSnap.exists && isDay(startSnap.data().from) ? startSnap.data().from : today;
  if (!startSnap.exists) await K.collection('analysis').doc('carry').set({ v: 1, from, at: when });
  /* The carry's own start only, not the day Cleaning was switched on for the team (cleanFrom): chefs use Cleaning
     before it (owner, 17 Dec 2026), and a job they left undone stays undone the night the team gets it. */
  const start = from;
  const taskSnap = await K.collection('cleaningTasks').where('until', '>', at(shift(today, -(BACK + 1)))).get();
  reads += Math.max(1, taskSnap.size);
  const tasks = taskSnap.docs.map(d => Object.assign({}, d.data(), { id: d.id }));
  const cands = candidates(tasks, today, start), records = [];
  async function fetch(pairs) {
    const ids = [...new Set(pairs.flatMap(p => recordIds(p.task, p.day)))];
    if (!ids.length) return;
    if (reads + ids.length > (options.maxRefs || MAX_REFS)) throw new Error('carry-too-many-reads');
    for (let i = 0; i < ids.length; i += 300) {
      const snaps = await K.firestore.getAll(...ids.slice(i, i + 300).map(id => K.collection('cleaningDone').doc(id)));
      reads += snaps.length;
      snaps.forEach(s => { if (s.exists) records.push(s.data()); });
    }
  }
  // the turn first; the days since only for a job nobody did on its turn
  await fetch(cands.map(k => k.days[0]));
  const open = cands.filter(k => !finished(k.days[0].task, k.days[0].day, records));
  await fetch(open.flatMap(k => k.days.slice(1)));
  const c = carryList(open, records);
  const batch = K.firestore.batch();
  batch.set(K.collection('cleaningCarry').doc(today), { day: today, c, at: when });
  // a week of old lists by name, no read: a night that failed or was skipped leaves none behind
  for (let n = KEEP; n < KEEP + 7; n++) batch.delete(K.collection('cleaningCarry').doc(shift(today, -n)));
  await batch.commit();
  return { written: true, carried: Object.keys(c).length, reads };
}
