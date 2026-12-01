// Your season (1 Dec 2026, docs/staff-recap-options/brief.md): counts the season once and writes one record per cook
// (recap/<season>_<staff id>) and one for the kitchen (recap/<season>_kitchen). Run by hand from the Season recap
// workflow, overnight: it reads every prep line from the book's first day (about 6,000 to 12,000 reads, once) and
// shares the kitchen's 50,000 reads a day. Without --write it only counts and prints totals. It prints no names, no
// staff ids and no booking details: the log of a public repository is public. It merges, so it never touches the head
// chef's typed line (note, noteAt) or the cook's seen stamp (seenAt) on a record.
import { pathToFileURL } from 'node:url';

export const SEASON = '2026';
export const SEASON_TO = '2026-12-24';                 // the last kitchen day counted
export const ATTR_FROM = '2026-11-05';                 // personal counts start: shared screens name the cook from here
export const UNTIL_MS = Date.parse('2027-05-07T14:00:00Z');   // the end of 7 May 2027, Queensland
// A panel with less than this is hidden: the recap stays positive, never a row of small numbers.
export const MIN = { mine: 5, firsts: 3, sectionLines: 10 };

const done = x => x && x.done === true && x.deleted !== true;
const who = x => String(x.preparedById || x.doneById || '');
const key = x => String(x.recipe || '').trim() || String(x.text || '').trim().toLowerCase();
const label = x => String(x.text || x.recipe || '').trim().slice(0, 80);
function top(map) { let best = null; for (const [k, v] of map) if (!best || v.n > best.n || (v.n === best.n && k < best.k)) best = { k, ...v }; return best; }
function bump(map, k, name) { const v = map.get(k) || { n: 0, names: new Map() }; v.n++; v.names.set(name, (v.names.get(name) || 0) + 1); map.set(k, v); }
const nameOf = v => top(new Map([...v.names].map(([n, c]) => [n, { n: c }]))).k;

// days: [{ day, items: [line, ...] }] in date order; people: [{ id }]; fns: [{ name, guests, date, status, removed }]
export function countSeason({ days, people, fns, deliveries }) {
  const inSeason = days.filter(d => d.day <= SEASON_TO);
  const from = inSeason.length ? inSeason[0].day : null;
  let lines = 0, busiest = null;
  const dish = new Map();
  const mine = new Map(), before = new Map(), seenSecs = new Map(), secs = new Map(), firstTicks = new Map();
  for (const { day, items } of inSeason) {
    let n = 0;
    for (const x of items) {
      if (!done(x)) continue;
      n++; lines++;
      bump(dish, key(x), label(x));
      const id = who(x); if (!id) continue;
      if (day < ATTR_FROM) {
        // before the cook was named on shared screens: only used to say what is not new, never counted as theirs
        (before.get(id) || before.set(id, new Set()).get(id)).add(key(x));
        (seenSecs.get(id) || seenSecs.set(id, new Set()).get(id)).add(String(x.station || ''));
        continue;
      }
      const m = mine.get(id) || mine.set(id, new Map()).get(id); bump(m, key(x), label(x));
      const s = secs.get(id) || secs.set(id, new Map()).get(id); s.set(String(x.station || ''), (s.get(String(x.station || '')) || 0) + 1);
      const f = firstTicks.get(id) || firstTicks.set(id, new Map()).get(id); if (!f.has(key(x))) f.set(key(x), label(x));
    }
    if (n && (!busiest || n > busiest.lines)) busiest = { day, lines: n };
  }
  const d = top(dish);
  const live = fns.filter(f => f && f.removed !== true && f.status !== 'cancelled' && f.date && f.date <= SEASON_TO && (!from || f.date >= from) && Number(f.guests) > 0);
  const big = live.reduce((b, f) => (!b || Number(f.guests) > b.guests ? { name: String(f.name || '').slice(0, 80), guests: Number(f.guests), day: f.date } : b), null);
  const kitchen = { season: SEASON, from, to: SEASON_TO, lines, busiest, deliveries, functions: live.length,
    dish: d ? { name: nameOf(d), n: d.n } : null, fn: big };
  const out = {};
  for (const p of people) {
    const m = top(mine.get(p.id) || new Map());
    const known = before.get(p.id) || new Set();
    const firsts = [...(firstTicks.get(p.id) || new Map())].filter(([k]) => !known.has(k)).map(([, n]) => n);
    const s = secs.get(p.id) || new Map(), total = [...s.values()].reduce((a, b) => a + b, 0);
    const old = seenSecs.get(p.id) || new Set();
    const names = [...s].filter(([k]) => k).sort((a, b) => b[1] - a[1]).map(([k]) => k);
    out[p.id] = {
      season: SEASON, from: ATTR_FROM, to: SEASON_TO,
      mine: m && m.n >= MIN.mine ? { name: nameOf(m), n: m.n } : null,
      firsts: firsts.length >= MIN.firsts ? { n: firsts.length, names: firsts.slice(0, 9) } : null,
      sections: total >= MIN.sectionLines && names.length ? { names: names.slice(0, 4), fresh: names.filter(n => !old.has(n)).slice(0, 4) } : null
    };
  }
  return { kitchen, people: out };
}

