// The two timed rounds use the same signed-in kitchen identity as the puzzle.
const L = require('./lib');
const G = require('./game-round');
const { R, ok } = L.results();
const { tap, game, key, read, status } = G;

(async () => {
  const b = await L.start();
  try {
    const p = await G.open(b);
    await G.reveal(p);
    await G.play(p);
    await tap(p, '#pairs');
    await tap(p, '.supply[data-food="0"]');
    await tap(p, '.station:first-of-type');
    await p.clock.fastForward(1900);
    ok(/Chopped tomato/.test(await game(p, '#reply').innerText()), 'A cook can use the chopping board by touch');
    await p.clock.fastForward(91000);
    await tap(p, '#go');
    await status(p, '#post-state', 'Best');
    const pairs = await read(p, key('pairs'));
    ok(pairs.by === 'ann' && pairs.scores.ann === 0 && !await read(p, key('rush')), 'An unfinished dish earns zero on Pairs only');
    await tap(p, '#choose');
    await tap(p, '[data-game="B"]');
    await tap(p, '#go');
    await tap(p, '#pause');
    ok(await game(p, '#go').isDisabled(), 'A paused burger cannot score');
    await tap(p, '#pause');
    for (let n = 0; n < 10; n++) {
      await p.clock.runFor(1080);
      await tap(p, '#go');
    }
    ok(await game(p, '#go').filter({ hasText: 'See results' }).isVisible(), 'The last drop leaves results for a deliberate tap');
    await tap(p, '#go');
    await status(p, '#post-state', 'Best');
    const burger = await read(p, key('burger'));
    const total = Number((await game(p, '.total').textContent()).replaceAll(',', ''));
    ok(total > 0 && total <= 100000 && burger.by === 'ann' && burger.scores.ann === total, 'The ten-layer receipt matches the saved score');
    const code = await G.pasteChallenge(p);
    const pasted = await game(p, '#code').inputValue();
    ok(pasted === code, 'Pasting the whole team chat invitation fills in just the challenge code');
    await game(p, '#code').fill(code);
    await tap(p, 'form button');
    await tap(p, '#accept');
    const target = await game(p, '.stamp').textContent();
    ok(await game(p, '.bd').isVisible() && target === (total === 100000 ? 'Match ' : 'Beat ') + total.toLocaleString('en-AU'),
      'The code starts the same game with a target');
    ok(JSON.stringify(burger) === JSON.stringify(await read(p, key('burger'))) && !p.errors.length,
      'A challenge leaves the actual result alone and triggers no errors');
  } finally { await b.close(); }
  L.report(R);
})().catch(e => { console.error(e); process.exit(1); });
