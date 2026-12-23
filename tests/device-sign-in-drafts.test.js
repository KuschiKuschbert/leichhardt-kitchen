// Words typed in a function belong to the person under this kitchen PIN, not to the device's sign-in (23 Dec 2026,
// docs/device-sessions.md). When the sign-in changes the screen locks; after their own PIN the same person finds a
// function not saved yet where they left it. Nothing half sent goes out under the new sign-in, a function somebody else
// saved meanwhile asks before it is replaced, and another person never sees or replaces a draft. A recipe's words stay
// with the sign-in they were typed under.
const L = require('./lib');
const M = require('../js/functions.js');
const { R, ok } = L.results();
const key = (...p) => ['kitchens', L.PIN].concat(p).join('/'), today = L.ymd(new Date(L.NOW)), t = hm => M.kat(today, M.hmMin(hm));
const CFG = L.seed()[key('config', 'main')], PINS = { sam: '1111', ann: '2222', bo: '3333' };
const people = CFG.people.map(p => p.id === 'ann' ? Object.assign({}, p, { role: 'sous' }) : p);
const extra = {
  [key('config', 'main')]: Object.assign({}, CFG, { people, sousIds: ['sam', 'ann'], fnIds: ['sam', 'ann', 'bo'], fnOnlyIds: ['bo'] }),
  [key('functions', 'lantern')]: M.derive({ v: 1, status: 'draft', name: 'Lantern dinner', date: today, start: t('18:00'), loc: 'Beer garden', guests: 60, mode: 'all', notes: '', kc: '', kcBy: '', kcAt: 0,
    rounds: [{ at: t('18:30'), note: '' }], lines: [{ rid: 'antipasto-platter', name: 'Antipasto Platter', unit: 'platter', spec: 'Per platter.', fp: '', qty: 3, u: M.toU([3]) }],
    was: {}, chg: [], cBy: 'bo', cAt: L.NOW - 86400000, by: 'bo', upd: L.NOW - 3600000 })
};
const run = async (p, ms) => { await p.clock.runFor(ms); await L.settle(p, 300); };
const go = async (p, h) => { await p.evaluate(h => { location.hash = h; }, h); await run(p, 1500); };
const text = p => p.evaluate(() => document.body.innerText.replace(/\s+/g, ' '));
const val = (p, sel) => p.evaluate(s => { const e = document.querySelector(s); return e ? e.value : null; }, sel);
const drafts = p => p.evaluate(() => Object.keys(localStorage).filter(k => /^lk\.(fe|mg|dw)\.draft\./.test(k)).map(k => [k, localStorage.getItem(k)]));
const swap = async p => { await p.evaluate(async () => { const fb = await LK_PREP.book().ready(); await fb.au.updateCurrentUser(fb.auth, { uid: 'anon-' + Math.random().toString(36).slice(2, 8), isAnonymous: true }); }); await run(p, 1200); };
const enter = async (p, who, back) => {
  if (!await p.$('#pf1') && !await p.$('.p-name')) await go(p, '#/prep');
  if (!await p.$('#pf1') && await p.$('.p-name[data-id="' + who + '"]')) { await p.click('.p-name[data-id="' + who + '"]'); await run(p, 400); }
  await p.fill('#pf1', PINS[who]); await run(p, 1800); if (!await p.evaluate(() => LK_PREP.privateAccess())) await run(p, 22000);
  if (back) { if (await p.evaluate(h => location.hash !== h, back)) await go(p, back); await run(p, 1500); }
  return p.evaluate(who => LK_PREP.privateAccess() && LK_PREP.state.who === who, who);
};
const KINDS = {
  'new function': { hash: '#/functions/new', field: '#fe-name', words: 'Wattle birthday', col: 'functions' },
  'opened function': { hash: '#/functions/lantern', field: '#fe-name', words: 'Lantern dinner, long table', col: 'functions' }
};
const open = (p, k) => L.waitFor(p, s => !!document.querySelector(s), k.field, 15000).then(() => true, () => false);
const type = async (p, k, words) => { await L.reveal(p, k.field); await p.fill(k.field, words || k.words); await run(p, 700); };
const shown = async (p, k) => await open(p, k) ? val(p, k.field) : '';
const LAN = '/functions/lantern', lantern = p => p.evaluate(x => __fake.dump()['kitchens/' + LK_PREP.state.pin + x], LAN);
const other = (p, more) => p.evaluate(([x, more]) => { const r = 'kitchens/' + LK_PREP.state.pin + x; __fake.write(r, Object.assign({}, __fake.dump()[r], more)); }, [LAN, more]);
const draft = (p, id, f) => p.evaluate(([id, f]) => { const v = JSON.parse(localStorage.getItem(id)); Object.keys(f).forEach(k => { if (f[k] === null) delete v[k]; else v[k] = f[k]; }); localStorage.setItem(id, JSON.stringify(v)); return v; }, [id, f]);
const save = async p => { if (await p.$('[data-fe="save"]:not([disabled])')) await p.click('[data-fe="save"]'); await run(p, 1200); };
const ASKS = /Someone else saved this function/;
const sent = (p, k) => p.evaluate(c => __fake.writes.filter(w => w.some(o => o.path.indexOf('/' + c + '/') >= 0)).length, k.col);

