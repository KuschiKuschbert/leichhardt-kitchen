// Holiday orders, step 2 (3 Dec 2026, docs/holiday-orders-options/brief.md): the question on Home and each supplier's
// state for the coming holiday (Waiting for a notice, Same as usual, Changed), kept as cutHols._ask. The question opens
// only for the head chef on their own device, on Home, between 14:00 and 16:00 (head chef, 3 Dec 2026), from 21 days
// before a Queensland holiday period, once a day. Suppliers and people are synthetic. Firebase is the usual stand-in.
const L = require('./lib');
const { R, ok } = L.results(), { txt } = L;
const fsKey = p => ['kitchens', L.PIN].concat(p).join('/');
const CFG = fsKey(['config', 'main']);
const dump = p => p.evaluate(() => window.__fake.dump());
const at = s => Date.parse(s + '+10:00');
const P = 'Zz<i id="pwn"></i><img src=x onerror="window.__pwn=1">" data-pwn="1 \'Zz';
const people = [
  { id: 'sam', name: 'Sam', role: 'sous', add: true, tick: true, del: true, active: true },
  { id: 'ann', name: 'Ann', role: 'staff', add: true, tick: true, del: false, active: true }
];
const SG = { id: 'sg', name: 'Simon George', dd: [1, 4], at: 840, pre: 1, lead: 240 };
const XS = { id: 'xs', name: 'Fish ' + P, dd: [2], at: 600, pre: 1, lead: 240 };
const DG = { id: 'dg', name: 'Dry Goods Co', dd: [3], at: 600, pre: 2, lead: 240 };
const ORD = [['2026-12-21', '2026-12-22'], ['2026-12-23', '2026-12-24'], ['2026-12-28', '2026-12-29'], ['2026-12-30', '2026-12-31']].map(x => ({ cut: x[0], at: 840, del: x[1] }));
const HOLS = { sg: { orders: ORD, off: [], on: [] } };
const cfg = hols => ({ [CFG]: { people, sousIds: ['sam'], pingIds: ['sam'], staffIds: ['sam', 'ann'], showBadges: true, cutoffs: [SG, XS, DG], pinOpen: { sam: 0, ann: 0 }, cutHols: hols || HOLS } });
const bad = p => p.evaluate(() => ({ i: document.querySelectorAll('#pwn').length, img: document.querySelectorAll('img[src="x"]').length, attr: document.querySelectorAll('[data-pwn]').length, run: !!window.__pwn }));
const clean = x => JSON.stringify(x);
const pop = p => p.locator('.hqp-wrap').count();
const qldLoaded = p => p.evaluate(() => !!window.LK_QLD);
const open = (b, hash, o) => L.open(b, hash, Object.assign({ admin: true, who: '', wait: 1800, holq: true }, o));

