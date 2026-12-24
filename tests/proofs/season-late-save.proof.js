// Your season shows after a late save, and says checked in (owner, 25 Dec 2026). cd tests && npm run prove -- season-late-save
const NOW = Date.UTC(2026, 11, 26, 22, 0), UNTIL = Date.UTC(2027, 4, 7, 14, 0);
module.exports = {
  title: 'Your season shows even when the phone looked too early',
  asked: 'Fix both: a phone that looked before the recaps were saved shows Your season when the book is opened again, and the story says deliveries checked in.',
  async run(P) {
    const { L, b } = P, key = id => ['kitchens', L.PIN, 'recap', '2026_' + id].join('/');
    const base = { season: '2026', to: '2026-12-24', until: { __fakeTimestamp: UNTIL }, at: NOW, by: 'season-script' };
    const mine = { ...base, from: '2026-11-05', mine: { name: 'Pickled red onion', n: 41 }, firsts: null, sections: null, note: 'Ann, thanks for everything you put into this season.' };
    const kitchen = { ...base, from: '2026-10-17', lines: 1200, deliveries: 13, functions: 22 };
    const offer = () => p.evaluate(() => !!document.querySelector('#hm-season .ys-offer'));
    const p = await L.open(b, '#/', { who: 'ann', width: 390, height: 844, clock: NOW, season: true, extra: { [key('kitchen')]: kitchen }, wait: 2500 });
    await P.step('Ann opens Home before the recaps are saved', p);
    await P.check('Before the save there is no offer', async () => !(await offer()));
    await P.step('The recaps are saved, and Ann opens the book again the same day', p, async () => {
      await p.evaluate(([k, v]) => { const s = JSON.parse(localStorage.getItem('fake.fs') || '{}'); s[k] = v; localStorage.setItem('fake.fs', JSON.stringify(s)); }, [key('ann'), mine]);
      await p.reload(); await L.settle(p, 2500);
    });
    await P.check('Your season is ready shows at the top of Home', offer);
    await p.context().close();
    // the wording on its own phone, so it shows on the old book too
    const q = await L.open(b, '#/', { who: 'ann', width: 390, height: 844, clock: NOW, season: true, extra: { [key('kitchen')]: kitchen, [key('ann')]: mine }, wait: 2500 });
    await P.step('Open, then Next: the kitchen, together', q, async () => {
      await q.click('[data-ys="open"]'); await L.waitFor(q, () => !!document.querySelector('.ys-st .ys-pan.on'), null, 8000);
      await q.clock.runFor(800); await q.click('.ys-next'); await q.clock.runFor(3000); await L.settle(q, 300);
    });
    await P.check('The story says 13 deliveries checked in', () => q.evaluate(() => /13 deliveries checked in/.test(document.querySelector('.ys-pan.on').textContent)));
    await P.check('No sideways scroll and no page errors', async () => !(await L.overflow(q)) && q.errors.length === 0);
    await q.context().close();
  }
};