(async () => {
  const b = await L.start();
  try {
    for (const name of Object.keys(KINDS)) {
      const k = KINDS[name], who = 'bo', at = name + ': ';
      const p = await L.open(b, k.hash, { who, deviceMode: 'shared', extra, wait: 1800 });
      ok(await open(p, k), at + 'the editor is open'); await type(p, k); const n = await sent(p, k);
      ok((await drafts(p)).some(d => d[1].includes(k.words)), at + 'the words are kept on the device');
      await swap(p); ok(!await p.evaluate(() => LK_PREP.privateAccess()) && !(await text(p)).includes(k.words) && !await p.$(k.field), at + 'the screen locks and the words leave it');
      ok(await enter(p, who, k.hash), at + 'in again with the same PIN');
      ok(await shown(p, k) === k.words, at + 'the words are back (' + await shown(p, k) + ')');
      ok((await drafts(p)).some(d => d[1].includes(k.words)), at + 'and still kept');
      ok(await sent(p, k) === n, at + 'nothing was saved by itself');
      await p.evaluate(() => { document.querySelectorAll('.p-toast-btn').forEach(x => x.click()); });
      // Not me: the words go with the person
      await swap(p); if (!await p.$('[data-p="who-change"]')) await go(p, '#/prep');
      for (let i = 0; i < 2 && await p.$('[data-p="who-change"]'); i++) { await p.click('[data-p="who-change"]'); await run(p, 400); }
      ok(!(await drafts(p)).length && !!await p.$('.p-name'), at + 'Not me takes them off the device');
      ok(!p.errors.length, at + 'no page errors ' + p.errors.join(' | ')); await p.context().close();
    }

    // saved by somebody else meanwhile: the usual question before anything is replaced
    {
      const k = KINDS['opened function'], at = 'opened function, saved by Sam meanwhile: ', p = await L.open(b, k.hash, { who: 'bo', deviceMode: 'shared', extra, wait: 1800 });
      await open(p, k); await type(p, k); await swap(p);
      await other(p, { v: 2, loc: 'Dining room', by: 'sam' });
      await enter(p, 'bo', k.hash); ok(await shown(p, k) === k.words, at + 'Bo\'s words are back');
      await save(p); const d = await lantern(p);
      ok(d.v === 2 && d.loc === 'Dining room' && ASKS.test(await text(p)), at + 'Save asks first and replaces nothing ' + JSON.stringify([d.v, d.loc, d.name])); await p.context().close();
    }

    // a draft from a book before this one, which did not keep what the booking was (base): it always opens, and Save asks
    // when any newer version was saved, however often the draft was kept or opened
    const SAM = { v: 2, loc: 'Dining room', by: 'sam' };
    for (const c of [
      { say: 'nothing changed meanwhile' },
      { say: 'another sign-in, nothing changed meanwhile', swap: true },
      { say: 'only the contact changed meanwhile', more: { v: 2 }, contact: true },
      { say: 'saved by Sam meanwhile', more: SAM },
      { say: 'another sign-in, saved by Sam meanwhile', swap: true, more: SAM },
      { say: 'saved by Sam meanwhile, opened again, then another sign-in with a time in its box', more: SAM, again: true }
    ]) {
      const k = KINDS['opened function'], at = 'an older draft, ' + c.say + ': ', p = await L.open(b, k.hash, { who: 'bo', deviceMode: 'shared', extra, wait: 1800 });
      await open(p, k); await type(p, k); await go(p, '#/prep');
      const was = await draft(p, 'lk.fe.draft.lantern', { base: null, baseChanges: null }); ok(Array.isArray(was.contactEdits) && !('base' in was) && !('baseChanges' in was) && was.v === 1, at + 'the draft is an older one');
      if (c.more) await other(p, c.more);
      if (c.contact) await p.evaluate(() => __fake.write('kitchens/' + LK_PREP.state.pin + '/fncontact/lantern', { cname: 'Robin Vale', phone: '0400 000 000', email: '', upd: 1 }));
      if (c.swap) { await swap(p); await enter(p, 'bo', k.hash); } else await go(p, k.hash);
      if (c.again) {
        await open(p, k); await type(p, k); await go(p, '#/prep'); await go(p, k.hash); await open(p, k);
        await L.reveal(p, '#fe-startT'); await p.click('#fe-startT'); await p.evaluate(() => document.querySelector('#fe-startT').select()); await p.keyboard.type('20:45'); await L.settle(p, 200);
        await swap(p); await enter(p, 'bo', k.hash);
      }
      ok(await shown(p, k) === k.words && (!c.again || await val(p, '#fe-startT') === '20:45'), at + 'the words are back (' + await shown(p, k) + ')');
      await save(p); let d = await lantern(p);
      if (!c.more) ok(!await p.$('.fe-conflict') && d.v === 2 && d.name === k.words, at + 'Save goes through with no question ' + JSON.stringify([d.v, d.name]));
      else {
        const asks = c.contact ? /This function changed after you opened it\. The last save was by you,/ : ASKS;
        ok(asks.test(await text(p)) && d.v === 2 && d.name === 'Lantern dinner' && (!c.more.loc || d.loc === c.more.loc), at + 'Save asks first and replaces nothing ' + JSON.stringify([d.v, d.loc, d.name]));
      }
      if (c.contact) {
        for (let i = 0; i < 2 && await p.$('[data-fe="mine"]'); i++) { await p.click('[data-fe="mine"]'); await run(p, 1200); } d = await lantern(p);
        const con = await p.evaluate(() => __fake.dump()['kitchens/' + LK_PREP.state.pin + '/fncontact/lantern']);
        ok(d.v === 3 && d.name === k.words && con.cname === 'Robin Vale', at + 'after the yes the words are saved and the new contact stays ' + JSON.stringify([d.v, d.name, con.cname]));
      }
      ok(!p.errors.length, at + 'no page errors ' + p.errors.join(' | ')); await p.context().close();
    }

    // an older copy of the function form on the device: the page says Reload the book and every draft stays
    {
      const at = 'an older copy of the form: ', old = require('fs').readFileSync(require('path').join(__dirname, '../js/fnedit.js'), 'utf8').replace(/var API = \d+/, 'var API = 11').replace(/api\.draftMine/g, 'api.noDraftMine').replace(/api\.draftSlot/g, 'api.noDraftSlot');
      ok(/var API = 11;/.test(old) && /noDraftSlot/.test(old), at + 'it is one');
      const p = await L.open(b, '#/prep', { who: 'ann', deviceMode: 'shared', extra, wait: 1800 }), id = L.PIN + '|anon-old|sam', kept = JSON.stringify({ identity: id, id: 'x', isNew: true, v: 0, status: 'draft', d: { name: 'Banksia lunch' } });
      await p.context().route(/\/js\/fnedit\.js(?:\?|$)/, r => r.fulfill({ contentType: 'text/javascript', body: old }));
      await p.evaluate(s => { localStorage.setItem('lk.fe.draft.new', s); localStorage.setItem('lk.fe.draft.lantern', s); }, kept);
      for (const h of ['#/functions/new', '#/functions/lantern']) { await go(p, h); ok(/Reload the book/.test(await text(p)) && !await p.$('#fe-name') && !(await text(p)).includes('Banksia lunch'), at + h + ' says Reload the book and shows no form'); }
      await swap(p); ok(!await p.evaluate(() => LK_PREP.privateAccess()), at + 'a changed sign-in still locks');
      ok(JSON.stringify((await drafts(p)).sort()) === JSON.stringify([['lk.fe.draft.lantern', kept], ['lk.fe.draft.new', kept]]), at + 'no draft is touched');
      ok(!p.errors.length, at + 'no page errors ' + p.errors.join(' | ')); await p.context().close();
    }

    // Rounds emptied and nothing typed yet when the sign-in changes: the rounds stay as they were
    {
      const at = 'four rounds, Rounds emptied: ', k = KINDS['opened function'], rounds = [['18:30', 'By the door'], ['19:10', 'After the speech'], ['19:35', 'With the band'], ['20:20', 'Last one']];
      const f = Object.assign({}, extra[key('functions', 'lantern')], { mode: 'stag', rounds: rounds.map(r => ({ at: t(r[0]), note: r[1] })), lines: [{ rid: 'antipasto-platter', name: 'Antipasto Platter', unit: 'platter', spec: 'Per platter.', fp: '', qty: 7, u: M.toU([1, 3, 1, 2]) }] });
      const p = await L.open(b, k.hash, { who: 'bo', deviceMode: 'shared', extra: Object.assign({}, extra, { [key('functions', 'lantern')]: M.derive(f) }), wait: 1800 });
      const four = () => p.evaluate(() => [0, 1, 2, 3, 4].map(i => ['rt' + i, 'rn' + i, 'a0_' + i].map(k => { const e = document.querySelector('[data-ff="' + k + '"]'); return e ? e.value : null; })));
      await open(p, k); await type(p, k); const was = await four();
      ok(was[3][0] === '20:20' && was[3][1] === 'Last one' && was[1][2] === '3' && was[4][0] === null, at + 'four are on the form ' + JSON.stringify(was));
      await L.reveal(p, '#fe-n'); await p.click('#fe-n'); await p.evaluate(() => document.querySelector('#fe-n').select()); await p.keyboard.press('Backspace'); await L.settle(p, 200);
      ok(await val(p, '#fe-n') === '' && await p.evaluate(() => document.activeElement.id) === 'fe-n', at + 'the box is empty and still has the focus');
      await swap(p); await enter(p, 'bo', k.hash); await open(p, k); const is = await four();
      ok(JSON.stringify(is) === JSON.stringify(was) && await val(p, '#fe-n') === '4' && await shown(p, k) === k.words, at + 'all four are back with their times, notes and platters ' + JSON.stringify([is, await val(p, '#fe-n')]));
      ok(!p.errors.length, at + 'no page errors ' + p.errors.join(' | ')); await p.context().close();
    }

    // a time typed and still in its box when the sign-in changes
    for (const name of Object.keys(KINDS)) {
      const k = KINDS[name], at = name + ', a time still in its box: ', p = await L.open(b, k.hash, { who: 'bo', deviceMode: 'shared', extra, wait: 1800 });
      await open(p, k); await type(p, k); await L.reveal(p, '#fe-startT'); await p.click('#fe-startT'); await p.evaluate(() => document.querySelector('#fe-startT').select()); await p.keyboard.type('20:45'); await L.settle(p, 200);
      ok(await p.evaluate(() => document.activeElement.id) === 'fe-startT', at + 'the box still has the focus');
      await swap(p); await enter(p, 'bo', k.hash); await open(p, k);
      ok(await val(p, '#fe-startT') === '20:45' && await shown(p, k) === k.words, at + 'it is back with the rest (' + await val(p, '#fe-startT') + ')'); await p.context().close();
    }

    // a recipe: its words are offered under the sign-in they were typed under
    {
      const at = 'opened recipe: ', use = '[data-mg="kept-use"]', k = { field: '#mg-name' }, p = await L.open(b, '#/manage/r/burger', { who: 'ann', deviceMode: 'shared', extra, wait: 1800 });
      await open(p, k); await type(p, k, 'Wattle burger'); await go(p, '#/prep'); await go(p, '#/manage/r/burger'); await open(p, k);
      ok(!!await p.$(use), at + 'under the same sign-in the kept changes are offered');
      await swap(p); await enter(p, 'ann', '#/manage/r/burger'); await open(p, k);
      ok(!await p.$(use) && await val(p, k.field) !== 'Wattle burger', at + 'under another one they are not (' + await val(p, k.field) + ')'); ok(!p.errors.length, at + 'no page errors ' + p.errors.join(' | ')); await p.context().close();
    }

    // a save on its way when the sign-in changes: it is not sent again, the words are in the form
    {
      const k = KINDS['new function'], at = 'new function, Save on its way: ', p = await L.open(b, k.hash, { who: 'bo', deviceMode: 'shared', extra, wait: 1800 });
      await open(p, k); await type(p, k); await p.evaluate(() => { __fake.mode = 'hold'; }); await p.click('[data-fe="save"]'); await run(p, 600); const n = await sent(p, k);
      await swap(p); await p.evaluate(() => { __fake.mode = 'ok'; }); await enter(p, 'bo', k.hash); await run(p, 3000);
      ok(await sent(p, k) === n && await shown(p, k) === k.words, at + 'not sent again, the words are back ' + JSON.stringify([n, await sent(p, k), await shown(p, k)])); await p.context().close();
    }

    // somebody else's draft on this device, the same person's under another kitchen PIN, or one that says nobody: not
    // shown, not replaced
    for (const name of Object.keys(KINDS)) for (const [whose, id] of [['Sam\'s', L.PIN + '|anon-old|sam'], ['another kitchen PIN', '9090|anon-old|ann'], ['nobody', undefined]]) {
      const k = KINDS[name], at = name + ', a draft on the device from ' + whose + ': ';
      const p = await L.open(b, k.hash, { who: 'ann', deviceMode: 'personal', extra, wait: 1800 });
      // a real draft, made here and then given to its owner
      await open(p, k); await type(p, k, 'Banksia lunch'); await go(p, '#/prep');
      const foreign = await p.evaluate(id => { const k = Object.keys(localStorage).filter(x => /^lk\.(fe|mg|dw)\.draft\./.test(x))[0], v = JSON.parse(localStorage.getItem(k)); v.identity = id; const s = JSON.stringify(v); localStorage.setItem(k, s); return [k, s]; }, id);
      if (k.hash === '#/functions/new') { await go(p, '#/fn'); ok(!/A new function you started/.test(await text(p)), at + 'Functions does not say she started one'); }
      await go(p, k.hash); await open(p, k);
      ok(await shown(p, k) !== 'Banksia lunch' && !/Changes not saved yet were kept/.test(await text(p)), at + 'not shown (' + await shown(p, k) + ')');
      await type(p, k); const mine = async () => (await drafts(p)).filter(d => JSON.parse(d[1]).identity !== id);
      ok(await p.evaluate(x => localStorage.getItem(x), foreign[0]) === foreign[1], at + 'still there as it was, after Ann typed');
      ok((await mine()).some(d => d[1].includes(k.words)), at + 'Ann\'s own words are kept too');
      await go(p, '#/prep'); await go(p, k.hash);
      ok(await shown(p, k) === k.words, at + 'and come back to her (' + await shown(p, k) + ')');
      ok(!p.errors.length, at + 'no page errors ' + p.errors.join(' | ')); await p.context().close();
    }

    // taken off the staff list behind the lock: the next person's form is their own
    {
      const k = KINDS['new function'], at = 'Bo is off the staff list: ', p = await L.open(b, k.hash, { who: 'bo', deviceMode: 'shared', extra, wait: 1800 });
      await open(p, k); await type(p, k); await swap(p);
      await p.evaluate(() => { const r = 'kitchens/' + LK_PREP.state.pin, d = __fake.dump(), off = c => Object.assign({}, c, { people: c.people.filter(x => x.id !== 'bo'), staffIds: (c.staffIds || []).filter(x => x !== 'bo'), fnIds: ['sam', 'ann'], fnOnlyIds: [] }); __fake.write(r + '/config/main', off(d[r + '/config/main'])); __fake.write(r + '/login/roster', off(d[r + '/login/roster'])); });
      await run(p, 1500);
      ok(!(await text(p)).includes(k.words), at + 'the names show without his words');
      for (let i = 0; i < 2 && await p.$('[data-p="who-change"]'); i++) { await p.click('[data-p="who-change"]'); await run(p, 400); }
      ok(await enter(p, 'sam', k.hash), at + 'after Not me Sam is in'); await open(p, k);
      ok(await val(p, k.field) === '' && !(await text(p)).includes(k.words), at + 'Sam\'s New function is empty (' + await val(p, k.field) + ')'); await p.context().close();
    }
  } finally { await b.close(); }
  L.report(R);
})().catch(e => { console.error(e); console.log(R.join('\n')); process.exit(1); });
