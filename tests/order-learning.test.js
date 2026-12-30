// The order list learns what is ordered. Chefs see older requests in the flat list with their source dates.
// Staff keep every request in the plain list, without showing how long it has waited.
const L = require('./lib');
const { R, ok } = L.results(), { txt } = L;
const today = L.ymd(new Date(L.NOW));
const back = n => L.ymd(new Date(L.NOW - n * 86400000));
const dow = String(new Date(L.NOW).getDay());
const fsKey = p => ['kitchens', L.PIN].concat(p).join('/');
const store = page => page.evaluate(() => window.__fake.dump());
(async () => {
  const b = await L.start();
  let p, s;
  const extra = {};
  const dw = {}; dw[dow] = 4;
  extra[fsKey(['ordlearned', 'paper-towels'])] = { text: 'Paper towels', uses: 9, dow: {}, qtys: { '6-rolls': { q: '6 rolls', n: 5 } } };
  extra[fsKey(['ordlearned', 'lemons'])] = { text: 'Lemons', uses: 12, dow: dw, qtys: { '2-kg': { q: '2 kg', n: 6 } } };
  extra[fsKey(['ordlearned', 'cream'])] = { text: 'Cream', uses: 5, dow: {}, qtys: { '2-l': { q: '2 L', n: 2 }, '4-l': { q: '4 L', n: 2 }, '1-l': { q: '1 L', n: 1 } } };
  extra[fsKey(['ordlearned', 'old-thing'])] = { text: 'Old thing', uses: 20, dow: dw, qtys: {}, hidden: true };
  extra[fsKey(['orders', back(20), 'lines', 's1'])] = { text: 'Saffron', qty: '1 g', recipes: [], addedBy: 'Ann', addedById: 'ann', addedAt: L.NOW - 20 * 86400000, ordered: true, deleted: false };

  // suggestions and usual amounts from what was learned
  p = await L.open(b, '#/orders', { who: 'ann', wait: 1800, extra });
  await L.oLog(p);   // the regulars are in the Add a line sheet (3 Nov 2026)
  ok(/Lemons/.test(await txt(p, '.w-often')) && !/2 kg/.test(await txt(p, '.w-often')), 'regulars: an item learned on this weekday is suggested, with no amount');
  ok(!/Old thing/.test(await txt(p, '.w-often')), 'regulars: a hidden learned item is not suggested');
  await p.click('#o-text');
  await p.keyboard.type('pap');
  await L.settle(p, 200);
  ok(/Paper towels/.test(await txt(p, '#o-sugg')) && !/6 rolls/.test(await txt(p, '#o-sugg')) && !(await p.isVisible('.w-often')), 'typing: a learned item is suggested, in the place of the usual items');
  await L.clear(p, '#o-text');
  await p.click('#o-text');
  await p.keyboard.type('Paper towels');
  await L.settle(p, 200);
  await p.press('#o-text', 'Enter');
  await L.settle(p, 400);
  // the server learns at night: the phone writes nothing to what was learned, but its own suggestions already know
  await p.fill('#o-text', 'Star anise');
  await p.press('#o-text', 'Enter');
  await L.settle(p, 400);
  const lw = await p.evaluate(() => window.__fake.writes.filter(w => w.some(o => /\/(ordlearned|learned|learnlog)\//.test(o.path))).length);
  ok(lw === 0, 'adding lines writes nothing to what was learned (the server does it at night)');
  ok(await p.evaluate(() => { const e = (window.LK_PREP.state.ordLearned || []).find(x => x.id === 'paper-towels'); return e && e.uses === 10 && e.qtys['6-rolls'].n === 5; }), 'this phone keeps its own copy in step for suggestions');
  // a match is added in one tap, with no amount, and Undo takes it off (30 Dec 2026: the head chef decides how much)
  await p.click('#o-text'); await p.keyboard.type('Crea'); await L.settle(p, 200);
  await p.locator('#o-sugg [data-p="osugg"]', { hasText: /^Cream/ }).first().click(); await L.settle(p, 400);
  const cream = Object.entries(await store(p)).filter(([k, v]) => k.indexOf(fsKey(['orders', today, 'lines'])) === 0 && v.text === 'Cream');
  ok(cream.length === 1 && cream[0][1].qty === '' && !cream[0][1].deleted, 'a match: one tap adds Cream, with no amount');
  // the add sheet is open, so its receipt says it, with Undo (step 2b, 5 Nov 2026)
  ok(await p.inputValue('#o-text') === '' && /^Cream\b/.test(await txt(p, '.o-sheet .just-l:last-child .just-n') || '') && !!(await p.$('.o-sheet .just-l:last-child [data-p="just-undo"]')), 'a match: the box empties and the sheet names Cream, with Undo');
  await p.click('.o-sheet .just-l:last-child [data-p="just-undo"]'); await L.settle(p, 400);
  ok(!!cream[0] && ((await store(p))[cream[0][0]] || {}).deleted === true, 'a match: Undo takes Cream off again');
  ok(p.errors.length === 0, 'learning: no page errors ' + p.errors.join(' | '));
  await p.context().close();

  // no catch-up on the phone any more: past days are learned by the server
  p = await L.open(b, '#/orders', { wait: 1500, extra });
  await L.settle(p, 10000);
  const bw = await p.evaluate(() => window.__fake.writes.filter(w => w.some(o => /\/(ordlearned|learned|learnlog)\//.test(o.path))).length);
  ok(bw === 0, 'background: the phone does not learn past days (' + bw + ' writes)');
  ok(p.errors.length === 0, 'background: no page errors ' + p.errors.join(' | '));
  await p.context().close();

  // Older chef requests remain in the flat list, oldest first, with their source date and author.
  const od = Object.assign({}, extra);
  od[fsKey(['orders', today, 'lines', 'r1'])] = { text: 'Vanilla pods', qty: '10', recipes: [], addedBy: 'Rolled over', addedById: '', addedAt: L.NOW - 3600000, ordered: false, deleted: false, rolled: 5, root: 'v1', from: 'v0', rolledFrom: back(1), since: back(5), origBy: 'Ann' };
  od[fsKey(['orders', today, 'lines', 'r2'])] = { text: 'Rice paper', qty: '', recipes: [], addedBy: 'Rolled over', addedById: '', addedAt: L.NOW - 3600000, ordered: false, deleted: false, rolled: 2, root: 'x1', from: 'x0', rolledFrom: back(1), since: back(2), origBy: 'Ann' };
  p = await L.open(b, '#/orders', { wait: 1500, extra: od });
  await L.waitFor(p, () => !!document.querySelector('.o-main [data-ln$="/r1"] .nb-roll'), null, 10000);
  ok(!(await p.$('#o-overdue')) && !(await p.$('.o-wait')), 'chefs see one flat request list instead of separate overdue and waiting blocks');
  const older = await p.evaluate(() => ['r1', 'r2'].map(id => {
    const row = document.querySelector('.o-main [data-ln$="/' + id + '"]'), badge = row && row.querySelector('.nb-roll');
    return { text: row?.textContent || '', since: badge?.textContent || '', shown: !!badge && badge.getClientRects().length > 0 };
  }));
  const days = await p.evaluate(dates => dates.map(day => 'Since ' + new Date(day + 'T00:00:00+10:00').toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Australia/Brisbane' })), [back(5), back(2)]);
  ok(older[0].text.includes('Vanilla pods') && older[1].text.includes('Rice paper') && older.every((row, i) => row.shown && row.since === days[i] && row.text.includes('from Ann')), 'each older request retains its visible original date and author (' + older.map(row => row.since).join(', ') + ')');
  const position = await p.$$eval('.o-main .nb-row', rows => rows.map(row => row.dataset.ln.split('/').pop()));
  ok(position.indexOf('r1') >= 0 && position.indexOf('r1') < position.indexOf('r2'), 'the older five-day request appears before the two-day request');
  ok(await p.$('.o-nudge') === null && await p.$('[data-p="onudge-show"]') === null, 'overdue: no separate Still not ordered card');
  ok(!(await L.overflow(p)), 'overdue: no sideways scroll at 390 px');
  ok(p.errors.length === 0, 'overdue: no page errors ' + p.errors.join(' | '));
  await p.context().close();
  p = await L.open(b, '#/orders', { who: 'ann', wait: 1500, extra: od });
  const staffOlder = await p.$$eval('.o-main .nb-row', rows => rows.map(row => ({ id: row.dataset.ln.split('/').pop(), text: row.textContent })));
  ok(['r1', 'r2'].every(id => staffOlder.filter(row => row.id === id).length === 1) && staffOlder.some(row => row.id === 'r1' && /Vanilla pods\s+10/.test(row.text) && /from Ann/.test(row.text)), 'staff: the five-day and two-day requests remain exactly once with their amount and author');
  ok(!(await p.$('#o-overdue, .o-wait, .o-main .nb-roll')) && !/Since |days ago|Waiting from earlier|Waiting more than/.test(await txt(p, '.o-main')), 'staff: no waiting age is rendered for even the oldest request');
  s = await store(p);
  ok(s[fsKey(['orders', today, 'lines', 'r1'])].since === back(5) && s[fsKey(['orders', today, 'lines', 'r1'])].rolled === 5 && s[fsKey(['orders', today, 'lines', 'r2'])].since === back(2), 'staff: hiding age leaves stored rollover provenance intact for chefs');
  ok(p.errors.length === 0, 'overdue, staff: no page errors ' + p.errors.join(' | '));
  await p.context().close();

  await b.close();
  L.report(R);
})();
