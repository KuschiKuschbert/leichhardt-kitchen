// Check for scripts/events-core.mjs and scripts/nightly-events.mjs (the hotel's events, 13 Dec 2026). Made-up pages
// only, in the shape of the hotel's: no real page text, no prices. The parts that write run on the Firestore emulator.
// Proves: weekly and dated lines, the year of a date (New Year, a weekday that does not fit), lines that name no day,
// times from the line or a single description time, public holidays, kinds, no $ ever kept, a skip list, links to
// this site's /events/ pages only; and the nightly read: a good night, one bad page keeps its last entries, a failed
// night keeps the last good days and says so, today's list kept by month. Ticketed shows (14 Dec 2026): the page's own
// search found, Queensland days and times from the show's start, the act line, other venues, cancelled shows and
// prices never kept, and a failed or suddenly empty search keeps last night's shows. The season (17 Dec 2026): every
// show from today on in its own list, the genre, cancelled and postponed shows kept there only, never in days, and a
// failed night or search keeps it.
import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import assert from 'node:assert/strict';
import { parseWhen, readPage, daysOf, buildDays, eventLinks, kindOf, qldDay, addDays, ticketSearch, ticketDays, actLine, genreOf, hadShows } from './events-core.mjs';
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

// Ticketed shows: made-up shows in the shape of the ticket search's answer
const tpage = '<div class="c-block-oztix__body"><script>var venueId = "Example Hotel"; var search = instantsearch({ indexName: \'prod_example_guide\', ' +
  'searchClient: algoliasearch(\'APPID01\', \'0123456789abcdef0123456789abcdef\'), numberLocale: \'en-US\' });</script></div>';
assert.deepEqual(ticketSearch(tpage), { app: 'APPID01', key: '0123456789abcdef0123456789abcdef', index: 'prod_example_guide', venues: ['Example Hotel'] }, 'the page names its search');
assert.equal(ticketSearch('<p>There are currently no events scheduled.</p>'), null, 'a page with no search: not read');
const show = (o = {}) => Object.assign({ EventId: 1001, EventName: 'The Example Band - Big Tour', Bands: ['The Example Band'], SpecialGuests: '',
  DateStartUnix: Date.UTC(2026, 11, 18, 9, 30) / 1000, Categories: ['Music', 'Rock'], IsCancelled: false, IsPostponed: false,
  Venue: { Name: 'Example Hotel', Locality: 'Exampletown' }, MinPrice: 45, PriceFrom: '$45.00', EventDescription: 'Tickets $45 at the door' }, o);
const tk = hits => ticketDays(hits, ['Example Hotel'], T, 21);
let td = tk([show()]);
assert.deepEqual(td.days['2026-12-18'], [{ id: 'oz-1001', n: 'The Example Band - Big Tour', t: '19:30', e: '', k: 'Concert', one: true, g: 'Rock' }], 'a show: its Queensland day and time, kind, one-off; no act said twice');
assert.equal(td.shows, 1);
assert.ok(!/\$|45|Tickets/.test(JSON.stringify(td)), 'no price or description kept');
td = tk([show({ DateStartUnix: Date.UTC(2026, 11, 18, 15, 0) / 1000 })]);
assert.deepEqual(Object.keys(td.days), ['2026-12-19'], 'a show at 01:00 in Queensland is on the Queensland day, not the day before in UTC');
assert.equal(td.days['2026-12-19'][0].t, '01:00');
td = tk([show({ EventName: 'Summer Party - Exampletown', Bands: ['DJ Example', 'The Second Act'], SpecialGuests: 'with special guests Small Act' })]);
assert.equal(td.days['2026-12-18'][0].n, 'Summer Party', 'the town is not part of the name');
assert.equal(td.days['2026-12-18'][0].a, 'with DJ Example, The Second Act and special guests Small Act', 'acts not in the name, then the support line');
assert.equal(tk([show({ EventName: 'BIG ACT | EXAMPLETOWN | THE EXAMPLE', Bands: ['Big Act'] })]).days['2026-12-18'][0].n, 'BIG ACT', 'the venue and town parts of a name are left out');
assert.equal(actLine('Solo Singer - Songbook', ['Solo Singer'], 'with A Guest (Old Band)'), 'with A Guest (Old Band)', 'support only when the act is in the name');
assert.equal(actLine('Tribute Show', ['Tribute'], '50th Anniversary Tour'), '', 'a support line without "with" is not an act');
assert.equal(actLine('Party', ['Act $20'], ''), '', 'a $ in the act: refused');
assert.equal(tk([show({ Categories: ['Comedy'], Bands: ['A Comic'], EventName: 'A Comic - Live' })]).days['2026-12-18'][0].k, 'Comedy', 'comedy from its category');
assert.deepEqual(tk([show({ Venue: { Name: 'Another Pub', Locality: 'Elsewhere' } })]), { days: {}, shows: 0, listed: 0, list: [] }, 'another venue\'s show: never kept');
td = tk([show({ IsCancelled: true }), show({ EventId: 1002, IsPostponed: true })]);
assert.deepEqual([td.shows, td.listed, td.days], [0, 2, {}], 'cancelled and postponed shows: never in the days, but counted as listed');
assert.deepEqual(td.list.map(x => [x.id, x.x]), [['oz-1001', 'c'], ['oz-1002', 'p']], 'the season keeps them, marked');
// the genre (17 Dec 2026): from the categories, the kind's own words left out, two at most
assert.equal(genreOf(['Music', 'Hip Hop', 'Rap', 'R&B']), 'Hip hop, rap', 'two genres, Music left out');
assert.equal(genreOf(['Comedy']), '', 'Comedy is the kind, not a genre');
assert.equal(genreOf(['Music', 'Rock $10', 'A very long category name here']), '', 'a $ or a long word: refused');
assert.equal(genreOf('Rock'), '', 'not a list: nothing');
assert.equal(genreOf(['Tribute', 'tribute', 'Rock']), 'Tribute, rock', 'a word said twice once');
// the season: every show from today on, whatever its date, by date and time; the days stay at the window
td = tk([show({ EventId: 1005, DateStartUnix: Date.UTC(2027, 5, 9, 10) / 1000, EventName: 'A Comic - Show', Categories: ['Comedy'], Bands: [] }),
  show({ EventId: 1004, DateStartUnix: Date.UTC(2027, 5, 9, 8) / 1000, EventName: 'A Comic - Show', Categories: ['Comedy'], Bands: [] }),
  show({ EventId: 1003, DateStartUnix: Date.UTC(2026, 11, 10, 9) / 1000 }), show()]);
