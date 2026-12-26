// Your season when the first read is lost (owner, 26 Dec 2026). cd tests && npm run prove -- season-asks-again
const NOW = Date.UTC(2026, 11, 26, 0, 0), UNTIL = Date.UTC(2027, 4, 7, 14, 0);
module.exports = {
  title: 'The head chef gets Your season, even when the phone woke with a weak signal',
  asked: 'The head chef sees no Your season: no button to watch it again, and none on Home.',
  async run(P) {
    const { L, b } = P, key = (...p) => ['kitchens', L.PIN].concat(p).join('/');
    const base = { season: '2026', to: '2026-12-24', until: { __fakeTimestamp: UNTIL }, at: NOW, by: 'season-script' };
    const person = (id, name, role) => ({ id, name, role, active: true, add: true, tick: true, del: true });
    const extra = {
      [key('config', 'main')]: { people: [person('sam', 'Sam', 'sous'), person('ann', 'Ann', 'head')], headId: 'ann', staffIds: ['sam', 'ann'], sousIds: ['sam', 'ann'], fnIds: ['sam', 'ann'] },
      [key('recap', '2026_kitchen')]: { ...base, from: '2026-10-17', lines: 1200, deliveries: 13, functions: 22 },
      [key('recap', '2026_ann')]: { ...base, from: '2026-11-05', mine: null, firsts: null, sections: null, note: 'Ann, thanks for everything you put into this season.' }
    };
    const p = await L.open(b, '#/', { who: 'ann', admin: true, width: 390, height: 844, clock: NOW, season: true, extra, wait: 1500,
      init: () => { window.__fake = { mode: 'ok', writes: [], reads: [], failReads: /recap\// }; } });
    await L.settle(p, 1000);
    const row = () => p.evaluate(() => !!document.querySelector('.wm [data-v="season"]'));
    await P.step('Ann, the head chef, opens Home. The one read of her season is lost', p);
    await P.step('Her chef hat menu', p, async () => { await p.click('.wtop-who'); await L.settle(p, 400); await p.evaluate(() => { const e = document.querySelector('.wm [data-v="season"]'); if (e) e.scrollIntoView({ block: 'center' }); }); });
    await P.check('The chef hat menu has Your season, even so', row);
    await P.step('The signal is back, a few seconds later', p, async () => {
      await p.keyboard.press('Escape'); await p.evaluate(() => { window.__fake.failReads = null; }); await p.clock.runFor(6000); await L.settle(p, 1000);
    });
    await P.check('Your season is ready shows on Home by itself', () => p.evaluate(() => !!document.querySelector('#hm-season .ys-offer')));
    await P.step('She taps Open', p, async () => { await p.click('[data-ys="open"]', { timeout: 3000 }); await L.waitFor(p, () => !!document.querySelector('.ys-st .ys-pan.on'), null, 6000); await p.clock.runFor(1000); });
    await P.check('The story opens', () => p.evaluate(() => !!document.querySelector('.ys-st .ys-pan.on')));
    await P.check('No sideways scroll and no page errors', async () => !(await L.overflow(p)) && p.errors.length === 0);
    await p.context().close();
  }
};
