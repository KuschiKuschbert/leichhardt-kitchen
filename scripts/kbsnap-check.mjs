// Check for scripts/kbsnap-core.mjs and scripts/nightly-kbsnap.mjs (KBSnap's cover numbers, 13 Dec 2026). Made-up
// reports only: no real counts, addresses or mailbox. The parts that write run on the Firestore emulator.
// Proves: the data line with meals or items, a missing or bad service kept as null, numbers past KBSnap's own limits
// refused, other versions and lines with no day refused; and the nightly read: the newest email per day, another venue,
// no venue, an unsigned or forged signature, another sender, no data line all counted and left out; a failed mailbox
// keeps the days already kept; days older than the keep are dropped; an older email never replaces a newer one.
import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import assert from 'node:assert/strict';
import { readService, readDataLine, pickDays, mergeDays, qldDay, addDays, KEEP_DAYS } from './kbsnap-core.mjs';
import { readKbsnap, senderHash, readMail } from './nightly-kbsnap.mjs';

const line = (o = {}) => '<!-- KBSnap data v1: pc=TESTPC1; venue=' + (o.venue ?? 'leichhardt') + '; day=' + (o.day || '2026-12-09') + '; ' +
  (o.lunch === null ? '' : 'lunch=' + (o.lunch || 'items 125, kitchen 9, foh 12, at 15:59') + '; ') +
  (o.dinner === null ? '' : 'dinner=' + (o.dinner || 'items 249, kitchen 14, foh 21, at 21:15') + '; ') + '-->';

// One service
assert.deepEqual(readService('items 125, kitchen 9, foh 12, at 15:59'), { i: 125, k: 9, f: 12, at: '15:59' }, 'items');
assert.deepEqual(readService('meals 125, kitchen 9, foh 12, at 15:59'), { i: 125, k: 9, f: 12, at: '15:59' }, 'meals, the older word');
assert.deepEqual(readService('Items 0, Kitchen 0, FOH 0, at 00:00'), { i: 0, k: 0, f: 0, at: '00:00' }, 'zero and any case');
assert.equal(readService('items 125, kitchen 241, foh 12, at 15:59'), null, 'kitchen past 240 minutes: refused');
// KBSnap adds ", counts differ" when front of house was still behind the kitchen at the picture (seen 13 Dec 2026):
// the kitchen's items and times are still read, so the service counts
assert.deepEqual(readService('meals 183, kitchen 9, foh 13, at 21:09, counts differ'), { i: 183, k: 9, f: 13, at: '21:09' }, 'counts differ: still read');
assert.equal(readService('meals 183, kitchen 9, foh 13, at 21:09, something new'), null, 'words we do not know: null, never guessed');
{ const r = readDataLine('<!-- KBSnap data v1: pc=JVLEI132; venue=leichhardt; day=2026-12-13; lunch=meals 152, kitchen 34, foh 42, at 15:59; dinner=meals 183, kitchen 9, foh 13, at 21:09, counts differ; -->');
  assert.deepEqual(r && r.dinner, { i: 183, k: 9, f: 13, at: '21:09' }, 'a real 13 Dec line: dinner read with counts differ'); }
assert.equal(readService('items 125, kitchen 9, foh 300, at 15:59'), null, 'front of house past 240 minutes: refused');
assert.equal(readService('items 5001, kitchen 9, foh 12, at 15:59'), null, 'items past 5000: refused');
assert.equal(readService('items 125, kitchen 9, foh 12, at 25:00'), null, 'a time that is no time: refused');
assert.equal(readService('items 125, kitchen 9, at 15:59'), null, 'a missing number: refused, never guessed');
assert.equal(readService('closed'), null, 'a closed service: null');
assert.equal(readService('items -3, kitchen 9, foh 12, at 15:59'), null, 'a negative number: refused');
assert.equal(readService(undefined), null, 'nothing: null');

