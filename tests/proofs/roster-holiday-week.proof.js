// Proof (28 Dec 2026): a public holiday roster, one person on two lines and holiday pay that was not worked, fills.
// cd tests && npm run prove -- roster-holiday-week
const { build, weekDays } = require('../roster-fixture.js');
module.exports = {
  title: 'A public holiday roster file fills Today\'s team',
  asked: 'The roster file with someone on two lines is read, and holiday pay that was not worked puts nobody on.',
  async run(P) {
    const { L, b } = P;
    const dow = (new Date(L.NOW + 10 * 3600000).getUTCDay() + 6) % 7;
    const monday = L.ymd(new Date(L.NOW + (7 - dow) * 86400000)), days = weekDays(monday);
    const people = [{ id: 'gus', name: 'Gus', role: 'head', active: true, add: true, tick: true, del: true }, { id: 'ann', name: 'Ann', role: 'staff', active: true, add: true, tick: true }, { id: 'bo', name: 'Bo', role: 'staff', active: true, add: true, tick: true }];
    const cfg = { people, headId: 'gus', sousIds: [], staffIds: ['gus', 'ann', 'bo'], fnOnlyIds: [], kitShifts: [{ id: 'lunch', name: 'Lunch', from: 600, to: 900 }, { id: 'dinner', name: 'Dinner', from: 1020, to: 1320 }], kitSecs: [{ id: 'grill', name: 'Grill' }] };
    const csv = build({ monday, totals: ['6.60', '4.00', '0.00', '0.00', '20.00', '0.00', '0.00'],
      people: [['Ann Moss', 'Chef de Partie L6', { 0: '09:00-16:36', 1: '16:30-21:30', 4: '09:00-16:36' }], ['Bo Tran', 'Demi Chef L5', { 4: '10:00-15:00' }]],
      notWorked: { '0:0': 1, '0:4': 1 }, second: { 0: { 4: '10:30-22:15' } } });
    const p = await L.open(b, '#/admin', { admin: true, adminPage: 'plan', extra: { [['kitchens', L.PIN, 'config', 'main'].join('/')]: cfg }, wait: 1800 });
    await L.waitFor(p, () => !!document.querySelector('[data-k="tm-roster-file"]'), null, 9000);
    await P.step('The head chef chooses a made-up public holiday roster', p, async () => {
      await p.setInputFiles('[data-k="tm-roster-file"]', { name: 'roster.csv', mimeType: 'text/csv', buffer: Buffer.from(csv) });
      await L.waitFor(p, () => { const s = document.querySelector('.tm-roster [role="status"], .tm-roster [role="alert"]'); return !!s && s.textContent.length > 10; }, null, 9000);
      await L.settle(p, 300);
      await p.evaluate(() => document.querySelector('.tm-roster').scrollIntoView({ block: 'center' }));
    });
    await P.check('The file is read and days are filled', () => p.evaluate(() => /filled as drafts/.test(document.querySelector('.tm-roster').textContent)));
    const chip = d => p.evaluate(x => !!document.querySelector('.tm-roster-days [data-day="' + x + '"]'), d);
    await P.check('Monday, holiday pay only, is not filled', async () => (await chip(days[1])) && !(await chip(days[0])));
    await P.step('Friday: Ann has the shift from the second line', p, async () => {
      if (!await chip(days[4])) return;
      await p.locator('.tm-roster-days [data-day="' + days[4] + '"]').click();
      await L.settle(p, 700);
      await p.evaluate(() => { const r = document.querySelector('.tm-person-row[data-id="ann"]'); if (r) r.scrollIntoView({ block: 'center' }); });
    });
    await P.check('Friday shows Ann 10:30 to 22:15', () => p.evaluate(() => { const r = document.querySelector('.tm-person-row[data-id="ann"] .tm-rostered'); return !!r && /10:30 to 22:15/.test(r.textContent); }));
    await p.context().close();
  }
};
