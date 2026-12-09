// Proof (9 Dec 2026, docs/team-break-times-options/brief.md): Sam plans tomorrow on Today's team; the usual break
// times are filled in by themselves, a long day gets a 2 hour split. cd tests && npm run prove -- team-break-times
const ymd = (L, ms) => L.ymd(new Date(ms));
module.exports = {
  title: 'Today\'s team fills in the usual break, with a 2 hour split',
  asked: 'Learn when we usually send most people on a break and pre-set break times for staff, and make the default break 2 hours (a 2 hour split on long days).',
  async run(P) {
    const { L, b } = P;
    const key = (...p) => ['kitchens', L.PIN, ...p].join('/');
    const today = ymd(L, L.NOW), tomorrow = ymd(L, L.NOW + 86400000), dow = (new Date(L.NOW).getUTCDay() + 1) % 7;
    const people = [
      { id: 'sam', name: 'Sam', role: 'sous', active: true, add: true, tick: true, del: true },
      { id: 'ann', name: 'Ann', role: 'staff', active: true, add: true, tick: true },
      { id: 'bo', name: 'Bo', role: 'staff', active: true, add: true, tick: true }
    ];
    // Lunch and Dinner touch: Ann on both has one 12 hour day. The nightly count: a usual Lunch split at 14:30 (6 of
    // the last 8 same weekdays) and a usual Dinner break at 18:00 (5 of 8)
    const extra = {
      [key('config', 'main')]: { people, sousIds: ['sam'], staffIds: ['sam', 'ann', 'bo'], kitShifts: [{ id: 'lunch', name: 'Lunch', from: 600, to: 960 }, { id: 'dinner', name: 'Dinner', from: 960, to: 1320 }], kitSecs: [{ id: 'grill', name: 'Grill' }, { id: 'pans', name: 'Pans' }] },
      [key('teamsum', 'main')]: { day: today, to: ymd(L, L.NOW - 86400000), days: [], usual: {}, learn: {}, brk: { [dow + '|lunch']: { s: [870, 6, 8] }, [dow + '|dinner']: { m: [1080, 5, 8] } } }
    };
    const f = k => '[data-k="' + k + '"]';
    const tap = async (p, sel) => { await p.locator(sel).first().click(); await L.settle(p, 160); };
    const tick = async (p, sel, on = true) => { await p.locator(sel).setChecked(on); await L.settle(p, 140); };
    const ready = p => L.waitFor(p, () => !!document.querySelector('.tm-work [data-p="tm-save"]'), null, 7000);
    const breakOf = (p, id) => p.evaluate(id => { const t = document.querySelector('select[data-k^="tm-bat:' + id + ':"]'); if (!t) return ''; const l = document.querySelector('select[data-k^="tm-blen:' + t.getAttribute('data-k').slice(7) + '"]'); return t.options[t.selectedIndex].text + ' / ' + (l ? l.options[l.selectedIndex].text : ''); }, id);
    const line = p => p.evaluate(() => (document.querySelector('.tm-save') || {}).textContent || '');
    const show = (p, id) => p.evaluate(id => { const t = document.querySelector('select[data-k^="tm-bat:' + id + ':"]'); const r = t && (t.closest('.tm-person, .tm-tlrow, tr, li') || t); if (r) r.scrollIntoView({ block: 'center' }); }, id);
    async function add(p, id, shs) {
      if (!await p.locator('.tm-quick-add').isVisible()) await tap(p, '.tm-focus-toolbar [data-p="tm-add-staff"]');
      for (const s of ['lunch', 'dinner']) await tick(p, f('tm-quick-shift:' + s), shs.includes(s));
      await tick(p, f('tm-quick-person:' + id));
      await tap(p, '[data-p="tm-quick-add"]');
    }

    const p = await L.open(b, '#/team', { who: 'sam', extra, width: 390, height: 844, wait: 1200 }); await ready(p);
    await P.step('Sam opens Today\'s team on a 390 px phone and picks tomorrow', p, async () => { await L.teamDay(p, tomorrow); await ready(p); });
    await P.step('Sam adds Ann to Lunch and Dinner: her usual split is already there', p, async () => { await add(p, 'ann', ['lunch', 'dinner']); await show(p, 'ann'); });
    await P.check('Ann (a 12 hour day) gets the usual split at 14:30, 2 hours long', async () => /14:30/.test(await breakOf(p, 'ann')) && /2 h/.test(await breakOf(p, 'ann')));
    await P.check('The line under the list says "Usual break filled in: Ann split 14:30"', async () => /Usual break filled in: Ann split 14:30\./.test(await line(p)));
    await P.step('Sam adds Bo to Dinner only: the usual 18:00 meal break', p, async () => { await add(p, 'bo', ['dinner']); await show(p, 'bo'); });
    await P.check('Bo (Dinner only) gets the usual break at 18:00, 30 minutes', async () => /18:00/.test(await breakOf(p, 'bo')) && /30 min/.test(await breakOf(p, 'bo')));
    await P.check('Nothing is saved until Sam taps Save', () => p.evaluate(k => !window.__fake.dump()[k], key('team', tomorrow)));
    await P.step('Sam taps Save', p, async () => { await tap(p, '[data-p="tm-save"]'); await L.waitFor(p, k => !!window.__fake.dump()[k], key('team', tomorrow), 7000); await L.settle(p, 300); });
    await P.check('Saved: Ann\'s split 14:30 for 2 hours (120 min), Bo\'s break 18:00', () => p.evaluate(k => { const r = window.__fake.dump()[k]; return !!r && r.br.some(x => x.id === 'ann' && x.at === 870 && x.len === 120) && r.br.some(x => x.id === 'bo' && x.at === 1080 && x.len === 30); }, key('team', tomorrow)));
    await P.check('No sideways scroll and no page errors', async () => !(await L.overflow(p)) && p.errors.length === 0);
    await p.context().close();
  }
};
