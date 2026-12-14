// Proof (15 Dec 2026): Today's team's unused styles come out (open item 14, step three). Nothing anyone sees should
// change: the rows on one clock, the service heads and the section pickers look as before at 390, 768 and 1280 px.
// Made-up people and the stand-in only. cd tests && npm run prove -- team-unused-styles
const key = (L, ...p) => ['kitchens', L.PIN, ...p].join('/');
const people = [
  { id: 'gus', name: 'Gus', role: 'head', active: true, add: true, tick: true, del: true },
  { id: 'sam', name: 'Sam', role: 'sous', active: true, add: true, tick: true, del: true },
  ...['Ari', 'Bea', 'Cal', 'Dev'].map(n => ({ id: n.toLowerCase(), name: n, role: 'staff', active: true, add: true, tick: true })),
  { id: 'mjk', name: 'Mary Jo Kahale-Whitford', role: 'staff', active: true, add: true, tick: true }
];
const three = [{ id: 'lunch', name: 'Lunch', from: 600, to: 900 }, { id: 'adl', name: 'All day dining', from: 900, to: 1020 }, { id: 'dinner', name: 'Dinner', from: 1020, to: 1320 }];
const sections = ['Grill', 'Pans', 'Larder', 'Fryer'].map(n => ({ id: n.toLowerCase(), name: n }));
const fixture = L => {
  const today = L.ymd(new Date(L.NOW)), on = [];
  ['sam', 'ari', 'bea', 'cal', 'dev', 'mjk'].forEach(id => three.forEach(s => on.push({ id, sh: s.id, sec: id === 'ari' && s.id === 'lunch' ? 'grill' : id === 'bea' && s.id === 'dinner' ? 'larder' : '' })));
  return {
    [key(L, 'config', 'main')]: { people, headId: 'gus', sousIds: ['sam'], staffIds: people.map(p => p.id), kitShifts: three, kitSecs: sections },
    [key(L, 'team', today)]: { day: today, on, br: [], v: 1, at: L.NOW - 3600000, upd: L.NOW - 3600000, by: 'gus' }
  };
};
const ready = (L, p) => L.waitFor(p, () => document.querySelectorAll('.tm-tlrow').length >= 6, null, 9000);
module.exports = {
  title: 'Today\'s team\'s unused styles come out; the page looks the same',
  asked: 'Remove the retired day-grid lines from the Today\'s team styles and notes (owner: "Okay", 15 Dec 2026).',
  async run(P) {
    const { L, b } = P;
    for (const [w, h] of [[390, 844], [768, 1024], [1280, 900]]) {
      const p = await L.open(b, '#/team', { who: 'sam', width: w, height: h, extra: fixture(L), wait: 1500 });
      await ready(L, p);
      await P.step('Today\'s team for a sous chef, three services, on a ' + w + ' px screen', p, async () => { await L.settle(p, 400); });
      await P.check(w + ' px: every row shows its name and a section picker for each service', () => p.evaluate(() => {
        const rows = Array.from(document.querySelectorAll('.tm-tlrow'));
        return rows.length >= 6 && rows.every(r => r.querySelector('.tm-person-name') && r.querySelector('.tm-tlsvc .tm-grid-cell'));
      }));
      await P.check(w + ' px: the service heads show Lunch, All day dining and Dinner', async () =>
        (await p.$$eval('.tm-planhead .tm-grid-sh > b', l => l.map(e => e.textContent).join())) === 'Lunch,All day dining,Dinner');
      await P.check(w + ' px: no sideways scroll and no page errors', async () => !(await L.overflow(p)) && p.errors.length === 0);
      await p.context().close();
    }
    const p = await L.open(b, '#/team', { who: 'sam', width: 390, extra: fixture(L), wait: 1500 });
    await P.check('The stylesheet no longer has the day grid, its details panel or Whole day review', async () => p.evaluate(async () => {
      const css = await (await fetch('css/app.css')).text();
      return !/\.tm-(grid-row|grid-n1|dayperson|person-head|bench-shifts|row-fields|viewbar)(?![\w-])/.test(css) && !/\.tm-grid(?![\w-])/.test(css);
    }));
    await p.context().close();
  }
};
