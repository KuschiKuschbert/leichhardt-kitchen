// Proof (1 Jan 2027): the expiry check in plain words. Same tubs, same buttons, new words. Made-up tubs only.
// cd tests && npm run prove -- expiry-plain-words
module.exports = {
  title: 'The expiry check in plain words',
  asked: 'For the expiry check can you use more easy and less technical wording so that everyone can understand, not just chefs? (the head chef)',
  async run(P) {
    const { L, b } = P, K = require('../expiry-kitchen');
    const act = n => '[data-p="px-' + n + '"]';
    const tap = (p, sel, text) => p.evaluate(([s, t]) => { const e = [...document.querySelectorAll(s)].find(x => x.innerText.includes(t)); if (e) e.click(); }, [sel, text || '']);
    const words = (p, sel) => p.evaluate(s => [...document.querySelectorAll(s)].map(e => e.innerText).join(' ').replace(/\s+/g, ' '), sel);
    const open = (tubs, o) => L.open(b, '#/prep', { who: 'head', extra: K.kitchen(tubs), wait: 1500, ...o });
    const held = K.tub('hold', 'Potato salad for Friday', 'Grill', 'Prepared coleslaw, potato or pasta salad', 0, { storage: 'vac' });
    const tubs = () => K.busy().concat(held, K.tub('old1', 'Side salad', 'Larder', '', 1));
    for (const [name, width, height] of [['phone', 390, 844], ['section screen', 1920, 1080]]) {
      const p = await open(tubs(), { width, height });
      await P.step(name + ': the head chef opens Prep, All', p);
      await P.check(name + ': the row says "ask chef", "too old", "check today" and "label to fill in"', async () => /^1 ask chef · 2 too old · 3 check today · 1 label$/.test(await words(p, 'details.px-every > summary > span')));
      await P.step(name + ': they open the Expiry check', p, () => tap(p, act('every-fold')));
      await P.check(name + ': tubs say "Too old", "Last day today" and "Ask the chef"', async () => { const t = await words(p, 'details.px-every'); return /Too old/.test(t) && /Last day today/.test(t) && /Ask the chef/.test(t); });
      await P.step(name + ': they tap Pumpkin soup', p, async () => { await tap(p, act('every-tub'), 'Pumpkin soup'); await L.settle(p, 900); });
      await P.check(name + ': it says to throw it out, with a "Thrown out" button', async () => { const t = await words(p, 'details.px-expiry .px-detail'); return /Do not use it\. Throw it out\./.test(t) && /Thrown out/.test(t) && !/Discarded|service/.test(t); });
      if (width === 390) {
        await P.step(name + ': they open Details', p, async () => { await p.evaluate(() => { const e = document.querySelector('[data-p="px-details"]'); if (e) e.click(); }); await L.settle(p, 500); }, { full: true });
        await P.check(name + ': Details says "Kind of food", "How it is stored" and "Made or opened"', async () => { const t = await words(p, '.px-chart'); return /Kind of food/.test(t) && /How it is stored/.test(t) && /Made or opened/.test(t) && !/Chart category|Batch record/.test(t); });
        await P.step(name + ': they tap Thrown out', p, async () => { await tap(p, act('discard')); await L.settle(p, 600); });
        await P.check(name + ': the sheet is "Add to Wastage" and asks for the "Amount left"', async () => { const t = await words(p, 'dialog.px-sheet'); return /Add to Wastage/.test(t) && /Amount left/.test(t) && /Weigh or count what you threw out/.test(t); });
      }
      await p.context().close();
    }
    const phone = { width: 390, height: 844 };
    const p = await open([K.tub('new1', 'Tomato soup', 'Pans', '', 0)], phone);
    await P.step('A tub with no label yet', p, async () => {
      await tap(p, act('every-fold')); await tap(p, act('every-group')); await tap(p, act('every-tub'), 'label'); await L.settle(p, 900);
    });
    await P.step('They fill in the label', p, async () => { await tap(p, act('label')); await L.settle(p, 600); });
    await P.check('The sheet says "Fill in the tub label", "Kind of food", "How is it stored?" and "Save label"', async () => { const t = await words(p, 'dialog.px-sheet'); return /Fill in the tub label/.test(t) && /Kind of food/.test(t) && /How is it stored\?/.test(t) && /Save label/.test(t); });
    await P.check('No sideways scroll and no page errors', async () => !(await L.overflow(p)) && p.errors.length === 0);
    await p.context().close();
  }
};
