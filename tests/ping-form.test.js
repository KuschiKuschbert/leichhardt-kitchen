// The ping form on two awkward saves (31 Dec 2026). A change to a ping removed on another device never brings it back. Past midnight the Save button works, or the screen says why it cannot.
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
  // the other device's Remove, then its Undo, around this chef's Save changes: the ping never comes back by itself, and
  // there is never a second copy of it
  for (const [col, x, name] of [['notes', {}, 'a ping'], ['directnotes', { to: 'ann' }, 'a ping for one person']]) {
    p = await editor(b, { extra: { [fsKey([col, 'n1'])]: ping(x) } });
    await p.click('[data-p="n-edit"]'); await L.settle(p, 200);
    await p.fill('[data-k="n-text"]', 'New words');
    const remove = gone => p.evaluate(a => window.__fake.write(a.k, Object.assign({}, window.__fake.dump()[a.k], { removed: a.gone })), { k: fsKey([col, 'n1']), gone });
    await remove(true);   // this device has not read that yet
    await save(p);
    let all = await docs(p, col);
    ok(all.length === 1 && all[0].removed === true, name + ' removed elsewhere stays removed (' + all[0].removed + ')');
    await remove(false);
    // whatever the form offers now, a chef might tap it
    if (await txt(p, '[data-p="n-save"]') === 'Save ping') await save(p);
    all = await docs(p, col);
    ok(all.length === 1 && all[0].removed === false && all[0].text === 'New words', name + ': after Undo there is one ping, with the new words (' + all.length + ')');
    ok(p.errors.length === 0, name + ': no page errors ' + p.errors.join(' | '));
    await p.context().close();
  }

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
