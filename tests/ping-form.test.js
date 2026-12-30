// The ping form on two awkward saves (31 Dec 2026). A ping removed on another device stays removed when a change to it is
// saved, and the words stay in the box. Past midnight the Save button works, or the screen says why it cannot.
const L = require('./lib');
const { R, ok } = L.results(), { txt } = L;
const fsKey = p => ['kitchens', L.PIN].concat(p).join('/');
const today = L.ymd(new Date(L.NOW)), yesterday = L.ymd(new Date(L.NOW - 86400000));
const LATE = L.NOW + (9 * 60 + 55) * 60000;   // 23:55
const ping = x => Object.assign({ text: 'Old words', tag: 'none', start: today, until: today, dows: [], tm: null, removed: false, at: 1, upd: 1, by: 'sam', author: 'sam' }, x || {});
const docs = (p, col) => p.evaluate(k => { const d = window.__fake.dump(); return Object.keys(d).filter(x => x.indexOf(k) === 0 && !x.slice(k.length).includes('/')).map(x => Object.assign({ id: x.slice(k.length) }, d[x])); }, fsKey([col]) + '/');
const form = async p => ({ words: await p.evaluate(() => (document.querySelector('[data-k="n-text"]') || {}).value), msg: await txt(p, '.n-edit') || '' });
async function editor(b, o) {
  const p = await L.open(b, '#/prep', Object.assign({ wait: 1500 }, o));
  await L.chef(p, 'pings'); await L.settle(p, 400);
  return p;
}
async function save(p) { await p.click('[data-p="n-save"]', { timeout: 3000 }).catch(() => {}); await L.settle(p, 800); }