// The data line
const L = readDataLine('<p>Report</p>' + line());
assert.deepEqual(L, { v: 1, day: '2026-12-09', pc: 'TESTPC1', venue: 'leichhardt', screen: '', lunch: { i: 125, k: 9, f: 12, at: '15:59' }, dinner: { i: 249, k: 14, f: 21, at: '21:15' }, bad: 0 }, 'a full line');
// KBSnap 2.12: the screen's name after the venue
assert.equal(readDataLine(line().replace('venue=leichhardt;', 'venue=leichhardt; screen=Kitchen ODM 1;')).screen, 'Kitchen ODM 1', 'the screen\'s name is read');
assert.equal(readDataLine(line().replace('venue=leichhardt;', 'venue=leichhardt; screen=<b>x</b>;')), null, 'a tag in the line ends it before the day: refused');
assert.equal(readDataLine(line().replace('venue=leichhardt;', 'venue=leichhardt; screen=a"b;')).screen, '', 'a name that is not plain words is dropped');
assert.equal(readDataLine(line().replace('venue=leichhardt;', 'venue=leichhardt; screen=' + 'a'.repeat(41) + ';')).screen, '', 'a name past 40 characters is dropped');
assert.equal(readDataLine(line({ lunch: 'items 125, kitchen 999, foh 12, at 15:59', dinner: 'plates 3' })).bad, 2, 'services named but not readable are counted');
assert.equal(readDataLine(line({ dinner: 'closed' })).bad, 0, 'a closed service is not counted as unreadable');
assert.equal(readDataLine(line({ lunch: null })).bad, 0, 'a service not named is not counted as unreadable');
assert.deepEqual(readDataLine(line({ lunch: null })).lunch, null, 'no lunch: null');
assert.deepEqual(readDataLine(line({ dinner: 'closed' })).dinner, null, 'dinner closed: null');
assert.equal(readDataLine(line({ venue: '' })).venue, '', 'no venue named');
assert.equal(readDataLine(line({ venue: 'Not A Venue!' })).venue, '', 'a venue that is no venue id');
assert.equal(readDataLine(line({ day: '9/12/2026' })), null, 'a day that is no day: the line is refused');
assert.equal(readDataLine(line().replace('v1:', 'v2:')), null, 'a later version: refused until the book knows it');
assert.equal(readDataLine('<p>No line here</p>'), null, 'no data line');
assert.equal(readDataLine(line().replace('pc=TESTPC1', 'pc=two words')).pc, '', 'a screen name that is not one word is dropped');
assert.equal(readDataLine(line() + line({ day: '2026-12-10' })).day, '2026-12-09', 'only the first line counts');
assert.equal(readDataLine(line().replace('day=2026-12-09;', 'day=2026-12-09; day=2026-12-01;')).day, '2026-12-09', 'a field named twice keeps the first');

// The clock
assert.equal(qldDay(Date.parse('2026-12-12T14:30:00Z')), '2026-12-13', 'Queensland is ten hours ahead');
assert.equal(addDays('2026-12-31', 1), '2027-01-01', 'a day past New Year');

// Picking days
const H = senderHash('reports@example.com'), Hx = senderHash('someone@example.org');
assert.equal(senderHash(' Reports@Example.com '), H, 'the sender hash ignores case and spaces');
assert.ok(!H.includes('@') && H.length === 32, 'the sender is kept as a hash, never an address');
const R = (o, at, from = H) => ({ line: readDataLine(line(o)), at, from });
const p = pickDays([R({ dinner: 'items 300, kitchen 15, foh 20, at 21:40' }, 3), R({}, 1), R({ day: '2026-12-10' }, 2), R({ venue: 'strand' }, 4),
  R({ venue: '' }, 5), { line: null, at: 6, from: H }, R({ day: '2026-12-11' }, 7, Hx)], 'leichhardt', '');
assert.deepEqual(Object.keys(p.days).sort(), ['2026-12-09', '2026-12-10'], 'this venue\'s days only');
assert.equal(p.days['2026-12-09'].d.i, 300, 'the newest email for a day wins, whatever order they came in');
assert.equal(p.sender, H, 'the first good report\'s sender is kept');
assert.deepEqual(p.n, { read: 3, noLine: 1, otherVenue: 1, noVenue: 1, otherSender: 1, badService: 0 }, 'everything left out is counted');
assert.equal(pickDays([R({}, 1, Hx)], 'leichhardt', H).n.otherSender, 1, 'a known sender: another address is refused');
assert.equal(p.days['2026-12-09'].two, undefined, 'one screen sent: no two');
// KBSnap 2.12: two screens at one venue sent the report the same day (same account, different PCs)
{ const S = (pc, screen, at, day) => ({ line: readDataLine(line({ day }).replace('pc=TESTPC1; venue=leichhardt;', 'pc=' + pc + '; venue=leichhardt;' + (screen ? ' screen=' + screen + ';' : ''))), at, from: H });
  const two = pickDays([S('ODMPC1', 'Kitchen ODM 1', 1), S('ODMPC2', 'Kitchen ODM 2', 2), S('ODMPC1', 'Kitchen ODM 1', 3), S('ODMPC1', '', 4, '2026-12-10'), S('odmpc1', '', 5, '2026-12-10')], 'leichhardt', '');
  assert.deepEqual(two.days['2026-12-09'].two, ['Kitchen ODM 1', 'Kitchen ODM 2'], 'two screens the same day: both named');
  assert.equal(two.days['2026-12-09'].pc, 'ODMPC1', 'the newest email still gives the day its numbers');
  assert.equal(two.days['2026-12-10'].two, undefined, 'a second copy from the same PC is the same screen');
  const old = pickDays([S('ODMPC1', '', 1), S('ODMPC2', '', 2)], 'leichhardt', '');
  assert.deepEqual(old.days['2026-12-09'].two, ['ODMPC1', 'ODMPC2'], 'before 2.12, no screen name: the PC names'); }

