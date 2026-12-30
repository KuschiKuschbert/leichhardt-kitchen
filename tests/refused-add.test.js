// A line the server refused is never shown as added (#1211, 23 Dec 2026). The open sheet's "Added just now" loses that
// line and its Undo, the words go back in the box, and what was added before it keeps its receipt. A line still waiting
// for signal is not a refusal: it stays until the server answers. Prep, Orders, Wastage and Transfers share the receipt.
const L = require('./lib');
const { R, ok } = L.results(), { txt } = L;
const BAD = () => /Not saved|may not be saved/.test((document.querySelector('.p-toast-bad') || {}).textContent || '');
const receipt = p => p.evaluate(() => [...document.querySelectorAll('.just-r .just-l')].map(l => l.querySelector('.just-n').textContent.trim() + (l.querySelector('[data-p="just-undo"]') ? ' [Undo]' : '')));
const saved = (p, text) => p.evaluate(t => Object.entries(window.__fake.dump()).filter(([k, v]) => !/\/(?:learned|transferOpen)\//.test(k) && v && v.text === t && !v.deleted).length, text);
const deny = (p, pattern) => p.evaluate(s => { window.__fake.deny = s ? new RegExp(s) : null; }, pattern || '');
const undos = p => p.evaluate(() => [...document.querySelectorAll('.p-toasts button')].map(b => b.textContent.trim()).filter(t => /^Undo/.test(t)));
const add = async (p, text) => { await p.fill('#p-text', text); await p.press('#p-text', 'Enter'); };
// the server says no to what is still waiting: failHeld() alone leaves the rows in the stand-in's store
const refuseHeld = (p, text) => p.evaluate(t => {
  const all = window.__fake.dump(); window.__fake.mode = 'ok';
  Object.keys(all).filter(k => /\/(?:items|lines)\//.test(k) && all[k].text === t).forEach(k => window.__fake.write(k, null));
  window.__fake.failHeld('permission-denied');
}, text);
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
    await refuseHeld(p, 'Blanch beans');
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
    await refuseHeld(p, 'Pick mint');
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
    await refuseHeld(p, 'Make aioli');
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
    ok(await saved(p, 'Saffron') === 1 && /^Saffron/.test((await receipt(p))[0]), 'orders: the retry adds one line, and the sheet names it');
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

    // one pick-up, two items, one refused: only that one goes back in the form, the saved one keeps the receipt and Undo
    for (const bad of ['Flour', 'Cream']) {
      const good = bad === 'Flour' ? 'Cream' : 'Flour';
      p = await L.open(b, '#/transfers', { who: 'sam', width: 390, wait: 1500 });
      await L.xLog(p);
      await p.fill('#tr-venue', 'Riviera'); await p.fill('#tr-person', 'Tom'); await p.fill('#tr-text', 'Cream'); await p.fill('#tr-amt', '2');
      await p.evaluate(() => document.querySelector('.tr-sheet [data-p="tr-bk-add"]').click()); await L.settle(p, 200);
      await p.fill('#tr-text', 'Flour'); await p.fill('#tr-amt', '5');
      await p.evaluate(t => { window.__n = 0; const at = t === 'Cream' ? 1 : 2; window.__fake.deny = { test: k => /\/transfers\//.test(k) && ++window.__n === at }; }, bad);
      await p.evaluate(() => document.querySelector('.tr-sheet form [type="submit"]').click()); await refused(p);
      rc = await receipt(p);
      ok(await saved(p, good) === 1 && !(await saved(p, bad)) && rc.length === 1 && rc[0].indexOf(good + ' ') === 0 && /\[Undo\]$/.test(rc[0]), 'pick-up, ' + bad + ' refused: ' + good + ' keeps the receipt and its Undo ' + JSON.stringify(rc));
      const form = await p.evaluate(() => ({ basket: [...document.querySelectorAll('.tr-basket li')].map(x => x.textContent.trim()), text: document.querySelector('#tr-text').value, venue: document.querySelector('#tr-venue').value }));
      ok((bad === 'Flour' ? form.text === 'Flour' && !form.basket.length : !form.text && form.basket.length === 1 && /Cream/.test(form.basket[0])) && form.venue === 'Riviera', 'pick-up, ' + bad + ' refused: only it is back in the form ' + JSON.stringify(form));
      ok(new RegExp('^Not saved: ' + bad + '\\.').test(await txt(p, '.p-toast-bad') || ''), 'pick-up: the slip names ' + bad + ' (' + await txt(p, '.p-toast-bad') + ')');
      await deny(p); await p.evaluate(() => document.querySelector('.tr-sheet form [type="submit"]').click()); await L.settle(p, 500);
      ok(await saved(p, 'Cream') === 1 && await saved(p, 'Flour') === 1 && (await receipt(p)).length === 2, 'pick-up, ' + bad + ' refused: the retry logs each item once ' + JSON.stringify(await receipt(p)));
      await p.evaluate(t => [...document.querySelectorAll('.just-r .just-l')].filter(l => l.textContent.indexOf(t) >= 0).forEach(l => { const u = l.querySelector('[data-p="just-undo"]'); if (u) u.click(); }), good); await L.settle(p, 400);
      ok(!(await saved(p, good)) && await saved(p, bad) === 1, 'pick-up, ' + bad + ' refused: the kept Undo takes back ' + good + ' only');
      ok(!p.errors.length, 'pick-up: no page errors ' + p.errors.join(' | '));
      await p.context().close();
    }

    // the answer is lost on the way. The entry landed: its receipt and Undo stay, and nobody is told to log it again
    const waste = async p => { await p.fill('#w-text', 'Bread'); await p.fill('#w-amt', '2'); await p.evaluate(() => document.querySelector('[data-p="wreason"]').click()); await L.settle(p, 150); await p.evaluate(() => document.querySelector('.w-sheet form [type="submit"]').click()); };
    p = await L.open(b, '#/waste', { who: 'sam', width: 390, wait: 1500 });
    await L.wLog(p); await p.evaluate(() => { window.__fake.lose = /\/waste\//; }); await waste(p); await L.settle(p, 800);
    ok(await saved(p, 'Bread') === 1 && /^\["Bread.*\[Undo\]"\]$/.test(JSON.stringify(await receipt(p))) && !(await p.$('.p-toast-bad')) && await p.inputValue('#w-text') === '', 'lost answer, saved: the receipt stands and the form stays empty ' + JSON.stringify([await receipt(p), await txt(p, '.p-toast-bad')]));
    await p.context().close();
    // it did not land: refused like any other. Nobody can tell: the slip says so
    for (const there of [true, false]) {
      p = await L.open(b, '#/waste', { who: 'sam', width: 390, wait: 1500 });
      await L.wLog(p); await p.evaluate(() => { window.__fake.mode = 'hold'; }); await waste(p); await L.waitFor(p, () => LK_PREP.unsent());
      await p.evaluate(look => { const all = window.__fake.dump(); Object.keys(all).filter(k => /\/waste\//.test(k) && all[k].text === 'Bread').forEach(k => window.__fake.write(k, null)); window.__fake.mode = 'ok'; if (!look) window.__fake.failReads = /\/waste\//; window.__fake.failHeld('unavailable'); }, there);
      await refused(p);
      const say = await txt(p, '.p-toast-bad .p-toast-msg') || '';
      // one that may be there stays out of the boxes, so a tap on Log it never counts it twice
      ok(!(await receipt(p)).length && await p.inputValue('#w-text') === (there ? 'Bread' : '') && (there ? /^Not saved: Bread\. Check the connection/ : /^Bread may not be saved\. Check the list before you add it again\.$/).test(say), 'lost answer, ' + (there ? 'not on the server' : 'nobody can tell') + ': ' + say);
      await p.context().close();
    }

    // the next line's amount is typed before its name, on each page
    p = await L.open(b, '#/prep', { who: 'sam', width: 390, wait: 1500 });
    await L.pLog(p);
    await p.evaluate(() => { window.__fake.mode = 'hold'; });
    await p.fill('#p-qty', '2 kg'); await add(p, 'Pick mint'); await L.waitFor(p, () => LK_PREP.unsent());
    await p.fill('#p-qty', '5 kg'); await refuseHeld(p, 'Pick mint'); await refused(p);
    ok(await p.inputValue('#p-qty') === '5 kg' && await p.inputValue('#p-text') === '' && /^Not saved: Pick mint\. Ask the head chef\./.test(await txt(p, '.p-toast-bad') || '') && !/Your text/.test(await txt(p, '.p-toast-bad') || ''), 'next amount typed: it stays, and the slip names the refused line (' + await txt(p, '.p-toast-bad') + ')');
    await p.context().close();

    // the sheet closed, or another page open, by the time the answer comes: the slip names the line and says where it is
    for (const away of [false, true]) {
      p = await L.open(b, '#/prep', { who: 'sam', width: 390, wait: 1500 });
      await L.pLog(p);
      await p.evaluate(() => { window.__fake.mode = 'hold'; });
      await add(p, 'Pick mint'); await L.waitFor(p, () => LK_PREP.unsent());
      await L.tap(p, '.p-sheet .sheet-x[data-p="p-log-close"]'); await L.settle(p, 300);
      if (away) { await p.evaluate(() => { location.hash = '#/recipes'; }); await L.settle(p, 400); }
      await refuseHeld(p, 'Pick mint'); await refused(p);
      ok(/^Not saved: Pick mint\. Ask the head chef\. Your text is kept in the add box on the prep list\./.test(await txt(p, '.p-toast-bad') || ''), (away ? 'on Recipes' : 'sheet closed') + ': the slip says which line and where it is (' + await txt(p, '.p-toast-bad') + ')');
      if (away) { await p.evaluate(() => { location.hash = '#/prep'; }); await L.settle(p, 500); }
      await L.pLog(p); ok(await p.inputValue('#p-text') === 'Pick mint', (away ? 'on Recipes' : 'sheet closed') + ': the words are there');
      await p.context().close();
    }

    // a screen that locks meanwhile keeps the answer for the same person: it says nothing until their PIN, then says so.
    // when: the save itself still waits, or the look for a lost answer is under way
    const lock = async p => { await p.evaluate(() => LK_PREP.nightLock()); await L.waitFor(p, () => LK_PREP.state.privacyLocked); await p.evaluate(() => { LK_PREP.state.toast = ''; }); };
    const unlock = async p => { const n = p.locator('.p-name[data-id="sam"]'); if (await n.count() && await n.first().isVisible()) await n.first().click(); await p.locator('#pf1').fill('1111'); await L.waitFor(p, () => LK_PREP.privateAccess(), null, 8000); };
    const lost = p => p.evaluate(() => { const all = window.__fake.dump(); Object.keys(all).filter(k => /\/items\//.test(k) && all[k].text === 'Pick mint').forEach(k => window.__fake.write(k, null)); window.__fake.mode = 'ok'; window.__fake.failHeld('unavailable'); });
    for (const when of ['save', 'look']) {
      p = await L.open(b, '#/prep', { who: 'sam', deviceMode: 'shared', width: 390, wait: 1500 });
      await L.pLog(p);
      // the look hangs until __look() lets it answer, and a lock cancels it, as the page's own reads are
      if (when === 'look') await p.evaluate(async () => { const fb = await LK_PREP.book().ready(), real = fb.fs.getDocFromServer; fb.fs.getDocFromServer = ref => { fb.fs.getDocFromServer = real; window.__looking = 1; return new Promise((ok, no) => { window.__look = () => no({ code: 'cancelled' }); }); }; });
      await p.evaluate(() => { window.__fake.mode = 'hold'; });
      await add(p, 'Pick mint'); await L.waitFor(p, () => LK_PREP.unsent());
      if (when === 'look') {
        await lost(p); await L.waitFor(p, () => window.__looking); await L.settle(p, 200);
        ok(await p.evaluate(() => LK_PREP.unsent() && LK_PREP.unsaved() && !LK_PREP.signOut(true)), 'lost answer, still looking: the line is unsent work, so Sign out and a reload wait');
      }
      await lock(p);
      if (when === 'look') await p.evaluate(() => window.__look()); else await lost(p);
      await L.settle(p, 400);
      ok(!/saved/.test(await p.evaluate(() => LK_PREP.state.toast || '')) && await p.evaluate(() => LK_PREP.unsent()), 'locked before the ' + when + ' answered: nothing is said on the lock screen, and the line is still held');
      await unlock(p); await refused(p);
      ok(/^Not saved: Pick mint\./.test(await txt(p, '.p-toast-bad') || '') && !(await p.evaluate(() => LK_PREP.unsent())), 'locked before the ' + when + ' answered: after the PIN the slip names the line (' + await txt(p, '.p-toast-bad') + ')');
      await L.pLog(p).catch(() => {}); ok(await p.inputValue('#p-text') === 'Pick mint' && !(await saved(p, 'Pick mint')), 'locked before the ' + when + ' answered: the words are back in the box');
      ok(!p.errors.length, 'locked before the ' + when + ' answered: no page errors ' + p.errors.join(' | '));
      await p.context().close();
    }

    // the look for a lost answer can be held here: __hang() keeps the next one, __look(there) answers it
    const hang = p => p.evaluate(async () => { const fb = await LK_PREP.book().ready(), real = fb.fs.getDocFromServer; window.__looking = 0; fb.fs.getDocFromServer = () => { fb.fs.getDocFromServer = real; window.__looking = 1; return new Promise((ok, no) => { window.__look = there => there === null ? no({ code: 'permission-denied' }) : ok({ exists: () => there }); }); }; });
    const lostLook = async p => { await hang(p); await p.evaluate(() => { window.__fake.mode = 'hold'; }); await add(p, 'Pick mint'); await L.waitFor(p, () => LK_PREP.unsent()); await lost(p); await L.waitFor(p, () => window.__looking); await L.settle(p, 200); };
    const says = p => p.evaluate(() => [...document.querySelectorAll('.p-toasts')].map(x => x.textContent).join(' '));
    // Sam's line is let go on the lock screen (Not me twice): Ann never reads it, whatever the look had found by then
    for (const when of ['still looking', 'found missing', 'said before the lock']) {
      p = await L.open(b, '#/prep', { who: 'sam', deviceMode: 'shared', width: 390, wait: 1500 });
      await L.pLog(p); await lostLook(p);
      if (when === 'said before the lock') { await p.evaluate(() => window.__look(false)); await refused(p); ok(/Pick mint/.test(await says(p)), 'handover, ' + when + ': Sam reads the slip'); }
      await p.evaluate(() => LK_PREP.nightLock()); await L.waitFor(p, () => LK_PREP.state.privacyLocked);
      if (when === 'found missing') await p.evaluate(() => window.__look(false));
      await L.settle(p, 300);
      ok(!/Pick mint/.test(await says(p)), 'handover, ' + when + ': the lock screen does not name the line');
      const me = p.locator('[data-p="who-change"]').first();
      if (!(await me.count())) await p.locator('.p-name[data-id="sam"]').click().catch(() => {});
      await me.waitFor(); await me.click(); await L.settle(p, 200);
      if (await p.locator('[data-p="who-change"]').count()) await p.locator('[data-p="who-change"]').first().click();
      await p.locator('.p-name[data-id="ann"]').waitFor();
      ok(!/Pick mint/.test(await says(p)), 'handover, ' + when + ': let go, the line is not named for the next person (' + await says(p) + ')');
      await p.locator('.p-name[data-id="ann"]').click(); await p.locator('#pf1').fill('2222'); await L.waitFor(p, () => LK_PREP.privateAccess(), null, 8000); await L.settle(p, 400);
      ok(await p.evaluate(() => LK_PREP.state.who === 'ann' && !LK_PREP.state.text) && !/Pick mint/.test(await says(p)), 'handover, ' + when + ': Ann reads nothing of Sam\'s line (' + await says(p) + ')');
      ok(!p.errors.length, 'handover, ' + when + ': no page errors ' + p.errors.join(' | '));
      await p.context().close();
    }

    // Sam is taken off the list while the book still looks: the lock screen never says the line was sent
    for (const there of [null, false]) {
      p = await L.open(b, '#/prep', { who: 'sam', deviceMode: 'shared', width: 390, wait: 1500 });
      await L.pLog(p); await lostLook(p);
      await p.evaluate(() => { const k = 'kitchens/' + LK_PREP.state.pin + '/config/main', v = window.__fake.dump()[k]; window.__fake.write(k, Object.assign({}, v, { staffIds: v.staffIds.filter(id => id !== 'sam'), people: v.people.map(x => x.id === 'sam' ? Object.assign({}, x, { active: false }) : x) })); });
      await L.waitFor(p, () => !LK_PREP.privateAccess()); await p.evaluate(t => window.__look(t), there); await L.settle(p, 500);
      const notice = await p.evaluate(() => LK_PREP.state.workNotice || '');
      ok(/may not be saved|was not saved/.test(notice) && !/was sent/.test(notice) && !/Pick mint/.test(await says(p)) && await p.evaluate(() => LK_PREP.state.text) === 'Pick mint', 'access taken away while it looks: the lock says it may not be saved and keeps the words (' + notice + ')');
      await p.context().close();
    }

    // one pick-up, both answers lost: Cream is there but cannot be checked, Flour is not there. The slip tells them apart
    const one = async (p, a) => {
      await p.fill('#tr-venue', 'Riviera'); await p.fill('#tr-person', 'Tom'); await p.fill('#tr-text', a); await p.fill('#tr-amt', '2');
      await p.evaluate(() => document.querySelector('.tr-sheet form [type="submit"]').click());
    };
    const pick = async (p, a, c) => {
      await p.fill('#tr-venue', 'Riviera'); await p.fill('#tr-person', 'Tom'); await p.fill('#tr-text', a); await p.fill('#tr-amt', '2');
      await p.evaluate(() => document.querySelector('.tr-sheet [data-p="tr-bk-add"]').click()); await L.settle(p, 200);
      await p.fill('#tr-text', c); await p.fill('#tr-amt', '5'); await p.evaluate(() => document.querySelector('.tr-sheet form [type="submit"]').click()); await L.settle(p, 300);
    };
    const drop = (p, text) => p.evaluate(t => { const all = window.__fake.dump(); Object.keys(all).filter(k => all[k] && (all[k].text === t || all[k].record && all[k].record.text === t)).forEach(k => window.__fake.write(k, null)); }, text);
    for (const first of ['Cream', 'Flour']) {
      p = await L.open(b, '#/transfers', { who: 'sam', width: 390, wait: 1500 });
      await L.xLog(p); await p.evaluate(() => { window.__fake.mode = 'hold'; });
      await pick(p, first, first === 'Cream' ? 'Flour' : 'Cream'); await L.waitFor(p, () => LK_PREP.unsent());
      const cream = await p.evaluate(() => Object.entries(window.__fake.dump()).filter(([k, v]) => /\/transfers\//.test(k) && v.text === 'Cream').map(([k]) => k.split('/').pop())[0]);
      await drop(p, 'Flour');
      await p.evaluate(id => { window.__fake.mode = 'ok'; window.__fake.failReads = new RegExp(id); window.__fake.failHeld('unavailable'); }, cream);
      await refused(p);
      const said = await says(p);
      ok(/Not saved: Flour\./.test(said) && /Cream may not be saved\. Check the list before you add it again\./.test(said) && !/Not saved: [^.]*Cream/.test(said), 'pick-up, ' + first + ' first: Flour is not saved, Cream may not be (' + said + ')');
      // one tap on Log would log both, and Cream is there: only Flour goes back in the form (Codex's review)
      ok(/Flour is still in the box\./.test(said), 'pick-up, ' + first + ' first: the slip says only Flour is still in the box');
      await p.evaluate(() => { window.__fake.failReads = null; document.querySelector('.tr-sheet form [type="submit"]').click(); }); await L.settle(p, 500);
      ok(await saved(p, 'Flour') === 1 && await saved(p, 'Cream') === 1, 'pick-up, ' + first + ' first: the retry logs Flour once and Cream is not logged twice (' + await saved(p, 'Flour') + ', ' + await saved(p, 'Cream') + ')');
      await p.context().close();
    }

    // the first item is back in the form, the cook drops it and writes the next pick-up: the second answer leaves that alone
    // logged: the cook logs Flour again instead, before the second answer: the slip is about Cream alone
    // same: Flour stays in the form and the same venue is typed again
    for (const how of ['dropped', 'logged', 'same']) {
    const logged = how === 'logged', same = how === 'same';
    p = await L.open(b, '#/transfers', { who: 'sam', width: 390, wait: 1500 });
    await L.xLog(p);
    await p.evaluate(async () => { const fb = await LK_PREP.book().ready(), real = fb.fs.getDocFromServer; window.__looks = {}; fb.fs.getDocFromServer = ref => { const at = Array.isArray(ref.path) ? ref.path.join('/') : ref.path; return !/\/transfers\//.test(at) ? real(ref) : new Promise(ok => { window.__looks[ref.id] = () => ok({ exists: () => false }); }); }; window.__fake.mode = 'hold'; });
    await pick(p, 'Flour', 'Cream'); await L.waitFor(p, () => LK_PREP.unsent());
    const two = await p.evaluate(() => Object.fromEntries(Object.entries(window.__fake.dump()).filter(([k, v]) => /\/transfers\//.test(k) && /^(Flour|Cream)$/.test(v.text)).map(([k, v]) => [v.text, k.split('/').pop()])));
    await drop(p, 'Flour'); await drop(p, 'Cream');
    await p.evaluate(() => { window.__fake.mode = 'ok'; window.__fake.failHeld('unavailable'); }); await L.waitFor(p, () => Object.keys(window.__looks).length === 2);
    await p.evaluate(id => window.__looks[id](), two.Flour); await L.waitFor(p, () => !!document.querySelector('.tr-sheet [data-p="tr-bk-del"]'));
    if (logged) { await p.evaluate(() => document.querySelector('.tr-sheet form [type="submit"]').click()); await L.waitFor(p, () => Object.values(window.__fake.dump()).some(v => v && v.text === 'Flour')); await L.settle(p, 300); }
    else if (same) { await p.fill('#tr-venue', ''); await p.locator('#tr-venue').pressSequentially('Riviera'); }
    else await p.evaluate(() => document.querySelector('.tr-sheet [data-p="tr-bk-del"]').click());
    if (!same) { await p.fill('#tr-text', 'Butter'); await p.fill('#tr-amt', '3'); }
    await p.evaluate(id => window.__looks[id](), two.Cream); await L.waitFor(p, () => /Cream/.test((document.querySelector('.p-toast-bad') || {}).textContent || '')); await L.settle(p, 300);
    if (same) { ok(await p.locator('.tr-sheet [data-p="tr-bk-del"]').count() === 1 && await p.inputValue('#tr-text') === '', 'pick-up, answers apart, the same venue typed again: Cream stays out of the form (' + await says(p) + ')'); await p.context().close(); continue; }
    ok(!(await p.locator('.tr-sheet [data-p="tr-bk-del"]').count()) && await p.inputValue('#tr-text') === 'Butter' && !/in the box/.test(await txt(p, '.p-toast-bad')), 'pick-up, answers apart' + (logged ? ', the first logged again' : '') + ': the next pick-up holds only what the cook wrote (' + await says(p) + ')');
    ok(/^Not saved: Cream\./.test(await txt(p, '.p-toast-bad') || '') === logged && await saved(p, 'Flour') === (logged ? 1 : 0), 'pick-up, answers apart: the slip ' + (logged ? 'no longer names Flour, which is saved now' : 'names both') + ' (' + await txt(p, '.p-toast-bad') + ')');
    await p.context().close();
    }

    // a slip that names a line is its cook's: a locked screen and a PIN screen show neither the refusal nor Added and Undo
    p = await L.open(b, '#/prep', { who: 'sam', deviceMode: 'shared', width: 390, wait: 1500 });
    await L.pLog(p); await p.evaluate(() => { window.__fake.mode = 'hold'; });
    await add(p, 'Pick mint'); await L.waitFor(p, () => LK_PREP.unsent());
    await p.evaluate(() => { document.querySelector('.p-sheet .sheet-x[data-p="p-log-close"]').click(); location.hash = '#/recipes'; }); await L.settle(p, 400);
    await refuseHeld(p, 'Pick mint'); await refused(p);
    await p.evaluate(() => LK_PREP.nightLock()); await L.waitFor(p, () => LK_PREP.state.privacyLocked); await L.settle(p, 300);
    ok(!/Pick mint/.test(await says(p) + await txt(p, '#lk-live')), 'refused on Recipes, then locked: the lock screen does not name the line (' + await says(p) + ')');
    await unlock(p); await L.settle(p, 700);
    ok(/^Not saved: Pick mint\./.test(await txt(p, '.p-toast-bad') || ''), 'refused on Recipes, then locked: the slip is back after Sam\'s PIN (' + await says(p) + ')');
    await p.context().close();

    // quick: locked before the slip is read out
    for (const quick of [false, true]) {
    p = await L.open(b, '#/prep', { who: 'sam', deviceMode: 'shared', width: 390, wait: 1500 });
    await L.pLog(p); await p.evaluate(() => { window.__fake.mode = 'hold'; });
    await add(p, 'Pick mint'); await L.waitFor(p, () => LK_PREP.unsent());
    if (quick) await p.evaluate(() => { document.querySelector('.p-sheet .sheet-x[data-p="p-log-close"]').click(); LK_PREP.nightLock(); });
    else {
      await p.evaluate(() => document.querySelector('.p-sheet .sheet-x[data-p="p-log-close"]').click()); await L.settle(p, 200);
      ok(/Pick mint/.test(await says(p)), 'added, then locked: the slip was up before the lock');
      await p.evaluate(() => LK_PREP.nightLock());
    }
    await L.waitFor(p, () => LK_PREP.state.privacyLocked);
    await refuseHeld(p, 'Pick mint'); await L.settle(p, 400);
    ok(!/Pick mint/.test(await says(p) + await txt(p, '#lk-live')) && !(await undos(p)).length, 'added, then locked ' + (quick ? 'at once ' : '') + 'and refused: no Added and no Undo on the lock screen (' + await says(p) + ')');
    await p.context().close();
    }

    p = await L.open(b, '#/prep', { who: 'ann', deviceMode: 'shared', width: 390, wait: 1500 });
    await L.pLog(p); await p.evaluate(() => { window.__fake.mode = 'deny'; });
    await add(p, 'Pick mint'); await L.waitFor(p, () => !!document.querySelector('#pf1')); await L.settle(p, 300);
    ok(/^Not saved: sign in again with your PIN\. Your text is kept\./.test(await txt(p, '.p-toast-bad') || '') && !/Pick mint/.test(await says(p) + await txt(p, '#lk-live')), 'stale PIN: the PIN screen says to sign in again and does not name the line (' + await says(p) + ')');
    await p.context().close();

    // the same person's PIN: the slip names the line now
    // (Ann's PIN check was refused too, so she signs in again)
    p = await L.open(b, '#/prep', { who: 'ann', deviceMode: 'shared', width: 390, wait: 1500 });
    await L.pLog(p); await p.evaluate(() => { window.__fake.mode = 'deny'; });
    await add(p, 'Pick mint'); await L.waitFor(p, () => !!document.querySelector('#pf1')); await L.settle(p, 200);
    await p.evaluate(() => { window.__fake.mode = 'ok'; }); await p.locator('#pf1').fill('2222'); await L.waitFor(p, () => LK_PREP.privateAccess(), null, 8000); await L.settle(p, 700);
    ok(/^Not saved: Pick mint\./.test(await txt(p, '.p-toast-bad') || '') && !/[Ss]ign in again/.test(await says(p)), 'stale PIN, then the PIN: the slip names the line and no longer asks for the PIN (' + await says(p) + ')');
    await p.context().close();

    // signed out from another tab: neither the slip nor the words read out stay for the next person
    for (const bad of [true, false]) {
      p = await L.open(b, '#/prep', { who: 'sam', deviceMode: 'shared', width: 390, wait: 1500 });
      await L.pLog(p); if (bad) await deny(p, '/items/');
      await add(p, 'Pick mint'); if (bad) await refused(p); else await p.evaluate(() => document.querySelector('.p-sheet .sheet-x[data-p="p-log-close"]').click()); await L.settle(p, 200);
      ok(/Pick mint/.test(await says(p)), 'signed out elsewhere, ' + (bad ? 'refused' : 'added') + ': Sam read the slip');
      await p.evaluate(() => window.dispatchEvent(new StorageEvent('storage', { key: 'lk.prep.who', newValue: null }))); await L.waitFor(p, () => !LK_PREP.privateAccess()); await L.settle(p, 250);
      ok(!/Pick mint/.test(await says(p) + await txt(p, '#lk-live')), 'signed out elsewhere, ' + (bad ? 'refused' : 'added') + ': the line is gone from the slip and the read-out (' + await says(p) + '|' + await txt(p, '#lk-live') + ')');
      await p.context().close();
    }

    // two lines refused together while the next is being written: the slip names both
    p = await L.open(b, '#/prep', { who: 'sam', width: 390, wait: 1500 });
    await L.pLog(p); await p.evaluate(() => { window.__fake.mode = 'hold'; });
    await add(p, 'Pick mint'); await add(p, 'Grate ginger'); await p.fill('#p-text', 'Slice leeks'); await L.waitFor(p, () => LK_PREP.unsent());
    await drop(p, 'Pick mint'); await refuseHeld(p, 'Grate ginger'); await refused(p);
    ok(/^Not saved: Pick mint, Grate ginger\. Ask the head chef\./.test(await txt(p, '.p-toast-bad') || '') && await p.inputValue('#p-text') === 'Slice leeks', 'two refused together: the slip names both, and the next line stays (' + await txt(p, '.p-toast-bad') + ')');
    // one of them added again: the slip is about the other only, then about nothing
    await add(p, 'Pick mint'); await L.settle(p, 300);
    ok(/^Not saved: Grate ginger\./.test(await txt(p, '.p-toast-bad') || '') && await saved(p, 'Pick mint') === 1, 'one added again: the slip names the other only (' + await txt(p, '.p-toast-bad') + ')');
    await add(p, 'Grate ginger'); await L.settle(p, 300);
    ok(!(await p.locator('.p-toast-bad').count()) && await saved(p, 'Grate ginger') === 1, 'both added again: no Not saved slip beside their receipts (' + await says(p) + ')');
    await p.context().close();

    // five refused together: the slip names every one and shows all its words (it was cut off after three lines)
    p = await L.open(b, '#/prep', { who: 'sam', width: 390, wait: 1500 });
    await L.pLog(p); await p.evaluate(() => { window.__fake.mode = 'hold'; });
    const five = ['Pick mint', 'Grate ginger', 'Slice leeks', 'Toast almonds', 'Zest lemons'];
    for (const t of five) await add(p, t);
    await p.fill('#p-text', 'Peel garlic'); await L.waitFor(p, () => LK_PREP.unsent());
    for (const t of five.slice(1)) await drop(p, t);
    await refuseHeld(p, 'Pick mint'); await refused(p);
    const all5 = await p.evaluate(() => { const m = document.querySelector('.p-toast-bad .p-toast-msg'), t = document.querySelector('.p-toast-bad').getBoundingClientRect(); return { text: m.textContent, whole: m.scrollHeight <= m.clientHeight + 1, on: t.top >= 0 && t.bottom <= innerHeight }; });
    ok(five.every(t => all5.text.includes(t)) && all5.whole && all5.on, 'five refused together: every line is named and the whole slip can be read (' + JSON.stringify(all5) + ')');
    await p.context().close();

    // the same item to another venue is another transfer: logging it leaves the refused one on the slip
    p = await L.open(b, '#/transfers', { who: 'sam', width: 390, wait: 1500 });
    await L.xLog(p); await p.evaluate(() => { window.__fake.mode = 'hold'; });
    const one1 = async (venue, amt) => { await p.fill('#tr-venue', venue); await p.fill('#tr-person', 'Tom'); await p.fill('#tr-text', 'Cream'); await p.fill('#tr-amt', amt); };
    const log1 = () => p.evaluate(() => document.querySelector('.tr-sheet form [type="submit"]').click());
    await one1('Riviera', '2'); await log1(); await L.waitFor(p, () => LK_PREP.unsent());
    await one1('Strand', '4'); await drop(p, 'Cream'); await p.evaluate(() => { window.__fake.mode = 'ok'; window.__fake.failHeld('permission-denied'); }); await refused(p);
    await log1(); await L.waitFor(p, () => !LK_PREP.unsent()); await L.settle(p, 300);
    ok(/^Not saved: Cream\./.test(await txt(p, '.p-toast-bad') || '') && await saved(p, 'Cream') === 1, 'same item, another venue: logging it leaves the refusal of the first on the slip (' + await says(p) + ')');
    await one1('Riviera', '2'); await log1(); await L.waitFor(p, () => !LK_PREP.unsent()); await L.settle(p, 300);
    ok(!(await p.locator('.p-toast-bad').count()) && await saved(p, 'Cream') === 2, 'same item, another venue: the refused one logged again takes the slip away (' + await says(p) + ')');
    await p.context().close();

    // two refused with a PIN that no longer counts: after the PIN and one retry, the slip is about the other, not the PIN
    p = await L.open(b, '#/prep', { who: 'ann', deviceMode: 'shared', width: 390, wait: 1500 });
    await L.pLog(p); await p.evaluate(() => { window.__fake.mode = 'hold'; });
    await add(p, 'Pick mint'); await add(p, 'Grate ginger'); await p.fill('#p-text', 'Peel garlic'); await L.waitFor(p, () => LK_PREP.unsent());
    await drop(p, 'Pick mint'); await drop(p, 'Grate ginger'); await p.evaluate(() => { window.__fake.mode = 'deny'; window.__fake.failHeld('permission-denied'); });
    await L.waitFor(p, () => !!document.querySelector('#pf1')); await L.settle(p, 300);
    await p.evaluate(() => { window.__fake.mode = 'ok'; }); await p.locator('#pf1').fill('2222'); await L.waitFor(p, () => LK_PREP.privateAccess(), null, 8000); await L.settle(p, 700);
    ok(/^Not saved: Pick mint, Grate ginger\./.test(await txt(p, '.p-toast-bad') || ''), 'stale PIN, two lines: after the PIN the slip names both (' + await says(p) + ')');
    if (!(await p.locator('#p-text').count())) await L.pLog(p);
    await add(p, 'Pick mint'); await L.settle(p, 400);
    ok(/^Not saved: Grate ginger\./.test(await txt(p, '.p-toast-bad') || '') && !/PIN/.test(await says(p)), 'stale PIN, two lines: one added again, the slip names the other and no PIN check (' + await says(p) + ')');
    await p.context().close();

    // the signal band: a lost answer whose line is there is sent; the next line refused takes All sent away
    p = await L.open(b, '#/prep', { who: 'sam', width: 390, wait: 1500 });
    const band = () => p.evaluate(() => (document.querySelector('.p-sync.is-on') || {}).textContent || '');
    await L.pLog(p); await p.evaluate(() => { window.__fake.mode = 'hold'; });
    await add(p, 'Pick mint'); await L.waitFor(p, () => LK_PREP.unsent()); await p.clock.runFor(4000);
    await L.waitFor(p, () => /Not sent yet/.test((document.querySelector('.p-sync.is-on') || {}).textContent || ''));
    await p.evaluate(() => { window.__fake.mode = 'ok'; window.__fake.failHeld('unavailable'); }); await L.waitFor(p, () => !LK_PREP.unsent()); await L.settle(p, 200);
    ok(/All sent/.test(await band()) && await saved(p, 'Pick mint') === 1 && !(await p.locator('.p-toast-bad').count()), 'signal band, lost answer and the line is there: All sent (' + await band() + ')');
    await deny(p, '/items/'); await add(p, 'Grate ginger'); await refused(p);
    ok(!/All sent/.test(await band()), 'signal band: a refusal takes an All sent still up away (' + await band() + ')');
    await p.context().close();

    // the signal band: All sent is only for a wait that ended with everything saved
    for (const good of [false, true]) {
      p = await L.open(b, '#/prep', { who: 'sam', width: 390, wait: 1500 });
      await L.pLog(p); await p.evaluate(() => { window.__fake.mode = 'hold'; });
      await add(p, 'Pick mint'); await L.waitFor(p, () => LK_PREP.unsent()); await p.clock.runFor(4000);
      await L.waitFor(p, () => /Not sent yet/.test((document.querySelector('.p-sync.is-on') || {}).textContent || ''));
      if (good) { await p.evaluate(() => { window.__fake.mode = 'ok'; window.__fake.release(); }); await L.waitFor(p, () => !LK_PREP.unsent()); } else { await refuseHeld(p, 'Pick mint'); await refused(p); }
      await L.settle(p, 200);
      const said = await p.evaluate(() => (document.querySelector('.p-sync.is-on') || {}).textContent || '');
      ok(/All sent/.test(said) === good, 'signal band, ' + (good ? 'saved: All sent' : 'refused: it goes without All sent') + ' (' + said + ')');
      await p.context().close();
    }

    // the same venue typed again is typing too
    p = await L.open(b, '#/transfers', { who: 'sam', width: 390, wait: 1500 });
    await L.xLog(p); await p.evaluate(() => { window.__fake.mode = 'hold'; });
    await p.fill('#tr-venue', 'Riviera'); await p.fill('#tr-person', 'Tom'); await p.fill('#tr-text', 'Cream'); await p.fill('#tr-amt', '2');
    await p.evaluate(() => document.querySelector('.tr-sheet form [type="submit"]').click()); await L.waitFor(p, () => LK_PREP.unsent());
    await p.fill('#tr-venue', ''); await p.locator('#tr-venue').pressSequentially('Riviera');
    await refuseHeld(p, 'Cream'); await refused(p);
    ok(await p.inputValue('#tr-text') === '' && await p.inputValue('#tr-venue') === 'Riviera', 'transfers: the same venue typed again is the next pick-up too');
    await p.context().close();

    // two pick-ups that read the same: the older one losing an item never touches the newer one's Undo
    p = await L.open(b, '#/transfers', { who: 'sam', width: 390, wait: 1500 });
    await L.xLog(p); await p.evaluate(() => { window.__fake.mode = 'hold'; });
    await pick(p, 'Cream', 'Flour'); await L.waitFor(p, () => LK_PREP.unsent());
    await p.evaluate(() => { window.__fake.mode = 'ok'; }); await pick(p, 'Butter', 'Sugar');
    await p.evaluate(() => document.querySelector('.tr-sheet .sheet-x').click()); await L.settle(p, 300);
    ok(/Logged: Riviera took 2 items/.test(await says(p)), 'two pick-ups: closing the sheet puts the newer one on the slip (' + await says(p) + ')');
    await drop(p, 'Flour'); await p.evaluate(() => window.__fake.failHeld('unavailable')); await refused(p);
    const chip = await txt(p, '.p-toast-old button') || '';
    ok(/2 items/.test(chip) && !/Cream/.test(chip), 'two pick-ups: the chip still names the newer one (' + chip + ')');
    await p.locator('.p-toast-old button').click(); await L.settle(p, 500);
    ok(!(await saved(p, 'Butter')) && !(await saved(p, 'Sugar')) && await saved(p, 'Cream') === 1, 'two pick-ups: its Undo takes back Butter and Sugar, and Cream stays');
    await p.context().close();

    // a venue typed for the next pick-up is being written, even one the book knows; the same venue tapped is not
    const known = { [['kitchens', L.PIN, 'transfers', L.ymd(new Date(L.NOW)), 'lines', 'known'].join('/')]: { dir: 'out', venue: 'Other venue', person: 'Jo', text: 'Salt', amount: 1, unit: 'kg', note: '', addedBy: 'Sam', addedById: 'sam', addedAt: L.NOW - 3600000, deleted: false, by: 'sam' } };
    for (const typed of [true, false]) {
      p = await L.open(b, '#/transfers', { who: 'sam', width: 390, wait: 1500, extra: known });
      await L.xLog(p); await p.evaluate(() => { window.__fake.mode = 'hold'; });
      await p.fill('#tr-venue', 'Riviera'); await p.fill('#tr-person', 'Tom'); await p.fill('#tr-text', 'Cream'); await p.fill('#tr-amt', '2');
      await p.evaluate(() => document.querySelector('.tr-sheet form [type="submit"]').click()); await L.waitFor(p, () => LK_PREP.unsent());
      if (typed) await p.fill('#tr-venue', 'Other venue'); else await p.evaluate(() => document.querySelector('.tr-sheet [data-p="tr-vpick"][data-v="Other venue"]').click());
      await refuseHeld(p, 'Cream'); await refused(p);
      ok(await p.inputValue('#tr-venue') === (typed ? 'Other venue' : 'Riviera') && await p.inputValue('#tr-text') === (typed ? '' : 'Cream'), 'transfers: a venue ' + (typed ? 'typed meanwhile stays' : 'tapped meanwhile does not lose the refused item'));
      await p.context().close();
    }

    // a name half typed and then picked from the chips is a chip tapped too
    p = await L.open(b, '#/transfers', { who: 'sam', width: 390, wait: 1500, extra: known });
    await L.xLog(p); await p.evaluate(() => { window.__fake.mode = 'hold'; });
    await p.fill('#tr-venue', 'Other venue'); await p.fill('#tr-person', 'Tom'); await p.fill('#tr-text', 'Cream'); await p.fill('#tr-amt', '2');
    await p.evaluate(() => document.querySelector('.tr-sheet form [type="submit"]').click()); await L.waitFor(p, () => LK_PREP.unsent());
    await p.fill('#tr-person', 'J'); await p.evaluate(() => document.querySelector('.tr-sheet [data-p="tr-ppick"][data-v="Jo"]').click());
    await refuseHeld(p, 'Cream'); await refused(p);
    ok(await p.inputValue('#tr-person') === 'Tom' && await p.inputValue('#tr-text') === 'Cream', 'transfers: a name typed and then picked from the chips does not lose the refused item');
    await p.context().close();

    // a chip tapped for the next pick-up is not a pick-up being written: the refused one comes back whole
    p = await L.open(b, '#/transfers', { who: 'sam', width: 390, wait: 1500 });
    await L.xLog(p); await p.evaluate(() => { window.__fake.mode = 'hold'; });
    await p.fill('#tr-venue', 'Riviera'); await p.fill('#tr-person', 'Tom'); await p.fill('#tr-text', 'Cream'); await p.fill('#tr-amt', '2');
    await p.evaluate(() => document.querySelector('.tr-sheet form [type="submit"]').click()); await L.waitFor(p, () => LK_PREP.unsent());
    await p.evaluate(() => document.querySelector('.tr-sheet [data-p="tr-unit"][data-v="L"]').click()); await L.settle(p, 200);
    await refuseHeld(p, 'Cream'); await refused(p);
    ok(await p.inputValue('#tr-text') === 'Cream' && await p.inputValue('#tr-amt') === '2' && await p.getAttribute('.tr-sheet [data-p="tr-unit"][data-v="kg"]', 'aria-checked') === 'true', 'transfers: a unit tapped meanwhile does not lose the refused item');
    await p.context().close();

    // the check of the PIN after a refusal is not a new round of saves: the band goes without All sent
    p = await L.open(b, '#/transfers', { who: 'sam', width: 390, wait: 1500 });
    await L.xLog(p); await p.evaluate(() => { window.__fake.mode = 'hold'; });
    await one(p, 'Cream'); await L.waitFor(p, () => LK_PREP.unsent());
    await p.clock.runFor(3500); await L.waitFor(p, () => /Not sent yet/.test((document.querySelector('.p-sync.is-on') || {}).textContent || ''));
    await refuseHeld(p, 'Cream'); await refused(p); await L.waitFor(p, () => !LK_PREP.unsent()); await L.settle(p, 300);
    const xBand = await txt(p, '.p-sync.is-on') || '';
    ok(!/All sent/.test(xBand) && !(await saved(p, 'Cream')), 'signal band, a refused transfer: no All sent after the PIN check (' + xBand + ')');
    await p.context().close();

    // Sign out waits for the look after a lost answer too, so its Not sent yet stays until the look has answered
    p = await L.open(b, '#/transfers', { who: 'head', admin: true, deviceMode: 'personal', width: 390, wait: 1500 });
    await L.xLog(p);
    await p.evaluate(async () => {
      const f = (await LK_PREP.book().ready()).fs, read = f.getDocFromServer;
      f.getDocFromServer = ref => !/\/transfers\//.test(Array.isArray(ref.path) ? ref.path.join('/') : ref.path) ? read(ref) : new Promise(go => { window.__look = () => go(read(ref)); });
      window.__fake.mode = 'hold';
    });
    await one(p, 'Cream'); await L.waitFor(p, () => LK_PREP.unsent());
    await p.evaluate(() => document.querySelector('.tr-sheet .sheet-x').click());
    await p.evaluate(() => document.querySelector('[data-who=menu]').click()); await p.evaluate(() => document.querySelector('[data-who=out]').click());
    const outSays = () => p.evaluate(() => document.querySelector('.wm-out small').textContent);
    const outBefore = await outSays();
    await p.evaluate(() => { window.__fake.mode = 'ok'; window.__fake.failHeld('unavailable'); });
    await L.waitFor(p, () => !!window.__look); await L.settle(p, 300);
    const outDuring = await outSays(), looking = await p.evaluate(() => LK_PREP.unsent());
    await p.evaluate(() => window.__look()); await L.waitFor(p, () => !LK_PREP.unsent()); await L.settle(p, 300);
    ok(/Not sent yet/.test(outBefore) && looking && /Not sent yet/.test(outDuring) && !(await outSays()), 'sign out: Not sent yet stays while the lost line is looked for, then goes (' + [outBefore, outDuring, await outSays()].join(' | ') + ')');
    await p.context().close();

    // Close never swaps a Not saved slip for the last add's: that one's Undo is the chip above it
    p = await L.open(b, '#/prep', { who: 'sam', width: 390, wait: 1500 });
    await L.pLog(p);
    await add(p, 'Slice tomatoes'); await L.settle(p, 300); await deny(p, '/items/');
    await add(p, 'Pick mint'); await refused(p);
    await p.evaluate(() => document.querySelector('[data-p="p-log-close"]').click()); await L.settle(p, 300);
    ok(/Not saved: Pick mint/.test(await txt(p, '.p-toast-bad') || '') && JSON.stringify(await undos(p)) === '["Undo added Slice tomatoes"]', 'close: the refusal stays on the slip, with the saved line\'s Undo above it (' + await txt(p, '.p-toasts') + ')');
    await deny(p); await p.locator('.p-toast-old button').click(); await L.settle(p, 500);
    ok(!(await saved(p, 'Slice tomatoes')), 'close: that Undo takes the saved line back');
    await p.context().close();

    // the same item with another note is another transfer
    p = await L.open(b, '#/transfers', { who: 'sam', width: 390, wait: 1500 });
    await L.xLog(p); await p.evaluate(() => { window.__fake.mode = 'hold'; });
    const noted = async note => {
      await p.fill('#tr-venue', 'Riviera'); await p.fill('#tr-person', 'Tom'); await p.fill('#tr-text', 'Cream'); await p.fill('#tr-amt', '2');
      if (!(await p.$('#tr-note'))) await p.evaluate(() => document.querySelector('[data-p="tr-note-open"]').click());
      await p.fill('#tr-note', note);
    };
    const xGo = () => p.evaluate(() => document.querySelector('.tr-sheet form [type="submit"]').click());
    await noted('For lunch'); await xGo(); await L.waitFor(p, () => LK_PREP.unsent());
    await noted('For dinner'); await refuseHeld(p, 'Cream'); await refused(p);
    await xGo(); await L.waitFor(p, () => !LK_PREP.unsent()); await L.settle(p, 400);
    ok(await saved(p, 'Cream') === 1 && /Not saved: Cream/.test(await txt(p, '.p-toast-bad') || ''), 'same item, another note: logging it leaves the refusal of the first on the slip (' + await txt(p, '.p-toast-bad') + ')');
    await p.context().close();

    // one transfer that is there, but nobody can tell: it stays out of the form, so a tap on Log it never logs it twice
    p = await L.open(b, '#/transfers', { who: 'sam', width: 390, wait: 1500 });
    await L.xLog(p); await p.evaluate(() => { window.__fake.mode = 'hold'; });
    await one(p, 'Cream'); await L.waitFor(p, () => LK_PREP.unsent());
    await p.evaluate(() => { window.__fake.mode = 'ok'; window.__fake.failReads = /\/transfers\//; window.__fake.failHeld('unavailable'); });
    await refused(p); await p.evaluate(() => { window.__fake.failReads = null; });
    const unknown = [await txt(p, '.p-toast-bad .p-toast-msg'), await p.inputValue('#tr-text'), await p.inputValue('#tr-venue')];
    await xGo(); await L.settle(p, 500);
    ok(unknown[0] === 'Cream may not be saved. Check the list before you add it again.' && unknown[1] === '' && unknown[2] === 'Riviera' && await saved(p, 'Cream') === 1, 'one transfer nobody can check: named, out of the form, and Log it does not log it twice ' + JSON.stringify([unknown, await saved(p, 'Cream')]));
    await p.context().close();

    // a line typed in the names never makes two transfers read as one
    p = await L.open(b, '#/transfers', { who: 'sam', width: 390, wait: 1500 });
    await L.xLog(p); await p.evaluate(() => { window.__fake.mode = 'hold'; });
    const between = async (venue, person) => { await p.fill('#tr-venue', venue); await p.fill('#tr-person', person); await p.fill('#tr-text', 'Cream'); await p.fill('#tr-amt', '2'); };
    await between('North|Port', 'Tom'); await xGo(); await L.waitFor(p, () => LK_PREP.unsent());
    await between('North', 'Port|Tom'); await refuseHeld(p, 'Cream'); await refused(p);
    await xGo(); await L.waitFor(p, () => !LK_PREP.unsent()); await L.settle(p, 400);
    ok(await saved(p, 'Cream') === 1 && /Not saved: Cream/.test(await txt(p, '.p-toast-bad') || ''), 'names with a line in them: the first refusal stays on the slip (' + await txt(p, '.p-toast-bad') + ')');
    await p.context().close();

    // taken back with Undo before the server said no: it does not come back in the box
    p = await L.open(b, '#/prep', { who: 'sam', width: 390, wait: 1500 });
    await L.pLog(p); await p.evaluate(() => { window.__fake.mode = 'hold'; });
    await add(p, 'Pick mint'); await L.waitFor(p, () => LK_PREP.unsent());
    await L.tap(p, '.p-sheet [data-p="just-undo"]'); await L.settle(p, 200);
    await refuseHeld(p, 'Pick mint'); await L.waitFor(p, () => !LK_PREP.unsent()); await L.settle(p, 500);
    ok(await p.inputValue('#p-text') === '' && !/Pick mint/.test(await txt(p, '.p-toasts') || ''), 'undone, then refused: the line stays gone (' + await txt(p, '.p-toasts') + ')');
    await p.context().close();
  } finally {
    await b.close();
  }
  L.report(R);
})().catch(e => { console.log(R.join('\n')); console.error(e); process.exit(1); });
