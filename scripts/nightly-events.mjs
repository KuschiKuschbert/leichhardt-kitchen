/*
  The hotel's events, every night (13 Dec 2026, docs/events-options/brief.md). Reads the venue's What's On page and
  each event page it links to, one at a time, and writes kitchens/<PIN>/summary/events:
    { v: 1, from: 'YYYY-MM-DD', okAt, triedAt, failedAt, tixOkAt, tixFailedAt, days: { 'YYYY-MM-DD': [{ id, n, t, e, k, one }] } }
  (tixOkAt and tixFailedAt: the ticketed shows' own read time, only for a venue with a ticketed page.)
  shows (17 Dec 2026, the season: Shows ahead on the card, docs/show-nights-options/brief.md): every ticketed show from
  today on, whatever its date, cancelled and postponed ones too, [{ id, d, t, n, a, k, g, x }] (ticketDays() in
  scripts/events-core.mjs). Cancelled and postponed shows are only ever here, never in days. A night the shows or
  What's On cannot be read keeps last night's season. Only for a venue with a ticketed page.
  for today and the next 20 days (the Functions and events page shows 14). id is the page's short name, n its name,
  t and e the start and end time ('' when the page does not say), k the kind ('' is "Kind to come"), one: true for a
  dated event (left out for a weekly one).
  Also keeps today's list in summary/events-YYYY-MM (days.<today>), so covers can later be read against event nights.
  A ticketed show (owner, 14 Dec 2026) is { id: 'oz-<show id>', n, a, t, e: '', k, one: true }: a is its act line
  ("with Matt Smith"), read from the search the venue's Ticketed Events page uses (venues/<id>.json, events.ticketed).
  That search's key is read from the page each night and never printed. If it cannot be read, or suddenly has no shows
  while last night had some to come, last night's ticketed entries stay and the What's On list is read as usual.

  A failed read is never an empty list: if What's On cannot be read, links to no events, or most event pages have no
  name or "when" line, the last good days stay and failedAt is set (the page then says when it last read the site).
  One page that fails keeps its own last good entries. Nothing from a page but its name, days, time and kind is kept.
  Errors are never printed with paths or page text: this log is public.

  Run by the Nightly learning workflow for a venue whose file names an events page (venues/<id>.json, "events").
  By hand: VENUE=leichhardt FIREBASE_SA=... KITCHEN_PIN=... node nightly-events.mjs
*/
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { createRequire } from 'module';
import { qldDay, eventLinks, readPage, buildDays, keepDays, keepShows, ticketSearch, ticketDays, hadShows, TICKET_FIELDS } from './events-core.mjs';

export const DAYS_AHEAD = 21;
const UA = 'KitchenBook-events/1 (nightly read of the venue\'s own What\'s On page)';

