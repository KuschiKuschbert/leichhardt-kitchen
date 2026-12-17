// The Easter egg uses the signed-in cook, today's game and one visible ladder.
// All the names and scores below belong to the stand-in kitchen.
const L = require('./lib');
const G = require('./game-round');
const { R, ok } = L.results();
const config = ['kitchens', L.PIN, 'config', 'main'].join('/');
const { key, game, tap, status, read, other, kitchen, counted } = G;
const daily = G.daily();
const sam = { by: 'sam', mascot: 14, games: 12, jokes: 2, unlocks: 2, visits: 2, rounds: 1 };
const calls = p => p.evaluate(() => __fake.bill.filter(r => r.path.includes('/boards/')));
const writes = p => p.evaluate(() => __fake.writes.flat().filter(r => r.path.includes('/boards/')));
const quiet = p => p.evaluate(() => !__fake.reads.some(k => k.includes('/gameDays/')) &&
  ![...__fake.bill, ...__fake.refused, ...__fake.writes.flat()].some(r => r.path.includes('/gameDays/')));
const tallyWrites = p => p.evaluate(k => __fake.writes.flat().filter(r => r.path === k).length, daily);
const tallyReads = p => p.evaluate(k => __fake.bill.filter(r => r.path === k && r.kind.startsWith('listen')).length, daily);
const fits = p => p.locator('#kitchen-games').evaluate(el => el.scrollWidth <= el.clientWidth + 1 && el.getBoundingClientRect().right <= innerWidth + 1);
const board = (by, scores) => ({ by, scores });
const text = p => game(p, '.ladder li').allTextContents();
const ready = (p, value) => status(p, '.ladder', value);
const tab = (p, index) => tap(p, '[data-tab="' + index + '"]');
const menu = async p => { await G.reveal(p); await G.play(p); };

