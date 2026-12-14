/* Previews for the newer recipe card (14 Dec 2026, docs/recipe-newer-card-options/brief.md).
   Opens the real book in the click-test stand-in (no Firebase, nothing written to the real book) as a made-up head chef
   with two older copies of recipes the book file has changed since (aioli and burger), then draws each design's pieces
   into the page with the book's own classes. These are Preview pictures: the book is not changed.
   Run from tests/: cp ../docs/recipe-newer-card-options/shoot.cjs zz-rnc.test.js && npm test -- zz-rnc; rm zz-rnc.test.js */
const path = require('path'), fs = require('fs');
const root = path.resolve(process.cwd(), '..');
const L = require(path.join(root, 'tests/lib'));
const out = path.join(root, 'docs/recipe-newer-card-options/previews');
fs.mkdirSync(out, { recursive: true });
const fsKey = p => ['kitchens', L.PIN].concat(p).join('/');
const P = (id, name, role) => ({ id, name, role, add: true, tick: true, del: role !== 'staff', active: true });
const cfg = () => ({ [fsKey(['config', 'main'])]: { people: [P('sam', 'Sam', 'sous'), P('ann', 'Ann', 'head'), P('bo', 'Bo', 'staff')], headId: 'ann', sousIds: ['sam', 'ann'], pingIds: ['sam', 'ann'], showBadges: true } });
global.window = {}; require(path.join(root, 'js/data.js'));
const file = id => JSON.parse(JSON.stringify(global.window.LK_DATA.recipes.find(r => r.id === id)));
const aioli = Object.assign(file('aioli'), { yield: '[An older yield from the book]' });
const burger = Object.assign(file('burger'), { name: file('burger').name + ' (older)' });
const doc = (r, v) => ({ r, v, upd: Date.UTC(2026, 10, 2, 3), by: 'ann', src: 'book', base: 'abcd1234', removed: false, off: false });
const extra = Object.assign(cfg(), { [fsKey(['book', 'index'])]: { r: { burger: 4, aioli: 7 } }, [fsKey(['recipes', 'burger'])]: doc(burger, 4), [fsKey(['recipes', 'aioli'])]: doc(aioli, 7) });
const W = { phone: [390, 844], laptop: [1280, 800] };
const ONLY = (process.env.ONLY || '').split(',').filter(Boolean);