// Keeping days
const T = '2026-12-13';
const m = mergeDays({ '2025-01-01': { got: 1 }, '2026-12-09': { got: 5, x: 'kept' }, '2026-12-20': { got: 1 }, bad: {} }, { '2026-12-09': { got: 2, x: 'older' }, '2026-12-10': { got: 3 } }, T);
assert.deepEqual(Object.keys(m).sort(), ['2026-12-09', '2026-12-10'], 'days older than the keep, past today or not days are dropped');
assert.equal(m['2026-12-09'].x, 'kept', 'an older email never replaces a newer one');
assert.ok(mergeDays({ [addDays(T, -KEEP_DAYS)]: { got: 1 } }, {}, T)[addDays(T, -KEEP_DAYS)], 'the oldest kept day stays');

// Whole emails through the mail reader, as Gmail hands them over
const mail = (body, o = {}) => [
  ...(o.auth === null ? [] : ['Authentication-Results: ' + (o.auth || 'mx.google.com; dkim=pass header.i=@example.com; spf=pass; dmarc=pass header.from=example.com')]),
  'Authentication-Results: mx.google.com; dkim=pass header.i=@example.com; dmarc=pass header.from=example.com',
  'From: KBSnap <' + (o.from || 'reports@example.com') + '>', 'To: book@example.com', 'Subject: Daily Kitchen Cover Report',
  'Date: Wed, 09 Dec 2026 21:30:00 +1000', 'MIME-Version: 1.0', 'Content-Type: text/html; charset=utf-8', 'Content-Transfer-Encoding: quoted-printable', '',
  body.replace(/=/g, '=3D')
].join('\r\n');
const good = await readMail(mail('<p>Daily report</p>' + line()), 10);
assert.ok(good.signed && good.from === H && good.line.dinner.i === 249 && good.at === 10, 'a signed email is read, through quoted-printable');
assert.equal((await readMail(mail(line(), { auth: 'mx.google.com; dkim=fail; spf=softfail' }), 1)).signed, false, 'dkim failed: not signed');
assert.equal((await readMail(mail(line(), { auth: 'mx.google.com; dkim=pass header.i=@other.example; spf=pass; dmarc=fail header.from=example.com' }), 1)).signed, false,
  'signed by another domain with the From made up: dmarc failed, not signed');
assert.equal((await readMail(mail(line(), { auth: null }).replace('Authentication-Results: mx.google.com; dkim=pass header.i=@example.com; dmarc=pass', 'Authentication-Results: elsewhere.example; dkim=pass; dmarc=pass'), 1)).signed, false,
  'a signature line that is not Gmail\'s own: not signed');
assert.equal((await readMail(mail(line(), { auth: 'mx.google.com; dkim=none; spf=pass' }), 1)).signed, false, 'Gmail\'s top line says no signature, a forged one below it does not count');
assert.equal((await readMail('not an email at all', 1)).line, null, 'a broken email: no line, nothing guessed');

// The copy Gmail delivers to the book's mailbox (14 Dec 2026): Gmail rebuilds it, with a text part of its own and the page's
// HTML comments gone, so the data line never arrives. The numbers the page shows are read instead.
const sect = (name, day, at, i, k, f) => '<div style="margin-bottom:24px"><div style="font-size:16px;font-weight:bold">' + name + ' Cover</div><div><img src="cid:img1"></div>' +
  '<div><strong>Date:</strong> ' + day + ' &nbsp;|&nbsp; <strong>Time:</strong> ' + at + '</div><div>Read from the picture above by KBSnap:</div><table><tr>' +
  '<td><div>Items</div><div>' + i + '</div></td><td><div>Kitchen time</div><div>' + k + ' min</div></td><td><div>Front of house time</div><div>' + f + ' min</div></td></tr></table></div>';
