// cd tests && npm run prove -- kitchen-games
const G = require('../game-round');
module.exports = {
  title: 'Ten mascot jokes hide the kitchen games and live scores',
  asked: 'Rotate through ten jokes before repeating. Keep the live team leaderboard behind the seventh tap.',
  async run(P) {
    const { L, b } = P;
    const extra = { [G.fridge]: { by: 'sam', scores: { sam: 75000, bo: 50000 } } };
    const ann = await G.open(b, { extra });
    const sam = await G.open(b, { extra, who: 'sam', deviceUid: 'other-phone' });
    try {
      const lines = new Set();
      for (const [i, start] of ['Ann taps the mascot on her phone.', 'Ann taps away and starts another joke.'].entries()) {
        if (i) await ann.locator('.wall-date').tap();
        for (let tap = 4; tap <= 6; tap++) {
          // Keep the first view in context, then show the next two lines up close.
          const crop = tap === 4 ? {} : { el: await ann.isVisible('#kitchen-quips') ? '#kitchen-quips' : '#rtitle' };
          await P.step(start + ' Tap ' + tap, ann, () => G.reveal(ann, tap === 4 ? 4 : 1), crop);
          const line = await G.quip(ann);
          P.ok(!!line && !lines.has(line) && await G.hidden(ann), 'Joke ' + (i + 1) + ', tap ' + tap + ' shows a new line with the games still hidden');
          lines.add(line);
        }
      }
      await P.step('Tap seven reveals Play in the mascot’s place', ann, () => G.reveal(ann, 1));
      const found = await ann.isVisible('#kitchen-play');
      P.ok(found && !await G.quip(ann) && !await ann.isVisible('#kitchen-games'), 'Tap seven clears the remark and waits for Ann to choose Play');
      await P.step('Ann opens the secret menu', found ? ann : null, async () => {
        if (found) await G.play(ann);
      });
      await P.check('The three games and Kitchen ladder are together', async () =>
        await G.game(ann, '[data-game]').count() === 3 && await G.game(ann, '#scores').isVisible());
      await P.check('Sam can read ten complete jokes without a repeated line', async () =>
        G.fullSet(await G.jokes(sam, 10)));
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
