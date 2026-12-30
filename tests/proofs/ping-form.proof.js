// The shift ping form (31 Dec 2026): a removed ping stays removed, and Save works after midnight.
// cd tests && npm run prove -- ping-form
module.exports = {
  title: 'Shift pings: removed stays removed, and Save works after midnight',
  asked: 'A ping removed on another device stays removed, and the chef keeps the typed words. A correction after midnight saves.',
  async run(P) {
    const { L, b } = P;
    const today = L.ymd(new Date(L.NOW));
    const key = id => ['kitchens', L.PIN, 'notes', id].join('/');
    const notes = p => p.evaluate(k => Object.entries(window.__fake.dump()).filter(([x]) => x.indexOf(k) === 0 && !x.slice(k.length).includes('/')).map(([, v]) => v), key(''));
    const save = async p => { await p.click('[data-p="n-save"]', { timeout: 3000 }).catch(() => {}); await L.settle(p, 800); };
    const editor = async o => { const p = await L.open(b, '#/prep', Object.assign({ who: 'sam', wait: 1500 }, o)); await L.chef(p, 'pings'); await L.settle(p, 400); return p; };
    const show = p => p.evaluate(() => { const e = document.querySelector('.n-actions'); if (e) e.scrollIntoView({ block: 'center' }); });

    let p = await editor({ extra: { [key('n1')]: { text: 'Barramundi is off', tag: 'none', start: today, until: today, dows: [], tm: null, removed: false, at: 1, upd: 1, by: 'sam', author: 'sam' } } });
    await P.step('Sam edits a ping, and another device removes it', p, async () => {
      await p.click('[data-p="n-edit"]');
      await p.fill('[data-k="n-text"]', 'Barramundi is off until Friday');
      await p.evaluate(k => window.__fake.write(k, Object.assign({}, window.__fake.dump()[k], { removed: true })), key('n1'));
      await show(p);
    });
    await P.step('Sam taps Save changes', p, async () => { await save(p); await show(p); });
    await P.check('The removed ping stays removed', async () => (await notes(p))[0].removed === true);
    await P.check('The typed words are still in the box', () => p.evaluate(() => (document.querySelector('[data-k="n-text"]') || {}).value === 'Barramundi is off until Friday'));
    await P.check('The screen says the ping was removed', async () => /This ping was removed/.test(await L.txt(p, '.n-edit') || ''));
    await p.context().close();

    p = await editor({ clock: L.NOW + (9 * 60 + 55) * 60000 });
    await P.step('23:55: Sam saves a ping, then types a correction', p, async () => {
      await p.click('[data-p="n-new"]'); await p.fill('[data-k="n-text"]', 'Fryer two is out'); await save(p);
      await p.fill('[data-k="n-text"]', 'Fryer one is out'); await show(p);
    });
    await P.step('00:03: Sam taps Save changes', p, async () => { await p.clock.runFor(8 * 60000); await L.settle(p, 1000); await save(p); await show(p); });
    await P.check('The correction is saved on the same ping', async () => { const all = await notes(p); return all.length === 1 && all[0].text === 'Fryer one is out'; });
    await P.check('No sideways scroll and no page errors', async () => !(await L.overflow(p)) && p.errors.length === 0);
    await p.context().close();
  }
};
