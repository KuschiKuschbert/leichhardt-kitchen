// Names staff see (30 Dec 2026, docs/order-names.md): the head chef names what staff order; one item is one button, one
// line on the list and one row on the supplier's list. The nightly copy and its field list are checked in learn.test.js.
const L = require('./lib');
const F = require('./order-names-fixture');
const { R, ok } = L.results();
const NAMES = F.key(['summary', 'ordnames']), LEARNT = F.key(['summary', 'ordlearned']);
const dump = p => p.evaluate(() => window.__fake.dump());
const at = (d, sid, id) => d[F.key(['suppliers', sid])].items.find(i => i.id === id).aliases;
const CUT = Date.parse('2026-11-10T18:00:00Z');   // 04:00 Queensland time
const row = (p, t) => p.locator('.on-row').filter({ has: p.locator('[data-on-name][value="' + t + '"], [data-on-name][placeholder="' + t + '"]') }).first();
const open = async (b, hash, o) => L.open(b, hash, Object.assign({ who: 'bo', extra: F.extra(), clock: F.clock, wait: 1500 }, o || {}));
const names = async p => { await p.waitForSelector('.on-row', { timeout: 8000 }); };
const said = async (p, re) => L.waitFor(p, s => new RegExp(s).test((document.querySelector('.p-toast, .toast') || {}).textContent || ''), re.source, 6000);

