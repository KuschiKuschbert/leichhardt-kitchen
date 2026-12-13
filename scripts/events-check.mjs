// Check for scripts/events-core.mjs and scripts/nightly-events.mjs (the hotel's events, 13 Dec 2026). Made-up pages
// only, in the shape of the hotel's: no real page text, no prices. The parts that write run on the Firestore emulator.
// Proves: weekly and dated lines, the year of a date (New Year, a weekday that does not fit), lines that name no day,
// times from the line or a single description time, public holidays, kinds, no $ ever kept, a skip list, links to
// this site's /events/ pages only; and the nightly read: a good night, one bad page keeps its last entries, a failed
// night keeps the last good days and says so, today's list kept by month.
import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import assert from 'node:assert/strict';
import { parseWhen, readPage, daysOf, buildDays, eventLinks, kindOf, qldDay, addDays } from './events-core.mjs';
import { readEvents } from './nightly-events.mjs';

const T = '2026-12-13'; // a Sunday
const page = (name, when, o = {}) => '<html><body><h1 class="c-event-single__title u-h3">' + name + '</h1>' +
  '<div class="c-event-single__subtitle">' + when + '</div><div class="c-event-single__share">Share this event</div>' +
  '<div class="c-event-single__body"><div class="c-event-single__description"><p>' + (o.desc || 'Come along.') + '</p></div>' +
  (o.hol ? '<div class="c-event-single__holiday"><p>Please be aware that this offer is unavailable on public holidays.</p></div>' : '') +
  '<div class="c-event-single__actions"><a href="#">Book a table</a></div></div></body></html>';
const P = (name, when, o) => readPage(page(name, when, o));
const days = (name, when, o, n = 21, today = T) => Object.keys(daysOf('x', P(name, when, o), today, n));

// "when" lines
assert.deepEqual(parseWhen('Every Friday & Saturday | \'til late', T).every, [5, 6], 'two weekdays');
assert.deepEqual(parseWhen('Every Friday, Saturday & Sunday', T).every, [0, 5, 6], 'three weekdays');
assert.deepEqual(parseWhen('Every Wednesday, Available for Lunch & Dinner', T).every, [3], 'words after the weekday are not days');
assert.equal(parseWhen('Every Tuesday from 6.30pm', T).t, '18:30', 'a time in the line');
assert.deepEqual(parseWhen('Sunday 20th December | 8am - 10am', T), { every: [], one: ['2026-12-20'], from: '', to: '', t: '08:00', e: '10:00' }, 'a dated day with start and end');
assert.deepEqual(parseWhen('Thursday 31st December | From 4pm - 7pm', T).one, ['2026-12-31'], 'New Year\'s Eve');
assert.deepEqual(parseWhen('Friday 1st January | 12pm', T).one, ['2027-01-01'], 'a date past this year is next year, its weekday fitting');
assert.deepEqual(parseWhen('Saturday, 23rd January 2027', T).one, ['2027-01-23'], 'an explicit year');
assert.equal(parseWhen('Monday 23rd January 2027', T), null, 'a weekday that does not fit its year: dropped');
assert.equal(parseWhen('Wednesday 7th January', T), null, 'a weekday that fits no year near: dropped');
assert.equal(parseWhen('Starting 7th January...', T), null, 'a start on its own is never a day');
assert.equal(parseWhen('1 November - 31 December', T), null, 'a range with no weekday is never every day');
assert.equal(parseWhen('Exclusive Thursday Deals', T), null, 'a weekday without Every is not a repeat');
assert.equal(parseWhen('Everyday discounts', T), null, 'Everyday is not a day');
assert.equal(parseWhen('Check it out for the next shows', T), null, 'no day');
assert.equal(parseWhen('Every Thursday | $25', T), null, 'a $ in the line: refused');
assert.equal(parseWhen('12am', T), null, 'a time alone is no day');
const bounded = parseWhen('Every Sunday | 1 November - 20 December', T);
assert.deepEqual([bounded.from, bounded.to], ['2026-11-01', '2026-12-20'], 'a range bounds a weekly event');
const over = parseWhen('Every Friday | 1 December - 31 January', T);
assert.deepEqual([over.from, over.to], ['2026-12-01', '2027-01-31'], 'a range over New Year');
assert.equal(parseWhen('Every Wednesday | Starting 7th January', T).from, '2027-01-07', 'a start without a year: the nearest');
assert.equal(parseWhen('Every Wednesday | Starting Monday 7th January', T), null, 'a start whose weekday fits no year near: never a guess');

