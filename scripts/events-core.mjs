/*
  The hotel's events, read from its own website (13 Dec 2026, docs/events-options/brief.md, chosen design F3).
  Pure parts only: no network, no Firestore. scripts/nightly-events.mjs fetches the pages and writes the record;
  scripts/events-check.mjs proves these parts with small made-up pages.

  What is kept from a page: its name (the h1), the days it is on and a start time, and a kind word. Nothing else.
  The ticketed shows (14 Dec 2026, ticketSearch() and ticketDays() below) also keep their act line.
  The pages also hold prices and long descriptions: neither is ever kept. A name or a "when" line with a $ in it is
  refused outright.

  Where each part comes from (the hotel's event pages, read 13 Dec 2026):
    name   the page's title, <h1 class="c-event-single__title">
    days   the line under it, <div class="c-event-single__subtitle">, only. "Every Friday & Saturday" repeats weekly;
           "Sunday 20th December" is one day (its weekday has to match the year, or it is dropped). A line with no
           weekday and no single date ("Starting 7th January...", "1 November - 31 December", "Exclusive Thursday
           Deals", "Everyday discounts") gives no days: never guessed.
    time   from that line first ("8am - 10am", "Every Tuesday from 6.30pm"). If it has none, from the description,
           but only when the description names exactly one time ("from 9pm"). Two times or none: no time.
    holidays  a page that says it is "unavailable on public holidays" skips Queensland's full public holidays when it
           repeats weekly (js/qld-holidays.js; Christmas Eve's evening is a part day and is not skipped).
    kind   a word list on the name (Bingo, Trivia, Live music...). No match: "" (the page shows "Kind to come").
*/
import { createRequire } from 'module';
const Q = createRequire(import.meta.url)('../js/qld-holidays.js');

const ZONE = 10 * 3600000; // Queensland, UTC+10, no daylight saving
export const qldDay = t => new Date(t + ZONE).toISOString().slice(0, 10);
const at = day => new Date(day + 'T00:00:00Z');
const ymd = d => d.toISOString().slice(0, 10);
export const addDays = (day, n) => { const d = at(day); d.setUTCDate(d.getUTCDate() + n); return ymd(d); };
const dow = day => at(day).getUTCDay();
const isDay = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && ymd(at(s)) === s;

const DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const DAY_RX = /\b(sun|mon|tues?|wed(?:nes)?|thu(?:rs?)?|fri|sat(?:ur)?)(?:day)?s?\b/gi;
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const MONTH_RX = '(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';
const DATE_RX = new RegExp('(?:\\b(sun|mon|tues?|wed(?:nes)?|thu(?:rs?)?|fri|sat(?:ur)?)(?:day)?,?\\s+)?\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+' + MONTH_RX + '\\b(?:,?\\s+(\\d{4}))?', 'gi');
const TIME_RX = /\b(\d{1,2})(?:[.:](\d{2}))?\s*(am|pm)\b/gi;

// The words a kind is read from, first match wins. Order matters: "Breakfast with Santa" is a family event, not food.
export const KINDS = [
  ['Bingo', /\bbingo\b/i],
  ['Trivia', /\b(trivia|quiz)\b/i],
  ['Comedy', /\b(comedy|comedian|stand-?up)\b/i],
  ['Concert', /\b(concert|tour|tribute)\b/i],
  ['Sport', /\b(super bowl|nrl|afl|state of origin|origin|grand final|footy|ufc|melbourne cup|race day|cricket)\b/i],
  ['Family', /\b(santa|family|families|easter egg|school holidays?)\b/i],
  ['Food special', /\b(parmi|parma|steak|wings?|roast|buffet|eat free|lunch|dinner|brunch|special)\b/i],
  ['Live music', /\b(live|music|sessions|band|dj|acoustic|karaoke)\b/i],
];
export function kindOf(name) { for (const [k, rx] of KINDS) if (rx.test(name)) return k; return ''; }

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', ndash: '–', mdash: '–', hellip: '...' };
export function text(html) {
  return String(html || '')
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, n) => ENT[n.toLowerCase()] ?? m)
    .replace(/—/g, '–') // no em dashes on the book's pages
    .replace(/\s+/g, ' ').trim();
}