export async function readSeason(kitchen) {
  let reads = 0;
  const dayRefs = await kitchen.collection('days').listDocuments();
  const ids = dayRefs.map(r => r.id).filter(id => /^\d{4}-\d{2}-\d{2}$/.test(id) && id <= SEASON_TO).sort();
  const days = [];
  for (const day of ids) {
    const snap = await kitchen.collection('days').doc(day).collection('items').get();
    reads += Math.max(1, snap.size);
    days.push({ day, items: snap.docs.map(d => d.data()) });
  }
  const cfgSnap = await kitchen.collection('config').doc('main').get(); reads++;
  const cfg = cfgSnap.exists ? cfgSnap.data() : {};
  const fnOnly = new Set(cfg.fnOnlyIds || []), onList = cfg.staffIds ? new Set(cfg.staffIds) : null;
  const people = (cfg.people || []).filter(p => p && p.id && p.active !== false && !fnOnly.has(p.id) && (!onList || onList.has(p.id))).map(p => ({ id: p.id }));
  // functions: only the four fields counted; contact and notes are never read into the record
  const fsnap = await kitchen.collection('functions').where('date', '<=', SEASON_TO).select('name', 'guests', 'date', 'status', 'removed').get();
  reads += Math.max(1, fsnap.size);
  const fns = fsnap.docs.map(d => d.data());
  const from = ids[0] || SEASON_TO;
  const dc = await kitchen.collection('deliveries').where('day', '>=', from).where('day', '<=', SEASON_TO).count().get();
  reads += 1;
  return { days, people, fns, deliveries: dc.data().count, reads };
}

export async function writeSeason(kitchen, result, Timestamp) {
  const until = Timestamp.fromMillis(UNTIL_MS), at = Date.now();
  const batch = kitchen.firestore.batch();
  // merge: the head chef's line (note, noteAt) on the same record is never touched by a re-run
  batch.set(kitchen.collection('recap').doc(SEASON + '_kitchen'), { ...result.kitchen, until, at, by: 'season-script' }, { merge: true });
  for (const [id, r] of Object.entries(result.people)) batch.set(kitchen.collection('recap').doc(SEASON + '_' + id), { ...r, until, at, by: 'season-script' }, { merge: true });
  await batch.commit();
  return 1 + Object.keys(result.people).length;
}

// Totals only: no names, ids, dishes or bookings in the log.
export function summary(result, reads) {
  const p = Object.values(result.people);
  const c = k => p.filter(x => x[k]).length;
  return [
    'Season ' + SEASON + ': ' + (result.kitchen.from || 'no days') + ' to ' + SEASON_TO + ', ' + result.kitchen.lines + ' prep lines, ' + result.kitchen.functions + ' functions, ' + result.kitchen.deliveries + ' deliveries.',
    'Cooks: ' + p.length + '. With your dish: ' + c('mine') + '. With new to you: ' + c('firsts') + '. With sections: ' + c('sections') + '. With no personal panel: ' + p.filter(x => !x.mine && !x.firsts && !x.sections).length + '.',
    'Reads: about ' + reads + '.'
  ].join('\n');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { initializeApp, cert } = await import('firebase-admin/app');
  const { getFirestore, Timestamp } = await import('firebase-admin/firestore');
  const pin = process.env.KITCHEN_PIN || '';
  if (!/^\d{4,8}$/.test(pin)) throw new Error('KITCHEN_PIN is missing or invalid.');
  if (process.env.FIRESTORE_EMULATOR_HOST) initializeApp({ projectId: process.env.GCLOUD_PROJECT || 'demo-test' });
  else {
    const venues = (await import('./venues.cjs')).default;
    const sa = JSON.parse(process.env.FIREBASE_SA || '{}');
    if (sa.project_id !== venues.scriptProject()) throw new Error('Use this venue\'s own Firebase service account.');
    initializeApp({ credential: cert(sa), projectId: sa.project_id });
  }
  const kitchen = getFirestore().collection('kitchens').doc(pin);
  const data = await readSeason(kitchen);
  const result = countSeason(data);
  console.log(summary(result, data.reads));
  if (process.argv.includes('--write')) console.log('Saved ' + await writeSeason(kitchen, result, Timestamp) + ' records.');
  else console.log('Preview only: nothing saved. Run with --write to save.');
}