// ---- the pieces each design draws ----
const draw = {
  // A and B: the editor's "The book file" block becomes one quiet line in kitchen words, with the way back
  editorLine(mode) {
    const sec = [...document.querySelectorAll('.mg-sec')].find(s => /The book file/.test(s.textContent));
    const html = mode === 'C'
      ? '<h3 class="h3">A newer card</h3><p>This recipe card was updated on 13 Dec. The book still shows your version 7 from 2 Nov.</p><div class="btn-row"><button type="button" class="btn dark">Show the newer card</button><button type="button" class="btn">Keep mine</button></div><p class="hint">Your version stays in Earlier versions either way.</p>'
      : '<h3 class="h3">Showing the newer card</h3><p>This recipe card was updated on 13 Dec' + (mode === 'B' ? ', and the book switched to it overnight' : '') + '. Your version 7 from 2 Nov is kept.</p><div class="btn-row"><button type="button" class="btn">Use my version again</button></div><p class="hint">Staff see the newer card. Use my version again puts yours back for everyone.</p>';
    const note = [...document.querySelectorAll('.box.beige[role="note"]')].find(x => /book file changed/i.test(x.textContent));
    if (note) { if (mode === 'C') { note.innerHTML = '<span class="label">A newer card</span><div>This recipe card was updated on 13 Dec. Staff still see your version 7 from 2 Nov. Choose at the end of the form.</div>'; } else note.remove(); }
    if (sec) { sec.innerHTML = html; sec.setAttribute('data-pv', '1'); }
    else { const s = document.createElement('section'); s.className = 'set-block mg-sec'; s.innerHTML = html; (document.querySelector('.mg-ch, #mg-name') || document.body).closest('form, main, .mg, body').prepend(s); }
  },
  // A and B: the list row's state words
  listRow(mode) {
    const to = mode === 'C' ? 'Newer card waiting' : 'Newer card showing';
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); const hits = [];
    while (w.nextNode()) if (/Book file changed/.test(w.currentNode.nodeValue)) hits.push(w.currentNode);
    hits.forEach(n => { n.nodeValue = n.nodeValue.replace(/Book file changed/g, to); });
    if (mode !== 'C') document.querySelectorAll('.mg-row a').forEach(a => { if (/aioli|burger/.test(a.getAttribute('href'))) { const w2 = document.createTreeWalker(a, NodeFilter.SHOW_TEXT); while (w2.nextNode()) w2.currentNode.nodeValue = w2.currentNode.nodeValue.replace(/Changed here, version \d+/, 'Your version kept'); } });
  },

  // The mix (A's taken list + the skeptic's split + quiet words): aioli was taken by itself, burger waits for a choice
  mixList() {
    document.querySelectorAll('.mg-row').forEach(r => { const a = r.querySelector('a'); if (!a || !/\/(aioli|burger)$/.test(a.getAttribute('href'))) r.style.display = 'none'; });
    const cnt = [...document.querySelectorAll('p, span, div')].find(e => !e.children.length && /^\d+ recipes$/.test(e.textContent.trim())); if (cnt) cnt.textContent = '2 recipes (filtered for this picture)';
    document.querySelectorAll('.mg-row a').forEach(a => {
      const id = a.getAttribute('href').split('/').pop();
      const w2 = document.createTreeWalker(a, NodeFilter.SHOW_TEXT); const ns = []; while (w2.nextNode()) ns.push(w2.currentNode);
      ns.forEach(n => {
        if (id === 'aioli') n.nodeValue = n.nodeValue.replace(/Changed here, version \d+/, 'Newer card showing').replace(/Book file changed/, '');
        if (id === 'burger') n.nodeValue = n.nodeValue.replace(/Book file changed/, 'Newer card waiting');
      });
      if (id === 'aioli') [...a.querySelectorAll('span, small, em, b')].filter(e => !e.children.length && !e.textContent.trim()).forEach(e => e.remove());
    });
    const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); const hs = []; while (tw.nextNode()) if (/Book file changed · \d+/.test(tw.currentNode.nodeValue)) hs.push(tw.currentNode);
    hs.forEach(n => { n.nodeValue = n.nodeValue.replace(/Book file changed · \d+/, 'Newer card waiting · 1'); });
  },
  mixEditorAuto() {
    const note = [...document.querySelectorAll('.box.beige[role="note"]')].find(x => /book file changed/i.test(x.textContent)); if (note) note.remove();
    const sec = [...document.querySelectorAll('.mg-sec')].find(s => /The book file/.test(s.textContent));
    if (sec) { sec.setAttribute('data-pv', '1'); sec.innerHTML = '<h3 class="h3">Showing the newer card</h3><p>This recipe card was updated on 13 Dec, after your version 7 from 2 Nov, and the book switched to it. Your version is kept.</p><div class="btn-row"><button type="button" class="btn">Use my version again</button></div><p class="hint">Staff see the newer card. Your version stays in Earlier versions either way.</p>'; }
  },
  mixEditorWait() {
    const note = [...document.querySelectorAll('.box.beige[role="note"]')].find(x => /book file changed/i.test(x.textContent));
    if (note) note.innerHTML = '<span class="label">A newer card is waiting</span><div>This recipe card was updated on 13 Dec, but your change of 2 Nov was not in it. Staff still see yours. Choose in Earlier versions.</div>';
    const sec = [...document.querySelectorAll('.mg-sec')].find(s => /The book file/.test(s.textContent));
    if (sec) { sec.setAttribute('data-pv', '1'); sec.innerHTML = '<h3 class="h3">A newer card is waiting</h3><p>The card was updated on 13 Dec without your change of 2 Nov. Staff still see your version 4.</p><div class="btn-row"><button type="button" class="btn">Show the newer card</button><button type="button" class="btn">Keep mine</button></div><p class="hint">Your version stays in Earlier versions either way. Keep mine puts your change into the card tonight.</p>'; }
  },
  mixToday() { return row('To look at', 'dsh-tag-att', '1 recipe card has a newer version waiting', 'Chicken Burger was updated on 13 Dec without your change of 2 Nov. Staff still see yours.', 'Choose', false); },
  // B: one quiet row on the head chef's Today, the morning after
  todayB() { return row('Updated', 'dsh-tag-flat', 'Overnight 2 recipe cards switched to the newer card', 'Aioli and Chicken Burger were updated on 13 Dec. Your earlier versions are kept.', 'See them', false); },
  // C: one attention row on Today, a choice for the head chef
  todayC() { return row('To look at', 'dsh-tag-att', '2 recipe cards have a newer version', 'Aioli and Chicken Burger were updated on 13 Dec. Staff still see your older versions.', 'Show the newer cards', true); },
  // C: the list filtered, with one button for all
  listC() {
    const list = document.querySelector('.mg-list, ul.mg-rows, .mg-row') && document.querySelector('.mg-row').parentElement;
    if (!list) return;
    const bar = document.createElement('div'); bar.className = 'set-block'; bar.setAttribute('data-pv', '1');
    bar.innerHTML = '<p><b>2 cards have a newer version.</b> Staff still see your older ones.</p><div class="btn-row"><button type="button" class="btn dark">Show the newer card on all 2</button></div><p class="hint">Or open one to compare. Your versions stay in Earlier versions.</p>';
    list.before(bar);
  }
};
function row(tag, tagCls, title, detail, label, filled) {
  const li = document.createElement('li'); li.className = 'dsh-need ' + (filled ? 'dsh-need-att' : 'dsh-need-info');
  li.innerHTML = '<span class="dsh-need-mark" aria-hidden="true"></span><div><p class="dsh-tag ' + tagCls + '">' + tag + '</p><p class="dsh-need-title">' + title + '</p><p class="dsh-need-detail">' + detail + '</p></div><button type="button" class="btn' + (filled ? ' dark' : '') + '">' + label + '</button>';
  let ul = document.querySelector('.dsh-need-list');
  if (!ul) {
    const host = [...document.querySelectorAll('section.set-block')].find(x => /Today at a glance/.test((x.querySelector('h3') || {}).textContent || ''));
    const sec = document.createElement('section'); sec.className = 'dsh-panel dsh-needs';
    sec.innerHTML = '<div class="dsh-panel-head"><h3 class="a-ch-h">What needs you</h3><span class="hint">1 to look at</span></div><ul class="dsh-need-list"></ul>';
    if (host) host.before(sec); else document.body.prepend(sec);
    ul = sec.querySelector('ul');
  }
  ul.prepend(li);
}