// The event pages a What's On page links to: their short names, in page order. Only this site's /events/ pages: the
// ticketed shows come from the Ticketed Events page's own search (ticketSearch(), below) and any other site is never
// followed.
export function eventLinks(html, page) {
  const host = new URL(page).host, out = [];
  for (const m of String(html || '').matchAll(/href="([^"#?]+)"/g)) {
    let u; try { u = new URL(m[1], page); } catch { continue; }
    const s = /^\/events\/([a-z0-9][a-z0-9-]{0,60})\/?$/.exec(u.pathname);
    if (u.protocol === 'https:' && u.host === host && s && !out.includes(s[1])) out.push(s[1]);
  }
  return out;
}

function part(html, cls, tag) {
  const m = new RegExp('<' + tag + '\\b[^>]*class="[^"]*\\b' + cls + '\\b[^"]*"[^>]*>([\\s\\S]*?)</' + tag + '>', 'i').exec(html);
  return m ? text(m[1]) : '';
}

// One event page: { name, when, holidays, descTimes } or null when the page is not an event page we can read.
// descTimes is only the clock times in the description, never its words.
export function readPage(html) {
  html = String(html || '');
  const name = part(html, 'c-event-single__title', 'h1'), when = part(html, 'c-event-single__subtitle', 'div');
  if (!name || !when) return null;
  const holidays = /unavailable on public holidays/i.test(part(html, 'c-event-single__holiday', 'div'));
  const i = html.search(/class="[^"]*\bc-event-single__description\b/);
  const desc = i < 0 ? '' : text(html.slice(i, i + 20000).replace(/^[^>]*>/, '').split(/class="[^"]*\bc-event-single__(?:holiday|actions|rsa)\b/)[0]);
  return { name: name.slice(0, 60), when: when.slice(0, 160), holidays, descTimes: times(desc).map(x => x.hm) };
}

function hm(h, m, ap) {
  h = +h; m = +(m || 0);
  if (h < 1 || h > 12 || m > 59) return '';
  if (ap.toLowerCase() === 'pm' && h < 12) h += 12;
  if (ap.toLowerCase() === 'am' && h === 12) h = 0;
  return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
}
// Clock times in a line, in order: [{ hm: 'HH:MM', i }]. "8am - 10am" gives two.
function times(s) {
  const out = [];
  for (const m of String(s).matchAll(TIME_RX)) { const t = hm(m[1], m[2], m[3]); if (t) out.push({ hm: t, i: m.index }); }
  return out;
}
const distinct = a => [...new Set(a)];

function dayIndex(w) { return DAYS.indexOf(w.toLowerCase().slice(0, 3)); }

/* The "when" line read into rules: { every: [dow...], one: ['YYYY-MM-DD'], from, to, t, e } or null when it names no
   day we can be sure of. today: the Queensland day of the read (the year of a date without one comes from it). */
export function parseWhen(when, today) {
  const s = String(when || '');
  if (!s || /\$/.test(s)) return null;
  const segs = s.split('|').map(x => x.trim()).filter(Boolean);
  let every = [], dates = [], start = '', range = null;
  for (const seg of segs) {
    if (/^every\b/i.test(seg)) {
      // "Every Friday, Saturday & Sunday", "Every Wednesday, Available for Lunch & Dinner": the weekdays named
      for (const m of seg.matchAll(DAY_RX)) { const d = dayIndex(m[1]); if (d >= 0 && !every.includes(d)) every.push(d); }
      continue;
    }
    const found = [...seg.matchAll(DATE_RX)];
    if (!found.length) continue;
    if (/^starting\b|^from\b/i.test(seg)) { start = dateOf(found[0], today, 'near') || 'unsure'; continue; }
    if (found.length >= 2 && /\s[-–]\s|\bto\b|\buntil\b/i.test(seg)) {
      // the end is the next one to come; the start is the last of its day and month on or before the end
      const end = dateOf(found[1], today), first = end && dateOf(found[0], end, 'before');
      range = first ? [first, end] : 'unsure'; continue;
    }
    dates.push(...found.map(m => dateOf(m, today)).filter(Boolean));
  }
  const tt = times(segs.join(' | '));
  const t = tt[0]?.hm || '', e = (tt[1] && tt[1].hm > tt[0].hm) ? tt[1].hm : '';
  if (start === 'unsure' || range === 'unsure') return null; // a bound we cannot read: never a guess
  if (every.length) {
    // a start or a range only bounds a weekly event; on its own it never makes one
    return { every: every.sort(), one: [], from: range ? range[0] : start, to: range ? range[1] : '', t, e };
  }
  if (dates.length) return { every: [], one: distinct(dates), from: '', to: '', t, e };
  return null;
}

