/*
  The hotel's events, every night (13 Dec 2026, docs/events-options/brief.md). Reads the venue's What's On page and
  each event page it links to, one at a time, and writes kitchens/<PIN>/summary/events:
    { v: 1, from: 'YYYY-MM-DD', okAt, triedAt, failedAt, days: { 'YYYY-MM-DD': [{ id, n, t, e, k, one }] } }
  for today and the next 20 days (the Functions and events page shows 14). id is the page's short name, n its name,
  t and e the start and end time ('' when the page does not say), k the kind ('' is "Kind to come"), one: true for a
  dated event (left out for a weekly one).
  Also keeps today's list in summary/events-YYYY-MM (days.<today>), so covers can later be read against event nights.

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
import { qldDay, eventLinks, readPage, buildDays, keepDays } from './events-core.mjs';

export const DAYS_AHEAD = 21;
const UA = 'KitchenBook-events/1 (nightly read of the venue\'s own What\'s On page)';

async function getPage(url) {
  const r = await fetch(url, { headers: { 'user-agent': UA, accept: 'text/html' }, redirect: 'follow', signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error('status ' + r.status);
  const t = await r.text();
  if (t.length > 2_000_000) throw new Error('too big');
  return t;
}

/* One night's read. K: the kitchen document. cfg: { page, skip }. get(url): the page's HTML (the check passes a
   stand-in). Returns { ok, events, days, pages, failed } for the log, with counts only. */
export async function readEvents(K, cfg, get = getPage, clock = Date.now()) {
  const today = qldDay(clock), ref = K.collection('summary').doc('events');
  const prev = (await ref.get()).data() || null;
  const fail = async why => {
    await ref.set({ v: 1, from: today, okAt: prev?.okAt || 0, triedAt: clock, failedAt: clock, days: keepDays(prev, today) });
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
  const days = buildDays(pages, today, DAYS_AHEAD, prev, cfg.skip);
  await ref.set({ v: 1, from: today, okAt: clock, triedAt: clock, failedAt: 0, days });
  await K.collection('summary').doc('events-' + today.slice(0, 7)).set({ days: { [today]: days[today] || [] } }, { merge: true });
  const events = Object.values(days).reduce((n, l) => n + l.length, 0);
  return { ok: true, events, days: Object.keys(days).length, pages: read, missed: tried - read };
}

const main = process.argv[1] && import.meta.url === new URL('file://' + process.argv[1]).href;
if (main) {
  const pin = process.env.KITCHEN_PIN || '';
  if (!/^\d{4,6}$/.test(pin)) throw new Error('Missing kitchen configuration');
  const V = createRequire(import.meta.url)('./venues.cjs');
  const venue = V.venueById(process.env.VENUE || '');
  if (!venue.events) { console.log('This venue has no events page.'); process.exit(0); }
  if (process.env.FIRESTORE_EMULATOR_HOST) initializeApp({ projectId: process.env.GCLOUD_PROJECT || 'demo-test' });
  else { const sa = JSON.parse(process.env.FIREBASE_SA || '{}'); initializeApp({ credential: cert(sa), projectId: sa.project_id }); }
  const K = getFirestore().collection('kitchens').doc(pin);
  try {
    const r = await readEvents(K, venue.events);
    if (r.ok) console.log('Events read: ' + r.pages + ' pages, ' + r.missed + ' missed (kept from last night), ' + r.events + ' entries on ' + r.days + ' days.');
    else { console.log('Events not read: ' + r.failed + '. Last good list kept.'); process.exitCode = 1; }
  } catch {
    console.error('Events failed. Last good list kept.'); process.exitCode = 1;
  }
}
