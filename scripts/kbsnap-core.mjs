/*
  KBSnap's numbers, read from its report emails (13 Dec 2026, docs/kbsnap.md, Numbers in the book). Pure functions,
  run by scripts/nightly-kbsnap.mjs and checked by scripts/kbsnap-check.mjs with made-up reports.

  Each "Daily Kitchen Cover Report" has a hidden data line, for example:
    <!-- KBSnap data v1: pc=JVLEI132; venue=leichhardt; day=2026-12-09; lunch=meals 125, kitchen 9, foh 12, at 15:59;
         dinner=meals 249, kitchen 14, foh 21, at 21:15; -->
  items ("meals" before 2.2, "items" after: both read), kitchen and front of house minutes, and when the picture was
  taken, sometimes then ", counts differ" (front of house still behind; still read). A service the line does not name, or names with words we do not know, is kept as null: never guessed. A
  number outside what KBSnap itself reads (items over 5000, minutes over 240) makes that service null too.
*/
export const KEEP_DAYS = 400;   // a year and a bit, so a later "busiest Tuesday yet" has last year to compare with
export const LOOK_BACK = 8;     // days of mail read each night, so a night the job did not run catches up

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const VENUE = /^[a-z][a-z0-9-]{1,30}$/;
// KBSnap 2.12: the screen's own name, plain words only (KBSnap cleans it the same way before it sends)
const SCREEN = /^[A-Za-z0-9][A-Za-z0-9 ._'()-]{0,39}$/;

// Today in Queensland (UTC+10, no daylight saving), from a time in ms.
export function qldDay(ms) { return new Date(ms + 10 * 3600000).toISOString().slice(0, 10); }
export function addDays(ymd, n) { const d = new Date(ymd + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }

// One service: "meals 125, kitchen 9, foh 12, at 15:59" -> { i: 125, k: 9, f: 12, at: '15:59' }, else null. KBSnap adds
// ", counts differ" when front of house was still behind the kitchen at the picture: the kitchen's numbers still count.
export function readService(s) {
  if (typeof s !== 'string') return null;
  const m = /^\s*(?:meals|items)\s+(\d{1,4}),\s*kitchen\s+(\d{1,3}),\s*foh\s+(\d{1,3}),\s*at\s+([01]\d|2[0-3]):([0-5]\d)(?:,\s*counts differ)?\s*$/i.exec(s);
  if (!m) return null;
  const i = +m[1], k = +m[2], f = +m[3];
  if (i > 5000 || k > 240 || f > 240) return null;
  return { i, k, f, at: m[4] + ':' + m[5] };
}

// The data line in a report's HTML or text. Returns { v, pc, venue, day, lunch, dinner } or null when there is no
// line, it is not v1, or it has no valid day. Only the first line counts. From KBSnap 2.12 the line may also carry
// screen=<name> after the venue (for example screen=Kitchen ODM 1): kept as screen, '' when absent or not plain words.
// The line may sit in an HTML comment (up to KBSnap 2.10), or as words on the page or in the text part (Gmail drops
// comments from the copy it delivers, 14 Dec 2026): it ends at the comment's end, the next tag or the line's end.
export function readDataLine(body) {
  const m = /KBSnap data v(\d+):([^<>\r\n]{0,600})/.exec(String(body || ''));
  if (!m || m[1] !== '1') return null;
  const f = {};
  for (const part of m[2].split(';')) {
    const at = part.indexOf('=');
    if (at < 1) continue;
    const k = part.slice(0, at).trim().toLowerCase(), v = part.slice(at + 1).trim();
    if (/^[a-z]{1,12}$/.test(k) && !(k in f)) f[k] = v;
  }
  if (!DAY.test(f.day || '')) return null;
  const lunch = readService(f.lunch), dinner = readService(f.dinner);
  // A service the line names but we cannot read (not "closed"): counted, so a change in KBSnap's words shows in the log.
  const bad = [[f.lunch, lunch], [f.dinner, dinner]].filter(([w, r]) => w !== undefined && !r && !/^\s*closed\b/i.test(w)).length;
  return {
    v: 1, day: f.day,
    pc: /^[A-Za-z0-9-]{1,30}$/.test(f.pc || '') ? f.pc : '',
    venue: VENUE.test(f.venue || '') ? f.venue : '',
    screen: SCREEN.test(f.screen || '') ? f.screen : '',
    lunch, dinner, bad
  };
}

/* The numbers the report shows on the page, for a copy with no data line (14 Dec 2026, owner, "Both"): Gmail rebuilds the
   copy it delivers to the book's mailbox and drops HTML comments, so the data line never arrives from KBSnap 2.10. Only a
   Daily Kitchen Cover Report, read from its own words: "Lunch Cover Date: 2026-12-14 | Time: 15:59 Read from the picture
   above by KBSnap: Items 102 Kitchen time 12 min Front of house time 15 min", the same for Dinner. A service whose numbers
   are not all there is left out (never guessed); two services on different days give nothing. venue is '' here: the
   caller knows it from the venue's own mailbox label. Returns readDataLine's shape with page: true, or null. */
export function pageWords(html) {
  return String(html || '').replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;|&#160;/gi, ' ').replace(/&amp;/gi, '&').replace(/&#39;|&apos;/gi, "'").replace(/&quot;/gi, '"').replace(/\s+/g, ' ').trim();
}
export function readPage(html) {
  const t = pageWords(html);
  if (!/^Daily Kitchen Cover Report\b/.test(t)) return null;
  const S = /\b(Lunch|Dinner) Cover Date: (\d{4}-\d{2}-\d{2}) \| Time: ([01]\d|2[0-3]):([0-5]\d) Read from the picture above by KBSnap: Items (\d{1,4}) Kitchen time (\d{1,3}) min Front of house time (\d{1,3}) min\b/g;
  const got = {}, days = new Set();
  let m;
  while ((m = S.exec(t))) {
    const k = m[1].toLowerCase();
    if (got[k]) continue;
    const i = +m[5], kk = +m[6], f = +m[7];
    if (!DAY.test(m[2]) || i > 5000 || kk > 240 || f > 240) continue;
    got[k] = { i, k: kk, f, at: m[3] + ':' + m[4] };
    days.add(m[2]);
  }
  if (days.size !== 1) return null;
  const pc = /\bKBSnap \d+(?:\.\d+){1,2} on ([A-Za-z0-9-]{1,30})\b/.exec(t);
  return { v: 1, day: [...days][0], pc: pc ? pc[1] : '', venue: '', screen: '', lunch: got.lunch || null, dinner: got.dinner || null, bad: 0, page: true };
}

/* The night's reports, each { line (readDataLine's answer or null), at (when the email came, ms), from (the sender's
   address, lower case) }, into the days to keep for venue. Only this venue's lines, newest email per day. Also counts
   what was left out, for the log: no data line, another venue, no venue named, another sender, and services named
   but not readable. from and sender are a
   hash of the sender's address: sender is the first good report's (kept in the record); later ones must match it.
   KBSnap 2.12 (docs/kbsnap-helper-screens-options/brief.md, the mix): one screen at each venue sends the report. Each
   day also gets two: the names of the screens that sent it (screen, else pc), only when two or more did. All screens
   at a venue send from the same account, so the PC tells them apart; a quiet copy or a correction from the same PC is
   the same screen. A report that names no PC or screen is not counted here. */
export function pickDays(reports, venue, sender) {
  const days = {}, screens = {}, n = { read: 0, noLine: 0, otherVenue: 0, noVenue: 0, otherSender: 0, badService: 0 };
  let from = sender || '';
  const list = reports.slice().sort((a, b) => a.at - b.at);
  for (const r of list) {
    if (!r.line) { n.noLine++; continue; }
    if (!r.line.venue) { n.noVenue++; continue; }
    if (r.line.venue !== venue) { n.otherVenue++; continue; }
    if (!r.from) { n.otherSender++; continue; }
    if (from && r.from !== from) { n.otherSender++; continue; }
    from = from || r.from;
    n.read++;
    n.badService += r.line.bad || 0;
    days[r.line.day] = { l: r.line.lunch, d: r.line.dinner, pc: r.line.pc, got: r.at };   // newer email wins
    const key = r.line.pc || r.line.screen;
    if (key) (screens[r.line.day] = screens[r.line.day] || {})[key.toUpperCase()] = r.line.screen || r.line.pc;
  }
  for (const d of Object.keys(days)) {
    const names = Object.keys(screens[d] || {}).sort().map(k => screens[d][k]);
    if (names.length > 1) days[d].two = names.slice(0, 5);
  }
  return { days, sender: from, n };
}

// Last night's record with the new days laid over it, trimmed to KEEP_DAYS back from today.
export function mergeDays(prev, fresh, today) {
  const out = {}, oldest = addDays(today, -KEEP_DAYS);
  for (const src of [prev || {}, fresh || {}]) for (const d of Object.keys(src)) {
    if (!DAY.test(d) || d < oldest || d > today || !src[d]) continue;
    if (out[d] && (out[d].got || 0) > (src[d].got || 0)) continue;   // an older email never replaces a newer one
    out[d] = src[d];
  }
  return out;
}
