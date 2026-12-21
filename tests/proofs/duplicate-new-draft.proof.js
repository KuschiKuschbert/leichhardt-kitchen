// Proof (21 Dec 2026, docs/fn-next-options/brief.md, Try to break it 1): Duplicate never drops a new function typed
// and not saved yet. Fay starts the Jones wedding in New function, opens Smith 50th and taps Duplicate: the first tap
// names the Jones wedding and asks again; it is still kept until the second tap. Made-up kitchen on the stand-in.
// cd tests && npm run prove -- duplicate-new-draft
const DAY = 86400000;
function fixture(L) {
  const M = require('../../js/functions.js');
  const key = p => ['kitchens', L.PIN].concat(p).join('/'), today = L.ymd(new Date(L.NOW)), at = (d, hm) => M.kat(d, M.hmMin(hm));
  const people = [
    { id: 'sam', name: 'Sam', role: 'sous', add: true, tick: true, del: true, active: true },
    { id: 'ann', name: 'Ann', role: 'staff', add: true, tick: true, del: false, active: true },
    { id: 'fay', name: 'Fay', role: 'fnc', add: false, tick: false, del: false, fn: true, active: true }
  ];
  const smith = M.derive({ v: 1, status: 'confirmed', name: 'Smith 50th', date: today, start: at(today, '18:00'), st: false, loc: 'Beer garden', guests: 50,
    mode: 'all', notes: '', kc: '', kcBy: '', kcAt: 0, rounds: [{ at: at(today, '18:30'), note: '' }],
    lines: [{ rid: 'pizza-platter', name: 'Pizza Platter', unit: 'platter', spec: 'Per platter.', fp: '', qty: 3, u: M.toU([3]) }],
    was: {}, chg: [], cBy: 'fay', cAt: L.NOW - DAY, confBy: 'fay', confAt: L.NOW - DAY, by: 'fay', upd: L.NOW - 3600000 });
  return {
    [key(['config', 'main'])]: { people, sousIds: ['sam'], pingIds: ['sam'], staffIds: ['sam', 'ann', 'fay'], fnIds: ['fay'], showBadges: true },
    [key(['staffpins', 'fay'])]: { hash: L.sha('lk:fay:5151') }, [key(['pinset', 'fay'])]: { at: 1 },
    [key(['drinks', 'fay'])]: { kind: 'flat', at: 1, by: 'fay' },
    [key(['functions', 'smith'])]: smith
  };
}
const keptName = p => p.evaluate(() => { try { return JSON.parse(localStorage.getItem('lk.fe.draft.new')).d.name; } catch (e) { return null; } });
module.exports = {
  title: 'Functions: Duplicate asks before it replaces a new function not saved yet',
  asked: 'Yes, fix Duplicate (it could lose a half-typed booking without a word).',
  async run(P) {
    const { L, b } = P;
    const p = await L.open(b, '#/functions/new', { who: 'fay', extra: fixture(L), wait: 1500 });
    await L.waitFor(p, () => !!document.querySelector('[data-ff="name"]'));
    await p.fill('[data-ff="name"]', 'Jones wedding');
    await p.$eval('[data-ff="name"]', e => e.dispatchEvent(new Event('change', { bubbles: true }))); await L.settle(p, 200);
    await P.step('Fay starts a new function, the Jones wedding, and does not save it yet', p, () => p.evaluate(() => window.scrollTo(0, 0)));
    await p.evaluate(() => { location.hash = '#/functions/smith'; });
    await L.waitFor(p, () => !!document.querySelector('[data-fe="dup"]'), null, 8000);
    await L.tap(p, '[data-fe="dup"]'); await L.settle(p, 250);
    await P.step('She opens Smith 50th and taps Duplicate once', p, () => p.evaluate(() => { const d = document.querySelector('[data-fe="dup"]'); if (d) d.scrollIntoView({ block: 'center' }); }));
    const label = ((await L.txt(p, '[data-fe="dup"]')) || '').replace(/\s+/g, ' ');
    await P.check('The first tap names the Jones wedding and asks for a second tap', () => /Tap again: the new function "Jones wedding" not saved yet goes/.test(label));
    await P.check('After one tap the Jones wedding is still kept on the phone', async () => (await keptName(p)) === 'Jones wedding');
    await L.tap(p, '[data-fe="dup"]'); await L.settle(p, 300);
    await P.step('The second tap opens the copy of Smith 50th', p, () => p.evaluate(() => window.scrollTo(0, 0)));
    await P.check('The copy opens as Smith 50th (copy)', async () => (await p.$eval('[data-ff="name"]', e => e.value).catch(() => '')) === 'Smith 50th (copy)');
    await P.check('No sideways scroll and no page errors at 390', async () => !(await L.overflow(p)) && p.errors.length === 0);
    await p.context().close();
  }
};
