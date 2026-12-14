// Proof (14 Dec 2026): the owner chose amber for a missed cleaning job in Records. Records' own "Missed:" line above
// the jobs by section was failure red while the block below it showed the same miss as attention. Now both are
// attention: the line has the block's orange edge in bold ink, and the night's "Cleaning: 3 missed" in the Records
// list is bold small orange. Made-up people and jobs.
// cd tests && npm run prove -- records-missed-amber
const DAY = 86400000;
function fixture(L) {
  const DOM = +L.ymd(new Date(L.NOW)).slice(8), NOW = DOM <= 22 ? L.NOW - DOM * DAY : L.NOW;
  const day = n => L.ymd(new Date(NOW - n * DAY)), y = day(1);
  const key = (...p) => ['kitchens', L.PIN, ...p].join('/');
  const whole = o => Object.assign({ cv: 2, due: 52, done: 47, miss: [], missN: 0, unable: [], unableN: 0, wait: [], waitN: 0, ev: 4, evRec: 4, r: [], rN: 0, rn: { due: 0, done: 0, miss: 0, unable: 0, wait: 0 } }, o);
  const last = whole({ done: 47, miss: ['Clean behind the pizza ovens', 'Clean the shelves above the pass', 'Fryer oil change'], missN: 3,
    r: [{ k: 'w1', t: 'Clean behind the pizza ovens', s: 'hot', sn: 'Hot side', st: 'm' }, { k: 'w4', t: 'Clean out the fridges', s: 'hot', sn: 'Hot side', st: 'd', by: 'Lou', at: '21:40' },
      { k: 'w2', t: 'Clean the shelves above the pass', s: '', sn: '', st: 'm' }, { k: 'w3', t: 'Clean the drawers', s: 'grill', sn: 'Grill', st: 'd', by: 'Bo', at: '22:05' }],
    rN: 4, rn: { due: 4, done: 2, miss: 2, unable: 0, wait: 0 }, ro: [{ s: 'hot', k: 'l', pk: 1, w: [{ n: 'Lou', sh: 'dinner', by: 'p' }] }] });
  const rows = []; for (let i = 30; i >= 1; i--) { const d = day(i);
    rows.push({ day: d, p: { n: 20, w: 18, t: 17, r: 2, sec: {}, mins: {}, who: {} }, w: { n: 0, reason: {}, sec: {}, items: [] }, x: { out: 0, in: 0 }, fs: { v: 1, del: [], c: d === y ? last : whole({}), cool: { k: 'none' } } }); }
  const board = { v: 1, generation: 'g1', at: NOW - 11 * 3600000, from: day(30), to: y, days: rows, cleanFrom: day(25), needs: { links: 0 } };
  return { NOW, extra: { [key('analysis', 'dashboard')]: board, [key('analysis', 'health')]: { at: NOW - 11 * 3600000, status: 'ok' },
    [key('config', 'main')]: { ...L.seed()[key('config', 'main')], kitSecs: [{ id: 'hot', name: 'Hot larder', was: ['Hot side'] }, { id: 'grill', name: 'Grill' }], kitShifts: [{ id: 'dinner', name: 'Dinner', from: 960, to: 1320 }] } } };
}
const look = p => p.evaluate(() => {
  const v = document.querySelector('.rec-dayv'), line = v && [...v.querySelectorAll('.rec-clean > .rec-line')].find(e => /^Missed:/.test(e.textContent));
  const block = v && v.querySelector('.rec-miss'), probe = document.createElement('span'); probe.className = 'rec-adv'; document.body.appendChild(probe);
  const red = getComputedStyle(probe).color; probe.remove();
  const s = line && getComputedStyle(line);
  return { text: line ? line.textContent : '', ink: s ? s.color : '', edge: s ? s.borderLeftColor : '', edgeW: s ? s.borderLeftWidth : '', blockEdge: block ? getComputedStyle(block).borderLeftColor : '', red };
});
module.exports = {
  title: 'Records: a missed cleaning job is amber, not red',
  asked: 'One night showed a missed section twice: Records\' own "Missed:" line in failure red, and the block below it in amber. The owner chose amber for both.',
  async run(P) {
    const { L, b } = P;
    const F = fixture(L);
    const p = await L.open(b, '#/admin', { clock: F.NOW, admin: true, adminPage: '', who: '', width: 390, height: 844, extra: F.extra, wait: 1800 });
    await L.waitFor(p, () => !!document.querySelector('.dsh-need-miss button'), null, 8000).catch(() => {});
    await P.step('The Inbox: last night\'s missed weekly and monthly cleaning jobs, then Open that night', p, async () => { await L.settle(p, 300); });
    await P.step('That night in Records: the "Missed:" line and the Hot larder block below it', p, async () => {
      await p.evaluate(() => document.querySelector('.dsh-need-miss button').click());
      await L.waitFor(p, () => !!document.querySelector('#rec-clean-sec'), null, 8000).catch(() => {});
      await p.evaluate(() => { const e = [...document.querySelectorAll('.rec-clean > .rec-line')].find(x => /^Missed:/.test(x.textContent)) || document.querySelector('.rec-clean');
        if (e) window.scrollTo(0, e.getBoundingClientRect().top + window.scrollY - 140); });
      await L.settle(p, 400);
    });
    const v = await look(p);
    await P.check('The "Missed:" line names the three jobs, as before', async () => /^Missed: Clean behind the pizza ovens, Clean the shelves above the pass, Fryer oil change\.$/.test(v.text));
    await P.check('The "Missed:" line is not failure red', async () => /^rgb/.test(v.red) && !!v.ink && v.ink !== v.red);
    await P.check('It has the same orange edge as the block below it', async () => v.edgeW === '4px' && v.edge === v.blockEdge);
    await P.step('Back to the Records list: last night\'s row says "Cleaning: 3 missed"', p, async () => {
      await p.evaluate(() => { const bk = document.querySelector('[data-p="rec-back"]'); if (bk) bk.click(); });
      await L.waitFor(p, () => !!document.querySelector('.rec-dayrow'), null, 6000).catch(() => {});
      await p.evaluate(() => { const n = [...document.querySelectorAll('.rec-dayrow span')].find(e => /^Cleaning: 3 missed$/.test(e.textContent));
        const r = n && n.closest('.rec-dayrow'); if (r) window.scrollTo(0, r.getBoundingClientRect().top + window.scrollY - 300); });
      await L.settle(p, 300);
    });
    await P.check('In the list, "Cleaning: 3 missed" is bold orange, not failure red', async () => p.evaluate(() => {
      const n = [...document.querySelectorAll('.rec-dayrow span')].find(e => /^Cleaning: 3 missed$/.test(e.textContent)), probe = document.createElement('span');
      probe.className = 'rec-adv'; document.body.appendChild(probe); const red = getComputedStyle(probe).color; probe.remove();
      return !!n && getComputedStyle(n).color !== red && +getComputedStyle(n).fontWeight >= 700;
    }));
    await P.check('No sideways scroll and no page errors', async () => !(await L.overflow(p)) && p.errors.length === 0);
  }
};
