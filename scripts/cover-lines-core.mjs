/*
  Each cook's own line from last night's covers (owner, 13 Dec 2026, docs/cover-stats-options/brief.md, Chosen). Pure
  functions, run by scripts/cover-lines.mjs each night after KBSnap's mail is read, and checked by
  scripts/cover-lines-check.mjs with made-up nights.

  Five kinds, mixed: a record or milestone, your own best, you were there, today is like a day you worked, a team
  streak. Shared credit only: no ranking, no other person's name, no slow night, no low number, no kitchen or front of
  house times. Who was on comes from the saved team plan for that day (team/<day>), with its swaps and Off today marks.

  Numbers: days[day] = { l, d } from kbsnap/days, each service { i: items, k, f, at } or null. Only i is used here.
*/
import { addDays } from './kbsnap-core.mjs';

export const MIN_OVERLAP = 60;            // minutes a person's hours must cover a service to count for it
export const LUNCH_FROM = 11 * 60;        // lunch counted from 11:00 to its picture (about 15:45)
export const DINNER_FROM = 17 * 60;       // dinner from 17:00 to its picture (about 21:15)
export const LUNCH_TO = 15 * 60 + 45, DINNER_TO = 21 * 60 + 15;   // when a picture has no time
export const HOLD = 4 / 3;                // a record a third above the best so far waits for the head chef
export const WARM_WEEKS = 4;              // no weekday record before that weekday has 4 weeks of numbers
export const WARM_DAYS = 28;              // no "busiest day yet" before 28 days of numbers
export const BEST_MIN = 5;                // your own best needs 5 of your shifts with numbers first
export const CLOSE = 0.9;                 // "came close": within a tenth of your best
export const SLOW_MIN = 5;                // a night is checked against at least 5 earlier ones, else nothing is said
export const TEAM_MILE = 10000;           // the kitchen's every 10,000th meal

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const WD = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const ORD = ['', '', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth', 'Tenth'];
const WORD = ['', 'one', 'two', 'three', 'four'];
export const weekday = d => WD[new Date(d + 'T00:00:00Z').getUTCDay()];
export const num = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const short = d => { const x = new Date(d + 'T00:00:00Z'); return weekday(d).slice(0, 3) + ' ' + x.getUTCDate() + ' ' + ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][x.getUTCMonth()]; };
const mins = v => typeof v === 'number' && isFinite(v) && v >= 0 && v <= 1500 ? Math.round(v) : null;
const hhmm = s => { const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(s || ''); return m ? +m[1] * 60 + +m[2] : null; };
const median = a => { const s = a.slice().sort((x, y) => x - y), h = s.length >> 1; return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2; };

/* Who was on each service of one day, from its saved team plan. team: the team/<day> record or null. shifts:
   config/main.kitShifts ([{ id, from, to }], minutes). day: the numbers for that day ({ l, d }), for the pictures'
   times. A person counts when their own roster hours (else their shift's hours) cover the service for MIN_OVERLAP.
   Anyone marked Off today is left out. Shift ids are the head chef's own words: never read as "lunch" or "dinner". */
export function whoWorked(team, shifts, day) {
  const out = { l: [], d: [] };
  if (!team || !Array.isArray(team.on)) return out;
  const off = new Set((Array.isArray(team.off) ? team.off : []).map(o => o && o.id).filter(Boolean));
  const sh = {};
  for (const s of Array.isArray(shifts) ? shifts : []) if (s && s.id) sh[s.id] = s;
  const win = {
    l: [LUNCH_FROM, hhmm(day && day.l && day.l.at) ?? LUNCH_TO],
    d: [DINNER_FROM, hhmm(day && day.d && day.d.at) ?? DINNER_TO]
  };
  const seen = { l: new Set(), d: new Set() };
  for (const o of team.on) {
    if (!o || typeof o.id !== 'string' || !o.id || o.id.length > 80 || off.has(o.id)) continue;
    let f = mins(o.from), t = mins(o.to);
    if (f === null || t === null) { const s = sh[o.sh]; f = s ? mins(s.from) : null; t = s ? mins(s.to) : null; }
    if (f === null || t === null) continue;          // no hours anywhere: not guessed
    if (t <= f) t += 1440;                            // a close past midnight
    for (const k of ['l', 'd']) {
      const [a, b] = win[k];
      if (Math.min(t, b) - Math.max(f, a) >= MIN_OVERLAP && !seen[k].has(o.id)) { seen[k].add(o.id); out[k].push(o.id); }
    }
  }
  out.l.sort(); out.d.sort();
  return out;
}

