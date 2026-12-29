/*
  Proof (30 Dec 2026): two earlier days ticked within 5 seconds and the screen then locked: the other phones hear of both
  days (docs/prep-book.md, Past days from the day digests). Made-up kitchen: Sam is the head chef, Ann a sous chef, Bo a
  cook. The 5 second wait is held by the proof and ends while Bo is signed in, so both books are walked the same way.
    cd tests && npm run prove -- past-mark-kept
*/
module.exports = {
  title: 'An old day ticked just before the screen locks reaches the other phones',
  asked: 'Two earlier days are ticked within 5 seconds, then the screen locks or a cook takes over. The other phones still get the second day, once a chef is next in.',
  async run(P) {
    const { L, b } = P, K = (...x) => ['kitchens', L.PIN, ...x].join('/'), CFG = K('config', 'main');
    const day = n => L.ymd(new Date(L.NOW - n * 86400000)), PINS = { ann: '2222', bo: '3333' };
    const cfg = JSON.parse(JSON.stringify(L.seed()[CFG]));
    cfg.people.forEach(q => { if (q.id === 'ann') Object.assign(q, { role: 'sous', del: true }); });
    Object.assign(cfg, { headId: 'sam', sousIds: ['sam', 'ann'] });
    const extra = { [CFG]: cfg };
    [['y1', 1, 'Make stock'], ['y2', 2, 'Pick parsley']].forEach(([id, n, text]) => { extra[K('days', day(n), 'items', id)] = { text, station: 'Larder', qty: '', recipe: '', addedBy: 'Ann', addedById: 'ann', addedAt: L.NOW - n * 86400000, done: false, deleted: false }; });
    const init = () => {
      const real = window.setTimeout; window.__waits = [];
      window.setTimeout = function (fn) { if (typeof fn === 'function' && /markPastNow/.test(String(fn))) { window.__waits.push(fn); return -1; } return real.apply(window, arguments); };
    };
    const dump = q => q.evaluate(() => __fake.dump());
    // a cook's own phone, open since this morning: it holds its copy of the past days
    const phone = await L.open(b, '#/prep', { who: 'bo', width: 390, height: 844, extra, wait: 2000 });
    await L.waitFor(phone, () => /"y2"/.test(localStorage.getItem('lk.past') || ''), null, 8000);
    const p = await L.open(b, '#/prep', { who: 'sam', deviceMode: 'shared', width: 768, height: 1024, extra, init, wait: 1500 });
    const tick = async (id, n) => {
      await p.click('[data-p="day"][data-d="-1"]'); await L.waitFor(p, id => !!document.querySelector('[data-p="tick"][data-id="' + id + '"]'), id);
      await p.click('[data-p="tick"][data-id="' + id + '"]'); await p.click('.pt-recent [data-pt="choose"][data-id="sam"]');
      await L.waitFor(p, k => __fake.dump()[k].done === true, K('days', day(n), 'items', id)); await L.settle(p, 300);
    };
    const signIn = async id => {
      await p.evaluate(() => { location.hash = '#/prep'; }); await L.settle(p, 400);
      await p.evaluate(() => LK_PREP.nightLock()); await L.settle(p, 300); await p.click('[data-p="who-change"]'); await L.settle(p, 300);
      if (!await p.$('#pf1')) { await p.click('.p-name[data-id="' + id + '"]'); await p.waitForSelector('#pf1'); }
      await p.fill('#pf1', PINS[id]); await L.waitFor(p, id => LK_PREP.state.who === id && LK_PREP.privateAccess() && LK_PREP.state.configFull, id, 8000); await L.settle(p, 600);
      await p.evaluate(() => { location.hash = '#/prep'; }); await L.settle(p, 500);
    };
    await P.step('The kitchen tablet. Sam ticks a job on yesterday, then one on the day before, straight after', p, async () => { await tick('y1', 1); await tick('y2', 2); });
    await P.check('Both ticks are saved', async () => { const d = await dump(p); return d[K('days', day(1), 'items', 'y1')].done && d[K('days', day(2), 'items', 'y2')].done; });
    await P.step('The screen locks and Bo, a cook, takes over before the 5 seconds are up', p, async () => { await signIn('bo'); await p.evaluate(() => { window.__waits.splice(0).forEach(f => f()); }); await L.settle(p, 300); });
    await P.check('Nothing goes out in Bo\'s name', async () => (await p.evaluate(k => [].concat.apply([], __fake.writes).filter(o => o.path === k && o.data && o.data.pastEdit).map(o => o.data.by), CFG)).every(x => x === 'sam'));
    await P.step('Ann, a sous chef, is the next chef in. Nothing extra shows and nothing asks her anything', p, async () => { await signIn('ann'); });
    await P.check('The kitchen\'s settings now name both days, the second one sent as Ann', async () => {
      const m = (await dump(p))[CFG]; return [day(1), day(2)].every(d => ((m.pastEdit || {}).pDays || []).includes(d)) && m.by === 'ann';
    });
    // the server's records reach the cook's phone: the lines and the settings as the tablet left them
    await P.step('The cook\'s own phone, open since this morning, once it has heard', phone, async () => {
      const d = await dump(p), keys = [K('days', day(1), 'items', 'y1'), K('days', day(2), 'items', 'y2'), CFG];
      await phone.evaluate(l => l.forEach(([k, v]) => __fake.write(k, v)), keys.map(k => [k, d[k]]));
      await L.waitFor(phone, () => /"y1"[^}]*"done":true/.test(localStorage.getItem('lk.past') || ''), null, 8000); await L.settle(phone, 600);
    });
    await P.check('Its copy of the second day has the job as done', () => phone.evaluate(() => /"y2"[^}]*"done":true/.test(localStorage.getItem('lk.past') || '')));
    await P.check('No page errors and no sideways scroll', async () => !p.errors.length && !phone.errors.length && !(await L.overflow(p)) && !(await L.overflow(phone)));
    await p.context().close(); await phone.context().close();
  }
};