/* A date match to YYYY-MM-DD, or '' when it cannot be sure. With a year: that year, and a named weekday must match.
   Without one: this year or next, the first that is not past and whose weekday matches. 'near': the closest to
   today, past or not (a "Starting" line). 'before': the last on or before `today` (the start of a range). */
function dateOf(m, today, how) {
  const wd = m[1] ? dayIndex(m[1]) : -1, d = +m[2], mo = MONTHS.indexOf(m[3].toLowerCase().slice(0, 3)) + 1;
  const fit = y => { const s = y + '-' + String(mo).padStart(2, '0') + '-' + String(d).padStart(2, '0'); return isDay(s) && (wd < 0 || dow(s) === wd) ? s : ''; };
  if (m[4]) return fit(+m[4]);
  const y = +today.slice(0, 4), gap = s => Math.abs(at(s) - at(today));
  if (how === 'near') return [y - 1, y, y + 1].map(fit).filter(Boolean).sort((a, b) => gap(a) - gap(b))[0] || '';
  if (how === 'before') return [y, y - 1].map(fit).find(s => s && s <= today) || '';
  for (const yy of [y, y + 1]) { const s = fit(yy); if (s && s >= today) return s; }
  return '';
}

/* One page's entries by day, from today for n days: { 'YYYY-MM-DD': { id, n, t, e, k[, one] } }. Weekly events skip
   Queensland's full public holidays when the page says so; a one-off on a holiday stays (Christmas Day lunch). */
export function daysOf(id, page, today, n) {
  if (!page || /\$/.test(page.name) || /\$/.test(page.when)) return {};
  const w = parseWhen(page.when, today);
  if (!w) return {};
  let t = w.t, e = w.e;
  if (!t) { const d = distinct(page.descTimes || []); if (d.length === 1) { t = d[0]; e = ''; } }
  const entry = { id, n: page.name, t, e, k: kindOf(page.name) }, out = {}, last = addDays(today, n - 1);
  if (!w.every.length) entry.one = true; // a dated event, not a weekly one: the page marks it one-off
  if (w.every.length) {
    for (let day = today; day <= last; day = addDays(day, 1)) {
      if (!w.every.includes(dow(day))) continue;
      if (w.from && day < w.from) continue;
      if (w.to && day > w.to) continue;
      if (page.holidays) { const h = Q.on(day); if (h && !h.part) continue; }
      out[day] = entry;
    }
  } else {
    for (const day of w.one) if (day >= today && day <= last) out[day] = entry;
  }
  return out;
}

/* ---------- Ticketed shows, with their acts (owner, 14 Dec 2026) ----------
   The hotel's Ticketed Events page fills its cards in the browser from its ticket seller's public event search. The
   page itself names that search: its app, its public search key, its index and the venue's name. They are read from
   the page each night, never kept in this repo and never printed. Each show gives its name, its act and support line,
   its start (a Unix time, read in Queensland time), a kind from its categories, and whether it is cancelled or
   postponed. Prices and descriptions are never asked for and never kept. A show at another venue is never kept, even
   if the search sends one. */
export function ticketSearch(html) {
  const s = String(html || '');
  const k = /algoliasearch\(\s*'([A-Za-z0-9]{4,20})'\s*,\s*'([A-Za-z0-9]{16,64})'\s*\)/.exec(s);
  const ix = /indexName:\s*'([A-Za-z0-9_-]{1,80})'/.exec(s);
  const v = /\bvenueId\s*=\s*"([^"<>]{1,120})"/.exec(s);
  if (!k || !ix || !v) return null;
  const venues = v[1].split('|').map(x => x.trim()).filter(Boolean);
  return venues.length ? { app: k[1], key: k[2], index: ix[1], venues } : null;
}
// The only fields asked of the search: never a price or a description.
export const TICKET_FIELDS = ['EventId', 'EventName', 'Bands', 'SpecialGuests', 'DateStartUnix', 'Categories', 'IsCancelled', 'IsPostponed', 'Venue.Name', 'Venue.Locality'];

