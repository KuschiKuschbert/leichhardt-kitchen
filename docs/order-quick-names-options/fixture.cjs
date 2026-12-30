// A busy, made-up Tuesday for the clean order names study (docs/order-quick-names-options/brief.md). Nothing here is
// real kitchen data. The book is the real one from this checkout; Firebase is the click tests' stand-in.
const fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '../..');
const L = require(path.join(root, 'tests/lib.js'));
const clock = Date.parse('2026-11-10T04:00:00Z');   // 14:00 in Queensland, a Tuesday
const today = '2026-11-10', dow = '2';
const key = p => ['kitchens', L.PIN].concat(p).join('/');
const slug = t => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const REQ = [['Milk', '6 L', ''], ['Brioche buns', '4 packs', ''], ['Coriander', '2 bunches', ''], ['Eggs', '2 trays', 'out'],
  ['Plain flour', '5 kg', ''], ['Cream', '2 L', 'out'], ['Tomatoes', '3 kg', ''], ['Butter', '2 kg', 'low']];
// what staff wrote before, spelling and all: [words, times, on Tuesdays, usual amount]
const LEARNED = [['Lemons', 30, 6, '1 box'], ['Cos lettuce', 28, 6, '2 boxes'], ['chips', 26, 5, '4 boxes'], ['Parmesan', 22, 5, '1 kg'],
  ['blue gloves L', 20, 5, '1 box'], ['Baby spinach', 18, 4, '1 box'], ['Sour cream', 17, 4, '2 tubs'], ['Garlic', 15, 4, '1 kg'],
  ['paper towel', 14, 3, '6 rolls'], ['Rump 250', 12, 3, '1 box'], ['cling wrap', 9, 1, '1 roll'], ['Gloves large', 6, 1, '2 boxes'],
  ['Thickened cream', 6, 1, '2 L'], ['Cream', 5, 1, '2 L'], ['cooking cream', 4, 0, '1 L']];
function extra() {
  const x = {};
  REQ.forEach(([text, qty, need], i) => { x[key(['orders', today, 'lines', 'q' + i])] = { text, qty, need, recipes: [], addedBy: 'Ann', addedById: 'ann',
    addedAt: clock - 3600000 + i * 60000, ordered: false, deleted: false }; });
  LEARNED.forEach(([text, uses, d, q]) => { x[key(['ordlearned', slug(text)])] = { text, uses, dow: { [dow]: d }, qtys: { [slug(q)]: { q, n: uses } } }; });
  return x;
}
async function fonts(page, base) {
  const css = fs.readFileSync(path.join(root, 'docs/order-list-options/assets/fonts.css'), 'utf8')
    .replace(/url\(([^)]+)\)/g, (_, f) => 'url(' + base + 'docs/order-list-options/assets/' + f.replace(/["']/g, '') + ')');
  await page.addStyleTag({ content: css });
  await page.evaluate(() => Promise.all(['400 16px Barlow', '600 16px Barlow', '700 16px Barlow', '700 16px "Barlow Condensed"', '700 16px Caveat'].map(f => document.fonts.load(f))));
  await L.settle(page, 400);
}
module.exports = { L, root, clock, today, key, extra, fonts, LEARNED, REQ };
