// One person with the same function open in two tabs of one browser: one place for the draft (js/fnedit.js, 30 Dec 2026).
// The stand-in keeps its server data in memory in each tab, so a tab sees the other one's save after a reload.
const F = require('./function-draft-status-fixture.cjs');
const { L } = F;
const first = 'First tab words', second = 'Second tab newer words';
const save = '[data-fe="save"]';

async function tab(page) {
  const other = await page.context().newPage();
  other.errors = [];
  other.on('pageerror', e => other.errors.push(String(e)));
  await other.goto(page.url(), { waitUntil: 'load' });
  await other.locator(F.notes).waitFor();
  await L.settle(other, 600);
  return other;
}
const words = page => page.inputValue(F.notes);
// the words of the draft on the device, '' with none
const kept = (page, id = 'lantern') => page.evaluate(id => { const v = JSON.parse(localStorage.getItem('lk.fe.draft.' + id)); return v ? v.d.notes || v.d.name : ''; }, id);
// typed the way a person does it, so the box still sends its change when it is left
async function type(page, text, box = F.notes) {
  await page.bringToFront();
  await page.click(box);
  await page.fill(box, text);
  await L.settle(page, 200);
}
async function saveTab(page) {
  await page.bringToFront();
  await page.click(save);
  await L.waitFor(page, sel => !!document.querySelector('.fe-head .lk-stamp') || !!document.querySelector(sel), F.warning);
  await L.settle(page, 200);
}
async function reload(page) {
  await page.bringToFront();
  await page.reload({ waitUntil: 'load' });
  await page.locator(F.notes).waitFor();
  await L.settle(page, 600);
}

module.exports = { F, L, first, second, tab, words, kept, type, saveTab, reload };
