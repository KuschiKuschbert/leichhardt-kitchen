/* Front of house side, council round 1 (10 Dec 2026, docs/foh-side-options/brief.md): pictures of today's kitchen
   pages a front of house side would reuse, on the click-test stand-in with synthetic data and made-up people.
     node docs/foh-side-options/today.cjs      from the repo root, click test packages installed (CHROME=... in a cloud session)
   Out: docs/foh-side-options/today/<page>-<width>.png, what shows without scrolling. */
const path = require('path'), ROOT = process.cwd(), OUT = path.join(ROOT, 'docs/foh-side-options/today');
const L = require(path.join(ROOT, 'tests/lib')), server = require(path.join(ROOT, 'tests/serve')), schedule = require(path.join(ROOT, 'js/cleaning-schedule'));
const K = (...p) => ['kitchens', L.PIN, ...p].join('/'), today = L.ymd(new Date(L.NOW)), DAY = 86400000;
const people = [
  { id: 'sam', name: 'Sam', role: 'sous', add: true, tick: true, del: true, active: true },
  { id: 'ann', name: 'Ann', role: 'staff', add: true, tick: true, del: false, active: true },
  { id: 'bo', name: 'Bo', role: 'staff', add: true, tick: true, del: false, active: true }];
const SECS = [['grill', 'Grill'], ['pans', 'Pans'], ['fry', 'Fryers, salads and dessert'], ['hot', 'Hot larder']];
const cfg = { [K('config', 'main')]: { ...L.seed()[K('config', 'main')], people, sousIds: ['sam'], staffIds: ['sam', 'ann', 'bo'],
  kitSecs: SECS.map(([id, name]) => ({ id, name, off: false })),
  kitShifts: [{ id: 'lunch', name: 'Lunch', from: 600, to: 900, off: false }, { id: 'dinner', name: 'Dinner', from: 960, to: 1320, off: false }] } };
const jobs = {};
schedule.drafts().concat(schedule.packDownDrafts(), schedule.sectionDrafts()).forEach(d => {
  const id = 'clean-template-' + d.plan.template, g = schedule.sectionGroupOf(d), sec = SECS.find(s => s[0] === g);
  jobs[K('cleaningTasks', id)] = { ...d, shared: !sec, section: sec ? sec[0] : '', sectionName: sec ? sec[1] : '', root: id, prev: '', next: '', from: L.NOW - 20 * DAY, until: 253402178400000, at: L.NOW - 20 * DAY, by: 'sam' };
});
SECS.forEach(([id, name]) => { jobs[K('sections', id)] = { name, uses: 5, hidden: false }; });
const todo = (id, text, v) => ({ [K('todos', id)]: { text, st: 'open', due: '', for: '', from: 'sam', at: L.NOW - 3600000, doneAt: 0, doneBy: '', upd: L.NOW - 3600000, by: 'sam', ...v } });
const todos = Object.assign({}, todo('a', 'Book the hood clean', { due: '2020-01-01' }), todo('b', 'Order new tongs', { for: 'sam' }), todo('c', 'Check next week\'s roster'), todo('d', 'Call the fridge tech about the cool room door seal'));
const team = { [K('team', today)]: { v: 1, day: today, by: 'sam', at: L.NOW - 3600000, upd: L.NOW - 3600000,
  rows: [{ p: 'ann', sh: 'dinner', sec: 'grill', from: 960, to: 1320 }, { p: 'bo', sh: 'dinner', sec: 'pans', from: 960, to: 1320 }, { p: 'sam', sh: 'dinner', sec: 'hot', from: 960, to: 1320 }] } };
const shots = [
  ['todo', '#/todo', { who: 'sam', extra: Object.assign({}, cfg, todos) }],
  ['cleaning', '#/cleaning', { who: 'ann', extra: Object.assign({}, cfg, jobs), deviceMode: 'shared' }],
  ['team', '#/team', { who: 'sam', extra: Object.assign({}, cfg, team) }],
  ['device-choice', '#/', { who: '', noDevice: true, extra: cfg }]];
(async () => {
  const port = 20000 + Math.floor(Math.random() * 20000); await new Promise(r => server.listen(port, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + port + '/', b = await L.start();
  for (const [name, hash, o] of shots) for (const [w, h] of [[390, 844], [1920, 1008]]) {
    if (name === 'device-choice' && w !== 390) continue;
    const p = await L.open(b, hash, { base, width: w, height: h, wait: 1800, touch: w !== 1280, ...o }).catch(e => (console.log(name, w, e.message), null));
    if (!p) continue;
    await L.settle(p, 600);
    await p.screenshot({ path: path.join(OUT, name + '-' + w + '.png') });
    console.log('shot', name, w);
    await p.context().close();
  }
  await b.close(); server.close(); process.exit(0);
})();
