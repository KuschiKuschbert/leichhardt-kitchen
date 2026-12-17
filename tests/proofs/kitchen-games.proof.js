// cd tests && npm run prove -- kitchen-games
const G = require('../game-round');
const fs = require('node:fs');
const path = require('node:path');
// The stand-in blocks external fonts. Use the council's copies of the book's
// fonts on both sides to show the same menu width a cook sees on the phone.
async function bookFonts(page) {
  const faces = [['Barlow',400,'barlow'],['Barlow',600,'barlow-600'],['Barlow',700,'barlow-700'],
    ['Barlow Condensed',700,'barlow-condensed'],['Caveat',700,'caveat']];
  await page.addStyleTag({ content: faces.map(([family,weight,file]) => {
    const data = fs.readFileSync(path.join(__dirname, '../../docs/cleaning-chef-options/fonts', file + '.woff2'));
    return '@font-face{font-family:"' + family + '";font-weight:' + weight + ';src:url(data:font/woff2;base64,' + data.toString('base64') + ')}';
  }).join('') });
  await page.evaluate(list => Promise.all(list.map(([family,weight]) => document.fonts.load(weight + ' 16px "' + family + '"'))), faces);
}
module.exports = {
  title: 'The mascot acts out ten jokes and opens a personal game menu',
  asked: 'Give each joke its own reactions. Show each cook their name, personal counts and today’s kitchen totals. Keep the live team ladder behind tap seven.',
  async run(P) {
    const { L, b } = P;
    const daily = G.daily();
    const extra = { [G.fridge]: { by: 'sam', scores: { sam: 75000, bo: 50000 } } };
    const ann = await G.open(b, { extra });
    const sam = await G.open(b, { extra, who: 'sam', deviceUid: 'other-phone' });
    try {
      await Promise.all([bookFonts(ann), bookFonts(sam)]);
      // Clip the seven Home pictures to the greeting and mascot. Seven whole phones
      // here push the end of the sheet past the browser's image size limit.
      await ann.evaluate(() => {
        const strip = document.createElement('div');
        strip.id = 'proof-greeting';
        strip.setAttribute('aria-hidden', 'true');
        const bottom = Math.ceil(document.querySelector('.wall-date').getBoundingClientRect().bottom);
        strip.style.cssText = 'pointer-events:none;position:fixed;inset:0 0 auto;height:' + (bottom + 12) + 'px';
        document.body.appendChild(strip);
      });
      const greeting = { el: '#proof-greeting' };
      const lines = new Set();
      for (const [i, start] of ['Ann taps the mascot on her phone.', 'Ann taps away and starts another joke.'].entries()) {
        if (i) await ann.locator('.wall-date').tap();
        let first;
        for (let tap = 4; tap <= 6; tap++) {
          await P.step(start + ' Tap ' + tap, ann, async () => {
            await G.reveal(ann, tap === 4 ? 4 : 1);
            await ann.clock.runFor(520);
          }, greeting);
          const line = await G.quip(ann), frame = await G.frame(ann);
          if (tap === 4) first = frame;
          P.ok(line && !lines.has(line) && frame?.art && frame.reaction === first?.reaction && Number(frame.beat) === tap - 4 &&
            (tap !== 6 || frame.art !== first.art) && await G.hidden(ann),
            'Joke ' + (i + 1) + ', tap ' + tap + ' shows the next line and its reaction with the games still hidden');
          lines.add(line);
        }
      }
      await P.step('Tap seven reveals Play in the mascot’s place', ann, () => G.reveal(ann, 1), greeting);
      await ann.locator(greeting.el).evaluate(el => el.remove());
      const found = await ann.isVisible('#kitchen-play');
      P.ok(found && await G.clear(ann) && !await ann.isVisible('#kitchen-games'), 'Tap seven clears the joke and drawing and waits for Ann to choose Play');
      await P.step('Ann opens the secret menu', found ? ann : null, async () => {
        if (!found) return;
        await G.play(ann);
        if (await G.game(ann, '#kitchen-stats').count()) await G.counted(ann, 'mascot', 13);
      });
      await P.check('The three games and Kitchen ladder are together', async () =>
        await G.game(ann, '[data-game]').count() === 3 && await G.game(ann, '#scores').isVisible());
      await P.check('Ann sees her name, 13 mascot taps, two jokes and one unlock before playing', async () => {
        const counts = await G.stats(ann);
        return await G.named(ann, 'Ann') && counts.mascot === '13' && counts.jokes === '2' && counts.unlocks === '1' && counts.rounds === '0';
      });
      await P.check('Sam can read ten complete jokes with ten different reactions and no repeated line', async () =>
        G.fullSet(await G.jokes(sam, 10)));
      await P.step('Sam opens the games and sees today’s kitchen totals beside his own', found ? sam : null, async () => {
        if (!found) return;
        // Each stand-in has its own store. Carry the confirmed daily totals between the two phones.
        const opened = await G.read(ann, daily);
        if (opened) await G.other(sam, daily, opened);
        await G.reveal(sam);
        await G.play(sam);
        if (!opened) return;
        await G.counted(sam, 'mascot', 80);
        await G.other(ann, daily, await G.read(sam, daily));
        await G.counted(ann, 'mascot', 80);
        await G.game(sam, '#kitchen-stats').scrollIntoViewIfNeeded();
      });
      await P.check('Sam sees his own name and counts', async () => await G.named(sam, 'Sam') && (await G.stats(sam)).jokes === '11');
      await P.check('Both phones show 80 kitchen taps and two visits. Ann keeps her 13 taps and Sam keeps his 67.', async () =>
        (await G.kitchen(ann)).mascot === '80' && (await G.kitchen(sam)).mascot === '80' &&
        (await G.stats(ann)).mascot === '13' && (await G.stats(sam)).mascot === '67' &&
        await G.game(sam, '#kitchen-stats h2').filter({ hasText: /2 visits/i }).isVisible());
      await P.step('Sam opens the same order on his phone and leaves the ladder open', found ? sam : null, async () => {
        if (!found) return;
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
      await P.step('Ann returns to her own menu after one round', found ? ann : null, async () => {
        if (!found) return;
        await G.tap(ann, '#choose');
        if (await G.game(ann, '#kitchen-stats').count()) {
          await G.counted(ann, 'rounds', 1);
          await G.game(ann, '#kitchen-stats').scrollIntoViewIfNeeded();
        }
      });
      await P.check('Ann sees the completed round in both rows and her game taps', async () => {
        const counts = await G.stats(ann);
        return counts.rounds === '1' && Number(counts.games) > 0 && (await G.kitchen(ann)).rounds === '1';
      });
      await P.check('Both phones fit with no page errors', async () =>
        !(await L.overflow(ann)) && !(await L.overflow(sam)) && !ann.errors.length && !sam.errors.length);
    } finally {
      await ann.context().close();
      await sam.context().close();
    }
  }
};
