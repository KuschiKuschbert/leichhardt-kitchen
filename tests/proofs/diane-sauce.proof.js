// Owner, 13 Dec 2026: fix the Diane sauce card. A 12 L batch (the amounts halved), the slurry 400 ml on the line and in the step.
// Then the same day: every sauce's slurry is 1 L of cold water (tests/proofs/sauce-slurry.proof.js), so this one checks 1 L.
// cd tests && npm run prove -- diane-sauce
module.exports = {
  title: 'The Diane sauce card adds up',
  asked: 'Fix the Diane sauce: a 12 L batch with the amounts to match, and 400 ml of water for the slurry in both places.',
  async run(P) {
    const { L, b } = P;
    const p = await L.open(b, '#/r/diane-sauce', { wait: 1400 });
    const ing = () => L.txt(p, '#r-ing + .ing').then(t => (t || '').replace(/\s+/g, ' '));
    const steps = () => L.txt(p, '.steps').then(t => (t || '').replace(/\s+/g, ' '));
    await P.step('A cook opens the Diane sauce card on a 390 px phone', p);
    await P.step('The ingredients', p, async () => { await p.evaluate(() => document.querySelector('#r-ing').scrollIntoView({ block: 'start' })); await L.settle(p, 300); });
    await P.check('The card says Batch: 12 L', async () => /Batch: 12 L/.test(await L.txt(p, '#main') || ''));
    await P.check('Gravy powder 1150 g, cream 1 L, red cooking wine 1000 ml, tomato sauce 500 g, water 8 L', async () => {
      const t = await ing();
      return /1150 g\s*Gravy powder/.test(t) && /1 L\s*Cooking cream/.test(t) && /1000 ml\s*Red cooking wine/.test(t) && /500 g\s*Tomato sauce/.test(t) && /8 L\s*Water/.test(t);
    });
    await P.step('The method', p, async () => { await p.evaluate(() => document.querySelector('.steps').scrollIntoView({ block: 'start' })); await L.settle(p, 300); });
    await P.check('The slurry is 1 L of cold water on the line and in the step', async () => /1 L\s*Water\s*cold, for the slurry/.test(await ing()) && /whisk the gravy powder with 1 L of cold water/.test(await steps()));
    await P.check('No sideways scroll and no page errors', async () => !(await L.overflow(p)) && p.errors.length === 0);
    await p.context().close();
  }
};
