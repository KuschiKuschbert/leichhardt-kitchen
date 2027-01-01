// Today's team opened with no name signed in while the kitchen clock has no answer (docs/loading-motion.md).
// cd tests && npm run prove -- team-waits-on-clock
const slow = 'const f = window.fetch; window.fetch = function (u, o) { return o && o.method === "HEAD" ? new Promise(() => {}) : f.apply(this, arguments); };';
module.exports = {
  title: 'Today\'s team stops waiting once the clock limit passes',
  asked: 'With no name signed in and a slow kitchen clock, Today\'s team should not stay on Still waiting until someone leaves and comes back.',
  async run(P) {
    const { L, b } = P;
    const p = await L.open(b, '#/team', { who: '', wait: 100, init: slow });
    await P.step('Nobody is signed in. Today\'s team opens while the kitchen clock has no answer', p);
    await P.step('11 seconds later, without touching anything', p, async () => {
      await p.clock.runFor(11000);
      await L.settle(p, 500);
    });
    await P.check('The Still waiting card has gone', () => p.evaluate(() => !document.querySelector('[data-wait]')));
    await P.check('No page errors', () => p.errors.length === 0);
    await p.context().close();
  }
};