async function shot(p, name) {
  await L.settle(p, 250);
  const m = await p.evaluate(() => ({ overflow: document.documentElement.scrollWidth - innerWidth }));
  await p.screenshot({ path: path.join(out, name + '.png') });
  return m;
}
async function go(p, hash) { await p.evaluate(h => { location.hash = h; }, hash); await L.settle(p, 500); }

(async () => {
  const b = await L.start();
  const meas = {};
  for (const [w, vp] of Object.entries(W)) {
    const p = await L.open(b, '#/manage', { who: 'ann', extra, wait: 1400, width: vp[0], height: vp[1], scale: 2 });
    if (p.setViewportSize) await p.setViewportSize({ width: vp[0], height: vp[1] });
    await L.waitFor(p, () => !!(window.LK_RX && window.LK_RX.change('aioli')) && !!document.querySelector('.mg-row a[href="#/manage/r/aioli"]'), null, 8000).catch(() => {});
    const runs = [
      ['base-list', '#/manage', async () => { await p.evaluate(() => { const c = document.querySelector('.mg-need [data-v="filechanged"]'); if (c) c.click(); }); await L.settle(p, 300); }],
      ['base-editor', '#/manage/r/aioli', async () => { await p.evaluate(() => { const s = [...document.querySelectorAll('.mg-sec')].find(x => /The book file/.test(x.textContent)); if (s) s.scrollIntoView(); }); }],
      ['base-hist', '#/manage/r/aioli', async () => { await p.evaluate(() => { const b = document.querySelector('.mg-chb[data-v="hist"]'); if (b) b.click(); }); await L.settle(p, 400); await p.evaluate(() => { const s = [...document.querySelectorAll('.mg-sec')].find(x => /The book file/.test(x.textContent)); if (s) { s.setAttribute('data-pv', '1'); } }); }],
      ['base-card', '#/r/aioli', null],
      ['base-chef', '#/chef', null],
      ['a-editor', '#/manage/r/aioli', async () => { await p.evaluate(() => { const b = document.querySelector('.mg-chb[data-v="hist"]'); if (b) b.click(); }); await L.settle(p, 400); await p.evaluate(() => { const s = [...document.querySelectorAll('.mg-sec')].find(x => /The book file/.test(x.textContent)); if (s) s.scrollIntoView(); }); await p.evaluate(draw.editorLine.toString().replace(/^editorLine/, 'function') ? `(${draw.editorLine.toString().replace(/^editorLine/, 'function')})('A')` : ''); }],
      ['a-list', '#/manage', async () => { await p.evaluate(() => { const c = document.querySelector('.mg-need [data-v="filechanged"]'); if (c) c.click(); }); await L.settle(p, 300); await p.evaluate(`(${draw.listRow.toString().replace(/^listRow/, 'function')})('A')`); }],
      ['b-chef', '#/chef', async () => { await p.evaluate(`var row=${row.toString()};(${draw.todayB.toString().replace(/^todayB/, 'function')})()`); }],
      ['b-editor', '#/manage/r/aioli', async () => { await p.evaluate(() => { const b = document.querySelector('.mg-chb[data-v="hist"]'); if (b) b.click(); }); await L.settle(p, 400); await p.evaluate(() => { const s = [...document.querySelectorAll('.mg-sec')].find(x => /The book file/.test(x.textContent)); if (s) s.scrollIntoView(); }); await p.evaluate(`(${draw.editorLine.toString().replace(/^editorLine/, 'function')})('B')`); }],
      ['c-chef', '#/chef', async () => { await p.evaluate(`var row=${row.toString()};(${draw.todayC.toString().replace(/^todayC/, 'function')})()`); }],
      ['c-list', '#/manage', async () => { await p.evaluate(() => { const c = document.querySelector('.mg-need [data-v="filechanged"]'); if (c) c.click(); }); await L.settle(p, 300); await p.evaluate(`(${draw.listRow.toString().replace(/^listRow/, 'function')})('C')`); await p.evaluate(`(${draw.listC.toString().replace(/^listC/, 'function')})()`); }],
      ['c-editor', '#/manage/r/aioli', async () => { await p.evaluate(() => { const b = document.querySelector('.mg-chb[data-v="hist"]'); if (b) b.click(); }); await L.settle(p, 400); await p.evaluate(() => { const s = [...document.querySelectorAll('.mg-sec')].find(x => /The book file/.test(x.textContent)); if (s) s.scrollIntoView(); }); await p.evaluate(`(${draw.editorLine.toString().replace(/^editorLine/, 'function')})('C')`); }],
      ['mix-list', '#/manage', async () => { await p.evaluate(() => { document.querySelector('.mg-q, #mg-q') && 0; }); await p.evaluate(`(${draw.mixList.toString().replace(/^mixList/, 'function')})()`); await p.evaluate(() => { const r = document.querySelector('.mg-row'); if (r) r.setAttribute('data-pv', '1'); }); }],
      ['mix-editor-auto', '#/manage/r/aioli', async () => { await p.evaluate(() => { const b = document.querySelector('.mg-chb[data-v="hist"]'); if (b) b.click(); }); await L.settle(p, 400); await p.evaluate(`(${draw.mixEditorAuto.toString().replace(/^mixEditorAuto/, 'function')})()`); }],
      ['mix-editor-wait', '#/manage/r/burger', async () => { await p.evaluate(() => { const b = document.querySelector('.mg-chb[data-v="hist"]'); if (b) b.click(); }); await L.settle(p, 400); await p.evaluate(`(${draw.mixEditorWait.toString().replace(/^mixEditorWait/, 'function')})()`); }],
      ['mix-chef', '#/chef', async () => { await p.evaluate(`var row=${row.toString()};(${draw.mixToday.toString().replace(/^mixToday/, 'function')})()`); }],
    ];
    for (const [name, hash, fn] of runs) {
      if (ONLY.length && !ONLY.includes(name)) continue;
      await go(p, '#/');
      await go(p, hash);
      if (/editor/.test(name)) await L.waitFor(p, () => !!document.getElementById('mg-name'), null, 6000).catch(() => {});
      if (fn) await fn();
      await p.evaluate(() => { const e = document.querySelector('[data-pv]'); if (!e) return; const ch = e.closest('[data-ch]'); if (ch && ch.hidden !== undefined) { const b = document.querySelector('.mg-chb[data-v="' + ch.getAttribute('data-ch') + '"]'); if (b) b.click(); } });
      await L.settle(p, 300);
      await p.evaluate(() => { const e = document.querySelector('[data-pv]'); if (e) e.scrollIntoView({ block: 'center' }); });
      meas[name + '-' + w] = await shot(p, name + '-' + w);
    }
    console.log((p.errors && p.errors.length ? 'FAIL page errors ' + p.errors.join(' | ') : 'PASS no page errors') + ' at ' + w);
    await p.context().close();
  }
  fs.writeFileSync(path.join(out, 'measures.json'), JSON.stringify(meas, null, 1));
  console.log('PASS previews written');
  await b.close();
  console.log('0 failed of 1');
})().catch(e => { console.log('FAIL ' + (e && e.stack || e)); process.exit(1); });
