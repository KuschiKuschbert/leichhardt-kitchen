// One person has the same function open in two tabs (30 Dec 2026, docs/device-sessions.md). A tab never writes over or
// removes a newer draft it has not seen, so saving one tab leaves the words typed in the other on the device.
const T = require('./function-two-tabs-fixture.cjs');
const { F, L, first, second } = T;
const { R, ok } = L.results();

(async () => {
  const browser = await L.start();
  const both = async (at, run, width) => {
    const a = await F.open(browser, width || 390);
    try {
      const b = await T.tab(a);
      await run(a, b, at + ': ');
      ok(!a.errors.length && !b.errors.length, at + ': no page errors ' + a.errors.concat(b.errors).join(' | '));
    } finally { await a.context().close(); }
  };
  try {
    await both('typed in both, the first saved', async (a, b, at) => {
      await T.type(a, first); await T.type(b, second);
      await T.saveTab(a);
      ok((await F.record(a)).notes === first && await a.isDisabled('[data-fe="save"]'), at + 'the first tab saves its words');
      ok(await T.kept(b) === second, at + 'the second tab\'s words stay on the device (' + await T.kept(b) + ')');
      await T.reload(b);
      ok(await T.words(b) === second, at + 'and are back after a reload (' + await T.words(b) + ')');
      await T.saveTab(b);
      const saved = await F.record(b);
      ok(!!await b.$(F.warning) && saved.v === 2 && saved.notes === first, at + 'Save asks before they replace the first tab\'s');
      await b.click('[data-fe="mine"]');
      await L.waitFor(b, () => !!document.querySelector('.fe-head .lk-stamp'));
      ok((await F.record(b)).notes === second && await T.kept(b) === '', at + 'Keep mine saves them and clears the draft');
    });

    await both('the second opened on the first one\'s draft', async (a, b, at) => {
      await T.type(a, first); await T.reload(b);
      ok(await T.words(b) === first, at + 'it opens with the first tab\'s words');
      await T.type(b, second); await T.saveTab(a);
      ok(await T.kept(b) === second, at + 'its newer words stay after the first saves');
    });

    // a time, date or round count is taken when its box is left: typed first, it is still the older one
    for (const [box, value] of [['startT', '18:45'], ['foodT', '19:10']]) {
      await both('a ' + box + ' still in its box', async (a, b, at) => {
        const field = '[data-ff="' + box + '"]';
        await a.bringToFront(); await a.click(field); await a.keyboard.press('ControlOrMeta+a'); await a.keyboard.type(value);
        ok(await T.kept(a) === '', at + 'the first tab has not taken it yet');
        // Chrome takes the box when the tab is left; the words go in the second tab without that, for a browser that does not
        await b.evaluate(([sel, words]) => { const el = document.querySelector(sel); el.value = words; el.dispatchEvent(new Event('input', { bubbles: true })); }, [F.notes, second]);
        ok(await T.kept(a) === second, at + 'the second tab keeps its words');
        await T.saveTab(a);
        ok((await F.record(a)).v === 2 && await a.inputValue(field) === value, at + 'the first tab saves it');
        ok(await T.kept(b) === second, at + 'the second tab\'s newer words stay (' + await T.kept(b) + ')');
        await a.bringToFront(); await a.click(field); await a.keyboard.press('ControlOrMeta+a'); await a.keyboard.type('20:20'); await a.keyboard.press('Tab');
        await L.settle(a, 200);
        ok(await T.kept(a) === 'Booked for dinner', at + 'typed after them, a time is the newest and is kept');
      }, 1280);
    }

    await both('leaving a tab', async (a, b, at) => {
      await T.type(a, first);
      await a.evaluate(() => { window.__sets = 0; const set = Storage.prototype.setItem; Storage.prototype.setItem = function (k) { if (/^lk\.fe\.draft\./.test(k)) window.__sets++; return set.apply(this, arguments); }; });
      await a.evaluate(sel => { document.querySelector(sel).dispatchEvent(new Event('change', { bubbles: true })); }, F.notes);
      ok(await a.evaluate(() => window.__sets) === 0 && await T.kept(a) === first, at + 'the same words are not written again, so they never land on top of the other tab\'s');
    });

    await both('seen and not changed', async (a, b, at) => {
      await T.type(a, first); await T.reload(b); await T.saveTab(a);
      ok(await T.kept(a) === '', at + 'a save still clears the draft both tabs have');
    });

    await both('a save that failed', async (a, b, at) => {
      await T.type(a, first); await T.type(b, second);
      await a.evaluate(() => { window.__fake.mode = 'deny'; });
      await a.bringToFront(); await a.click('[data-fe="save"]');
      await L.waitFor(a, () => /Not saved/.test(document.querySelector('.fe').innerText));
      const said = await a.innerText('.fe');
      ok(/Newer changes from another tab are kept on this device, not these\. Keep this tab open\./.test(said) && !/Your changes are kept on this device/.test(said),
        at + 'the first tab does not say its own words are kept');
      ok(await T.words(a) === first && await T.kept(a) === second, at + 'its words stay in the form, the newer ones on the device');
      await T.type(a, first + ' and more');
      ok(await T.kept(a) === first + ' and more', at + 'the last words typed are the ones kept');
    });

    await both('an untouched tab', async (a, b, at) => {
      await T.type(b, second);
      await a.bringToFront(); await a.click(F.band); await F.status(a, 'cancel', 2);
      ok(await T.words(a) !== second && await T.kept(a) === second, at + 'taking the saved copy leaves the other tab\'s draft');
    });

    await both('dropped in one', async (a, b, at) => {
      await T.type(a, first); await T.type(b, second);
      await a.bringToFront(); await a.click('[data-fe="drop"]'); await a.click('[data-fe="drop"]');
      await L.settle(a, 200);
      ok(await T.words(a) === 'Booked for dinner' && await T.kept(a) === second, at + 'Drop my changes drops only its own (' + [await T.words(a), await T.kept(a), await a.locator('[data-fe="drop"]').allInnerTexts()].join(' | ') + ')');
    });

    await both('Load theirs in one', async (a, b, at) => {
      await T.type(a, first); await F.colleagueSaves(a); await T.type(b, second);
      await T.saveTab(a);
      await a.click('[data-fe="theirs"]'); await a.click('[data-fe="theirs"]');
      await L.waitFor(a, room => { const el = document.querySelector('[data-ff="loc"]'); return el && el.value === room; }, F.otherRoom);
      ok(await T.words(a) === 'Booked for dinner' && await T.kept(a) === second, at + 'it opens the saved booking, not the other tab\'s draft, which stays');
    });

    const booked = 'Booked for dinner', stored = (page, id = 'lantern') => page.evaluate(id => localStorage.getItem('lk.fe.draft.' + id), id);
    // a tab with nothing unsaved leaves no draft, so a good save never brings the old words back
    await both('typed and taken back in the second', async (a, b, at) => {
      await T.type(a, first); await T.type(b, second); await T.type(b, booked);
      ok(await stored(a) === null, at + 'nothing is left stored (' + await T.kept(a) + ')');
      await T.saveTab(a); await T.reload(a);
      ok(await T.words(a) === first && await a.isDisabled('[data-fe="save"]') && !/Changes not saved yet/.test(await a.innerText('.fe')) && await stored(a) === null,
        at + 'the saved words open, with nothing unsaved (' + await T.words(a) + ')');
    });
    await both('nothing typed to take over', async (a, b, at) => {
      await T.type(b, second); await T.type(a, first);
      await b.bringToFront(); await b.evaluate(([sel, words]) => { const el = document.querySelector(sel); el.value = words; el.dispatchEvent(new Event('change', { bubbles: true })); }, [F.notes, second]);
      ok(await T.kept(a) === first, at + 'the newer words stay');
    });

    // the other tab writes the same draft again for a cancel, with nothing new typed: a time typed meanwhile is newer
    // contact: a contact saved meanwhile, which the reloaded tab takes into the draft it writes again (nobody typed it)
    for (const contact of [false, true]) {
      const at = 'cancelled in the second while a time is typed in the first' + (contact ? ', with a newer contact' : '') + ': ', a = await F.open(browser, 1280), box = '[data-ff="startT"]';
      const retype = async value => { await a.click(box); await a.keyboard.press('ControlOrMeta+a'); await a.keyboard.type(value); };
      try {
        await a.bringToFront(); await retype('18:00'); await a.keyboard.press('Tab'); await L.settle(a, 200);
        const b = await T.tab(a);
        if (contact) {
          await F.colleagueSaves(b, { contactOnly: true });
          await T.type(a, first); await T.reload(b);
          ok(await T.words(b) === first && await b.inputValue('[data-ff="cname"]') === 'Example contact', at + 'the second tab has the first one\'s notes and the new contact');
        }
        const version = contact ? 3 : 2, typed = JSON.parse(await stored(a)).typed;
        await b.bringToFront(); await b.click(F.band); await F.holdCancellation(b);
        // the second tab is left alone from here: coming to the front again would take the box in the first
        await a.bringToFront(); await retype('19:00');
        // what the second tab writes, read there: the first may redraw by itself meanwhile and take its box already
        await b.evaluate(() => { const set = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === 'lk.fe.draft.lantern') window.__wrote = v; return set.apply(this, arguments); }; });
        await F.releaseCancellation(b, version);
        const again = JSON.parse(await b.evaluate(() => window.__wrote || 'null')) || { d: {} };
        ok(again.v === version && again.d.startT === '18:00' && again.d.cname === (contact ? 'Example contact' : '') && again.typed === typed,
          at + 'the second tab wrote the draft again with nothing typed (' + [again.v, again.d.startT, again.d.cname].join(', ') + ')');
        await a.keyboard.press('Tab'); await L.settle(a, 200);
        await T.reload(a);
        ok(await a.inputValue(box) === '19:00' && (!contact || await T.words(a) === first), at + 'the time typed is the one kept (' + await a.inputValue(box) + ')');
        ok(!a.errors.length && !b.errors.length, at + 'no page errors ' + a.errors.concat(b.errors).join(' | '));
      } finally { await a.context().close(); }
    }

    // typed and erased on a new function: its empty form does not stay behind a save
    {
      const at = 'a new function typed and taken back: ', name = '[data-ff="name"]', a = await F.open(browser, 390);
      try {
        await a.evaluate(() => { location.hash = '#/functions/new'; });
        await L.waitFor(a, () => !!document.querySelector('[data-ff="name"]') && document.querySelector('[data-ff="name"]').value === '');
        const b = await T.tab(a);
        await T.type(a, first, name); await T.type(b, second, name); await T.type(b, '', name);
        await T.saveTab(a);
        ok(await stored(a, 'new') === null, at + 'nothing is left stored');
      } finally { await a.context().close(); }
    }

    // a new function has one place for its draft too
    {
      const at = 'a new function: ', name = '[data-ff="name"]', a = await F.open(browser, 1280);
      try {
        await a.evaluate(() => { location.hash = '#/functions/new'; });
        await L.waitFor(a, () => !!document.querySelector('[data-ff="name"]') && document.querySelector('[data-ff="name"]').value === '');
        const b = await T.tab(a);
        await T.type(a, first, name); await T.type(b, second, name);
        await T.saveTab(a);
        ok(await T.kept(b, 'new') === second, at + 'the second tab\'s words stay (' + await T.kept(b, 'new') + ')');
        await T.reload(b);
        ok(await b.inputValue(name) === second, at + 'and are back after a reload');
        ok(!a.errors.length && !b.errors.length, at + 'no page errors ' + a.errors.concat(b.errors).join(' | '));
      } finally { await a.context().close(); }
    }

    // kept by an older book: no contactEdits, base or anything else new, and still offered
    {
      const at = 'a draft kept by an older book: ', a = await F.open(browser, 390);
      try {
        await T.type(a, first);
        await a.evaluate(() => { const k = 'lk.fe.draft.lantern', v = JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify({ identity: v.identity, id: v.id, isNew: false, v: v.v, status: v.status, d: v.d })); });
        await T.reload(a);
        ok(await T.words(a) === first, at + 'comes back');
        await T.saveTab(a);
        ok((await F.record(a)).notes === first && await T.kept(a) === '', at + 'and goes once it is saved');
      } finally { await a.context().close(); }
    }
  } finally { await browser.close(); }
  console.log(R.join('\n'));
  process.exit(R.some(line => line.startsWith('FAIL')) ? 1 : 0);
})().catch(error => { console.error(R.join('\n')); console.error(error); process.exit(1); });
