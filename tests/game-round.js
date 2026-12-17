// The same kitchen day and seven taps in the click tests and the before and after pictures.
const L = require('./lib');
const day = '2026-12-17';
const daily = (date = day) => ['kitchens', L.PIN, 'gameDays', date].join('/');
const key = (board, date) => [daily(date), 'boards', board].join('/');
const fridge = key('fridge1');
const open = (b, { route = '#/', ...options } = {}) => L.open(b, route, {
  clock: Date.parse(day + 'T14:00:00+10:00'), who: options.admin ? undefined : 'ann', width: 390, height: 844, touch: true, ...options
});
const quip = async p => await p.isVisible('#kitchen-quips') ? (await p.locator('#kitchen-quips').innerText()).trim() : '';
const clear = async p => !await p.locator('#kitchen-quips, .mascot canvas[data-reaction]').count();
const hidden = async p => !await p.isVisible('#kitchen-play') && !await p.isVisible('#kitchen-games');
const game = (p, selector) => p.locator('#kitchen-games').locator(selector);
const tap = (p, selector) => game(p, selector).tap();
const named = async (p, name) => await game(p, '.mast h1').filter({ hasText: name.split(' ')[0] }).isVisible() &&
  await game(p, '.share-note').filter({ hasText: name }).isVisible();
const noCounts = async p => !await game(p, '#chef-stats, #kitchen-stats, #game-activity, [data-stat], [data-count]').count() &&
  !await game(p, 'main').filter({ hasText: /mascot taps|game taps|game activity|kitchen today/i }).count();
const noActivityReads = p => p.evaluate(() => !__fake.reads.concat([...__fake.bill, ...__fake.refused].map(r => r.path))
  .some(path => /\/gameDays\/[^/]+$/.test(path)));
const counted = (p, field, n, id = 'ann') => L.waitFor(p,
  ([path, k, who, expected]) => __fake.dump()[path]?.people?.[who]?.[k] === expected, [daily(), field, id, n]);
const member = (p, id) => p.locator('#game-activity [data-member="' + id + '"]');
const activity = (p, id) => member(p, id).locator('[data-count]:visible').evaluateAll(items =>
  Object.fromEntries(items.map(el => [el.dataset.count, el.innerText.trim()])));
const total = (p, taps) => member(p, 'total').locator('[data-count="mascot"]').filter({ hasText: new RegExp('^' + taps + '$') }).waitFor();
async function reveal(p, count = 7) {
  const chef = p.locator('.mascot');
  for (let i = 0; i < count; i++) await chef.tap();
}
// A synchronous click lets us read the first frame before the clock advances.
const frame = (p, click = false) => p.evaluate(press => {
  if (press) document.querySelector('.mascot').click();
  const layer = document.querySelector('.mascot canvas[data-reaction]');
  if (!layer?.offsetWidth || !layer.offsetHeight) return null;
  const pixels = layer.getContext('2d').getImageData(0, 0, layer.width, layer.height).data;
  return { ...layer.dataset, art: pixels.some(value => value) ? layer.toDataURL() : '' };
}, click);
// Use the actual mascot and its outside-tap reset to sample a whole shuffle.
// The shorter reveal journey uses real touchscreen taps for the same controls.
const jokes = (p, count) => p.evaluate(n => {
  const chef = document.querySelector('.mascot'), date = document.querySelector('.wall-date');
  return Array.from({ length: n }, () => {
    const lines = [];
    let reaction;
    for (let tap = 1; tap <= 6; tap++) {
      chef.click();
      if (tap >= 4) {
        const line = document.querySelector('#kitchen-quips');
        const art = chef.querySelector('canvas[data-reaction]')?.dataset;
        if (tap === 4) reaction = art?.reaction;
        const matched = reaction && art?.reaction === reaction && Number(art.beat) === tap - 4;
        lines.push(matched && line?.offsetWidth && line.offsetHeight ? line.innerText.trim() : '');
      }
    }
    date.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    return { reaction, lines };
  });
}, count);
const fullSet = draws => draws.map(d => d.reaction).sort().join(' ') === 'avo bell break chip egg hat knock roll sneak spud' &&
  draws.every(d => d.lines.every(Boolean) && d.lines.join(' ').toLowerCase().includes(d.reaction === 'sneak' ? 'casual' : d.reaction)) &&
  new Set(draws.flatMap(d => d.lines)).size === 30;
async function play(p) {
  await p.locator('#kitchen-play').tap();
  await game(p, '#scores').waitFor();
}
// Keep the team invitation inside the synthetic browser, off the real clipboard.
async function pasteChallenge(p) {
  await tap(p, '#duel');
  const code = await game(p, '.match-code').textContent();
  await p.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { async writeText(text) { window.invite = text; } } });
  });
  await tap(p, '#copy');
  await tap(p, '#back');
  await tap(p, '#choose');
  await tap(p, '#match');
  await game(p, '#code').evaluate(el => {
    const clipboardData = new DataTransfer();
    clipboardData.setData('text/plain', window.invite);
    el.dispatchEvent(new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData }));
  });
  return code;
}
async function order(p, perfect = false) {
  // Order one on this date. Let the tiles settle between taps.
  const path = perfect ? [8, 17, 19, 19, 12, 10, 21] : [8, 19, 19, 17, 12, 10, 21];
  for (const index of path) {
    await game(p, '.tile').nth(index).tap();
    await p.clock.runFor(270);
  }
  await game(p, '#go').waitFor();
}
const read = (p, path = fridge) => p.evaluate(k => __fake.dump()[k], path);
const other = (p, path, record) => p.evaluate(({ k, v }) => __fake.write(k, v), { k: path, v: record });
const status = (p, selector, text) => game(p, selector).filter({ hasText: text }).waitFor();
module.exports = { day, daily, key, fridge, open, jokes, fullSet, quip, clear, frame, named, noCounts, noActivityReads,
  counted, member, activity, total, hidden, game, tap, reveal, play, pasteChallenge, order, read, other, status };
