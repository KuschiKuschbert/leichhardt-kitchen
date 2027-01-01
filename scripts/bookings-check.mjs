// Check for scripts/bookings-core.mjs and scripts/bookings-read.mjs (booked covers, 2 Jan 2027, docs/booked-covers.md).
// Made-up reports only. The parts that write run on the Firestore emulator.
import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import assert from 'node:assert/strict';
import { deflateRawSync, crc32 } from 'node:zlib';
import { kindOf, unzipOne, csvRows, coversIn, readParts, readHours, dateHours, buildDays } from './bookings-core.mjs';
import { readBookings, slotOf } from './bookings-read.mjs';

// The real reports keep their sizes in the zip64 field; plain: an ordinary zip.
function zip(files, plain) {
  const a = [], c = []; let at = 0;
  for (const [name, text] of Object.entries(files)) {
    const d = Buffer.from(text), z = deflateRawSync(d), nm = Buffer.from(name), h = Buffer.alloc(30), e = Buffer.alloc(46);
    h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(8, 8); h.writeUInt32LE(crc32(d), 14); h.writeUInt32LE(z.length, 18); h.writeUInt32LE(d.length, 22); h.writeUInt16LE(nm.length, 26);
    e.writeUInt32LE(0x02014b50, 0); e.writeUInt16LE(8, 10); e.writeUInt32LE(crc32(d), 16); e.writeUInt32LE(z.length, 20); e.writeUInt32LE(d.length, 24); e.writeUInt16LE(nm.length, 28); e.writeUInt32LE(at, 42);
    const x = Buffer.alloc(plain ? 0 : 20);
    if (!plain) { x.writeUInt16LE(1, 0); x.writeUInt16LE(16, 2); x.writeBigUInt64LE(BigInt(d.length), 4); x.writeBigUInt64LE(BigInt(z.length), 12); e.writeUInt32LE(0xffffffff, 20); e.writeUInt32LE(0xffffffff, 24); e.writeUInt16LE(20, 30); }
    a.push(h, nm, z); c.push(e, nm, x); at += 30 + nm.length + z.length;
  }
  const cd = Buffer.concat(c), e = Buffer.alloc(22), n = Object.keys(files).length;
  e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(n, 8); e.writeUInt16LE(n, 10); e.writeUInt32LE(cd.length, 12); e.writeUInt32LE(at, 16);
  return Buffer.concat([...a, cd, e]);
}
const pic = (b, c) => `<table style='width: 100%'><tr><td style='width: 20%'>L</td><td style='width: 40%'><span><i class='svr-icon- svr-icon--book'></i>   </span>${b}</td><td style='width: 40%'><span>&nbsp;&nbsp;<i class='svr-icon- svr-icon--clients'></i>   </span>${c}</td></tr></table>`;
const partsCsv = days => 'Reservation - Local Date,Reservation - Local Day of Week,Covers Calendar Period,Hex - background,Hex Font,Event HTML\n' +
  Object.entries(days).reverse().flatMap(([d, [l, n]]) => [n && [d, '3. Dinner', n], l && [d, '2. Lunch', l]]).filter(Boolean).map(([d, p, c]) => `${d},Friday,${p},#fff,#000,"${pic(2, c)}"`).join('\n') + '\n';
const hoursCsv = h => ',Reservation Timeframe,Net Covers,Percent Change\n' + Object.entries(h).map(([t, n], i) => `${i + 1},${t},${n},${i ? '-5.0%' : ''}`).join('\n') + '\n';

assert.equal(kindOf('Bookings_day_parts_2027-03-05T0800.zip'), 'parts');
assert.equal(kindOf('Bookings_hours_tomorrow_2027-03-05T0800.zip'), 'tomorrow');
assert.equal(kindOf('Bookings hours today 2027-03-05T0800.zip'), 'today', 'spaces or underscores in the name');
assert.equal(kindOf('Covers_Calendar_2027-03-05T0755.zip'), '', 'the older report is not read');

