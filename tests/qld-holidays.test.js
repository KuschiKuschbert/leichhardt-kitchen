// Queensland public holidays (3 Dec 2026, docs/holiday-orders-options/brief.md, step 2): js/qld-holidays.js works them
// out by rule. Every date below is the Queensland Government's list for 2026, 2027 and 2028 (qld.gov.au, public
// holidays, read on 3 Dec 2026), so a wrong rule fails here. Node only, no browser.
const L = require('./lib');
const Q = require('../js/qld-holidays');
const { R, ok } = L.results();
const days = y => Q.year(y).map(h => h.day + (h.part ? ' part' : '')).join(' ');
const WANT = {
  2026: '2026-01-01 2026-01-26 2026-04-03 2026-04-04 2026-04-05 2026-04-06 2026-04-25 2026-05-04 2026-10-05 2026-12-24 part 2026-12-25 2026-12-26 2026-12-28',
  2027: '2027-01-01 2027-01-26 2027-03-26 2027-03-27 2027-03-28 2027-03-29 2027-04-26 2027-05-03 2027-10-04 2027-12-24 part 2027-12-25 2027-12-26 2027-12-27 2027-12-28',
  2028: '2028-01-01 2028-01-03 2028-01-26 2028-04-14 2028-04-15 2028-04-16 2028-04-17 2028-04-25 2028-05-01 2028-10-02 2028-12-24 part 2028-12-25 2028-12-26'
};
[2026, 2027, 2028].forEach(y => ok(days(y) === WANT[y], y + ': every holiday as the Queensland Government lists it (' + days(y) + ')'));
ok(Q.on('2026-12-28').name === 'Boxing Day (extra day)' && Q.on('2026-12-27') === null, '2026: Boxing Day on a Saturday adds Mon 28 Dec (the supplier notice\'s closed Monday)');
ok(Q.on('2027-12-27').name === 'Christmas Day (extra day)' && Q.on('2027-12-28').name === 'Boxing Day (extra day)', '2027: Christmas on a Saturday adds Mon 27, Boxing Day on the Sunday adds Tue 28');
ok(Q.on('2026-04-25').name === 'Anzac Day' && Q.on('2026-04-27') === null && Q.on('2027-04-25') === null && Q.on('2027-04-26').name === 'Anzac Day', 'Anzac Day: a Saturday stays, a Sunday moves to the Monday');
ok(Q.on('2026-04-05').name === 'Easter Sunday', 'Easter Sunday is a holiday');
ok(Q.on('2026-12-24').part === true && Q.on('2026-12-24').name === 'Christmas Eve, from 18:00', 'Christmas Eve is a part day, from 18:00');
// Australia Day on a weekend moves to the Monday (2029 Fri, 2031 Sun, 2036 Sat)
ok(Q.on('2031-01-27') && Q.on('2031-01-27').name === 'Australia Day' && Q.on('2031-01-26') === null && Q.on('2036-01-28').name === 'Australia Day', 'Australia Day on a Sunday or Saturday moves to the Monday');
// Christmas on a Sunday (2022): Boxing Day Mon 26, Christmas's extra day Tue 27; New Year on a Sunday (2023): Mon 2 Jan
ok(Q.year(2022).filter(h => h.day >= '2022-12-24').map(h => h.day).join(' ') === '2022-12-24 2022-12-25 2022-12-26 2022-12-27' && !!Q.on('2023-01-02'),
  'Christmas on a Sunday adds Tue 27; New Year on a Sunday adds Mon 2 Jan');
ok(Q.easter(2025) === '2025-04-20' && Q.easter(2029) === '2029-04-01' && Q.easter(2030) === '2030-04-21', 'Easter Sunday by the rule');

// holiday periods: what the question on Home names
const xm = Q.periods('2026-12-03', 30);
ok(xm.length === 1 && xm[0].id === '2026-12-25' && xm[0].name === 'Christmas and New Year' && xm[0].many && xm[0].last === '2027-01-01', 'from 3 Dec: one period, Christmas and New Year, 25 Dec to 1 Jan');
ok(Q.daysText(xm[0].days) === 'Fri 25, Sat 26 and Mon 28 Dec, Fri 1 Jan', 'its days in words: ' + Q.daysText(xm[0].days));
ok(Q.periods('2026-12-26', 30).length === 0 && Q.periods('2026-12-26', 31)[0].id === '2027-01-26', 'once it has started, Christmas is no longer coming');
const yr = Q.periods('2027-01-02', 365).map(p => p.id + ' ' + p.name).join(' | ');
ok(yr === '2027-01-26 Australia Day | 2027-03-26 Easter | 2027-04-26 Anzac Day | 2027-05-03 Labour Day | 2027-10-04 The King\'s Birthday | 2027-12-25 Christmas and New Year', '2027: ' + yr);
ok(Q.periods('2025-04-01', 30).map(p => p.name).join() === 'Easter and Anzac Day', 'Easter Monday and Anzac Day 4 days apart (2025) are one period');
ok(Q.periods('2028-12-01', 30)[0].last === '2029-01-01', 'Christmas on a Monday to New Year on the next Monday is one period');
ok(Q.periods('2026-12-03', 30)[0].days.indexOf('2026-12-24') < 0, 'Christmas Eve\'s evening never starts or names a period');
L.report(R);
