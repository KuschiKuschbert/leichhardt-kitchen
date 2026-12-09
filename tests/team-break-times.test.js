// Usual break times (head chef, 9 Dec 2026, docs/team-break-times-options/brief.md): a 2 hour split on a long day, and
// the time the kitchen usually sends people on a break filled in by itself when someone is put on a service. The
// nightly count (teamsum/main brk) and everything else is the browser's Firebase stand-in.
const L = require('./lib');
const { R, ok } = L.results();
const key = (...p) => ['kitchens', L.PIN, ...p].join('/');
const today = L.ymd(new Date(L.NOW)), tomorrow = L.ymd(new Date(L.NOW + 86400000));
const dowToday = new Date(L.NOW).getUTCDay(), dowTomorrow = (dowToday + 1) % 7;
const CFG = key('config', 'main');
const people = [
  { id: 'sam', name: 'Sam', role: 'sous', active: true, add: true, tick: true, del: true },
  { id: 'ann', name: 'Ann', role: 'staff', active: true, add: true, tick: true },
  { id: 'bo', name: 'Bo', role: 'staff', active: true, add: true, tick: true },
  { id: 'cam', name: 'Cam', role: 'staff', active: true, add: true, tick: true },
  { id: 'dee', name: 'Dee', role: 'staff', active: true, add: true, tick: true }
];
// Lunch and Dinner touch, so a cook on both has one 12 hour day: a long day takes a split
const services = [{ id: 'lunch', name: 'Lunch', from: 600, to: 960 }, { id: 'dinner', name: 'Dinner', from: 960, to: 1320 }];
const sections = [{ id: 'grill', name: 'Grill' }, { id: 'pans', name: 'Pans' }];
// tomorrow: a usual Lunch split at 14:30 and a usual Dinner meal break at 18:00; today: a usual Lunch break at 13:00
const brk = { [dowTomorrow + '|lunch']: { s: [870, 4, 8] }, [dowTomorrow + '|dinner']: { m: [1080, 5, 8] }, [dowToday + '|lunch']: { m: [780, 6, 8] } };
const sum = b => ({ [key('teamsum', 'main')]: { day: today, to: L.ymd(new Date(L.NOW - 86400000)), days: [], usual: {}, learn: {}, brk: b } });
const fixture = (extra = {}) => Object.assign({ [CFG]: { people, sousIds: ['sam'], staffIds: people.map(p => p.id), kitShifts: services, kitSecs: sections } }, extra);
const field = k => '[data-k="' + k + '"]';
const click = async (p, selector) => { await p.locator(selector).first().click(); await L.settle(p, 140); };
const check = async (p, selector, on = true) => { await p.locator(selector).setChecked(on); await L.settle(p, 140); };
const ready = p => L.waitFor(p, () => !!document.querySelector('.tm-work [data-p="tm-save"]'), null, 7000);
const said = p => p.evaluate(() => [...document.querySelectorAll('.tm-work .hint, .tm-work [role="status"], .tm-save')].map(e => e.textContent).join(' | '));
const brOf = (p, id) => p.evaluate(id => [...document.querySelectorAll('select[data-k^="tm-bat:' + id + ':"]')].map(s => s.value + '/' + (document.querySelector('select[data-k^="tm-blen:' + s.getAttribute('data-k').slice(7) + '"]') || {}).value), id);
async function quickAdd(p, ids, shs) {
  if (!await p.locator('.tm-quick-add').isVisible()) await click(p, '.tm-focus-toolbar [data-p="tm-add-staff"]');
  for (const s of services) await check(p, field('tm-quick-shift:' + s.id), shs.includes(s.id));
  for (const id of ids) await check(p, field('tm-quick-person:' + id));
  await click(p, '[data-p="tm-quick-add"]');
}

