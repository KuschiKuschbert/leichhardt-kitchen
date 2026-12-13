/*
  Each cook's own line from last night's covers, written every night after KBSnap's mail is read (owner, 13 Dec 2026,
  docs/cover-stats-options/brief.md, Chosen; the picking is in scripts/cover-lines-core.mjs). Step 1 of 4: the night
  job only. No phone reads any of it yet: the rules have no line for these records, so every phone is refused.

  Reads, each night (about 13): kbsnap/days, kbsnap/fixes, kbsnap/cheer, config/main (the shifts' hours), and the saved
  team plans from the oldest day not yet in the ledger (normally 8 days back, so a swap fixed after the fact is picked
  up) to yesterday. The first night reads every day KBSnap has numbers for, once.
  Writes:
    kbsnap/cheer   the job's own state, admin only: who was on each service (the ledger), the kind each person was
                   given last, the days whose record was announced, the held days.
    kbsnap/team    a dated summary, meals only, admin only for now: yesterday's meals and record, the held days.
    cheer/<staff>  one person's lines for the day, only once the head chef has turned them on (kbsnap/fixes teamOn,
                   after checking 14 days against KBSnap's pictures): { v, day, lines: [{ k, t, onToday? }] }.
  Never writes kbsnap/days (the mail job rewrites it whole) or kbsnap/fixes (the head chef's corrections and releases).
  A night the mailbox could not be read leaves everything as it was.
*/
import { qldDay, addDays, KEEP_DAYS, LOOK_BACK } from './kbsnap-core.mjs';
import { whoWorked, numbers, holds, total, recordFor, linesFor, pick } from './cover-lines-core.mjs';

const MAX_PEOPLE = 120;   // a kitchen's whole roster is far less; anything more is not a roster

export async function writeLines(K, clock = Date.now()) {
  const today = qldDay(clock), y = addDays(today, -1), oldest = addDays(today, -KEEP_DAYS);
  const kb = K.collection('kbsnap');
  // 3 reads: the numbers, the head chef's fixes, last night's state
  const [daysDoc, fixDoc, stDoc] = await Promise.all(['days', 'fixes', 'cheer'].map(n => kb.doc(n).get()));
  const D = daysDoc.data() || null;
  if (!D || !D.days) return { ok: false, why: 'no numbers yet' };
  if (D.failedAt && !(D.okAt > D.failedAt)) return { ok: false, why: 'the mailbox was not read' };
  const fixes = fixDoc.data() || {}, st = stDoc.data() || {};

  // The ledger: who was on each service, from the saved team plans. 1 read for the shifts, 1 per team day read.
  const cfg = (await K.collection('config').doc('main').get()).data() || {};
  const shifts = Array.isArray(cfg.kitShifts) ? cfg.kitShifts : [];
  const who = {};
  for (const [d, w] of Object.entries(st.who || {})) if (d >= oldest && d <= y) who[d] = w;
  const want = Object.keys(D.days).filter(d => d >= oldest && d <= y && (!who[d] || d >= addDays(today, -LOOK_BACK))).sort();
  if (want.length) {
    const snap = await K.collection('team').where('day', '>=', want[0]).where('day', '<=', y).get();
    const plans = {};
    snap.forEach(s => { const x = s.data(); if (x && x.day) plans[x.day] = x; });
    for (const d of want) who[d] = whoWorked(plans[d] || null, shifts, D.days[d]);
  }

  // The numbers: fixes laid over, a big record held until the head chef looks
  const raw = numbers(D.days, fixes, []), held = holds(raw, fixes, today), nums = numbers(D.days, fixes, held);
  const said = { ...(st.said || {}) };
  if (!st.said) for (const d of Object.keys(nums)) if (d < y) said[d] = 1;   // the first night announces nothing old
  const rec = recordFor(y, nums);
  const summary = {
    v: 1, day: today, at: clock,
    y: { day: y, i: total(nums[y]), rec: rec ? rec.kind : null },
    held: held.map(d => ({ day: d, i: total(raw[d]), best: (recordFor(d, raw) || {}).best || null })),
    since: Object.keys(nums).sort()[0] || null,
    total: Object.values(nums).reduce((s, n) => s + (total(n) || 0), 0)
  };

  // Each person's lines, only once the head chef has turned them on
  const on = fixes.teamOn === true;
  const lastK = {}, writes = [];
  if (on) {
    const people = new Set();
    for (const d of Object.keys(who)) for (const k of ['l', 'd']) for (const id of who[d][k] || []) people.add(id);
    for (const id of [...people].slice(0, MAX_PEOPLE)) {
      const lines = pick(linesFor(id, today, nums, who, said), (st.lastK || {})[id]);
      if (!lines.length) continue;
      lastK[id] = lines.find(l => !l.onToday)?.k || lines[0].k;
      writes.push([id, lines.map(({ k, t, onToday }) => onToday ? { k, t, onToday: true } : { k, t })]);
    }
  }
  // A record is announced once, on the morning after (a held one once released); nothing old is said when lines start
  for (let i = 1; i <= 7; i++) { const d = addDays(today, -i); if (recordFor(d, nums)) said[d] = 1; }
  const keepSaid = {};
  for (const d of Object.keys(said)) if (d >= oldest) keepSaid[d] = 1;

  const batch = K.firestore.batch();
  for (const [id, lines] of writes) batch.set(K.collection('cheer').doc(id), { v: 1, day: today, at: clock, lines });
  batch.set(kb.doc('team'), summary);
  batch.set(kb.doc('cheer'), { v: 1, day: today, at: clock, who, lastK: on ? lastK : (st.lastK || {}), said: keepSaid, held });
  await batch.commit();
  return { ok: true, on, people: writes.length, held: held.length, read: want.length };
}