const low = s => String(s || '').toLowerCase();
const clean = (s, n) => text(String(s || '')).slice(0, n);
// "JEBEDIAH | ROCKHAMPTON | THE LEICHHARDT" is "JEBEDIAH"; "No Scrubs: NYE Party - Rockhampton" is "No Scrubs: NYE Party"
function showName(name, venue, town) {
  const here = [town, venue, 'the ' + venue.replace(/\s+hotel$/i, '')].map(low).filter(x => x && x !== 'the ');
  const parts = name.split(/\s+\|\s+/).filter(x => !here.includes(low(x).trim()));
  let n = parts.join(' | ');
  for (const w of here) if (low(n).endsWith(' - ' + w) || low(n).endsWith(' – ' + w)) n = n.slice(0, n.length - w.length - 3);
  return n.trim() || name;
}
const and = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
/* The act line, said after the name: "with Matt Smith (Thirsty Merc)", "with special guests", "with DJ Example".
   An act already in the show's name is not said twice; a support line that does not start with "with" ("50th
   Anniversary Tour") is not an act and is left out. */
export function actLine(name, bands, guests) {
  const acts = (Array.isArray(bands) ? bands : []).map(b => clean(b, 40)).filter(b => b && !low(name).includes(low(b)));
  let g = clean(guests, 80);
  g = /^with\s+/i.test(g) ? g.replace(/^with\s+/i, '').replace(/^special guests?\b/i, m => m.toLowerCase()) : '';
  const a = acts.concat(g ? [g] : []);
  const s = a.length ? 'with ' + and(a) : '';
  return /\$/.test(s) ? '' : s.slice(0, 90);
}
function showKind(name, bands, cats) {
  const c = (Array.isArray(cats) ? cats : []).map(low);
  if (c.includes('comedy')) return 'Comedy';
  if (bands.length) return 'Concert';
  return kindOf(name) || (c.length ? 'Live music' : '');
}
/* A show's genre from the listing's categories (17 Dec 2026, docs/show-nights-options/brief.md, the mix M): "Hip hop,
   rap" from ["Music", "Hip Hop", "Rap"]. Words the kind already says ("Music", "Comedy") are left out; two at most,
   in the listing's order; one with a $ or longer than 20 characters is refused. '' when nothing is left. */
const NOT_GENRE = ['music', 'live music', 'comedy', 'concert', 'concerts', 'event', 'events', 'other'];
export function genreOf(cats) {
  const out = [];
  for (const c of Array.isArray(cats) ? cats : []) {
    const w = clean(c, 40).trim();
    if (!w || w.length > 20 || /\$/.test(w) || NOT_GENRE.includes(low(w)) || out.some(x => low(x) === low(w))) continue;
    out.push(w);
    if (out.length === 2) break;
  }
  const s = out.map(low).join(', ');
  return s ? s[0].toUpperCase() + s.slice(1) : '';
}
/* The search's answer to entries by day, from today for n days: { days: { 'YYYY-MM-DD': [entry] }, shows, listed, list }.
   shows counts this venue's shows on any date that are on (not cancelled or postponed); listed counts every show the
   search gave for this venue, cancelled ones too, so a season whose last shows were all cancelled is never mistaken
   for a search that suddenly has none. Each day's entry: { id: 'oz-<show id>', n, a, t, e: '', k, g, one: true }; a
   and g are left out when empty. Cancelled and postponed shows are never in days (a phone not yet updated would show
   them as on).
   list (17 Dec 2026, the season, Shows ahead on the card): every show from today on, whatever its date, cancelled and
   postponed ones too, by date and time: { id, d: 'YYYY-MM-DD', t, n, a, k, g, x } where x is 'c' (cancelled) or 'p'
   (postponed), left out for a show that is on. At most 60. */
