// Proof (25 Dec 2026): another kitchen PIN on a device signs the last person out first. Two made-up kitchens and people.
// cd tests && npm run prove -- kitchen-pin-change --old be8d5342
module.exports = {
  title: 'A new kitchen PIN on a device signs the last person out first',
  asked: 'After a new kitchen PIN is typed on a device, the book signs the last person out first and asks who you are.',
  async run(P) {
    const { L, b } = P;
    const NEXT = '4321', BUTTON = '[data-act="stkpin"]', day = L.ymd(new Date(L.NOW));
    const main = 'kitchens/' + L.PIN + '/', other = 'kitchens/' + NEXT + '/', cfg = Object.assign({}, L.seed()[main + 'config/main'], { headId: 'sam' });
    const extra = { [main + 'config/main']: cfg }, all = L.seed({ [main + 'config/main']: cfg });
    Object.keys(all).forEach(k => { if (!/\/(items|lines)\//.test(k)) extra[k.replace(main, other)] = JSON.parse(JSON.stringify(all[k])); });
    extra[other + 'days/' + day + '/items/n1'] = { text: 'New kitchen line', station: 'Larder', qty: '', recipe: '', addedBy: 'Bo', addedById: 'bo', addedAt: L.NOW - 60000, done: false, deleted: false };
    const open = async (width, mode) => { const p = await L.open(b, '#/prep', { admin: true, who: 'sam', deviceMode: mode, extra, wait: 1500, width, height: width === 390 ? 844 : 900 }); p.setDefaultTimeout(5000); return p; };
    const settings = async p => { await p.evaluate(() => { location.hash = '#/settings'; }); await L.settle(p, 500); await L.setRow(p, 'kpin'); await p.$eval(BUTTON, e => e.scrollIntoView({ block: 'center' })); await L.settle(p, 200); };
    const has = (p, sel) => p.evaluate(s => [...document.querySelectorAll(s)].some(e => e.getClientRects().length), sel);
    const tap = async (p, sel) => { const e = await p.$(sel); if (e) { await e.click().catch(() => {}); await L.settle(p, 300); } };

    for (const [width, mode, what] of [[390, 'personal', 'Phone'], [1280, 'shared', 'Kitchen tablet']]) {
      let p = await open(width, mode);
      await P.step(what + '. Sam, the head chef, opens Settings, Kitchen PIN on this device', p, () => settings(p));
      await P.step(what + '. Sam taps the button twice. The book asks for a kitchen PIN', p, async () => { await tap(p, BUTTON); await tap(p, BUTTON); await L.settle(p, 700); });
      await P.check(what + ': Sam is signed out, Google too', () => p.evaluate(() => !LK_PREP.state.who && !LK_PREP.state.authed && !window.__fakeUser && !localStorage.getItem('lk.prep.sess')));
      await P.step(what + '. The new kitchen PIN is typed', p, async () => { await p.fill('#p-pin', NEXT).catch(() => {}); await L.settle(p, 300); await tap(p, '[data-p="pin-go"]'); await L.settle(p, 1500); });
      await P.check(what + ': the book asks who you are', () => has(p, '.p-name'));
      const who = mode === 'shared' ? ['bo', '3333', 'Bo'] : ['sam', '1111', 'Sam'];
      await P.step(what + '. ' + who[2] + ' taps the name and types their own PIN', p, async () => {
        await tap(p, '.p-name[data-id="' + who[0] + '"]'); if (await p.$('#pf1')) await p.fill('#pf1', who[1]); await L.settle(p, 1500);
        await p.evaluate(() => { location.hash = '#/prep'; }); await L.settle(p, 900);
      });
      await P.check(what + ': the new kitchen\'s list opens', async () => /New kitchen line/.test(await p.innerText('#app')));
      await p.context().close();

      p = await open(width, mode);
      await P.step(what + ', no signal. Sam added a line that is not sent yet, then taps the button once', p, async () => {
        await p.evaluate(() => { __fake.mode = 'hold'; }); await p.fill('#p-text', 'Quokka stock'); await p.keyboard.press('Enter'); await L.settle(p, 400); await settings(p); await tap(p, BUTTON);
      });
      await P.check(what + ': the book says the line is not sent yet', async () => /Not sent yet\. Wait until it is sent, or tap again to let it go\./.test(await p.innerText('body')));
      await P.check(what + ': the line and Sam are still there', () => p.evaluate(() => LK_PREP.unsent() && LK_PREP.state.authed && !!localStorage.getItem('lk.prep.pin')));
      await p.context().close();

      p = await open(width, mode);
      await P.step(what + '. Sam has a line half typed and taps the button twice', p, async () => { await p.fill('#p-text', 'Quokka stock'); await settings(p); await tap(p, BUTTON); await tap(p, BUTTON); await L.settle(p, 500); });
      await P.check(what + ': the book asks before the words go', () => has(p, '#lk-device-discard'));
      await p.context().close();
    }
  }
};