(async () => {
  const b = await L.start();
  let p = await open(b, '#/orders');
  await p.click('.on-link'); await names(p);
  ok(await p.evaluate(() => location.hash === '#/order-names' && [...document.querySelectorAll('.tabbar a[aria-current], .pnav a[aria-current]')].every(a => a.textContent === 'Orders')), 'the line under the order list opens Names staff see, still on the Orders tab');
  ok((await p.locator('.on-row').first().locator('[data-on-name]').getAttribute('placeholder')) === 'Lemons', 'most ordered first');
  const reads = await p.evaluate(() => window.__fake.reads.filter(r => /summary\/ordnames|\/suppliers/.test(r)).length);
  ok(reads === 2, 'opening the page reads the names once and the supplier lists once (' + reads + ')');

  // one tap
  await row(p, 'Paper towel').locator('[data-on="use"]').click(); await said(p, /Named Paper towel/);
  let d = await dump(p);
  ok(d[NAMES].v === 1 && d[NAMES].by === 'bo' && JSON.stringify(d[NAMES].items) === '[{"name":"Paper towel","also":[]}]', 'one tap on Use names the item: ' + JSON.stringify(d[NAMES].items));
  ok(await row(p, 'Paper towel').locator('.on-done').count() === 1, 'the row says Named');

  // typed, and joined with staff's other word for it
  await row(p, 'Cos lettuce').locator('[data-on-name]').fill('Lettuce, cos'); await p.keyboard.press('Enter'); await said(p, /Named Lettuce, cos/);
  await row(p, 'Cos').locator('[data-on-name]').fill('lettuce,  cos'); await row(p, 'Cos').locator('[data-on="save"]').click();
  ok(/Another item is already called Lettuce, cos\. Choose a different name\./.test(await p.textContent('.on-err')) && await p.locator('[data-on="use"][data-r="cos"]').count() === 0, 'a name another item has is refused, with no Use beside it');
  ok((await dump(p))[NAMES].v === 2, 'and nothing is saved');
  await p.click('[data-on="join"]'); await said(p, /Joined to Lettuce, cos/);
  d = await dump(p);
  ok(JSON.stringify(d[NAMES].items[1]) === '{"name":"Lettuce, cos","also":["Cos lettuce","cos"]}', 'It is the same item joins staff\'s words: ' + JSON.stringify(d[NAMES].items[1]));
  ok(['Cos lettuce', 'Lettuce, cos', 'cos'].every(w => at(d, 'greens', 'g1').includes(w)), 'the supplier row knows the name and every word: ' + at(d, 'greens', 'g1'));
  ok((await row(p, 'Lettuce, cos').locator('.on-uses').textContent()).endsWith('40'), 'one row, both counts added');
  await p.locator('.p-toast button, .toast button').filter({ hasText: 'Undo' }).click(); await said(p, /Put back/);
  d = await dump(p);
  ok(JSON.stringify(d[NAMES].items[1]) === '{"name":"Lettuce, cos","also":["Cos lettuce"]}' && !at(d, 'greens', 'g1').includes('cos'), 'Undo takes the join back, on the supplier row too');

  // two supplier items go by one word: the head chef picks the one they order
  ok(/On 2 supplier items\. Which one do you order\?/.test(await row(p, 'Chips').locator('.on-sup').textContent()), 'a word on two supplier items asks which one');
  await row(p, 'Chips').locator('[data-on="choose"]', { hasText: 'STRAIGHT' }).click(); await said(p, /is CHIP STRAIGHT CUT/);
  d = await dump(p);
  ok(at(d, 'greens', 'g3').includes('chips') && !at(d, 'dry', 'd3').length, 'the chosen item keeps the word and the other lets it go');

  // not on a list: found by a chef, not guessed
  await row(p, 'Lemons').locator('[data-on="find"]').click(); await p.fill('#on-find', 'lemon'); await p.click('#on-found [data-on="choose"]'); await said(p, /Lemons is LEMON 88 COUNT/);
  ok(at(await dump(p), 'greens', 'g2').includes('Lemons'), 'Find it puts staff\'s word on the supplier item');

  // refused: what was typed stays
  await row(p, 'Garlic').locator('[data-on-name]').fill('Garlic, peeled');
  await p.evaluate(() => { window.__fake.deny = /ordnames/; }); await p.locator('[data-on="save"]').click();
  await p.waitForSelector('.on-err');
  ok(/Not saved/.test(await p.textContent('.on-err')) && await p.locator('[data-on-name][value="Garlic, peeled"]').count() === 1 && await p.evaluate(() => LK_ORDER_NAMES.dirty() && LK_PREP.dirtyForUpdate()), 'a refused save says so, keeps the typed name and counts as unsaved work');
  await p.evaluate(() => { window.__fake.deny = null; });

  // another device named something first
  await p.evaluate(k => { const all = window.__fake.dump(), v = all[k]; all[k] = Object.assign({}, v, { v: v.v + 1, items: v.items.concat({ name: 'Milk', also: [] }) }); }, NAMES);
  await p.locator('[data-on="save"]').click(); await L.waitFor(p, () => /another device/.test((document.querySelector('.on-err') || {}).textContent || ''), null, 6000);
  await names(p); await p.locator('[data-on="save"]').click(); await said(p, /Named Garlic, peeled/);
  ok((d = await dump(p))[NAMES].items.some(x => x.name === 'Milk') && d[NAMES].items.some(x => x.name === 'Garlic, peeled'), 'a second device\'s name is kept: the page reads again, then saves');

  // Orders on this device, at once
  await p.evaluate(() => { location.hash = '#/orders'; }); await p.waitForSelector('[data-p="o-write"]'); await p.click('[data-p="o-write"]'); await p.waitForSelector('.o-sheet .o-chip');
  const chips = await p.$$eval('#o-regs .o-chip', e => e.map(x => x.getAttribute('data-t')));
  ok(chips.includes('Lettuce, cos') && !chips.includes('Cos lettuce') && chips.includes('Garlic, peeled'), 'the buttons say the names: ' + chips.join(' | '));
  await p.fill('#o-text', 'cos l'); await L.settle(p, 200);
  ok((await p.$$eval('#o-sugg .o-chip', e => e.map(x => x.getAttribute('data-t')))).join() === 'Lettuce, cos', 'staff\'s old word finds the item, by its name, once');
  await p.click('#o-sugg .o-chip'); await L.settle(p, 500);
  let line = Object.values(await dump(p)).filter(v => v && v.text === 'Lettuce, cos');
  ok(line.length === 1 && line[0].orig === '', 'a tapped name goes on the list as it is, with no spelling fix');
  await p.fill('#o-text', 'Cos lettuce'); await p.click('.o-sheet .nb-addbtn'); await L.settle(p, 500);
  ok(/already on the list/.test(await p.textContent('body')) && !Object.values(await dump(p)).some(v => v && v.text === 'Cos lettuce' && v.addedBy), 'the old word typed in full is the same item, already on the list');
  ok(p.errors.length === 0, 'no page errors ' + p.errors.join(' | '));
  await p.context().close();

  // Change name on a line, and the page on a phone
  p = await open(b, '#/orders', { width: 390, height: 844, touch: true });
  await p.locator('.nb-row', { hasText: 'Milk' }).locator('[data-lm="open"]').click(); await p.click('[data-lm="name"]'); await names(p); await L.settle(p, 400);
  ok(await p.locator('.on-row').first().locator('[data-on-name]').getAttribute('placeholder') === 'Milk' && await p.evaluate(() => document.activeElement.hasAttribute('data-on-name')), 'Change name on a line opens the page on that item, ready to type');
  ok(!(await L.overflow(p)) && await p.evaluate(() => [...document.querySelectorAll('.on-page button')].every(e => e.getBoundingClientRect().height >= 44)), '390 px: no sideways scroll, every button at least 44 px');
  await p.context().close();

  // staff: the names arrive with last night's summary, with no read of their own, and nothing leads to the page
  const sum = { [LEARNT]: { day: F.today, at: F.clock - 3600000, namesAt: F.clock - 7200000, names: [{ name: 'Lettuce, cos', also: ['Cos lettuce', 'cos'], supplier: 'x' }],
    items: [{ id: 'cos-lettuce', text: 'Cos lettuce', uses: 28, dow: { 2: 6 } }, { id: 'cos', text: 'cos', uses: 12, dow: { 2: 4 } }, { id: 'garlic', text: 'Garlic', uses: 9, dow: { 2: 4 } }] } };
  for (const who of ['ann', 'sam']) {
    p = await open(b, '#/orders', { who, extra: F.extra(sum) });
    await p.click('[data-p="o-write"]'); await p.waitForSelector('.o-sheet .o-chip');
    ok((await p.$$eval('#o-regs .o-chip', e => e.map(x => x.getAttribute('data-t')))).join() === 'Lettuce, cos,Garlic', who + ': two old words are one button with the name');
    ok(await p.evaluate(() => !window.__fake.reads.some(r => /ordnames/.test(r)) && !document.querySelector('.on-link') && !/supplier/.test(localStorage.getItem('lk.ord.learned').replace(/"tag".*?,/, ''))), who + ': no extra read, no way in, and only names are kept');
    await p.evaluate(() => { location.hash = '#/order-names'; }); await L.settle(p, 700);
    ok(/Head chef only/.test(await p.textContent('#main')) && await p.evaluate(() => !window.LK_ORDER_NAMES), who + ': the address shows Head chef only and loads nothing');
    await p.context().close();
  }

  // a lock keeps what the head chef typed; another person starts empty
  p = await open(b, '#/order-names'); await names(p);
  await row(p, 'Garlic').locator('[data-on-name]').fill('Garlic, peeled');
  await p.evaluate(() => LK_PREP.signOut(true)); await L.settle(p, 500);
  ok(await p.evaluate(() => !LK_ORDER_NAMES.dirty() && !document.querySelector('.on-row')), 'signing out clears the typed name and the lists');
  await p.context().close();
  // what the review found (30 Dec 2026): Undo, words coming back, and typed words kept
  const learnt = { [LEARNT]: { day: F.today, at: F.clock - 3600000, namesAt: F.clock - 7200000, names: [{ name: 'Lettuce, cos', also: ['Cos lettuce', 'cos'] }, { name: 'Milk', also: ['moo'] }, { name: 'Milkfish', also: [] }],
    items: [{ id: 'cos-lettuce', text: 'Cos lettuce', uses: 28, dow: { 2: 6 } }, { id: 'cos', text: 'cos', uses: 12, dow: { 2: 4 } }, { id: 'chips', text: 'chips', uses: 26, dow: { 2: 5 } }, { id: 'milkfish', text: 'Milkfish', uses: 40, dow: {} }, { id: 'moo', text: 'moo', uses: 3, dow: {} }] },
    [NAMES]: { v: 3, at: F.clock - 7200000, by: 'bo', items: [{ name: 'Lettuce, cos', also: ['Cos lettuce', 'cos'] }, { name: 'Milk', also: ['moo'] }, { name: 'Milkfish', also: [] }] } };
  p = await open(b, '#/order-names', { extra: F.extra(learnt) }); await names(p);
  await row(p, 'Lettuce, cos').locator('[data-on="off-open"]').click(); await p.locator('[data-on="off"][data-w="cos"]').click(); await said(p, /cos is no longer/);
  ok(await row(p, 'Cos').count() === 1 && /12$/.test(await row(p, 'Cos').locator('.on-uses').textContent()) && /28$/.test(await row(p, 'Lettuce, cos').locator('.on-uses').textContent()), 'a word taken off is its own row again, with its own count');
  await p.evaluate(k => { const all = window.__fake.dump(), v = all[k]; all[k] = Object.assign({}, v, { v: v.v + 1, items: v.items.concat({ name: 'Eggs', also: [] }) }); }, NAMES);
  const slip = p.locator('.p-toast button, .toast button').filter({ hasText: 'Undo' });
  await p.evaluate(() => { location.hash = '#/orders'; }); await L.settle(p, 300); await p.evaluate(() => { location.hash = '#/order-names'; }); await names(p);
  if (await slip.count()) { await slip.click(); await said(p, /Not undone/); }
  ok((await dump(p))[NAMES].items.some(x => x.name === 'Eggs'), 'Undo never takes away a name another device saved since');
  await row(p, 'Chips').locator('[data-on-name]').fill('Chips, straight cut'); await row(p, 'Chips, straight cut').count();
  await p.locator('[data-on="choose"]', { hasText: 'STRAIGHT' }).click(); await said(p, /is CHIP STRAIGHT CUT/);
  ok(await p.locator('[data-on-name][value="Chips, straight cut"]').count() === 1, 'picking the supplier item keeps the name still being typed');
  await p.locator('[data-on="save"]').click(); await said(p, /Named Chips, straight cut/);
  ok(at(await dump(p), 'greens', 'g3').includes('Chips, straight cut'), 'the supplier item answers to the new name');
  await row(p, 'Chips, straight cut').locator('[data-on-name]').fill(''); await p.locator('[data-on="unname"]').click(); await said(p, /has no set name now/);
  ok(!at(await dump(p), 'greens', 'g3').includes('Chips, straight cut') && at(await dump(p), 'greens', 'g3').includes('chips') && await row(p, 'Chips').count() === 1, 'a name taken off comes off the supplier item too, staff\'s own word stays');
  ok(p.errors.length === 0, 'no page errors here either ' + p.errors.join(' | '));
  await p.evaluate(() => { location.hash = '#/orders'; }); await p.waitForSelector('.nb-row');
  await p.click('[data-p="o-write"]'); await p.fill('#o-text', 'mil'); await L.settle(p, 200);
  ok((await p.$$eval('#o-sugg .o-chip', e => e.map(x => x.getAttribute('data-t')))).indexOf('Milkfish') === 0, 'matches come most ordered first, not in the order they were named');
  await p.fill('#o-text', 'Cos lettuce'); await p.click('.o-sheet .nb-addbtn'); await L.settle(p, 500);
  line = Object.values(await dump(p)).filter(v => v && v.addedBy && /cos/i.test(v.text || ''));
  ok(line.length === 1 && line[0].text === 'Lettuce, cos' && line[0].orig === 'Cos lettuce', 'an old word typed in full goes on by the name, and what was typed is kept on the line');
  await p.click('.o-sheet .sheet-x'); await L.settle(p, 300);
  await p.locator('.nb-row', { hasText: 'Butter' }).first().locator('[data-lm="open"]').click(); await p.click('[data-lm="name"]'); await names(p);
  await p.evaluate(() => { location.hash = '#/orders'; }); await L.settle(p, 300); await p.click('.on-link'); await names(p);
  ok(await p.locator('[data-on-name]').first().getAttribute('value') === 'Milkfish', 'after a Change name visit the page opens in its own order again');
  await p.context().close();
  p = await open(b, '#/transfers', { who: 'ann', extra: F.extra(learnt) }); await L.xLog(p); await p.fill('#tr-text', 'cos l'); await L.settle(p, 300);
  ok(await p.locator('[data-p="tr-sugg"]', { hasText: 'Lettuce, cos' }).count() === 1, 'Transfers finds the item by staff\'s old word too');
  await p.context().close();
  for (const mode of ['personal', 'shared']) {
    p = await open(b, '#/order-names', { deviceMode: mode, clock: CUT - 60000 }); await names(p);
    await row(p, 'Garlic').locator('[data-on-name]').fill('Garlic, peeled');
    await p.clock.runFor(90000); await L.settle(p, 300); await L.waitFor(p, () => !LK_PREP.privateAccess() && !!LK_PREP.workLock());
    ok(await p.evaluate(() => !document.querySelector('.on-row') && LK_ORDER_NAMES.dirty() && LK_PREP.dirtyForUpdate()), mode + ': the 04:00 lock hides the page and keeps the typed name as unsaved work');
    await p.fill('#pf1', '3333'); await p.clock.runFor(2000); await L.waitFor(p, () => LK_PREP.privateAccess(), null, 8000);
    await p.evaluate(() => { location.hash = '#/order-names'; }); await names(p);
    ok(await p.locator('[data-on-name][value="Garlic, peeled"]').count() === 1 && !(await dump(p))[NAMES], mode + ': the same PIN brings the typed name back, and nothing was saved by itself');
    await p.context().close();
  }
  p = await open(b, '#/order-names', { failReads: '/suppliers$' }); await L.settle(p, 800);
  ok(/Could not read the names and the supplier lists/.test(await p.textContent('#main')) && await p.locator('[data-on="again"]').count() === 1, 'a failed read says so with Try again, never an empty list');
  await p.context().close();
  await b.close(); L.report(R);
})().catch(e => { console.error(e); process.exit(1); });
