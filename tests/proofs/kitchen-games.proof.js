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
  title: 'Hidden games and live scores for the cooks, activity for the chefs',
  asked: 'Keep tap counts out of the games. Show each cook’s activity and today’s kitchen total only in staff management.',
  async run(P) {
    const { L, b } = P;
    const daily = G.daily();
    const extra = { [G.fridge]: { by: 'sam', scores: { sam: 75000, bo: 50000 } } };
    const ann = await G.open(b, { extra });
    const sam = await G.open(b, { extra, who: 'sam', deviceUid: 'other-phone' });
    let admin;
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
        // The server saves the taps, then the reply to this phone goes missing.
        await ann.evaluate(() => { __fake.lose = /gameDays/; __fake.loseCode = 'unavailable'; });
        await G.play(ann);
        await G.counted(ann, 'visits', 1);
        await ann.evaluate(() => { __fake.lose = null; });
      });
      await P.check('The three games and Kitchen ladder are together', async () =>
        await G.game(ann, '[data-game]').count() === 3 && await G.game(ann, '#scores').isVisible());
      await P.check('Ann sees her name and no activity counts. Her phone never reads the staff record.', async () =>
        await G.named(ann, 'Ann') && await G.noCounts(ann) && await G.noActivityReads(ann));
      await P.check('Sam can read ten complete jokes with ten different reactions and no repeated line', async () =>
        G.fullSet(await G.jokes(sam, 10)));
      await P.step('Sam opens his own secret menu', found ? sam : null, async () => {
        if (!found) return;
        // Pass the committed daily record between the two isolated stand-ins.
        const opened = await G.read(ann, daily);
        if (opened?.people) await G.other(sam, daily, opened);
        await G.reveal(sam);
        await G.play(sam);
        if (opened?.people) {
          await G.counted(sam, 'visits', 1, 'sam');
          await G.other(ann, daily, await G.read(sam, daily));
        }
      }, { el: '#kitchen-games .mast' });
      await P.check('Even a sous chef sees no activity in the games', async () =>
        await G.named(sam, 'Sam') && await G.noCounts(sam) && await G.noActivityReads(sam));
      await P.step('Sam opens the same order on his phone and leaves the ladder open', found ? sam : null, async () => {
        if (!found) return;
        await G.tap(sam, '#scores');
        await G.tap(sam, '[data-tab="3"]');
        await G.status(sam, '.ladder', '75,000');
      }, { el: '#kitchen-games .page' });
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
      }, { el: '#kitchen-games .page' });
      await P.check('Ann is first, Sam is second and Bo is third on Sam’s phone', async () => {
        const rows = await G.game(sam, '.ladder li').allTextContents();
        return rows.length === 3 && /Ann.*98,113/.test(rows[0]) && /Sam.*75,000/.test(rows[1]) && /Bo.*50,000/.test(rows[2]);
      });
      await P.step('Ann checks what happens on a guest turn', found ? ann : null, async () => {
        if (found) await G.tap(ann, '#versus');
      }, { el: '#kitchen-games .page' });
      await P.check('The guest page says the phone stays signed in before anyone starts', async () =>
        await G.game(ann, '.page').filter({ hasText: /still signed in to the Kitchen Book/i }).isVisible());
      let challenge;
      await P.step('Ann pastes the full invitation into Enter challenge', found ? ann : null, async () => {
        if (!found) return;
        await G.tap(ann, '#back');
        challenge = await G.pasteChallenge(ann);
      }, { el: '#kitchen-games .page' });
      await P.check('The message fills in the challenge code and leaves the score alone', async () =>
        !!challenge && await G.game(ann, '#code').inputValue() === challenge && (await G.read(ann)).scores.ann === 98113);
      if (found) await G.tap(ann, '#back');
      await P.check('Returning to the games shows no activity counts or staff data', async () =>
        await G.named(ann, 'Ann') && await G.noCounts(ann) && await G.noActivityReads(ann));
      const recorded = await G.read(ann, daily);
      admin = await G.open(b, { route: '#/admin', admin: true, width: 1280, height: 900, extra: recorded ? { [daily]: recorded } : {} });
      await bookFonts(admin);
      const crop = { el: '.ad-main .ad-heading' };
      await P.step('The admin opens the staff list in Team', admin, async () => {
        await L.adminTab(admin, 'people');
        if (!await admin.locator('#game-activity').count()) return;
        crop.el = '#game-activity';
        await G.total(admin, 80);
      }, crop);
      await P.check('Even after a lost reply the admin sees 13 taps for Ann, 67 for Sam and 80 for the kitchen', async () =>
        (await G.activity(admin, 'ann')).mascot === '13' && (await G.activity(admin, 'sam')).mascot === '67' &&
        (await G.activity(admin, 'total')).mascot === '80');
      await P.check('The two visits and Ann’s completed round appear on the staff page', async () => {
        const totals = await G.activity(admin, 'total');
        return totals.visits === '2' && totals.rounds === '1' && (await G.activity(admin, 'ann')).rounds === '1' &&
          !await L.overflow(admin) && !admin.errors.length;
      });
      await P.check('Both phones fit with no page errors', async () =>
        !(await L.overflow(ann)) && !(await L.overflow(sam)) && !ann.errors.length && !sam.errors.length);
      await P.step('The admin scrolls back to the roster', admin, async () => {
        await admin.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
      });
      await P.check('No extra navigation row pushes the staff list down', async () =>
        await admin.locator('.pp-room').isVisible() && !await admin.locator('.a-onpage').isVisible());
      await P.step('Ann taps the mascot again before signing out', ann, async () => {
        if (found) await G.tap(ann, '#back');
        await ann.evaluate(() => { __fake.liteCommitDelay = 20000; });
        await G.reveal(ann, 1);
        await ann.clock.runFor(5300);
      }, { el: '#rtitle' });
      await P.check('A delayed mascot count never blocks sign-out', async () =>
        await ann.evaluate(() => !LK_PREP.unsent() && LK_PREP.signOut()));
    } finally {
      if (admin) await admin.context().close();
      await ann.context().close();
      await sam.context().close();
    }
  }
};
