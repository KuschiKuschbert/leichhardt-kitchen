/*
  Booked covers for every phone (2 Jan 2027, docs/booked-covers.md). The booking system emails its own reports to the
  book's mailbox every two hours, where a mail filter puts them under a label (venues/<id>.json, "bookings"). This job
  reads that label, read only (nothing is marked read, moved or deleted), and writes kitchens/<PIN>/summary/bookings:
    { v: 1, at, okAt, triedAt, failedAt, slot, tries, days: { 'YYYY-MM-DD': { l, d, o?, h?, hAt? } } }
  at: when the numbers were sent. l and d: lunch and dinner covers. h: the same by the hour. Covers only: no names, no
  phone numbers, no money. slot and tries: this job's own count, so each send is looked for four times at most.

  Only mail Gmail found signed by the reports' own sender counts. A report that cannot be read, or a mailbox that cannot
  be opened, leaves the last good numbers and their time. The log has counts of emails only: it is public.

  Run by Cut-off pushes (its Bookings job) from 10 minutes past each even hour, for a venue whose file has "bookings".
  Reads: one record a run, about 6 runs for each send, so about 72 a day, and 12 to 48 writes.
  By hand: VENUE=leichhardt FIREBASE_SA=... KITCHEN_PIN=... KBSNAP_MAIL_APP_PASSWORD=... FORCE=1 node bookings-read.mjs
*/
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { createRequire } from 'module';
import { simpleParser } from 'mailparser';
import { signedByGmail } from './nightly-kbsnap.mjs';
import { qldDay, addDays, kindOf, unzipOne, readParts, readHours, dateHours, buildDays, PAIR } from './bookings-core.mjs';

const SENDER = 'noreply@lookermail.com';   // the reports' own sending address
const SEND = 2 * 3600000, WAIT = 10 * 60000, TRIES = 4, MAX_MAILS = 200, NEWEST = 3;
const FILE = { parts: 'covers_calendar_(vs_l5w).csv', today: 'covers_across_time.csv', tomorrow: 'covers_across_time.csv' };

// The send to look for: the last even hour (the same in Queensland and world time), once ten minutes have passed.
export const slotOf = clock => Math.floor((clock - WAIT) / SEND) * SEND;

// The attachment names in a message's outline, so only the reports are downloaded.
function names(node, out = []) {
  if (!node) return out;
  const n = node.dispositionParameters && node.dispositionParameters.filename || node.parameters && node.parameters.name;
  if (n) out.push(n);
  (node.childNodes || []).forEach(c => names(c, out));
  return out;
}

// The label, read only: { list: [{ id, at, names }], source(id), close() }.
async function gmail(cfg, since) {
  const { ImapFlow } = await import('imapflow');
  const pass = process.env.KBSNAP_MAIL_APP_PASSWORD || '';
  if (!pass) throw new Error('no password');
  const c = new ImapFlow({ host: 'imap.gmail.com', port: 993, secure: true, auth: { user: cfg.mailbox, pass }, logger: false });
  c.on('error', () => {});   // a dropped line also fails the call that was waiting on it
  await c.connect();
  const close = () => c.logout().catch(() => {});
  try {
    await c.mailboxOpen(cfg.label, { readOnly: true });
    const uids = ((await c.search({ since: new Date(since + 'T00:00:00Z') }, { uid: true })) || []).slice(-MAX_MAILS), list = [];
    if (uids.length) for await (const m of c.fetch(uids, { bodyStructure: true, internalDate: true }, { uid: true })) list.push({ id: m.uid, at: m.internalDate ? +new Date(m.internalDate) : 0, names: names(m.bodyStructure) });
    return { list, close, source: async id => (await c.fetchOne(String(id), { source: true }, { uid: true })).source };
  } catch (e) { await close(); throw e; }
}

// The newest report of one kind that reads properly, from the newest few. near: only mail sent within an hour of it.
async function newest(box, kind, n, near) {
  const list = box.list.filter(m => m.names.some(x => kindOf(x) === kind) && (!near || Math.abs(m.at - near) <= PAIR)).sort((a, b) => b.at - a.at).slice(0, NEWEST);
  for (const m of list) {
    const raw = await box.source(m.id);   // a dropped mailbox is a failed read, not a bad report
    try {
      const mail = await simpleParser(raw, { skipImageLinks: true, skipTextToHtml: true, skipTextLinks: true });
      const from = mail.from && mail.from.value && mail.from.value[0] && mail.from.value[0].address || '';
      if (from.toLowerCase() !== SENDER || !signedByGmail(mail.headers)) { n.unsigned++; continue; }
      const files = mail.attachments.filter(a => kindOf(a.filename) === kind);
      if (files.length !== 1) throw new Error('one attachment');
      const text = unzipOne(files[0].content, FILE[kind]);
      return { at: m.at, data: kind === 'parts' ? readParts(text) : readHours(text) };
    } catch { n.unread++; }
  }
  return null;
}

