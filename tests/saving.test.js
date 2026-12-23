// No signal and Not sent yet, typed text kept when a save fails, and the self-update waiting for unsaved work (pull request 154).
const L = require('./lib');
const { R, ok } = L.results(), { txt } = L;
(async () => {
  const b = await L.start();
  let p = await L.open(b, '#/prep', { wait: 1500 });

  // still sending: writes held like with no signal
  await p.evaluate(() => { window.__fake.mode = 'hold'; });
  await p.fill('#p-text', 'Slice tomatoes');
  await p.press('#p-text', 'Enter');
  await L.settle(p, 500);
  // the strip is the floating band since 4 Nov 2026 (tests/signal-band.test.js): up while it has the class is-on
  ok(await p.$('.p-sync.is-on') === null, 'sync: no strip in the first 3 seconds');
  await L.settle(p, 3200);
  ok(/Not sent yet/.test(await txt(p, '.p-sync.is-on') || ''), 'sync: "Not sent yet" strip after 3 seconds');
  ok(await p.evaluate(() => window.LK_PREP.unsaved()), 'sync: unsaved() is true while writes wait');
  await p.evaluate(() => { window.__fake.mode = 'ok'; window.__fake.release(); });
  await L.settle(p, 500);
  ok(/^All sent \d\d:\d\d\./.test(await txt(p, '.p-sync.is-on') || ''), 'sync: once the writes are sent the band says All sent');
  await L.settle(p, 3500);
  ok(await p.$('.p-sync:not([hidden])') === null, 'sync: strip goes 3 seconds after the writes are sent');
  ok(!(await p.evaluate(() => window.LK_PREP.unsaved())), 'sync: unsaved() is false again');

  // offline flag
  await p.context().setOffline(true);
  await L.settle(p, 300);
  ok(/No signal/.test(await txt(p, '.p-sync.is-on') || ''), 'sync: "No signal" strip when the phone goes offline');
  await p.context().setOffline(false);
  await L.settle(p, 500);
  ok(await p.$('.p-sync:not([hidden])') === null, 'sync: strip goes when the signal is back (nothing waited, so no All sent)');

  // half-written line blocks the self-update even after leaving the box
  await p.fill('#p-text', 'Half written');
  await p.click('.nb-title');
  ok(await p.evaluate(() => window.LK_PREP.unsaved()), 'update guard: a half-written line counts as unsaved');
  await L.clear(p, '#p-text');
  await p.click('.nb-title');

  // connection error: text comes back, the message stays with OK
  await p.evaluate(() => { window.__fake.mode = 'fail'; });
  await p.fill('#p-text', 'Crumb schnitzels');
  await p.fill('#p-qty', '40');
  await p.press('#p-text', 'Enter');
  await L.settle(p, 400);
  ok(/^Crumb schnitzels may not be saved\. Check the list before you add it again\. Your text is still in the box\./.test(await txt(p, '.p-toast') || ''), 'failed: no answer and no signal to look for the line: the message says so, and to check the list first (' + await txt(p, '.p-toast') + ')');
  ok(await p.$('.p-toast .p-toast-btn') !== null, 'failed: message has an OK button');
  ok(await p.inputValue('#p-text') === 'Crumb schnitzels' && await p.inputValue('#p-qty') === '40', 'failed: the line and amount are back in the boxes');
  await L.settle(p, 9500);
  ok(await p.$('.p-toast') !== null, 'failed: message still up after 9.5 seconds');

  // refused: PIN was reset, so sign in again and the text is still there
  await p.evaluate(() => { window.__fake.mode = 'deny'; });
  await p.press('#p-text', 'Enter');
  await L.settle(p, 500);
  ok(/sign in again with your PIN/.test(await txt(p, '.p-toast') || ''), 'refused: asks to sign in again');
  ok(await p.$('#pf1') !== null, 'refused: own PIN screen shows');
  await p.evaluate(() => { window.__fake.mode = 'ok'; });
  await p.type('#pf1', '1111');
  await L.settle(p, 800);
  ok(await p.$('#p-text') !== null && await p.inputValue('#p-text') === 'Crumb schnitzels', 'refused: after the PIN, the line is still in the box');
  ok(p.errors.length === 0, 'prep: no page errors ' + p.errors.join(' | '));
  await p.context().close();

  // orders: text back on failure
  p = await L.open(b, '#/orders', { wait: 1500 });
  await p.evaluate(() => { window.__fake.mode = 'fail'; });
  await p.fill('#o-text', 'Cream');
  await p.fill('#o-qty', '4 L');
  await p.press('#o-text', 'Enter');
  await L.settle(p, 400);
  ok(await p.inputValue('#o-text') === 'Cream' && await p.inputValue('#o-qty') === '4 L', 'orders: failed line goes back in the box');
  await p.context().close();

  // waste: no answer and no signal to look, so it may be there. It is named and stays out of the form (23 Dec 2026, #1211):
  // one tap on Log it logged it twice. A refused one still goes back (tests/refused-add.test.js)
  p = await L.open(b, '#/waste', { wait: 1500 });
  await L.wLog(p);
  await p.evaluate(() => { window.__fake.mode = 'fail'; });
  await p.fill('#w-text', 'Rice');
  await p.fill('#w-amt', '1.5');
  await p.evaluate(() => { const b = document.querySelector('.w-rchips [data-v="excess"]') || document.querySelector('[data-p="wreason"][data-v="excess"]'); b.click(); });
  await L.settle(p, 100);
  await p.click('.w-add .nb-addbtn');
  await L.settle(p, 400);
  ok(await p.inputValue('#w-text') === '' && /^Rice may not be saved\. Check the list before you add it again\./.test(await txt(p, '.p-toast') || ''), 'waste: an entry nobody could check is named and stays out of the form (' + await txt(p, '.p-toast') + ')');
  await p.context().close();

  // admin: the Add several names box keeps its text through a redraw
  p = await L.open(b, '#/admin', { admin: true, wait: 1800 });
  await L.adminTab(p, 'people');
  await L.settle(p, 200);
  await p.fill('#a-bulk', 'Kim\nLee');
  await p.click('[data-p="a-add-person"]');
  await p.locator('.wtop [aria-label="Back to people"]').click();
  await L.settle(p, 200);
  ok(await p.inputValue('#a-bulk') === 'Kim\nLee', 'admin: Add several names keeps its text through a redraw');
  ok(await p.evaluate(() => window.LK_PREP.unsaved()), 'admin: unsaved staff changes block the self-update');
  await p.click('[data-p="a-bulk-add"]');
  await L.settle(p, 200);
  ok(await p.inputValue('#a-bulk') === '' && (await p.$$('.pp-row')).length >= 6, 'admin: Add these names adds them and clears the box');
  ok(p.errors.length === 0, 'admin: no page errors ' + p.errors.join(' | '));
  await p.context().close();

  await b.close();
  L.report(R);
})().catch(e => { console.error(e); console.log(R.join('\n')); process.exit(1); });
