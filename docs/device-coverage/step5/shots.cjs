/* Step 5 of the device coverage plan (30 Nov 2026, docs/device-coverage.md): last week's changes (#880 to #932) at the
   book's five sizes, on the click-test stand-in with synthetic data and made-up people.
     node docs/device-coverage/step5/shots.cjs   (from the repo root, with the click tests' packages installed;
     CHROME=... as for the click tests in a cloud session; OUT=<folder> for the pictures, default this folder's shots/)
   Sizes: a phone (390 x 844, touch), the kitchen tablet (768 x 1024, touch), a laptop (1280 x 900, mouse), a section
   screen (1920 x 1008, touch) and the head chef's computer (1920 x 1008, mouse).
   For each surface and size: a picture of what shows without scrolling, and measurements in metrics.json:
     clip     text cut off or shortened with an ellipsis inside a box that hides overflow
     off      a part that reaches past the right edge of the screen with nothing to scroll it
     covered  a control in view whose middle is under something else (a bar, a sheet, another control)
     small    a control under 44 px either way, at the touch sizes only
     contrast text below WCAG AA against the colour behind it (4.5, or 3 for large text)
     styles   every control's look (fill, words, edge, corners, height, type), for the consistency pass */
const path = require('path'), fs = require('fs'), ROOT = process.cwd();
const OUT = process.env.OUT || path.join(ROOT, 'docs/device-coverage/step5/shots')   // pictures stay out of git; the ones in the findings are copied up a folder;
fs.mkdirSync(OUT, { recursive: true });
const L = require(path.join(ROOT, 'tests/lib')), server = require(path.join(ROOT, 'tests/serve')), F = require(path.join(ROOT, 'tests/supplier-fixtures'));
const M = require(path.join(ROOT, 'js/functions.js')), CS = require(path.join(ROOT, 'js/cleaning-schedule'));
// the head chef's cleaning list loaded (as tests/cleaning-sections.test.js): Grill and Pans jobs on their sections, the rest shared
function cleaningTasks() {
  const x = {}, from = Date.parse('2026-11-01T00:00:00+10:00');
  CS.drafts().concat(CS.packDownDrafts(), CS.sectionDrafts()).forEach(t => {
    const code = t.plan.template, sec = /^sc-grill/.test(code) ? ['grill', 'Grill'] : /^sc-pans/.test(code) ? ['pans', 'Pans'] : null;
    x[['kitchens', L.PIN, 'cleaningTasks', 'clean-template-' + code].join('/')] = Object.assign({}, t, { section: sec ? sec[0] : '', sectionName: sec ? sec[1] : '', shared: !sec,
      root: 'clean-template-' + code, prev: '', next: '', from, until: 253402178400000, at: from, by: 'sam' });
  });
  return x;
}
const K = (...p) => ['kitchens', L.PIN, ...p].join('/'), DAY = 86400000, today = L.ymd(new Date(L.NOW)), day = o => L.ymd(new Date(L.NOW + o * DAY));
const P = (id, name, role) => ({ id, name, role, add: true, tick: true, del: role !== 'staff', active: true });
const base = L.seed(), cfgKey = K('config', 'main');

