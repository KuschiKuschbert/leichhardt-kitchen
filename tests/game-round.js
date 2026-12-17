// The same kitchen day and seven taps in the click tests and the before and after pictures.
const L = require('./lib');
const day = '2026-12-17';
const key = (board, date = day) => ['kitchens', L.PIN, 'gameDays', date, 'boards', board].join('/');
const fridge = key('fridge1');
const open = (b, options = {}) => L.open(b, '#/', {
  clock: Date.parse(day + 'T14:00:00+10:00'), who: 'ann', width: 390, height: 844, touch: true, ...options
});
const quip = async p => await p.isVisible('#kitchen-quips') ? (await p.locator('#kitchen-quips').innerText()).trim() : '';
const hidden = async p => !await p.isVisible('#kitchen-play') && !await p.isVisible('#kitchen-games');
const game = (p, selector) => p.locator('#kitchen-games').locator(selector);
const tap = (p, selector) => game(p, selector).tap();
async function reveal(p, count = 7) {
  const chef = p.locator('.mascot');
  for (let i = 0; i < count; i++) await chef.tap();
}
// Use the actual mascot and its outside-tap reset to sample a whole shuffle.
// The shorter reveal journey uses real touchscreen taps for the same controls.
const jokes = (p, count) => p.evaluate(n => {
  const chef = document.querySelector('.mascot'), date = document.querySelector('.wall-date');
  return Array.from({ length: n }, () => {
    const lines = [];
    for (let tap = 1; tap <= 6; tap++) {
      chef.click();
      if (tap >= 4) {
        const line = document.querySelector('#kitchen-quips');
        lines.push(line?.offsetWidth && line.offsetHeight ? line.innerText.trim() : '');
      }
    }
    date.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    return lines;
  });
}, count);
const fullSet = draws => draws.length === 10 && draws.every(lines => lines.length === 3 && lines.every(Boolean)) &&
  new Set(draws.flat()).size === 30;
async function play(p) {
  await p.locator('#kitchen-play').tap();
  await game(p, '#scores').waitFor();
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
module.exports = { day, key, fridge, open, jokes, fullSet, quip, hidden, game, tap, reveal, play, order, read, other, status };
