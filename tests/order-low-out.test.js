// Low and Out (5 Nov 2026, round 2 of the work pages redesign, as drawn in B): whoever asks for an item on the order
// list says how urgent it is, Running low or Out now, on the line just added (30 Dec 2026). The line shows Low or Out after the amount,
// Out goes to the top of today's list for the head chef and sous chefs, and a request still not ordered keeps its mark
// when it rolls over. The page shows only these two: anything else stored in need shows nothing.
const L = require('./lib');
const { R, ok } = L.results(), { txt } = L;
const root = 'kitchens/' + L.PIN + '/', today = L.ymd(new Date(L.NOW));
const store = p => p.evaluate(() => window.__fake.dump());
const line = (s, text) => Object.keys(s).filter(k => k.indexOf(root + 'orders/' + today + '/lines/') === 0 && s[k].text === text).map(k => s[k]);
const extra = {};
extra[root + 'orders/' + today + '/lines/lo1'] = { text: 'Bread', qty: '2 loaves', recipes: [], addedBy: 'Ann', addedById: 'ann', addedAt: L.NOW - 3600000, ordered: false, deleted: false };
extra[root + 'orders/' + today + '/lines/lo2'] = { text: 'Butter', qty: '2 kg', need: 'out', recipes: [], addedBy: 'Bo', addedById: 'bo', addedAt: L.NOW - 60000, ordered: false, deleted: false };
extra[root + 'orders/' + today + '/lines/lo3'] = { text: 'Eggs', qty: '', need: '<b>x</b>', recipes: [], addedBy: 'Bo', addedById: 'bo', addedAt: L.NOW - 50000, ordered: false, deleted: false };
const names = p => p.$$eval('.o-main > .nb-rows > .nb-row .nb-t', l => l.map(e => e.firstChild.textContent.trim()));
(async () => {
  const b = await L.start();

  // Ann (staff): marks what she asks for
  let p = await L.open(b, '#/orders', { who: 'ann', extra, wait: 1600 });
  ok(/Out/.test(await txt(p, '.nb-row[data-ln$="/lo2"] .o-need-out') || '') && !(await p.$('.nb-row[data-ln$="/lo3"] .o-need')) && !/<b>|x\b/.test(await txt(p, '.nb-row[data-ln$="/lo3"] .nb-t') || 'x'),
    'the line shows Out after the amount; a value the page does not know shows nothing');
  let n = await names(p);
  ok(n.indexOf('Bread') >= 0 && n.indexOf('Bread') < n.indexOf('Butter'), 'staff: today\'s list stays in the order it was asked, Out not moved (' + n.join(', ') + ')');
  await L.oLog(p);
  ok(!(await p.$('#o-need')) && /Add it first, then say so here/.test(await txt(p, '#o-slot') || ''), 'the add sheet: nothing to mark until something is added');
  await p.fill('#o-text', 'Coconut milk'); await p.press('#o-text', 'Enter'); await L.settle(p, 500);
  ok(/^Coconut milk/.test(await txt(p, '#o-slot .just-n') || '') && await p.$$eval('#o-need [data-p="oneed"]', l => l.map(e => e.textContent + ':' + e.getAttribute('aria-pressed')).join(',')) === 'Running low:false,Out now:false', 'added: its own Running low and Out now, neither picked');
  await p.click('#o-need [data-v="out"]'); await L.settle(p, 300);
  let s = await store(p), m = line(s, 'Coconut milk');
  ok(m.length === 1 && m[0].need === 'out' && m[0].qty === '' && await p.getAttribute('#o-need [data-v="out"]', 'aria-pressed') === 'true', 'Out now saves Coconut milk as Out, with no amount');
  await p.click('#o-need [data-v="out"]'); await L.settle(p, 300);
  ok(line(await store(p), 'Coconut milk')[0].need === '', 'a second tap takes it off');
  await p.click('#o-need [data-v="low"]'); await p.click('#o-need [data-v="out"]'); await L.settle(p, 400);
  ok(line(await store(p), 'Coconut milk')[0].need === 'out', 'Running low then Out now, quickly: the last tap wins');
  await p.fill('#o-text', 'Cream'); await p.press('#o-text', 'Enter'); await L.settle(p, 400);
  ok(/^Cream/.test(await txt(p, '#o-slot .just-n') || '') && await p.getAttribute('#o-need [data-v="out"]', 'aria-pressed') === 'false', 'the next item starts with neither picked');
  await p.click('#o-need [data-v="low"]'); await L.settle(p, 300);
  await p.fill('#o-text', 'Lemons'); await p.press('#o-text', 'Enter'); await L.settle(p, 400);
  s = await store(p);
  ok(line(s, 'Cream')[0].need === 'low' && line(s, 'Coconut milk')[0].need === 'out' && !('need' in line(s, 'Lemons')[0]), 'each mark is on its own item; Lemons has none');
  // an item already on the list is shown, not added again, so it can be marked
  await p.fill('#o-text', 'Bread'); await p.press('#o-text', 'Enter'); await L.settle(p, 400);
  ok(line(await store(p), 'Bread').length === 1 && /^Bread on the list \(Ann\)/.test(await txt(p, '#o-slot .just-n') || '') && !!(await p.$('#o-need')), 'Bread is on the list already: its line comes up, with Low and Out');
  await p.keyboard.press('Escape'); await L.settle(p, 300);
  // after the sheet has closed: the line's own menu
  await p.click('.nb-row[data-ln$="/lo1"] [data-lm="open"]'); await L.settle(p, 200);
  await p.click('#lm-sheet [data-lm="need"][data-v="out"]'); await L.settle(p, 400);
  ok(line(await store(p), 'Bread')[0].need === 'out' && /^Bread: Out now/.test(await txt(p, '.p-toast .p-toast-msg') || ''), 'the line\'s menu marks Bread Out now, and says so');
  await p.locator('.p-toast .p-toast-btn', { hasText: 'Undo' }).first().click(); await L.settle(p, 400);
  ok(line(await store(p), 'Bread')[0].need === '', 'its Undo takes the mark off');
  ok(/Low/.test(await txt(p, '.nb-row:has(.o-need-low)') || '') && /Cream/.test(await txt(p, '.nb-row:has(.o-need-low)') || ''), 'Cream shows Low');
  ok(p.errors.length === 0 && !(await L.overflow(p)), 'staff: no page errors, no sideways scroll ' + p.errors.join(' | '));
  await p.context().close();

  // Sam (sous chef): Out first
  p = await L.open(b, '#/orders', { who: 'sam', extra, wait: 1600 });
  n = await names(p);
  ok(n[0] === 'Butter' && n.indexOf('Bread') > 0, 'chef: Out goes to the top of today\'s list (' + n.join(', ') + ')');
  await p.context().close();

  // a request still not ordered rolls over with its mark
  const yday = L.ymd(new Date(L.NOW - 86400000)), roll = Object.assign({}, extra);
  roll[root + 'orders/' + yday + '/lines/ly1'] = { text: 'Flour', qty: '2 bags', need: 'out', recipes: [], addedBy: 'Ann', addedById: 'ann', addedAt: L.NOW - 90000000, ordered: false, deleted: false };
  p = await L.open(b, '#/orders', { who: 'ann', extra: roll, wait: 2000 });
  const rolled = (await store(p))[root + 'orders/' + today + '/lines/r' + today.replace(/-/g, '') + '-ly1'];
  ok(!!rolled && rolled.rolled === 1 && rolled.need === 'out', 'rollover: Flour, still Out, is on today\'s list with its mark (' + JSON.stringify(rolled && rolled.need) + ')');
  await p.context().close();

  // a tap that is refused, a tap with no signal, and buttons that stay put under a second tap (30 Dec 2026)
  const reg = Object.assign({}, extra), dow = String(new Date(L.NOW).getDay());
  ['Lemons', 'Limes', 'Garlic', 'Chips'].forEach((t, i) => { reg[root + 'ordlearned/' + t.toLowerCase()] = { text: t, uses: 20 - i, dow: { [dow]: 9 - i }, qtys: {} }; });
  reg[root + 'ordlearned/cream'] = { text: 'Cream', uses: 9, dow: {}, qtys: {} };
  p = await L.open(b, '#/orders', { who: 'ann', extra: reg, width: 390, wait: 1600 });
  await L.oLog(p); await L.settle(p, 600);   // the sheet has finished coming up
  const spots = () => p.$$eval('.o-sheet [data-p="oreg"]', l => l.map(e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.width].map(Math.round).join(); }).join(' '));
  const chip = t => p.locator('.o-sheet [data-p="oreg"]', { hasText: t }), at0 = await spots(), box = await chip('Lemons').boundingBox();
  await p.mouse.click(box.x + box.width / 2, box.y + box.height / 2); await p.mouse.click(box.x + box.width / 2, box.y + box.height / 2); await p.mouse.move(5, 5); await L.settle(p, 400);
  s = await store(p);
  ok(line(s, 'Lemons').length === 1 && !line(s, 'Limes').length && !line(s, 'Garlic').length && !line(s, 'Chips').length, 'two quick taps on one spot add Lemons once and nothing else');
  ok(await spots() === at0 && /on the list/.test(await chip('Lemons').textContent()), 'no button moved; Lemons says it is on the list');
  await p.evaluate(() => { window.__fake.deny = /orders/; });
  await p.click('#o-need [data-v="out"]'); await L.settle(p, 600);
  ok(/^Out now not saved\. Lemons is still on the list\. Tap Out now to try again\.$/.test(await txt(p, '#o-slot .o-no') || '') && await p.getAttribute('#o-need [data-v="out"]', 'aria-pressed') === 'false' && await spots() === at0, 'a refused Out now says so by name, is not lit, and moves nothing');
  await p.evaluate(() => { window.__fake.deny = null; });
  await p.click('#o-need [data-v="out"]'); await L.settle(p, 400);
  ok(line(await store(p), 'Lemons')[0].need === 'out' && !(await p.$('#o-slot .o-no')), 'trying again saves it');
  await p.evaluate(() => { window.__fake.deny = /orders/; });
  await p.click('#o-need [data-v="out"]'); await L.settle(p, 600);
  ok(/^Out now not taken off\. Lemons is still marked\./.test(await txt(p, '#o-slot .o-no') || '') && await p.getAttribute('#o-need [data-v="out"]', 'aria-pressed') === 'true', 'taking Out off, refused: it says Lemons is still marked');
  await p.evaluate(() => { window.__fake.deny = null; }); await p.click('#o-need [data-v="out"]'); await L.settle(p, 400);
  // two taps, the first refused: the second is the one that counts, and nothing complains about the first
  await p.evaluate(() => { window.__fake.deny = /orders/; document.querySelector('#o-need [data-v="low"]').click(); window.__fake.deny = null; document.querySelector('#o-need [data-v="out"]').click(); }); await L.settle(p, 700);
  ok(line(await store(p), 'Lemons')[0].need === 'out' && !(await p.$('#o-slot .o-no')) && !/Running low/.test(await txt(p, '.p-toast') || ''), 'Running low refused, then Out now saved: Out stays, and nothing says Running low was not saved');
  // a double tap on a match adds that match only: the usual items come back in its place
  await p.fill('#o-text', 'crea'); await L.settle(p, 200);
  const mb = await p.locator('#o-sugg .chip', { hasText: /^Cream(\u2713|$)/ }).first().boundingBox();
  await p.mouse.dblclick(mb.x + mb.width / 2, mb.y + mb.height / 2, { delay: 40 }); await p.mouse.move(5, 5); await L.settle(p, 700);
  s = await store(p);
  ok(line(s, 'Cream').length === 1 && !line(s, 'Limes').length && !line(s, 'Garlic').length && !line(s, 'Chips').length, 'a double tap on a match adds that match only');
  // typed in full, the match stays a button in the same place
  await p.fill('#o-text', 'garlic'); await L.settle(p, 200);
  ok(/^Garlic/.test(await txt(p, '#o-sugg .chip') || '') && !(await p.isVisible('.o-sheet .w-often')), 'an item typed in full keeps its own button');
  await L.clear(p, '#o-text'); await L.settle(p, 200);
  // ordered already today: a tap asks for it again
  await p.evaluate(k => { const st = window.__fake.dump(), id = Object.keys(st).find(x => x.indexOf(k) === 0 && st[x].text === 'Cream' && !st[x].deleted); window.__fake.write(id, Object.assign({}, st[id], { ordered: true, orderedAt: st[id].addedAt })); }, root + 'orders/' + today + '/lines/'); await L.settle(p, 300);
  await p.fill('#o-text', 'crea'); await L.settle(p, 700); await p.locator('#o-sugg .chip', { hasText: /^Cream(\u2713|$)/ }).first().click(); await L.settle(p, 700);
  ok(line(await store(p), 'Cream').length === 2, 'Cream was ordered this morning: a tap asks for it again');
  await chip('Lemons').click(); await L.settle(p, 300);
  await p.click('#o-slot [data-p="just-undo"]'); await L.settle(p, 400);
  ok(!/on the list/.test(await chip('Lemons').textContent()) && /Undone/.test(await txt(p, '#o-slot') || ''), 'Undo: the button can be tapped again');
  await p.context().setOffline(true); await p.evaluate(() => { window.__fake.mode = 'hold'; });
  await chip('Garlic').click(); await L.settle(p, 3500);
  ok(/not sent/.test(await chip('Garlic').textContent()) && !/\u2713/.test(await chip('Garlic').textContent()) && /not sent yet/.test(await txt(p, '#o-slot') || ''), 'no signal: Garlic says not sent, with no tick (' + await chip('Garlic').textContent() + ')');
  await p.context().setOffline(false); await p.evaluate(() => { window.__fake.mode = 'ok'; window.__fake.release(); });
  await L.waitFor(p, () => [...document.querySelectorAll('.o-sheet [data-p="oreg"]')].some(e => /^Garlic\u2713 on the list$/.test(e.textContent)), null, 8000).catch(() => {});
  ok(/\u2713 on the list/.test(await chip('Garlic').textContent()), 'the signal is back: the tick comes once it is sent');
  ok(p.errors.length === 0 && !(await L.overflow(p)), 'phone: no page errors, no sideways scroll ' + p.errors.join(' | '));
  await p.context().close();

  // a laptop
  p = await L.open(b, '#/orders', { who: 'ann', extra, width: 1280, height: 900, wait: 1600 });
  await L.oLog(p); await p.fill('#o-text', 'Lemons'); await p.press('#o-text', 'Enter'); await L.settle(p, 400);
  ok(await p.evaluate(() => document.querySelectorAll('#o-need [data-p="oneed"]').length === 2 && [...document.querySelectorAll('#o-need [data-p="oneed"]')].every(e => e.getBoundingClientRect().height >= 40)) && !(await L.overflow(p)), '1280 px: the chips are full size, no sideways scroll');
  await p.context().close();

  await b.close();
  L.report(R);
})().catch(e => { console.error(e); process.exit(1); });
