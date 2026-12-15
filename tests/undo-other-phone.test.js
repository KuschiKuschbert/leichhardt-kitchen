// An Undo puts back only what its own tap changed (the reviewer, 15 Dec 2026). Another phone's change since stays:
// Change amount on Prep, Urgent, and Add anyway's put-back on the first line. As Wastage's Change amount already did.
// Urgent on a past day also stamps config/main.pastEdit, like a tick or a removal there (markPast()).
const L = require('./lib');
const { R, ok } = L.results(), { txt } = L;
const fsKey = p => ['kitchens', L.PIN].concat(p).join('/');
const today = L.ymd(new Date(L.NOW)), yday = L.ymd(new Date(L.NOW - 86400000));
const ik = (id, d) => fsKey(['days', d || today, 'items', id]);
const CFG = fsKey(['config', 'main']);
const doc = (p, k) => p.evaluate(k => window.__fake.dump()[k] || null, k);
// another phone changes the line: the whole record as it is now, with these fields changed
const other = (p, k, ch) => p.evaluate(a => { window.__fake.write(a.k, Object.assign({}, window.__fake.dump()[a.k], a.ch)); }, { k, ch });
const extra = {};
extra[ik('y1', yday)] = { text: 'Make stock', station: 'Sauce', qty: '10 L', recipe: '', addedBy: 'Ann', addedById: 'ann', addedAt: L.NOW - 90000000, done: false, deleted: false };
(async () => {
  const b = await L.start();
  let p = await L.open(b, '#/prep', { who: 'ann', wait: 1600 });

  // Change amount: Ann writes 3 tubs, another phone then writes 5 tubs, Ann's Undo leaves 5 tubs
  await p.click('#nbr-i1 .nb-more'); await L.settle(p, 200);
  await p.click('#lm-sheet [data-lm="qty"]'); await L.settle(p, 150);
  await p.fill('#lm-v', '3 tubs'); await p.press('#lm-v', 'Enter'); await L.settle(p, 300);
  ok((await doc(p, ik('i1'))).qty === '3 tubs', 'amount: saved as 3 tubs');
  await other(p, ik('i1'), { qty: '5 tubs', qn: 5 }); await L.settle(p, 300);
  await p.click('.p-toast-btn'); await L.settle(p, 300);
  ok((await doc(p, ik('i1'))).qty === '5 tubs', 'amount: Undo leaves the other phone\'s 5 tubs (' + (await doc(p, ik('i1'))).qty + ')');
  ok(/Nothing changed/.test(await txt(p, '.p-toast') || ''), 'amount: the toast says nothing changed (' + await txt(p, '.p-toast') + ')');

  // Change amount with nobody else: Undo still puts the old amount back
  await p.click('#nbr-i1 .nb-more'); await L.settle(p, 200);
  await p.click('#lm-sheet [data-lm="qty"]'); await L.settle(p, 150);
  await p.fill('#lm-v', '6 tubs'); await p.press('#lm-v', 'Enter'); await L.settle(p, 300);
  await p.click('.p-toast-btn'); await L.settle(p, 300);
  ok((await doc(p, ik('i1'))).qty === '5 tubs', 'amount: on its own, Undo puts 5 tubs back');

  // Urgent: Ann marks a line urgent, another phone removes the line, Ann's Undo leaves it as it is
  await L.tap(p, '[data-p="urgent"][data-id="i6"]'); await L.settle(p, 300);
  ok((await doc(p, ik('i6'))).urgent === true, 'urgent: marked');
  await other(p, ik('i6'), { deleted: true, deletedBy: 'Sam', deletedAt: L.NOW }); await L.settle(p, 300);
  await p.click('.p-toast:not(.p-toast-old) .p-toast-btn', { timeout: 2000 }).catch(() => {}); await L.settle(p, 400);
  const u = await doc(p, ik('i6'));
  ok(u.urgent === true && u.deleted === true, 'urgent: Undo does not write to a line removed since (' + JSON.stringify({ urgent: u.urgent, deleted: u.deleted }) + ')');

  // Add anyway: the open line took 1 bunch and Grill, another phone then wrote 3 bunches; Add anyway takes Grill back only
  await p.fill('#p-section', 'Grill'); await p.fill('#p-text', 'pick coriander'); await p.fill('#p-qty', '1 bunch');
  await p.click('.nb-addbtn'); await L.settle(p, 400);
  let c = await doc(p, ik('i2'));
  ok(c.qty === '1 bunch' && JSON.stringify(c.also) === '["Grill"]', 'add: the open line takes the amount and the section');
  await other(p, ik('i2'), { qty: '3 bunches' }); await L.settle(p, 300);
  await p.click('.p-toast-btn'); await L.settle(p, 400);
  c = await doc(p, ik('i2'));
  ok(c.qty === '3 bunches' && JSON.stringify(c.also || []) === '[]', 'Add anyway: the other phone\'s 3 bunches stay, Grill comes off (' + JSON.stringify({ qty: c.qty, also: c.also }) + ')');
  ok(p.errors.length === 0, 'ann: no page errors ' + p.errors.join(' | '));
  await p.context().close();

  // Urgent on a past day (a sous chef): config/main gets the stamp, so other phones read that day again
  p = await L.open(b, '#/prep', { who: 'sam', extra, wait: 2500 });
  await p.click('[data-p="day"][data-d="-1"]'); await L.settle(p, 700);
  await L.waitFor(p, () => !!document.querySelector('[data-p="urgent"][data-id="y1"]'));
  await L.tap(p, '[data-p="urgent"][data-id="y1"]');
  await L.waitFor(p, k => !!((window.__fake.dump()[k] || {}).pastEdit || {}).p, CFG).catch(() => {});
  const s = await p.evaluate(() => window.__fake.dump());
  ok(s[ik('y1', yday)].urgent === true && !!((s[CFG] || {}).pastEdit || {}).p, 'past day: Urgent stamps pastEdit.p (' + JSON.stringify((s[CFG] || {}).pastEdit) + ')');
  ok(p.errors.length === 0, 'sam: no page errors ' + p.errors.join(' | '));
  await p.context().close();

  await b.close();
  L.report(R);
})();
