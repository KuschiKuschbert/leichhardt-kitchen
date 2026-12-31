// A second phone ticks a line another phone already ticked (1 Jan 2027, tests/done-line-tick.test.js).
// cd tests && npm run prove -- done-line-tick
module.exports = {
  title: 'Ticking a prep line somebody else already ticked',
  asked: 'When the line is already done, the screen does not say it was not saved, and no save refused note is sent.',
  async run(P) {
    const { L, b } = P;
    const today = L.ymd(new Date(L.NOW)), item = ['kitchens', L.PIN, 'days', today, 'items', 't1'].join('/');
    const actor = (id, name) => ({ id, name, role: 'staff', active: true, add: true, tick: true, del: false });
    for (const shared of [false, true]) {
      const where = shared ? 'Shared screen' : 'Own phone';
      const p = await L.open(b, '#/prep', { who: 'ann', settings: { shared }, wait: 1600, extra: {
        [['kitchens', L.PIN, 'config', 'main'].join('/')]: { people: [actor('ann', 'Ann'), actor('bo', 'Bo')], staffIds: ['ann', 'bo'], showBadges: true },
        [item]: { text: 'Cracked eggs', qty: '2 tubs', station: 'Larder', recipe: '', addedBy: 'Ann', addedById: 'ann', addedAt: L.NOW - 3600000, done: false, deleted: false } } });
      await L.waitFor(p, () => !!document.querySelector('.nb-box[data-id="t1"]'));
      await P.step(where + ': Cracked eggs looks open', p);
      await P.step(where + ': Bo has just ticked it elsewhere, Ann ticks it too', p, async () => {
        await p.evaluate(([k, at]) => {
          window.__health = []; const real = LK_HEALTH.report; LK_HEALTH.report = (n, d) => { window.__health.push(n); return real(n, d); };
          const d = __fake.dump(); d[k] = Object.assign({}, d[k], { done: true, doneBy: 'Bo', doneById: 'bo', doneAt: at, preparedBy: 'Bo', preparedById: 'bo', preparedAt: at });
        }, [item, L.NOW - 1000]);
        // live, the list hears the other phone's tick as this one is refused: the stand-in is told to do that here
        await p.evaluate(k => {
          const fs = LK_PREP.book().fs(), read = fs.getDocFromServer;
          fs.getDocFromServer = ref => { __fake.write(k, __fake.dump()[k]); return read(ref); };
        }, item);
        await p.locator('.nb-box[data-id="t1"]').first().click();
        await L.settle(p, 600);
        if (shared) {
          const chip = '#pt-sheet [data-pt="choose"][data-id="ann"]';
          if (!(await p.$(chip))) await p.locator('#pt-sheet [data-pt="others"]').click();
          await p.locator(chip).click();
        }
        await L.settle(p, 1200);
      });
      await P.check(where + ': no message on screen says it was not saved', () => p.evaluate(() => ![...document.querySelectorAll('.p-toast, #pt-sheet .p-err')].some(e => /Not saved|Could not save/.test(e.textContent))));
      await P.check(where + ': no save refused note is sent', () => p.evaluate(() => !window.__health.includes('Save refused')));
      await P.check(where + ': no page errors', () => p.errors.length === 0);
      await p.context().close();
    }
  }
};