// One kitchen for most surfaces: four sections, two shifts, a team today, prep lines with a long one, expiry batches.
function kitchen(o = {}) {
  const x = {
    [cfgKey]: Object.assign({}, base[cfgKey], {
      people: [P('ann', 'Ann', 'head'), P('sam', 'Sam', 'sous'), P('bo', 'Bo', 'staff'), P('cy', 'Cy', 'staff'), P('fay', 'Fay', 'staff')],
      headId: 'ann', sousIds: ['sam', 'ann'], pingIds: ['sam', 'ann'], staffIds: ['ann', 'sam', 'bo', 'cy', 'fay'], fnIds: ['fay'], showBadges: true,
      kitSecs: [{ id: 'grill', name: 'Grill' }, { id: 'pans', name: 'Pans' }, { id: 'larder', name: 'Larder' }, { id: 'pastry', name: 'Pastry' }],
      kitShifts: [{ id: 'lunch', name: 'Lunch', from: 600, to: 900 }, { id: 'dinner', name: 'Dinner', from: 960, to: 1320 }],
      staffSee: { cleaning: true }
    }, o.config || {})
  };
  [['Slice onions', 'Larder'], ['Pick herbs and wash the cos lettuce for tonight, keep it wrapped in damp cloth', 'Larder'], ['Reduce the jus', 'Pans'],
   ['Hollandaise', 'Pans', { urgent: true }], ['Portion rump', 'Grill'], ['Skewer the lamb', 'Grill', { done: true, doneBy: 'Bo', doneById: 'bo', doneAt: L.NOW - 600000 }],
   ['Lemon curd', 'Pastry'], ['Pastry cases', 'Pastry'], ['Pumpkin soup', 'Pans']]
    .forEach(([text, station, etc], k) => { x[K('days', today, 'items', 's' + k)] = Object.assign({ text, station, qty: k === 1 ? '2 x 10 L tubs' : '1', recipe: '', addedBy: 'Sam', addedById: 'sam', addedAt: L.NOW - (90 - k) * 60000, done: false, deleted: false }, etc || {}); });
  x[K('team', today)] = { day: today, on: [{ id: 'ann', sh: 'lunch', sec: 'pans' }, { id: 'sam', sh: 'lunch', sec: 'grill' }, { id: 'bo', sh: 'lunch', sec: 'larder' }], br: [], v: 1, at: L.NOW - 3600000, upd: L.NOW - 3600000, by: 'sam' };
  // expiry batches (as tests/prep-expiry.test.js): one two days old, one made today, one in another section
  const tub = (id, made, station, name) => { const sourceDay = day(made), tickAt = L.NOW + made * DAY - 600000;
    x[K('expiryBatches') + '/' + sourceDay + '~' + id + '~' + tickAt] = { sourceDay, sourceId: id, tickAt, name, section: station, category: 'Soups', storage: 'fridge', made: sourceDay, useBy: '', bestBefore: '', checkOn: '', recheckOn: '', qualityOn: '', planDay: '', planId: '', wasteDay: '', recheckNext: '', moreBefore: {}, outcome: '', open: true, v: 1, at: tickAt, by: 'ann', lastOp: 'tick' }; };
  tub('soup-a', -2, 'Pans', 'Pumpkin soup'); tub('soup-b', 0, 'Pans', 'Pumpkin soup'); tub('jus', -3, 'Pans', 'Veal jus reduction for the steak sauce'); tub('curd', -2, 'Pastry', 'Lemon curd');
  return Object.assign(x, L.guides(), o.clean ? cleaningTasks() : {}, o.extra || {});
}

