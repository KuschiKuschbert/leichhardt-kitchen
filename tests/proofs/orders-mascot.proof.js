// Proof (15 Dec 2026): the mascot stands still beside a finished order list (owner: "Orders only", the council's
// recommendation). Synthetic data: today's two seeded lines, both ordered by Sam 30 and 40 minutes ago.
// cd tests && npm run prove -- orders-mascot --old origin/main
module.exports = {
  title: 'Orders: the mascot beside a finished order list',
  asked: 'The mascot on Orders and Functions, asked again in December. The owner chose Orders only: a still beside its own finished words.',
  async run(P) {
    const { L, b } = P;
    const day = L.ymd(new Date(L.NOW)), seed = L.seed();
    const order = id => ['kitchens', L.PIN, 'orders', day, 'lines', id].join('/');
    const made = (id, minutes) => ({ ...seed[order(id)], ordered: true, orderedBy: 'Sam', orderedById: 'sam', orderedAt: L.NOW - minutes * 60000 });
    const extra = { [order('o1')]: made('o1', 40), [order('o2')]: made('o2', 30) };
    const p = await L.open(b, '#/orders', { who: 'sam', extra, width: 390, height: 844, wait: 1500 });
    await L.waitFor(p, () => /has been ordered/.test(document.body.innerText), null, 9000).catch(() => {});
    await L.waitFor(p, () => !!document.querySelector('.o-fin .mascot-still[data-state]'), null, 6000).catch(() => {});
    await L.settle(p, 500);
    await P.step('Sam opens Orders on a phone: both lines were ordered half an hour ago', p);
    await P.check('He stands beside "Everything on this list has been ordered."', async () => !!(await p.$('.o-fin .mascot-still[data-state="rest"]')) && /Everything on this list has been ordered/.test(await p.locator('.o-fin').innerText()));
    await P.check('No second count: the header alone says 2 of 2 ordered', async () => (await p.locator('.o-page .nb-prog').innerText()) === '2 of 2 ordered' && !/\d+ of \d+/.test(await p.locator('.o-fin').innerText()));
    await P.check('A still: he does not play', async () => { await L.settle(p, 1500); return !(await p.$('.o-fin .mascot-still[data-state="playing"]')); });
    await P.check('No sideways scroll and no page errors', async () => !(await L.overflow(p)) && p.errors.length === 0);
    await p.context().close();
    const q = await L.open(b, '#/orders', { who: 'sam', extra: { [order('o1')]: made('o1', 40) }, width: 390, height: 844, wait: 1500 });
    await L.waitFor(q, () => !!document.querySelector('[data-p="otick"][data-id="o2"]'), null, 9000).catch(() => {});
    await L.settle(q, 500);
    await P.step('Brioche buns still to order: the list is not finished', q);
    await P.check('No mascot while a line is left', async () => !(await q.$('.o-fin')));
    await q.context().close();
  }
};