(async () => {
  const b = await L.chromium.launch(L.chromeOpts());
  let p, d;

  // ---------- Fri 4 Dec 14:30, 21 days before Christmas: the head chef's phone on Home ----------
  p = await open(b, '#/', { extra: cfg(), clock: at('2026-12-04T14:30:00') });
  await L.waitFor(p, () => !!document.querySelector('.hqp-wrap .mlp-go'), null, 12000);
  ok(await txt(p, '#hqp-h') === 'Christmas and New Year are coming' && /Public holidays: Fri 25, Sat 26 and Mon 28 Dec, Fri 1 Jan\./.test(await txt(p, '.hqp')),
    'the question names the holiday and its days, from the Queensland list');
  ok(/Changed: Simon George\./.test(await txt(p, '.hqp-st')) && /Waiting for a notice: Fish Zz.* and Dry Goods Co\./.test(await txt(p, '.hqp-st')),
    'it names each supplier\'s state: Simon George has holiday orders, the other two are waiting');
  ok(await txt(p, '.hqp [data-hq="wait"]') === 'No notice yet. Ask me again Fri 11 Dec' && await txt(p, '.hqp [data-hq="same"]') === 'No changes for the 2 waiting suppliers' &&
    await txt(p, '.hqp [data-hq="go"]') === 'Add supplier changes', 'three answers: add changes, ask again in a week, no changes for the waiting ones');
  ok(Object.values(await bad(p)).every(v => !v), 'a supplier name with markup stays text in the question');
  await p.click('.hqp [data-hq="wait"]'); await L.settle(p, 400);
  d = (await dump(p))[CFG];
  ok(await pop(p) === 0 && clean(d.cutHols._ask) === clean({ p: '2026-12-25', same: [], again: '2026-12-11' }) && clean(d.cutHols.sg.orders) === clean(ORD),
    'No notice yet: closes and saves the day to ask again; the holiday orders stay as they were');
  await L.waitFor(p, () => /Saved\. Asking again Fri 11 Dec\./.test(document.body.textContent), null, 6000);
  ok(true, 'and says when it asks again');
  // once a day on this device: back on Home later the same afternoon, nothing
  await p.goto(p.url().replace(/#.*$/, '') + '#/orders'); await L.settle(p, 500);
  await p.evaluate(() => { location.hash = '#/'; }); await L.settle(p, 1200);
  ok(await pop(p) === 0, 'once a day: not again the same day');
  ok(!p.errors.length, 'no page errors ' + p.errors.join(' | '));
  await p.context().close();

  // the next day, a new device: the answer is kept on the server, so not before Fri 11 Dec
  p = await open(b, '#/', { extra: cfg(Object.assign({}, HOLS, { _ask: { p: '2026-12-25', same: [], again: '2026-12-11' } })), clock: at('2026-12-05T14:30:00') });
  await L.settle(p, 1500);
  ok(await pop(p) === 0, 'Sat 5 Dec: asked again only from Fri 11 Dec');
  await p.context().close();

  // Fri 18 Dec: a week before, the last time: No notice yet no longer offers another day. No changes marks both Same as usual.
  p = await open(b, '#/', { extra: cfg(Object.assign({}, HOLS, { _ask: { p: '2026-12-25', same: [], again: '2026-12-11' } })), clock: at('2026-12-18T15:10:00') });
  await L.waitFor(p, () => !!document.querySelector('.hqp-wrap .mlp-go'), null, 12000);
  ok(await txt(p, '.hqp [data-hq="wait"]') === 'No notice yet', 'Fri 18 Dec, a week before: the last ask, no later day offered');
  await p.click('.hqp [data-hq="same"]'); await L.settle(p, 400);
  d = (await dump(p))[CFG];
  ok(clean(d.cutHols._ask) === clean({ p: '2026-12-25', same: ['dg', 'xs'], again: '2026-12-11' }), 'No changes: the two waiting suppliers are Same as usual');
  await L.waitFor(p, () => /Saved\. Same as usual: Fish Zz.* and Dry Goods Co\./.test(document.body.textContent), null, 6000);
  ok(Object.values(await bad(p)).every(v => !v), 'the saved words keep a supplier name with markup as text');
  await p.context().close();
  p = await open(b, '#/', { extra: cfg(Object.assign({}, HOLS, { _ask: { p: '2026-12-25', same: ['dg', 'xs'], again: '' } })), clock: at('2026-12-19T14:30:00') });
  await L.settle(p, 1500);
  ok(await pop(p) === 0, 'nobody is waiting: no question');
  await p.context().close();

  // Add supplier changes: the admin panel's Order cut-offs, at the Holiday orders box
  p = await open(b, '#/', { extra: cfg(), clock: at('2026-12-04T15:59:00') });
  await L.waitFor(p, () => !!document.querySelector('.hqp-wrap .mlp-go'), null, 12000);
  await p.click('.hqp [data-hq="go"]');
  await L.waitFor(p, () => location.hash === '#/admin' && !!document.querySelector('.a-hol .hol-st'), null, 12000); await L.settle(p, 600);
  ok(await pop(p) === 0 && await p.evaluate(() => { const r = document.getElementById('venue-holiday-orders').getBoundingClientRect(); return r.top >= -2 && r.top < innerHeight; }), 'Add supplier changes opens Holiday orders on Order cut-offs');
  await p.context().close();

  // Changed while an earlier holiday's lines are still kept: the new line is for the coming holiday, not after the old ones
  p = await open(b, '#/admin', { holq: false, extra: cfg({ sg: { orders: [{ cut: '2027-01-04', at: 840, del: '2027-01-05' }], off: [], on: [] } }), clock: at('2027-01-03T10:00:00') });
  await L.adminTab(p, 'cutoffs');
  await L.waitFor(p, () => !!document.querySelector('[data-hs="sg"] .hol-st'), null, 12000);
  ok(/^Australia Day: public holiday Tue 26 Jan\./.test(await txt(p, '.hol-per')) && await p.$eval('[data-hs="sg"] [data-p="hol-st"][aria-pressed="true"]', e => e.dataset.v) === 'wait', 'Sun 3 Jan: the coming holiday is Australia Day; Simon George\'s Christmas line does not count for it');
  await p.click('[data-hs="sg"] [data-p="hol-st"][data-v="chg"]'); await L.settle(p, 250);
  ok(await p.$$eval('[data-hs="sg"] .hol-cal-d', es => es[0].dataset.v + ' ' + es[es.length - 1].dataset.v) === '2027-01-18 2027-01-31' && await p.locator('[data-hs="sg"] .hol-l').count() === 1,
    'Changed: the calendar runs from the Monday a week before Australia Day to the Sunday after; no line is guessed');
  await p.click('[data-hs="sg"] [data-p="hol-day"][data-v="2027-01-19"]'); await L.settle(p, 250);
  ok(await p.$eval('[data-k="hol-c"][data-s="sg"][data-n="1"]', e => e.value) === '2027-01-19' && await p.$eval('[data-hs="sg"] [data-p="hol-st"][aria-pressed="true"]', e => e.dataset.v) === 'chg',
    'a tapped day is an Australia Day line, after the Christmas one, and the supplier shows Changed');
  await p.context().close();

  // ---------- when it never opens, and nothing is loaded ----------
  const never = async (hash, o, why) => {
    const q = await open(b, hash, Object.assign({ extra: cfg() }, o)); await L.settle(q, 1800);
    ok(await pop(q) === 0 && !(await qldLoaded(q)), why + ': no question, and the holiday list is not loaded');
    await q.context().close();
  };
  await never('#/', { clock: at('2026-12-04T13:59:00') }, 'the head chef at 13:59');
  await never('#/', { clock: at('2026-12-04T16:00:00') }, 'the head chef at 16:00');
  await never('#/orders', { clock: at('2026-12-04T14:30:00') }, 'the head chef on Orders');
  await never('#/', { admin: false, who: 'sam', clock: at('2026-12-04T14:30:00') }, 'a sous chef');
  await never('#/', { admin: false, who: 'ann', clock: at('2026-12-04T14:30:00') }, 'a cook');
  await never('#/', { deviceMode: 'shared', clock: at('2026-12-04T14:30:00') }, 'a shared screen');
  await never('#/', { admin: false, who: '', clock: at('2026-12-04T14:30:00') }, 'the PIN screen');
  await never('#/', { holq: false, clock: at('2026-12-04T14:30:00') }, 'a test phone without o.holq');
  // 22 days before, and on Christmas Day itself: the list loads (the cheap checks pass), but no question
  for (const [day, why] of [['2026-12-03', '22 days before'], ['2026-12-25', 'Christmas Day']]) {
    p = await open(b, '#/', { extra: cfg(), clock: at(day + 'T14:30:00') }); await L.settle(p, 1800);
    ok(await pop(p) === 0, why + ': no question');
    await p.context().close();
  }

  // ---------- the Holiday box: the three states, the public holiday mark ----------
  p = await open(b, '#/admin', { extra: cfg(), clock: at('2026-12-04T10:00:00') });
  await L.adminTab(p, 'cutoffs');
  await L.waitFor(p, () => !!document.querySelector('[data-hs="xs"] .hol-st'), null, 12000);
  const st = id => p.$$eval('[data-hs="' + id + '"] [data-p="hol-st"]', es => es.filter(e => e.getAttribute('aria-pressed') === 'true').map(e => e.dataset.v).join());
  ok(await st('sg') === 'chg' && await st('xs') === 'wait' && await st('dg') === 'wait', 'Simon George is Changed (it has holiday orders); the others are Waiting');
  await p.click('[data-hs="xs"] [data-p="hol-st"][data-v="same"]'); await L.settle(p, 250);
  ok(await st('xs') === 'same' && /^Same as usual for Christmas and New Year: the usual orders stay\./.test(await txt(p, '[data-hs="xs"] .hol-say')), 'Same as usual: one tap, and it says so');
  // Same as usual on a supplier that has changed: the second tap takes its holiday orders off; Undo brings them back
  await p.click('[data-hs="sg"] [data-p="hol-st"][data-v="same"]'); await L.settle(p, 250);
  ok(await st('sg') === 'chg' && await txt(p, '[data-hs="sg"] [data-p="hol-st"][data-v="same"]') === 'Tap again: remove its holiday orders', 'a changed supplier: the first tap asks');
  await p.click('[data-hs="sg"] [data-p="hol-st"][data-v="same"]'); await L.settle(p, 250);
  ok(await st('sg') === 'same' && await p.locator('[data-hs="sg"] .hol-l').count() === 0, 'the second tap: its holiday orders are off, Same as usual');
  await p.click('[data-p="hol-undo"]'); await L.settle(p, 200); await p.click('[data-p="hol-undo"]'); await L.settle(p, 300);
  ok(await st('sg') === 'chg' && await st('xs') === 'wait' && await p.locator('[data-hs="sg"] .hol-l').count() === 4, 'Undo unsaved changes brings both back');
  // Changed on a waiting supplier: the calendar, nothing guessed; Save refuses Changed with no day, then a day is tapped
  await p.click('[data-hs="dg"] [data-p="hol-st"][data-v="chg"]'); await L.settle(p, 250);
  ok(await st('dg') === 'chg' && await p.locator('[data-hs="dg"] .hol-cal').count() === 1 && await p.locator('[data-hs="dg"] .hol-l').count() === 0 &&
    await txt(p, '[data-hs="dg"] .hol-say') === 'Changed: tap the days the notice gives.', 'Changed: the calendar opens and no line is guessed');
  await p.click('[data-p="hol-save"]'); await L.settle(p, 300);
  ok(/Not saved\. Dry Goods Co: Changed, but no holiday order day yet\./.test(await txt(p, '.hol-msg')) && !(await dump(p))[CFG].cutHols._ask, 'Save with Changed and no day: refused, says which, writes nothing');
  await p.click('[data-hs="dg"] [data-p="hol-day"][data-v="2026-12-18"]'); await L.settle(p, 250);
  ok(await st('dg') === 'chg' && await p.$eval('[data-k="hol-c"][data-s="dg"][data-n="0"]', e => e.value) === '2026-12-18' && await p.$eval('[data-k="hol-d"][data-s="dg"][data-n="0"]', e => e.value) === '2026-12-20',
    'Fri 18 Dec tapped: a holiday order at the usual time, for its usual days later');
  // a delivery on a public holiday is marked as it is typed, never refused
  await p.fill('[data-k="hol-d"][data-s="dg"][data-n="0"]', '2026-12-25'); await L.settle(p, 200);
  ok(await txt(p, '[data-hs="dg"] .hol-l .hol-ph') === 'Public holiday (Christmas Day): check this date.', 'a delivery on Christmas Day is marked');
  await p.fill('[data-k="hol-d"][data-s="dg"][data-n="0"]', '2026-12-24'); await L.settle(p, 200);
  ok(await txt(p, '[data-hs="dg"] .hol-l .hol-ph') === 'Christmas Eve is a public holiday from 18:00: check this delivery.', 'Christmas Eve is marked as the part day it is');
  await p.fill('[data-k="hol-d"][data-s="dg"][data-n="0"]', '2026-12-21'); await L.settle(p, 200);
  ok(await p.locator('[data-hs="dg"] .hol-l .hol-ph').isHidden(), 'an ordinary day: no mark');
  // Same as usual for Fish, then Save: the states and the holiday orders in one merge
  await p.click('[data-hs="xs"] [data-p="hol-st"][data-v="same"]'); await L.settle(p, 250);
  await p.click('[data-p="hol-save"]');
  await L.waitFor(p, k => window.__fake.dump()[k]?.cutHols?.dg?.orders?.length === 1, CFG, 10000);
  d = (await dump(p))[CFG];
  ok(clean(d.cutHols._ask) === clean({ p: '2026-12-25', same: ['xs'], again: '' }) && clean(d.cutHols.sg.orders) === clean(ORD) && clean(d.cutHols.dg.orders) === clean([{ cut: '2026-12-18', at: 600, del: '2026-12-21' }]),
    'Save holiday orders: the states and the new holiday order together; Simon George as it was');
  await L.waitFor(p, () => /Saved/.test(document.querySelector('.hol-msg')?.textContent || ''), null, 10000);
  ok(Object.values(await bad(p)).every(v => !v), 'a supplier name with markup stays text in the Holiday box');
  await p.click('[data-hs="xs"] [data-p="hol-st"][data-v="chg"]'); await L.settle(p, 250);
  ok(await p.locator('[data-hs="xs"] .hol-cal').count() === 1 && Object.values(await bad(p)).every(v => !v) && /^Fish Zz<i id="pwn">/.test(await p.$eval('[data-hs="xs"] .hol-cal', e => e.getAttribute('aria-label'))),
    'the calendar keeps a supplier name with markup as text in its labels');
  // an answer given on Home (another device) while this box has unsaved changes: Save keeps it, with this box's change
  await p.click('[data-hs="xs"] [data-p="hol-st"][data-v="wait"]'); await L.settle(p, 250);
  await p.evaluate(k => { const c = JSON.parse(JSON.stringify(window.__fake.dump()[k])); c.cutHols._ask = { p: '2026-12-25', same: ['sg', 'xs'], again: '2026-12-12' }; window.__fake.write(k, c); }, CFG);
  await L.settle(p, 500);
  await p.click('[data-p="hol-save"]');
  await L.waitFor(p, k => window.__fake.dump()[k]?.cutHols?._ask?.same?.length !== 2, CFG, 10000);
  ok(clean((await dump(p))[CFG].cutHols._ask) === clean({ p: '2026-12-25', same: ['sg'], again: '2026-12-12' }),
    'an answer from Home while the box had unsaved changes is kept: only this box\'s change (Fish back to Waiting) goes over it');
  // the People tab's full save keeps the states
  await L.adminTab(p, 'people');
  await L.openPerson(p, 1);
  await p.fill('[data-a="name"][data-i="1"]', 'Ann P'); await p.keyboard.press('Tab');
  await p.click('[data-p="a-save"]');
  await L.waitFor(p, k => window.__fake.dump()[k]?.people?.[1]?.name === 'Ann P', CFG, 10000);
  ok(clean((await dump(p))[CFG].cutHols._ask) === clean({ p: '2026-12-25', same: ['sg'], again: '2026-12-12' }), 'a People save keeps the states');
  ok(!p.errors.length, 'admin: no page errors ' + p.errors.join(' | '));
  await p.context().close();

  // ---------- the calendar, from Simon George's Christmas notice (3 Dec 2026): order Mon 21, Wed 23, Mon 28, Wed 30 ----------
  p = await open(b, '#/admin', { holq: false, extra: cfg({}), clock: at('2026-12-04T10:00:00') });
  await L.adminTab(p, 'cutoffs');
  await L.waitFor(p, () => !!document.querySelector('[data-hs="sg"] .hol-st'), null, 12000);
  await p.click('[data-hs="sg"] [data-p="hol-st"][data-v="chg"]'); await L.settle(p, 250);
  const cal = () => p.$$eval('[data-hs="sg"] .hol-cal-d', es => Object.fromEntries(es.map(e => [e.dataset.v, (e.className.match(/is-(\w+)/) || [, ''])[1]])));
  let c = await cal();
  ok(Object.keys(c).length === 21 && Object.keys(c)[0] === '2026-12-14' && Object.keys(c)[20] === '2027-01-03', 'three weeks, Mon 14 Dec to Sun 3 Jan');
  ok(c['2026-12-16'] === 'usual' && c['2026-12-20'] === 'usual' && c['2026-12-23'] === 'usual' && c['2026-12-25'] === 'holiday' && c['2026-12-28'] === 'holiday' && c['2027-01-01'] === 'holiday' && c['2026-12-24'] === '' && c['2026-12-21'] === '',
    'usual order days (Wed, Sun) and the public holidays are marked; Christmas Eve is not a full holiday');
  ok(await txt(p, '[data-hs="sg"] .hol-cal-m') === 'December 2026 and January 2027' && await txt(p, '[data-hs="sg"] [data-v="2027-01-01"] .hol-cal-n') === '1 Jan', 'the months are named, and 1 Jan says its month');
  ok(await p.$$eval('[data-hs="sg"] .hol-cal-d', es => es.every(e => e.getBoundingClientRect().height >= 44 && e.getBoundingClientRect().width >= 40)) &&
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'at 390: every day at least 44 px high, no sideways scroll');
  ok(await p.$eval('[data-hs="sg"] [data-v="2026-12-14"]', e => e.disabled === false) && /Mon 14 Dec: no order\./.test(await p.$eval('[data-hs="sg"] [data-v="2026-12-14"]', e => e.getAttribute('aria-label'))) &&
    await p.$eval('[data-hs="sg"] [data-v="2026-12-25"]', e => e.getAttribute('aria-label')) === 'Fri 25 Dec, public holiday: no order.', 'each day reads out its state');
  for (const d of ['2026-12-21', '2026-12-23', '2026-12-28', '2026-12-30']) { await p.click('[data-hs="sg"] [data-p="hol-day"][data-v="' + d + '"]'); await L.settle(p, 150); }
  c = await cal();
  ok(['2026-12-21', '2026-12-23', '2026-12-28', '2026-12-30'].every(d => c[d] === 'order') && c['2026-12-27'] === 'off' && c['2026-12-20'] === 'usual' && c['2027-01-03'] === 'usual',
    'four taps: four holiday orders; Sun 27 is off by itself, Sun 20 and Sun 3 Jan stay usual');
  ok(await p.locator('[data-hs="sg"] .hol-l').count() === 4 && await p.$eval('[data-k="hol-d"][data-s="sg"][data-n="1"]', e => e.value) === '2026-12-24', 'the lines below: four, Wed 23 for Thu 24');
  await p.click('[data-p="hol-save"]');
  await L.waitFor(p, k => window.__fake.dump()[k]?.cutHols?.sg?.orders?.length === 4, CFG, 10000);
  ok(clean((await dump(p))[CFG].cutHols.sg) === clean(HOLS.sg), 'Save: exactly the notice, as step 1 would have it typed');
  // a usual day: holiday order, then off, then usual again; an ordinary day: order and back
  await L.waitFor(p, () => /Saved/.test(document.querySelector('.hol-msg')?.textContent || ''), null, 10000);
  const tap = async d => { await p.click('[data-hs="sg"] [data-p="hol-day"][data-v="' + d + '"]'); await L.settle(p, 150); return (await cal())[d]; };
  ok(await tap('2027-01-03') === 'order' && await tap('2027-01-03') === 'off' && await tap('2027-01-03') === 'usual', 'Sun 3 Jan: order, off, usual');
  ok(await tap('2026-12-27') === 'usual' && await tap('2026-12-27') === 'order' && await tap('2026-12-27') === 'off', 'Sun 27, off inside the holiday: usual (kept), order, off');
  ok(await tap('2026-12-24') === 'order' && await tap('2026-12-24') === '', 'Thu 24: order and back');
  ok(await p.$eval('[data-p="hol-save"]', e => e.disabled), 'back where it was: nothing to save');
  ok(!p.errors.length, 'calendar: no page errors ' + p.errors.join(' | '));
  await p.context().close();
  // a day gone by cannot be tapped
  p = await open(b, '#/admin', { holq: false, extra: cfg(), clock: at('2026-12-22T10:00:00') });
  await L.adminTab(p, 'cutoffs');
  await L.waitFor(p, () => !!document.querySelector('[data-hs="sg"] .hol-cal'), null, 12000);
  ok(await p.$eval('[data-hs="sg"] [data-v="2026-12-21"]', e => e.disabled) && !(await p.$eval('[data-hs="sg"] [data-v="2026-12-22"]', e => e.disabled)), 'Tue 22 Dec: Mon 21 is gone by and cannot be tapped; today can');
  await p.context().close();

  await b.close();
  L.report(R);
})().catch(e => { console.error(e); process.exit(1); });
