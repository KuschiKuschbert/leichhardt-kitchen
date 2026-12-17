// cd tests && npm run prove -- games-flat
const G = require('../game-round');
// What a cook can see as depth inside the games: a blurred shadow, a glow, a bevel, a drop shadow on a picture, a
// smooth gradient. The book's own look allows the one raised paper card (a hard 4 px shadow) and nothing else.
const depth = (p, sel) => G.game(p, sel).evaluateAll(list => list.map(el => {
  const s = getComputedStyle(el);
  const outer = s.boxShadow === 'none' ? [] : s.boxShadow.split(/,(?![^(]*\))/).map(x => x.trim()).filter(x => !/inset/.test(x));
  const smooth = /(^|[^-])(linear|radial)-gradient/.test(s.backgroundImage) && !/repeating/.test(s.backgroundImage);
  const beforeImage = getComputedStyle(el, '::before').backgroundImage;
  return { cls: el.className, outer, filter: s.filter, smooth, text: s.textShadow !== 'none', spark: beforeImage !== 'none' };
}));
const flat = list => list.every(d => d.outer.every(x => /rgba?\(28, 29, 31, 0\.12\) 0px 4px 0px 0px/.test(x)) &&
  !/drop-shadow/.test(d.filter) && !d.smooth && !d.text && !d.spark);
module.exports = {
  title: 'The hidden games look as flat as the rest of the book',
  asked: 'The secret games look deeper and less flat than the rest of the app. Match the rest of the app.',
  async run(P) {
    const { L, b } = P;
    const open = async sel => {
      const p = await G.open(b, {});
      await G.reveal(p, 7);
      await p.waitForSelector('#kitchen-play', { timeout: 5000 });
      await G.play(p);
      if (sel) { await G.game(p, sel).tap(); await p.clock.runFor(1500); }
      return p;
    };
    const menu = await open();
    await P.step('Ann opens the secret menu', menu);
    P.ok(flat(await depth(menu, '.arcade-card, .poster-art, .plays button, .menu-tools button, .mini-chef, .mini-burger, .mini-fridge, .poster-art i')),
      'The menu cards, pictures and buttons carry no glow, bevel, blur or sunburst, only the book\'s raised paper');
    await menu.context().close();
    const rush = await open('[data-game="E"]');
    await P.step('Ann opens Pass Panic', rush);
    P.ok(flat(await depth(rush, '.bill, .galley, .station, .supply, .runner b')), 'Pass Panic\'s tickets, kitchen and pantry are flat');
    await rush.context().close();
    const drop = await open('[data-game="B"]');
    await P.step('Ann opens Burger Drop', drop);
    P.ok(flat(await depth(drop, '.bd-grill, .bd-zone, .bd-piece svg, .bd-plate')), 'Burger Drop\'s grill, stripe and plate are flat');
    await drop.context().close();
    const raid = await open('[data-game="C"]');
    await P.step('Ann opens Fridge Raid', raid);
    P.ok(flat(await depth(raid, '.pop, .tile, .tile svg')), 'Fridge Raid\'s board and tiles are flat');
    await raid.context().close();
  }
};