// times and holidays
assert.deepEqual(days('Live Night', 'Every Friday & Saturday', { hol: true, desc: 'Bands from 9pm' }, 21), ['2026-12-18', '2026-12-19', '2027-01-02'], 'holidays skipped: Boxing Day and New Year\'s Day');
assert.deepEqual(days('Live Night', 'Every Friday & Saturday', {}, 21), ['2026-12-18', '2026-12-19', '2026-12-25', '2026-12-26', '2027-01-01', '2027-01-02'], 'no holiday note: every week');
assert.deepEqual(days('Parmi Night', 'Every Thursday', { hol: true }, 14), ['2026-12-17', '2026-12-24'], 'Christmas Eve is a part day and stays');
assert.deepEqual(days('Christmas Lunch', 'Friday, 25th December', { hol: true }), ['2026-12-25'], 'a dated event on a holiday stays');
const one = d => Object.values(daysOf('x', P('Live Night', 'Every Friday', { desc: d }), T, 7))[0];
assert.equal(one('Bands from 9pm, late').t, '21:00', 'one description time is the start');
assert.equal(one('Fridays from 5pm, Sundays from 3pm').t, '', 'two description times: no time, never a guess');
assert.equal(Object.values(daysOf('x', P('Lunch', 'Every Friday from 12pm', { desc: 'Doors 5pm' }), T, 7))[0].t, '12:00', 'the line wins over the description');
assert.deepEqual(days('Roast', 'Every Sunday', {}, 7, '2026-12-14'), ['2026-12-20'], 'from today on, not before');
assert.deepEqual(days('Santa', 'Sunday 20th December', {}, 8), ['2026-12-20'], 'inside the window');
assert.deepEqual(days('Santa', 'Sunday 20th December', {}, 7), [], 'past the window: not yet');

// kinds
assert.equal(kindOf('Boot Scootin’ Bingo'), 'Bingo');
assert.equal(kindOf('Honky Tonk Trivia Tuesday'), 'Trivia');
assert.equal(kindOf('Breakfast with Santa'), 'Family', 'Santa before breakfast');
assert.equal(kindOf('Wild Wing Wednesdays'), 'Food special');
assert.equal(kindOf('Leichhardt Live'), 'Live music');
assert.equal(kindOf('Super Bowl LXI'), 'Sport');
assert.equal(kindOf('New Year’s Eve'), '', 'no match: Kind to come');

// pages: names, dollars, em dashes, nothing else kept
const p = P('Parmi &amp; Pint', 'Every Thursday', { desc: 'Parmi and a pint for $25 from 5pm' });
assert.deepEqual(Object.keys(p).sort(), ['descTimes', 'holidays', 'name', 'when'], 'only name, when, holidays and times are read');
assert.equal(p.name, 'Parmi & Pint', 'entities read');
const kept = Object.values(daysOf('parmi', p, T, 7))[0];
assert.deepEqual(Object.keys(kept).sort(), ['e', 'id', 'k', 'n', 't'], 'an entry is id, name, times and kind');
assert.ok(!JSON.stringify(kept).includes('$'), 'no price kept');
assert.deepEqual(daysOf('x', P('$25 Parmi', 'Every Thursday'), T, 7), {}, 'a $ in the name: refused');
assert.equal(P('Live — Night', 'Every Friday').name, 'Live – Night', 'no em dash kept');
assert.equal(readPage('<h1>Not an event page</h1>'), null, 'a page without the event title and line: not read');
assert.equal(qldDay(Date.UTC(2026, 11, 13, 17, 30)), '2026-12-14', 'the 03:30 run is the next Queensland day');
assert.equal(addDays('2026-12-31', 1), '2027-01-01');

// links: this site's /events/ pages only, once each, in page order
const list = '<a href="https://hotel.example/events/live-night/">A</a><a href="/events/parmi/">B</a>' +
  '<a href="https://hotel.example/events/live-night/">again</a><a href="https://hotel.example/ticketed-events/">T</a>' +
  '<a href="https://other.example/events/elsewhere/">X</a><a href="http://hotel.example/events/plain/">H</a>';
assert.deepEqual(eventLinks(list, 'https://hotel.example/whats-on/'), ['live-night', 'parmi'], 'own /events/ pages only');

