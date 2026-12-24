// Proof (24 Dec 2026): what was open over the page closes when the screen locks, so the PIN box is free and nobody else
// can use it. Every name and job here is made up.
// cd tests && npm run prove -- lock-sheets --old 11fb985c
module.exports = {
  title: 'Open sheets close when the screen locks',
  asked: 'A guide video, Your day and the question at Update now must not stay open on a locked screen.',
  async run(P) {
    const { L, b } = P;
    const key = (...x) => ['kitchens', L.PIN].concat(x).join('/'), day = L.ymd(new Date(L.NOW));
    const person = (id, name, role) => ({ id, name, role, active: true, add: true, tick: true, del: true });
    const cfg = { people: [person('sam', 'Sam', 'head'), person('ann', 'Ann', 'sous'), person('bo', 'Bo', 'staff')], headId: 'sam', staffIds: ['sam', 'ann', 'bo'], sousIds: ['sam', 'ann'], pingIds: ['sam', 'ann'], fnIds: ['sam', 'ann'],
      kitSecs: [{ id: 'grill', name: 'Grill' }, { id: 'larder', name: 'Larder' }], kitShifts: [{ id: 'lunch', name: 'Lunch', from: 600, to: 1320 }], showBadges: true, staffSee: { guides: true, pings: true, minutes: true, cleaning: true } };
    const extra = Object.assign({ [key('config', 'main')]: cfg, [key('tutorials', 'staff')]: { links: { prep: { w: 'AAAAAAAAAAA', t: 'BBBBBBBBBBB' } }, at: L.NOW - 86400000, by: 'sam' },
      [key('team', day)]: { day, on: [{ id: 'ann', sh: 'lunch', sec: 'larder' }, { id: 'bo', sh: 'lunch', sec: 'grill' }], br: [{ id: 'bo', sh: 'lunch', at: 960, len: 30 }, { id: 'ann', sh: 'lunch', at: 835, len: 60 }], v: 1, at: L.NOW - 3600000 } }, L.guides());
    // short waits: on the old book the thing that does not close is the point
    const run = async (p, ms) => { for (let i = 0; i < 6; i++) await p.clock.runFor(ms / 6).catch(() => {}); await L.settle(p, 300); };
    const open = async (hash, width, who) => {
      const p = await L.open(b, hash, { who, deviceMode: 'shared', extra, wait: 1600, width, height: width === 390 ? 844 : 900 }); p.setDefaultTimeout(6000);
      await p.context().route(/^https:\/\/www\.youtube-nocookie\.com\//, r => r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>Video</title><body style="margin:0;background:#23413a;color:#fff;font:600 28px sans-serif;display:grid;place-items:center;height:100vh">A guide video is playing</body>' }));
      return p;
    };
    const locked = p => p.evaluate(() => !!LK_PREP.workLock() && !LK_PREP.privateAccess());
    // the way in is on the screen and a finger reaches it
    const free = (p, sel) => p.evaluate(sel => { const e = [...document.querySelectorAll(sel)].filter(x => x.getClientRects().length)[0]; if (!e) return false; const r = e.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!t && (t === e || e.contains(t)); }, sel);

    // 1. a guide video
    let p = await open('#/guides/v-prep', 1280, 'sam');
    await P.step('Kitchen tablet. Sam plays a guide video', p, async () => { await p.locator('.g-vplay').first().click(); await run(p, 900); });
    await P.step('Sam walks away. After 11 minutes the tablet locks', p, () => run(p, 11 * 60000));
    await P.check('Guide video: the tablet is locked', () => locked(p));
    await P.check('Guide video: the video is closed', async () => !await p.$('.gv-wrap'));
    await P.check('Guide video: the PIN box can be tapped', () => free(p, '#pf1'));
    await p.context().close();

    // 2. Your day
    p = await open('#/', 390, 'bo');
    await P.step('A shared phone. Bo opens Your day', p, async () => { await p.locator('[data-tm="day"]').filter({ visible: true }).first().click(); await run(p, 600); });
    await P.step('Bo puts the phone down. After 11 minutes it locks', p, () => run(p, 11 * 60000));
    await P.check('Your day: the phone is locked', () => locked(p));
    await P.check('Your day: Bo\'s shift and break are closed', async () => !await p.$('.tm-dw'));
    await P.check('Your day: Kitchen sign in can be tapped', () => free(p, '.wall-sign a[href="#/prep"]'));
    await p.context().close();

    // 3. the question at Update now
    p = await open('#/prep', 1280, 'sam');
    await P.step('Kitchen tablet. Sam has a line half typed and taps Update now. The book asks first', p, async () => {
      await L.pLog(p); await p.fill('#p-text', 'Quokka stock'); await p.evaluate(() => { document.activeElement.blur(); window.__same = true; LK_UPDATE.now(); }); await run(p, 900);
    });
    await P.step('Sam walks away without an answer. After 11 minutes the tablet locks', p, () => run(p, 11 * 60000));
    await P.check('Update now: the tablet is locked', () => locked(p));
    await P.check('Update now: the question is closed, so nobody else can tap Discard', async () => !await p.$('#lk-update-confirm'));
    await P.step('Somebody walks past and taps what is there', p, async () => { const d = await p.$('#lk-update-confirm [data-update="discard"]'); if (d) await d.click(); await L.settle(p, 1500); await run(p, 1500); });
    await P.step('Sam comes back and types their PIN', p, async () => { if (!await p.$('#pf1')) { await p.click('.p-name[data-id="sam"]'); await run(p, 500); } await p.fill('#pf1', '1111'); await run(p, 1800); await L.pLog(p).catch(() => {}); await run(p, 400); });
    await P.check('Update now: Sam\'s half typed line is still there', async () => (await p.inputValue('#p-text').catch(() => '')) === 'Quokka stock');
    await p.context().close();
  }
};