(async () => {
  const browser = await L.start();
  let p = await L.open(browser, '#/team', { who: 'sam', extra: fixture(sum(brk)), wait: 950 }); await ready(p);
  await L.teamDay(p, tomorrow); await ready(p);

  // (1) a long day: Ann and Bo on Lunch and Dinner both get the usual 2 hour split at 14:30, together
  await quickAdd(p, ['ann', 'bo'], ['lunch', 'dinner']);
  ok(JSON.stringify(await brOf(p, 'ann')) === '["870/120"]' && JSON.stringify(await brOf(p, 'bo')) === '["870/120"]', 'long day: Ann and Bo each get the usual split at 14:30, 2 hours, together (' + await brOf(p, 'ann') + ' ' + await brOf(p, 'bo') + ')');
  ok(/Usual breaks filled in: Ann split 14:30, Bo split 14:30\./.test(await said(p)), 'long day: the line says which breaks were filled in (' + await said(p) + ')');
  ok(/2 h/.test(await p.locator('select[data-k^="tm-blen:ann:"]').evaluate(s => s.options[s.selectedIndex].text)), 'long day: the length picker reads 2 h');

  // (2) a short day: Cam on Dinner gets the usual meal break at 18:00, 30 minutes; Dee next moves off Cam to 17:30
  await quickAdd(p, ['cam'], ['dinner']);
  ok(JSON.stringify(await brOf(p, 'cam')) === '["1080/30"]' && /Usual break filled in: Cam 18:00\./.test(await said(p)), 'short day: Cam gets the usual Dinner break at 18:00, 30 minutes (' + await brOf(p, 'cam') + ')');
  await quickAdd(p, ['dee'], ['dinner']);
  ok(JSON.stringify(await brOf(p, 'dee')) === '["1050/30"]', 'short day: Dee is moved to 17:30, so she is not on break with Cam (' + await brOf(p, 'dee') + ')');

  // (3) nothing is saved by itself; Save keeps the 2 hour split
  ok(!await p.evaluate(k => __fake.dump()[k], key('team', tomorrow)), 'filled in: nothing saved until Save');
  await click(p, '[data-p="tm-save"]');
  await L.waitFor(p, k => !!__fake.dump()[k], key('team', tomorrow), 7000);
  const rec = await p.evaluate(k => __fake.dump()[k], key('team', tomorrow));
  ok(rec && rec.br.some(b => b.id === 'ann' && b.at === 870 && b.len === 120 && b.sh === 'lunch') && rec.br.some(b => b.id === 'cam' && b.at === 1080 && b.len === 30 && b.sh === 'dinner'), 'Save: the filled-in breaks are saved as shown (' + JSON.stringify(rec && rec.br) + ')');

  ok(!p.errors.length, 'no browser errors ' + p.errors.join(' | '));
  await p.context().close();

  // (4) today at 14:00: the usual 13:00 has gone, so nothing is filled in (never a different time instead)
  p = await L.open(browser, '#/team', { who: 'sam', extra: fixture(sum(brk)), wait: 950 }); await ready(p);
  await quickAdd(p, ['ann'], ['lunch']);
  ok(JSON.stringify(await brOf(p, 'ann')) === '[]' && !/Usual break/.test(await said(p)), 'today: a usual time already gone fills in nothing');
  await p.context().close();

  // (5) no usual time (an older nightly count with no brk): nothing is filled in
  p = await L.open(browser, '#/team', { who: 'sam', extra: fixture(sum(undefined)), wait: 950 }); await ready(p);
  await L.teamDay(p, tomorrow); await ready(p);
  await quickAdd(p, ['ann'], ['lunch', 'dinner']);
  ok(JSON.stringify(await brOf(p, 'ann')) === '[]' && !/Usual break/.test(await said(p)), 'no usual time: no break is guessed');
  ok(!p.errors.length, 'no browser errors ' + p.errors.join(' | '));
  await p.context().close();

  await browser.close(); L.report(R);
})().catch(e => { console.error(e.stack || e); process.exit(1); });
