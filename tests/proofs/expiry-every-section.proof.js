// Proof (1 Jan 2027): one Expiry check row on Prep, All, for the head chef, with every section's tubs. Made-up tubs only.
// cd tests && npm run prove -- expiry-every-section
module.exports = {
  title: 'The Expiry check shows every section in one place',
  asked: 'Every section in one place (the head chef, shown the drawings: yes)',
  async run(P) {
    const { L, b } = P, K = require('../expiry-kitchen');
    const ROW = 'details.px-every', act = n => '[data-p="px-' + n + '"]';
    const open = (tubs, o) => L.open(b, '#/prep', { who: 'head', extra: K.kitchen(tubs), wait: 1500, ...o });
    const loud = p => p.evaluate(s => (document.querySelector(s + ' > summary > span') || {}).innerText || '', ROW);
    const tap = (p, sel, text) => p.evaluate(([s, t]) => { const e = [...document.querySelectorAll(s)].find(x => x.innerText.includes(t)); if (e) e.click(); }, [sel, text || '']);
    for (const [name, width, height] of [['phone', 390, 844], ['tablet', 768, 1024], ['section screen', 1920, 1080]]) {
      const p = await open(K.busy(), { width, height });
      await P.step('The head chef opens Prep, All, on a ' + name, p);
      await P.check('All says 2 too old and 3 check today, on a ' + name, async () => /^2 too old · 3 check today$/.test(await loud(p)));
      await P.step('They open the Expiry check', p, () => tap(p, act('every-fold')));
      await P.check('It lists tubs from Larder, Pans and Grill together, on a ' + name, () => p.evaluate(() => [...document.querySelectorAll('.px-sec')].map(x => x.textContent).join() === 'Larder,Pans,Grill'));
      await P.step('They tap Pumpkin soup. It opens in Pans', p, async () => { await tap(p, act('every-tub'), 'Pumpkin soup'); await L.settle(p, 900); });
      await P.check('Used up, Thrown out and Prep more are there for that tub, on a ' + name, () => p.evaluate(() => { const t = document.querySelector('[data-p="px-batch"][aria-expanded="true"]'); return !!t && /Pumpkin soup/.test(t.innerText) && ['used', 'discard', 'prep-more'].every(a => document.querySelector('[data-p="px-' + a + '"]')); }));
      if (width === 390) {
        await P.step('Used up, then Back to every section', p, async () => {
          await tap(p, act('used')); await L.settle(p, 900); await tap(p, act('every-back')); await L.settle(p, 500);
        });
        await P.check('The soup is gone from the list and the count is one less', async () => /^1 too old · 3 check today$/.test(await loud(p)) && p.evaluate(s => !/Pumpkin soup/.test(document.querySelector(s).innerText), ROW));
      }
      await p.context().close();
    }
    const phone = { width: 390, height: 844 }, soon = () => [K.tub('next', 'Mushroom soup', 'Pans', 'Soups', 0)];
    let p = await open(soon(), phone);
    await P.step('Nothing is due', p, () => tap(p, act('every-fold')));
    await P.check('It says Nothing to check today', async () => /^Nothing to check today/.test(await loud(p)));
    await p.context().close();
    p = await open(K.busy(), { ...phone });
    await p.evaluate(() => { window.__fake.failReads = /\/expiryBatches$/; const e = document.querySelector('[data-p="tab"][data-v="Pans"]'); e.click(); });
    await L.settle(p, 500);
    await P.step('The tubs could not be read', p, async () => { await tap(p, '[data-p="tab"][data-v=""]'); await L.settle(p, 900); await tap(p, act('every-fold')); });
    await P.check('It says so, and never Nothing to check today', async () => { const t = await loud(p); return !!t && !/nothing to check today/i.test(t); });
    await p.context().close();
    const many = Array.from({ length: 130 }, (_, i) => K.tub('a' + String(i).padStart(3, '0'), 'Mushroom soup', 'Pans', 'Soups', 1)).concat(K.dated());
    p = await open(many, phone);
    await P.step('More than 100 open tubs', p, () => tap(p, act('every-fold')));
    await P.check('It says not all tubs are shown and to check each section', async () => /^(Check each section|\d+\+ )/.test(await loud(p)) && p.evaluate(() => /Check each section\./.test(document.querySelector('details.px-every').innerText)));
    await p.context().close();
    p = await open(K.busy(), { ...phone, who: 'ann' });
    await P.step('A cook on Pans opens Prep: nothing has changed', p, async () => { await L.settle(p, 500); await tap(p, '.ks-b[data-v="pans"]'); await L.settle(p, 900); });
    await P.check('A cook does not get the row', () => p.evaluate(s => !document.querySelector(s), ROW));
    await p.context().close();
  }
};