const page = (o = {}) => '<html><body><h2>' + (o.title || 'Daily Kitchen Cover Report') + '</h2><p>Mon 14 Dec 2026. 293 items today (lunch 102, dinner 191).</p>' +
  '<table><tr><td>Mon 7</td><td>190 items (lunch 67, dinner 123)</td></tr></table>' +
  (o.lunch === false ? '' : sect('Lunch', o.lunchDay || '2026-12-14', '15:59', 102, 12, 15)) + sect('Dinner', '2026-12-14', '21:11', o.dinner || 191, 11, 16) +
  (o.comment ? '<!-- KBSnap data v1: pc=JVLEI132; venue=leichhardt; day=2026-12-14; lunch=meals 1, kitchen 1, foh 1, at 15:59; -->' : '') +
  '<p style="font-size:11px">KBSnap 2.10 on JVLEI132. ODM numbers reset: today 20:59 to 10:05.</p></body></html>';
const gmailCopy = (html, o = {}) => [
  'Authentication-Results: mx.google.com; dkim=pass header.i=@example.com; spf=pass; dmarc=pass header.from=example.com',
  'From: KBSnap <reports@example.com>', 'To: book@example.com', 'Subject: Daily Kitchen Cover Report', 'Date: Mon, 14 Dec 2026 21:11:29 +1000',
  'MIME-Version: 1.0', 'Content-Type: multipart/mixed; boundary="00001"', '',
  '--00001', 'Content-Type: multipart/related; boundary="00002"', '',
  '--00002', 'Content-Type: multipart/alternative; boundary="00003"', '',
  '--00003', 'Content-Type: text/plain; charset="UTF-8"', '', o.text || 'Daily Kitchen Cover Report', '',
  '--00003', 'Content-Type: text/html; charset="UTF-8"', 'Content-Transfer-Encoding: quoted-printable', '', html.replace(/=/g, '=3D').replace(/(.{70})/g, '$1=\r\n'), '',
  '--00003--', '--00002--', '--00001--', ''].join('\r\n');
{
  const g = await readMail(gmailCopy(page()), 5);
  assert.equal(readDataLine(page()), null, 'Gmail\'s copy has no data line (the old reader read nothing from it)');
  assert.ok(g.signed && g.line && g.line.page && g.line.day === '2026-12-14' && g.line.pc === 'JVLEI132' && g.line.venue === '', 'Gmail\'s copy: read from the page, no venue named');
  assert.deepEqual([g.line.lunch, g.line.dinner], [{ i: 102, k: 12, f: 15, at: '15:59' }, { i: 191, k: 11, f: 16, at: '21:11' }], 'both services from the page, not the week\'s table');
  assert.equal((await readMail(gmailCopy(page({ comment: true })), 5)).line.page, undefined, 'a data line, when there is one, wins over the page');
  assert.equal((await readMail(gmailCopy(page({ lunch: false })), 5)).line.lunch, null, 'a service not on the page is nothing, never guessed');
  assert.equal((await readMail(gmailCopy(page({ lunchDay: '2026-12-13' })), 5)).line, null, 'two services on different days: nothing');
  assert.equal((await readMail(gmailCopy(page({ title: 'KBSnap still running on JVLEI132' })), 5)).line, null, 'a KBSnap status email is never read as a report');
  assert.equal((await readMail(gmailCopy(page({ dinner: 99999 })), 5)).line.dinner, null, 'a number past the limits is left out');
  // KBSnap 2.11 and later: the data line as words, in the page or in the text part
  const vis = 'KBSnap data v1: pc=JVLEI132; venue=leichhardt; day=2026-12-14; lunch=meals 102, kitchen 12, foh 15, at 15:59; dinner=meals 191, kitchen 11, foh 16, at 21:11;';
  assert.equal(readDataLine('<p style="font-size:10px">' + vis + '</p><p>KBSnap 2.11</p>').dinner.i, 191, 'a data line as words on the page ends at its tag');
  const t = await readMail(gmailCopy('<p>Daily report</p>', { text: 'Daily report\r\n' + vis + '\r\nKBSnap 2.11 on JVLEI132' }), 5);
  assert.ok(t.line && !t.line.page && t.line.venue === 'leichhardt' && t.line.lunch.i === 102, 'a data line in the text part ends at its line');
}

