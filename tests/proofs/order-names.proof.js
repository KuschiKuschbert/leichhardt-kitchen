// Names staff see (owner, 30 Dec 2026, docs/order-names.md): the head chef names what staff order, on one page from Orders.
const F = require('../order-names-fixture.js');
module.exports = {
  title: 'Names staff see: one clean name for each item staff order',
  asked: 'Quick order buttons for staff in clean language, from the supplier list. Only the head chef sets the names.',
  async run(P) {
    const { L, b } = P, dump = p => p.evaluate(() => window.__fake.dump()), T = { timeout: 3000 };
    const names = async p => ((await dump(p))[F.key(['summary', 'ordnames'])] || {}).items || [];
    const alias = async (p, sid, id) => (await dump(p))[F.key(['suppliers', sid])].items.find(i => i.id === id).aliases;
    const row = (p, t) => p.locator('.on-row').filter({ has: p.locator('[data-on-name][value="' + t + '"], [data-on-name][placeholder="' + t + '"]') }).first();
    const open = (who, w, h, hash, x) => L.open(b, hash, { who, width: w, height: h, touch: w < 1000, extra: F.extra(x), clock: F.clock, wait: 1500 });
    const chips = p => p.$$eval('#o-regs .o-chip', e => e.map(x => x.getAttribute('data-t')));
    const sheet = async p => { await p.click('[data-p="o-write"]', T); await p.waitForSelector('.o-sheet .o-chip', T); await L.settle(p, 400); };

    let p = await open('bo', 1280, 900, '#/orders');
    await P.step('Before a name is set: Cos and Cos lettuce are two buttons', p, () => sheet(p));
    await P.step('The way in, under the order list (head chef only)', p, async () => { await p.click('.o-sheet .sheet-x', T); await L.settle(p, 400); await p.locator('.on-link').scrollIntoViewIfNeeded(T); });
    await P.step('Names staff see: most ordered first', p, async () => { await p.click('.on-link', T); await p.waitForSelector('.on-row', T); await L.settle(p, 500); });
    await P.step('One tap: Use Lemons', p, async () => { await row(p, 'Lemons').locator('[data-on="use"]').click(T); await L.settle(p, 700); });
    await P.check('Lemons is saved as a name', async () => (await names(p)).some(x => x.name === 'Lemons'));
    await P.step('Typed: Lettuce, cos', p, async () => { await row(p, 'Cos lettuce').locator('[data-on-name]').fill('Lettuce, cos', T); await p.keyboard.press('Enter'); await L.settle(p, 700); });
    await P.step('The same name on another item is refused', p, async () => { await row(p, 'Cos').locator('[data-on-name]').fill('Lettuce, cos', T); await p.keyboard.press('Enter'); await L.settle(p, 400); });
    await P.check('Refused, in words, and nothing saved', async () => /Another item is already called Lettuce, cos/.test(await p.textContent('.on-err', T)) && !(await names(p)).some(x => x.also.includes('cos')));
    await P.step('"It is the same item" joins the two', p, async () => { await p.click('[data-on="join"]', T); await L.settle(p, 700); });
    await P.check('One name, both of staff\'s words with it, and the supplier item knows them all', async () => (await names(p)).some(x => x.name === 'Lettuce, cos' && x.also.join() === 'Cos lettuce,cos') && (await alias(p, 'greens', 'g1')).join() === 'Cos lettuce,Lettuce, cos,cos');
    await P.step('Chips is on two supplier items: pick the one you order', p, async () => { await row(p, 'Chips').locator('[data-on="choose"]', { hasText: 'STRAIGHT' }).click(T); await L.settle(p, 700); });
    await P.check('Only the chosen chip answers to "chips" now', async () => (await alias(p, 'greens', 'g3')).includes('chips') && !(await alias(p, 'dry', 'd3')).length);
    await P.step('Back on Orders: one button, Lettuce, cos', p, async () => { await p.evaluate(() => { location.hash = '#/orders'; }); await p.waitForSelector('[data-p="o-write"]', T); await L.settle(p, 500); await sheet(p); });
    await P.check('The old spellings are gone from the buttons', async () => { const c = await chips(p); return c.includes('Lettuce, cos') && !c.includes('Cos lettuce') && !c.includes('cos'); });
    await P.step('Staff\'s old word still finds it', p, async () => { await p.fill('#o-text', 'cos', T); await L.settle(p, 300); });
    await P.check('No page errors', () => !p.errors.length);
    await p.context().close();

    p = await open('bo', 390, 844, '#/orders');
    await P.step('On a phone: Change name in a line\'s menu', p, async () => { await p.locator('.nb-row', { hasText: 'Milk' }).locator('[data-lm="open"]').click(T); await L.settle(p, 400); });
    await P.step('It opens on that item, ready to type', p, async () => { await p.click('[data-lm="name"]', T); await p.waitForSelector('.on-row', T); await L.settle(p, 500); });
    await P.check('Milk is first, its box is ready, no sideways scroll', async () => await p.locator('[data-on-name]').first().getAttribute('placeholder', T) === 'Milk' && await p.evaluate(() => document.activeElement.hasAttribute('data-on-name')) && !(await L.overflow(p)));
    await p.context().close();

    // staff, the next morning: last night's job put the names in the summary their phone reads anyway
    const sum = { [F.key(['summary', 'ordlearned'])]: { day: F.today, at: F.clock - 3600000, namesAt: F.clock - 7200000, names: [{ name: 'Lettuce, cos', also: ['Cos lettuce', 'cos'] }, { name: 'Gloves, large blue', also: ['blue gloves L', 'Gloves large'] }],
      items: [['Lemons', 30], ['Cos lettuce', 28], ['chips', 26], ['blue gloves L', 20], ['cos', 12], ['Gloves large', 6]].map(([text, uses]) => ({ id: text.toLowerCase().replace(/ /g, '-'), text, uses, dow: { 2: 5 } })) } };
    p = await open('ann', 390, 844, '#/orders', sum);
    await P.step('A cook\'s phone the next morning', p, () => sheet(p));
    await P.check('Clean names, one button each', async () => (await chips(p)).join('|') === 'Lemons|Lettuce, cos|Gloves, large blue|chips' || (await chips(p)).sort().join('|') === 'Gloves, large blue|Lemons|Lettuce, cos|chips');
    await P.check('Staff have no way in to change names, and read nothing extra', () => p.evaluate(() => !document.querySelector('.on-link') && !window.__fake.reads.some(r => /ordnames|suppliers/.test(r))));
    await P.step('Staff at the page\'s address', p, async () => { await p.evaluate(() => { location.hash = '#/order-names'; }); await L.settle(p, 700); });
    await P.check('Head chef only', async () => /Head chef only/.test(await p.textContent('#main', T)));
    await p.context().close();
  }
};
