// Proof (31 Dec 2026): a saved 95 minute break, as the roster has it, is shown and kept. Made-up people only.
// cd tests && npm run prove -- break-lengths
module.exports = {
  title: 'Today\'s team reads a 95 minute break',
  asked: 'Should we change the kitchenbook to accept those breaks too? (step 1 of 2: read, show and keep them)',
  async run(P) {
    const { L, b } = P, key = (...k) => ['kitchens', L.PIN, ...k].join('/'), today = L.ymd(new Date(L.NOW)), TEAM = key('team', today);
    const people = [['sam', 'Sam', 'sous'], ['ann', 'Ann', 'staff'], ['bo', 'Bo', 'staff']].map(([id, name, role]) => ({ id, name, role, active: true, add: true, tick: true }));
    const extra = () => ({
      [key('config', 'main')]: { people, staffIds: ['sam', 'ann', 'bo'], sousIds: ['sam'], kitSecs: [{ id: 'grill', name: 'Grill' }, { id: 'pans', name: 'Pans' }], kitShifts: [{ id: 'day', name: 'Day', from: 600, to: 1320 }] },
      [TEAM]: { day: today, on: ['sam', 'ann', 'bo'].map(id => ({ id, sh: 'day', sec: 'grill' })), br: [{ id: 'ann', sh: 'day', at: 925, len: 95 }, { id: 'bo', sh: 'day', at: 870, len: 135 }], v: 1, at: L.NOW - 3600000, upd: L.NOW - 3600000, by: 'sam' }
    });
    let p = await L.open(b, '#/', { who: 'ann', extra: extra(), wait: 2500 });
    await P.step('Ann opens Home. Her break is 15:25 to 17:00', p);
    await P.check('Home shows Ann 95 minutes, back at 17:00', () => p.evaluate(() => /95 minutes · back at 17:00/.test(document.querySelector('.hm-day-break').textContent)));
    await p.context().close();
    p = await L.open(b, '#/team', { who: 'sam', extra: extra(), wait: 2500 });
    const show = id => p.evaluate(x => document.querySelector('.tm-person-row[data-id="' + x + '"]').scrollIntoView({ block: 'center' }), id);
    await P.step('Sam opens Today\'s team: Ann\'s row', p, () => show('ann'));
    await P.check('Ann\'s length reads 95 min', () => p.evaluate(() => { const s = document.querySelector('select[data-k^="tm-blen:ann:"]'); return s.options[s.selectedIndex].text === '95 min'; }));
    await P.step('Bo\'s row, a 135 minute split', p, () => show('bo'));
    await P.check('Bo\'s length reads 2 h 15', () => p.evaluate(() => { const s = document.querySelector('select[data-k^="tm-blen:bo:"]'); return s.options[s.selectedIndex].text === '2 h 15'; }));
    await P.step('Sam changes Ann\'s section and saves', p, async () => {
      await L.pick(p, 'select[data-k="tm-sec:ann:day"]', 'pans'); await p.locator('[data-p="tm-save"]').click();
      await L.waitFor(p, k => window.__fake.dump()[k].v === 2, TEAM, 6000); await L.settle(p, 500); await show('ann');
    });
    await P.check('Both breaks are still in the saved day', () => p.evaluate(k => window.__fake.dump()[k].br.map(x => x.len).sort().join() === '135,95', TEAM));
    await p.context().close();
  }
};
