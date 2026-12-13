// The combined function order and the recipe calculation it shares with Prep.
// The four dated bookings and ordinary kitchen requests are synthetic.
const fs = require('fs'), vm = require('vm'), path = require('path');
const L = require('./lib'), M = require('../js/functions.js'), A = require('../js/amounts.js');
const { R, ok } = L.results();
const key = p => ['kitchens', L.PIN].concat(p).join('/');
const today = L.ymd(new Date(L.NOW)), at = (d, hm) => M.kat(d, M.hmMin(hm)), plus = n => M.addDays(today, n);
const ctx = { window: {} }; vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../js/data.js'), 'utf8'), ctx);
const D = ctx.window.LK_DATA;
// The head chef's Yumcha Platter now counts its prawn crackers (10, folded 13 Dec 2026). The checks for a line with no
// amount keep their own book copy with "handful", laid over the file the way the head chef's changes are.
const YUM = JSON.parse(JSON.stringify(D.recipes.find(r => r.id === 'yumcha-platter')));
YUM.ingredients.find(i => i.name === 'Prawn crackers').q = 'handful';
const recipeOf = id => id === 'yumcha-platter' ? YUM : D.recipes.find(r => r.id === id) || null;
const STOCK = (D.fnStock || []).map(n => n.toLowerCase()), keyOf = (name, a) => name.toLowerCase() + '|' + (a ? a.u : '?');
const cfg = {
  people: [
    { id: 'sam', name: 'Sam', role: 'sous', add: true, tick: true, del: true, active: true, fn: false },
    { id: 'ann', name: 'Ann', role: 'staff', add: true, tick: true, del: false, active: true, fn: false },
    { id: 'bo', name: 'Bo', role: 'head', add: true, tick: true, del: true, active: true, fn: false }
  ], headId: 'bo', sousIds: ['sam', 'bo'], pingIds: ['sam', 'bo'], fnIds: [], staffIds: ['sam', 'ann', 'bo'], showBadges: true
};
const SHORT = { 'pizza-platter': 'Pizza', 'aussie-platter': 'Aussie', 'vege-platter': 'Vege', 'antipasto-platter': 'Antipasto', 'yumcha-platter': 'Yumcha', 'seafood-platter': 'Seafood' };
const ln = (rid, q) => ({ rid, name: SHORT[rid] + ' Platter', unit: 'platter', spec: '', fp: '', qty: q, u: M.toU([q]) });
function fn(o) {
  const date = o.date, rounds = ['18:30'].map(x => ({ at: at(date, x), note: '' }));
  return M.derive(Object.assign({ v: 1, status: 'confirmed', name: o.name, date, start: at(date, '17:30'), loc: 'Function room', guests: 60, mode: 'all', notes: '', kc: '', kcBy: '', kcAt: 0,
    rounds, od: o.od, lines: o.lines, was: {}, chg: [], cBy: 'bo', cAt: 1, confBy: 'bo', confAt: 1, by: 'bo', upd: L.NOW - 86400000 }, {}));
}
// the booby-trapped name tests/safe-text.test.js uses: a function name others see
const P = 'Zz<i id="pwn"></i><img src=x onerror="window.__pwn=1">" data-pwn="1 \'Zz';
const SMITH = fn({ name: 'Smith 50th', date: plus(5), od: today, lines: [ln('aussie-platter', 4), ln('vege-platter', 2), ln('antipasto-platter', 3)] });
const LEE = fn({ name: 'Lee 21st', date: plus(7), od: today, lines: [ln('aussie-platter', 2), ln('yumcha-platter', 2)] });
const TRAP = fn({ name: P, date: plus(6), od: today, lines: [ln('seafood-platter', 2)] });
const stock = (f, id, more) => Object.assign({}, M.orderBody(f, id), { deleted: false, ordered: false, addedBy: 'Bo', addedById: 'bo', addedAt: L.NOW - 5 * 3600000 }, more || {});
const req = (t, q, by, ago, x) => Object.assign({ text: t, qty: q, need: '', recipes: [], addedBy: by, addedById: by.toLowerCase(), addedAt: L.NOW - ago * 60000, ordered: false, deleted: false }, x || {});
function extra(o) {
  o = o || {};
  const fns = o.fns || { smith: SMITH, lee: LEE }, lines = {};
  Object.keys(fns).forEach(id => { lines[key(['orders', today, 'lines', 'fn-' + id])] = stock(fns[id], id, (o.line || {})[id]); });
  return Object.assign({ [key(['config', 'main'])]: cfg, [key(['book', 'index'])]: { r: { 'yumcha-platter': 1 } },
    [key(['recipes', 'yumcha-platter'])]: { r: YUM, v: 1, upd: L.NOW - 3600000, by: 'bo', src: 'book', base: '', removed: false } }, ...Object.keys(fns).map(id => ({ [key(['functions', id])]: fns[id] })), lines, {
    [key(['orders', today, 'lines', 'a2'])]: req('Party pies', '1 box', 'Sam', 70),
    [key(['orders', today, 'lines', 'a3'])]: req('Sweet chilli sauce', '', 'Ann', 50, { need: 'low' }),
    [key(['orders', today, 'lines', 'a5'])]: req('Brie', '', 'Sam', 20, { need: 'out' })
  });
}
const four = {
  early: fn({ name: 'Garden lunch', date: plus(3), od: plus(-1), lines: [ln('pizza-platter', 2), ln('aussie-platter', 2), ln('yumcha-platter', 2)] }),
  party: fn({ name: 'Garden party', date: plus(6), od: today, lines: [ln('pizza-platter', 2), ln('aussie-platter', 2), ln('yumcha-platter', 1), ln('antipasto-platter', 1)] }),
  later: fn({ name: 'Garden lunch', date: plus(10), od: today, lines: [ln('pizza-platter', 2), ln('aussie-platter', 2), ln('yumcha-platter', 2)] }),
  club: fn({ name: 'Club dinner', date: plus(5), od: today, lines: [ln('aussie-platter', 3), ln('pizza-platter', 3), ln('yumcha-platter', 2), ln('vege-platter', 2), ln('antipasto-platter', 2), ln('seafood-platter', 2)] })
};
function orderFixture() {
  const docs = extra({ fns: four });
  const original = key(['orders', today, 'lines', 'fn-early']), from = four.early.od;
  const order = { ...docs[original] };
  delete docs[original];
  delete order.fn;
  docs[key(['orders', today, 'lines', 'r' + today.replace(/-/g, '') + '-fn-early'])] = {
    ...order, rolled: 1, root: 'fn-early', from: 'fn-early', rolledFrom: from, since: from, origBy: 'Bo', origAt: L.NOW - 86400000
  };
  return docs;
}
const action = name => '[data-p="fno-' + name + '"]';
const card = p => p.locator('.fno-order');
const rows = p => card(p).locator('.fno-item');
const item = (p, name) => rows(p).filter({ has: p.locator(action('split'), { hasText: name }) });
const share = (row, id) => row.locator(action('buy') + '[data-f="' + id + '"]');
const totalTick = row => row.locator(action('buy')).first();
const value = async (row) => (await row.locator('.fno-amount').first().innerText()).replace(/\s+/g, ' ').trim();
async function openCard(p) {
  await card(p).waitFor();
  const fold = card(p).locator(action('fold'));
  if (await fold.getAttribute('aria-expanded') !== 'true') await fold.click();
  await rows(p).first().waitFor();
}

