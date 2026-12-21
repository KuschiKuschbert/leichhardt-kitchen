/*
  KBSnap's cover numbers, every night (13 Dec 2026, docs/kbsnap.md, Numbers in the book). KBSnap on the kitchen
  screen sends its daily report with a copy to the book's own mailbox, where a mail filter puts it under a label
  (venues/<id>.json, "kbsnap"). This job reads that label, read only (nothing is marked read, moved or deleted), and
  writes kitchens/<PIN>/kbsnap/days:
    { v: 1, okAt, triedAt, failedAt, sender, days: { 'YYYY-MM-DD': { l, d, pc, got } }, last }
  l and d: lunch and dinner, each { i: items, k: kitchen minutes, f: front of house minutes, at: 'HH:MM' } or null.
  got: when that email came. two (KBSnap 2.12): the screens that sent that day's report, only when two or more did. sender: a hash of the address the first good report came from (never the address).
  last: the night's counts, for the log and for a later page that says what was left out.

  No phone can read it: the rules have no line for kbsnap, so it is closed to every phone. Screens come later, after
  the council's round 2 (docs/cover-stats-options/brief.md).

  Only reports Gmail found signed by the sender's own domain (dkim=pass and dmarc=pass in Gmail's own
  Authentication-Results line), for this venue, from the
  first sender. The newest email per day wins. A report that cannot be read is counted, never guessed. A night the
  mailbox cannot be read keeps the days already kept and sets failedAt. The log has counts only: it is public.

  Run by the Nightly learning workflow for a venue whose file has "kbsnap".
  By hand: VENUE=leichhardt FIREBASE_SA=... KITCHEN_PIN=... KBSNAP_MAIL_APP_PASSWORD=... node nightly-kbsnap.mjs
*/
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { createRequire } from 'module';
import { createHash } from 'node:crypto';
import { simpleParser } from 'mailparser';
import { qldDay, addDays, readDataLine, readPage, pickDays, mergeDays, LOOK_BACK } from './kbsnap-core.mjs';
import { writeLines } from './cover-lines.mjs';

const MAX_MAILS = 80;   // a week of reports is about 8; anything more is not KBSnap's

// The sender's address as a hash, so the record never holds an email address.
export const senderHash = addr => addr ? createHash('sha256').update(String(addr).trim().toLowerCase()).digest('hex').slice(0, 32) : '';

// Gmail's own verdict: the topmost Authentication-Results line, written by mx.google.com when the mail came in. A
// line further down could be written by anyone, so only the first one counts. dkim=pass alone only says some domain
// signed it; dmarc=pass says the domain in From signed it, so both are needed.
export function signedByGmail(headers) {
  let a = headers.get('authentication-results');
  if (Array.isArray(a)) a = a[0];
  a = String(a || '');
  return /^\s*mx\.google\.com\s*;/i.test(a) && /\bdkim=pass\b/i.test(a) && /\bdmarc=pass\b/i.test(a);
}

// One email's raw source -> { line, at, from, signed }. at: the time the mailbox got it (ms).
export async function readMail(source, at) {
  try {
    const m = await simpleParser(source, { skipImageLinks: true, skipTextToHtml: true, skipTextLinks: true });
    const addr = m.from && m.from.value && m.from.value[0] && m.from.value[0].address || '';
    // the data line first (the page, then the text part); without it, the numbers the page shows
    const line = readDataLine(m.html || '') || readDataLine(m.text || '') || readPage(m.html || '');
    return { line, at: +at || 0, from: senderHash(addr), signed: signedByGmail(m.headers) };
  } catch {
    return { line: null, at: +at || 0, from: '', signed: false };
  }
}

// The label's emails since a day, read only. Returns [{ source, at }].
async function gmailMails(cfg, since) {
  const { ImapFlow } = await import('imapflow');
  const pass = process.env.KBSNAP_MAIL_APP_PASSWORD || '';
  if (!pass) throw new Error('no password');
  const c = new ImapFlow({ host: 'imap.gmail.com', port: 993, secure: true, auth: { user: cfg.mailbox, pass }, logger: false });
  await c.connect();
  try {
    await c.mailboxOpen(cfg.label, { readOnly: true });
    const uids = ((await c.search({ since: new Date(since + 'T00:00:00+10:00') }, { uid: true })) || []).slice(-MAX_MAILS);
    const out = [];
    if (uids.length) for await (const m of c.fetch(uids, { source: true, internalDate: true }, { uid: true })) out.push({ source: m.source, at: m.internalDate ? +m.internalDate : 0 });
    return out;
  } finally {
    await c.logout().catch(() => {});
  }
}