// The nightly read, on the emulator
initializeApp({ projectId: 'demo-test' });
const K = getFirestore().collection('kitchens').doc('9999');
const ref = K.collection('kbsnap').doc('days');
const clock = Date.parse('2026-12-12T17:00:00Z');   // 03:00 on 13 Dec in Queensland
let asked = '';
const box = list => async (cfg, since) => { asked = since; return list; };
const r1 = await readKbsnap(K, { mailbox: 'book@example.com', label: 'KBSnap/leichhardt' }, 'leichhardt', box([
  { source: mail(line({ day: '2026-12-09' })), at: 100 },
  { source: mail(line({ day: '2026-12-09', dinner: 'items 260, kitchen 13, foh 19, at 21:50' })), at: 200 },
  { source: mail(line({ day: '2026-12-10' })), at: 300 },
  { source: mail(line({ day: '2026-12-11' }), { auth: 'mx.google.com; dkim=fail' }), at: 400 },
  { source: mail(line({ day: '2026-12-11', venue: 'strand' })), at: 500 },
  { source: mail('<p>No numbers</p>'), at: 600 },
  { source: mail(line({ day: '2026-12-08', lunch: 'items 12, kitchen 400, foh 1, at 15:50' })), at: 50 }
]), clock);
assert.equal(asked, '2026-12-05', 'it looks back 8 days');
assert.deepEqual(r1, { ok: true, mails: 7, unsigned: 1, page: 0, read: 4, noLine: 1, otherVenue: 1, noVenue: 0, otherSender: 0, badService: 1, days: 3 }, 'a good night: counts only');
let d = (await ref.get()).data();
assert.equal(d.days['2026-12-09'].d.i, 260, 'the newer email for the 9th is kept');
assert.equal(d.days['2026-12-09'].got, 200, 'with when it came');
assert.ok(d.days['2026-12-08'].l === null && d.days['2026-12-08'].d.i === 249, 'an unreadable lunch is kept as nothing, its dinner kept');
assert.ok(!d.days['2026-12-11'], 'an unsigned report and another venue\'s are never kept');
assert.equal(d.sender, H, 'the first sender is kept, as a hash');
assert.ok(d.okAt === clock && d.failedAt === 0, 'a good night says so');
assert.ok(!JSON.stringify(d).includes('@'), 'no email address in the record');

// The next night: a report from another sender is refused, the days already kept stay
const r2 = await readKbsnap(K, {}, 'leichhardt', box([
  { source: mail(line({ day: '2026-12-12' }), { from: 'someone@example.org' }), at: 700 },
  { source: mail(line({ day: '2026-12-13' })), at: 800 }
]), clock + 86400000);
assert.equal(r2.otherSender, 1, 'another sender: counted, left out');
d = (await ref.get()).data();
assert.deepEqual(Object.keys(d.days).sort(), ['2026-12-08', '2026-12-09', '2026-12-10', '2026-12-13'], 'last night\'s days stay, tonight\'s join them');

// A night the mailbox cannot be read
const r3 = await readKbsnap(K, {}, 'leichhardt', async () => { throw new Error('login'); }, clock + 2 * 86400000);
assert.deepEqual(r3, { ok: false, failed: 'the mailbox' }, 'a failed mailbox says so, with no detail');
d = (await ref.get()).data();
assert.ok(d.failedAt === clock + 2 * 86400000 && d.okAt === clock + 86400000, 'failedAt set, the last good read kept');
assert.equal(Object.keys(d.days).length, 4, 'a failed night never empties the days');
assert.equal(d.sender, H, 'and keeps the sender');

// A night of Gmail's copies: read from the page, and this venue's, as they came through its own label
{
  const r = await readKbsnap(K, {}, 'leichhardt', box([{ source: gmailCopy(page()), at: 900 }, { source: gmailCopy(page({ title: 'KBSnap problem on JVLEI132' })), at: 901 }]), clock + 3 * 86400000);
  assert.ok(r.ok && r.page === 1 && r.read === 1 && r.noLine === 1 && r.noVenue === 0, 'Gmail\'s copy is read from the page and counted as such; a status email is not a report');
  const dd = (await ref.get()).data();
  assert.ok(dd.days['2026-12-14'] && dd.days['2026-12-14'].d.i === 191 && dd.days['2026-12-14'].pc === 'JVLEI132', 'the page\'s numbers are kept for the day');
}

console.log('KBSnap reader check passed.');
process.exit(0);