/* The numbers the lines use: kbsnap/days with the head chef's fixes laid over (kbsnap/fixes, written only by the head
   chef or admin, never by the night job). A fixed service replaces the email's. A held day (a record not yet looked at)
   counts as unknown everywhere until released. Returns { day: { l: n|null, d: n|null, at: { l, d } } }. */
export function numbers(days, fixes, held) {
  const out = {}, fx = fixes && fixes.days || {}, hold = new Set(held || []);
  for (const d of new Set([...Object.keys(days || {}), ...Object.keys(fx)])) {
    if (!DAY.test(d)) continue;
    const e = (days || {})[d] || {}, f = fx[d] || {};
    const pick = k => {
      const s = k in f ? f[k] : e[k];
      return s && Number.isInteger(s.i) && s.i >= 0 && s.i <= 5000 ? s : null;
    };
    const l = pick('l'), dn = pick('d');
    out[d] = hold.has(d) ? { l: null, d: null, at: {} } : { l: l ? l.i : null, d: dn ? dn.i : null, at: { l: l && l.at, d: dn && dn.at } };
  }
  return out;
}
export const total = n => n && n.l !== null && n.d !== null ? n.l + n.d : null;   // the day only when both are known

/* Records for a day against every earlier day: busiest day yet, busiest <weekday> yet. Returns { kind, best } or null.
   Warm-ups stop the early flood: WARM_DAYS of earlier days, WARM_WEEKS earlier same weekdays. */
export function recordFor(day, nums) {
  const t = total(nums[day]);
  if (t === null) return null;
  const before = Object.keys(nums).filter(d => d < day && total(nums[d]) !== null);
  const wd = before.filter(d => weekday(d) === weekday(day));
  const all = before.map(d => total(nums[d])), same = wd.map(d => total(nums[d]));
  if (all.length >= WARM_DAYS && t > Math.max(...all)) return { kind: 'day', best: Math.max(...all) };
  if (same.length >= WARM_WEEKS && t > Math.max(...same)) return { kind: 'weekday', best: Math.max(...same) };
  return null;
}

/* Which days wait for the head chef: a record more than HOLD times the best it beats, not yet released. Checked on the
   raw numbers (fixes laid over, nothing held), for the last `back` days. */
export function holds(nums, fixes, today, back = 8) {
  const rel = fixes && fixes.release || {}, out = [];
  for (let i = 1; i <= back; i++) {
    const d = addDays(today, -i), r = recordFor(d, nums);
    if (r && total(nums[d]) > r.best * HOLD && !rel[d]) out.push(d);
  }
  return out.sort();
}

// One person's count for a day: the services they were on, added; null when any of them is unknown.
export function shiftCount(id, w, n) {
  if (!w || !n) return null;
  let c = 0, on = false;
  for (const k of ['l', 'd']) if ((w[k] || []).includes(id)) { if (n[k] === null) return null; c += n[k]; on = true; }
  return on ? c : null;
}
const onDay = (id, w) => !!w && ((w.l || []).includes(id) || (w.d || []).includes(id));

// A slow service: below the median of the same weekday's earlier ones (from WARM_WEEKS), else of all earlier ones.
export function slow(day, k, nums) {
  const v = nums[day] && nums[day][k];
  if (v === null || v === undefined) return true;
  const before = Object.keys(nums).filter(d => d < day && nums[d][k] !== null && nums[d][k] !== undefined);
  const same = before.filter(d => weekday(d) === weekday(day)).map(d => nums[d][k]);
  const pool = same.length >= WARM_WEEKS ? same : before.map(d => nums[d][k]);
  return pool.length < SLOW_MIN || v < median(pool);
}

/* Every line that is true for one person this morning, best first. today: the kitchen day the line is for (the night
   job runs at 03:00, so yesterday is the night just gone). who: { day: { l: [ids], d: [ids] } }. said: days whose record
   was already announced. Returns [{ k, t, onToday? }]: onToday lines are shown only if the phone finds the person on
   today's saved plan (it may change after 03:00). */
