// Wastage and order entry (usability U5): a big amount for its unit asks once, the unit shows in the amount box,
// Log waste jumps to the form, suggestions fill what is usual, Next moves on, the day buttons stay together,
// the order tick keeps its name, and a newer waste review is not replaced without a second tap (in the admin panel's
// wastage log since 22 Oct 2026).
const L = require('./lib');
const { R, ok } = L.results(), { txt } = L;
const fsKey = p => ['kitchens', L.PIN].concat(p).join('/');
const day = n => L.ymd(new Date(L.NOW - n * 86400000));
const today = day(0);
const extra = {};
Object.assign(extra, L.wasteSum([{ t: 'Rice', n: 1, r: { expired: 1 }, unit: 'portions', reason: 'expired', sec: 'Pans', amt: 1, last: { unit: 'portions', reason: 'expired', sec: 'Pans', amt: 1 } }]));
extra[fsKey(['ordlearned', 'duck-fat'])] = { text: 'Duck fat', uses: 6, dow: {}, qtys: { '2-tubs': { q: '2 tubs', n: 5 } } };
const saved = (p, text) => p.evaluate(a => Object.keys(window.__fake.dump()).filter(k => k.indexOf('/waste/' + a.d + '/lines/') > 0 && window.__fake.dump()[k].text === a.t).map(k => window.__fake.dump()[k]), { d: today, t: text });
async function log(p, text, amt, unit, before) {
  await p.fill('#w-text', text); await p.fill('#w-amt', amt);
  await L.choose(p, '[data-p="wunit"][data-v="' + unit + '"]');
  if (!(await p.evaluate(() => /excess|Excess/.test((document.querySelector('.w-rbtn') || document.querySelector('.w-rchips [aria-pressed="true"]') || {}).textContent || '')))) {
    await p.evaluate(() => { const b = document.querySelector('.w-rchips [data-v="excess"]') || document.querySelector('[data-p="wreason"][data-v="excess"]'); if (b) b.click(); else document.querySelector('.w-rbtn').click(); });
    await L.settle(p, 150);
    await p.evaluate(() => { const b = document.querySelector('.sheet [data-v="excess"]'); if (b) b.click(); });
  }
  await L.settle(p, 150);
  if (before) await before();   // after the last redraw, just before Log it
  await p.click('.w-add .nb-addbtn'); await L.settle(p, 350);
}
(async () => {
  const b = await L.start();
  let p = await L.open(b, '#/waste', { wait: 1500, extra, touch: true });
  await L.wLog(p);

  ok(await p.getAttribute('#w-amt', 'placeholder') === 'Amount (kg)', 'waste: the amount box says the unit (' + await p.getAttribute('#w-amt', 'placeholder') + ')');
  // 3 Nov 2026 (work pages redesign A): Log waste is docked above the tab bar, and the form is in its sheet
  ok(await L.docked(p, '.w-logbtn') && await p.evaluate(() => !!document.querySelector('.w-sheet #w-text')), 'waste: Log waste is docked above the tab bar and opens the form');

  await log(p, 'Chips', '500', 'kg');
  ok((await saved(p, 'Chips')).length === 1 && /500 kg\? Check the unit/.test(await txt(p, '.p-toast') || ''), 'waste: 500 kg asks first and saves nothing new');
  await p.click('.w-add .nb-addbtn'); await L.settle(p, 350);
  ok((await saved(p, 'Chips')).some(x => x.amount === 500 && x.unit === 'kg'), 'waste: a second tap logs 500 kg');
  await log(p, 'Bread', '500', 'g');
  ok((await saved(p, 'Bread')).some(x => x.amount === 500 && x.unit === 'g'), 'waste: 500 g logs straight away');
  // just after midnight the page can still be on yesterday's list (typing does not redraw): the line goes on today's
  await log(p, 'Midnight rice', '2', 'kg', () => p.evaluate(y => { window.LK_PREP.state.wDate = y; }, day(1)));
  ok((await saved(p, 'Midnight rice')).length === 1 && await p.evaluate(t => window.LK_PREP.state.wDate === t, today), 'waste: a line typed on a page still on yesterday goes on today\'s list');

  // Next on What was wasted goes to Amount, without an error
  await p.fill('#w-text', 'Lettuce'); await L.clear(p, '#w-amt');
  await p.press('#w-text', 'Enter'); await L.settle(p, 200);
  ok(await p.evaluate(() => document.activeElement && document.activeElement.id) === 'w-amt' && !/Write the amount/.test(await txt(p, '.p-toast') || ''), 'waste: Next on the item goes to Amount without a telling-off');

  // a suggestion fills unit, reason and section from the last time
  await p.fill('#w-text', 'Ric'); await L.settle(p, 250);
  // the chip is found by its name when it is tapped: a toast ending or the list's own update draws the page again and
  // builds new chips in the same place (a held button was gone by then on a slow runner; docs/flaky-tests.md)
  const sg = await p.$('[data-p="wsugg"]:text-is("Rice")');
  ok(!!sg, 'waste: typing Ric suggests Rice');
  if (sg) { await p.click('[data-p="wsugg"]:text-is("Rice")'); await L.settle(p, 250); }
  ok(await p.evaluate(() => (document.querySelector('[data-p="wunit"][aria-checked="true"]') || {}).textContent) === 'portions' && await p.inputValue('#w-sec') === 'Pans', 'waste: the suggestion fills the unit and section used last time');

  // a slip in the item still offers it (15 Nov 2026, as recipe search does); nothing is filled until it is tapped
  await p.fill('#w-text', 'Rcie'); await L.settle(p, 250);
  ok(await p.$('[data-p="wsugg"]:text-is("Rice")') !== null && await p.inputValue('#w-text') === 'Rcie', 'waste: a slip (Rcie) still suggests Rice, and the box keeps what was typed');
  await p.fill('#w-text', 'Qzxv'); await L.settle(p, 250);
  ok(!(await p.$('[data-p="wsugg"]')), 'waste: nothing near Qzxv: no suggestions');

  ok(p.errors.length === 0, 'waste: no page errors ' + p.errors.join(' | '));
  await p.context().close();

  // review, in the admin panel's wastage log: someone else saved since the log was read
  p = await L.open(b, '#/admin', { wait: 1500, extra, admin: true, who: '' });
  await L.adminTab(p, 'waste');
  await p.click('[data-p="wh-view"][data-v="reviews"]');
  await L.waitFor(p, () => !!document.querySelector('[data-p="wreview"]'));
  await p.fill('#w-ra', 'Too much rice cooked');
  await p.evaluate(a => window.__fake.write(a.k, { avoidable: 'Over-portioned chips', change: '', reviewBy: 'Bo', reviewAt: a.t }), { k: fsKey(['waste', today]), t: Date.now() + 60000 });
  await p.click('[data-p="wreview"]'); await L.settle(p, 500);
  const rv = () => p.evaluate(k => window.__fake.dump()[k] || {}, fsKey(['waste', today]));
  ok((await rv()).reviewBy === 'Bo' && /Bo saved a review/.test(await txt(p, '.w-rv-status') || '') &&
    await txt(p, '[data-p="wreview"]') === 'Replace review', 'review: a newer review by Bo is named beside the explicit Replace action');
  await p.click('[data-p="wreview"]'); await L.settle(p, 600);
  ok((await rv()).reviewBy === 'Head chef', 'review: a second tap saves the head chef\'s review (' + (await rv()).reviewBy + ')');
  ok(p.errors.length === 0, 'review: no page errors ' + p.errors.join(' | '));
  await p.context().close();

  // orders: a suggestion adds the item; the tick keeps its name; the date chip and Delivery arrived on one row
  p = await L.open(b, '#/orders', { wait: 1500, extra });
  await p.fill('#o-text', 'Dukc fat'); await L.settle(p, 250);
  ok(!!(await p.$('[data-p="osugg"]:has-text("Duck fat")')), 'orders: a slip (Dukc fat) still suggests Duck fat');
  await p.fill('#o-text', 'Duck'); await L.settle(p, 250);
  // the same for the orders chip: found by its name when it is read and tapped
  const os = '[data-p="osugg"]:has-text("Duck fat")';
  ok(!/2 tubs/.test(await p.textContent(os, { timeout: 2000 }).catch(() => '2 tubs')), 'orders: typing Duck suggests Duck fat, with no amount');
  if (await p.$(os)) { await p.click(os); await L.settle(p, 250); }
  ok(await p.inputValue('#o-text') === '' && await p.evaluate(() => Object.values(window.__fake.dump()).filter(v => v && v.text === 'Duck fat' && v.ordered === false && v.qty === '').length) === 1, 'orders: one tap on the suggestion adds Duck fat');
  // Prep's day control (‹ Today date ›, back on Orders 20 Nov 2026, the consistency sweep, step 3): one row at 390, with
  // Delivery received on the row under it (3 Nov 2026 to 20 Nov 2026: the date box alone, beside Delivery received)
  const mids = await p.evaluate(() => [...document.querySelectorAll('.o-nav [data-p="oday"], .o-nav [data-p="otoday"], .o-nav #o-day, .o-nav .o-deliv')].map(e => { const r = e.getBoundingClientRect(); return Math.round(r.top + r.height / 2); }));
  ok(mids.length === 5 && mids.slice(0, 4).every(m => Math.abs(m - mids[0]) <= 4) && mids[4] > mids[0] + 30, 'orders: the day control sits on one row at 390, Delivery received under it (' + mids + ')');
  await L.tap(p, '[data-p="otick"][data-id="o1"]'); await L.settle(p, 400);
  const lab = await p.evaluate(() => { const e = document.querySelector('[data-p="otick"][data-id="o1"]'); return e ? [e.getAttribute('aria-label'), e.getAttribute('aria-pressed')] : null; });
  ok(!lab || (lab[0] === 'Ordered: Milk' && lab[1] === 'true'), 'orders: a ticked line still reads "Ordered: Milk", pressed (' + lab + ')');
  ok(p.errors.length === 0, 'orders: no page errors ' + p.errors.join(' | '));
  await p.context().close();

  await b.close();
  L.report(R);
})();
