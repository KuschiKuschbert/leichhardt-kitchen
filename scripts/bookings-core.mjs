/*
  Booked covers from the booking system's own report emails (2 Jan 2027, docs/booked-covers.md). Pure functions, run by
  scripts/bookings-read.mjs and checked by scripts/bookings-check.mjs with made-up reports.

  Three reports come every two hours, each a zip named after its report and the time it was made:
    Bookings_day_parts_<time>.zip       lunch and dinner covers for each day, today and the next ten
    Bookings_hours_today_<time>.zip     one day's covers by arrival time; the file does not say which day
    Bookings_hours_tomorrow_<time>.zip  the same for the day after
  Only the one file each needs is opened. Anything that does not read exactly as expected refuses the whole report:
  a number is never guessed, and the last good numbers stay.
*/
import { inflateRawSync, crc32 } from 'node:zlib';

export const DAYS = 9;                     // today and the next 7 days, and one more so midnight never leaves a gap
export const HOURS_KEEP = 5 * 3600000;     // how long hours are kept when a later send has none (two sends and a bit)
export const PAIR = 3600000;               // an hours report belongs to the day parts sent within an hour of it
const MAX_ZIP = 2000000, MAX_CSV = 1000000, MAX_COVERS = 3000;
const LUNCH_ENDS = 16;                     // an arrival before 16:00 is lunch, the same split the day parts use

export function qldDay(ms) { return new Date(ms + 10 * 3600000).toISOString().slice(0, 10); }
export function addDays(ymd, n) { const d = new Date(ymd + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
const isDay = s => /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s + 'T00:00:00Z')) && addDays(s, 0) === s;

// Which report an attachment is, by its name (spaces or underscores: a download may change them): 'parts', 'today', 'tomorrow' or ''.
export function kindOf(name) {
  const m = /^Bookings[ _](day[ _]parts|hours[ _]today|hours[ _]tomorrow)[ _]\d{4}-\d{2}-\d{2}T\d{4}\.zip$/.exec(String(name || ''));
  return m ? { day_parts: 'parts', hours_today: 'today', hours_tomorrow: 'tomorrow' }[m[1].replace(' ', '_')] : '';
}

// One named file out of a zip, as text. The other files (some are about spending) are never unpacked.
export function unzipOne(buf, want) {
  if (!Buffer.isBuffer(buf) || buf.length < 22 || buf.length > MAX_ZIP) throw new Error('zip size');
  let e = buf.length - 22;
  while (e >= 0 && e > buf.length - 65558 && buf.readUInt32LE(e) !== 0x06054b50) e--;
  if (e < 0 || buf.readUInt32LE(e) !== 0x06054b50) throw new Error('not a zip');
  const count = buf.readUInt16LE(e + 10);
  let p = buf.readUInt32LE(e + 16), hit = null;
  if (count > 100) throw new Error('zip files');
  for (let i = 0; i < count; i++) {
    if (p + 46 > buf.length || buf.readUInt32LE(p) !== 0x02014b50) throw new Error('zip list');
    const nl = buf.readUInt16LE(p + 28), name = buf.toString('utf8', p + 46, p + 46 + nl);
    if (name.split('/').pop() === want) {
      if (hit) throw new Error('two of the file');
      hit = { flags: buf.readUInt16LE(p + 8), how: buf.readUInt16LE(p + 10), crc: buf.readUInt32LE(p + 16), size: buf.readUInt32LE(p + 20), full: buf.readUInt32LE(p + 24), at: buf.readUInt32LE(p + 42) };
    }
    if (hit && !hit.sized) {   // the reports' zips keep their sizes in the large-file (zip64) field, whatever their size
      hit.sized = true;
      let x = p + 46 + nl; const end = x + buf.readUInt16LE(p + 30);
      while (x + 4 <= end && buf.readUInt16LE(x) !== 1) x += 4 + buf.readUInt16LE(x + 2);
      let v = x + 4; const stop = x + 4 <= end ? Math.min(end, v + buf.readUInt16LE(x + 2)) : 0;
      for (const k of ['full', 'size', 'at']) if (hit[k] === 0xffffffff) {
        if (v + 8 > stop) throw new Error('zip sizes');
        hit[k] = Number(buf.readBigUInt64LE(v)); v += 8;
      }
    }
    p += 46 + nl + buf.readUInt16LE(p + 30) + buf.readUInt16LE(p + 32);
  }
  if (!hit) throw new Error('file not in the zip');
  if (hit.flags & 1 || hit.full > MAX_CSV || hit.at + 30 > buf.length || buf.readUInt32LE(hit.at) !== 0x04034b50) throw new Error('zip entry');
  const from = hit.at + 30 + buf.readUInt16LE(hit.at + 26) + buf.readUInt16LE(hit.at + 28), raw = buf.subarray(from, from + hit.size);
  if (raw.length !== hit.size) throw new Error('zip cut short');
  const out = hit.how === 0 ? raw : hit.how === 8 ? inflateRawSync(raw, { maxOutputLength: MAX_CSV }) : null;
  if (!out || out.length !== hit.full || crc32(out) !== hit.crc) throw new Error('zip contents');
  return out.toString('utf8').replace(/^\uFEFF/, '');
}