export function ticketDays(hits, venues, today, n) {
  const out = {}, last = addDays(today, n - 1), list = [];
  let shows = 0, listed = 0;
  for (const h of Array.isArray(hits) ? hits : []) {
    if (!h || typeof h !== 'object') continue;
    const venue = String(h.Venue?.Name || '');
    if (!venues.includes(venue)) continue;
    const id = String(h.EventId ?? ''), unix = +h.DateStartUnix;
    const raw = clean(h.EventName, 120);
    if (!/^\d{1,12}$/.test(id) || !Number.isFinite(unix) || unix <= 0 || !raw || /\$/.test(raw)) continue;
    const x = h.IsCancelled === true ? 'c' : h.IsPostponed === true ? 'p' : '';
    listed++;
    if (!x) shows++;
    const start = unix * 1000, day = qldDay(start);
    if (day < today) continue;
    const name = showName(raw, venue, String(h.Venue?.Locality || '')).slice(0, 60);
    const bands = (Array.isArray(h.Bands) ? h.Bands : []).filter(b => typeof b === 'string' && b.trim());
    const t = new Date(start + ZONE).toISOString().slice(11, 16), k = showKind(name, bands, h.Categories), g = genreOf(h.Categories);
    const a = actLine(name, bands, h.SpecialGuests);
    const item = { id: 'oz-' + id, d: day, t, n: name, k };
    if (a) item.a = a;
    if (g) item.g = g;
    if (x) item.x = x;
    list.push(item);
    if (x || day > last) continue;
    const entry = { id: 'oz-' + id, n: name, t, e: '', k, one: true };
    if (a) entry.a = a;
    if (g) entry.g = g;
    (out[day] = out[day] || []).push(entry);
  }
  list.sort((p, q) => p.d < q.d ? -1 : p.d > q.d ? 1 : p.t < q.t ? -1 : p.t > q.t ? 1 : p.n < q.n ? -1 : 1);
  return { days: out, shows, listed, list: list.slice(0, 60) };
}
// last night's ticketed shows still to come, in the days or the season: a sudden empty answer keeps them rather than
// wiping them (a season whose next show is months away has none in the days)
export const hadShows = (prev, today) => Object.entries(prev?.days || {}).some(([d, l]) => d >= today && Array.isArray(l) && l.some(x => x && /^oz-/.test(x.id))) ||
  keepShows(prev, today).some(x => !x.x);
// last night's season carried over a night the shows or What's On could not be read: today and later only
export const keepShows = (prev, today) => (Array.isArray(prev?.shows) ? prev.shows : []).filter(x => x && typeof x.d === 'string' && x.d >= today);

const byTime = (a, b) => (a.t || '99') < (b.t || '99') ? -1 : (a.t || '99') > (b.t || '99') ? 1 : a.n < b.n ? -1 : 1;

/* Every page's entries put together by day, each day sorted by time (no time last). pages: { id: page | null }.
   A page that could not be read this time (null) keeps its entries from the last good record (prev.days), so one bad
   page never empties a night. skip: short names that are not events for the kitchen (the venue file).
   tix: the ticketed shows by day (ticketDays().days); null when they could not be read, so last night's ticketed
   entries are kept; left out for a venue with no ticketed page. */
export function buildDays(pages, today, n, prev, skip, tix) {
  const days = {}, last = addDays(today, n - 1), add = (day, x) => { (days[day] = days[day] || []).push(x); };
  const carry = keep => {
    for (const [day, list] of Object.entries(prev?.days || {})) {
      if (day < today || day > last || !Array.isArray(list)) continue;
      for (const x of list) if (x && keep(x.id)) add(day, x);
    }
  };
  for (const [id, page] of Object.entries(pages)) {
    if ((skip || []).includes(id)) continue;
    if (page) { for (const [day, x] of Object.entries(daysOf(id, page, today, n))) add(day, x); continue; }
    carry(x => x === id);
  }
  if (tix === null) carry(x => /^oz-/.test(String(x)));
  else if (tix) for (const [day, list] of Object.entries(tix)) if (day >= today && day <= last) list.forEach(x => add(day, x));
  for (const day of Object.keys(days)) days[day].sort(byTime);
  return days;
}

// The last good list carried over a failed night: only today and later.
export function keepDays(prev, today) {
  const out = {};
  for (const [day, list] of Object.entries(prev?.days || {})) if (day >= today && Array.isArray(list)) out[day] = list;
  return out;
}
