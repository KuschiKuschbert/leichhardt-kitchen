const T = require('../function-two-tabs-fixture.cjs');
const { F, L, first, second } = T;

module.exports = {
  title: 'Two tabs on one function: saving one keeps the words typed in the other',
  asked: 'The same function is open in two tabs. Saving the first must not lose the newer words typed in the second.',
  async run(P) {
    for (const width of [390, 1280]) {
      const screen = width === 390 ? 'On a phone' : 'On a laptop', a = await F.open(P.b, width);
      try {
        const b = await T.tab(a);
        await P.step(screen + ', Ann types notes in the first tab.', a, async () => { await T.type(a, first); await L.reveal(a, F.notes); });
        await P.step(screen + ', then Ann types newer notes in the second tab.', b, async () => { await T.type(b, second); await L.reveal(b, F.notes); });
        await P.step(screen + ', Ann saves the first tab.', a, async () => { await T.saveTab(a); });
        await P.check(screen + ', the first tab\'s notes are saved.', async () => (await F.record(a)).notes === first);
        await P.step(screen + ', the second tab is loaded again.', b, async () => { await T.reload(b); await b.locator(F.notes).evaluate(el => el.scrollIntoView({ block: 'center' })); await L.settle(b, 300); });
        await P.check(screen + ', the newer notes are back in the second tab.', async () => await T.words(b) === second);
        await P.step(screen + ', Ann taps Save changes in the second tab.', b, async () => {
          if (await b.isEnabled('[data-fe="save"]')) await T.saveTab(b);
          if (await b.locator(F.warning).count()) await b.locator(F.warning).scrollIntoViewIfNeeded();
        });
        await P.check(screen + ', the book asks before they replace what the first tab saved.', async () =>
          !!await b.$(F.warning) && (await F.record(b)).notes === first);
        await P.check(screen + ', no page errors and no sideways scroll.', async () => !a.errors.length && !b.errors.length && !await L.overflow(b));
      } finally { await a.context().close(); }
    }
  }
};
