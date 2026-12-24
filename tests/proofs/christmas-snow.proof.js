// Christmas snow you can see (owner, 24 Dec 2026). cd tests && npm run prove -- christmas-snow
module.exports = {
  title: 'Snow over Home and in the top bar at Christmas',
  asked: 'Snow over the whole Home page and in the top bar of all other pages, clearly visible.',
  async run(P) {
    const { L, b } = P;
    const o = { who: 'sam', wait: 1600, clock: Date.parse('2026-12-23T23:30:00Z'), seasonal: { motion: 'gentle', density: 'festive' } };
    const p = await L.open(b, '#/', o);
    await L.settle(p, 8000);
    await P.step('Home on a phone, 8 seconds after it opened', p);
    await P.check('Snow is still falling over the top of Home: 40 flakes or more', () => p.evaluate(() => {
      const layer = document.querySelector('#kb-festive-effects');
      return Number(getComputedStyle(layer).zIndex) > 30 && layer.querySelectorAll('.complete-particle').length >= 40;
    }));
    for (const [hash, name] of [['#/prep', 'Prep'], ['#/orders', 'Orders'], ['#/recipes', 'Recipes']]) {
      await P.step(name + ': snow in the top bar', p, async () => {
        await p.evaluate(h => { location.hash = h; }, hash);
        await L.settle(p, 1500);
      });
      await P.check(name + ' has snow falling in its top bar, and none over the list', () => p.evaluate(() =>
        document.querySelectorAll('.wtop .kb-bar-flake').length >= 10 && !document.querySelector('#kb-festive-effects .complete-particle')));
    }
    await P.check('No sideways scroll and no page errors', async () => !(await L.overflow(p)) && p.errors.length === 0);
    await p.context().close();
  }
};