assert.deepEqual(td.list.map(x => x.d + ' ' + x.t), ['2026-12-18 19:30', '2027-06-09 18:00', '2027-06-09 20:00'], 'the season: a past show left out, two sessions in time order');
assert.deepEqual(td.list[1], { id: 'oz-1004', d: '2027-06-09', t: '18:00', n: 'A Comic - Show', k: 'Comedy' }, 'a season entry: no genre or act when there is none');
assert.equal(td.list[0].g, 'Rock');
assert.equal(ticketDays(Array.from({ length: 70 }, (_, i) => show({ EventId: 2000 + i })), ['Example Hotel'], T, 21).list.length, 60, 'at most 60 shows kept');
assert.ok(hadShows({ shows: [{ id: 'oz-1', d: '2027-06-01', n: 'Far Show' }] }, T), 'a season with its next show months away still counts as shows to come');
assert.ok(!hadShows({ shows: [{ id: 'oz-1', d: '2027-06-01', n: 'Far Show', x: 'c' }] }, T), 'a cancelled one does not');
assert.deepEqual(tk([show({ EventName: 'Show $30' })]).days, {}, 'a $ in the name: refused');
td = tk([show({ DateStartUnix: Date.UTC(2027, 3, 1, 9) / 1000 })]);
assert.deepEqual([Object.keys(td.days).length, td.shows, td.list.length], [0, 1, 1], 'a show past the window is counted and in the season, not in the days');
const prevT = { days: { '2026-12-15': [{ id: 'oz-9', n: 'Old Show', t: '20:00', e: '', k: 'Concert', one: true, a: 'with Someone' }, { id: 'quiz', n: 'Quiz', t: '19:00', e: '', k: 'Trivia' }] } };
assert.deepEqual(buildDays({}, T, 7, prevT, [], null)['2026-12-15'].map(x => x.id), ['oz-9'], 'ticketed not read: last night\'s shows kept');
assert.equal(buildDays({}, T, 7, prevT, [], {})['2026-12-15'], undefined, 'ticketed read with no shows this week: none kept');
assert.equal(buildDays({}, T, 7, prevT, [])['2026-12-15'], undefined, 'no ticketed page: none carried');