export function linesFor(id, today, nums, who, said) {
  const y = addDays(today, -1), out = [];
  const ny = nums[y], wy = who[y], mine = shiftCount(id, wy, ny);
  const days = Object.keys(nums).sort();

  // 1. A record, for the people on that night: last night, or a held day released late (with its own day named)
  for (let i = 1; i <= 7; i++) {
    const d = addDays(today, -i);
    if (said && said[d]) continue;
    const r = recordFor(d, nums);
    if (!r || !onDay(id, who[d])) continue;
    const what = r.kind === 'day' ? 'Busiest day yet' : 'Busiest ' + weekday(d) + ' yet';
    out.push(i === 1
      ? { k: 'record', d, t: what + ': ' + num(total(nums[d])) + ' meals went out. You were on for it.' }
      : { k: 'record', d, t: 'On ' + weekday(d) + ' the kitchen sent out ' + num(total(nums[d])) + ' meals, the ' + what.toLowerCase() + '. You were on for it.' });
    break;
  }
  // The kitchen's every TEAM_MILE meals, for the people on the night it passed
  if (total(ny) !== null && onDay(id, wy)) {
    const upto = days.filter(d => d <= y).reduce((s, d) => s + (total(nums[d]) || 0), 0), was = upto - total(ny);
    if (Math.floor(upto / TEAM_MILE) > Math.floor(was / TEAM_MILE))
      out.push({ k: 'record', t: 'The kitchen passed ' + num(Math.floor(upto / TEAM_MILE) * TEAM_MILE) + ' meals since the book started counting. You were on the night it did.' });
  }
  // Your milestones: meals out on your shifts, past 500, 1,000, then every 1,000
  if (mine !== null) {
    let sum = 0;
    for (const d of days) if (d <= y) sum += shiftCount(id, who[d], nums[d]) || 0;
    const was = sum - mine, hit = [500, ...Array.from({ length: 200 }, (_, i) => (i + 1) * 1000)].find(m => was < m && sum >= m);
    if (hit) out.push({ k: 'mile', t: "That's " + num(hit) + ' meals out on your shifts since the book started counting.' });
  }
  // 2. Your own best: beaten, or within a tenth of it
  if (mine !== null) {
    const past = days.filter(d => d < y).map(d => [d, shiftCount(id, who[d], nums[d])]).filter(x => x[1] !== null);
    if (past.length >= BEST_MIN) {
      const [bd, best] = past.reduce((a, b) => b[1] > a[1] ? b : a);
      if (mine > best) out.push({ k: 'best', t: 'Your biggest shift yet: ' + num(mine) + ' meals.' });
      else if (mine >= best * CLOSE && mine < best) out.push({ k: 'best', t: 'Your biggest shift is still ' + short(bd) + ', ' + num(best) + ' meals. Last night came close at ' + num(mine) + '.' });
    }
  }
  // 3. You were there: never a slow service
  if (mine !== null && !['l', 'd'].some(k => (wy[k] || []).includes(id) && slow(y, k, nums))) {
    const on = ['l', 'd'].filter(k => (wy[k] || []).includes(id));
    const others = new Set(on.flatMap(k => wy[k])).size - 1;
    const when = on.length === 2 ? 'yesterday' : on[0] === 'l' ? 'at lunch yesterday' : 'at dinner last night';
    out.push({ k: 'there', t: (others > 0 ? 'You and ' + others + (others === 1 ? ' other' : ' others') : 'You') + ' sent out ' + num(mine) + ' meals ' + when + '.' });
  }
  // 4. Today is like a day you worked: the same weekday, the last four with numbers. Shown only if on today.
  const wd = weekday(today), last = days.filter(d => d < today && weekday(d) === wd && total(nums[d]) !== null).slice(-4);
  const worked = last.filter(d => onDay(id, who[d]));
  if (last.length >= 2 && worked.length >= 2) {
    const avg = Math.round(last.reduce((s, d) => s + total(nums[d]), 0) / last.length / 10) * 10;
    const run = last.slice().reverse().findIndex(d => !onDay(id, who[d]));
    const n = run === -1 ? last.length : run;
    const tail = n >= 2 ? 'You were on for the last ' + WORD[n] + '.' : 'You were on for ' + worked.length + ' of the last ' + last.length + '.';
    out.push({ k: 'today', onToday: true, t: wd + 's run about ' + num(avg) + ' meals. ' + tail });
  }
  // 5. A team streak, for the people on last night: third night in a row over a round hundred
  if (total(ny) !== null && onDay(id, wy)) {
    const T = Math.floor(total(ny) / 100) * 100;
    let n = 0;
    for (let d = y; total(nums[d] || null) !== null && total(nums[d]) >= T; d = addDays(d, -1)) n++;
    if (T >= 100 && n >= 3) out.push({ k: 'streak', t: (n <= 10 ? ORD[n] + ' night in a row' : n + ' nights in a row') + ' over ' + num(T) + '.' });
  }
  return out;
}

/* The order for one morning: records and milestones first, then the rest, with the kind said yesterday moved last when
   another is true (records and milestones are never moved). At most 3 lines; the phone shows the first that holds. */
export function pick(lines, lastK) {
  const top = lines.filter(x => x.k === 'record' || x.k === 'mile');
  let rest = lines.filter(x => x.k !== 'record' && x.k !== 'mile');
  if (lastK && rest.length > 1 && rest[0].k === lastK) rest = rest.slice(1).concat(rest[0]);
  return top.concat(rest).slice(0, 3);
}