/* One night's read. K: the kitchen document. cfg: { mailbox, label }. venue: its id. get(cfg, since): the emails (the
   check passes a stand-in). Returns counts only, for the log. */
export async function readKbsnap(K, cfg, venue, get = gmailMails, clock = Date.now()) {
  const today = qldDay(clock), ref = K.collection('kbsnap').doc('days');
  const prev = (await ref.get()).data() || null;
  const kept = mergeDays(prev && prev.days, {}, today);
  let mails;
  try { mails = await get(cfg, addDays(today, -LOOK_BACK)); }
  catch {
    await ref.set({ v: 1, okAt: prev && prev.okAt || 0, triedAt: clock, failedAt: clock, sender: prev && prev.sender || '', days: kept, last: prev && prev.last || null });
    return { ok: false, failed: 'the mailbox' };
  }
  const read = [];
  for (const m of mails.slice(-MAX_MAILS)) read.push(await readMail(m.source, m.at));
  const signed = read.filter(r => r.signed), unsigned = read.length - signed.length;
  // A report read from its page names no venue: it came through this venue's own label, so it is this venue's.
  const page = signed.filter(r => r.line && r.line.page).length;
  for (const r of signed) if (r.line && r.line.page) r.line = { ...r.line, venue };
  const { days, sender, n } = pickDays(signed, venue, prev && prev.sender || '');
  const last = { mails: read.length, unsigned, page, ...n, days: Object.keys(days).length };
  await ref.set({ v: 1, okAt: clock, triedAt: clock, failedAt: 0, sender, days: mergeDays(kept, days, today), last });
  return { ok: true, ...last };
}

const main = process.argv[1] && import.meta.url === new URL('file://' + process.argv[1]).href;
if (main) {
  const pin = process.env.KITCHEN_PIN || '';
  if (!/^\d{4}$/.test(pin)) throw new Error('Missing kitchen configuration');
  const V = createRequire(import.meta.url)('./venues.cjs');
  const venue = V.venueById(process.env.VENUE || '');
  if (!venue.kbsnap) { console.log('This venue has no KBSnap mailbox.'); process.exit(0); }
  if (process.env.FIRESTORE_EMULATOR_HOST) initializeApp({ projectId: process.env.GCLOUD_PROJECT || 'demo-test' });
  else { const sa = JSON.parse(process.env.FIREBASE_SA || '{}'); initializeApp({ credential: cert(sa), projectId: sa.project_id }); }
  const K = getFirestore().collection('kitchens').doc(pin);
  try {
    const r = await readKbsnap(K, venue.kbsnap, venue.id);
    if (r.ok) console.log('KBSnap reports: ' + r.mails + ' emails, ' + r.read + ' read for ' + r.days + ' days (' + (r.page || 0) + ' from the page, no data line); left out: ' +
      r.unsigned + ' not signed, ' + r.noLine + ' no data line, ' + r.badService + ' services unreadable, ' + r.noVenue + ' no venue, ' + r.otherVenue + ' another venue, ' + r.otherSender + ' another sender.');
    else { console.log('KBSnap mailbox not read. The days already kept stay.'); process.exitCode = 1; }
  } catch {
    console.error('KBSnap read failed. The days already kept stay.'); process.exitCode = 1;
  }
  // Each cook's line from the covers (docs/cover-stats-options/brief.md, Chosen). Counts only in the log: it is public.
  try {
    const c = await writeLines(K);
    console.log(c.ok ? 'Cover lines: ' + (c.on ? c.people + ' people given a line' : 'not turned on yet') + ', ' + c.held + ' records held, ' + c.read + ' team days read.'
      : 'Cover lines left as they were: ' + c.why + '.');
  } catch {
    console.error('Cover lines failed. Last night\'s lines stay.'); process.exitCode = 1;
  }
}
