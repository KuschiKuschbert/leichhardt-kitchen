// Mark all returned (owner, 3 Dec 2026, docs/transfer-returns.md): a loan card with two or more items out has one
// button that returns every item in one write, each with who and when, and one Undo puts them all back. A card with
// one item keeps only its own Mark returned. Made-up venues and stock; the test clock is 14:00 in Brisbane.
const L = require('./lib');
const { R, ok } = L.results();
const old = L.ymd(new Date(L.NOW - 5 * 86400000));
const root = 'kitchens/' + L.PIN + '/';
const at = L.NOW - 5 * 86400000;
const rec = (text, amount, unit, x) => Object.assign({ dir: 'out', venue: 'Other venue', person: 'Jo', text, amount, unit, note: '', addedBy: 'Bo', addedById: 'bo', addedAt: at, deleted: false, by: 'bo' }, x || {});
const lines = { butter: rec('Butter', 2, 'kg'), cream: rec('Cream', 4, 'L', { addedAt: at + 20000 }), eggs: rec('Eggs', 30, 'each', { venue: 'Third venue', addedAt: at + 3600000 }) };
const src = id => root + 'transfers/' + old + '/lines/' + id, idx = id => root + 'transferOpen/' + old + '_' + id;
const extra = {};
Object.keys(lines).forEach(id => { extra[src(id)] = lines[id]; extra[idx(id)] = { date: old, lineId: id, record: lines[id], open: true }; });
const ALL = '.tr-outstanding [data-p="tr-return-all"]';

(async () => {
  const b = await L.start();
  for (const width of [390, 1280]) {
    const p = await L.open(b, '#/transfers', { extra, who: 'ann', width, wait: 1200 });
    await L.waitFor(p, () => document.querySelectorAll('.tr-outstanding .tr-card').length === 2, null, 8000);
    const btns = await p.$$eval(ALL, els => els.map(e => ({ t: e.textContent.trim(), h: e.getBoundingClientRect().height, card: e.closest('.tr-card').querySelector('.tr-cv').textContent, label: e.getAttribute('aria-label') })));
    ok(btns.length === 1 && btns[0].t === 'Mark all 2 returned' && /Other venue/.test(btns[0].card) && btns[0].h >= 44, width + ': the two-item card has Mark all 2 returned, 44 px or more; the one-item card has none (' + JSON.stringify(btns) + ')');
    ok(btns[0] && btns[0].label === 'Mark all 2 returned: Butter, Cream', width + ': its label names every item');
    ok((await p.$$('.tr-outstanding [data-p="tr-return"]')).length === 3, width + ': each item keeps its own Mark returned');
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), width + ': no sideways scroll');
    const writes = await p.evaluate(() => window.__fake.writes.length);
    await p.click(ALL);
    await L.waitFor(p, () => /Returned all 2/.test((document.querySelector('.p-toast') || {}).textContent || ''), null, 6000);
    let s = await p.evaluate(() => window.__fake.dump());
    ok(['butter', 'cream'].every(id => s[src(id)].returned === true && s[src(id)].returnedById === 'ann' && s[src(id)].returnedBy === 'Ann' && s[src(id)].returnedAt > 0 && s[idx(id)].open === false), width + ': both lines record who and when, and their open copies close');
    ok(s[src('eggs')].returned !== true && s[idx('eggs')].open === true, width + ': the other card is untouched');
    const batches = await p.evaluate(n => window.__fake.writes.slice(n), writes);
    ok(batches.length === 1 && batches[0].length === 5, width + ': one write: two lines, two open copies and the history stamp (' + batches.map(x => x.length).join(',') + ')');
    ok(/^Returned all 2: Butter, Cream/.test(await L.txt(p, '.p-toast')), width + ': the slip names what came back (' + await L.txt(p, '.p-toast') + ')');
    await L.waitFor(p, () => document.querySelectorAll('.tr-outstanding .tr-card').length === 1, null, 6000);
    ok(/Eggs/.test(await L.txt(p, '.tr-outstanding')) && !/Butter|Cream/.test(await L.txt(p, '.tr-outstanding')), width + ': the returned card leaves Still outstanding');
    await p.click('.p-toast [data-p="toast-act"]');
    await L.waitFor(p, () => document.querySelectorAll('.tr-outstanding .tr-card').length === 2, null, 6000);
    s = await p.evaluate(() => window.__fake.dump());
    ok(['butter', 'cream'].every(id => s[src(id)].returned === false && s[idx(id)].open === true), width + ': one Undo puts both back');
    ok(!p.errors.length, width + ': no page errors ' + p.errors.join(' | '));
    await p.context().close();
  }

  // A refused write returns nothing and says so; the button comes back for another try.
  const p = await L.open(b, '#/transfers', { extra, who: 'ann', width: 390, wait: 1200 });
  await L.waitFor(p, () => !!document.querySelector('.tr-outstanding [data-p="tr-return-all"]'), null, 8000);
  await p.evaluate(() => { window.__fake.mode = 'fail'; });
  await p.click(ALL); await L.settle(p, 600);
  const s = await p.evaluate(() => window.__fake.dump());
  ok(['butter', 'cream'].every(id => s[src(id)].returned !== true && s[idx(id)].open === true), 'a refused write returns neither item');
  ok(!/Returned all/.test(await p.evaluate(() => (document.querySelector('.p-toast') || {}).textContent || '')) && !!(await p.$(ALL + ':not([disabled])')), 'no false success, and Mark all is there to try again');
  await p.context().close();

  await b.close();
  L.report(R);
})().catch(e => { console.log(R.join('\n')); console.error(e); process.exit(1); });
