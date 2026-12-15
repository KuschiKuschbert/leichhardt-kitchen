// Proof (15 Dec 2026): an Undo puts back only what its own tap changed (the second session's review). Synthetic data:
// the seeded prep list; "another phone" is the stand-in writing the line, as a second phone would.
// cd tests && npm run prove -- undo-other-phone --old origin/main
module.exports = {
  title: 'Prep: Undo leaves another phone\'s change alone',
  asked: 'Keep going until everything open is fixed and retested. The reviewer found three Undos that wrote the old value back over another phone\'s change.',
  async run(P) {
    const { L, b } = P;
    const day = L.ymd(new Date(L.NOW));
    const k = id => ['kitchens', L.PIN, 'days', day, 'items', id].join('/');
    const get = (p, id) => p.evaluate(x => window.__fake.dump()[x] || {}, k(id));
    const other = (p, id, ch) => p.evaluate(a => { window.__fake.write(a.k, Object.assign({}, window.__fake.dump()[a.k], a.ch)); }, { k: k(id), ch });
    const p = await L.open(b, '#/prep', { who: 'ann', width: 390, height: 844, wait: 1600 });
    await p.click('#nbr-i1 .nb-more'); await L.settle(p, 200);
    await p.click('#lm-sheet [data-lm="qty"]'); await L.settle(p, 150);
    await p.fill('#lm-v', '3 tubs'); await p.press('#lm-v', 'Enter'); await L.settle(p, 300);
    await other(p, 'i1', { qty: '5 tubs', qn: 5 }); await L.settle(p, 400);
    await P.step('Ann changed Slice onions to 3 tubs. Sam\'s phone then made it 5 tubs', p);
    await p.click('.p-toast-btn'); await L.settle(p, 400);
    await P.step('Ann taps Undo: Sam\'s 5 tubs stay, and the slip says why', p);
    await P.check('Slice onions still says 5 tubs', async () => (await get(p, 'i1')).qty === '5 tubs' && /5 tubs/.test(await p.locator('#nbr-i1').innerText()));
    await P.check('The slip says "Nothing changed. Slice onions has changed since."', async () => /Nothing changed\. Slice onions has changed since/.test(await p.locator('.p-toast').first().innerText()));
    await L.tap(p, '[data-p="urgent"][data-id="i6"]'); await L.settle(p, 300);
    await other(p, 'i6', { deleted: true, deletedBy: 'Sam', deletedAt: L.NOW }); await L.settle(p, 300);
    await p.click('.p-toast:not(.p-toast-old) .p-toast-btn', { timeout: 2000 }).catch(() => {}); await L.settle(p, 400);
    await P.check('Urgent: Undo writes nothing to a line Sam removed since', async () => { const x = await get(p, 'i6'); return x.deleted === true && x.urgent === true; });
    await P.check('No sideways scroll and no page errors', async () => !(await L.overflow(p)) && p.errors.length === 0);
    await p.context().close();
  }
};