// CSV to rows of cells: quotes, doubled quotes, and commas or new lines inside quotes.
export function csvRows(text) {
  const rows = [[]];
  let cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c !== '"') cell += c; else if (text[i + 1] === '"') { cell += c; i++; } else q = false; }
    else if (c === '"') q = true;
    else if (c === ',') { rows[rows.length - 1].push(cell); cell = ''; }
    else if (c === '\n') { rows[rows.length - 1].push(cell); cell = ''; rows.push([]); }
    else if (c !== '\r') cell += c;
  }
  if (q) throw new Error('an open quote');
  rows[rows.length - 1].push(cell);
  return rows.filter(r => r.length > 1 || r[0] !== '');
}
function table(text, need) {
  const [head, ...rows] = csvRows(text);
  const at = need.map(n => (head || []).indexOf(n));
  if (at.includes(-1)) throw new Error('other columns');
  return rows.map(r => { if (r.length !== head.length) throw new Error('a short row'); return at.map(i => r[i]); });
}
function covers(s) {
  if (!/^\d{1,4}$/.test(s) || +s > MAX_COVERS) throw new Error('not a count');
  return +s;
}

// The covers in a day part's little picture: the number in the cell with the people icon, never the bookings beside it.
export function coversIn(html) {
  const cells = String(html).split(/<td\b/i).slice(1).filter(c => /\bsvr-icon--clients\b/.test(c));
  if (cells.length !== 1) throw new Error('no covers cell');
  return covers(cells[0].slice(cells[0].indexOf('>') + 1).split(/<\/td>/i)[0].replace(/<[^>]*>/g, ' ').replace(/&nbsp;?/g, ' ').trim());
}

// Day parts: { 'YYYY-MM-DD': { l, d, o } }. o: covers in any other service, so a day's total is never short. A service
// with no bookings has no row in the report.
export function readParts(text) {
  const out = {}, seen = new Set();
  for (const [day, period, html] of table(text, ['Reservation - Local Date', 'Covers Calendar Period', 'Event HTML'])) {
    const m = /^\d+\.\s*([A-Za-z][A-Za-z ]{1,30})$/.exec(period);
    if (!isDay(day) || !m || seen.has(day + period)) throw new Error('a day part');
    seen.add(day + period);
    const k = { lunch: 'l', dinner: 'd' }[m[1].trim().toLowerCase()] || 'o';
    (out[day] = out[day] || { l: 0, d: 0, o: 0 })[k] += coversIn(html);
  }
  if (!seen.size) throw new Error('no days');   // never "nobody is booked for eleven days"
  return out;
}

// Hours: { l: { '12': 15 }, d: { '19': 20 } }, covers by the hour they arrive.
export function readHours(text) {
  const out = { l: {}, d: {} }, seen = new Set();
  for (const [time, n] of table(text, ['Reservation Timeframe', 'Net Covers'])) {
    const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(time);
    if (!m || seen.has(time)) throw new Error('a time');
    seen.add(time);
    const s = out[+m[1] < LUNCH_ENDS ? 'l' : 'd'], c = covers(n);
    if (c) s[m[1]] = (s[m[1]] || 0) + c;
  }
  return out;
}
const sum = o => Object.values(o).reduce((a, b) => a + b, 0);
const fits = (h, p) => sum(h.l) === (p ? p.l : 0) && sum(h.d) === (p ? p.d : 0);

/* Which days the hours files are for. The files do not say, and the report may count its days in Queensland or in world
   time (UTC), which differ before 10:00. So both are tried: an answer counts only when its lunch and dinner add up to
   the day parts and the other answer does not. Returns { how: 'same' | 'qld' | 'utc' | 'unsure' | 'none', days }. */
export function dateHours(parts, hours, at) {
  const files = [[hours.today, 0], [hours.tomorrow, 1]].filter(f => f[0]);
  const known = Object.keys(parts).sort(), q = qldDay(at), u = new Date(at).toISOString().slice(0, 10);
  const inside = day => day >= known[0] && day <= known[known.length - 1];
  const found = (base, strict) => {
    const days = {};
    let sure = false;
    for (const [h, n] of files) {
      const day = addDays(base, n);
      if (!inside(day)) continue;
      if (!fits(h, parts[day])) { if (strict) return null; continue; }
      days[day] = h;
      if (parts[day]) sure = true;
    }
    return sure ? days : null;
  };
  if (!files.length) return { how: 'none', days: {} };
  if (q === u) { const d = found(q, false); return { how: d ? 'same' : 'unsure', days: d || {} }; }
  const a = found(q, true), b = found(u, true);
  if (!a === !b) return { how: 'unsure', days: {} };
  return a ? { how: 'qld', days: a } : { how: 'utc', days: b };
}

/* The days the phones read: today and on. { l, d } covers, o when another service has some, h: { l, d } by the hour and
   hAt when they were made, only when they add up to that day's own covers. A day past the report's last is left out. */
export function buildDays(parts, dated, at, prev, today) {
  const last = Object.keys(parts).sort().pop(), out = {};
  for (let i = 0; i < DAYS; i++) {
    const day = addDays(today, i), p = parts[day] || { l: 0, d: 0, o: 0 };
    if (day > last) break;
    const r = { l: p.l, d: p.d };
    if (p.o) r.o = p.o;
    const old = prev && prev[day];
    if (dated[day]) { r.h = dated[day]; r.hAt = at; }
    else if (old && old.h && at - old.hAt <= HOURS_KEEP && fits(old.h, p)) { r.h = old.h; r.hAt = old.hAt; }
    out[day] = r;
  }
  return out;
}