const Z = zip({ 'a/spend.csv': 'x', 'a/covers_across_time.csv': 'one,"two, ""2"""\r\n' });
assert.deepEqual(csvRows(unzipOne(Z, 'covers_across_time.csv')), [['one', 'two, "2"']], 'one file out of the zip, quotes read');
assert.equal(unzipOne(zip({ 'covers_across_time.csv': 'x' }, true), 'covers_across_time.csv'), 'x', 'an ordinary zip reads too');
assert.throws(() => unzipOne(Z, 'other.csv'), /not in the zip/);
assert.throws(() => unzipOne(Z.subarray(0, Z.length - 30), 'covers_across_time.csv'), 'a zip cut short is refused');
{ const bad = Buffer.from(Z); bad[bad.indexOf('covers_across_time.csv') + 24] ^= 255; assert.throws(() => unzipOne(bad, 'covers_across_time.csv'), 'a damaged file is refused'); }
assert.throws(() => unzipOne(zip({ 'covers_across_time.csv': 'x'.repeat(1000001) }), 'covers_across_time.csv'), /zip entry/, 'a file too big is refused');

assert.equal(coversIn(pic(6, 41)), 41, 'the covers, never the bookings beside them');
assert.throws(() => coversIn(pic(6, '')), 'no number: refused');
assert.throws(() => coversIn(pic(6, '1.2')), 'not a whole number: refused');
assert.throws(() => coversIn("<td>6</td><td>41</td>"), 'no people icon: refused, never picked by place');
assert.deepEqual(readParts(partsCsv({ '2027-03-05': [20, 50], '2027-03-07': [0, 9] })), { '2027-03-07': { l: 0, d: 9, o: 0 }, '2027-03-05': { l: 20, d: 50, o: 0 } });
assert.equal(readParts(partsCsv({ '2027-03-05': [20, 50] }) + `2027-03-05,Friday,1. Breakfast,#fff,#000,"${pic(1, 6)}"\n`)['2027-03-05'].o, 6, 'another service is kept apart, so the total is not short');
assert.throws(() => readParts('a,b\n1,2\n'), /other columns/);
assert.throws(() => readParts(partsCsv({})), /no days/, 'an empty report never means nobody is booked');
assert.throws(() => readParts(partsCsv({ '2027-02-30': [1, 1] })), 'a day that is no day');
{ const one = partsCsv({ '2027-03-05': [20, 0] }); assert.throws(() => readParts(one + one.split('\n')[1] + '\n'), 'the same service twice'); }
assert.deepEqual(readHours(hoursCsv({ '19:45': 8, '19:00': 13, '15:45': 1, '16:00': 6 })), { l: { 15: 1 }, d: { 16: 6, 19: 21 } });
assert.throws(() => readHours(hoursCsv({ '25:00': 8 })));
assert.throws(() => readHours(hoursCsv({ '18:00': '' })), 'a missing count is refused');

// Which day the hours are for. 08:00 on Friday 5 March in Queensland is still Thursday 4 March in world time.
const T8 = Date.parse('2027-03-04T22:00:00Z'), T12 = Date.parse('2027-03-05T02:00:00Z');
const day = { '2027-03-04': [10, 30], '2027-03-05': [20, 50], '2027-03-06': [27, 80], '2027-03-07': [40, 20], '2027-03-14': [1, 1] };
const hrs = ([l, d]) => ({ '12:00': l, '18:00': d }), H = x => readHours(hoursCsv(hrs(x))), P = readParts(partsCsv(day));
const thu = H(day['2027-03-04']), fri = H(day['2027-03-05']), sat = H(day['2027-03-06']);
{ const r = dateHours(P, { today: thu, tomorrow: fri }, T8); assert.equal(r.how, 'utc'); assert.deepEqual(r.days['2027-03-05'], fri, '08:00, days in world time: Friday gets the tomorrow file'); }
{ const r = dateHours(P, { today: fri, tomorrow: sat }, T8); assert.equal(r.how, 'qld'); assert.deepEqual(r.days, { '2027-03-05': fri, '2027-03-06': sat }, '08:00, days in Queensland time'); }
{ const { '2027-03-04': x, ...later } = P, r = dateHours(later, { today: thu, tomorrow: fri }, T8); assert.equal(r.how, 'utc', 'yesterday not in the day report'); assert.deepEqual(Object.keys(r.days), ['2027-03-05']); }
{ const same = readParts(partsCsv({ '2027-03-04': [20, 50], '2027-03-05': [20, 50], '2027-03-06': [20, 50] })); assert.deepEqual(dateHours(same, { today: fri, tomorrow: fri }, T8), { how: 'unsure', days: {} }, 'equal totals on both days: never guessed'); }
assert.equal(dateHours(P, { today: H([20, 51]), tomorrow: sat }, T8).how, 'unsure', 'a booking between the reports before 10:00: hours left out');
assert.deepEqual(Object.keys(dateHours(P, { today: H([20, 51]), tomorrow: sat }, T12).days), ['2027-03-06'], 'after 10:00 each file stands alone');
assert.equal(dateHours(P, {}, T12).how, 'none');

