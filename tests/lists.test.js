// Full-size buttons on prep, order and wastage lines, lists that do not jump, and a confirmation for every add and tick (pull request 155).
const L = require('./lib');
const { R, ok } = L.results(), { txt } = L;
const today = L.ymd(new Date());
const fsKey = p => ['kitchens', L.PIN].concat(p).join('/');
const store = page => page.evaluate(() => window.__fake.dump());
const active = page => page.evaluate(() => { const a = document.activeElement; return a ? (a.getAttribute('data-k') || a.className || a.tagName) : ''; });
function past(n) { const d = new Date(); d.setDate(d.getDate() - n); return L.ymd(d); }
(async () => {
  const b = await L.start();
  const learned = {}; learned[fsKey(['learned', 'mise-onions'])] = { text: 'Mise onions', uses: 6, typed: 6, secs: { larder: { name: 'Larder', n: 6 } }, dow: {} };
  let p = await L.open(b, '#/prep', { extra: learned, wait: 1600 });

  const sizes = await p.evaluate(() => { const m = s => [...document.querySelectorAll(s)].map(e => { const r = e.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; }); return { box: m('.nb-row .nb-box'), star: m('.nb-star'), go: m('.nb-go'), x: m('.nb-row .nb-more') }; });
  ok(sizes.box.every(s => s[0] >= 44 && s[1] >= 44), 'phone: tick boxes are 44x44 ' + JSON.stringify(sizes.box[0]));
  ok(sizes.star.every(s => s[0] >= 44 && s[1] >= 44), 'phone: urgent buttons are 44x44 ' + JSON.stringify(sizes.star[0]));
  ok(sizes.go.every(s => s[1] >= 44), 'phone: recipe links are 44 tall ' + JSON.stringify(sizes.go[0]));
  ok(sizes.x.length > 0 && sizes.x.every(s => s[0] >= 44 && s[1] >= 44), 'phone: the line menu (Remove behind ⋯, 22 Oct 2026) is 44x44 ' + JSON.stringify(sizes.x[0]));
  ok(!(await L.overflow(p)), 'phone: no sideways scroll');

  // tick: the line stays in place, struck through, then leaves
  const before = await p.evaluate(() => [...document.querySelectorAll('.nb-row')].map(r => r.id));
  await p.click('#nbr-i5 .nb-box');
  await L.settle(p, 400);
  ok(await p.evaluate(() => { const r = document.querySelector('#nbr-i5'); return r && r.classList.contains('is-done'); }), 'tick: line stays, struck through');
  const mid = await p.evaluate(() => [...document.querySelectorAll('.nb-row')].map(r => r.id));
  ok(JSON.stringify(before) === JSON.stringify(mid), 'tick: no line moved');
  ok(/^Ticked \S.*\s*Undo$/.test((await txt(p, '.p-toast') || '').trim()), 'tick: toast says Ticked and the line, with Undo (' + await txt(p, '.p-toast') + ')');
  await L.settle(p, 3600);
  ok(await p.$('#nbr-i5') === null, 'tick: line leaves after 3.5 seconds');

  // On a phone the cook uses Add a line, then sees the same named receipt after closing the sheet.
  await L.pLog(p);
  const sheet = p.locator('.p-sheet');
  await sheet.getByRole('button', { name: /^Add Mise onions / }).click();
  const receipt = sheet.locator('.just-l').filter({ hasText: 'Mise onions' });
  await receipt.getByRole('button', { name: 'Undo Mise onions' }).waitFor();
  ok(/to Larder/.test(await receipt.innerText()), 'phone: the Quick add receipt names its destination');
  await sheet.locator('[data-p="p-log-close"].sheet-x').click();
  await L.settle(p, 300);
  // since 5 Nov 2026 the slip names the line and where it went (docs/action-feedback.md)
  ok(/^Added Mise onions to Larder\s*Undo/.test((await txt(p, '.p-toast') || '').trim()), 'one tap add: names the line and where it went (' + await txt(p, '.p-toast') + ')');
  await p.click('.p-toast-btn');
  await L.settle(p, 300);
  let s = await store(p);
  const added = Object.keys(s).filter(k => k.indexOf('/days/' + today + '/items/') > 0 && s[k].text === 'Mise onions');
  ok(added.length === 1 && s[added[0]].deleted === true, 'one tap add: Undo takes it off');

  // Enter in Section with no line moves to the line; typed add says Added
  await p.fill('#p-section', 'Larder');
  await p.press('#p-section', 'Enter');
  await L.settle(p, 150);
  ok(await active(p) === 'p-text', 'add box: Enter in Section moves to the line');
  await p.fill('#p-text', 'Pick mint');
  await p.press('#p-text', 'Enter');
  await L.settle(p, 300);
  // in the open sheet the receipt says it, under the box (step 2b, 5 Nov 2026)
  ok((await txt(p, '.p-sheet .just-l:last-child .just-n')) === 'Pick mint to Larder' && !!(await p.$('.p-sheet .just-l:last-child [data-p="just-undo"]')), 'add box: the sheet says Pick mint to Larder, with Undo (' + await txt(p, '.p-sheet .just-r') + ')');
  ok(await p.getAttribute('#p-section', 'enterkeyhint') === 'next' && await p.getAttribute('#p-text', 'enterkeyhint') === 'done', 'add box: keyboard hints set');

  // section tab with everything ticked says so
  await p.click('.nb-tab[data-v="Grill"]');
  await L.settle(p, 200);
  await p.click('#nbr-i3 .nb-box');
  await L.settle(p, 3800);
  ok(/Nothing left to do in Grill/.test(await p.evaluate(() => document.querySelector('.nb-left').innerText)), 'tabs: an empty section says so');
  await p.click('.nb-tab[data-v=""]');
  await L.settle(p, 150);

  // Write a line button on phones
  await p.evaluate(() => window.scrollTo(0, 0));
  await p.click('[data-p="write"]');
  await L.settle(p, 500);
  ok(await active(p) === 'p-text', 'phone: Write a line goes to the add box');

  // recipe picker: Close gives focus back to its button
  await p.click('[data-p="recipe-toggle"]');
  await L.settle(p, 150);
  await p.click('.ux-picker-close');
  await L.settle(p, 150);
  ok(/p-pickbtn/.test(await active(p)), 'picker: Close returns focus to Add from the recipes');
  ok(p.errors.length === 0, 'prep: no page errors ' + p.errors.join(' | '));
  await p.context().close();

  // orders: ticked line keeps its place, toast with Undo; regulars say Tap to add; a line waiting from earlier days has Undo
  const oh = {};
  for (let k = 1; k <= 6; k++) oh[fsKey(['orders', past(k), 'lines', 'h' + k])] = { text: 'Eggs', qty: '15 dozen', recipes: [], addedBy: 'Ann', addedById: 'ann', addedAt: L.NOW - k * 86400000, ordered: true, deleted: false };
  oh[fsKey(['orders', past(1), 'lines', 'old1'])] = { text: 'Cream', qty: '2 L', recipes: [], addedBy: 'Ann', addedById: 'ann', addedAt: L.NOW - 86400000, ordered: false, deleted: false };
  p = await L.open(b, '#/orders', { extra: oh, wait: 1800 });
  const ob = await p.evaluate(() => [...document.querySelectorAll('.o-main .nb-row .nb-t')].map(t => t.firstChild.textContent));
  await p.click('[data-p="otick"][data-id="o1"]');
  await L.settle(p, 400);
  const oa = await p.evaluate(() => [...document.querySelectorAll('.o-main .nb-row .nb-t')].map(t => t.firstChild.textContent));
  ok(JSON.stringify(ob) === JSON.stringify(oa), 'orders: ordered line keeps its place ' + JSON.stringify(oa));
  ok(/^Ordered \S.*\s*Undo$/.test((await txt(p, '.p-toast') || '').trim()), 'orders: tick says Ordered and the line, with Undo (' + await txt(p, '.p-toast') + ')');
  await p.click('.p-toast-btn');
  await L.settle(p, 300);
  s = await store(p);
  ok(s[fsKey(['orders', today, 'lines', 'o1'])].ordered === false, 'orders: Undo takes the tick back');
  // the regulars and their one tap are in the Add a line sheet (3 Nov 2026, work pages redesign A)
  await L.oLog(p);
  ok(/Tap to add/.test(await p.evaluate(() => (document.querySelector('.w-often .nb-ql') || {}).textContent || '')), 'orders: regulars say Tap to add');
  await p.click('[data-p="oreg"]');
  await L.settle(p, 300);
  ok(/\S/.test(await txt(p, '.o-sheet .just-l:last-child .just-n') || '') && !!(await p.$('.o-sheet .just-l:last-child [data-p="just-undo"]')), 'orders: one tap regular is named in the sheet, with Undo (' + await txt(p, '.o-sheet .just-r') + ')');
  await p.keyboard.press('Escape'); await L.settle(p, 300);
  // Waiting from earlier days (one list, 3 Nov 2026): yesterday's Cream rolled over; its tick says Ordered, with Undo
  const cid = 'r' + today.replace(/-/g, '') + '-old1';
  await L.waitFor(p, id => !!document.querySelector('.o-main [data-p="otick"][data-id="' + id + '"]'), cid, 6000);
  await p.click('.o-main [data-p="otick"][data-id="' + cid + '"]');
  await L.settle(p, 400);
  ok(/^Ordered \S.*\s*Undo$/.test((await txt(p, '.p-toast') || '').trim()), 'orders: a line waiting from earlier days ticks with Ordered and Undo (' + await txt(p, '.p-toast') + ')');
  await p.click('.p-toast-btn');
  await L.settle(p, 400);
  s = await store(p);
  ok(s[fsKey(['orders', today, 'lines', cid])].ordered === false, 'orders: and Undo takes it back');
  ok(p.errors.length === 0, 'orders: no page errors ' + p.errors.join(' | '));
  await p.context().close();

  // wastage: the box to fix gets the cursor; reason sheet keeps Tab inside
  p = await L.open(b, '#/waste', { wait: 1500, touch: true });
  await L.wLog(p);
  await p.click('.w-add .nb-addbtn');
  await L.settle(p, 150);
  ok(await active(p) === 'w-text', 'waste: no item, cursor goes to What was wasted');
  await p.fill('#w-text', 'Rice');
  await p.click('.w-add .nb-addbtn');
  await L.settle(p, 150);
  ok(await active(p) === 'w-amt', 'waste: no amount, cursor goes to Amount');
  await p.fill('#w-amt', '2');
  await p.click('.w-add .nb-addbtn');
  await L.settle(p, 150);
  // 3 Nov 2026: the reasons are chips in the Log waste sheet
  ok(/w-rchip/.test(await active(p)), 'waste: no reason, focus goes to the first reason chip');
  for (let k = 0; k < 30; k++) await p.keyboard.press('Tab');
  ok(await p.evaluate(() => !!document.activeElement.closest('.w-sheet')), 'waste: Tab stays inside the Log waste sheet');
  await p.click('[data-p="wreason"][data-v="excess"]');
  await L.settle(p, 150);
  await p.click('.w-add .nb-addbtn');
  await L.settle(p, 300);
  ok(await active(p) === 'w-text', 'waste: after Log it the cursor is back on What was wasted');
  await p.context().close();

  // PIN screens: the button says where the tap goes (Home on the first PIN of the day); mismatch empties the second box
  const nopin = {}; nopin[fsKey(['pinset', 'bo'])] = undefined; nopin[fsKey(['staffpins', 'bo'])] = undefined;
  p = await L.open(b, '#/orders', { who: 'bo', noTok: true, extra: nopin, wait: 1500 });
  await p.type('#pf1', '4444');
  await p.type('#pf2', '5555');
  await L.settle(p, 400);
  ok(/do not match/.test(await txt(p, '.p-err') || '') && await p.inputValue('#pf2') === '' && await active(p) === 'pf2', 'PIN: mismatch empties Type it again and puts the cursor there');
  await p.context().close();
  p = await L.open(b, '#/orders', { who: 'ann', noTok: true, wait: 1500 });
  ok(/Open Home/.test(await txt(p, '.p-card button[type="submit"]') || ''), 'PIN: the first PIN of the day names Home (' + await txt(p, '.p-card button[type="submit"]') + ')');
  const nl = await p.evaluate(() => { const r = document.querySelector('[data-p="who-change"]').getBoundingClientRect(); return r.height; });
  ok(nl >= 44, 'PIN: Not me / Not you are 44 tall');
  await p.context().close();
  p = await L.open(b, '#/drinks', { who: 'ann', noTok: true, wait: 1500 });
  ok(/Open Home/.test(await txt(p, '.p-card button[type="submit"]') || ''), 'PIN: the drinks run also names Home on the first PIN of the day (' + await txt(p, '.p-card button[type="submit"]') + ')');
  await p.context().close();

  const mins = {}; mins[fsKey(['minutes', 'm1'])] = { no: 1, v: 1, status: 'published', date: today, start: '14:00', loc: 'Kitchen', chair: 'sam', taker: 'sam', att: [{ id: 'ann', st: 'present' }, { id: 'sam', st: 'present' }, { id: 'bo', st: 'apology' }], guests: '', decisions: 'Fryer oil every Monday', menu: '', safety: '', dates: '', other: '', acts: [], next: '', pubAt: L.NOW, removed: false, at: 1, upd: 1, by: 'sam' };
  // minutes to sign come up in the sheet at the start of the shift (23 Oct 2026), not as a second bell in the top bar
  p = await L.open(b, '#/', { who: 'ann', extra: mins, wait: 1800, board: true });
  ok(await p.$('.wtop a[href="#/minutes"]') === null, 'minutes: no minutes button in the top bar');
  await L.waitFor(p, () => !!document.querySelector('.nt .nt-a')).catch(() => {});   // read from Firestore: wait for it, not the page
  ok(/Kitchen meeting/.test(await txt(p, '.nt .nt-a') || '') && await txt(p, '#nt-h') === 'Minutes to sign', 'minutes: the start of shift sheet lists them');
  ok(await txt(p, '.wall-mn') === '', 'minutes: no landing row while they are not late');
  await p.click('.nt .nt-a');
  await L.settle(p, 800);
  ok(await p.evaluate(() => location.hash) === '#/minutes' && await p.$('.nt') === null, 'minutes: Read and sign in the sheet opens the minutes');
  await p.click('.mn-signbtn');
  await L.settle(p, 600);
  s = await store(p);
  ok(!!s[fsKey(['minutes', 'm1', 'signs', '1_ann'])], 'minutes: one tap on Sign signs the minutes');
  await p.evaluate(() => { location.hash = '#/'; });
  await L.settle(p, 600);
  ok(await txt(p, '.wall-mn') === '' && !(await p.evaluate(() => document.querySelector('.nbell').classList.contains('has-new'))), 'minutes: no row and no dot on the bell once signed');
  ok(p.errors.length === 0, 'minutes: no page errors ' + p.errors.join(' | '));
  await p.context().close();

  // admin: people tick boxes are full-size
  p = await L.open(b, '#/admin', { admin: true, wait: 1800 });
  await L.adminTab(p, 'people');
  await L.settle(p, 200);
  await L.openPerson(p, 1);
  const cl = await p.evaluate(() => { const r = document.querySelector('#pp-editor .pp-tk').getBoundingClientRect(); return [r.width, r.height]; });
  ok(cl[0] >= 44 && cl[1] >= 44, 'admin: permission tick boxes are 44x44 ' + JSON.stringify(cl));
  await L.openPerson(p, 0);
  await p.click('#pp-editor .pp-tk >> nth=2');   // Sam's Remove
  await L.settle(p, 100);
  ok(await p.evaluate(() => window.LK_PREP.state.draft.people[0].del === false), 'admin: tapping the cell toggles the box');
  await p.context().close();

  await b.close();
  L.report(R);
})().catch(e => { console.error(e); console.log(R.join('\n')); process.exit(1); });
