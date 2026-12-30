// js/roster-import.js reads the Humanforce roster CSV (14 Nov 2026, docs/roster-import-options/brief.md). Pure node,
// no browser. Every roster here is built below from made-up people, made-up costs and the report's real layout.
const X = require('../js/roster-import.js');
const R = [], ok = (c, m) => R.push((c ? 'PASS ' : 'FAIL ') + m);

// ---- a synthetic Weekly Department Roster Report (tests/roster-fixture.js), week of Monday 16 November 2026 ----
const { APP, buildApp, build, DAYS, PEOPLE, dayTotals, mins } = require('./roster-fixture.js');
const good = X.read(build());
const shiftsOf = (r, name) => (r.people.find(p => p.name === name) || { shifts: [] }).shifts;

// ---- reading a good file ----
ok(good.ok, 'reads the synthetic roster (' + (good.why || '') + ')');
ok(good.ok && good.people.length === 5 && good.people.reduce((a, p) => a + p.shifts.length, 0) === 23, 'five people and 23 shifts');
ok(good.ok && good.week.from === '2026-11-16' && good.week.to === '2026-11-22' && good.week.days.length === 7 && good.week.days[3] === '2026-11-19', 'the week runs Monday 16 to Sunday 22 November');
// Humanforce can omit leading zeros in the range while keeping the seven column labels padded.
for (const [monday, range] of [
  ['2026-11-30', '30/11/2026 - 6/12/2026'],
  ['2026-03-02', '2/3/2026 - 8/3/2026'],
  ['2026-12-28', '28/12/2026 - 3/1/2027']
]) {
  const csv = build({ monday });
  const padded = X.read(csv);
  const unpadded = X.read(csv.replace(/Dates: [^,]+/g, 'Dates: ' + range));
  ok(padded.ok && unpadded.ok && JSON.stringify(unpadded) === JSON.stringify(padded), 'the range ' + range + ' gives the same dates and shifts as the padded range');
}
ok(good.ok && JSON.stringify(shiftsOf(good, 'Sam Lee')) === JSON.stringify([{ day: '2026-11-16', from: 660, to: 930 }, { day: '2026-11-17', from: 600, to: 1290 }, { day: '2026-11-18', from: 600, to: 1290 }, { day: '2026-11-19', from: 660, to: 1290 }, { day: '2026-11-22', from: 600, to: 1320 }]), 'each shift lands on its day: Monday is the one day whose time comes first in its four cells');
ok(good.ok && shiftsOf(good, 'Ann Moss')[0].day === '2026-11-16' && shiftsOf(good, 'Ann Moss')[0].from === mins('16:00'), 'a Monday shift reads from the Monday group');
ok(good.ok && JSON.stringify(good.people.find(p => p.name === 'Mary Jo Kahale')).includes('"given":"Mary"') && good.people.find(p => p.name === 'Mary Jo Kahale').family === 'Kahale', 'the given name is the first word, the family name the last');
// wages, roles and hours never come out
const out = JSON.stringify(good);
ok(good.ok && !/\$|1,234|111\.11|1,0\d0/.test(out), 'no wage cost comes out of the reader');
ok(good.ok && !/Chef|Commi|Demi|Partie|38\.00|40\.00|Hours|Costs/.test(out.replace(/"(name|given|family)":"[^"]*"/g, '')), 'no award role or hours come out either');
ok(JSON.stringify(X.cells('a,"$1,234.50",b\r\n')) === JSON.stringify([['a', '', 'b']]), 'cells: a quoted money value with a comma is one cell, wiped as it is read');
ok(JSON.stringify(X.cells('"a ""b""",c\n')) === JSON.stringify([['a "b"', 'c']]), 'cells: doubled quotes inside a quoted cell');
ok(JSON.stringify(X.cells('x,(-$5.00),$0\n')) === JSON.stringify([['x', '', '']]), 'cells: negative and zero money values are wiped too');
ok(X.read(build({ lf: true })).ok && X.read('﻿' + build()).ok && X.read(build({ tail: false })).ok, 'LF line ends, a byte order mark and no last line end all read');
ok(X.read(build({ people: [['Ana "Ace" Cruz', 'Demi Chef L5', { 1: '10:00-15:00' }], ['Lee, Jo', 'Demi Chef L5', { 2: '17:00-22:00' }]] })).ok, 'quotes and commas inside a name keep the columns in place');

// ---- fails closed: nothing comes out ----
const refused = (o, why, label) => { const r = X.read(typeof o === 'string' ? o : build(o)); ok(!r.ok && !r.people && why.test(r.why || ''), 'refused: ' + label + ' ("' + (r.why || 'read it') + '")'); };
refused('', /empty/, 'an empty file');
refused('just some words', /not the Weekly Department Roster Report|no people/, 'a file that is not the report');
refused(build().replace('titleTextBox', 'titleBox'), /changed its layout/, 'a renamed column on line 1');
refused({ loc: 'Another Venue' }, /not for Leichhardt Hotel/, 'another venue');
refused({ dep: 'Bar' }, /Food department/, 'another department');
refused(build().replace(/Dates: [^,]+/g, 'Dates: 31/2/2026 - 8/3/2026'), /week/, 'an impossible date in an unpadded range');
refused(build().replace(/Dates: [^,]+/g, 'Dates: 2/3/26 - 8/3/26'), /week/, 'a range with two-digit years');
refused(build().replace(/Dates: 16\/11\/2026 - 22\/11\/2026/g, 'Dates: 17/11/2026 - 23/11/2026'), /Monday to Sunday/, 'a week that does not start on Monday');
refused({ labels: ['Mon 16/11/2026', 'Tue 17/11/2026', 'Wed 18/11/2026', 'Fri 20/11/2026', 'Thu 19/11/2026', 'Sat 21/11/2026', 'Sun 22/11/2026'] }, /do not line up/, 'day labels out of step with the dates');
refused({ rename: { '1:2': DAYS[0][0] } }, /out of day order/, 'two shifts in one row under the same day\'s column names');
refused({ rename: { '0:3': DAYS[1][0] }, totals: dayTotals(PEOPLE) }, /do not add up.*slipped/, 'a shift whose column names say another valid day: caught by the day totals (council finding, 14 Nov 2026)');
refused({ totals: ['48.00', '', '40.00', '40.00', '40.00', '40.00', '40.00'] }, /total hours/, 'a day without its total hours');
ok(X.read(build({ totals: Array(7).fill('0.00') })).ok, 'day totals below the shifts (breaks taken off) read fine');
refused({ rename: { '2:1': ['textBox90', 'textBox91', 'textBox92', 'textBox93'] } }, /does not name/, 'a shift under column names the report does not use (a changed export)');
refused({ extraNames: ['textBox45', 'textBox46', 'textBox47', 'textBox44'] }, /Line 1 does not match/, 'line 1 with names left over after the last row');
refused(build().split('\r\n').map((l, i) => i === 1 ? l.split(',').slice(0, -4).join(',') : l).join('\r\n'), /Line \d|Line 1/, 'a row missing its last shift, so the days slip');
refused({ edit: (r, n) => n === 1 ? r.concat(['', '', '']) : r }, /Line 3 is not laid out/, 'a row with a broken shift group');
refused({ people: [['Jo Pike', 'Demi Chef L5', { 2: '10:00-15:00' }]], edit: r => { r[r.length - 4] = '17:00-22:00'; return r; } }, /more than one time/, 'two times on one day (a split shift laid out differently)');
refused({ people: [['Jo Pike', 'Demi Chef L5', { 2: '21:00-10:00' }]] }, /ends before it starts/, 'a finish before the start that is not the next morning (a typo)');
refused({ people: [['Jo Pike', 'Demi Chef L5', { 2: '17:00-06:15' }]] }, /ends before it starts/, 'a late close past 06:00 the next morning');
refused({ people: [['Jo Pike', 'Demi Chef L5', { 2: '10:00-10:00' }]] }, /ends before it starts/, 'a shift that ends when it starts');
refused({ people: [['Jo Pike', 'Demi Chef L5', { 2: '10:00 to 15:00' }]], totals: Array(7).fill('0.00') }, /without a start and finish/, 'a time written another way');
refused({ people: [['Jo Pike', 'Demi Chef L5', { 2: '25:00-26:00' }]], totals: Array(7).fill('0.00') }, /without a start and finish/, 'an hour that does not exist');
refused({ people: [['Jo Pike', 'Demi Chef L5', { 1: '10:00-15:00' }], ['Ann Moss', 'Demi Chef L5', { 2: '10:00-15:00' }], ['jo  pike', 'Demi Chef L5', { 2: '10:00-15:00' }]] }, /repeats a person/, 'the same person twice, lines apart');

const KIT_PAY = [{ id: 'lunch', from: 600, to: 900 }];
// ---- a public holiday week (28 Dec 2026): a second line for a person, and holiday pay that is not a shift ----
const hol = { people: [['Jo Pike', 'Chef de Partie L6', { 0: '09:00-16:36', 1: '16:30-21:30', 4: '09:00-16:36' }], ['Ann Moss', 'Demi Chef L5', { 4: '10:00-15:00' }]],
  notWorked: { '0:0': 1, '0:4': 1 }, second: { 0: { 4: '10:30-22:15' } } };
const h = X.read(build(Object.assign({ totals: ['6.60', '4.00', '0.00', '0.00', '20.00', '0.00', '0.00'] }, hol)));
ok(h.ok, 'reads a person on two lines (' + (h.why || '') + ')');
ok(h.ok && h.people.length === 2 && shiftsOf(h, 'Jo Pike').map(s => s.day.slice(8) + ' ' + s.from + '-' + s.to).join(', ') === '17 990-1290, 20 630-1335', 'the second line\'s shift is on that Friday, and holiday pay that was not worked puts nobody on');
refused(Object.assign({ totals: Array(7).fill('0.00') }, hol, { notWorked: {} }), /second shift on a day/, 'two worked shifts for one person on one day');
refused(Object.assign({ totals: ['0.00', '0.00', '0.00', '0.00', '30.00', '0.00', '0.00'] }, hol), /do not add up/, 'a second line that still leaves the day short');
const pay = { people: [['Jo Pike', 'Demi Chef L5', { 4: '10:00-15:00' }]], notWorked: { '0:0': 1, '0:4': 1 }, totals: ['0.00', '0.00', '0.00', '0.00', '10.00', '0.00', '0.00'] };
const twice = build(Object.assign({ second: { 0: { 4: '10:00-15:00' } } }, pay, { notWorked: { '0:4': 1 } }));
refused(twice.replace(/Demi Chef L5/g, 'Public Holiday Not Worked'), /repeats a day and time/, 'holiday pay printed twice, which would hide a short day');
const same = X.read(twice);
ok(same.ok && shiftsOf(same, 'Jo Pike').length === 1, 'holiday pay and a worked shift at the same times: the worked one fills (' + (same.why || '') + ')');
const br = X.read(build({ people: [['Jo Pike', 'Cook', { 4: '10:00-15:00' }]], edit: r => { r[r.length - 3] = 'Break not worked'; return r; } }));
ok(br.ok && shiftsOf(br, 'Jo Pike').length === 1, 'words outside the role cell never drop a shift');
const only = X.read(build({ people: [['Bo Tran', 'Demi Chef L5', { 4: '09:00-16:36' }]], notWorked: { '0:4': 1 } }));
ok(only.ok && X.plan(only, [], KIT_PAY, []).unmatched.length === 0, 'someone with holiday pay only is not listed to be linked');
refused({ people: [['<b>Jo</b>', 'Demi Chef L5', { 1: '10:00-15:00' }]] }, /no name/, 'a name with markup in it');
refused({ edit: (r, n) => { if (n === 2) r[3] = 'Dates: 23/11/2026 - 29/11/2026'; return r; } }, /Line 4 is for a different week/, 'a line for another week');
refused('titleTextBox,"unfinished\r\n', /not a CSV file/, 'a quote that never closes');
refused(build() + 'x,'.repeat(10) + '\r\n', /not laid out|Line 1/, 'a stray line at the end');
const why = X.read({ toString() { return ''; } }); ok(!why.ok, 'refused: something that is not text');
ok(['Sam Kerr', 'Ann Moss', '$1,234.50', '111.11'].every(s => !String(X.read(build({ rename: { '1:2': DAYS[0][0] } })).why).includes(s)), 'a refusal names the line, never a name or a cost from it');

// ---- the kitchen's shifts a roster time touches (every one it overlaps) ----
const KIT = [{ id: 'lunch', name: 'Lunch', from: 600, to: 900 }, { id: 'adl', name: 'All day dining', from: 900, to: 1020 }, { id: 'dinner', name: 'Dinner', from: 1020, to: 1320 }, { id: 'old', name: 'Old', from: 300, to: 1400, off: true }];
const sv = t => X.services({ from: mins(t), to: mins(t.slice(6)) }, KIT).join(' ');
ok(sv('10:00-21:30') === 'lunch adl dinner', 'services: 10:00 to 21:30 is Lunch, All day dining and Dinner');
ok(sv('17:00-22:00') === 'dinner', 'services: 17:00 to 22:00 is Dinner only');
ok(sv('10:00-15:00') === 'lunch', 'services: 10:00 to 15:00 ends as All day dining starts, so Lunch only');
ok(sv('11:00-15:30') === 'lunch adl', 'services: 11:00 to 15:30 touches All day dining for 30 minutes, so it counts');
ok(sv('16:00-21:30') === 'adl dinner', 'services: 16:00 to 21:30 is All day dining and Dinner');
ok(sv('06:00-09:00') === '', 'services: a shift before every service touches none; a switched-off shift never counts');
ok(X.services({ from: 600, to: 900 }, [{ id: 'x', from: 'a', to: 900 }, null, { id: 'y', from: 900, to: 600 }]).length === 0, 'services: shifts without proper times are left out');
// a shift hidden on Today's team until someone is on it (head chef, 15 Nov 2026): the roster never fills it
const SMOKE = KIT.concat([{ id: 'smoker', name: 'Smoker', from: 360, to: 660, occ: true }]);
ok(X.services({ from: 600, to: 900 }, SMOKE).join(' ') === 'lunch', 'services: 10:00 to 15:00 overlaps a hidden Smoker 06:00 to 11:00, and is Lunch only');
ok(X.services({ from: 360, to: 600 }, SMOKE).length === 0, 'services: a roster time inside a hidden shift only touches nothing, so it is listed as idle, not filled');
ok(X.services({ from: 600, to: 900 }, KIT.concat([{ id: 'smoker', name: 'Smoker', from: 360, to: 660 }])).join(' ') === 'lunch smoker', 'services: the same Smoker not hidden still counts');

// ---- names: the given name, the family initial for two of the same, exactly one, never shared ----
const people = n => n.map(full => { const p = full.split(' '); return { name: full, given: p[0], family: p.length > 1 ? p[p.length - 1] : '', shifts: [] }; });
const ids = (roster, book) => X.match(people(roster), book.map((name, i) => ({ id: 'p' + i, name }))).map(m => m.id || m.why).join(' ');
ok(ids(['Ann Moss', 'Bo Tran'], ['Ann', 'Bo']) === 'p0 p1', 'names: one Ann and one Bo match by given name');
ok(ids(['Ann Moss'], ['ann ']) === 'p0', 'names: case and spaces do not matter');
ok(ids(['Sam Kerr', 'Sam Lee'], ['Sam K', 'Ann']) === 'p0 none', 'names: two Sams are looked for as Sam K and Sam L');
ok(ids(['Sam Kerr', 'Sam Lee'], ['Sam']) === 'none none', 'names: two Sams in the file never land on the book\'s one Sam (council finding, 14 Nov 2026)');
ok(ids(['Sam Kerr'], ['Sam K', 'Sam L']) === 'p0', 'names: one Sam in the file finds Sam K when the book has two Sams');
ok(ids(['Sam Kerr'], ['Sam', 'Sam K']) === 'many', 'names: more than one fits, so it is listed, not guessed');
ok(ids(['Sam Kerr', 'Sam Kim'], ['Sam K']) === 'shared shared', 'names: two people looking for the same book person are both listed');
ok(ids(['Mary Jo Kahale'], ['Mary Jo']) === 'none', 'names: a two-word given name is looked for by its first word only, and listed when the book has it otherwise');
const lf = X.match(people(['Sam Kerr', 'Sam Lee', 'Mary Jo Kahale']), []);
ok(lf.map(m => m.looksFor).join('|') === 'Sam K|Sam L|Mary', 'names: each listed person says the name the book looks for');

// ---- name links: a nickname in the book (head chef, 14 Nov 2026) ----
const lk = (roster, book, links) => X.match(people(roster), book.map((name, i) => ({ id: 'p' + i, name })), links).map(m => (m.id || m.why) + (m.linked ? '*' : '')).join(' ');
ok(lk(['Daniel Kuschmierz', 'Ann Moss'], ['Kuschi', 'Ann'], [{ name: 'Daniel Kuschmierz', id: 'p0' }]) === 'p0* p1', 'links: a linked roster name goes to the person in the book');
ok(lk(['daniel  kuschmierz'], ['Kuschi'], [{ name: 'Daniel Kuschmierz', id: 'p0' }]) === 'p0*', 'links: case and spaces do not matter');
ok(lk(['Sam Lee'], ['Sam'], [{ name: 'Samantha Kerr', id: 'p0' }]) === 'none', 'links: a book person with a link is never found by a given name (the book\'s Sam is Samantha Kerr, so Sam Lee is listed)');
ok(lk(['Daniel Kuschmierz'], ['Kuschi'], [{ name: 'Daniel Kuschmierz', id: 'gone' }]) === 'none', 'links: a link to someone no longer in the book is left out');
ok(lk(['Daniel Kuschmierz', 'Danny Kay'], ['Kuschi'], [{ name: 'Daniel Kuschmierz', id: 'p0' }, { name: 'Danny Kay', id: 'p0' }]) === 'shared shared', 'links: two roster names linked to one person are both listed, never guessed');
ok(lk(['Ann Moss'], ['Ann'], null) === 'p1'.replace('p1', 'p0'), 'links: no links still match by given name');

// ---- the plan for each day ----
const BOOK = [{ id: 'sk', name: 'Sam K' }, { id: 'ann', name: 'Ann' }, { id: 'bo', name: 'Bo' }];
const p = X.plan(good, BOOK, KIT);
ok(Object.keys(p.days).join(' ') === good.week.days.join(' '), 'plan: every day of the week has a list, even an empty one');
ok(JSON.stringify(p.days['2026-11-16'].map(x => x.id + ':' + x.sh)) === JSON.stringify(['ann:adl', 'ann:dinner', 'bo:lunch', 'bo:adl', 'bo:dinner']), 'plan: Monday has Ann on All day dining and Dinner, Bo on all three');
ok(p.days['2026-11-19'].filter(x => x.id === 'sk').map(x => x.sh).join(' ') === 'lunch adl dinner', 'plan: Sam Kerr is on Thursday as Sam K');
ok(p.unmatched.map(u => u.name + ':' + u.looksFor + ':' + u.shifts.length).join(' ') === 'Sam Lee:Sam L:5 Mary Jo Kahale:Mary:5', 'plan: unmatched people are listed with the name looked for and their shifts');
ok(!Object.values(p.days).some(l => l.some(x => !x.id)), 'plan: nobody unmatched is ever put on a day');
// each service gets its own part of the roster time (head chef, 16 Nov 2026), and day keeps the whole time to show once
const mon = p.days['2026-11-16'], part = (id, sh) => { const x = mon.find(e => e.id === id && e.sh === sh); return x ? [x.from, x.to, x.day[0], x.day[1]].join(',') : ''; };
ok(part('bo', 'lunch') === [mins('10:30'), 900, mins('10:30'), mins('22:00')].join(',') && part('bo', 'adl') === [900, 1020, mins('10:30'), mins('22:00')].join(',') && part('bo', 'dinner') === [1020, 1320, mins('10:30'), mins('22:00')].join(','), 'plan: Bo 10:30 to 22:00 is cut to Lunch 10:30 to 15:00, All day dining 15:00 to 17:00 and Dinner 17:00 to 22:00, each with the whole time as day');
ok(part('ann', 'adl') === [mins('16:00'), 1020, mins('16:00'), mins('21:30')].join(',') && part('ann', 'dinner') === [1020, mins('21:30'), mins('16:00'), mins('21:30')].join(','), 'plan: Ann 16:00 to 21:30 is All day dining 16:00 to 17:00 and Dinner 17:00 to 21:30');
ok(!Object.values(p.days).some(l => l.some(x => x.from >= x.to || x.from < KIT.find(k => k.id === x.sh).from || x.to > KIT.find(k => k.id === x.sh).to)), 'plan: no part runs outside its own service or is empty');
const linked = X.plan(good, BOOK.concat([{ id: 'mj', name: 'MJ' }]), KIT, [{ name: 'Mary Jo Kahale', id: 'mj' }]);
ok(linked.unmatched.map(u => u.name).join(',') === 'Sam Lee' && linked.days['2026-11-19'].some(x => x.id === 'mj' && x.sh === 'lunch'), 'plan: a linked nickname (Mary Jo Kahale as MJ) is filled on her days');
const early = X.plan(X.read(build({ people: [['Ann Moss', 'Demi Chef L5', { 1: '06:00-09:00' }]] })), BOOK, KIT);
ok(early.idle.length === 1 && early.days['2026-11-17'].length === 0, 'plan: a shift outside every service is kept aside in idle, not put on a service');

// ---- a late close: a shift that finishes after midnight (6 Dec 2026, a real roster had 10:00-00:30) ----
const LATE = [['Ann Moss', 'Chef de Partie L6', { 0: '16:00-21:30', 4: '10:00-00:30', 5: '11:00-00:30' }], ['Bo Tran', 'Demi Chef L5', { 4: '10:30-22:15', 6: '22:00-06:00' }]];
const late = X.read(build({ people: LATE }));
ok(late.ok, 'a late close reads (' + (late.why || '') + ')');
ok(late.ok && JSON.stringify(shiftsOf(late, 'Ann Moss')) === JSON.stringify([{ day: '2026-11-16', from: 960, to: 1290 }, { day: '2026-11-20', from: 600, to: 1470 }, { day: '2026-11-21', from: 660, to: 1470 }]), 'late close: 10:00 to 00:30 stays on Friday, its finish 1470 minutes after Friday\'s midnight');
ok(late.ok && JSON.stringify(shiftsOf(late, 'Bo Tran')[1]) === JSON.stringify({ day: '2026-11-22', from: 1320, to: 1800 }), 'late close: a finish at 06:00 the next morning still reads');
ok(X.read(build({ people: LATE, totals: ['5.50', '0.00', '0.00', '0.00', '26.25', '0.00', '0.00'] })).ok, 'late close: the day totals count the half hour after midnight (Friday 14.5 + 11.75 hours, no breaks, reads)');
refused({ people: LATE, totals: ['5.50', '0.00', '0.00', '0.00', '26.50', '0.00', '0.00'] }, /Fri do not add up/, 'late close: a Friday total above its shifts is still caught');
ok(X.services({ from: 600, to: 1470 }, KIT).join(' ') === 'lunch adl dinner', 'services: 10:00 to 00:30 is Lunch, All day dining and Dinner');
ok(X.services({ from: 1320, to: 1800 }, KIT).length === 0, 'services: 22:00 to 06:00 touches no service, so it is listed as idle');
const lp = late.ok ? X.plan(late, BOOK, KIT) : { days: { '2026-11-20': [], '2026-11-21': [] } }, fri = lp.days['2026-11-20'].filter(x => x.id === 'ann');
ok(fri.length === 3 && fri.map(x => x.sh + ':' + x.from + '-' + x.to).join(' ') === 'lunch:600-900 adl:900-1020 dinner:1020-1320' && fri.every(x => x.day[0] === 600 && x.day[1] === 1470), 'plan: the late close is cut to each service, Dinner stops at its own end, and day keeps 10:00 to 00:30');
ok(!lp.days['2026-11-21'].some(x => x.id === 'ann' && x.day[0] !== 660) && !Object.values(lp.days).some(l => l.some(x => x.to > 1320)), 'plan: no service part runs past its service, and nothing lands on the day after');

// ---- the roster app's own CSV (28 Dec 2026): the same week gives the same answer as the Humanforce report ----
const app = X.read(buildApp());
// since 31 Dec 2026 the roster app's file also says it knows its breaks (breaks: true); the rest is the same answer
const noBr = o => JSON.stringify(Object.assign({}, o, { breaks: undefined }));
ok(app.ok && noBr(app) === noBr(good) && app.breaks === true && good.breaks === undefined, 'roster app: the same week reads exactly as the Humanforce report does, and only it says it knows its breaks (' + (app.why || 'same') + ')');
ok(app.ok && noBr(X.plan(app, BOOK, KIT)) === noBr(X.plan(good, BOOK, KIT)), 'roster app: it fills the same people, services and days');
ok(app.ok && !/Chef|Commi|Demi|employee|paid|brk/.test(JSON.stringify(app)), 'roster app: no role, hours or id comes out, and a shift with its start written twice has no break');
ok(X.read('\uFEFF' + buildApp().replace(/\r\n/g, '\n')).ok && X.read(buildApp({ monday: '2026-12-28' })).week.to === '2027-01-03', 'roster app: a byte order mark, LF line ends and a week over New Year read');
ok(noBr(X.read(buildApp({ people: LATE }))) === noBr(late), 'roster app: a late close reads as the report\'s does');
const bad1 = (n, o) => ({ edit: (r, i) => i === n ? Object.assign({}, r, o) : r });
refused(buildApp({ head: APP.slice(0, 13) }), /does not say which week.*Save the week/, 'roster app: a file from before it had dates');
refused(buildApp({ head: APP.slice(0, 13).concat(['week_start', 'day', 'date', 'location', 'department']) }), /columns have changed/, 'roster app: columns in another order');
refused(buildApp({ head: APP.concat(['extra']) }), /columns have changed/, 'roster app: a new column');
refused(APP.join(',') + '\r\n', /no people/, 'roster app: no shifts');
refused(buildApp({ monday: '2026-11-17' }), /Monday to Sunday/, 'roster app: a week that does not start on Monday');
refused(buildApp().replace(/2026-11-16/g, '16/11/2026'), /which week/, 'roster app: dates rewritten by a spreadsheet');
refused(buildApp().replace(/2026-11-16/g, '2026-02-30'), /which week/, 'roster app: a date that does not exist');
refused(buildApp(bad1(2, { date: '2026-11-20' })), /Line 4 has a day that does not line up/, 'roster app: a date that is not its day number');
refused(buildApp(bad1(2, { day: 'Mon' })), /Line 4 has a day/, 'roster app: a day name that is not its date');
refused(buildApp(bad1(2, { week_start: '2026-11-23' })), /Line 4 has a day/, 'roster app: a line from another week');
refused(buildApp(bad1(1, { location: 'Another Venue' })), /Line 3 is not for Leichhardt Hotel/, 'roster app: another venue');
refused(buildApp(bad1(1, { department: 'Bar' })), /Line 3 is not for the Food department/, 'roster app: another department');
refused(buildApp(bad1(1, { start: '25:00' })), /without a start and finish/, 'roster app: an hour that does not exist');
refused(buildApp(bad1(1, { finish: '09:00' })), /ends before it starts/, 'roster app: a finish before the start');
refused(buildApp(bad1(1, { employee: '<b>Jo</b>' })), /no name the book can use/, 'roster app: a name with markup');
refused(buildApp(bad1(1, { day_idx: 3, date: '2026-11-19', day: 'Thu' })), /second shift/, 'roster app: two shifts for one person on one day');
refused(buildApp(bad1(4, { employee: 'Sam Kerr' })), /two people with the same name/, 'roster app: two ids with one name');
refused(buildApp(bad1(1, { employee: 'Someone Else' })), /two people with the same name, or one person with two names/, 'roster app: one id with two names');
refused(buildApp().replace(/,Food\r\n$/, '\r\n'), /not laid out/, 'roster app: a line cut short');

// ---- breaks from the file (31 Dec 2026, head chef: "humanforce break replaces the usual break pre-fill") ----
// the Humanforce roster extension writes the same columns: a byte order mark, CRLF, the break in meal_start and
// meal_end, both empty when the shift has none, and the rest columns always empty
const ext = o => '\uFEFF' + buildApp(Object.assign({ edit: (r, i) => Object.assign({}, r, { rest_start: '', rest_end: '', rest2_start: '', rest2_end: '' }, i === 0 ? { meal_start: '', meal_end: '' } : {}) }, o));
const MEAL = (full, d, t) => t === '11:00-15:30' ? '' : t.slice(0, 2) < '16' ? '14:00-14:30' : '18:15-19:00';
const withBr = X.read(ext({ meal: MEAL }));
ok(withBr.ok && withBr.breaks === true, 'breaks: the extension\'s file reads, byte order mark and CRLF and all (' + (withBr.why || 'read') + ')');
ok(withBr.ok && noBr(Object.assign({}, withBr, { people: withBr.people.map(p => Object.assign({}, p, { shifts: p.shifts.map(s => ({ day: s.day, from: s.from, to: s.to })) })) })) === noBr(good), 'breaks: the people, days and hours are the same as without them');
ok(withBr.ok && JSON.stringify(shiftsOf(withBr, 'Ann Moss').map(s => s.brk)) === JSON.stringify([[1095, 1140], [840, 870], [840, 870], [840, 870], [840, 870]]), 'breaks: each shift keeps its own break in minutes, 18:15 to 19:00 and 14:00 to 14:30');
ok(withBr.ok && shiftsOf(withBr, 'Sam Kerr')[0].brk === undefined && shiftsOf(withBr, 'Sam Lee')[0].brk === undefined && shiftsOf(withBr, 'Sam Kerr')[1].brk[0] === 840, 'breaks: empty meal cells, and a start written twice, are a shift with no break');
ok(withBr.ok && !/Chef|Commi|Demi|employee|paid/.test(JSON.stringify(withBr)), 'breaks: still no role, hours or id comes out');
const bp = withBr.ok ? X.plan(withBr, BOOK, KIT) : { days: {} }, annTue = (bp.days['2026-11-17'] || []).filter(x => x.id === 'ann');
ok(bp.breaks === true && X.plan(good, BOOK, KIT).breaks === false, 'plan: says whether the file knows its breaks; the Humanforce report does not');
ok(annTue.length === 3 && annTue.every(x => JSON.stringify(x.brk) === '[840,870]' && x.day[0] === 630), 'plan: every part of a shift carries the shift\'s break, like its whole roster time');
ok(Object.values(bp.days).every(l => l.every(x => !x.brk || x.brk[0] >= x.day[0] && x.brk[1] <= x.day[1])) && (bp.days['2026-11-16'] || []).filter(x => x.id === 'ann').every(x => JSON.stringify(x.brk) === '[1095,1140]'), 'plan: every break sits inside its own shift');
// a late close: a break after midnight follows the finish's next-morning rule
const lateBr = X.read(buildApp({ people: [['Ann Moss', 'Chef de Partie L6', { 4: '15:00-01:00', 5: '15:00-01:00' }]], meal: (f, d) => d === 4 ? '23:45-00:15' : '00:15-00:45' }));
ok(lateBr.ok && JSON.stringify(lateBr.people[0].shifts.map(s => s.brk)) === JSON.stringify([[1425, 1455], [1455, 1485]]), 'breaks: on a late close a break over or after midnight counts on from the shift\'s day (' + (lateBr.why || 'read') + ')');
// fails closed: nothing comes out, and the message names the line, never a cell
refused(buildApp(bad1(1, { meal_start: '14:00', meal_end: '' })), /^Line 3 has a break without a start and an end time\.$/, 'breaks: a start with no end');
refused(buildApp(bad1(1, { meal_start: '', meal_end: '14:30' })), /^Line 3 has a break without/, 'breaks: an end with no start');
refused(buildApp(bad1(1, { meal_start: '2pm', meal_end: '14:30' })), /^Line 3 has a break without/, 'breaks: a time that is not a time');
refused(buildApp(bad1(1, { meal_start: '14:00', meal_end: '24:30' })), /^Line 3 has a break without/, 'breaks: an hour that does not exist');
refused(buildApp(bad1(1, { meal_start: '14:30', meal_end: '14:00' })), /^Line 3 has a break that ends before it starts\.$/, 'breaks: an end before the start');
refused(buildApp(bad1(1, { meal_start: '09:00', meal_end: '09:30' })), /^Line 3 has a break outside its shift\.$/, 'breaks: a break before the shift starts');
refused(buildApp(bad1(1, { meal_start: '20:45', meal_end: '21:15' })), /^Line 3 has a break outside its shift\.$/, 'breaks: a break that runs past the finish');
refused(buildApp(bad1(0, { meal_start: '05:00', meal_end: '05:30' })), /^Line 2 has a break outside its shift\.$/, 'breaks: an early morning break on a shift that is not a late close');
// review, 31 Dec 2026: a finish at midnight exactly, money in a meal cell, and a cell with text after its closing quote
const mid = X.read(buildApp({ people: [['Ann Moss', 'Chef de Partie L6', { 4: '15:00-00:00' }]], meal: () => '23:30-00:00' }));
ok(mid.ok && JSON.stringify(mid.people[0].shifts[0]) === JSON.stringify({ day: '2026-11-20', from: 900, to: 1440, brk: [1410, 1440] }), 'breaks: a break that ends at midnight with its shift reads (' + (mid.why || 'read') + ')');
refused(buildApp(bad1(1, { meal_start: '$1', meal_end: '($2)' })), /^Line 3 is not laid out like the roster app's file\.$/, 'breaks: money in the meal cells is not read as no break');
refused(buildApp(bad1(1, { paid_hours: '$38.00' })), /^Line 3 is not laid out/, 'roster app: a money value anywhere on a line');
refused(buildApp().replace(/,10:00,10:00,/, ',"15:"30,15:45,'), /not a CSV file/, 'breaks: text after a closing quote is not CSV');
ok(X.cells('a,"b"c,d\n') === null && JSON.stringify(X.cells('a,"b",d\r\n"e"')) === JSON.stringify([['a', 'b', 'd'], ['e']]), 'cells: a quoted cell ends at its closing quote, before a comma, a line end or the end of the file');
ok(X.api === 3, 'the reader says api 3, the copy the admin panel asks for');

R.forEach(r => console.log(r));
const bad = R.filter(r => r.startsWith('FAIL')).length;
console.log(bad + ' failed of ' + R.length);
process.exit(bad ? 1 : 0);