// The nightly read, on the emulator
if (!process.env.FIRESTORE_EMULATOR_HOST) { console.log('Events: parser and ticketed shows checked. The nightly read needs the Firestore emulator.'); process.exit(0); }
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
  assert.ok(!('tixOkAt' in e) && !('tixFailedAt' in e), 'a venue with no ticketed page keeps no shows read time');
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

  // Ticketed shows, read with the stand-in search: a good night lists the act
  const tcfg = Object.assign({}, cfg, { ticketed: 'https://hotel.example/ticketed-events/' });
  const tsite = Object.assign({}, site, { 'https://hotel.example/ticketed-events/': tpage });
  const at2 = clock + 5 * 86400000, d2 = qldDay(at2);
  const big = show({ DateStartUnix: (at2 + 2 * 86400000) / 1000, SpecialGuests: 'with A Guest' });
  let asked = 0;
  const ask = hits => async s => { asked++; assert.equal(s.index, 'prod_example_guide'); if (hits instanceof Error) throw hits; return hits; };
  const r6 = await readEvents(K, tcfg, get(tsite), at2, ask([big]));
  assert.equal(r6.ok, true); assert.equal(r6.showsOk, true); assert.equal(r6.shows, 1);
  const sday = qldDay(at2 + 2 * 86400000);
  e = await rec();
  assert.deepEqual(e.days[sday].find(x => x.id === 'oz-1001'), { id: 'oz-1001', n: 'The Example Band - Big Tour', t: e.days[sday].find(x => x.id === 'oz-1001').t, e: '', k: 'Concert', one: true, a: 'with A Guest', g: 'Rock' }, 'the show and its act saved');
  assert.deepEqual(e.shows.map(x => [x.id, x.d]), [['oz-1001', sday]], 'the season saved');
  assert.ok(!/\$|Tickets/.test(JSON.stringify(e)), 'no price or description saved');
  assert.equal(e.tixOkAt, at2, 'the shows say when they were read'); assert.equal(e.tixFailedAt, 0);
  // the search fails: the What's On list is read, last night's show stays
  const r7 = await readEvents(K, tcfg, get(tsite), at2 + 3600000, ask(new Error('down')));
  assert.equal(r7.ok, true); assert.equal(r7.showsOk, false);
  assert.ok((await rec()).days[sday].some(x => x.id === 'oz-1001'), 'a failed search keeps last night\'s show');
  assert.deepEqual((await rec()).shows.map(x => x.id), ['oz-1001'], 'a failed search keeps last night\'s season');
  // ... and says so (17 Dec 2026): What's On was read now, the shows were last read the night before
  e = await rec();
  assert.equal(e.okAt, at2 + 3600000); assert.equal(e.failedAt, 0, 'What\'s On read: its own read time is now');
  assert.equal(e.tixOkAt, at2, 'a failed search keeps when the shows were last read'); assert.equal(e.tixFailedAt, at2 + 3600000, 'a failed search is marked');
  // the search answers no shows at all while last night had one to come: kept, never wiped
  const r8 = await readEvents(K, tcfg, get(tsite), at2 + 7200000, ask([]));
  assert.equal(r8.showsOk, false); assert.ok((await rec()).days[sday].some(x => x.id === 'oz-1001'), 'a suddenly empty search keeps last night\'s show');
  e = await rec();
  assert.equal(e.tixOkAt, at2); assert.equal(e.tixFailedAt, at2 + 7200000, 'a suddenly empty search is marked as not read');
  // the show is cancelled, another is still on: the cancelled one goes
  const r9 = await readEvents(K, tcfg, get(tsite), at2 + 10800000, ask([show({ DateStartUnix: big.DateStartUnix, IsCancelled: true }), show({ EventId: 1003, DateStartUnix: Date.UTC(2027, 5, 1, 9) / 1000 })]));
  assert.equal(r9.showsOk, true); assert.ok(!(await rec()).days[sday]?.some(x => x.id === 'oz-1001'), 'a cancelled show is taken off');
  e = await rec();
  assert.deepEqual(e.shows.map(x => [x.id, x.x || '']), [['oz-1001', 'c'], ['oz-1003', '']], 'the season keeps the cancelled show, marked');
  assert.equal(e.tixOkAt, at2 + 10800000); assert.equal(e.tixFailedAt, 0, 'a good search clears the mark');
  // What's On fails: the shows keep their own read time, never reset
  const r9b = await readEvents(K, tcfg, get({}), at2 + 12600000, ask([big]));
  assert.equal(r9b.ok, false); e = await rec();
  assert.equal(e.tixOkAt, at2 + 10800000, 'a failed night keeps when the shows were read'); assert.equal(e.tixFailedAt, 0);
  assert.deepEqual(e.shows.map(x => x.id), ['oz-1001', 'oz-1003'], 'a failed night keeps the season');
  // the only show still listed is cancelled: a good read (the show comes off), never a search that suddenly has none
  const r9c = await readEvents(K, tcfg, get(tsite), at2 + 13000000, ask([show({ DateStartUnix: big.DateStartUnix, IsCancelled: true })]));
  assert.equal(r9c.showsOk, true, 'a listing of cancelled shows only is a good read'); e = await rec();
  assert.deepEqual(e.shows.map(x => x.id + (x.x || '')), ['oz-1001c'], 'only the cancelled show left, marked');
  // the season's next show is months away, then the search suddenly answers none: the season stays
  await readEvents(K, tcfg, get(tsite), at2 + 13200000, ask([show({ EventId: 1003, DateStartUnix: Date.UTC(2027, 5, 1, 9) / 1000 })]));
  const r9d = await readEvents(K, tcfg, get(tsite), at2 + 13400000, ask([]));
  assert.equal(r9d.showsOk, false, 'a far-only season then nothing: not read'); e = await rec();
  assert.deepEqual(e.shows.map(x => x.id), ['oz-1003'], 'the far season kept'); assert.equal(e.tixFailedAt, at2 + 13400000);
  // a ticketed page on another site is never read
  asked = 0;
  const r10 = await readEvents(K, Object.assign({}, cfg, { ticketed: 'https://other.example/ticketed-events/' }), get(tsite), at2 + 14400000, ask([big]));
  assert.equal(asked, 0, 'another site: never asked'); assert.equal(r10.showsOk, false);
  assert.ok(d2);
  console.log('Events: parser, ticketed shows and nightly read checked.');
} finally {
  await db.recursiveDelete(K);
}
