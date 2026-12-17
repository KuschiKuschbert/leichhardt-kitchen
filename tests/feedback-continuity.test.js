// Refusal follows the Prep line it belongs to. The old Orders Undo identifies which request it restores.
const L = require('./lib');
const { R, ok } = L.results();
const date = L.ymd(new Date(L.NOW));
const key = (...p) => ['kitchens', L.PIN, ...p].join('/');
const prepKey = id => key('days', date, 'items', id);
const orderKey = id => key('orders', date, 'lines', id);
const row = id => '.nb-row[data-ln$="/' + id + '"]';
const tick = (p, id) => p.click(row(id) + ' .nb-box');
const slipText = p => L.txt(p, '.p-toast:not(.p-toast-old) .p-toast-msg');
const mode = (p, mode) => p.evaluate(mode => { window.__fake.mode = mode; }, mode);
const stored = (p, k) => p.evaluate(k => window.__fake.dump()[k], k);
const fault = (p, id) => L.txt(p, row(id) + ' .nb-tick-status');

(async () => {
  const browser = await L.start();
  for (const [width, height] of [[390, 844], [1280, 800]]) {
    const p = await L.open(browser, '#/prep', { width, height, touch: width === 390 });
    await mode(p, 'fail');
    await tick(p, 'i3');
    await L.waitFor(p, () => !!document.querySelector('.nb-tick-status, .p-toast-bad'), null, 6000);
    ok(/Not saved.*retry/i.test(await fault(p, 'i3') || '') && !(await stored(p, prepKey('i3'))).done, width + ': the refused tick is marked at Portion rump and leaves it open');
    await p.clock.runFor(20000);
    ok(!!(await fault(p, 'i3')), width + ': the refused tick has no timer');

    await mode(p, 'ok');
    await tick(p, 'i1');
    await L.waitFor(p, k => !!window.__fake.dump()[k].done, prepKey('i1'), 6000);
    ok(/Not saved/.test(await fault(p, 'i3') || '') && !(await fault(p, 'i1')), width + ': ticking a different line cannot dismiss the failure');
    ok(/^Ticked Slice onions/.test(await slipText(p) || '') && await p.locator('.p-toast [data-p="toast-act"]').isVisible(), width + ': Slice onions still has its named feedback and Undo');

    /* Found and measured in one call: the tick saves and redraws, and a locator's find then measure could read a box that was gone (docs/flaky-tests.md). */
    const box = await p.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); return { width: r.width, height: r.height }; }, row('i3') + ' .nb-box');
    const focusDescription = await p.locator(row('i3') + ' .nb-box').getAttribute('aria-describedby');
    ok(box.width >= 44 && box.height >= 44 && !!focusDescription, width + ': the same tick retains a 44 px target and describes the error');

    await mode(p, 'hold');
    await tick(p, 'i3');
    await p.clock.runFor(5200);
    await L.settle(p, 250);
    ok(/Retrying/.test(await fault(p, 'i3') || '') && !/Ticked Portion rump/.test(await slipText(p) || ''), width + ': a waiting retry says so in the same line');
    await p.evaluate(() => window.__fake.warm());
    await L.waitFor(p, k => !!window.__fake.dump()[k].done && !document.querySelector('.nb-tick-status'), prepKey('i3'), 6000);
    ok(/^Ticked Portion rump/.test(await slipText(p) || '') && (await stored(p, prepKey('i1'))).done, width + ': the accepted retry clears the failure and only changes its own line');
    ok(!p.errors.length && !(await L.overflow(p)), width + ': no page errors or sideways scroll');
    await p.context().close();
  }

  const orders = Object.fromEntries([['older', 'Roasted pumpkin for afternoon function'], ['newer', 'Lemon wedges']].map(([id, text], n) => [
    orderKey(id), { text, qty: '3 trays', recipes: [], addedBy: 'Ann', addedById: 'ann', addedAt: L.NOW - (70 - n) * 60000, ordered: false, deleted: false }
  ]));
  const p = await L.open(browser, '#/orders', { width: 390, height: 844, touch: true, settings: { text: 'xlarge' }, extra: orders });
  for (const id of ['older', 'newer']) {
    await tick(p, id);
    await L.waitFor(p, k => !!window.__fake.dump()[k].ordered, orderKey(id), 6000);
  }
  /* The chip is drawn twice as the order saves (7 ms apart here). A locator finds it in one call and reads it in a second, so
     a redraw between them read the chip out of the page: no size, height 0 (Live click tests, 17 Dec 2026). Wait for the
     chip, then read it in one call that queries the page itself (docs/flaky-tests.md, A check that read an old element). */
  await L.waitFor(p, () => /Undo ordered Roasted pumpkin/.test((document.querySelector('.p-toast-chip') || {}).textContent || ''));
  const label = await p.evaluate(() => { const e = document.querySelector('.p-toast-chip'); return { text: e.textContent, clipped: e.scrollWidth > e.clientWidth, height: e.getBoundingClientRect().height }; });
  ok(/Undo ordered Roasted pumpkin for afternoon function/.test(label.text) && !label.clipped && label.height >= 44, 'Extra large phone text shows the full older Undo in its own 44 px target (' + JSON.stringify(label) + ')');
  await p.click('.p-toast-chip');
  await L.waitFor(p, k => !window.__fake.dump()[k].ordered, orderKey('older'), 6000);
  ok((await stored(p, orderKey('newer'))).ordered && /pumpkin.*back on the order list/.test(await slipText(p) || ''), 'the older Undo restores only the named request');
  ok(!p.errors.length && !(await L.overflow(p)), 'Orders has no page errors or sideways scroll');
  await p.context().close();
  await browser.close();
  L.report(R);
})().catch(e => { console.log(R.join('\n')); console.error(e); process.exit(1); });
