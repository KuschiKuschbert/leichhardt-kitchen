// Owner, 13 Dec 2026: the peppercorn, Diane and mushroom sauces stay 12 L and keep their amounts, made with
// Maggi Classic GF Supreme. Maggi's pack and its own sauce recipes whisk the powder into a lot of cold water
// (half the water; 500 ml for every 120 g), so the slurry is 6 L of cold water, poured into the boiling pot,
// back to the boil and simmered 3 minutes.
// cd tests && npm run prove -- sauce-maggi
module.exports = {
  title: 'The three steak sauces on Maggi Supreme, 12 L, with a 6 L cold slurry',
  asked: 'I want 12 litres of all those sauces, using the Maggi Supreme ratio and slurry, and represent the current recipes as good as possible.',
  async run(P) {
    const { L, b } = P;
    const txt = (p, sel) => L.txt(p, sel).then(t => (t || '').replace(/\s+/g, ' '));
    for (const [id, name, powder, extra] of [
      ['mushroom-sauce', 'Mushroom sauce', '1.5 kg', /2\.5 kg\s*Button mushrooms.*500 ml\s*Red cooking wine/],
      ['peppercorn-sauce', 'Peppercorn sauce', '1.5 kg', /400 g\s*Green peppercorns.*1 L\s*Red cooking wine/],
      ['diane-sauce', 'Diane sauce', '1150 g', /1000 ml\s*Red cooking wine.*250 ml\s*Worcestershire sauce.*500 g\s*Tomato sauce.*3 L\s*Water\s*for the pot/]
    ]) {
      const p = await L.open(b, '#/r/' + id, { wait: 1400 });
      await P.step(name + ', the ingredients', p, async () => { await p.evaluate(() => document.querySelector('#r-ing').scrollIntoView({ block: 'start' })); await L.settle(p, 300); });
      await P.check(name + ': Batch 12 L, ' + powder + ' Maggi Classic GF Supreme, 6 L cold water for the slurry, the other amounts as before', async () => {
        const t = await txt(p, '#r-ing + .ing');
        return /Batch: 12 L/.test(await txt(p, '#main')) && new RegExp(powder.replace('.', '\\.') + '\\s*Gravy powder\\s*Maggi Classic GF Supreme').test(t) && /6 L\s*Water\s*cold, for the slurry/.test(t) && extra.test(t) && /1 L\s*Cooking cream/.test(t);
      });
      await P.step(name + ', the method', p, async () => { await p.evaluate(() => document.querySelector('.steps').scrollIntoView({ block: 'start' })); await L.settle(p, 300); });
      await P.check(name + ': whisk into 6 L cold, pour into the boiling pot, back to the boil, simmer 3 minutes', async () => /gravy powder into 6 L of cold water until there are no lumps.*Pour the slurry into the boiling pot, stirring all the time\. Bring it back to the boil and simmer for 3 minutes/.test(await txt(p, '.steps')));
      await p.context().close();
    }
    const c = await L.open(b, '#/r/diane-sauce', { wait: 1400 });
    await P.check('No sideways scroll and no page errors', async () => !(await L.overflow(c)) && c.errors.length === 0);
    await c.context().close();
  }
};
