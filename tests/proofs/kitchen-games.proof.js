// cd tests && npm run prove -- kitchen-games
const G = require('../game-round');
module.exports = {
  title: 'A new high score reaches another phone inside the Easter egg',
  asked: 'A live leaderboard for everyone in the kitchen team, discovered in the hidden Easter egg.',
  async run(P) {
    const { L, b } = P;
    const extra = { [G.fridge]: { by: 'sam', scores: { sam: 75000, bo: 50000 } } };
    const ann = await G.open(b, { extra });
    const sam = await G.open(b, { extra, who: 'sam', deviceUid: 'other-phone' });
    try {
      await P.step('Ann taps the Home mascot four times on a 390 px phone', ann, () => G.reveal(ann, 4));
      P.ok(!await ann.isVisible('#kitchen-play') && !await ann.isVisible('#kitchen-games'), 'The games stay hidden through four taps');
      await P.step('One more tap reveals Play', ann, () => G.reveal(ann, 1));
      const found = await ann.isVisible('#kitchen-play');
      P.ok(found, 'The fifth tap reveals Play on Home');
      await P.step('Ann opens the secret menu', found ? ann : null, async () => {
        if (found) await G.play(ann);
      });
      await P.check('The three games and Kitchen ladder are together', async () =>
        await G.game(ann, '[data-game]').count() === 3 && await G.game(ann, '#scores').isVisible());
      await P.step('Sam opens the same order on his phone and leaves the ladder open', found ? sam : null, async () => {
        if (!found) return;
        await G.reveal(sam);
        await G.play(sam);
        await G.tap(sam, '#scores');
        await G.tap(sam, '[data-tab="3"]');
        await G.status(sam, '.ladder', '75,000');
      });
      await P.check('Sam leads with 75,000 before Ann plays', async () =>
        await G.game(sam, '.ladder li.you').filter({ hasText: '75,000' }).isVisible() && await G.game(sam, '.ladder li').count() === 2);
      await P.step('Ann finishes Fridge Raid order one and taps See results', found ? ann : null, async () => {
        if (!found) return;
        await G.tap(ann, '[data-game="C"]');
        await G.order(ann);
        await G.tap(ann, '#go');
        await G.status(ann, '#post-state', /best/i);
      });
      const saved = await G.read(ann);
      P.ok(saved?.by === 'ann' && saved.scores?.ann === 98113 && saved.scores.sam === 75000 && saved.scores.bo === 50000,
        'Ann earns 98,113 and both earlier scores stay on the same board');
      // The stand-ins have isolated stores. Deliver the exact score document as the other phone's live update.
      await P.step('Sam sees Ann take first place without reloading or tapping again', found ? sam : null, async () => {
        if (saved?.by !== 'ann') return;
        await G.other(sam, G.fridge, saved);
        await G.status(sam, '.ladder', '98,113');
      });
      await P.check('Ann is first, Sam is second and Bo is third on Sam’s phone', async () => {
        const rows = await G.game(sam, '.ladder li').allTextContents();
        return rows.length === 3 && /Ann.*98,113/.test(rows[0]) && /Sam.*75,000/.test(rows[1]) && /Bo.*50,000/.test(rows[2]);
      });
      await P.check('Both phones fit with no page errors', async () =>
        !(await L.overflow(ann)) && !(await L.overflow(sam)) && !ann.errors.length && !sam.errors.length);
    } finally {
      await ann.context().close();
      await sam.context().close();
    }
  }
};
