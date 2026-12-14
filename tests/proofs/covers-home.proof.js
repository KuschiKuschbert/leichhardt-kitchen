// Proof (14 Dec 2026, step 3 of each cook's line from the covers, docs/kbsnap.md): on a morning the night job wrote a
// cook their line, the mascot says it on Home. Made-up numbers and names only.
// cd tests && npm run prove -- covers-home
const path = (L, ...p) => ['kitchens', L.PIN, ...p].join('/');
const THERE = 'You and 6 others sent out 341 meals yesterday.', TODAY = 'Tuesdays run about 310 meals. You are on today.';
function extra(L, o = {}) {
  const today = L.ymd(new Date(L.NOW)), yday = L.ymd(new Date(L.NOW - 86400000));
  const people = [
    { id: 'sam', name: 'Sam', role: 'sous', add: true, tick: true, del: true, active: true },
    { id: 'ann', name: 'Ann', role: 'staff', add: true, tick: true, del: false, active: true },
    { id: 'bo', name: 'Bo', role: 'staff', add: true, tick: true, del: false, active: true }
  ];
  const out = { [path(L, 'config', 'main')]: { people, sousIds: ['sam'], showBadges: true, staffSee: { cleaning: true }, kitShifts: [{ id: 'lunch', name: 'Lunch', from: 0, to: 1439, off: false }] } };
  out[path(L, 'cheer', 'ann')] = { v: 1, day: o.day === 'old' ? yday : today, at: L.NOW - 5 * 3600000, lines: o.lines || [{ k: 'there', t: THERE }] };
  out[path(L, 'cheer', 'head')] = { v: 1, day: today, at: L.NOW - 5 * 3600000, lines: [{ k: 'there', t: THERE }] };
  if (o.plan) out[path(L, 'team', today)] = { day: today, on: [{ id: 'ann', sh: 'lunch', sec: '' }], off: [], br: [], v: 1, at: L.NOW - 3600000, upd: L.NOW - 3600000, by: 'sam' };
  return out;
}
const head = p => p.evaluate(() => (document.querySelector('#rtitle') || {}).textContent || '');
module.exports = {
  title: 'Each cook\'s line from last night\'s covers, on Home',
  asked: 'Each cook gets their own line from last night\'s covers, said by the mascot on Home the next morning. A line about today only when they are on today\'s team. The head chef can fix a wrong number from there.',
  async run(P) {
    const { L, b } = P;
    const said = (p, t) => L.waitFor(p, x => ((document.querySelector('#rtitle') || {}).textContent || '') === x, t, 6000).catch(() => {});
    for (const [width, height, touch] of [[390, 844], [768, 1024], [1920, 1080, true]]) {
      const p = await L.open(b, '#/', { who: 'ann', width, height, touch, extra: extra(L), wait: 1600 });
      await said(p, THERE);
      await L.settle(p, 600);
      await P.step('Ann opens Home, ' + width + ' px: the mascot says her line', p);
      await P.check(width + ' px: the welcome bubble says "' + THERE + '"', async () => await head(p) === THERE);
      await P.check(width + ' px: one read, her own record only; no sideways scroll', async () => !(await L.overflow(p)) && await p.evaluate(() => window.__fake.bill.filter(r => /\/cheer\//.test(r.path)).length === 1 && window.__fake.bill.some(r => /\/cheer\/ann$/.test(r.path))));
      await p.context().close();
    }
    let p = await L.open(b, '#/', { who: 'ann', width: 390, height: 844, extra: extra(L, { lines: [{ k: 'today', t: TODAY, onToday: true }, { k: 'there', t: THERE }], plan: true }), wait: 1600 });
    await said(p, TODAY);
    await L.settle(p, 600);
    await P.step('On today\'s team: the line about today', p);
    await P.check('On today\'s plan, the mascot says "' + TODAY + '"', async () => await head(p) === TODAY);
    await p.context().close();
    p = await L.open(b, '#/', { who: 'ann', width: 390, height: 844, extra: extra(L, { lines: [{ k: 'today', t: TODAY, onToday: true }, { k: 'there', t: THERE }] }), wait: 1600 });
    await said(p, THERE);
    await L.settle(p, 600);
    await P.step('Today\'s plan not on this phone: the line about today is skipped', p);
    await P.check('No plan held for today: the next line, never a guess about today', async () => await head(p) === THERE);
    await P.step('Tap Not me: Ann\'s line goes with her', p, async () => { await L.notYou(p); await L.settle(p, 500); });
    await P.check('After Not me, the screen no longer shows Ann\'s line', async () => !(await head(p)).includes('meals'));
    await p.context().close();
    p = await L.open(b, '#/', { who: 'ann', width: 390, height: 844, extra: extra(L, { day: 'old' }), wait: 1600 });
    await L.settle(p, 1200);
    await P.step('The night\'s record is not in yet: the usual welcome', p);
    await P.check('Yesterday\'s record is never shown: the usual welcome', async () => /Ann/.test(await head(p)) && !(await head(p)).includes('meals'));
    await p.context().close();
    p = await L.open(b, '#/', { who: 'head', admin: true, adminPage: '', width: 390, height: 844, extra: extra(L), wait: 1600 });
    await said(p, THERE);
    await L.settle(p, 600);
    await P.step('The head chef on Home: "Not right? Change" under the line', p);
    await P.check('The head chef gets "Not right? Change", to the covers card', () => p.evaluate(() => { const a = document.querySelector('.hm-cheer-fix a'); return !!a && a.getAttribute('href') === '#/chef'; }));
    await p.context().close();
  }
};