{ const b = buildDays(P, { '2027-03-05': fri }, T12, { '2027-03-06': { l: 27, d: 80, h: sat, hAt: T12 - 7200000 }, '2027-03-07': { l: 9, d: 9, h: sat, hAt: T12 - 7200000 } }, '2027-03-05');
  assert.deepEqual(Object.keys(b).length, 9, 'today and the next eight');
  assert.deepEqual(b['2027-03-08'], { l: 0, d: 0 }, 'a day inside the report with no bookings');
  assert.equal(b['2027-03-06'].hAt, T12 - 7200000, 'the last send\'s hours stay while they still add up');
  assert.equal(b['2027-03-07'].h, undefined, 'hours that no longer add up go');
  assert.equal(buildDays(P, {}, T12 + 1, { '2027-03-06': { h: sat, hAt: T12 - 5 * 3600000 } }, '2027-03-05')['2027-03-06'].h, undefined, 'old hours go');
  const { '2027-03-14': x, ...short } = P; assert.deepEqual(Object.keys(buildDays(short, {}, T12, null, '2027-03-05')), ['2027-03-05', '2027-03-06', '2027-03-07'], 'past the report\'s last day: unknown, never none'); }

// The whole job
initializeApp({ projectId: process.env.GCLOUD_PROJECT || 'demo-test' });
const K = getFirestore().collection('kitchens').doc('0000'), ref = K.collection('summary').doc('bookings');
await ref.delete();
const FN = { parts: ['day_parts', 'covers_calendar_(vs_l5w).csv'], today: ['hours_today', 'covers_across_time.csv'], tomorrow: ['hours_tomorrow', 'covers_across_time.csv'] };
let id = 0;
function mail(kind, csv, at, o = {}) {
  const name = `Bookings_${FN[kind][0]}_2027-03-05T1200.zip`, z = zip({ ['d/' + FN[kind][1]]: csv, 'd/covers_(covers_with_spend).csv': 'SECRET' });
  const src = `Authentication-Results: mx.google.com; dkim=${o.dkim || 'pass'} header.i=@lookermail.com; dmarc=pass header.from=lookermail.com\r\nFrom: Looker <${o.from || 'noreply@lookermail.com'}>\r\nSubject: x\r\nMIME-Version: 1.0\r\nContent-Type: multipart/mixed; boundary=b\r\n\r\n--b\r\nContent-Type: text/plain\r\n\r\nx\r\n--b\r\nContent-Type: application/zip\r\nContent-Disposition: attachment; filename="${name}"\r\nContent-Transfer-Encoding: base64\r\n\r\n${z.toString('base64')}\r\n--b--\r\n`;
  return { id: ++id, at, names: [name], src: Buffer.from(src) };
}
let opened = 0, got = [];
const box = (...m) => async () => { opened++; return { list: m, source: async i => { got.push(i); return m.find(x => x.id === i).src; }, close: async () => {} }; };
const run = (clock, open, o) => readBookings(K, {}, { clock, open, ...o }), now = async () => (await ref.get()).data();
const M = 60000, pc = partsCsv(day), ht = hoursCsv(hrs(day['2027-03-05'])), hm = hoursCsv(hrs(day['2027-03-06']));
assert.equal(slotOf(T12 + 9 * M), T12 - 7200000); assert.equal(slotOf(T12 + 10 * M), T12);

