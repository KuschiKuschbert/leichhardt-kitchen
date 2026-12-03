// Holiday orders (3 Dec 2026, docs/holiday-orders-options/brief.md): a supplier's holiday notice gives dated order days,
// each for a delivery; the usual orders in between go off, and the usual days come back after the last holiday delivery.
// The maths is js/cutoffs.js (the phones and the push job run the same file). Modelled on a real Christmas notice:
// delivers Mon and Thu, ordered the day before by 14:00; holiday orders Mon 21, Wed 23, Mon 28 and Wed 30 Dec, each for
// the next day; normal from Mon 4 Jan. Suppliers and people are synthetic. Firebase is the usual test stand-in.
const L = require('./lib');
const CUT = require('../js/cutoffs');
const { R, ok } = L.results(), { txt } = L;
const fsKey = p => ['kitchens', L.PIN].concat(p).join('/');
const CFG = fsKey(['config', 'main']);
const dump = p => p.evaluate(() => window.__fake.dump());
const at = s => Date.parse(s + '+10:00');
const P = 'Zz<i id="pwn"></i><img src=x onerror="window.__pwn=1">" data-pwn="1 \'Zz';
const people = [
  { id: 'sam', name: 'Sam', role: 'sous', add: true, tick: true, del: true, active: true },
  { id: 'ann', name: 'Ann', role: 'staff', add: true, tick: true, del: false, active: true },
  { id: 'bo', name: 'Bo', role: 'staff', add: true, tick: true, del: false, active: true }
];
const SG = { id: 'sg', name: 'Simon George', dd: [1, 4], at: 840, pre: 1, lead: 240 };
const XS = { id: 'xs', name: 'Fish ' + P, dd: [2], at: 600, pre: 1, lead: 240 };
const ORD = [['2026-12-21', '2026-12-22'], ['2026-12-23', '2026-12-24'], ['2026-12-28', '2026-12-29'], ['2026-12-30', '2026-12-31']].map(x => ({ cut: x[0], at: 840, del: x[1] }));
const cfg = (cuts, hols) => ({ [CFG]: Object.assign({ people, sousIds: ['sam'], pingIds: ['sam'], staffIds: ['sam', 'ann', 'bo'], showBadges: true, cutoffs: cuts, pinOpen: { sam: 0, ann: 0, bo: 0 } }, hols ? { cutHols: hols } : {}) });
const bad = p => p.evaluate(() => ({ i: document.querySelectorAll('#pwn').length, img: document.querySelectorAll('img[src="x"]').length, attr: document.querySelectorAll('[data-pwn]').length, run: !!window.__pwn }));
const clean = x => JSON.stringify(x);