/* One look. K: the kitchen document. cfg: { mailbox, label }. open(cfg, since): the mailbox (the check passes a
   stand-in). Returns counts and plain words for the log, never a cover number. */
export async function readBookings(K, cfg, { open = gmail, clock = Date.now(), force = false } = {}) {
  const ref = K.collection('summary').doc('bookings'), prev = (await ref.get()).data() || {};
  const slot = slotOf(clock), tries = prev.slot === slot ? prev.tries || 0 : 0;
  if (!force && tries >= TRIES) return { ok: true, skipped: true };
  const base = { v: 1, at: prev.at || 0, okAt: prev.okAt || 0, triedAt: clock, failedAt: prev.failedAt || 0, slot, tries: tries + 1, days: prev.days || {} };
  const n = { mails: 0, unsigned: 0, unread: 0 };
  let box = null, parts, today, tomorrow;
  try {
    box = await open(cfg, addDays(new Date(clock).toISOString().slice(0, 10), -1));
    n.mails = box.list.length;
    n.kinds = ['parts', 'today', 'tomorrow'].map(k => box.list.filter(m => m.names.some(x => kindOf(x) === k)).length);
    parts = await newest(box, 'parts', n);
    if (parts && parts.at > base.at - 1) {
      today = await newest(box, 'today', n, parts.at);
      tomorrow = await newest(box, 'tomorrow', n, parts.at);
    }
  } catch {
    await ref.set({ ...base, failedAt: clock });
    return { ok: false, why: 'the mailbox was not read', ...n };
  } finally { if (box && box.close) await box.close(); }
  const fresh = !!parts && parts.at >= slot - WAIT;   // this send's, not an earlier one
  if (!parts || parts.at < base.at) {
    await ref.set({ ...base, failedAt: clock });
    return { ok: false, why: parts ? 'nothing newer' : 'no day report could be read', ...n };
  }
  const d = dateHours(parts.data, { today: today && today.data, tomorrow: tomorrow && tomorrow.data }, parts.at);
  const days = buildDays(parts.data, d.days, parts.at, prev.days, qldDay(clock));
  const whole = fresh && today && tomorrow;
  await ref.set({ ...base, at: parts.at, okAt: clock, failedAt: fresh ? 0 : clock, tries: whole ? TRIES : tries + 1, days });
  return { ok: fresh, why: fresh ? '' : 'this send is not in yet', how: d.how, days: Object.keys(days).length, hours: Object.keys(d.days).length, ...n };
}

const main = process.argv[1] && import.meta.url === new URL('file://' + process.argv[1]).href;
if (main) {
  const pin = process.env.KITCHEN_PIN || '';
  if (!/^\d{4}$/.test(pin)) throw new Error('Missing kitchen configuration');
  const venue = createRequire(import.meta.url)('./venues.cjs').venueById(process.env.VENUE || '');
  if (!venue.bookings) { console.log('This venue has no bookings mailbox.'); process.exit(0); }
  const sa = JSON.parse(process.env.FIREBASE_SA || '{}');
  initializeApp({ credential: cert(sa), projectId: sa.project_id });
  try {
    const r = await readBookings(getFirestore().collection('kitchens').doc(pin), venue.bookings, { force: process.env.FORCE === '1' });
    const DATED = { same: 'one day either way', qld: 'the report counts days in Queensland time', utc: 'the report counts days in world time', unsure: 'not certain, hours left out', none: 'no hours reports' };
    if (r.skipped) console.log('Bookings: this send is done.');
    else console.log('Bookings: ' + (r.ok ? 'read' : r.why) + '. ' + r.mails + ' emails' + (r.kinds ? ' (' + r.kinds.join(', ') + ' of the day, today and tomorrow reports)' : '') + ', ' + r.unsigned + ' not signed, ' + r.unread + ' unreadable.' +
      (r.how ? ' ' + r.days + ' days, ' + r.hours + ' with new hours (' + DATED[r.how] + ').' : ''));
  } catch { console.error('Bookings read failed. The last good numbers stay.'); process.exitCode = 1; }
}
