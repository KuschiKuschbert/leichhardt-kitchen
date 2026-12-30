// Orders, Add request (owner, 30 Dec 2026, docs/order-quick-names-options/brief.md): the usual items as buttons, no
// amounts or units, and Low or Out said on the line just added.
const F = require('../../docs/order-quick-names-options/fixture.cjs');
module.exports = {
  title: 'Quicker order buttons, with no amounts',
  asked: 'Staff tap a button for what is needed instead of writing it. No amount or units in there: the head chef decides how much.',
  async run(P) {
    const { L, b } = P, dump = p => p.evaluate(() => window.__fake.dump());
    const line = async (p, t) => Object.entries(await dump(p)).filter(([k, v]) => k.indexOf('/orders/' + F.today + '/lines/') > 0 && v.text === t && !v.deleted).map(([, v]) => v);
    const spots = p => p.evaluate(() => [...document.querySelectorAll('.o-sheet [data-p="oreg"]')].map(e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round).join(); }).join(' '));
    const whole = p => p.evaluate(() => { const s = document.querySelector('.o-sheet').getBoundingClientRect(); return [...document.querySelectorAll('.o-sheet [data-p="oreg"]')].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.left >= s.left && r.right <= s.right && r.top >= s.top && r.bottom <= Math.min(s.bottom, innerHeight) && e.contains(document.elementFromPoint(r.right - 6, r.top + r.height / 2)); }).length; });
    const chip = (p, t) => p.locator('.o-sheet .chip', { hasText: t }).first();
    for (const [w, h, who] of [[390, 844, 'a phone'], [768, 1024, 'a tablet'], [1920, 1080, 'a section screen']]) {
      const p = await L.open(b, '#/orders', { who: 'ann', width: w, height: h, touch: true, extra: F.extra(), clock: F.clock, wait: 1500 });
      await P.step('Add request on ' + who + ', ' + w + ' px', p, async () => { await p.click('[data-p="o-write"]'); await L.settle(p, 500); });
      await P.check(w + ' px: all 10 usual items show whole', async () => await whole(p) === 10);
      await P.check(w + ' px: no amount box, no units and no amounts on the buttons', () => p.evaluate(() => !document.querySelector('#o-qty, #o-units, .o-sheet .nb-uq')));
      await P.check(w + ' px: Add sits beside the box', () => p.evaluate(() => { const a = document.querySelector('.o-sheet #o-text').getBoundingClientRect(), c = document.querySelector('.o-sheet .nb-addbtn').getBoundingClientRect(); return c.left >= a.right && Math.abs(c.top + c.height / 2 - a.top - a.height / 2) < 8; }));
      const before = await spots(p);
      await P.step('One tap on Lemons, ' + w + ' px', p, async () => { await chip(p, 'Lemons').click({ timeout: 3000 }); await L.settle(p, 500); });
      await P.check(w + ' px: no button moved when Lemons was tapped', async () => before === await spots(p));
      if (w === 390) {
        await P.check('Lemons is on the list, with no amount', async () => { const l = await line(p, 'Lemons'); return l.length === 1 && l[0].qty === ''; });
        await P.step('Tap Parmesan, go back to Lemons, then Out now', p, async () => {
          await chip(p, 'Parmesan').click({ timeout: 3000 }); await L.settle(p, 300); await chip(p, 'Lemons').click({ timeout: 3000 }); await L.settle(p, 300);
          await p.click('#o-slot [data-v="out"]', { timeout: 3000 }); await L.settle(p, 500);
        });
        await P.check('Out is saved on Lemons, not on Parmesan, and nothing is added twice', async () => { const a = await line(p, 'Lemons'), c = await line(p, 'Parmesan'); return a.length === 1 && a[0].need === 'out' && c.length === 1 && !c[0].need; });
        await P.step('Type "crea": the matches take the buttons\' place', p, async () => { await p.fill('#o-text', 'crea'); await L.settle(p, 300); });
        await P.step('Tap Sour cream: it is added and the box empties', p, async () => { await chip(p, 'Sour cream').click({ timeout: 3000 }); await L.settle(p, 500); });
        await P.check('A tapped match is added in one tap', async () => (await line(p, 'Sour cream')).length === 1 && await p.inputValue('#o-text') === '');
        const kept = await spots(p);
        await P.step('The server refuses Out now: the sheet says so', p, async () => {
          await p.evaluate(() => { window.__fake.deny = /orders/; }); await p.click('#o-slot [data-v="out"]', { timeout: 3000 }); await L.settle(p, 700);
        });
        await P.check('The refused mark is named, and Sour cream stays on the list', async () => /Out now not saved\. Sour cream is still on the list/.test(await p.textContent('#o-slot', { timeout: 2000 })) && (await line(p, 'Sour cream')).length === 1);
        await P.check('The refusal moves no button', async () => kept === await spots(p));
        await p.evaluate(() => { window.__fake.deny = null; });
        await P.step('Closed: the list shows what is needed', p, async () => { await p.click('.o-sheet .sheet-x'); await L.settle(p, 600); });
        await P.check('No sideways scroll and no page errors', async () => !(await L.overflow(p)) && !p.errors.length);
      }
      await p.context().close();
    }
  }
};