async function getPage(url) {
  const r = await fetch(url, { headers: { 'user-agent': UA, accept: 'text/html' }, redirect: 'follow', signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error('status ' + r.status);
  const t = await r.text();
  if (t.length > 2_000_000) throw new Error('too big');
  return t;
}

// The ticketed shows from the search the Ticketed Events page names (s: ticketSearch()). Only TICKET_FIELDS are asked
// for. Answers the hits, or throws: never an empty list for a failed answer.
export async function askTickets(s) {
  const params = new URLSearchParams({ hitsPerPage: '100', facetFilters: JSON.stringify([s.venues.map(v => 'Venue.Name:' + v)]),
    attributesToRetrieve: TICKET_FIELDS.join(','), attributesToHighlight: '', attributesToSnippet: '' }).toString();
  const r = await fetch('https://' + s.app.toLowerCase() + '-dsn.algolia.net/1/indexes/' + encodeURIComponent(s.index) + '/query', {
    method: 'POST', body: JSON.stringify({ params }), signal: AbortSignal.timeout(20000),
    headers: { 'user-agent': UA, 'content-type': 'application/json', 'x-algolia-application-id': s.app, 'x-algolia-api-key': s.key } });
  if (!r.ok) throw new Error('status ' + r.status);
  const d = await r.json();
  if (!d || !Array.isArray(d.hits)) throw new Error('not a search answer');
  return d.hits;
}

/* One night's read. K: the kitchen document. cfg: { page, skip, ticketed }. get(url): the page's HTML; ask(search): the
   ticketed hits (the check passes stand-ins for both). Returns { ok, events, days, pages, failed, shows, showsOk } for
   the log, with counts only. */
export async function readEvents(K, cfg, get = getPage, clock = Date.now(), ask = askTickets) {
  const today = qldDay(clock), ref = K.collection('summary').doc('events');
  const prev = (await ref.get()).data() || null;
  // the ticketed shows keep their own read time (17 Dec 2026): a night What's On cannot be read keeps it as it was
  const tixKept = cfg.ticketed ? { tixOkAt: prev?.tixOkAt || 0, tixFailedAt: prev?.tixFailedAt || 0, shows: keepShows(prev, today) } : {};
  const fail = async why => {
    await ref.set(Object.assign({ v: 1, from: today, okAt: prev?.okAt || 0, triedAt: clock, failedAt: clock, days: keepDays(prev, today) }, tixKept));
    return { ok: false, failed: why, events: 0, days: 0, pages: 0 };
  };
  let links;
  try { links = eventLinks(await get(cfg.page), cfg.page); } catch { return fail('the What\'s On page'); }
  if (!links.length) return fail('no events linked');
  const base = new URL(cfg.page), pages = {};
  let read = 0;
  for (const id of links) {
    if ((cfg.skip || []).includes(id)) continue;
    let p = null;
    try { p = readPage(await get(new URL('/events/' + id + '/', base).href)); } catch { p = null; }
    pages[id] = p;
    if (p) read++;
  }
  const tried = Object.keys(pages).length;
  if (!tried || read * 2 < tried) return fail('most event pages');
  // the ticketed shows: undefined for a venue with none, null when they could not be read (last night's are kept)
  let tix, shows = 0, season = tixKept.shows;
  if (cfg.ticketed) {
    try {
      const tu = new URL(cfg.ticketed);
      if (tu.protocol !== 'https:' || tu.host !== new URL(cfg.page).host) throw new Error('only the venue\'s own site');
      const s = ticketSearch(await get(tu.href));
      if (!s) throw new Error('no search on the page');
      const t = ticketDays(await ask(s), s.venues, today, DAYS_AHEAD);
      shows = t.shows;
      tix = !t.listed && hadShows(prev, today) ? null : t.days;
      if (tix) season = t.list;
    } catch { tix = null; }
  }
  const days = buildDays(pages, today, DAYS_AHEAD, prev, cfg.skip, tix);
  /* The shows' own read time (17 Dec 2026, docs/show-nights-options/brief.md): a search that failed, or suddenly answered
     no shows (tix null), keeps last night's shows and marks tixFailedAt, so the card can say the shows are old even
     when What's On was read tonight. okAt and failedAt stay What's On's. Left out for a venue with no ticketed page. */
  const tixAt = !cfg.ticketed ? {} : tix === null ? { tixOkAt: tixKept.tixOkAt, tixFailedAt: clock, shows: season } : { tixOkAt: clock, tixFailedAt: 0, shows: season };
  await ref.set(Object.assign({ v: 1, from: today, okAt: clock, triedAt: clock, failedAt: 0, days }, tixAt));
  await K.collection('summary').doc('events-' + today.slice(0, 7)).set({ days: { [today]: days[today] || [] } }, { merge: true });
  const events = Object.values(days).reduce((n, l) => n + l.length, 0);
  return { ok: true, events, days: Object.keys(days).length, pages: read, missed: tried - read, ticketed: !!cfg.ticketed, shows, showsOk: tix !== null };
}

const main = process.argv[1] && import.meta.url === new URL('file://' + process.argv[1]).href;
if (main) {
  const pin = process.env.KITCHEN_PIN || '';
  if (!/^\d{4}$/.test(pin)) throw new Error('Missing kitchen configuration');
  const V = createRequire(import.meta.url)('./venues.cjs');
  const venue = V.venueById(process.env.VENUE || '');
  if (!venue.events) { console.log('This venue has no events page.'); process.exit(0); }
  if (process.env.FIRESTORE_EMULATOR_HOST) initializeApp({ projectId: process.env.GCLOUD_PROJECT || 'demo-test' });
  else { const sa = JSON.parse(process.env.FIREBASE_SA || '{}'); initializeApp({ credential: cert(sa), projectId: sa.project_id }); }
  const K = getFirestore().collection('kitchens').doc(pin);
  try {
    const r = await readEvents(K, venue.events);
    if (r.ok) console.log('Events read: ' + r.pages + ' pages, ' + r.missed + ' missed (kept from last night), ' + r.events + ' entries on ' + r.days + ' days.' +
      (!r.ticketed ? '' : r.showsOk ? ' Ticketed: ' + r.shows + ' shows to come.' : ' Ticketed shows not read: last night\'s kept.'));
    else { console.log('Events not read: ' + r.failed + '. Last good list kept.'); process.exitCode = 1; }
  } catch {
    console.error('Events failed. Last good list kept.'); process.exitCode = 1;
  }
}
