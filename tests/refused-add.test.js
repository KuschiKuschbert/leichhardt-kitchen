// A line the server refused is never shown as added (#1211, 23 Dec 2026). The open sheet's "Added just now" loses that
// line and its Undo, the words go back in the box, and what was added before it keeps its receipt. A line still waiting
// for signal is not a refusal: it stays until the server answers. Prep, Orders, Wastage and Transfers share the receipt.
const L = require('./lib');
const { R, ok } = L.results(), { txt } = L;
const BAD = () => /Not saved/.test((document.querySelector('.p-toast-bad') || {}).textContent || '');
const receipt = p => p.evaluate(() => [...document.querySelectorAll('.just-r .just-l')].map(l => l.querySelector('.just-n').textContent.trim() + (l.querySelector('[data-p="just-undo"]') ? ' [Undo]' : '')));
const saved = (p, text) => p.evaluate(t => Object.entries(window.__fake.dump()).filter(([k, v]) => !/\/(?:learned|transferOpen)\//.test(k) && v && v.text === t && !v.deleted).length, text);
const deny = (p, pattern) => p.evaluate(s => { window.__fake.deny = s ? new RegExp(s) : null; }, pattern || '');
const undos = p => p.evaluate(() => [...document.querySelectorAll('.p-toasts button')].map(b => b.textContent.trim()).filter(t => /^Undo/.test(t)));
const add = async (p, text) => { await p.fill('#p-text', text); await p.press('#p-text', 'Enter'); };
const refused = async p => { await L.waitFor(p, BAD); await L.settle(p, 300); };

(async () => {
  const b = await L.start();
  try {
    // Prep: one line saved, the next refused
    let p = await L.open(b, '#/prep', { who: 'sam', width: 390, wait: 1500 });
    await L.pLog(p);
    await p.fill('#p-section', 'Sauce'); await add(p, 'Slice tomatoes'); await L.settle(p, 300);
    await deny(p, '/items/');
    await p.fill('#p-section', 'Sauce'); await p.fill('#p-qty', '2 kg'); await add(p, 'Pick mint');
    await refused(p);
    ok(!(await saved(p, 'Pick mint')), 'prep: the refused line is not on the server');
    ok(JSON.stringify(await receipt(p)) === '["Slice tomatoes to Sauce [Undo]"]', 'prep: its receipt and Undo go, the line saved before keeps both ' + JSON.stringify(await receipt(p)));
    ok(await p.inputValue('#p-text') === 'Pick mint' && await p.inputValue('#p-qty') === '2 kg', 'prep: the words and the amount are back in their boxes');
    ok(/Your text is still in the box/.test(await txt(p, '.p-toast-bad') || ''), 'prep: the slip says so (' + await txt(p, '.p-toast-bad') + ')');
    await p.click('.p-toast-bad .p-toast-btn'); await L.settle(p, 200);
    ok((await receipt(p)).length === 1, 'prep: after OK the refused line is still not listed as added');
    // refused again, then saved: one line, one receipt
    await p.press('#p-text', 'Enter'); await refused(p);
    ok((await receipt(p)).length === 1 && await p.inputValue('#p-text') === 'Pick mint', 'prep: a second refusal reads the same');
    await deny(p);
    await p.press('#p-text', 'Enter'); await L.settle(p, 500);
    ok(await saved(p, 'Pick mint') === 1 && JSON.stringify(await receipt(p)) === '["Slice tomatoes to Sauce [Undo]","Pick mint to Sauce [Undo]"]', 'prep: the retry adds one line and one receipt ' + JSON.stringify(await receipt(p)));
    await L.tap(p, '.p-sheet [data-p="just-undo"][aria-label^="Undo Slice tomatoes"]'); await L.settle(p, 300);
    ok(!(await saved(p, 'Slice tomatoes')) && await saved(p, 'Pick mint') === 1, 'prep: the earlier line\'s Undo still takes back that line only');
    ok(!p.errors.length, 'prep: no page errors ' + p.errors.join(' | '));
    await p.context().close();

    // no signal is not a refusal
    p = await L.open(b, '#/prep', { who: 'sam', width: 390, wait: 1500 });
    await L.pLog(p);
    await p.evaluate(() => { window.__fake.mode = 'hold'; });
    await p.fill('#p-section', 'Sauce'); await add(p, 'Reduce stock');
    await L.waitFor(p, () => LK_PREP.unsent());
    await p.clock.runFor(30000); await L.settle(p, 200);
    ok(JSON.stringify(await receipt(p)) === '["Reduce stock to Sauce [Undo]"]' && !(await p.$('.p-toast-bad')) && await p.evaluate(() => LK_PREP.unsent()), 'waiting: 30 seconds with no answer keeps the receipt, its Undo and the unsent count ' + JSON.stringify(await receipt(p)));
    await p.evaluate(() => { window.__fake.mode = 'ok'; window.__fake.release(); });
    await L.waitFor(p, () => !LK_PREP.unsent()); await L.settle(p, 300);
    ok((await receipt(p)).length === 1 && await saved(p, 'Reduce stock') === 1, 'waiting: once the signal is back the receipt stands');
    // the same wait, then the server says no
    await p.evaluate(() => { window.__fake.mode = 'hold'; });
    await p.fill('#p-section', 'Sauce'); await add(p, 'Blanch beans');
    await L.waitFor(p, () => LK_PREP.unsent());
    ok((await receipt(p)).length === 2, 'waiting: the second line is listed while it waits');
    // the cook has started the next line by the time the answer comes
    await p.fill('#p-text', 'Peel garlic');
    await p.evaluate(() => { window.__fake.mode = 'ok'; window.__fake.failHeld('permission-denied'); });
    await refused(p);
    ok(JSON.stringify(await receipt(p)) === '["Reduce stock to Sauce [Undo]"]', 'late refusal: only that line leaves the receipt ' + JSON.stringify(await receipt(p)));
    ok(await p.inputValue('#p-text') === 'Peel garlic' && /Blanch beans/.test(await txt(p, '.p-toast-bad') || '') && !/still in the box/.test(await txt(p, '.p-toast-bad') || ''), 'late refusal: the line being typed is left alone, and the slip names the one not saved (' + await txt(p, '.p-toast-bad') + ')');
    ok(!p.errors.length, 'waiting: no page errors ' + p.errors.join(' | '));
    await p.context().close();

    // the answer comes after Close: the slip and the older Undo above it
    p = await L.open(b, '#/prep', { who: 'sam', width: 390, wait: 1500 });
    await L.pLog(p);
    await p.fill('#p-section', 'Sauce'); await add(p, 'Slice tomatoes'); await L.settle(p, 300);
    await p.evaluate(() => { window.__fake.mode = 'hold'; });
    await p.fill('#p-section', 'Sauce'); await add(p, 'Pick mint'); await L.waitFor(p, () => LK_PREP.unsent());
    await L.tap(p, '.p-sheet .sheet-x[data-p="p-log-close"]'); await L.settle(p, 300);
    ok(/^Added Pick mint/.test(await txt(p, '.p-toast[data-toast="new"] .p-toast-msg') || ''), 'closed: the slip names the line still waiting');
    await p.evaluate(() => { window.__fake.mode = 'ok'; window.__fake.failHeld('permission-denied'); });
    await refused(p);
    ok(!(await undos(p)).length, 'closed: no Undo is left for a line that was not saved ' + JSON.stringify(await undos(p)));
    ok(!(await p.evaluate(() => [...document.querySelectorAll('.lk-stamp.is-new')].some(e => /Pick mint/.test((e.closest('.nb-row') || {}).textContent || '')))), 'closed: the refused line wears no New stamp');
    await p.context().close();

    // two one-tap adds with no sheet open: the older one is refused, so its chip goes and the newer one keeps its Undo
    const learned = {};
    [['Make aioli', 'Sauce', 5], ['Mise onions', 'Larder', 6]].forEach(([text, sec, n]) => { learned[['kitchens', L.PIN, 'learned', text.toLowerCase().replace(' ', '-')].join('/')] = { text, uses: n, typed: n, secs: { [sec.toLowerCase()]: { name: sec, n } }, dow: {} }; });
    p = await L.open(b, '#/prep', { who: 'sam', width: 1280, height: 900, extra: learned, wait: 1600 });
    const quick = (p, t) => p.locator('.nb-right [data-p="quick"]', { hasText: t }).click();
    await p.evaluate(() => { window.__fake.mode = 'hold'; });
    await quick(p, 'Make aioli'); await L.waitFor(p, () => LK_PREP.unsent());
    await p.evaluate(() => { window.__fake.mode = 'ok'; });
    await quick(p, 'Mise onions'); await L.settle(p, 300);
    ok(JSON.stringify(await undos(p)) === '["Undo","Undo added Make aioli to Sauce"]', 'quick adds: both offer Undo while the first waits ' + JSON.stringify(await undos(p)));
    await p.evaluate(() => window.__fake.failHeld('permission-denied'));
    await refused(p);
    ok(JSON.stringify(await undos(p)) === '["Undo added Mise onions to Larder"]', 'quick adds: only the refused one loses its Undo ' + JSON.stringify(await undos(p)));
    ok(/^Not saved: Make aioli\. Ask the head chef\./.test(await txt(p, '.p-toast-bad') || ''), 'quick adds: the slip names the refused one (' + await txt(p, '.p-toast-bad') + ')');
    await p.locator('.p-toast-old button').click(); await L.settle(p, 400);
    ok(!(await saved(p, 'Mise onions')), 'quick adds: the kept Undo still works');
    ok(!p.errors.length, 'quick adds: no page errors ' + p.errors.join(' | '));
    await p.context().close();

    // Orders, Wastage and Transfers keep the same receipt
    p = await L.open(b, '#/orders', { who: 'sam', width: 390, wait: 1500 });
    await L.oLog(p);
    await p.fill('#o-text', 'Butter'); await p.press('#o-text', 'Enter'); await L.settle(p, 300);
    await deny(p, '/(?:lines|orders)/');
    await p.fill('#o-text', 'Saffron'); await p.press('#o-text', 'Enter'); await refused(p);
    let rc = await receipt(p);
    ok(rc.length === 1 && /^Butter/.test(rc[0]) && await p.inputValue('#o-text') === 'Saffron' && !(await saved(p, 'Saffron')), 'orders: the same ' + JSON.stringify(rc));
    await deny(p); await p.press('#o-text', 'Enter'); await L.settle(p, 500);
    ok(await saved(p, 'Saffron') === 1 && (await receipt(p)).length === 2, 'orders: the retry adds one line');
    await p.context().close();

    p = await L.open(b, '#/waste', { who: 'ann', width: 390, wait: 1500 });
    await L.wLog(p);
    await deny(p, '/waste/');
    await p.fill('#w-text', 'Bread'); await p.fill('#w-amt', '2');
    await p.evaluate(() => document.querySelector('[data-p="wreason"]').click()); await L.settle(p, 150);
    await p.evaluate(() => document.querySelector('.w-sheet form [type="submit"]').click()); await refused(p);
    ok(!(await receipt(p)).length && await p.inputValue('#w-text') === 'Bread' && await p.inputValue('#w-amt') === '2', 'wastage: the same, for staff ' + JSON.stringify(await receipt(p)));
    await deny(p); await p.evaluate(() => document.querySelector('.w-sheet form [type="submit"]').click()); await L.settle(p, 500);
    ok(await saved(p, 'Bread') === 1 && (await receipt(p)).length === 1, 'wastage: the retry logs one entry');
    await p.context().close();

    p = await L.open(b, '#/transfers', { who: 'sam', width: 390, wait: 1500 });
    await L.xLog(p);
    await deny(p, '/transfers/');
    await p.fill('#tr-venue', 'Riviera'); await p.fill('#tr-person', 'Tom'); await p.fill('#tr-text', 'Cream'); await p.fill('#tr-amt', '2');
    await p.evaluate(() => document.querySelector('.tr-sheet form [type="submit"]').click()); await refused(p);
    ok(!(await receipt(p)).length && await p.inputValue('#tr-text') === 'Cream', 'transfers: the same ' + JSON.stringify(await receipt(p)));
    await deny(p); await p.evaluate(() => document.querySelector('.tr-sheet form [type="submit"]').click()); await L.settle(p, 500);
    ok(await saved(p, 'Cream') === 1 && (await receipt(p)).length === 1, 'transfers: the retry logs one transfer');
    ok(!p.errors.length, 'transfers: no page errors ' + p.errors.join(' | '));
    await p.context().close();
  } finally {
    await b.close();
  }
  L.report(R);
})().catch(e => { console.log(R.join('\n')); console.error(e); process.exit(1); });