// Functions (as tests/fn-foh-layout.test.js): a busy front of house day
const at = (d, hm) => M.kat(d, M.hmMin(hm));
function fn(o) {
  const date = o.date || today, rounds = (o.rounds || ['18:30']).map(r => ({ at: at(date, r), note: '' }));
  return M.derive({ v: 1, status: o.status || 'confirmed', name: o.name, date, start: at(date, o.start || '13:30'), loc: o.loc || 'Function room', guests: o.guests || 40,
    mode: rounds.length > 1 ? 'stag' : 'all', notes: o.notes || '', kc: '', kcBy: '', kcAt: 0, rounds,
    lines: (o.lines || [['antipasto-platter', 'Antipasto Platter', [3]]]).map(([rid, name, a]) => ({ rid, name, unit: 'platter', spec: '', fp: '', qty: a.reduce((s, v) => s + v, 0), u: M.toU(a) })),
    was: {}, chg: [], cBy: 'bo', cAt: 1, confBy: o.status === 'draft' ? '' : 'bo', confAt: o.status === 'draft' ? 0 : 1, by: 'bo', upd: L.NOW - 3600000 });
}
function functions() {
  const x = { [cfgKey]: Object.assign({}, base[cfgKey], {
    people: [P('bo', 'Bo', 'head'), P('sam', 'Sam', 'sous'), P('ann', 'Ann', 'staff'), P('fay', 'Fay', 'staff')], headId: 'bo', sousIds: ['bo', 'sam'], pingIds: ['bo', 'sam'],
    staffIds: ['bo', 'sam', 'ann', 'fay'], fnIds: ['fay'], fnOnlyIds: ['fay'], showBadges: true }), [K('pinset', 'fay')]: { at: 1 } };
  x[K('functions', 'b60')] = fn({ name: 'Birthday 60th for Margaret-Anne Fitzgerald-Whitmore', start: '13:45', rounds: ['14:10', '14:50', '15:30'], notes: '3 gluten free, 1 vegan. Nut allergy at table 4.',
    lines: [['antipasto-platter', 'Antipasto Platter', [2, 1, 0]], ['pizza-platter', 'Pizza Platter', [2, 2, 1]]] });
  x[K('functions', 'club')] = fn({ name: 'Club lunch', start: '12:00', rounds: ['14:30'], guests: 25, loc: 'Beer garden', lines: [['antipasto-platter', 'Antipasto Platter', [4]]] });
  x[K('functions', 'quiz')] = fn({ name: 'Quiz night', status: 'draft', date: M.addDays(today, 3), start: '18:00', rounds: ['19:00'], guests: 30 });
  const r1 = at(today, '14:10');
  x[K('fnsent', 'b60_' + r1 + '_t1')] = { fid: 'b60', at: r1, day: today, k: 1, n: { 'antipasto-platter': 1, 'pizza-platter': 1 }, sentAt: L.NOW - 360000, sentBy: 'sam', by: 'sam' };
  return x;
}

const pickGrill = "localStorage.setItem('lk.sec.ann', JSON.stringify({ d: new Date(Date.now() + 36000000).toISOString().slice(0, 10), sec: 'pans', name: 'Pans', self: true, at: Date.now() }))";
const wall = "localStorage.setItem('lk.wall', '1')";
const shared = { deviceMode: 'shared', profile: { v: 2, mode: 'shared', ownerId: '', sec: 'pans' }, init: pickGrill };
// The click tests answer Google Fonts with an empty file, so a page there draws in the fallback font, which is wider.
// The pictures need the book's real fonts (Barlow, Caveat): load them from Google Fonts (FONTS=fallback to skip).
const FONTS = /fonts\.(googleapis|gstatic)\.com/;
async function realFonts(p) {
  if (process.env.FONTS === 'fallback') return;
  await p.context().unroute(FONTS);
  await p.evaluate(() => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = document.querySelector('link[rel="stylesheet"][href*="fonts.googleapis"]').href; document.head.appendChild(l); return new Promise(r => { l.onload = r; l.onerror = r; }); });
  await p.evaluate(async () => { await Promise.all(['400 16px Barlow', '600 16px Barlow', '700 16px Barlow', '700 16px "Barlow Condensed"', '700 16px Caveat'].map(f => document.fonts.load(f))); await document.fonts.ready; });
  await L.settle(p, 500);
}
const tapIf = async (p, sel) => { const l = p.locator(sel).first(); if (await l.count() && await l.isVisible()) { await l.click(); await L.settle(p, 500); return true; } return false; };
const adminTab = t => async p => { await L.adminTab(p, t); await L.settle(p, 500); };
async function expirySheet(p) {
  await tapIf(p, '[data-p="tab"][data-v="Pans"]');
  const f = p.locator('details.px-expiry[data-section]').first();
  if (await f.count()) { if (!await f.evaluate(e => e.open)) await f.locator(':scope > summary').click(); }
  const row = p.locator('[data-p="px-batch"]').first();
  if (await row.count()) { const par = row.locator('xpath=ancestor::details[not(@open)][1]'); if (await par.count()) await par.locator(':scope > summary').click(); if (await row.getAttribute('aria-expanded') !== 'true') await row.click(); }
  await tapIf(p, '[data-p="px-discard"]');
  await L.settle(p, 500);
}