(async () => {
  // 0. the sum itself (node): the same maths Prep uses, the kinds, ranges and a platter with no card
  const pure = (name, f) => { try { ok(f(), name); } catch (e) { ok(false, name + ': ' + e.message); } };
  const ents = fs => [].concat(...fs.map(f => f.lines.map(l => ({ fid: f.id || f.name, name: f.name, rid: l.rid, n: l.qty, pname: SHORT[l.rid] }))));
  const both = typeof M.platterNeeds === 'function' ? M.platterNeeds(ents([Object.assign({ id: 'smith' }, SMITH), Object.assign({ id: 'lee' }, LEE)]), recipeOf, A, keyOf, STOCK) : { items: [] };
  const by = n => both.items.find(e => e.name === n);
  pure('sum: Party pies add up across platters and functions, 72 pieces (48 Smith 50th, 24 Lee 21st)', () => { const e = by('Party pies'); return e.read && e.n === 72 && e.u === 'pieces' && e.per.smith.n === 48 && e.per.lee.n === 24 && e.kind === 'order'; });
  pure('sum: 23 items to order for both, 18 for Smith 50th alone', () => both.items.filter(e => e.kind === 'order').length === 23 &&
    M.platterNeeds(ents([SMITH]), recipeOf, A, keyOf, STOCK).items.filter(e => e.kind === 'order').length === 18);
  pure('sum: a house recipe (Tomato sauce, linked) is made, a kept sauce (BBQ sauce, fnStock) is check', () => by('Tomato sauce').kind === 'made' && by('BBQ sauce').kind === 'check' && by('Sweet chilli sauce').n === 20);
  pure('sum: "handful" is never read: amount to come', () => { const e = by('Prawn crackers'); return !e.read && !e.ranged; });
  pure('sum: a range on the card ("6-8ea") adds up both ends, never read as one amount', () => { const e = M.platterNeeds([{ fid: 'x', name: 'X', rid: 'seafood-platter', n: 6, pname: 'Seafood' }], recipeOf, A, keyOf, STOCK).items.find(i => i.name === 'Scallops'); return !e.read && e.ranged && e.lo === 36 && e.n === 48 && e.u === 'pieces'; });
  pure('sum: a platter with no card is named, not left out quietly', () => { const r = M.platterNeeds([{ fid: 'x', name: 'X', rid: 'no-such-platter', n: 2, pname: 'Mystery' }], recipeOf, A, keyOf, STOCK); return r.items.length === 0 && r.missing.join() === 'Mystery'; });
  pure('sum: no platters, nothing', () => M.platterNeeds([], recipeOf, A, keyOf, STOCK).items.length === 0);

  const b = await L.start(); let p;
  async function step(name, task) {
    try { await task(); }
    catch (e) { ok(false, name + ': ' + String(e.message || e).split('\n')[0]); }
    finally { if (p) { ok(!p.errors.length, name + ': no browser errors ' + p.errors.join(' | ')); await p.context().close(); p = null; } }
  }

  await step('four bookings and an ordinary request', async () => {
    p = await L.open(b, '#/orders', { who: 'sam', extra: orderFixture() });
    await card(p).waitFor();
    ok(await card(p).count() === 1 && await rows(p).count() === 0, 'one combined order starts folded');
    ok(await p.locator('.o-main [data-ln$="/fn-party"]').count() === 0, 'a matched reminder appears only in the combined order');
    const request = p.locator('.o-main [data-ln$="/a2"]');
    ok(await request.isVisible() && /1 box/.test(await request.innerText()), 'the existing request for a box of pies stays separate');
    await openCard(p);
    ok(await rows(p).count() === 32, 'all four functions together have 32 distinct items to buy');
    let pies = item(p, 'Party pies');
    ok(/^108 pieces/.test(await value(pies)), 'nine Aussie platters need 108 party pies (12 each), excluding the separate box');
    ok(/^4.5 slabs/.test(await value(item(p, 'Margherita pizza'))) && /^13 whole/.test(await value(item(p, 'Garlic bread'))), 'shared fractional pizza slabs and garlic bread add up across cards');
    ok(/12 (?:to |[-–] ?)16 pieces/.test(await value(item(p, 'Scallops'))) && /amount to come/i.test(await value(item(p, 'Sweet potato chips'))), 'the order preserves both ends of a range and an unquantified card');
    const checks = card(p).locator(action('reference') + '[data-v="check"]'), made = card(p).locator(action('reference') + '[data-v="made"]');
    await checks.click();
    ok(await checks.locator('..').locator('li').count() === 5 && /BBQ sauce.*22/.test(await checks.locator('..').innerText()),
      'stock checks keep their own quantities and stay outside the 32 purchases');
    await made.click();
    ok(await made.locator('..').locator('li').count() === 3 && /Tartare sauce.*4/.test(await made.locator('..').innerText()),
      'the three house preparations stay separate, including four portions of tartare');
    await pies.locator(action('split')).click();
    const datedLunches = await p.evaluate(dates => dates.map(date => new Date(date + 'T12:00:00').toLocaleDateString('en-AU',
      { weekday: 'short', day: 'numeric', month: 'short' })), [four.early.date, four.later.date]);
    const breakdown = await pies.innerText();
    ok(await share(pies, 'early').count() === 1 && await share(pies, 'later').count() === 1 &&
      datedLunches.every(date => breakdown.includes('Garden lunch · ' + date)), 'the two same-named lunches have separate dated shares');
    await share(pies, 'early').click();
    await L.waitFor(p, () => /^84 pieces/.test(document.querySelector(
      '.fno-item:has([data-p="fno-split"][aria-label$="quantities for Party pies"]) .fno-amount'
    )?.textContent || ''));
    ok(/^84 pieces/.test(await value(pies)), 'ordering the overdue lunch’s 24 leaves 84 pies');
    const reqPath = key(['orders', today, 'lines', 'a2']);
    ok(await p.evaluate(k => !window.__fake.dump()[k].ordered, reqPath), 'the box on the regular list remains open');
    await p.reload();
    await openCard(p);
    pies = item(p, 'Party pies');
    ok(/^84 pieces/.test(await value(pies)), 'a fresh page recovers the purchased share');
    await totalTick(pies).click();
    await L.settle(p, 450);
    ok(await totalTick(pies).getAttribute('aria-pressed') === 'true' && /^108 pieces/.test(await value(pies)),
      'the combined tick finishes the three remaining shares');
    await pies.locator(action('split')).click();
    for (const id of Object.keys(four)) ok(await share(pies, id).getAttribute('aria-pressed') === 'true', 'the purchase is reflected on ' + id);
    await card(p).locator(action('undo')).first().click();
    await L.settle(p, 400);
    ok(/^84 pieces/.test(await value(pies)), 'Undo restores just the 84 left after the last tap');
    await request.locator('.nb-box').click();
    await L.waitFor(p, k => window.__fake.dump()[k].ordered, reqPath);
    ok(/^84 pieces/.test(await value(pies)), 'ordering the separate box does not satisfy any function shares');
    ok(!await L.overflow(p), 'the open phone list fits at 390 px');
  });

  await step('confirmation and failed purchase', async () => {
    p = await L.open(b, '#/orders', { who: 'sam', extra: orderFixture() });
    await openCard(p);
    const crackers = item(p, 'Prawn crackers');
    await totalTick(crackers).click();
    const confirm = card(p).locator(action('check'));
    ok(await confirm.isVisible() && await totalTick(crackers).getAttribute('aria-pressed') !== 'true',
      'a handful quantity needs a separate confirmation before it is marked ordered');
    await confirm.click();
    await L.settle(p, 500);
    ok(await totalTick(crackers).getAttribute('aria-pressed') === 'true', 'checking the unknown quantity records the purchase');
    await card(p).locator(action('undo')).first().click();
    await L.settle(p, 300);
    const pies = item(p, 'Party pies');
    await p.evaluate(() => { window.__fake.mode = 'deny'; });
    await totalTick(pies).click();
    await L.settle(p, 550);
    ok(/^108 pieces/.test(await value(pies)) && await totalTick(pies).getAttribute('aria-pressed') !== 'true',
      'a refused write cannot mark the pies ordered');
    await p.evaluate(() => { window.__fake.mode = 'ok'; });
    await totalTick(pies).click(); await L.settle(p, 500);
    ok(await totalTick(pies).getAttribute('aria-pressed') === 'true', 'the same ingredient can be retried after the failed write');
  });

  await step('bulk order and a later booking edit', async () => {
    const fixture = extra({ fns: { lee: LEE } });
    p = await L.open(b, '#/orders', { who: 'sam', extra: fixture });
    await openCard(p);
    await card(p).locator(action('bulk')).click();
    const confirm = card(p).locator(action('confirm'));
    ok(await confirm.isVisible() && /prawn crackers/i.test(await confirm.locator('..').innerText()),
      'bulk confirmation warns about the unquantified crackers');
    await confirm.click();
    const linePath = key(['orders', today, 'lines', 'fn-lee']);
    await L.waitFor(p, k => window.__fake.dump()[k].ordered === true, linePath);
    ok(await p.evaluate(k => !window.__fake.dump()[k].ordered, key(['orders', today, 'lines', 'a2'])),
      'finishing all the ingredients completes the function stock row and leaves the ordinary request open');
    await card(p).locator(action('undo')).first().click();
    await L.waitFor(p, k => !window.__fake.dump()[k].ordered, linePath);
    const pies = item(p, 'Party pies');
    await totalTick(pies).click(); await L.settle(p, 400);
    const more = { ...LEE, v: 2, lines: [ln('aussie-platter', 3), ln('yumcha-platter', 2)] };
    more.effects = M.effects(more, 'lee');
    await p.evaluate(([bookingPath, f, orderPath, line]) => {
      window.__fake.write(bookingPath, f);
      window.__fake.write(orderPath, line);
    }, [key(['functions', 'lee']), more, linePath, stock(more, 'lee')]);
    await L.waitFor(p, () => [...document.querySelectorAll('.fno-item')].some(el =>
      /Party pies/.test(el.textContent) && /12 pieces/.test(el.querySelector('.fno-amount')?.textContent || '')));
    ok(/^12 pieces/.test(await value(pies)), 'increasing two Aussie platters to three after buying 24 pies asks for the extra 12');
  });

  await step('a larger tracked booking after its first purchase', async () => {
    const original = fn({ name: 'Club lunch', date: plus(2), od: today, lines: [ln('aussie-platter', 2)] });
    p = await L.open(b, '#/orders', { who: 'sam', extra: extra({ fns: { club: original } }) });
    const orderPath = key(['orders', today, 'lines', 'fn-club']);
    const bookingPath = key(['functions', 'club']);
    const historyPath = key(['fnorders', 'club']);
    const receiptPath = key(['fnsent', 'stock_club_' + today]);
    const finish = async () => {
      await card(p).locator(action('bulk')).click();
      await card(p).locator(action('confirm')).click();
    };
    await openCard(p);
    await finish();
    await L.waitFor(p, path => window.__fake.dump()[path]?.ordered === true, receiptPath);
    const before = await p.evaluate(([order, history]) => {
      const docs = window.__fake.dump();
      return { orderedAt: docs[order].orderedAt, coverage: docs[history].coverage };
    }, [orderPath, historyPath]);
    const more = { ...original, v: 2, lines: [ln('aussie-platter', 3)], upd: before.orderedAt + 1 };
    more.effects = M.effects(more, 'club');
    await p.evaluate(({ booking, f, order, addedAt }) => {
      window.__fake.write(booking, f);
      const old = window.__fake.dump()[order];
      window.__fake.write(order, { ...old, ...window.LK_FN.M.orderBody(f, 'club'), addedAt });
    }, { booking: bookingPath, f: more, order: orderPath, addedAt: more.upd });
    await L.waitFor(p, () => /^12 pieces/.test(document.querySelector(
      '.fno-item:has([data-p="fno-split"][aria-label$="quantities for Party pies"]) .fno-amount'
    )?.textContent || ''));
    await p.locator('#fn-band .fn-t-order').waitFor();
    await finish();
    await L.waitFor(p, ({ order, receipt, old }) => {
      const docs = window.__fake.dump();
      return docs[order].orderedAt > old && docs[receipt]?.stock?.['aussie-platter'] === 3 && docs[receipt].ordered;
    }, { order: orderPath, receipt: receiptPath, old: before.orderedAt });
    await L.waitFor(p, () => !document.querySelector('#fn-band .fn-t-order'));
    ok(await card(p).getByText(/All listed ingredients ordered/).isVisible(),
      'finishing the larger booking refreshes its confirmation and clears the reminder');
    await card(p).locator(action('undo')).first().click();
    await L.waitFor(p, ({ order, history, receipt, before }) => {
      const docs = window.__fake.dump();
      const saved = docs[history]?.coverage || {};
      return docs[order].orderedAt === before.orderedAt && docs[receipt]?.ordered === false &&
        Object.keys(saved).length === Object.keys(before.coverage).length &&
        Object.keys(saved).every(k => JSON.stringify(saved[k]) === JSON.stringify(before.coverage[k]));
    }, { order: orderPath, history: historyPath, receipt: receiptPath, before });
    await p.locator('#fn-band .fn-t-order').waitFor();
    ok(/^12 pieces/.test(await value(item(p, 'Party pies'))),
      'Undo restores the old order timestamp and bought quantities and reopens the reminder');
  });

  await step('progress read fails and recovers', async () => {
    p = await L.open(b, '#/prep', { who: 'sam', extra: orderFixture() });
    await p.evaluate(() => { window.__fake.denyListen = /\/fnorders$/; });
    await p.goto(L.BASE + '#/orders');
    const retry = card(p).locator(action('retry'));
    await retry.waitFor();
    ok(/Could not load ordering progress/.test(await card(p).innerText()) && !await card(p).locator(action('fold')).count(),
      'an unreadable purchase record does not look like zero bought');
    const request = p.locator('.o-main [data-ln$="/a2"] .nb-box');
    ok(await request.isEnabled(), 'ordinary requests stay usable when purchase progress is unavailable');
    await p.evaluate(() => { window.__fake.denyListen = null; });
    await retry.click();
    await openCard(p);
    ok(/^108 pieces/.test(await value(item(p, 'Party pies'))), 'retry recovers the correct quantities');
  });

  await step('a mixed booking needs a manual stock check', async () => {
    const mixed = fn({ name: 'Mixed menu lunch', date: plus(3), od: today, lines: [
      ln('pizza-platter', 2), { ...ln('pizza-platter', 1), rid: 'retired-menu-platter', name: 'Retired menu platter' }
    ] });
    p = await L.open(b, '#/orders', { who: 'sam', extra: extra({ fns: { mixed } }) });
    await openCard(p);
    const list = card(p), manual = list.locator(action('manual-check') + '[data-f="mixed"]');
    const linePath = key(['orders', today, 'lines', 'fn-mixed']);
    async function showBooking() {
      if (await list.locator(action('roster')).getAttribute('aria-expanded') === 'false') await list.locator(action('roster')).click();
      const booking = list.locator(action('booking') + '[data-f="mixed"]');
      if (await booking.getAttribute('aria-expanded') === 'false') await booking.click();
    }
    await showBooking();
    ok(await rows(p).count() === 3 && /retired menu/i.test(await list.innerText()) && !await manual.count(),
      'a removed recipe is named, and the manual stock check is unavailable while known ingredients are outstanding');
    await list.locator(action('bulk')).click();
    await list.locator(action('confirm')).click();
    await manual.waitFor();
    ok(await p.evaluate(k => !window.__fake.dump()[k].ordered, linePath),
      'buying every known pizza ingredient leaves the mixed booking open for a manual check');
    await manual.click();
    await L.waitFor(p, k => window.__fake.dump()[k].ordered === true, linePath);
    await list.locator(action('undo')).first().click();
    await L.waitFor(p, k => !window.__fake.dump()[k].ordered, linePath);
    await p.reload(); await openCard(p); await showBooking();
    ok(await manual.isVisible() && await totalTick(item(p, 'Garlic bread')).getAttribute('aria-pressed') === 'true',
      'after Undo and reload the manual check is available again and the pizza purchase stays recorded');
  });

  await step('covered items with an open correction', async () => {
    const pizza = fn({ name: 'Club lunch', date: plus(4), od: today, lines: [ln('pizza-platter', 2)] });
    p = await L.open(b, '#/orders', { who: 'sam', extra: extra({ fns: { pizza } }) });
    await openCard(p);
    const list = card(p), original = key(['orders', today, 'lines', 'fn-pizza']);
    await list.locator(action('bulk')).click(); await list.locator(action('confirm')).click();
    await L.waitFor(p, k => window.__fake.dump()[k].ordered === true, original);
    const notice = 'fn-pizza-' + today.replace(/-/g, ''), noticePath = key(['orders', today, 'lines', notice]);
    const changed = { ...stock(pizza, 'pizza'), ...M.orderBody(pizza, 'pizza', 'Function stock changed') };
    await p.evaluate(([k, v]) => window.__fake.write(k, v), [noticePath, changed]);
    await list.locator(action('roster')).click();
    await list.locator(action('booking') + '[data-f="pizza"]').click();
    const manual = list.locator(action('manual-check') + '[data-f="pizza"]');
    await manual.waitFor();
    ok(await totalTick(item(p, 'Garlic bread')).getAttribute('aria-pressed') === 'true',
      'a later correction for covered stock does not ask the kitchen to buy the ingredients twice');
    await manual.click();
    await L.waitFor(p, k => window.__fake.dump()[k].ordered === true, noticePath);
    ok(await p.evaluate(k => window.__fake.dump()[k].ordered === true, original),
      'checking the correction finishes its reminder and keeps the original purchase');
  });

  await step('legacy completion', async () => {
    const fns = extra({ fns: { smith: SMITH, lee: LEE }, line: { smith: { ordered: true, orderedAt: L.NOW, orderedBy: 'Sam', orderedById: 'sam' } } });
    p = await L.open(b, '#/orders', { who: 'sam', extra: fns });
    await openCard(p);
    ok(/^24 pieces/.test(await value(item(p, 'Party pies'))), 'a previously completed stock order never asks for its pies again');
    const covered = await p.evaluate(k => window.__fake.dump()[k].ordered, key(['orders', today, 'lines', 'fn-smith']));
    ok(covered, 'opening the order preserves the completed legacy tick');
    ok(!await p.locator('.fno-legacy-review').count(), 'an unchanged whole-booking tick needs no supplier review');
    const more = { ...SMITH, v: 2, lines: [ln('aussie-platter', 6)] };
    const rowKey = key(['orders', today, 'lines', 'fn-smith']), progressKey = key(['fnorders', 'smith']);
    await p.evaluate(([bookingPath, booking, linePath, line]) => {
      window.__fake.write(bookingPath, booking);
      window.__fake.write(linePath, line);
    }, [key(['functions', 'smith']), more, rowKey,
      stock(more, 'smith', { ordered: true, orderedAt: L.NOW - 20 * 60000, orderedBy: 'Sam', addedAt: L.NOW - 60000 })]);
    const notice = p.locator('.fno-legacy-review');
    await notice.waitFor();
    ok((await notice.innerText()).includes('6 Aussie Platter') && /^24 pieces/.test(await value(item(p, 'Party pies'))),
      'a whole-booking tick amended after purchase stays visible for manual review without assuming any ingredient purchase');
    ok(await p.evaluate(([line, history]) => window.__fake.dump()[line].ordered && !window.__fake.dump()[history], [rowKey, progressKey]),
      'the manual review preserves the original whole-booking tick and creates no ingredient history');
  });

  await step('stock change and cancellation notices', async () => {
    const fns = extra({ fns: { smith: SMITH, lee: LEE } });
    const changed = { ...SMITH, lines: [ln('aussie-platter', 6)], v: 2 };
    fns[key(['functions', 'smith'])] = changed;
    const notice = 'fn-lee-x' + today.replace(/-/g, '');
    fns[key(['orders', today, 'lines', notice])] = { ...stock(LEE, 'lee'), ...M.orderBody(LEE, 'lee', 'Function cancelled, check the order') };
    p = await L.open(b, '#/orders', { who: 'sam', extra: fns });
    await openCard(p);
    ok(/^24 pieces/.test(await value(item(p, 'Party pies'))), 'an old reminder with different quantities cannot add new quantities to an old order');
    ok(await p.locator('.o-main [data-ln$="/fn-smith"]').isVisible() && await p.locator('.o-main [data-ln$="/' + notice + '"]').isVisible(),
      'an outdated stock line and an explicit cancellation notice remain visible separately');
    await p.evaluate(([k, old]) => window.__fake.write(k, { ...old, status: 'cancelled', od: '', canAt: window.LK_TIME.now(), canBy: 'bo', v: 2 }), [key(['functions', 'lee']), LEE]);
    await L.waitFor(p, () => !document.querySelector('.fno-order'));
    ok(await card(p).count() === 0, 'cancelling the last matching function removes its calculated ingredient list');
  });

  await step('staff and safe text', async () => {
    p = await L.open(b, '#/orders', { who: 'ann', extra: extra({ fns: { smith: SMITH, trap: TRAP } }) });
    await openCard(p);
    const seafood = item(p, 'Scallops'); await seafood.locator(action('split')).click();
    ok((await seafood.innerText()).includes(P), 'staff can see the dated split including a function name that contains markup');
    ok(!await card(p).locator('#pwn,img,[data-pwn]').count() && !(await p.evaluate(() => window.__pwn)), 'a function name stays text');
    ok(!await card(p).locator(action('buy') + ':enabled').count() && !await card(p).locator(action('bulk') + ':enabled').count(), 'staff can read ingredients without ordering them');
  });

  const nine = {};
  for (let i = 1; i <= 9; i++) {
    nine['lunch' + i] = fn({ name: 'Lunch ' + i, date: plus(3), od: today, lines: [ln('aussie-platter', 1)] });
  }
  const progressPaths = Object.keys(nine).map(id => key(['fnorders', id]));
  async function savedCount(page, n) {
    await L.waitFor(page, ({ paths, n }) => {
      const docs = window.__fake.dump();
      return paths.filter(k => Object.keys(docs[k]?.coverage || {}).length > 0).length === n;
    }, { paths: progressPaths, n });
  }
  await step('nine bookings on one purchase and Undo', async () => {
    p = await L.open(b, '#/orders', { who: 'sam', extra: extra({ fns: nine }) });
    await openCard(p);
    const pies = item(p, 'Party pies');
    await totalTick(pies).click();
    await savedCount(p, 9);
    ok(await totalTick(pies).getAttribute('aria-pressed') === 'true', 'one tap buys all nine bookings in bounded transactions');
    await card(p).locator(action('undo')).first().click();
    await savedCount(p, 0);
    ok(await p.evaluate(paths => paths.every(k => window.__fake.dump()[k].rev === 2), progressPaths), 'Undo reverses both chunks once');
  });
  await step('partial nine-booking purchase and retry', async () => {
    p = await L.open(b, '#/orders', { who: 'sam', extra: extra({ fns: nine }) });
    await openCard(p);
    const pies = item(p, 'Party pies');
    await p.evaluate(() => { window.__fake.denyReads = /\/fnorders\/lunch9$/; });
    await totalTick(pies).click();
    const retry = card(p).getByRole('button', { name: /Retry remaining/i }).first();
    await retry.waitFor();
    await savedCount(p, 8);
    ok(/^12 pieces/.test(await value(pies)), 'a failed second chunk leaves only the ninth booking to buy');
    const notice = await retry.locator('..').innerText();
    ok(/8/.test(notice) && /1/.test(notice), 'the partial result gives both saved and outstanding booking counts');
    await p.evaluate(() => { delete window.__fake.denyReads; });
    await retry.click();
    await savedCount(p, 9);
    ok(await p.evaluate(paths => paths.every(k => window.__fake.dump()[k].rev === 1), progressPaths), 'retry saves only the outstanding booking');
    await card(p).locator(action('undo')).first().click();
    await savedCount(p, 0);
    ok(await p.evaluate(paths => paths.every(k => window.__fake.dump()[k].rev === 2), progressPaths), 'Undo after a retry covers the whole purchase');
  });

  for (const width of [768, 1280]) {
    await step(width + ' open', async () => {
      p = await L.open(b, '#/orders', { who: 'sam', extra: orderFixture(), width, height: 900 });
      await openCard(p);
      await item(p, 'Party pies').locator(action('split')).click();
      ok(await share(item(p, 'Party pies'), 'early').isVisible() && !await L.overflow(p), width + ' px open split fits the page');
    });
  }

  await b.close();
  L.report(R);
})().catch(e => { console.error(e); process.exit(1); });
