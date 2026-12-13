// Proof (13 Dec 2026, step 2 of each cook's line from the covers, docs/kbsnap.md): the head chef sees last night's
// covers, releases a held record, changes a day and turns the team's lines on. Made-up numbers only.
// cd tests && npm run prove -- covers-chef
const path = (L, ...p) => ['kitchens', L.PIN, ...p].join('/');
function extra(L, full) {
  const DAY = 86400000, ymd = i => L.ymd(new Date(L.NOW - i * DAY)), days = {};
  for (let i = 20; i >= 1; i--) days[ymd(i)] = { l: { i: 100 + i, k: 10, f: 18, at: '15:45' }, d: { i: 200 + i, k: 14, f: 22, at: '21:15' }, pc: 'TESTPC1', got: L.NOW - i * DAY };
  days[ymd(3)].d = null;
  if (!full) for (let i = 6; i <= 20; i++) delete days[ymd(i)];
  return {
    [path(L, 'kbsnap', 'days')]: { v: 1, okAt: L.NOW - 5 * 3600000, failedAt: 0, days },
    [path(L, 'kbsnap', 'team')]: { v: 1, day: L.ymd(new Date(L.NOW)), y: { day: ymd(1), i: 302, rec: null }, held: [{ day: ymd(2), i: 610, best: 420 }] },
    [path(L, 'kbsnap', 'fixes')]: { v: 2, teamOn: false, days: {}, release: {}, at: 1, by: 'head' }
  };
}
const say = p => p.evaluate(() => (document.querySelector('.cov-say') || {}).textContent || '');
const fixes = (p, L) => p.evaluate(k => (window.__fake.dump() || {})[k] || null, path(L, 'kbsnap', 'fixes'));
module.exports = {
  title: 'Lunch and dinner covers for the head chef',
  asked: 'The head chef sees last night\'s covers, says a big record is right before the team hears it, fixes a wrong number where they see it, and turns the team\'s morning lines on once 14 days match.',
  async run(P) {
    const { L, b } = P;
    const goCard = p => p.evaluate(() => { const c = document.querySelector('.cov'); if (c) c.scrollIntoView({ block: 'start' }); });
    const ready = p => L.waitFor(p, () => { const c = document.querySelector('.cov'); return c && !/Loading/.test(c.textContent); }, null, 10000).catch(() => {});
    // the owner's admin Inbox on a laptop
    let p = await L.open(b, '#/admin', { admin: true, adminPage: '', who: '', width: 1280, height: 900, extra: extra(L, false), wait: 1600 });
    await ready(p);
    await P.step('Admin Inbox, 1280 px: last night\'s covers, a record held for a look, the lines still off', p, () => goCard(p));
    await P.check('Last night is in words: 302 meals, lunch and dinner with kitchen and front of house times', () => p.evaluate(() => /302 meals\. Lunch 101 meals, kitchen 10 min, front of house 18 min\. Dinner 201 meals/.test((document.querySelector('.cov') || {}).textContent || '')));
    await P.check('A record a third above the best waits for the head chef', () => p.evaluate(() => /Held for your look/.test((document.querySelector('.cov') || {}).textContent || '')));
    await P.check('Turn on waits until 14 days have numbers (5 so far)', () => p.evaluate(() => { const b = document.querySelector('[data-cov="on"]'); return !!b && b.disabled && /5 days of numbers so far/.test(document.querySelector('.cov').textContent); }));
    await P.step('Tap "It is right, show the team"', p, async () => {
      await p.click('[data-cov="release"]');
      await L.waitFor(p, () => /tomorrow morning/.test((document.querySelector('.cov-say') || {}).textContent || ''), null, 5000).catch(() => {});
      await goCard(p);
    });
    await P.check('The release is saved and the card says when the team hears it', async () => { const f = await fixes(p, L); return !!f && f.v === 3 && Object.keys(f.release || {}).length === 1 && /The team hears about .* tomorrow morning/.test(await say(p)); });
    await P.step('Open "Last 7 days and Change", Change yesterday\'s lunch to 140', p, async () => {
      await p.click('.cov-fold summary');
      await p.click('.cov-t [data-cov="edit"]');
      await p.fill('[data-cov-in="li"]', '140');
      await p.evaluate(() => document.querySelector('.cov-edit').scrollIntoView({ block: 'center' }));
    });
    await P.step('Tap Save: the card answers with the new total', p, async () => {
      await p.click('.cov-edit [type="submit"]');
      await L.waitFor(p, () => /Saved:/.test((document.querySelector('.cov-say') || {}).textContent || ''), null, 5000).catch(() => {});
      await goCard(p);
    });
    await P.check('The change is saved for that day, and the card says 341 meals', async () => { const f = await fixes(p, L); return !!f && f.v === 4 && Object.values(f.days || {}).some(d => d.l && d.l.i === 140) && /341 meals/.test(await say(p)); });
    await P.check('No sideways scroll and no page errors', async () => !(await L.overflow(p)) && p.errors.length === 0);
    await p.context().close();
    // the head chef's own Today at a glance on a phone, 20 full days
    p = await L.open(b, '#/chef', { who: 'head', admin: true, adminPage: '', width: 390, height: 844, extra: extra(L, true), wait: 1600 });
    await ready(p);
    await P.step('Head chef panel, 390 px phone: 20 days of numbers, Turn on is ready', p, () => goCard(p));
    await P.step('Tap "Turn on the team\'s lines"', p, async () => {
      await p.click('[data-cov="on"]');
      await L.waitFor(p, () => /lines start tomorrow morning/.test((document.querySelector('.cov-say') || {}).textContent || ''), null, 5000).catch(() => {});
      await goCard(p);
    });
    await P.check('The lines are on, saved, and the card offers Turn them off', async () => { const f = await fixes(p, L); return !!f && f.teamOn === true && await p.evaluate(() => !!document.querySelector('[data-cov="off"]')); });
    await P.check('No sideways scroll on the phone', async () => !(await L.overflow(p)) && p.errors.length === 0);
    await p.context().close();
    // a sous chef sees none of it
    p = await L.open(b, '#/chef', { who: 'sam', width: 390, height: 844, extra: extra(L, true), wait: 1600 });
    await P.step('Sous chef panel: no covers card', p);
    await P.check('A sous chef gets no covers card and no read of the covers', () => p.evaluate(() => !document.querySelector('.cov') && !window.__fake.reads.some(x => /\/kbsnap\//.test(x))));
    await p.context().close();
  }
};
