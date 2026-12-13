// Owner, 13 Dec 2026: the mushroom sauce goes back to its 12 L card, and every powder sauce's slurry is the same:
// the powder whisked into 1 L of cold water (mushroom, peppercorn, Diane, gravy, red wine jus).
// cd tests && npm run prove -- sauce-slurry
module.exports = {
  title: 'The mushroom sauce is 12 L again, and every sauce has the same slurry',
  asked: 'Take the old mushroom sauce card (12 L like the Diane) and match every sauce with the same slurry.',
  async run(P) {
    const { L, b } = P;
    const txt = (p, sel) => L.txt(p, sel).then(t => (t || '').replace(/\s+/g, ' '));
    const open = async (id, label) => {
      const p = await L.open(b, '#/r/' + id, { wait: 1400 });
      await P.step(label, p, async () => { await p.evaluate(() => document.querySelector('#r-ing').scrollIntoView({ block: 'start' })); await L.settle(p, 300); });
      return p;
    };
    const m = await open('mushroom-sauce', 'The mushroom sauce card, ingredients');
    await P.check('Mushroom sauce: Batch 12 L, 1.5 kg gravy powder, 2.5 kg button mushrooms, 500 ml red cooking wine, 1 L cream', async () => {
      const t = await txt(m, '#r-ing + .ing');
      return /Batch: 12 L/.test(await txt(m, '#main')) && /1\.5 kg\s*Gravy powder/.test(t) && /2\.5 kg\s*Button mushrooms/.test(t) && /500 ml\s*Red cooking wine/.test(t) && /1 L\s*Cooking cream/.test(t);
    });
    await P.step('The mushroom sauce method', m, async () => { await m.evaluate(() => document.querySelector('.steps').scrollIntoView({ block: 'start' })); await L.settle(m, 300); });
    await P.check('Mushroom sauce: 1 L water for the slurry, whisked in cold, topped up to 12 L', async () => /1 L\s*Water\s*for the slurry/.test(await txt(m, '#r-ing + .ing')) && /1 L of cold water/.test(await txt(m, '.steps')) && /12 L finished/.test(await txt(m, '.steps')));
    await m.context().close();
    for (const [id, name, re] of [
      ['peppercorn-sauce', 'Peppercorn sauce', /whisk the gravy powder with 1 L of cold water/],
      ['diane-sauce', 'Diane sauce', /whisk the gravy powder with 1 L of cold water/],
      ['gravy', 'Gravy', /whisk the gravy powder with the other 1 L of cold water/],
      ['red-wine-jus', 'Red wine jus', /whisk the jus powder with the other 1 L of cold water/]
    ]) {
      const p = await L.open(b, '#/r/' + id, { wait: 1400 });
      await P.step(name + ', the method', p, async () => { await p.evaluate(() => document.querySelector('.steps').scrollIntoView({ block: 'start' })); await L.settle(p, 300); });
      await P.check(name + ': the slurry is 1 L of cold water', async () => re.test(await txt(p, '.steps')));
      await p.context().close();
    }
    const c = await L.open(b, '#/r/mushroom-sauce', { wait: 1400 });
    await P.check('No sideways scroll and no page errors', async () => !(await L.overflow(c)) && c.errors.length === 0);
    await c.context().close();
  }
};