// [name, route, options, after opening]
const SURFACES = [
  ['home', '#/', { who: 'ann' }],
  ['home-shared-nightclose', '#/', Object.assign({ who: 'ann', extra: kitchen({ clean: true, config: { nightCloseTime: '13:59' } }) }, shared)],
  ['prep', '#/prep', { who: 'ann', extra: kitchen() }],
  ['prep-pans-expiry', '#/prep', { who: 'ann', extra: kitchen() }, async p => { await tapIf(p, '[data-p="tab"][data-v="Pans"]'); const f = p.locator('details.px-expiry[data-section] > summary').first(); if (await f.count()) { await f.click(); await L.settle(p, 400); } }],
  ['prep-expiry-sheet', '#/prep', { who: 'ann', extra: kitchen() }, expirySheet],
  ['prep-add-sheet', '#/prep', { who: 'ann', extra: kitchen() }, async p => { await tapIf(p, 'button:has-text("Add a line")'); }],
  ['prep-shared-wall', '#/prep', Object.assign({ who: 'ann', extra: kitchen() }, shared, { init: wall })],
  ['prep-nightclose', '#/prep', Object.assign({ who: 'ann', extra: kitchen({ clean: true, config: { nightCloseTime: '13:59' } }) }, shared)],
  ['orders', '#/orders', Object.assign({ who: 'ann', extra: kitchen() }, shared)],
  ['waste', '#/waste', { who: 'ann', extra: kitchen() }],
  ['transfers', '#/transfers', { who: 'ann', extra: kitchen() }],
  ['team', '#/team', { who: 'sam', extra: kitchen() }],
  ['cleaning', '#/cleaning', { who: 'ann', extra: kitchen({ clean: true }) }],
  ['cleaning-shared', '#/cleaning', Object.assign({ who: 'bo', extra: kitchen({ clean: true }) }, shared)],
  ['settings', '#/settings', { who: 'ann' }],
  ['chef', '#/chef', { who: 'sam', extra: kitchen() }],
  ['chef-kitchen', '#/chef', { who: 'ann', extra: kitchen() }, async p => { await tapIf(p, '.a-tab:has-text("Kitchen"), [data-room="kitchen"], button:has-text("Kitchen")'); }],
  ['fn', '#/fn', { who: 'fay', deviceMode: 'shared', extra: functions() }],
  ['fn-now', '#/fn/now', { who: 'fay', deviceMode: 'shared', extra: functions() }],
  ['functions-form', '#/functions/b60', { who: 'bo', admin: true, extra: functions() }],
  ['suppliers', '#/suppliers', { who: 'bo', extra: F.fixture() }],
  ['admin-inbox', '#/admin', { admin: true, who: '', extra: kitchen() }],
  ['admin-kitchen-venue', '#/admin', { admin: true, who: '', extra: kitchen() }, adminTab('kitchen-home')],
  ['admin-people', '#/admin', { admin: true, who: '', extra: kitchen() }, adminTab('people')],
  ['recipe', '#/r/laksa', { who: 'ann' }]
];
// The second pass (head chef, 30 Nov 2026): the pages and sheets the first pass did not picture. SET=2 runs these.
const SURFACES2 = [
  ['print-cards', '#/manage/print/burger', { who: 'sam' }],
  ['transfers-log-sheet', '#/transfers', { who: 'ann' }, async p => { await tapIf(p, '[data-p="tr-log"]'); }],
  ['your-day-sheet', '#/prep', { who: 'ann', extra: kitchen() }, async p => { await tapIf(p, '[data-tm="day"]'); }],
  ['pings-sheet', '#/prep', { who: 'ann' }, async p => { await tapIf(p, '[data-note="open"]'); }],
  ['minutes', '#/minutes', { who: 'ann' }],
  // a lazy page's loading card: the Suppliers script never answers, like a slow line
  ['loading-card', '#/suppliers', { who: 'bo', extra: F.fixture(), hold: 'js/suppliers\\.js' }],
  ['reports-export', '#/admin', { admin: true, who: '', extra: kitchen() }, async p => { await L.adminTab(p, 'insights'); await L.settle(p, 500); await tapIf(p, '.a-export > summary'); }],
  ['deliveries', '#/deliveries', {}],
  ['drawing-studio', '#/manage/draw/new/burger/plate', { who: 'ann', extra: kitchen() }]
];
const SIZES = [[390, 844, true, '390'], [768, 1024, true, '768'], [1280, 900, false, '1280'], [1920, 1008, true, '1920t'], [1920, 1008, false, '1920m']];