(async () => {
  const b = await L.start();
  let p;
  for (const [col, x, name] of [['notes', {}, 'a ping'], ['notes', { start: yesterday }, 'a ping started yesterday'], ['directnotes', { to: 'ann' }, 'a ping for one person']]) {
    p = await editor(b, { extra: { [fsKey([col, 'n1'])]: ping(x) } });
    await p.click('[data-p="n-edit"]'); await L.settle(p, 200);
    await p.fill('[data-k="n-text"]', 'New words');
    // another device removes it; this one has not read that yet
    await p.evaluate(k => window.__fake.write(k, Object.assign({}, window.__fake.dump()[k], { removed: true })), fsKey([col, 'n1']));
    await save(p);
    let all = await docs(p, col), old = all.find(d => d.id === 'n1'), f = await form(p);
    ok(old.removed === true && all.length === 1, name + ' removed elsewhere stays removed (' + old.removed + ')');
    ok(f.words === 'New words' && /This ping was removed\. Your words are still here/.test(f.msg), name + ': the words stay and the chef is told (' + f.words + ')');
    ok(await txt(p, '[data-p="n-save"]') === 'Save ping', name + ': the button says Save ping');
    await save(p);
    all = await docs(p, col); const neu = all.find(d => d.id !== 'n1');
    ok(!!neu && neu.text === 'New words' && neu.removed === false && all.find(d => d.id === 'n1').removed === true, name + ': a second Save sends the words as a new ping');
    ok(p.errors.length === 0, name + ': no page errors ' + p.errors.join(' | '));
    await p.context().close();
  }

  // no answer to the removed check (weak signal): a change still saves, and a removed ping still stays removed
  for (const gone of [false, true]) {
    p = await editor(b, { extra: { [fsKey(['notes', 'n1'])]: ping() } });
    await p.click('[data-p="n-edit"]'); await L.settle(p, 200);
    await p.fill('[data-k="n-text"]', 'New words');
    await p.evaluate(k => { window.__fake.failReads = /notes\/n1$/; if (k) window.__fake.write(k, Object.assign({}, window.__fake.dump()[k], { removed: true })); }, gone ? fsKey(['notes', 'n1']) : '');
    await save(p);
    const one = (await docs(p, 'notes'))[0];
    ok(one.text === 'New words' && one.removed === gone, 'no answer to the check, ' + (gone ? 'removed elsewhere: it stays removed' : 'not removed: the change saves') + ' (' + one.text + ', ' + one.removed + ')');
    ok(p.errors.length === 0, 'no answer: no page errors ' + p.errors.join(' | '));
    await p.context().close();
  }

  // the removed check never holds or drops a save: it stalls, and a lock lands straight after Save changes
  const at4 = L.NOW + 14 * 3600000;   // 04:00 tomorrow, when the daily lock falls
  for (const [name, o, wait] of [['daily lock', { clock: at4 - 20000 }, 30000], ['idle lock', {}, 3600000]]) {
    p = await editor(b, Object.assign({ deviceMode: 'shared', extra: { [fsKey(['notes', 'n1'])]: ping({ until: '2027-01-05' }) } }, o));
    await p.click('[data-p="n-edit"]'); await L.settle(p, 200);
    await p.fill('[data-k="n-text"]', 'New words');
    await p.evaluate(() => { window.__fake.stall = /notes\/n1$/; });
    await p.click('[data-p="n-save"]');
    await p.clock.fastForward(wait); await L.settle(p, 800);
    const one = (await docs(p, 'notes'))[0];
    ok(await p.evaluate(() => window.LK_PREP.state.privacyLocked), name + ': the screen locked');
    ok(one.text === 'New words', name + ' with the check stalled: the correction was sent (' + one.text + ')');
    ok(p.errors.length === 0, name + ': no page errors ' + p.errors.join(' | '));
    await p.context().close();
  }

  p = await editor(b, { extra: { [fsKey(['notes', 'n1'])]: ping() } });
  await p.click('[data-p="n-edit"]'); await L.settle(p, 200);
  await p.fill('[data-k="n-text"]', 'New words');
  await p.evaluate(k => {
    window.__fake.write(k, Object.assign({}, window.__fake.dump()[k], { removed: true }));
  }, fsKey(['notes', 'n1']));
  await save(p); await p.clock.runFor(3000); await L.settle(p, 500);
  ok((await form(p)).words === 'New words', 'after Saved would have closed: the words are still in the box');
  await p.context().close();

  // the check answers late. Each case: Save changes with the check held, the ping removed elsewhere
  const n1 = fsKey(['notes', 'n1']);
  const late = async o => {
    const q = await editor(b, Object.assign({ extra: { [n1]: ping({ until: '2027-01-05' }) } }, o));
    await q.click('[data-p="n-edit"]'); await L.settle(q, 200);
    await q.fill('[data-k="n-text"]', 'New words');
    await q.evaluate(k => { window.__fake.holdReads = /notes\/n1$/; window.__fake.write(k, Object.assign({}, window.__fake.dump()[k], { removed: true })); }, n1);
    return q;
  };
  const run = async (q, ms) => { await q.clock.runFor(ms || 600); await L.settle(q, 500); };
  const btn = q => q.evaluate(() => { const e = document.querySelector('[data-p="n-save"]'); return e ? e.textContent.trim() + (e.disabled ? ' (off)' : '') : 'no form'; });
  const told = async q => /This ping was removed\./.test((await form(q)).msg);

  p = await late();
  await save(p); await run(p, 3000);
  await p.evaluate(() => window.__fake.releaseReads()); await run(p);
  ok((await form(p)).words === 'New words' && await told(p), 'answer after the form closed: the words come back and the chef is told (' + await btn(p) + ')');
  ok(p.errors.length === 0, 'late answer: no page errors ' + p.errors.join(' | '));
  await p.context().close();

  p = await late();
  await save(p);
  await p.fill('[data-k="n-text"]', 'Newer words');
  await p.evaluate(() => { window.__fake.mode = 'hold'; });
  await save(p);
  await p.evaluate(() => { window.__fake.mode = 'ok'; window.__fake.releaseReads(1); }); await run(p);
  await p.evaluate(() => window.__fake.release()); await run(p);
  await p.evaluate(() => window.__fake.releaseReads()); await run(p);
  ok(!/Saving/.test(await btn(p)) && (await form(p)).words === 'Newer words' && await told(p), 'first answer while a second save is out: not stuck on Saving, told by the second (' + await btn(p) + ')');
  await save(p);
  ok((await docs(p, 'notes')).some(d => d.id !== 'n1' && d.text === 'Newer words'), 'and Save sends the words as a new ping');
  ok(p.errors.length === 0, 'second save: no page errors ' + p.errors.join(' | '));
  await p.context().close();

  // removed, the write still out, a lock, the same chef back, then the write's answer
  p = await late({ deviceMode: 'shared' });
  await p.evaluate(() => { window.__fake.mode = 'hold'; });
  await p.click('[data-p="n-save"]'); await run(p);
  await p.evaluate(() => { window.__fake.mode = 'ok'; window.__fake.releaseReads(); }); await run(p);
  await p.evaluate(() => window.LK_PREP.nightLock()); await run(p);
  await p.fill('#pf1', '1111'); await run(p, 3000);
  await p.evaluate(() => window.__fake.release()); await run(p, 3000);
  await p.evaluate(() => { location.hash = '#/prep'; }); await run(p);
  if (!await p.$('.n-edit')) { await L.chef(p, 'pings'); await run(p); }
  ok(!/Saving/.test(await btn(p)) && (await form(p)).words === 'New words' && await told(p), 'lock and back before the answer: the words are there, told, not on Saving (' + await btn(p) + ', ' + (await form(p)).words + ')');
  ok(p.errors.length === 0, 'lock: no page errors ' + p.errors.join(' | '));
  await p.context().close();

  // saved at 23:55, corrected, then Save tapped after midnight
  p = await editor(b, { clock: LATE });
  await p.click('[data-p="n-new"]'); await p.fill('[data-k="n-text"]', 'Fryer two is out'); await save(p);
  await p.fill('[data-k="n-text"]', 'Fryer one is out');
  await p.clock.runFor(8 * 60000); await L.settle(p, 1000);
  ok((await txt(p, '.nt-whenline') || '').includes('Shows:'), 'past midnight: the form is still open');
  await save(p);
  let all = await docs(p, 'notes');
  ok(all.length === 1 && all[0].text === 'Fryer one is out', 'past midnight: Save sends the correction to the same ping (' + all.map(d => d.text).join(', ') + ')');
  ok(p.errors.length === 0, 'correction: no page errors ' + p.errors.join(' | '));
  await p.context().close();

  // typed before midnight, first saved after it: that day has passed, and the screen says so
  p = await editor(b, { clock: LATE });
  await p.click('[data-p="n-new"]'); await p.fill('[data-k="n-text"]', 'Fryer two is out');
  await p.clock.runFor(8 * 60000); await L.settle(p, 1000);
  await p.click('[data-p="n-schedule"]'); await p.click('[data-p="n-schedule"]'); await L.settle(p, 300);   // any tap draws the form again
  await save(p);
  ok((await docs(p, 'notes')).length === 0 && /That day has passed\. Pick today or a later day\./.test((await form(p)).msg), 'never saved, past midnight: nothing sent and the reason shows');
  await p.click('[data-p="n-quick"][data-v="0"]'); await save(p);
  ok((await docs(p, 'notes')).length === 1, 'never saved, past midnight: Today, then Save sends it');
  ok(p.errors.length === 0, 'new ping: no page errors ' + p.errors.join(' | '));
  await p.context().close();

  await b.close();
  R.forEach(r => console.log(r));
  const bad = R.filter(r => r.startsWith('FAIL')).length;
  console.log(bad + ' failed of ' + R.length);
  process.exit(bad ? 1 : 0);
})();