(async () => {
  const b = await L.start();
  async function check(title, options, run) {
    const p = await G.open(b, options);
    try {
      await run(p);
      ok(!(await L.overflow(p)) && !p.errors.length, title + ' fits without page errors ' + p.errors.join(', '));
    } catch (e) {
      ok(false, title + ' ' + e.message + ' ' + p.errors.join(', '));
    } finally { await p.context().close(); }
  }
  await check('Reveal and live scores', { extra: {
    [daily]: sam,
    [key('rush')]: board('sam', { sam: 15000, ann: 15000, bo: 500 }),
    [key('pairs')]: board('bo', { bo: 31750 }),
    [key('burger')]: board('ann', { ann: 61900 }),
    [key('fridge1')]: board('sam', { sam: 91100 }),
    [key('fridge18')]: board('ann', { ann: 80401 })
  } }, async p => {
    // The pressed button briefly scales to 97%. Measure the layout boxes independently of that animation.
    const layout = () => p.evaluate(() => JSON.stringify(['.mascot', '#rtitle', '.wall-date', '#hm-day', '#hm-with'].map(selector => {
      const el = document.querySelector(selector);
      return el && [el.offsetLeft, el.offsetTop, el.offsetWidth, el.offsetHeight];
    })));
    await p.locator('.mascot').waitFor();
    const before = await layout();
    await G.reveal(p, 3);
    ok(await G.clear(p) && await G.hidden(p), 'Three mascot taps still give ordinary replay');
    const lines = new Set();
    for (let i = 4; i <= 6; i++) {
      await G.reveal(p, 1);
      const line = await G.quip(p);
      ok(line && !lines.has(line) && await G.hidden(p), 'Tap ' + i + ' reveals the next line of the joke with no Play or games');
      lines.add(line);
      ok(await layout() === before, 'Tap ' + i + ' leaves the mascot, greeting and Home cards in place');
    }
    await G.reveal(p, 1);
    ok(await p.isVisible('#kitchen-play') && await G.clear(p) && !await p.isVisible('#kitchen-games') && await layout() === before,
      'Tap seven removes the joke and reaction and reveals Play without moving Home or starting a game');
    ok(await quiet(p), 'Home and all seven taps read and write nothing for the games');
    await G.play(p);
    ok(await game(p, '[data-game]').count() === 3 && await fits(p), 'The three choices fit on the phone');
    const stats = await G.stats(p);
    ok(await G.named(p, 'Ann') && stats.mascot === '7' && stats.jokes === '1' && stats.unlocks === '1' &&
      stats.games === '0' && stats.rounds === '0', 'Ann sees seven mascot taps, one joke and one unlock before playing');
    await counted(p, 'mascot', 21);
    const totals = await kitchen(p), saved = await read(p, daily);
    ok(totals.jokes === '3' && totals.unlocks === '3' && totals.games === '12' && totals.rounds === '1' &&
      await game(p, '#kitchen-stats h2').filter({ hasText: /3 visits/i }).isVisible(), 'The kitchen combines Ann’s first visit with Sam’s two');
    ok(await tallyWrites(p) === 1 && saved.by === 'ann' && saved.visits === 3 && saved.mascot === 21 &&
      Object.keys(saved).sort().join() === 'by,games,jokes,mascot,rounds,unlocks,visits', 'Play saves one daily total without names, nicknames or scores');
    await other(p, daily, { ...sam, mascot: 28, jokes: 4, unlocks: 4, visits: 4 });
    await counted(p, 'mascot', 28);
    ok((await G.stats(p)).mascot === '7' && (await kitchen(p)).jokes === '4', 'Sam’s next visit changes only the kitchen row on Ann’s open menu');
    await p.context().setOffline(true);
    await status(p, '#kitchen-stats h2', /offline/i);
    ok(!Object.values(await kitchen(p)).some(n => /\d/.test(n)) && (await G.stats(p)).mascot === '7',
      'Offline hides the stale kitchen numbers and keeps Ann’s own totals');
    await p.context().setOffline(false);
    await counted(p, 'mascot', 28);
    await tap(p, '#player');
    const option = game(p, '[data-player][aria-pressed="false"]').first();
    const nickname = await option.locator('span').innerText();
    await option.tap();
    ok((await G.stats(p)).games === '2', 'Choosing a challenge nickname takes two game taps');
    await counted(p, 'games', 14);
    ok(await tallyWrites(p) === 2, 'Both nickname taps reach the kitchen together on return to the menu');
    await tap(p, '#back');
    await p.locator('#kitchen-games').waitFor({ state: 'detached' });
    await L.waitFor(p, k => __fake.dump()[k].games === 15, daily);
    ok(await tallyWrites(p) === 3, 'Leaving the menu sends the final tap once');
    await menu(p);
    await counted(p, 'mascot', 35);
    ok(await G.named(p, 'Ann') && await game(p, '#player').filter({ hasText: nickname }).isVisible() &&
      (await G.stats(p)).mascot === '14', 'After Home, Ann keeps her challenge nickname and sees fourteen mascot taps');
    ok(!(await calls(p)).length, 'Home, replay and the secret menu read no scores');
    await tap(p, '#scores');
    await ready(p, '15,000');
    const rows = await text(p);
    ok(rows.length === 3 && rows.slice(0, 2).every(r => /#1/.test(r)) && /#3.*Bo/.test(rows[2]), 'Two equal scores share first and Bo is third');
    ok(await game(p, 'li.you').filter({ hasText: 'Ann' }).count() === 1, 'The person signed in is highlighted');
    await other(p, key('rush'), board('bo', { bo: 72000, sam: 15000, ann: 15000 }));
    await ready(p, '72,000');
    ok(/Bo.*72,000/.test((await text(p))[0]), 'Another phone takes first place without a refresh');
    for (const [index, points, label] of [[1, '31,750', 'Pairs'], [2, '61,900', 'Burger'], [3, '91,100', 'Fridge']]) {
      await tab(p, index);
      await ready(p, points);
      ok((await text(p)).length === 1 && await fits(p), label + ' shows only its own score');
    }
    await game(p, '#number').selectOption({ label: '18' });
    await ready(p, '80,401');
    ok((await text(p)).length === 1 && (await calls(p)).at(-1).path === key('fridge18'), 'Order 18 has its own ladder');
    const cost = (await calls(p)).length;
    await other(p, G.fridge, board('sam', { sam: 100000 }));
    ok((await calls(p)).length === cost && /80,401/.test((await text(p))[0]), 'The previous order is no longer watched');
    await p.keyboard.press('Escape');
    await p.locator('#kitchen-games').waitFor({ state: 'detached' });
    await other(p, key('fridge18'), board('bo', { ann: 80401, bo: 97500 }));
    ok((await calls(p)).length === cost && await p.isVisible('.mascot'), 'Escape restores Home and stops board reads');
  });

  await check('Ten mascot jokes', {}, async p => {
    await p.locator('.mascot').waitFor();
    const first = await G.jokes(p, 5);
    await p.reload();
    await p.locator('.mascot').waitFor();
    first.push(...await G.jokes(p, 5));
    ok(G.fullSet(first), 'All ten jokes get their own three reactions, even with a reload halfway through');
    const next = await G.jokes(p, 10);
    const sorted = draws => draws.map(lines => JSON.stringify(lines)).sort().join();
    ok(G.fullSet(next) && sorted(first) === sorted(next), 'After ten draws the same jokes return with their three lines in order');
    ok(first[9].reaction !== next[0].reaction, 'The first joke after a shuffle is different from the last one');
    ok(await G.hidden(p) && await quiet(p), 'Interrupted jokes never open a game or contact the shared kitchen');
    // Reads can still return the last saved joke after storage fills up.
    await p.evaluate(() => {
      const set = Storage.prototype.setItem;
      Storage.prototype.setItem = function (k, v) {
        if (k === 'lk.mascot.ann') throw new Error('Storage full');
        return set.call(this, k, v);
      };
    });
    ok(G.fullSet(await G.jokes(p, 10)), 'The next ten stay different when the phone cannot save');
  });

  await check('Interrupted taps', {}, async p => {
    await G.reveal(p, 3);
    await p.clock.fastForward(2100);
    await G.reveal(p, 1);
    ok(await G.clear(p) && await G.hidden(p), 'A two-second gap starts the early taps again');
    await G.reveal(p, 2);
    const start = await G.frame(p, true);
    const interrupted = await G.quip(p);
    await p.clock.runFor(230);
    const middle = await G.frame(p);
    await p.clock.runFor(290);
    const end = await G.frame(p);
    ok(interrupted && start?.phase === '0' && end?.phase === '4' && start.art && middle?.art && end.art &&
      (start.art !== middle.art || middle.art !== end.art) &&
      await p.locator('.mascot canvas').count() === 2, 'Tap four animates a separate drawing over the ordinary mascot');
    await p.clock.fastForward(3100);
    ok(await G.clear(p) && await p.isVisible('.mascot canvas') && await G.hidden(p), 'A three-second gap restores the ordinary mascot');
    await p.emulateMedia({ reducedMotion: 'reduce' });
    await G.reveal(p, 3);
    const still = await G.frame(p, true);
    const fresh = await G.quip(p);
    ok(still?.phase === '4' && !!still.art, 'Reduced motion shows the final pose straight away');
    ok(fresh && fresh !== interrupted, 'An interruption after line one still uses up that joke');
    await p.clock.fastForward(2500);
    await G.reveal(p, 2);
    const last = await G.quip(p);
    ok(last && last !== fresh && await G.hidden(p), 'A pause shorter than three seconds keeps the joke going through tap six');
    await p.locator('.wall-date').tap();
    await G.reveal(p, 1);
    ok(await G.clear(p) && await G.hidden(p) && await quiet(p), 'Tapping elsewhere removes the reaction without reading or writing game data');
    await G.reveal(p, 6);
    await p.clock.fastForward(12010);
    ok(!await G.quip(p) && await G.hidden(p), 'Play goes away after twelve seconds');
    await p.locator('.mascot').focus();
    for (let i = 0; i < 8; i++) await p.keyboard.down('Enter');
    await p.keyboard.up('Enter');
    ok(!await G.quip(p) && await G.hidden(p), 'Holding Enter cannot discover or open the games');
  });

  await check('Send and retry', { extra: { [G.fridge]: board('sam', { sam: 75000, bo: 50000 }) } }, async p => {
    await menu(p);
    await counted(p, 'mascot', 7);
    await tap(p, '[data-game="C"]');
    const watched = await tallyReads(p);
    await other(p, daily, { ...sam, games: 0, rounds: 0 });
    await G.order(p);
    ok(await tallyReads(p) === watched && await tallyWrites(p) === 1, 'The puzzle stops the kitchen listener and seven moves make no extra writes');
    await tap(p, '#undo');
    ok(!await game(p, '#go').count() && !(await writes(p)).length, 'Undo on move seven never publishes the provisional score');
    await game(p, '.tile').nth(21).tap();
    await p.evaluate(() => { __fake.failReads = /\/boards\//; });
    await tap(p, '#go');
    await status(p, '#post-state', /not sent/i);
    ok(!('ann' in (await read(p)).scores) && await game(p, '#retry-post').isVisible(), 'A failed send keeps the result and offers retry');
    await p.evaluate(() => { __fake.failReads = null; __fake.liteCommitDelay = 650; });
    await tap(p, '#retry-post');
    await status(p, '#post-state', /sending/i);
    await other(p, G.fridge, board('bo', { sam: 75000, bo: 82000 }));
    await status(p, '#post-state', /best/i);
    const first = await read(p);
    ok(first.by === 'ann' && first.scores.ann === 98113 && first.scores.sam === 75000 && first.scores.bo === 82000,
      'The confirmed score is Ann’s and preserves both teammates, including the later finish');
    ok((await writes(p)).length === 1 && Object.keys(first).sort().join() === 'by,scores', 'Only the result is written, without a name or game history');
    await tap(p, '#team-fold > summary');
    await ready(p, '98,113');
    ok((await text(p)).length === 3 && /Ann/.test((await text(p))[0]), 'The receipt opens the same live order');
    await other(p, G.fridge, board('sam', { ...first.scores, sam: 100000 }));
    await ready(p, '100,000');
    ok(/Sam/.test((await text(p))[0]), 'A later finish changes the receipt order too');
    await tap(p, '#team-fold > summary');
    await tap(p, '#again');
    await G.order(p);
    await tap(p, '#go');
    await status(p, '#post-state', /best/i);
    ok((await writes(p)).length === 1, 'An equal replay makes no duplicate write');
    await L.waitFor(p, k => __fake.dump()[k].rounds === 2, daily);
    const completed = await read(p, daily);
    ok(completed.mascot === 14 && completed.games > 7 && await tallyWrites(p) === 3,
      'Each round sends one batch, including the moves and preserving the other phone’s contribution');
    await tap(p, '#versus');
    await game(p, '[data-rival]').first().tap();
    await other(p, daily, { ...completed, by: 'sam', games: completed.games + 1 });
    await G.order(p, true);
    await tap(p, '#go');
    await status(p, '#post-state', /guest round/i);
    ok((await writes(p)).length === 1 && (await read(p)).scores.ann === 98113, 'A guest’s perfect round cannot replace Ann’s score');
    ok(await tallyReads(p) === watched && await tallyWrites(p) === 3, 'A guest turn neither watches nor updates the kitchen totals');
    await tap(p, '#choose');
    await counted(p, 'rounds', 2);
    ok((await G.stats(p)).rounds === '2', 'Both totals include Ann’s round and replay, with the guest round left out');
  });

  await check('Two devices for one cook', {}, async p => {
    await p.locator('.mascot').waitFor();
    const result = await p.evaluate(async ({ day, path }) => {
      const session = LK_PREP.gameSession();
      __fake.deny = /\/boards\//;
      // The other device wins between the transaction read and the server's refusal.
      __fake.server = { [path]: { by: 'ann', scores: { ann: 75000 } } };
      const higher = await session.post(day, 'burger', 50000);
      __fake.server[path] = { by: 'sam', scores: { ann: 25000, sam: 100000 } };
      const refused = await session.post(day, 'burger', 50000).then(() => false, e => e.code === 'permission-denied');
      return { higher, refused };
    }, { day: G.day, path: key('burger') });
    ok(result.higher === 75000 && result.refused, 'Only a confirmed higher best for the same cook settles a refused score');
  });

  await check('Lost tally answer', {}, async p => {
    await p.evaluate(() => { __fake.lose = /gameDays/; });
    await menu(p);
    await status(p, '#kitchen-stats h2', /unconfirmed/i);
    await p.evaluate(() => { __fake.lose = null; });
    await tap(p, '#back');
    await menu(p);
    await counted(p, 'mascot', 14);
    ok((await read(p, daily)).visits === 2 && (await G.stats(p)).mascot === '14',
      'A lost answer never adds the same batch twice');
    await other(p, daily, { ...sam, games: '<img id=bad>' });
    await status(p, '#kitchen-stats h2', /unavailable/i);
    ok(!await game(p, '#bad').count() && !(await game(p, '#kitchen-stats').innerText()).includes('img'),
      'An invalid counter clears the numbers without inserting text or markup');
  });

  await check('Waiting and refused reads', { cold: 'gameDays', extra: { [key('rush')]: board('ann', { ann: 42300 }) } }, async p => {
    await menu(p);
    await status(p, '#kitchen-stats h2', /waiting/i);
    ok(!Object.values(await kitchen(p)).some(n => /\d/.test(n)), 'A cached answer never starts the kitchen total at zero');
    await tap(p, '#scores');
    await status(p, '#live-state', /offline|connecting/i);
    ok(!await game(p, '.no-score').count() && !await game(p, '.ladder li').count(), 'An empty cache is not an empty board');
    await p.evaluate(() => { __fake.warm(); });
    await ready(p, '42,300');
    await p.evaluate(() => { __fake.denyListen = /\/boards\//; });
    await tab(p, 2);
    await status(p, '#live-state', /could not load/i);
    ok(!await game(p, '.no-score').count() && !await game(p, '.ladder li').count(), 'A refused read does not show another game’s scores or claim a first round');
    await p.evaluate(() => { __fake.denyListen = null; });
    await tap(p, '#retry-read');
    await game(p, '.no-score').waitFor();
    ok(await game(p, '#live-state').filter({ hasText: /live/i }).isVisible(), 'An empty board is confirmed after retry');
  });

  const cfg = L.seed()[config];
  const long = 'Bo <img id=bad> ' + 'M'.repeat(49);
  cfg.people.find(r => r.id === 'bo').name = long;
  const full = 'Sam <img id=bad> Cook';
  cfg.people.find(r => r.id === 'sam').name = full;
  await check('Midnight', { who: 'sam', clock: Date.parse('2026-12-17T23:59:00+10:00'), extra: {
    [G.daily('2026-12-18')]: sam,
    [config]: cfg, [key('rush')]: board('bo', { bo: 56000 }), [key('rush', '2026-12-18')]: board('sam', { sam: 29500 })
  } }, async p => {
    await menu(p);
    ok(await G.named(p, full) && !await game(p, '#bad').count() &&
      !await game(p, '.mast h1').filter({ hasText: 'Cook' }).count(), 'Sam sees his first name in the heading and his full kitchen name as plain text');
    await tap(p, '#scores');
    await ready(p, '56,000');
    ok((await text(p))[0].includes('Bo <img id=bad>') && !await game(p, '#bad').count() && await fits(p), 'A long kitchen name stays text and fits');
    await p.clock.fastForward(65000);
    await ready(p, '29,500');
    ok((await text(p)).length === 1 && !(await text(p))[0].includes('56,000'), 'At Queensland midnight the previous scores leave the screen');
    await tap(p, '#back');
    await counted(p, 'mascot', 14);
    ok((await G.stats(p)).mascot === '7', 'The new kitchen day keeps the phone’s own totals separate');
    await p.evaluate(() => { __fake.denyListen = /gameDays/; });
    await other(p, G.daily('2026-12-18'), { ...sam, games: 20 });
    await status(p, '#kitchen-stats h2', /unavailable/i);
    ok(!Object.values(await kitchen(p)).some(n => /\d/.test(n)), 'A refused listener clears the shared numbers');
  });

  await check('Menu open at midnight', { clock: Date.parse('2026-12-17T23:59:00+10:00') }, async p => {
    await menu(p);
    await counted(p, 'mascot', 7);
    await p.clock.fastForward(65000);
    await counted(p, 'mascot', 0);
    ok((await G.stats(p)).mascot === '7' && /18 Dec/i.test(await game(p, '.mast span').innerText()) &&
      !(await read(p, G.daily('2026-12-18'))), 'A new day refreshes the menu without counting another visit');
  });

  await check('Daily lock', { clock: Date.parse('2026-12-17T03:59:00+10:00'), extra: { [key('rush')]: board('ann', { ann: 50000 }) } }, async p => {
    await menu(p);
    await tap(p, '#scores');
    await ready(p, '50,000');
    await p.clock.fastForward(90000);
    await L.waitFor(p, () => !LK_PREP.privateAccess() && !!LK_PREP.workLock());
    ok(!await p.locator('#kitchen-games').count(), 'The 04:00 lock removes the open game and all names');
  });
  for (const [label, options] of [
    ['Shared tablet', { width: 768, height: 1024, deviceMode: 'shared' }],
    ['Functions only', { width: 1920, height: 1080, extra: { [config]: { ...cfg, fnOnlyIds: ['ann'] } } }]
  ]) await check(label, options, async p => {
    await G.reveal(p, 3);
    for (let i = 4; i <= 7; i++) {
      await G.reveal(p, 1);
      ok(await G.clear(p) && await G.hidden(p), label + ' keeps the Easter egg private on tap ' + i);
    }
    ok(!await p.locator('#chef-stats, #kitchen-stats').count() && await quiet(p), label + ' shows no counts and reads or writes no game data');
  });
  await b.close();
  L.report(R);
})().catch(e => { console.error(e); process.exit(1); });
