// Owner, 15 Dec 2026: the Diane sauce card is missing 3 diced onions and the thyme, the lines are not in pot order
// (onions first, then garlic), and the method does not name the thyme or the cooking cream on its own step.
// cd tests && npm run prove -- diane-sauce
module.exports = {
  title: 'The Diane sauce has its onions and thyme, in pot order',
  asked: 'Add 3 diced onions to the 12 L Diane sauce and the thyme from the method, put the ingredients in the order they go in the pot (onions, then garlic), say the cooking cream in the method, off the heat like the other sauces, and get rid of the order to confirm and the to come, with quantities checked against similar recipes.',
  async run(P) {
    const { L, b } = P;
    const p = await L.open(b, '#/r/diane-sauce', { wait: 1400 });
    const ing = () => L.txt(p, '#r-ing + .ing').then(t => (t || '').replace(/\s+/g, ' '));
    const steps = () => L.txt(p, '.steps').then(t => (t || '').replace(/\s+/g, ' '));
    await P.step('A cook opens the Diane sauce card on a 390 px phone', p);
    await P.step('The ingredients', p, async () => { await p.evaluate(() => document.querySelector('#r-ing').scrollIntoView({ block: 'start' })); await L.settle(p, 300); });
    await P.check('The card says Batch: 12 L', async () => /Batch: 12 L/.test(await L.txt(p, '#main') || ''));
    await P.check('3 diced onions and half a bunch of thyme are in the ingredients', async () => { const t = await ing(); return /3\s*Onions\s*diced/.test(t) && /0\.5 bunch\s*Thyme/.test(t); });
    await P.check('Nothing on the card says To come or to confirm', async () => !/To come|to confirm/i.test((await ing()) + ' ' + (await steps())));
    await P.check('The ingredients go in the order of the pot: onions, garlic, thyme, wine, Worcestershire, tomato sauce, water, gravy powder, slurry, cream', async () => /Onions.*Crushed garlic.*Thyme.*Red cooking wine.*Worcestershire sauce.*Tomato sauce.*Water.*for the pot.*Gravy powder.*Water.*cold, for the slurry.*Cooking cream/.test(await ing()));
    await P.step('The method', p, async () => { await p.evaluate(() => document.querySelector('.steps').scrollIntoView({ block: 'start' })); await L.settle(p, 300); });
    await P.check('The first step starts with the onions, then the garlic, then the thyme', async () => /starting with the diced onions, then the garlic, then the thyme/.test(await steps()));
    await P.check('The Worcestershire sauce goes in, then the tomato sauce', async () => /Add the Worcestershire sauce, then the tomato sauce/.test(await steps()));
    await P.check('The cooking cream goes in off the heat, after the slurry, like the mushroom and peppercorn sauces', async () => /simmer for 3 minutes\..{0,6}Remove from the heat and stir in the cooking cream/.test(await steps()));
    await P.check('The amounts the head chef confirmed are unchanged: 1150 g gravy powder, 1000 ml red cooking wine, 500 g tomato sauce, 1 L cream, 6 L cold slurry', async () => {
      const t = await ing();
      return /1150 g\s*Gravy powder/.test(t) && /1000 ml\s*Red cooking wine/.test(t) && /500 g\s*Tomato sauce/.test(t) && /1 L\s*Cooking cream/.test(t) && /6 L\s*Water\s*cold, for the slurry/.test(t);
    });
    await P.check('No sideways scroll and no page errors', async () => !(await L.overflow(p)) && p.errors.length === 0);
    await p.context().close();
  }
};