// Runs in the page. Returns the findings for this view.
function measure(touch) {
  const vw = innerWidth, vh = innerHeight, out = { clip: [], off: [], covered: [], small: [], contrast: [], styles: [] };
  const vis = e => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity > 0.05; };
  const inView = r => r.bottom > 0 && r.top < vh && r.right > 0 && r.left < vw;
  const nm = e => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\s+/).slice(0, 3).join('.') : '');
  const tx = e => ((e.innerText || e.value || e.getAttribute('aria-label') || '') + '').trim().replace(/\s+/g, ' ').slice(0, 50);
  // rgb() and rgba(), and color(srgb r g b / a) with 0 to 1 channels, which is how a color-mix() surface comes back
  const rgb = s => { let m = s.match(/rgba?\(([^)]+)\)/), k = 1; if (!m) { m = s.match(/color\(srgb ([^)]+)\)/); k = 255; } if (!m) return null;
    const v = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: v[0] * k, g: v[1] * k, b: v[2] * k, a: v.length > 3 ? v[3] : 1 }; };
  const lum = c => { const f = x => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
  const behind = e => { let a = e, layers = []; while (a) { const cs = getComputedStyle(a); if (cs.backgroundImage !== 'none' && !/gradient/.test(cs.backgroundImage)) return null; const c = rgb(cs.backgroundColor); if (c && c.a > 0) { layers.push(c); if (c.a >= 0.99) break; } a = a.parentElement; }
    let c = { r: 255, g: 255, b: 255 }; for (let i = layers.length - 1; i >= 0; i--) { const l = layers[i]; c = { r: l.r * l.a + c.r * (1 - l.a), g: l.g * l.a + c.g * (1 - l.a), b: l.b * l.a + c.b * (1 - l.a) }; } return c; };
  const scrolls = e => { let a = e.parentElement; while (a) { const s = getComputedStyle(a); if (/(auto|scroll)/.test(s.overflowX) && a.scrollWidth > a.clientWidth + 1) return true; a = a.parentElement; } return false; };
  for (const e of document.querySelectorAll('body *')) {
    if (/^(script|style|svg|path|g|use|defs|noscript|br|option)$/i.test(e.tagName) || e.closest('svg')) continue;
    if (!vis(e)) continue;
    const r = e.getBoundingClientRect(); if (!inView(r)) continue;
    const cs = getComputedStyle(e);
    const own = [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
    if (own && (cs.overflowX === 'hidden' || cs.overflowX === 'clip' || cs.textOverflow === 'ellipsis') && e.scrollWidth > e.clientWidth + 1) out.clip.push([nm(e), tx(e), cs.textOverflow === 'ellipsis' ? 'ellipsis' : 'cut']);
    if (r.right > vw + 1 && !scrolls(e) && !e.closest('[aria-hidden="true"], .sr-only')) out.off.push([nm(e), tx(e), Math.round(r.right)]);
    if (own && !e.closest('[disabled], [aria-disabled="true"]')) {
      const fg = rgb(cs.color), bg = behind(e);
      if (fg && bg && fg.a > 0.5) { const l1 = lum(fg), l2 = lum(bg), ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05), px = parseFloat(cs.fontSize), large = px >= 24 || (px >= 18.66 && +cs.fontWeight >= 700);
        if (ratio < (large ? 3 : 4.5)) out.contrast.push([nm(e), tx(e), ratio.toFixed(2), cs.color, 'on rgb(' + [bg.r, bg.g, bg.b].map(Math.round).join(',') + ')']); }
    }
  }
  const ctrls = [...document.querySelectorAll('button, a[href], [role="button"], input:not([type="hidden"]), select, textarea, summary, [role="tab"], [role="option"]')].filter(vis);
  for (const c of ctrls) {
    const r = c.getBoundingClientRect(); if (!inView(r)) continue;
    const x = Math.min(vw - 1, Math.max(0, r.left + r.width / 2)), y = Math.min(vh - 1, Math.max(0, r.top + r.height / 2)), t = document.elementFromPoint(x, y);
    if (t && !c.contains(t) && !t.contains(c) && !(c.labels && [...c.labels].some(l => l.contains(t))) && !t.closest('label')?.contains(c)) out.covered.push([nm(c), tx(c), nm(t)]);
    // a native checkbox or radio inside its label is sized by the label
    const hit = c.closest('label') || c;
    const hr = hit.getBoundingClientRect();
    if (touch && (hr.width < 44 || hr.height < 44) && !c.closest('.sr-only')) out.small.push([nm(c), tx(c), Math.round(hr.width) + 'x' + Math.round(hr.height)]);
    const cs = getComputedStyle(c);
    out.styles.push({ el: nm(c), text: tx(c), pressed: c.getAttribute('aria-pressed') || c.getAttribute('aria-selected') || '', bg: cs.backgroundColor, fg: cs.color, edge: cs.borderTopWidth + ' ' + cs.borderTopStyle + ' ' + cs.borderTopColor,
      radius: cs.borderTopLeftRadius, h: Math.round(r.height), font: cs.fontFamily.split(',')[0].replace(/"/g, '') + ' ' + cs.fontWeight + ' ' + cs.fontSize });
  }
  return out;
}

(async () => {
  const port = 20000 + Math.floor(Math.random() * 20000); await new Promise(r => server.listen(port, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + port + '/', b = await L.start(), all = {};
  const only = process.env.ONLY ? new RegExp(process.env.ONLY) : null;
  await Promise.all(SIZES.map(async ([w, h, touch, label]) => {
    for (const [name, hash, o, after] of (process.env.SET === '2' ? SURFACES2 : SURFACES)) {
      if (only && !only.test(name)) continue;
      let p;
      try {
        p = await L.open(b, hash, Object.assign({ base, width: w, height: h, touch, wait: 1800 }, o));
        await realFonts(p);
        if (after) await after(p);
        await L.settle(p, 400);
        const m = await p.evaluate(measure, touch);
        m.fonts = await p.evaluate(() => [...document.fonts].filter(f => f.status === 'loaded').length); m.overflow = await L.overflow(p); m.errors = p.errors.slice(); m.hash = await p.evaluate(() => location.hash);
        all[name + '@' + label] = m;
        await p.screenshot({ path: path.join(OUT, name + '-' + label + '.png') });
      } catch (e) { all[name + '@' + label] = { failed: String(e).slice(0, 300) }; }
      finally { if (p) await p.context().close(); }
    }
  }));
  await b.close(); server.close();
  fs.writeFileSync(path.join(OUT, 'metrics.json'), JSON.stringify(all, null, 1));
  const n = k => Object.values(all).reduce((s, m) => s + ((m[k] || []).length || 0), 0);
  console.log('views', Object.keys(all).length, 'failed', Object.values(all).filter(m => m.failed).length, 'clip', n('clip'), 'off', n('off'), 'covered', n('covered'), 'small', n('small'), 'contrast', n('contrast'));
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