// day parts first, the hours a few minutes later, then no more looking for this send
let r = await run(T12 + 10 * M, box(mail('parts', pc, T12 + M))), v = await now();
assert.deepEqual(r.kinds, [1, 0, 0], 'the log says which reports were there');
assert.ok(r.ok && v.at === T12 + M && v.tries === 1 && v.days['2027-03-05'].l === 20 && !v.days['2027-03-05'].h, 'totals show before the hours are in');
const A = [mail('parts', pc, T12 + M), mail('today', ht, T12 + 2 * M), mail('tomorrow', hm, T12 + 12 * M)];
r = await run(T12 + 20 * M, box(...A)); v = await now();
assert.deepEqual(v.days['2027-03-05'], { l: 20, d: 50, h: fri, hAt: T12 + M }, 'hours added'); assert.deepEqual(v.days['2027-03-06'].h, sat);
assert.ok(!v.days['2027-03-04'] && !JSON.stringify(v).includes('SECRET'), 'no day gone by, nothing from the other files');
opened = 0; assert.ok((await run(T12 + 30 * M, box(...A))).skipped && !opened, 'a send already read: the mailbox is not opened');
await run(T12 + 30 * M, box(...A), { force: true }); assert.equal(opened, 1, 'a run by hand looks again');

// the next send: a closed mailbox, then nothing, unsigned, another sender, broken: the last good numbers stay
const N = T12 + 7200000, good = (await now()).days, kept = async w => { const x = await now(); assert.deepEqual(x.days, good, w); assert.equal(x.at, T12 + M, w); assert.ok(x.failedAt, w); };
r = await run(N + 10 * M, async () => { throw new Error('secret words'); }); assert.ok(!r.ok && !JSON.stringify(r).includes('secret')); await kept('a closed mailbox');
r = await run(N + 20 * M, box(...A)); assert.ok(!r.ok && /not in yet/.test(r.why)); await kept('this send not in yet');
r = await run(N + 30 * M, box(...A, mail('parts', partsCsv({ '2027-03-05': [1, 1] }), N + M, { dkim: 'fail' }), mail('parts', partsCsv({ '2027-03-05': [1, 1] }), N + M, { from: 'a@example.com' }))); assert.equal(r.unsigned, 2); await kept('not signed, or not the reports\' sender');
r = await run(N + 40 * M, box(...A, mail('parts', pc.replace('svr-icon--clients', 'svr-icon--new'), N + M))); assert.equal(r.unread, 1); await kept('a report that changed');
opened = 0; assert.ok((await run(N + 50 * M, box(...A))).skipped && !opened, 'four looks at most');

// an older email never replaces a newer one, and only the newest of each is downloaded
const S = N + 7200000, B = [mail('parts', pc, S + M), mail('today', ht, S + M), mail('tomorrow', hm, S + M)];
got = []; await run(S + 10 * M, box(...B, ...A)); assert.deepEqual(got, B.map(m => m.id), 'three downloads, not the whole label');
await run(S + 7200000 + 10 * M, box(mail('parts', partsCsv({ '2027-03-05': [1, 1], '2027-03-14': [1, 1] }), S - 7200000))); assert.equal((await now()).days['2027-03-05'].d, 50);
// hours from another send are never paired with these day parts
const E = S + 4 * 7200000 / 2 + 7200000; r = await run(E + 10 * M, box(mail('parts', pc, E + M), ...B)); assert.equal(r.how, 'none');
// past midnight the day gone by leaves
const mid = Date.parse('2027-03-05T14:00:00Z'); r = await run(mid + 10 * M, box(mail('parts', pc, mid + M))); assert.equal(Object.keys((await now()).days)[0] && Object.keys((await now()).days).sort()[0], '2027-03-06');
await ref.delete();
console.log('Booked covers: all checks passed.');
process.exit(0);