(async () => {
  // ---------- the maths, in node ----------
  const list = CUT.clean([SG]), hols = CUT.cleanHols({ sg: { orders: ORD } });
  ok(CUT.hol === 1 && hols.sg.orders.length === 4 && clean(CUT.holSpan(hols.sg)) === '["2026-12-22","2026-12-31"]', 'four holiday orders, delivering from Tue 22 to Thu 31 Dec');
  // every order day from Sat 19 Dec to Thu 7 Jan, as the reminders see it
  const seen = [];
  for (let d = '2026-12-19'; d <= '2027-01-07'; d = CUT.shift(d, 1)) CUT.onDay(list, d, hols).forEach(c => seen.push(CUT.dateText(d) + (c.hol ? ' holiday ' : ' usual ') + c.at + ' ' + CUT.forText(c, d)));
  const want = ['Sun 20 Dec usual 840 for Mon 21 Dec', 'Mon 21 Dec holiday 840 for Tue 22 Dec', 'Wed 23 Dec holiday 840 for Thu 24 Dec',
    'Mon 28 Dec holiday 840 for Tue 29 Dec', 'Wed 30 Dec holiday 840 for Thu 31 Dec', 'Sun 3 Jan usual 840 for Mon 4 Jan', 'Wed 6 Jan usual 840 for Thu 7 Jan'];
  ok(clean(seen) === clean(want), 'every reminder from 19 Dec to 7 Jan, as the notice says (' + seen.join(' | ') + ')');
  ok(clean(CUT.offDay(list, '2026-12-27', hols).map(s => s.id)) === '["sg"]' && !CUT.offDay(list, '2026-12-23', hols).length && !CUT.offDay(list, '2026-12-20', hols).length,
    'Sun 27 Dec: the usual order is off (no order that day); Wed 23 has a holiday order instead; Sun 20 is usual');
  ok(CUT.onDay(list, '2026-12-23', hols).length === 1 && CUT.onDay(list, '2026-12-23', hols)[0].dels.length === 1, 'Wed 23 Dec: one order, the holiday one, never the usual one as well');
  const kept = CUT.cleanHols({ sg: { orders: ORD, on: ['2026-12-27'], off: ['2027-01-03'] } });
  ok(CUT.onDay(list, '2026-12-27', kept).length === 1 && !CUT.onDay(list, '2027-01-03', kept).length && CUT.onDay(list, '2027-01-06', kept).length === 1,
    'Keep it brings back Sun 27 Dec; Switch off takes Sun 3 Jan away; Wed 6 Jan is usual again');
  ok(clean(CUT.onDay(list, '2026-12-20', {}).map(c => c.at)) === clean(CUT.on(list, 0).map(c => c.at)) && CUT.onDay(list, '2026-12-27', {}).length === 1, 'without holiday orders a date is its weekday, as before');
  // the New Year: an order on Thu 31 Dec for Fri 1 Jan
  const ny = CUT.cleanHols({ sg: { orders: [{ cut: '2026-12-31', at: 600, del: '2027-01-01' }] } });
  const nyc = CUT.onDay(list, '2026-12-31', ny);
  ok(nyc.length === 1 && nyc[0].hol && nyc[0].at === 600 && CUT.forText(nyc[0], '2026-12-31') === 'for Fri 1 Jan' && CUT.dowOf('2027-01-01') === 5, 'across the New Year: Thu 31 Dec 10:00 for Fri 1 Jan');
  // a long lead: Coast's Wednesday order closes the Friday before at 16:00
  const coast = CUT.clean([{ id: 'coast', name: 'Coast', days: [{ d: 1, pre: 1, at: 840 }, { d: 3, pre: 5, at: 960 }] }]);
  const ch = CUT.cleanHols({ coast: { orders: [{ cut: '2026-12-22', at: 960, del: '2026-12-24' }, { cut: '2026-12-31', at: 960, del: '2027-01-06' }] } });
  const cs = d => CUT.onDay(coast, d, ch).map(c => (c.hol ? 'hol ' : '') + CUT.forText(c, d)).join();
  ok(cs('2026-12-18') === 'for Wed 23 Dec' && cs('2026-12-20') === 'for Mon 21 Dec' && cs('2026-12-22') === 'hol for Thu 24 Dec' && cs('2026-12-25') === '' && cs('2026-12-27') === '' &&
    cs('2027-01-01') === '' && cs('2027-01-03') === '' && cs('2026-12-31') === 'hol for Wed 6 Jan' && cs('2027-01-08') === 'for Wed 13 Jan',
    'a long lead: the usual orders delivering inside the holiday go off, the ones before and after stay');
  // two holidays for one supplier (Christmas and Australia Day): the weeks between stay usual
  const two = CUT.cleanHols({ sg: { orders: ORD.concat([{ cut: '2027-01-25', at: 840, del: '2027-01-26' }]) } });
  ok(clean(CUT.holSpans(two.sg)) === '[["2026-12-22","2026-12-31"],["2027-01-26","2027-01-26"]]' && CUT.onDay(list, '2027-01-03', two).length === 1 && CUT.onDay(list, '2027-01-13', two).length === 1 && !CUT.onDay(list, '2026-12-27', two).length,
    'two holidays more than ' + CUT.HOL_GAP + ' days apart are two: Sun 3 and Wed 13 Jan stay usual, Sun 27 Dec is still off');
  ok(CUT.cleanHols({ sg: { orders: ORD.concat([{ cut: '2027-01-25', at: 840, del: '2027-01-26' }]) } }, '2027-01-02').sg.orders.length === 1, 'from a date: the finished Christmas holiday goes, Australia Day stays');
  // more than 20 lines: the earliest 20 by date are kept, never the last typed
  const many = []; for (let i = 0; i < 22; i++) many.push({ cut: CUT.shift('2026-12-01', 21 - i), at: 840, del: CUT.shift('2026-12-02', 21 - i) });
  const kept20 = CUT.cleanHols({ sg: { orders: many } }).sg.orders;
  ok(kept20.length === 20 && kept20[0].cut === '2026-12-01' && kept20[19].cut === '2026-12-20', 'more than 20 lines: the 20 earliest by date are kept');
  // damaged or odd records never reach the screen or a push
  ok(clean(CUT.cleanHols(null)) === '{}' && clean(CUT.cleanHols([1])) === '{}' && clean(CUT.cleanHols('x')) === '{}', 'no holiday orders when the record is not a map');
  const dmg = CUT.cleanHols({ 'Bad Key': { orders: ORD }, sg: { orders: [
    { cut: '2026-12-22', at: 840, del: '2026-12-21' }, { cut: '2026-12-01', at: 840, del: '2026-12-20' }, { cut: '2026-02-30', at: 840, del: '2026-03-01' },
    { cut: '2026-12-21', at: 1440, del: '2026-12-22' }, { cut: '2026-12-21', at: '840', del: '2026-12-22' }, null,
    { cut: '2026-12-21', at: 840, del: '2026-12-22' }, { cut: '2026-12-20', at: 600, del: '2026-12-22' }, { cut: '2026-12-23', at: 840, del: '2026-12-24', x: '<b>' }] } });
  ok(clean(Object.keys(dmg)) === '["sg"]' && clean(dmg.sg.orders) === '[{"cut":"2026-12-21","at":840,"del":"2026-12-22"},{"cut":"2026-12-23","at":840,"del":"2026-12-24"}]',
    'damaged lines drop out: delivery before the order, more than 14 days, no such date, odd times; two for one delivery keep the first (' + clean(dmg) + ')');
  const mid = CUT.cleanHols({ sg: { orders: ORD, off: ['2026-12-20'] } }, '2026-12-26');
  ok(mid.sg.orders.length === 4 && clean(mid.sg.off) === '[]' && !CUT.onDay(list, '2026-12-27', mid).length, 'from a date inside the holiday: every order stays, so Sun 27 Dec stays off (only an old off or on goes)');
  ok(CUT.cleanHols({ sg: { orders: ORD } }, '2026-12-31').sg.orders.length === 4 && clean(CUT.cleanHols({ sg: { orders: ORD } }, '2027-01-01')) === '{}', 'from a date after the last holiday delivery: the holiday tidies itself away');

  const b = await L.start();
  let p, d;

  // ---------- the head chef on Thu 3 Dec: the Holiday box on Order cut-offs ----------
  p = await L.open(b, '#/admin', { admin: true, who: '', extra: cfg([SG, XS]), clock: at('2026-12-03T12:30:00'), wait: 2000 });
  await L.adminTab(p, 'cutoffs');
  await L.waitFor(p, () => !!document.querySelector('.a-hol [data-p="hol-add"][data-s="sg"]'), null, 10000);
  await L.waitFor(p, () => !!document.querySelector('.a-hol .hol-st'), null, 10000);
  ok(await p.$eval('.a-hol [data-p="hol-save"]', e => e.disabled) && /^Waiting for a notice for Christmas and New Year\. The usual orders stay/.test(await txt(p, '[data-hs="sg"] .hol-say')) &&
    await p.$eval('[data-hs="sg"] [data-p="hol-st"][data-v="wait"]', e => e.getAttribute('aria-pressed')) === 'true' && /Christmas and New Year: public holidays Fri 25, Sat 26 and Mon 28 Dec, Fri 1 Jan\./.test(await txt(p, '.hol-per')),
    'nothing to save yet; the coming holiday is named, and each supplier is Waiting for a notice with its usual orders');
  await p.click('[data-p="hol-add"][data-s="sg"]'); await L.settle(p, 250);
  ok(await p.$eval('[data-k="hol-c"][data-s="sg"][data-n="0"]', e => e.value) === '2026-12-18' && await p.$eval('[data-k="hol-a"][data-s="sg"][data-n="0"]', e => e.value) === '14:00' &&
    await p.$eval('[data-k="hol-d"][data-s="sg"][data-n="0"]', e => e.value) === '2026-12-19' && await p.$eval('[data-hs="sg"] [data-p="hol-st"][data-v="chg"]', e => e.getAttribute('aria-pressed')) === 'true',
    'a new line: a week before Christmas, the usual 14:00, for the next day; the supplier shows Changed');
  await p.fill('[data-k="hol-c"][data-s="sg"][data-n="0"]', '2026-12-21'); await L.settle(p, 200);
  ok(await p.$eval('[data-k="hol-d"][data-s="sg"][data-n="0"]', e => e.value) === '2026-12-22', 'a new order day moves its delivery with it (Mon 21 for Tue 22)');
  for (const [n, c] of [[1, '2026-12-23'], [2, '2026-12-28'], [3, '2026-12-30']]) {
    await p.click('[data-p="hol-add"][data-s="sg"]'); await L.settle(p, 250);
    await p.fill('[data-k="hol-c"][data-s="sg"][data-n="' + n + '"]', c); await L.settle(p, 200);
  }
  ok(await txt(p, '[data-hs="sg"] .hol-say') === 'Holiday orders Mon 21, Wed 23, Mon 28 and Wed 30 Dec, back to normal from Sun 3 Jan. Usual order off: Sun 27 Dec.', 'the sentence names the holiday orders, the usual one off and when it is back to normal (' + await txt(p, '[data-hs="sg"] .hol-say') + ')');
  ok(/Usual order Sun 20 Dec, for Mon 21 Dec\s*Stays/.test(await txt(p, '[data-hs="sg"] .hol-us')) && /Usual order Sun 27 Dec, for Mon 28 Dec\s*Off/.test(await txt(p, '[data-hs="sg"] .hol-us')), 'the usual orders around the holiday: Sun 20 stays, Sun 27 is off');
  // two orders for one delivery: refused, nothing written
  await p.click('[data-p="hol-add"][data-s="sg"]'); await L.settle(p, 250);
  await p.fill('[data-k="hol-c"][data-s="sg"][data-n="4"]', '2026-12-21'); await L.settle(p, 200);
  await p.click('[data-p="hol-save"]'); await L.settle(p, 300);
  ok(/Not saved\. Simon George: two orders for Tue 22 Dec\. Keep one\./.test(await txt(p, '.hol-msg')) && !(await dump(p))[CFG].cutHols, 'two orders for one delivery: Save refuses, says which, writes nothing');
  await p.click('[data-p="hol-rm"][data-s="sg"][data-n="4"]'); await L.settle(p, 250);
  // two times on one order day: one order and one tick a day, so Save refuses it
  await p.click('[data-p="hol-add"][data-s="sg"]'); await L.settle(p, 250);
  await p.fill('[data-k="hol-c"][data-s="sg"][data-n="4"]', '2026-12-21'); await L.settle(p, 200);
  await p.fill('[data-k="hol-d"][data-s="sg"][data-n="4"]', '2026-12-26'); await L.settle(p, 200);
  await p.fill('[data-k="hol-a"][data-s="sg"][data-n="4"]', '10:00'); await L.settle(p, 200);
  await p.click('[data-p="hol-save"]'); await L.settle(p, 300);
  ok(/Not saved\. Simon George: two times on Mon 21 Dec, 14:00 and 10:00\. One order a day: use one time\./.test(await txt(p, '.hol-msg')) && !(await dump(p))[CFG].cutHols, 'two times on one order day: Save refuses and says which');
  await p.click('[data-p="hol-rm"][data-s="sg"][data-n="4"]'); await L.settle(p, 250);
  await p.click('[data-p="hol-keep"][data-s="sg"][data-v="2026-12-27"]'); await L.settle(p, 250);
  ok(!/Usual order off/.test(await txt(p, '[data-hs="sg"] .hol-say')), 'Keep it: Sun 27 Dec stays');
  await p.click('[data-p="hol-off"][data-s="sg"][data-v="2026-12-27"]'); await L.settle(p, 250);
  ok(/Usual order off: Sun 27 Dec/.test(await txt(p, '[data-hs="sg"] .hol-say')), 'Switch off: Sun 27 Dec off again');
  await p.click('[data-p="hol-save"]');
  await L.waitFor(p, k => !!window.__fake.dump()[k]?.cutHols?.sg, CFG, 10000);
  d = (await dump(p))[CFG];
  ok(clean(d.cutHols.sg.orders) === clean(ORD) && clean(d.cutHols.sg.off) === '[]' && clean(d.cutHols.sg.on) === '[]' && clean(CUT.clean(d.cutoffs)) === clean(CUT.clean([SG, XS])), 'Save writes the four holiday orders only; the cut-offs are as they were');
  await L.waitFor(p, () => /Saved/.test(document.querySelector('.hol-msg')?.textContent || ''), null, 10000);
  ok(await p.$eval('[data-p="hol-save"]', e => e.disabled), 'saved: the button is off, and the line says Saved');
  ok(Object.values(await bad(p)).every(v => !v), 'a supplier name with markup stays text in the Holiday box');
  // the People tab's full save keeps the holiday orders (saveConfig)
  await L.adminTab(p, 'people');
  await L.openPerson(p, 2);
  await p.fill('[data-a="name"][data-i="2"]', 'Bo P'); await p.keyboard.press('Tab');
  await p.click('[data-p="a-save"]');
  await L.waitFor(p, k => window.__fake.dump()[k]?.people?.[2]?.name === 'Bo P', CFG, 10000);
  ok(clean((await dump(p))[CFG].cutHols.sg.orders) === clean(ORD), 'a People save keeps the holiday orders');
  ok(!p.errors.length, 'admin: no page errors ' + p.errors.join(' | '));
  await p.context().close();

  // ---------- Sam, a sous chef, on Mon 21 Dec 10:00: the holiday order on the bar and the order list ----------
  const HOLS = { sg: { orders: ORD, off: [], on: [] } };
  p = await L.open(b, '#/recipes', { who: 'sam', extra: cfg([SG], HOLS), clock: at('2026-12-21T10:00:00'), wait: 1500 });
  await L.waitFor(p, () => /Simon George/.test(document.getElementById('cut-band')?.textContent || ''), null, 10000);
  ok(/Order cut-off · Holiday/.test(await txt(p, '#cut-band')) && /by 14:00 in 4 h for Tue 22 Dec/.test(await txt(p, '#cut-band')), 'the bar: Order cut-off · Holiday, by 14:00 for Tue 22 Dec');
  await p.goto(p.url().replace(/#.*$/, '#/orders')); await L.settle(p, 600);
  await L.waitFor(p, () => !!document.querySelector('.o-cut-fold > summary'), null, 10000);
  if (!(await p.$eval('.o-cut-fold', e => e.open))) await p.click('.o-cut-fold > summary');
  ok(/Holiday order by 14:00 for Tue 22 Dec/.test(await txt(p, '.o-cut-fold')), 'Orders: the tick row says Holiday order by 14:00 for Tue 22 Dec');
  ok(/Holiday orders, Simon George: Mon 21, Wed 23, Mon 28 and Wed 30 Dec\. Back to normal from Sun 3 Jan\./.test(await txt(p, '.o-cut-fold')), 'Orders: one quiet line names the holiday orders and when it is back to normal');
  await p.context().close();

  // ---------- Sun 27 Dec: the usual order is off; the order list says so and when the next one is ----------
  p = await L.open(b, '#/orders', { who: 'sam', extra: cfg([SG], HOLS), clock: at('2026-12-27T10:00:00'), wait: 1500 });
  await L.waitFor(p, () => !!document.querySelector('.o-cut-fold > summary'), null, 10000);
  if (!(await p.$eval('.o-cut-fold', e => e.open))) await p.click('.o-cut-fold > summary');
  ok(/Simon George: no order today \(holiday\)\. Next: holiday order Mon 28 Dec by 14:00 for Tue 29 Dec\./.test(await txt(p, '.o-cut-fold')), 'Sun 27 Dec: no order today (holiday), and the next one');
  ok(!(await p.$('#cut-band:not([hidden])')), 'Sun 27 Dec: no cut-off bar');
  await p.context().close();

  // ---------- Wed 23 Dec 15:00: the holiday order closed; ticked now, it counts for the next order, Mon 28 (Sun 27 is off) ----------
  p = await L.open(b, '#/orders', { who: 'sam', extra: cfg([SG], HOLS), clock: at('2026-12-23T15:00:00'), wait: 1500 });
  await L.waitFor(p, () => !!document.querySelector('.o-cut-fold > summary'), null, 10000);
  if (!(await p.$eval('.o-cut-fold', e => e.open))) await p.click('.o-cut-fold > summary');
  await L.waitFor(p, () => !!document.querySelector('.o-cut-fold [data-p="cut-tick"][data-id^="sg|"]'), null, 10000);
  ok(await p.$eval('.o-cut-fold [data-p="cut-tick"][data-id^="sg|"]', e => e.getAttribute('data-id')) === 'sg|2026-12-28', 'a closed holiday order stands for the next one, Mon 28 Dec, not the usual Sun 27 that is off');
  await p.click('.o-cut-fold [data-p="cut-tick"][data-id^="sg|"]');
  await L.waitFor(p, k => window.__fake.dump()[k]?.on === true, fsKey(['cutdone', '2026-12-28_sg']), 10000);
  ok(!(await dump(p))[fsKey(['cutdone', '2026-12-27_sg'])], 'the tick is saved for Mon 28 Dec (cutdone 2026-12-28_sg), nothing for Sun 27');
  ok(!p.errors.length, 'Wed 23: no page errors ' + p.errors.join(' | '));
  await p.context().close();

  // ---------- a supplier name with markup in the holiday lines others see ----------
  const XH = { xs: { orders: [{ cut: '2026-12-22', at: 600, del: '2026-12-23' }, { cut: '2026-12-29', at: 600, del: '2026-12-30' }], off: [], on: [] } };
  p = await L.open(b, '#/orders', { who: 'sam', extra: cfg([XS], XH), clock: at('2026-12-28T09:00:00'), wait: 1500 });
  await L.waitFor(p, () => !!document.querySelector('.o-cut-fold > summary'), null, 10000);
  if (!(await p.$eval('.o-cut-fold', e => e.open))) await p.click('.o-cut-fold > summary');
  await L.settle(p, 300);
  ok(/no order today \(holiday\)/.test(await txt(p, '.o-cut-fold')) && /Holiday orders, Fish Zz/.test(await txt(p, '.o-cut-fold')) && Object.values(await bad(p)).every(v => !v), 'Orders: the holiday lines keep a supplier name with markup as text');
  await p.context().close();

  // ---------- Sat 26 Dec: the head chef adds PFD's notice while Simon George's holiday is running ----------
  const PFD = { id: 'pfd', name: 'PFD', dd: [1, 2, 3, 4, 5, 6], at: 840, pre: 1, lead: 240 };
  p = await L.open(b, '#/admin', { admin: true, who: '', extra: cfg([SG, PFD], HOLS), clock: at('2026-12-26T09:00:00'), wait: 2000 });
  await L.adminTab(p, 'cutoffs');
  await L.waitFor(p, () => !!document.querySelector('.a-hol [data-p="hol-add"][data-s="pfd"]'), null, 10000);
  ok((await p.$$('[data-hs="sg"] .hol-l')).length === 4 && /Usual order Sun 27 Dec, for Mon 28 Dec\s*Off/.test(await txt(p, '[data-hs="sg"] .hol-us')), 'mid-holiday: Simon George keeps all four lines, and Sun 27 Dec stays off');
  await p.click('[data-p="hol-add"][data-s="pfd"]'); await L.settle(p, 250);
  await p.fill('[data-k="hol-c"][data-s="pfd"][data-n="0"]', '2026-12-30'); await L.settle(p, 200);
  await p.click('[data-p="hol-save"]');
  await L.waitFor(p, k => !!window.__fake.dump()[k]?.cutHols?.pfd, CFG, 10000);
  d = (await dump(p))[CFG];
  ok(d.cutHols.sg.orders.length === 4 && !CUT.onDay(CUT.clean([SG]), '2026-12-27', CUT.cleanHols(d.cutHols)).length && d.cutHols.pfd.orders[0].del === '2026-12-31', 'a save on 26 Dec keeps Simon George\'s delivered lines, so Sun 27 stays off; PFD is added');
  // a new line for a day gone by is refused
  await p.click('[data-p="hol-add"][data-s="pfd"]'); await L.settle(p, 250);
  await p.fill('[data-k="hol-c"][data-s="pfd"][data-n="1"]', '2026-12-20'); await L.settle(p, 200);
  await p.click('[data-p="hol-save"]'); await L.settle(p, 300);
  ok(/Not saved\. PFD: the delivery on Mon 21 Dec has passed\. Remove that line\./.test(await txt(p, '.hol-msg')), 'a new line for a day gone by: Save refuses and says which');
  ok(!p.errors.length, 'admin 26 Dec: no page errors ' + p.errors.join(' | '));
  await p.context().close();

  // ---------- a weekly line (order by Tue for the next Tue) inside the holiday is listed, so it can be kept ----------
  const WK = { id: 'wk', name: 'Weekly Co', days: [{ d: 2, pre: 7, at: 600 }], dd: [2], at: 600, pre: 7, lead: 240 };
  p = await L.open(b, '#/admin', { admin: true, who: '', extra: cfg([WK], { wk: { orders: [{ cut: '2026-12-21', at: 600, del: '2026-12-21' }, { cut: '2026-12-28', at: 600, del: '2026-12-29' }], off: [], on: [] } }), clock: at('2026-12-03T12:30:00'), wait: 2000 });
  await L.adminTab(p, 'cutoffs');
  await L.waitFor(p, () => !!document.querySelector('[data-hs="wk"] .hol-say'), null, 10000);
  ok(/Usual order Tue 15 Dec, for Tue 22 Dec\s*Off/.test(await txt(p, '[data-hs="wk"] .hol-us')) && /Usual order off: Tue 15 Dec/.test(await txt(p, '[data-hs="wk"] .hol-say')), 'a weekly line closing a week before its delivery: off inside the holiday, and listed so it can be kept');
  await p.click('[data-p="hol-keep"][data-s="wk"][data-v="2026-12-15"]'); await L.settle(p, 250);
  ok(/Usual order Tue 15 Dec, for Tue 22 Dec\s*Stays/.test(await txt(p, '[data-hs="wk"] .hol-us')), 'Keep it: one tap and it stays');
  await p.context().close();

  // ---------- Sun 3 Jan: back to normal by itself ----------
  p = await L.open(b, '#/recipes', { who: 'sam', extra: cfg([SG], HOLS), clock: at('2027-01-03T11:00:00'), wait: 1500 });
  await L.waitFor(p, () => /Simon George/.test(document.getElementById('cut-band')?.textContent || ''), null, 10000);
  ok(!/Holiday/.test(await txt(p, '#cut-band')) && /for Mon 4 Jan/.test(await txt(p, '#cut-band')), 'Sun 3 Jan: the usual order for Mon 4 Jan, no holiday words');
  await p.context().close();

  // staff see no holiday words either
  p = await L.open(b, '#/orders', { who: 'ann', extra: cfg([SG], HOLS), clock: at('2026-12-27T10:00:00'), wait: 1500 });
  await L.settle(p, 600);
  ok(!/holiday/i.test(await txt(p, 'body')), 'staff: no holiday cut-off words');
  await p.context().close();

  await b.close();
  L.report(R);
})().catch(e => { console.error(e); process.exit(1); });
