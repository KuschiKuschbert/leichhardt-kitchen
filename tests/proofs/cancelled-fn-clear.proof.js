// Proof (9 Dec 2026, docs/cancelled-fn-options/brief.md): a cancelled function no longer hides tonight's function, and
// anyone in the kitchen clears it for everyone. cd tests && npm run prove -- cancelled-fn-clear
// Made-up kitchen only: Ann (cook), Finn (Functions only), bookings Smith 60th (cancelled) and Jones wedding (on).
const DAY = 86400000;
function fixture(L) {
  const M = require('../../js/functions.js');
  const key = p => ['kitchens', L.PIN].concat(p).join('/'), today = L.ymd(new Date(L.NOW)), at = (d, hm) => M.kat(d, M.hmMin(hm));
  const P = (id, name, role) => ({ id, name, role, add: true, tick: true, del: role !== 'staff', active: true });
  const cfg = { people: [P('sam', 'Sam', 'sous'), P('ann', 'Ann', 'staff'), P('bo', 'Bo', 'staff'), { id: 'finn', name: 'Finn', role: 'fnc', active: true }],
    headId: 'sam', sousIds: ['sam'], pingIds: ['sam'], staffIds: ['sam', 'ann', 'bo', 'finn'], fnIds: ['finn'], fnOnlyIds: ['finn'], showBadges: true };
  const fn = (id, name, start, round, o) => {
    const f = { v: 2, status: o && o.off ? 'cancelled' : 'confirmed', name, date: today, start: at(today, start), loc: 'Function room', guests: 40, mode: 'all', notes: '', kc: '', kcBy: '', kcAt: 0,
      rounds: [{ at: at(today, round), note: '' }], lines: [{ rid: 'antipasto-platter', name: 'Antipasto Platter', unit: 'platter', spec: '', fp: '', qty: 4, u: M.toU([4]) }],
      was: {}, chg: [], cBy: 'finn', cAt: L.NOW - 9 * DAY, confBy: 'finn', confAt: L.NOW - 8 * DAY, by: 'finn', upd: L.NOW - DAY, od: '' };
    if (o && o.off) { f.canBy = 'finn'; f.canAt = L.NOW - 4 * 3600000; f.upd = f.canAt; }
    return M.derive(f);
  };
  return { key, extra: { [key(['config', 'main'])]: cfg, [key(['functions', 'smith'])]: fn('smith', 'Smith 60th', '18:00', '18:30', { off: true }), [key(['functions', 'jones'])]: fn('jones', 'Jones wedding', '18:30', '19:00') } };
}
const band = p => p.evaluate(() => ((document.getElementById('fn-band') || {}).textContent || '').replace(/\s+/g, ' ').trim());
module.exports = {
  title: 'Cancelled functions: tonight\'s function first, and the kitchen clears a cancellation for everyone',
  asked: 'Cancelled functions should not keep showing on the function bar as to be prepped or upcoming: someone from the kitchen team, not Functions, confirms the cancellation and then it does not show.',
  async run(P) {
    const { L, b } = P, F = fixture(L);
    // a phone, a cook: Smith 60th was cancelled by Functions at 10:00, Jones wedding is on tonight at 19:00
    let p = await L.open(b, '#/prep', { who: 'ann', extra: F.extra, touch: true, wait: 1800 });
    await L.settle(p, 600);
    await P.step('Ann opens Prep at 14:00: Smith 60th was cancelled at 10:00, Jones wedding is on at 19:00', p);
    await P.check('The Prep strip leads with tonight\'s function, Jones wedding at 19:00', async () => /^Functions\s*19:00 .*Jones wedding/.test(await band(p)));
    await P.check('The cancellation is still named with "do not send", not hidden behind +1', () => p.evaluate(() => /Cancelled do not send · Smith 60th/.test(((document.querySelector('#fn-band .fn-strip-x') || {}).textContent || '').replace(/\s+/g, ' '))));
    await P.step('Ann goes to Orders: the functions bar', p, async () => { await p.click('.tabbar a[href="#/orders"]'); await L.settle(p, 1400); });
    await P.step('Ann taps the cancelled function: its sheet ends with Clear for everyone', p, async () => {
      await p.click('#fn-band .fn-row.is-cancelled'); await L.settle(p, 700);
      await p.evaluate(() => { const e = document.querySelector('.fn-sheet [data-fn="clear"]'); if (e) e.scrollIntoView({ block: 'center' }); });
    });
    await P.check('Ann, a cook, sees Clear for everyone, with one line on what it does', () => p.evaluate(() => {
      const e = document.querySelector('.fn-sheet [data-fn="clear"]'); return !!e && /Clear for everyone/.test(e.textContent) && /off the work pages on every screen/.test(e.parentNode.textContent);
    }));
    await P.step('Ann taps Clear for everyone: the book says so once the server has it', p, async () => {
      await p.click('.fn-sheet [data-fn="clear"]');
      await L.waitFor(p, () => /cleared for everyone/i.test(document.body.innerText), null, 6000);
      await p.evaluate(() => { const e = document.querySelector('.fn-sheet .fn-banner'); if (e) e.scrollIntoView({ block: 'center' }); });
    });
    await P.check('It is saved for everyone, by Ann, for this cancellation, with nothing else in the booking changed', async () => {
      const f = await p.evaluate(k => window.__fake.dump()[k], F.key(['functions', 'smith']));
      return !!f.seen && f.seen.by === 'ann' && f.seen.c === f.canAt && f.v === 2 && f.by === 'finn';
    });
    await P.check('The sheet says who cleared it, and Ann can Undo', () => p.evaluate(() => /Cleared for everyone by Ann/.test(document.querySelector('.fn-sheet .fn-banner').textContent) && /Undo clear/.test((document.querySelector('.fn-sheet [data-fn="clear"]') || {}).textContent || '')));
    await P.step('Ann closes the sheet: the functions bar shows only Jones wedding and can fold again', p, async () => { await p.keyboard.press('Escape'); await L.settle(p, 700); });
    await P.check('The cancelled function is off the functions bar', async () => { const t = await band(p); return /Jones wedding/.test(t) && !/Smith 60th/.test(t); });
    await P.step('Back on Prep: the strip shows tonight\'s function only', p, async () => { await p.click('.tabbar a[href="#/prep"]'); await L.settle(p, 1400); });
    await P.check('The Prep strip no longer shows the cancellation', async () => { const t = await band(p); return /Jones wedding/.test(t) && !/Smith|Cancelled/.test(t); });
    await P.check('No sideways scroll and no page errors', async () => !(await L.overflow(p)) && p.errors.length === 0);
    await p.context().close();
    // Functions-only staff cannot clear it
    p = await L.open(b, '#/fn/smith', { who: 'finn', extra: Object.assign({ [F.key(['pinset', 'finn'])]: { at: 1 }, [F.key(['staffpins', 'finn'])]: { hash: L.sha('lk:finn:5252') } }, F.extra), touch: true, wait: 1800 });
    await L.settle(p, 600);
    await P.step('Finn, Functions only, opens the cancelled function: no Clear for everyone', p);
    await P.check('Functions-only staff get no Clear for everyone', () => p.evaluate(() => /Smith 60th/.test(document.body.innerText) && !document.querySelector('[data-fn="clear"]')));
    await p.context().close();
    // a section screen: both on one line
    p = await L.open(b, '#/prep', { who: 'ann', extra: F.extra, width: 1920, height: 1080, touch: true, wait: 1800 });
    await L.settle(p, 600);
    await P.step('A section screen (1920 x 1080): tonight\'s function and the cancellation side by side on the strip', p);
    await P.check('On a section screen the cancellation sits beside tonight\'s function', () => p.evaluate(() => {
      const x = document.querySelector('#fn-band .fn-strip-x'), t = document.querySelector('#fn-band .fn-strip-t');
      return !!x && !!t && Math.abs(x.getBoundingClientRect().top - t.getBoundingClientRect().top) < 6 && /Jones wedding/.test(t.textContent);
    }));
    await p.context().close();
  }
};