// days put together: sorted by time, skip list, a missing page keeps its last good entries
const prev = { days: { '2026-12-12': [{ id: 'gone', n: 'Old', t: '', e: '', k: '' }], '2026-12-15': [{ id: 'quiz', n: 'Quiz', t: '19:00', e: '', k: 'Trivia' }] } };
const built = buildDays({ live: P('Live', 'Every Tuesday'), early: P('Breakfast special', 'Every Tuesday | 7am'), quiz: null, app: P('The App', 'Every Tuesday') }, T, 7, prev, ['app']);
assert.deepEqual(built['2026-12-15'].map(x => x.id), ['early', 'quiz', 'live'], 'by time, no time last; a missing page kept; skipped page left out');
assert.equal(built['2026-12-12'], undefined, 'past days never carried');

// The nightly read, on the emulator
if (!process.env.FIRESTORE_EMULATOR_HOST) { console.log('Events: parser checked. The nightly read needs the Firestore emulator.'); process.exit(0); }
const app = initializeApp({ projectId: 'demo-test' }, 'events-check');
const db = getFirestore(app), K = db.collection('kitchens').doc('434343');
const cfg = { page: 'https://hotel.example/whats-on/', skip: ['app'] };
const site = {
  'https://hotel.example/whats-on/': '<a href="/events/live/">L</a><a href="/events/santa/">S</a><a href="/events/app/">A</a>',
  'https://hotel.example/events/live/': page('Live Night', 'Every Friday & Saturday', { hol: true, desc: 'from 9pm' }),
  'https://hotel.example/events/santa/': page('Breakfast with Santa', 'Sunday 20th December | 8am - 10am'),
  'https://hotel.example/events/app/': page('The App', 'Every Friday'),
};
const clock = Date.UTC(2026, 11, 12, 17, 5); // 03:05 on Sun 13 Dec in Queensland
const get = s => async u => { if (!(u in s)) throw new Error('404'); return s[u]; };
const rec = async () => (await K.collection('summary').doc('events').get()).data();
try {
  const r1 = await readEvents(K, cfg, get(site), clock);
  assert.equal(r1.ok, true, 'a good night');
  let e = await rec();
  assert.equal(e.from, T); assert.equal(e.okAt, clock); assert.equal(e.failedAt, 0);
  assert.deepEqual(e.days['2026-12-18'], [{ id: 'live', n: 'Live Night', t: '21:00', e: '', k: 'Live music' }], 'Friday live music');
  assert.equal(e.days['2026-12-20'][0].n, 'Breakfast with Santa');
  assert.equal(e.days['2026-12-20'][0].one, true, 'a dated event is marked one-off');
  assert.equal(e.days['2026-12-26'], undefined, 'Boxing Day skipped');
  assert.ok(!JSON.stringify(e).includes('The App'), 'the skip list is never read or kept');
  const month = (await K.collection('summary').doc('events-2026-12').get()).data();
  assert.deepEqual(Object.keys(month.days), ['2026-12-13'], 'today kept by month');

  // one page fails: its last good entries stay, the rest is read
  const r2 = await readEvents(K, cfg, get(Object.assign({}, site, { 'https://hotel.example/events/live/': undefined })), clock + 86400000);
  assert.equal(r2.ok, true); assert.equal(r2.missed, 1, 'one page missed');
  e = await rec();
  assert.equal(e.days['2026-12-18'][0].id, 'live', 'its entries kept from last night');
  assert.equal(e.from, '2026-12-14');

  // What's On fails: the last good days stay, failedAt set, okAt kept, past days dropped
  const r3 = await readEvents(K, cfg, get({}), clock + 2 * 86400000);
  assert.equal(r3.ok, false, 'a failed night');
  e = await rec();
  assert.equal(e.failedAt, clock + 2 * 86400000); assert.equal(e.okAt, clock + 86400000, 'the last good read kept');
  assert.equal(e.days['2026-12-18'][0].id, 'live', 'the last good days stay');
  assert.equal(e.days['2026-12-14'], undefined, 'a day already past is gone');

  // What's On links to nothing: a failed night, never an empty list
  const r4 = await readEvents(K, cfg, get({ 'https://hotel.example/whats-on/': '<p>Down for maintenance</p>' }), clock + 3 * 86400000);
  assert.equal(r4.ok, false); assert.ok(Object.keys((await rec()).days).length > 0, 'not emptied');

  // most pages unreadable: a failed night
  const broken = Object.assign({}, site, { 'https://hotel.example/events/live/': '<p>new look</p>', 'https://hotel.example/events/santa/': '<p>new look</p>' });
  const r5 = await readEvents(K, cfg, get(broken), clock + 4 * 86400000);
  assert.equal(r5.ok, false, 'a site redesign is a failed read');
  console.log('Events: parser and nightly read checked.');
} finally {
  await db.recursiveDelete(K);
}
