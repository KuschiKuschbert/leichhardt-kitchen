// Real Prep and Wastage pages, with isolated records in the Firebase stand-in.
// A fresh PIN session on the next kitchen day reads only the previous session's saved work.
const assert = require('node:assert/strict');
const L = require('./lib');

const section = 'Pans';
const dayMs = 86400000;
const day = offset => L.ymd(new Date(L.NOW + offset * dayMs));
const path = (...parts) => ['kitchens', L.PIN, ...parts].join('/');
const stock = path('expiryBatches') + '/';
const items = date => path('days', date, 'items') + '/';
const waste = date => path('waste', date, 'lines') + '/';

function prepLine(text, index = 0, station = section) {
  return { text, station, qty: '1 tub', done: false, deleted: false,
    addedAt: L.NOW - 300000 + index, addedBy: 'Ann', addedById: 'ann' };
}

function tub(id, madeOffset, station = section) {
  const sourceDay = day(madeOffset);
  const tickAt = L.NOW + madeOffset * dayMs - 600000;
  return { key: stock + sourceDay + '~' + id + '~' + tickAt, data: {
    sourceDay, sourceId: id, tickAt, name: 'Pumpkin soup', section: station, category: 'Soups',
    storage: 'fridge', made: sourceDay, useBy: '', bestBefore: '', checkOn: '', recheckOn: '', qualityOn: '',
    planDay: '', planId: '', wasteDay: '', recheckNext: '', moreBefore: {}, outcome: '', open: true, v: 1, at: tickAt, by: 'ann', lastOp: 'tick'
  } };
}

const a = tub('soup-a', -2), b = tub('soup-b', 0), other = tub('other-section', -2, 'Larder');
const configKey = path('config', 'main');
function fixtures(busy = false) {
  const config = L.seed()[configKey];
  config.kitSecs = [{ id: 'pans', name: section }, { id: 'larder', name: 'Larder' }];
  const data = { [configKey]: config, [a.key]: a.data, [b.key]: b.data, [other.key]: other.data };
  for (let i = 0; i < (busy ? 14 : 1); i++) data[items(day(0)) + 'job' + i] = prepLine('Service job ' + (i + 1), i);
  if (busy) {
    for (let i = 0; i < 10; i++) {
      const x = tub('busy' + i, -3);
      data[x.key] = { ...x.data, name: 'Service soup ' + (i + 1) };
    }
  }
  return data;
}

const action = name => '[data-p="px-' + name + '"]';
const batchId = batch => batch.key.slice(stock.length);
const inspect = (p, batch) => p.locator(action('batch') + '[data-id="' + batchId(batch) + '"]');
const fold = p => p.locator('details.px-expiry[data-section]').filter({ has: p.locator(action('fold')) }).first();
const currentSlip = p => p.locator('.px-receipt[role="status"]');
const dump = p => p.evaluate(() => __fake.dump());
const records = (data, prefix) => Object.entries(data).filter(([k]) => k.startsWith(prefix));
const namedPrep = data => records(data, items(day(0))).filter(([, v]) => v.text === 'Pumpkin soup' && !v.deleted);

async function openPrep(browser, extra, options = {}) {
  const p = await L.open(browser, '#/prep', { who: 'ann', extra, wait: 1400, ...options });
  if (await p.locator('.ks-b[data-v="pans"]').isVisible()) await p.locator('.ks-b[data-v="pans"]').click();
  return p;
}

async function selectSection(p, name) {
  const tab = p.locator('[data-p="tab"][data-v="' + name + '"]');
  if (await tab.getAttribute('aria-pressed') !== 'true') await tab.click();
}

async function unfold(p) {
  const f = fold(p);
  await f.waitFor({ state: 'visible' });
  if (!await f.evaluate(e => e.open)) await f.locator(':scope > summary').click();
}

async function details(p, batch) {
  await unfold(p);
  const row = inspect(p, batch);
  await row.waitFor({ state: 'attached' });
  const parent = row.locator('xpath=ancestor::details[not(@open)][1]');
  if (await parent.count()) await parent.locator(':scope > summary').click();
  if (await row.getAttribute('aria-expanded') !== 'true') await row.click();
}

async function waitField(p, key, field, value) {
  await L.waitFor(p, ([k, f, v]) => __fake.dump()[k]?.[f] === v, [key, field, value]);
  assert.equal((await dump(p))[key]?.[field], value, field + ' on ' + key);
}

async function waitForSlip(p, words) {
  await L.waitFor(p, reg => new RegExp(reg, 'i').test(document.querySelector('.px-receipt[role="status"]')?.textContent || ''), words.source);
  assert.match(await currentSlip(p).innerText(), words);
}

// Start timing at the appearance of the acknowledged receipt, independently of runner load.
async function timeNextSlip(p) {
  await p.evaluate(() => {
    const observer = new MutationObserver(() => {
      if (!document.querySelector('.px-receipt[role="status"]')) return;
      window.expiryReceiptAt = Date.now();
      observer.disconnect();
    });
    observer.observe(document.body, { subtree: true, childList: true });
  });
}

async function oneMore(p, batch) {
  await details(p, batch);
  await p.locator(action('prep-more')).click();
}

async function topUp(browser) {
  const p = await openPrep(browser, fixtures(), { width: 390, touch: true });
  try {
    await selectSection(p, section);
    await details(p, b);
    const more = p.locator(action('prep-more'));
    await more.scrollIntoViewIfNeeded();
    const box = await more.boundingBox();
    const centre = [box.x + box.width / 2, box.y + box.height / 2];
    await timeNextSlip(p);
    await p.touchscreen.tap(...centre);
    await p.touchscreen.tap(...centre);
    await waitField(p, b.key, 'recheckOn', day(1));
    await waitForSlip(p, /pumpkin soup/i);
    await p.clock.pauseAt(await p.evaluate(() => window.expiryReceiptAt + 7500));
    assert.equal(await currentSlip(p).getByRole('button', { name: /undo/i }).isVisible(), true);
    let data = await dump(p);
    const jobs = namedPrep(data);
    assert.equal(jobs.length, 1, 'a double tap creates one job');
    assert.equal(jobs[0][1].done, false);
    assert.equal(data[a.key].recheckOn, '');
    assert.equal(data[b.key].made, b.data.made);
    assert.equal(data[b.key].open, true);
    assert.equal(records(data, waste(day(0))).length, 1, 'the seed wastage row is the only one');
    assert.equal(await p.locator('.p-sheet:visible,[data-px-form="label"]:visible').count(), 0);
    assert.doesNotMatch(await currentSlip(p).innerText(), /tomorrow|look for it|next day/i);

    await p.clock.fastForward(2400);
    await L.waitFor(p, () => !document.querySelector('.px-receipt[role="status"]'));
    assert.equal(await currentSlip(p).isVisible(), false);
    await p.clock.resume();

    await timeNextSlip(p);
    await oneMore(p, b);
    await waitForSlip(p, /already/i);
    await p.clock.pauseAt(await p.evaluate(() => window.expiryReceiptAt + 2850));
    assert.match(await currentSlip(p).innerText(), /already/i);
    assert.equal(await currentSlip(p).getByRole('button', { name: /undo/i }).count(), 0);
    await p.clock.fastForward(1050);
    await L.waitFor(p, () => !document.querySelector('.px-receipt[role="status"]'));
    assert.equal(await currentSlip(p).isVisible(), false);
    await p.clock.resume();

    // A different original tub reuses the same unfinished job. Undo removes just A's new check.
    await oneMore(p, a);
    await waitField(p, a.key, 'recheckOn', day(1));
    const undo = currentSlip(p).getByRole('button', { name: /undo/i });
    await undo.focus();
    await p.clock.fastForward(12000);
    assert.equal(await undo.evaluate(el => el === document.activeElement), true);
    await p.keyboard.press('Enter');
    await waitField(p, a.key, 'recheckOn', '');
    data = await dump(p);
    assert.equal(namedPrep(data)[0][0], jobs[0][0]);
    assert.equal(namedPrep(data)[0][1].done, false);
    assert.equal(data[b.key].recheckOn, day(1));

    // Ticking the fresh line requests its own physical label. Cancelling leaves everything open.
    const newKey = jobs[0][0], newId = newKey.split('/').pop();
    await p.locator('#nbr-' + newId + ' .nb-box').click();
    const label = p.locator('[data-px-form="label"]');
    await label.waitFor();
    assert.equal(await label.locator('[name="made"]').inputValue(), '');
    assert.equal(await label.locator('[name="storage"]').inputValue(), 'unknown');
    await p.keyboard.press('Escape');
    assert.equal((await dump(p))[newKey].done, false);
    await p.locator('#nbr-' + newId + ' .nb-box').click();
    await label.locator('[data-px-today]').click();
    await L.pick(p, '[data-px-form="label"] [name="storage"]', 'fridge');
    await label.locator('[type="submit"]').click();
    await waitField(p, newKey, 'done', true);
    data = await dump(p);
    const newBatchKey = stock + data[newKey].expiryId;
    assert.equal(data[newBatchKey].made, day(0));
    assert.equal(data[newBatchKey].recheckOn, '');
    assert.equal(data[b.key].made, b.data.made);
    const next = fixtures();
    for (const [key, value] of records(data, stock)) next[key] = value;
    next[items(day(1)) + 'next-job'] = prepLine('Next service job');
    const tomorrow = await openPrep(browser, next, { clock: L.NOW + dayMs, server: L.NOW + dayMs });
    try {
      await selectSection(tomorrow, section);
      await details(tomorrow, b);
      assert.equal(await tomorrow.locator(action('still')).isVisible(), true);
      await tomorrow.locator(action('still')).click();
      await waitField(tomorrow, b.key, 'recheckOn', '');
      const after = await dump(tomorrow);
      assert.equal(after[b.key].open, true);
      assert.equal(after[b.key].made, day(0));
      assert.equal(after[a.key].open, true);
      assert.equal(after[newBatchKey].open, true);
      assert.equal(after[newBatchKey].recheckOn, '');
      assert.equal(records(after, waste(day(1))).length, 0);
      assert.deepEqual(tomorrow.errors, []);
    } finally { await tomorrow.context().close(); }
    assert.deepEqual(p.errors, []);
  } finally { await p.context().close(); }
}

async function logDiscard(browser) {
  const p = await openPrep(browser, fixtures());
  try {
    await selectSection(p, section);
    await details(p, a);
    await p.locator(action('discard')).click();
    const form = p.locator('[data-px-form="discard"]');
    await form.locator('[name="amount"]').fill('0');
    await L.pick(p, '[data-px-form="discard"] [name="unit"]', 'kg');
    assert.equal(await form.evaluate(e => e.checkValidity()), false);
    assert.equal((await dump(p))[a.key].open, true);
    await form.locator('[name="amount"]').fill('1.5');
    const reason = form.locator('[name="reason"]');
    const reasonValue = await reason.locator('option').evaluateAll(options => options.map(o => o.value).find(Boolean));
    await L.pick(p, '[data-px-form="discard"] [name="reason"]', reasonValue);
    await form.locator('[type="submit"]').dblclick();
    await waitField(p, a.key, 'open', false);
    const data = await dump(p), entries = records(data, waste(day(0))).filter(([, v]) => v.text === 'Pumpkin soup');
    assert.equal(entries.length, 1);
    assert.equal(Number(entries[0][1].amount), 1.5);
    assert.equal(entries[0][1].unit, 'kg');
    assert.equal(entries[0][1].station, section);
    assert.equal(entries[0][1].reason, reasonValue);
    assert.equal(data[b.key].open, true);
    assert.equal(data[other.key].open, true);
    const wastageLink = currentSlip(p).getByRole('link', { name: /see wastage/i });
    await wastageLink.waitFor();
    await currentSlip(p).locator(action('replacement')).click();
    await waitForSlip(p, /pumpkin soup added to prep/i);
    assert.equal(namedPrep(await dump(p)).length, 1);
    assert.equal((await dump(p))[a.key].recheckOn, '');
    assert.equal((await dump(p))[a.key].outcome, 'discarded');
    const link = p.locator('a[href="#/waste"]:visible').first();
    await link.click();
    await p.locator('.w-row').filter({ hasText: 'Pumpkin soup' }).waitFor();
    assert.equal(await p.locator('.w-row').filter({ hasText: 'Pumpkin soup' }).count(), 1);
    assert.deepEqual(p.errors, []);
  } finally { await p.context().close(); }
}

async function regularTick(browser) {
  const p = await openPrep(browser, fixtures());
  try {
    await selectSection(p, section);
    await p.locator('[data-p="write"]:visible').click();
    await p.locator('#p-text').fill('Pumpkin soup');
    await p.locator('#p-text').press('Enter');
    await L.waitFor(p, prefix => Object.entries(__fake.dump()).some(([k, v]) => k.startsWith(prefix) && v.text === 'Pumpkin soup'), items(day(0)));
    await p.locator('.p-sheet [data-p="p-log-close"]').click();
    const [key, before] = namedPrep(await dump(p))[0], id = key.split('/').pop();
    assert.equal(before.done, false);
    assert.equal(records(await dump(p), stock).length, 3, 'adding a task alone made no physical batch');
    await p.locator('#nbr-' + id + ' .nb-box').click();
    await waitField(p, key, 'done', true);
    let data = await dump(p);
    const saved = data[key], created = { key: stock + saved.expiryId };
    assert.ok(saved.expiryId);
    assert.equal(data[created.key].sourceId, id);
    assert.equal(data[created.key].category, 'Soups');
    assert.equal(data[created.key].made, '');
    assert.equal(data[created.key].storage, 'unknown');
    assert.equal(data[created.key].tickAt, saved.doneAt);
    await details(p, created);
    await p.locator(action('label')).click();
    const form = p.locator('[data-px-form="label"]');
    assert.equal(await form.locator('[name="made"]').inputValue(), '');
    assert.equal(await form.locator('[name="category"]').inputValue(), 'Soups');
    await form.locator('[name="made"]').fill(day(-1));
    await L.pick(p, '[data-px-form="label"] [name="storage"]', 'fridge');
    await form.locator('[name="useBy"]').fill(day(0));
    await form.locator('[type="submit"]').click();
    await waitField(p, created.key, 'made', day(-1));
    await L.waitFor(p, () => document.activeElement?.matches('.px-expiry > summary'));
    data = await dump(p);
    assert.equal(data[created.key].useBy, day(0));
    assert.equal(data[created.key].storage, 'fridge');
    assert.equal(data[a.key].made, a.data.made);
    await details(p, created);
    assert.match(await inspect(p, created).innerText(), /use.by|last day today/i);
    // a script is quicker than a thumb: let the 480 ms double tap guard from Fill in label end before Used up
    const until = await p.evaluate(() => performance.now() + 500);
    await L.waitFor(p, t => performance.now() > t, until);
    await p.locator(action('used')).click();
    await waitField(p, created.key, 'outcome', 'used');
    assert.equal((await dump(p))[b.key].open, true);
    assert.equal(records(await dump(p), waste(day(0))).length, 1);
    assert.deepEqual(p.errors, []);
  } finally { await p.context().close(); }
}

async function lastTubFocus(browser) {
  const extra = fixtures();
  delete extra[b.key];
  const p = await openPrep(browser, extra);
  try {
    await selectSection(p, section);
    await details(p, a);
    await p.locator(action('discard')).click();
    const form = p.locator('[data-px-form="discard"]');
    await form.locator('[name="amount"]').fill('1.5');
    await L.pick(p, '[data-px-form="discard"] [name="unit"]', 'kg');
    await L.pick(p, '[data-px-form="discard"] [name="reason"]', 'expired');
    await form.locator('[type="submit"]').press('Enter');
    await waitForSlip(p, /wastage logged/i);
    await L.waitFor(p, () => document.activeElement?.matches('#nbr-job0 .nb-box'));
    assert.equal(await fold(p).count(), 0);
    assert.equal((await dump(p))[items(day(0)) + 'job0'].done, false);
    assert.deepEqual(p.errors, []);
  } finally { await p.context().close(); }
}

async function restrictedRoles(browser) {
  const extra = fixtures();
  const config = extra[configKey];
  for (const [who, role, add, tick] of [
    ['reader', 'view', false, false], ['functions', 'fnc', false, false],
    ['adder', 'staff', true, false], ['ticker', 'staff', false, true]
  ]) {
    config.people.push({ id: who, name: who, role, active: true, add, tick, del: false });
    if (add) config.addIds.push(who);
    if (tick) config.tickIds.push(who);
    config.staffIds.push(who);
    if (role === 'fnc') config.fnOnlyIds.push(who);
    extra[path('pinset', who)] = { at: 1 };
    extra[path('drinks', who)] = { at: L.NOW, by: who, kind: 'flat', size: 'reg' };
  }
  const reader = await openPrep(browser, extra, { who: 'reader', width: 1280, height: 900 });
  try {
    await selectSection(reader, section);
    await details(reader, a);
    assert.equal(await reader.locator('.nb-right .nb-quick').count(), 0);
    assert.equal(await reader.locator('.nb-right .px-expiry').isVisible(), true);
    assert.equal(await inspect(reader, a).isVisible(), true);
    assert.equal(await reader.locator('.px-actions button').count(), 0);
    assert.equal(await reader.locator('#nbr-job0 .nb-box').isDisabled(), true);
    assert.deepEqual(reader.errors, []);
  } finally { await reader.context().close(); }
  for (const who of ['adder', 'ticker']) {
    const p = await openPrep(browser, extra, { who });
    try {
      await selectSection(p, section);
      await details(p, a);
      assert.equal(await p.locator(action('prep-more')).isVisible(), who === 'adder');
      assert.equal(await p.locator(action('used')).isVisible(), who === 'ticker');
      assert.equal(await p.locator(action('discard')).count(), 0, 'Wastage disposition needs both Add and Tick');
      if (who === 'adder') {
        await p.locator(action('prep-more')).click();
        await waitField(p, a.key, 'recheckOn', day(1));
        assert.equal(namedPrep(await dump(p)).length, 1);
      } else {
        await p.locator(action('used')).click();
        await waitField(p, a.key, 'outcome', 'used');
        assert.equal(records(await dump(p), waste(day(0))).length, 1);
      }
      assert.deepEqual(p.errors, []);
    } finally { await p.context().close(); }
  }
  for (const identity of [{ who: '' }, { who: 'functions' }]) {
    const p = await openPrep(browser, extra, identity);
    try {
      assert.equal(await p.locator('.px-expiry').count(), 0);
      assert.equal(await p.evaluate(() => __fake.bill.some(x => JSON.stringify(x).includes('/expiryBatches'))), false);
      assert.deepEqual(p.errors, []);
    } finally { await p.context().close(); }
  }
}

async function sharedTick(browser) {
  const extra = fixtures(), key = items(day(0)) + 'soup-shared';
  extra[key] = prepLine('Pumpkin soup');
  const p = await openPrep(browser, extra, { settings: { shared: true }, touch: true });
  try {
    await selectSection(p, section);
    await p.locator('#nbr-soup-shared .nb-box').click();
    await p.locator('#pt-sheet [role="dialog"]').waitFor();
    assert.equal((await dump(p))[key].done, false);
    assert.equal(records(await dump(p), stock).length, 3);
    await p.keyboard.press('Escape');
    assert.equal((await dump(p))[key].done, false);
    await p.locator('#nbr-soup-shared .nb-box').click();
    const worker = p.locator('#pt-sheet [data-pt="choose"][data-id="bo"]');
    if (!await worker.isVisible()) await p.locator('#pt-sheet [data-pt="others"]').click();
    await worker.click();
    await waitField(p, key, 'done', true);
    const data = await dump(p);
    assert.equal(data[key].preparedById, 'bo');
    assert.equal(data[key].doneById, 'ann');
    assert.equal(data[stock + data[key].expiryId].by, 'ann');
    assert.deepEqual(p.errors, []);
  } finally { await p.context().close(); }
}

async function physicalQuality(browser) {
  const extra = fixtures();
  const quality = tub('mayonnaise', -1), blocked = tub('oysters', -1);
  extra[quality.key] = { ...quality.data, name: 'Commercial mayonnaise', category: 'Commercial mayonnaise, sauces and condiments', bestBefore: day(0) };
  extra[blocked.key] = { ...blocked.data, name: 'Fresh oysters', category: 'Oysters', storage: 'vac' };
  const p = await openPrep(browser, extra);
  try {
    await selectSection(p, section);
    await details(p, blocked);
    assert.match(await inspect(p, blocked).innerText(), /do not use|ask the chef/i);
    assert.equal(await p.locator(action('used')).count(), 0);
    await details(p, quality);
    assert.match(await inspect(p, quality).innerText(), /quality|best.before/i);
    await oneMore(p, quality);
    await waitField(p, quality.key, 'recheckOn', day(1));
    await details(p, quality);
    await p.locator(action('quality')).click();
    await waitField(p, quality.key, 'qualityOn', day(0));
    const stored = (await dump(p))[quality.key];
    assert.equal(stored.open, true);
    assert.equal(stored.recheckOn, day(1));
    assert.equal(await inspect(p, blocked).count(), 1);
    assert.equal(records(await dump(p), waste(day(0))).length, 1);
    assert.deepEqual(p.errors, []);
  } finally { await p.context().close(); }
}

async function queuedOutcome(browser) {
  const p = await openPrep(browser, fixtures());
  try {
    await selectSection(p, section);
    await details(p, a);
    await p.evaluate(() => { __fake.mode = 'hold'; });
    await p.context().setOffline(true);
    await p.locator(action('used')).click();
    await L.waitFor(p, () => LK_PREP.unsent());
    assert.equal(await p.evaluate(() => LK_PREP.unsent()), true);
    assert.equal(await inspect(p, a).isVisible(), true, 'the last confirmed tub remains visible until acknowledgement');
    assert.equal((await dump(p))[b.key].open, true);
    await p.context().setOffline(false);
    await p.evaluate(() => { __fake.mode = 'ok'; __fake.release(); });
    await L.waitFor(p, () => !LK_PREP.unsent());
    await waitField(p, a.key, 'outcome', 'used');
    await L.waitFor(p, id => ![...document.querySelectorAll('[data-p="px-batch"]')].some(e => e.dataset.id === id), batchId(a));
    assert.equal(await inspect(p, a).count(), 0);
    assert.equal((await dump(p))[b.key].open, true);
    assert.equal(records(await dump(p), waste(day(0))).length, 1);
    assert.deepEqual(p.errors.filter(message => !/net::ERR_(FAILED|INTERNET_DISCONNECTED)/.test(message)), []);
  } finally { await p.context().close(); }
}

async function repeatPrep(browser) {
  const extra = fixtures();
  extra[b.key] = { ...b.data, useBy: day(0) };
  const upcoming = tub('later-soup', 0);
  extra[upcoming.key] = upcoming.data;
  const p = await openPrep(browser, extra);
  try {
    await selectSection(p, section);
    await p.locator('[data-p="write"]:visible').click();
    const input = p.locator('#p-text'), earlier = p.locator('.px-repeat input[type="checkbox"]');
    await input.fill('soup');
    assert.equal(await earlier.count(), 0);
    await input.fill('pumpkin   SOUP');
    await L.waitFor(p, () => document.querySelectorAll('.px-repeat input').length === 2);
    assert.equal(await earlier.evaluateAll(boxes => boxes.filter(x => x.checked).length), 0);
    let target = p.locator('[data-px-repeat-id="' + batchId(b) + '"]');
    await target.check();
    await p.locator('.p-sheet [data-p="p-log-close"]').click();
    assert.equal((await dump(p))[b.key].open, true);
    await p.locator('[data-p="write"]:visible').click();
    await input.fill('Pumpkin soup');
    target = p.locator('[data-px-repeat-id="' + batchId(b) + '"]');
    assert.equal(await target.isChecked(), false);
    await target.check();
    await input.press('Enter');
    await waitField(p, b.key, 'outcome', 'used');
    const data = await dump(p);
    assert.equal(data[a.key].open, true);
    assert.equal(data[other.key].open, true);
    assert.equal(namedPrep(data).length, 1);
    assert.equal(namedPrep(data)[0][1].done, false);
    assert.equal(records(data, waste(day(0))).length, 1);
    assert.deepEqual(p.errors, []);
  } finally { await p.context().close(); }
}

async function emptySections(browser) {
  const extra = fixtures();
  extra[configKey].kitSecs.push({ id: 'pastry', name: 'Pastry' });
  const general = tub('general-pot', -2, 'General'), pastry = tub('pastry-pot', -2, 'Pastry');
  extra[general.key] = general.data;
  extra[pastry.key] = pastry.data;
  const p = await openPrep(browser, extra);
  try {
    for (const batch of [general, pastry]) {
      await selectSection(p, batch.data.section);
      await details(p, batch);
      assert.equal(await fold(p).getAttribute('data-section'), batch.data.section);
      assert.equal(await p.locator('.nb-row[id^="nbr-"]').count(), 0);
      assert.equal(await inspect(p, a).count(), 0);
    }
    assert.deepEqual(p.errors, []);
  } finally { await p.context().close(); }
}

async function midnight(browser) {
  // 23:57 in Queensland. The same device's daily PIN remains valid until 04:00.
  const beforeMidnight = L.NOW + (9 * 60 + 57) * 60000;
  const extra = fixtures();
  extra[items(day(1)) + 'next-service'] = prepLine('After midnight service job');
  const p = await openPrep(browser, extra, { clock: beforeMidnight, server: beforeMidnight });
  try {
    await selectSection(p, section);
    await oneMore(p, b);
    await waitField(p, b.key, 'recheckOn', day(1));
    await details(p, b);
    assert.equal(await p.locator(action('still')).count(), 0);
    // Advance the page clock past the built-in midnight timer without navigating or reloading.
    const tomorrow = beforeMidnight + 4 * 60000;
    await p.clock.pauseAt(tomorrow);
    await p.clock.resume();
    await L.waitFor(p, () => !!document.querySelector('#nbr-next-service'));
    // The new day's section picker may arrive after its jobs. Choose the cook's shift through the visible sheet.
    await p.locator('.ks-b[data-v="pans"]').click();
    await selectSection(p, section);
    await details(p, b);
    assert.equal(await p.locator(action('still')).isVisible(), true);
    await p.locator(action('still')).click();
    await waitField(p, b.key, 'recheckOn', '');
    const data = await dump(p);
    assert.equal(data[b.key].made, day(0));
    assert.equal(data[b.key].open, true);
    assert.equal(data[a.key].recheckOn, '');
    assert.equal(records(data, waste(day(1))).length, 0);
    assert.deepEqual(p.errors, []);
  } finally { await p.context().close(); }
}

async function overnightDraft(browser, kind) {
  const beforeMidnight = L.NOW + (9 * 60 + 57) * 60000;
  const extra = fixtures();
  const subject = kind === 'discard' ? a : b;
  if (kind === 'label') extra[b.key] = { ...b.data, made: '', storage: 'unknown' };
  extra[items(day(1)) + 'next-service'] = prepLine('After midnight service job');
  const p = await openPrep(browser, extra, { clock: beforeMidnight, server: beforeMidnight });
  try {
    await selectSection(p, section);
    await details(p, subject);
    await p.locator(action(kind)).click();
    const form = p.locator('[data-px-form="' + kind + '"]');
    if (kind === 'discard') {
      await form.locator('[name="amount"]').fill('1.75');
      await L.pick(p, '[data-px-form="discard"] [name="unit"]', 'kg');
      await L.pick(p, '[data-px-form="discard"] [name="reason"]', 'expired');
    } else {
      await form.locator('[name="made"]').fill(day(-1));
      await L.pick(p, '[data-px-form="label"] [name="storage"]', 'fridge');
      await form.locator('[name="useBy"]').fill(day(1));
    }
    await p.clock.pauseAt(beforeMidnight + 4 * 60000);
    await p.clock.resume();
    await L.waitFor(p, () => !!document.querySelector('#nbr-next-service'));
    await p.locator('.ks-b[data-v="pans"]').click();
    await selectSection(p, section);
    const resume = p.locator(action('resume-draft'));
    await resume.click();
    if (kind === 'discard') {
      const dateSelector = '[data-px-form="discard"] [name="disposalDay"]';
      const actualDisposalDay = p.locator(dateSelector);
      assert.equal(await actualDisposalDay.inputValue(), '', 'yesterday or today must be chosen explicitly');
      assert.equal(await form.evaluate(el => el.checkValidity()), false);
      if (await actualDisposalDay.isVisible()) await actualDisposalDay.selectOption(day(0));
      else await L.pick(p, dateSelector, day(0));
      assert.equal(await form.locator('[name="amount"]').inputValue(), '1.75');
      assert.equal(await form.locator('[name="unit"]').inputValue(), 'kg');
      assert.equal(await form.locator('[name="reason"]').inputValue(), 'expired');
    } else {
      assert.equal(await form.locator('[name="made"]').inputValue(), day(-1));
      assert.equal(await form.locator('[name="made"]').getAttribute('max'), day(0));
      assert.equal(await form.locator('[name="storage"]').inputValue(), 'fridge');
      assert.equal(await form.locator('[name="useBy"]').inputValue(), day(1));
    }
    await form.locator('[type="submit"]').click();
    if (kind === 'discard') {
      await waitField(p, a.key, 'outcome', 'discarded');
      const data = await dump(p);
      const entries = records(data, waste(day(0))).filter(([, v]) => v.text === 'Pumpkin soup');
      assert.equal(entries.length, 1);
      assert.equal(Number(entries[0][1].amount), 1.75);
      assert.equal(entries[0][1].unit, 'kg');
      assert.equal(records(data, waste(day(1))).length, 0);
      assert.equal(data[b.key].open, true);
    } else {
      await waitField(p, b.key, 'made', day(-1));
      const data = await dump(p);
      assert.equal(data[b.key].storage, 'fridge');
      assert.equal(data[b.key].useBy, day(1));
      assert.equal(data[b.key].open, true);
      assert.equal(data[a.key].made, a.data.made);
    }
    assert.deepEqual(p.errors, []);
  } finally { await p.context().close(); }
}

async function overnightDrafts(browser) {
  await overnightDraft(browser, 'discard');
  await overnightDraft(browser, 'label');
}

// An unfinished label has no batch yet. Only its actual rolled Prep line can become a fresh tub.
async function rolledLabelDrafts(browser) {
  const original = 'draft-job', rolled = 'r' + day(1).replace(/-/g, '') + '-' + original;
  const beforeMidnight = L.NOW + (9 * 60 + 57) * 60000;
  for (const scenario of ['matching', 'wrong source', 'shared picker']) {
    const shared = scenario === 'shared picker', matching = scenario !== 'wrong source';
    const extra = fixtures();
    const job = { ...prepLine('Pumpkin soup'), expiryPrep: true, dupOk: true };
    extra[items(day(0)) + original] = job;
    extra[items(day(1)) + rolled] = { ...job, root: original, from: matching ? original : 'another-job', rolledFrom: day(0), rolled: 1 };
    const p = await openPrep(browser, extra, { clock: beforeMidnight, server: beforeMidnight, settings: { shared } });
    try {
      await selectSection(p, section);
      await p.locator('#nbr-' + original + ' .nb-box').click();
      const form = p.locator('[data-px-form="label"]');
      await form.locator('[name="made"]').fill(day(0));
      await L.pick(p, '[data-px-form="label"] [name="storage"]', 'fridge');
      if (shared) {
        // Deliberate Cancel abandons the label. A midnight interruption must preserve a second attempt.
        await form.locator('[type="submit"]').click();
        await p.locator('#pt-sheet button[data-pt="cancel"]').click();
        assert.equal(await p.locator(action('resume-draft')).count(), 0);
        assert.equal((await dump(p))[items(day(0)) + original].done, false);
        assert.equal(records(await dump(p), stock).length, 3);
        await p.locator('#nbr-' + original + ' .nb-box').click();
        await form.locator('[name="made"]').fill(day(0));
        await L.pick(p, '[data-px-form="label"] [name="storage"]', 'fridge');
        await form.locator('[type="submit"]').click();
        await p.locator('#pt-sheet [role="dialog"]').waitFor();
      }
      await p.clock.pauseAt(beforeMidnight + 4 * 60000);
      await p.clock.resume();
      await L.waitFor(p, id => !!document.getElementById('nbr-' + id), rolled);
      await p.locator('.ks-b[data-v="pans"]').click();
      await selectSection(p, section);
      await p.locator(action('resume-draft')).click();
      if (matching) {
        assert.match(await form.innerText(), /check today’s prep line/i);
        assert.equal(await form.locator('[name="made"]').inputValue(), day(0));
        assert.equal(await form.locator('[name="storage"]').inputValue(), 'fridge');
        await form.locator('[type="submit"]').click();
        if (shared) {
          const chosen = p.locator('#pt-sheet [data-pt="choose"][data-id="bo"]');
          if (!await chosen.isVisible()) await p.locator('#pt-sheet [data-pt="others"]').click();
          await chosen.click();
        }
        await waitField(p, items(day(1)) + rolled, 'done', true);
        const data = await dump(p);
        assert.equal(data[stock + data[items(day(1)) + rolled].expiryId].made, day(0));
        if (shared) {
          assert.equal(data[items(day(1)) + rolled].preparedById, 'bo');
          assert.equal(data[items(day(1)) + rolled].doneById, 'ann');
          await L.waitFor(p, () => !document.querySelector('[data-p="px-resume-draft"]'));
        }
      } else {
        assert.equal(await form.count(), 0);
        assert.match(await p.locator(action('resume-draft')).locator('..').innerText(), /what you typed is kept here/i);
        assert.equal((await dump(p))[items(day(1)) + rolled].done, false);
        await p.locator(action('forget-draft')).click();
        assert.equal(await p.locator(action('resume-draft')).count(), 0);
      }
      assert.equal((await dump(p))[items(day(0)) + original].done, false);
      assert.deepEqual(p.errors, []);
    } finally { await p.context().close(); }
  }
}

// Only confirmed due stock gets the due highlight. The summary names a cold or failed read.
async function expiryHighlight(browser) {
  const p = await openPrep(browser, fixtures(), { width: 1280, cold: '/expiryBatches$' });
  try {
    await selectSection(p, section);
    const check = fold(p), summary = check.locator(':scope > summary');
    await summary.getByText('Waiting for signal', { exact: true }).waitFor();
    assert.equal(await check.evaluate(el => el.classList.contains('px-attention')), false);
    await p.evaluate(() => __fake.warm());
    await summary.getByText('1 to check', { exact: true }).waitFor();
    assert.equal(await check.evaluate(el => el.classList.contains('px-attention')), true);
    const dueFill = await summary.evaluate(el => getComputedStyle(el).backgroundColor);
    assert.notEqual(dueFill, 'rgba(0, 0, 0, 0)');
    await p.evaluate(key => __fake.write(key, { ...__fake.dump()[key], open: false }), a.key);
    await summary.getByText('Nothing to check today', { exact: true }).waitFor();
    assert.equal(await check.evaluate(el => el.classList.contains('px-attention')), false);
    assert.notEqual(await summary.evaluate(el => getComputedStyle(el).backgroundColor), dueFill);
    await p.evaluate(() => { __fake.denyListen = /\/expiryBatches$/; });
    await selectSection(p, 'Larder');
    await summary.getByText('Not allowed', { exact: true }).waitFor();
    assert.equal(await check.evaluate(el => el.classList.contains('px-read-error')), true);
    assert.deepEqual(p.errors, []);
  } finally { await p.context().close(); }
}

// An unconfirmed answer retains the last server page, including its known 100-batch limit.
async function partialExpiryHighlight(browser) {
  const data = fixtures();
  for (let i = 0; i < 101; i++) {
    const batch = tub('partial-' + i, 0);
    data[batch.key] = batch.data;
  }
  const p = await openPrep(browser, data, { width: 1280, height: 900 });
  try {
    await selectSection(p, section);
    const summary = fold(p).locator(':scope > summary');
    await summary.getByText('Not all shown', { exact: true }).waitFor();
    await p.evaluate(() => { __fake.cold = /\/expiryBatches$/; __fake.ack(); });
    await summary.getByText('Not all shown · old copy', { exact: true }).waitFor();
    assert.equal(await fold(p).evaluate(el => el.classList.contains('px-attention')), true);
    await p.evaluate(() => __fake.warm());
    await summary.getByText('Not all shown', { exact: true }).waitFor();
    await details(p, a);
    await p.evaluate(() => { __fake.mode = 'hold'; });
    await p.locator(action('used')).click();
    await summary.getByText('Not all shown · not sent', { exact: true }).waitFor();
    await p.evaluate(() => { __fake.mode = 'ok'; __fake.release(); });
    await waitField(p, a.key, 'outcome', 'used');
    await summary.getByText('Not all shown', { exact: true }).waitFor();
    assert.deepEqual(p.errors, []);
  } finally { await p.context().close(); }
}

// In the two-page notebook the section check comes first, followed by Quick add, with Done today at the bottom.
async function desktopSidebar(browser) {
  const extra = fixtures(true);
  const offers = [
    'Roast sweet potatoes for the salad', 'Portion vegetable stock for service', 'Cook pumpkin soup for the pass',
    'Wash and dry salad leaves', 'Toast the sourdough crumbs', 'Prepare herb butter for service',
    'Chop herbs for the dressing', 'Bring tomato passata to the boil', 'Pick thyme for the stock',
    'Dice spring onions for garnish', 'Portion the roast vegetables', 'Whisk lemon and mustard dressing',
    'Prepare roasted onion gravy', 'Cook brown rice for service', 'Whip cream for the dessert',
    'Strain the pan sauces', 'Chop enough parsley for service', 'Trim peas for the risotto',
    'Cut lemons for the fish', 'Roast mushrooms for garnish', 'Blanch beans for the pass',
    'Weigh parmesan for service', 'Mix a fresh coleslaw', 'Peel garlic for the kitchen',
    'Mix the crumb for service', 'Portion chilled soup for the pass'
  ];
  offers.forEach((text, i) => {
    extra[path('learned', 'offer' + i)] = { text, uses: 30 - i, typed: 30 - i, secs: { pans: { name: section, n: 4 } },
      dow: i < 12 ? { [new Date(L.NOW).getDay()]: 3 } : {} };
  });
  const p = await openPrep(browser, extra, { width: 1280, height: 900 });
  const q = p.locator('.nb-right .nb-quick .nb-usual');
  const selector = '.px-expiry';
  async function locationIs(side) {
    await L.waitFor(p, side => {
      const folds = document.querySelectorAll('.px-expiry');
      return folds.length === 1 && !!folds[0].closest('.nb-right') === side;
    }, side);
    assert.equal(await p.locator(selector + ':visible').count(), 1);
    assert.equal(await L.overflow(p), false);
  }
  try {
    await selectSection(p, section);
    await locationIs(true);
    assert.equal(await fold(p).evaluate(el => el.open), false);
    const heading = fold(p).locator(':scope > summary');
    assert.ok(await heading.getByText(/Pans/i).count() || /Pans/i.test(await heading.getAttribute('aria-label') || ''));
    const side = p.locator('.nb-right .nb-side');
    const quick = side.locator('.nb-quick');
    const queue = q.locator('button');
    const card = side.locator('.px-side-card');
    const stockBox = await card.boundingBox(), quickBox = await quick.boundingBox();
    const doneBox = await side.locator('.nb-history').boundingBox();
    assert.ok(stockBox.y + stockBox.height <= quickBox.y + 1, 'the whole expiry card comes before Quick add');
    assert.ok(quickBox.y + quickBox.height <= doneBox.y + 1, 'Done today comes after Quick add');
    assert.equal(await side.locator(':scope > :first-child').evaluate(el => el.matches('.px-side-card')), true);
    assert.equal(await side.locator(':scope > :last-child').evaluate(el => el.matches('.nb-history')), true);
    assert.equal(await q.locator('button:visible').count(), 3);
    const shiftPrompt = p.locator('.px-shift');
    assert.equal(await shiftPrompt.count(), 1);
    assert.equal(await shiftPrompt.evaluate(el => !!el.closest('.px-side-card')), true);
    await shiftPrompt.getByRole('button', { name: 'Hide' }).click();
    assert.equal(await shiftPrompt.count(), 0);
    assert.equal((await dump(p))[a.key].open, true);
    await quick.getByRole('button', { name: /more suggestions/i }).click();
    await L.waitFor(p, count => document.querySelectorAll('.nb-right .nb-quick .nb-usual button').length === count, offers.length);
    assert.ok(await q.evaluate(el => el.scrollHeight > el.clientHeight + 44 && /auto|scroll/.test(getComputedStyle(el).overflowY)));
    await q.hover();
    const readPositions = () => p.evaluate(() => [document.querySelector('.nb-left .nb-body').scrollTop,
      document.querySelector('.nb-right .nb-body').scrollTop, window.scrollY]);
    const before = await readPositions();
    await p.mouse.wheel(0, 250);
    await L.waitFor(p, () => document.querySelector('.nb-quick .nb-usual').scrollTop > 100);
    assert.deepEqual(await readPositions(), before, 'scrolling Quick add leaves the notebook and Handy in place');

    await queue.last().click();
    const lastOffer = offers.at(-1);
    await L.waitFor(p, ([prefix, name]) => Object.entries(__fake.dump()).some(([k, v]) =>
      k.startsWith(prefix) && v.text === name && v.station === 'Pans' && !v.done), [items(day(0)), lastOffer]);
    assert.equal(await fold(p).getAttribute('data-section'), section);

    await details(p, a);
    const detailSummary = p.locator(action('details') + '[data-id="' + batchId(a) + '"]');
    await detailSummary.focus();
    const reads = () => p.evaluate(() => __fake.reads.filter(key => key.includes('/expiryBatches')).length);
    const beforeResize = await reads();
    for (const width of [899, 390, 768, 900, 1920]) {
      await p.setViewportSize({ width, height: width < 900 ? 844 : 900 });
      await locationIs(width >= 900);
      assert.equal(await fold(p).getAttribute('data-section'), section);
      assert.equal(await fold(p).evaluate(el => el.open), true);
      assert.equal(await inspect(p, a).getAttribute('aria-expanded'), 'true');
      assert.equal(await detailSummary.evaluate(el => el === document.activeElement), true, 'resize retains the selected tub and keyboard focus at ' + width);
    }
    assert.equal(await reads(), beforeResize);
    await p.emulateMedia({ media: 'print' });
    assert.equal(await fold(p).isVisible(), false);
    assert.equal(await p.locator(action('discard')).isVisible(), false);
    assert.equal(await p.locator('#nbr-job0').isVisible(), true);
    await p.emulateMedia({ media: 'screen' });

    await p.locator(action('used')).click();
    await waitField(p, a.key, 'outcome', 'used');
    await currentSlip(p).filter({ hasText: /used up/i }).waitFor();
    assert.equal(await currentSlip(p).evaluate(el => !!el.closest('.nb-right')), true);
    assert.equal((await dump(p))[b.key].open, true);
    await selectSection(p, 'Larder');
    await details(p, other);
    assert.equal(await fold(p).getAttribute('data-section'), 'Larder');
    assert.equal(await inspect(p, b).count(), 0);
    assert.equal(await p.locator(selector).count(), 1);
    await p.locator('[data-p="wall"][data-v="1"]').click();
    await L.waitFor(p, () => !!document.querySelector('.wb-col .px-expiry'));
    assert.equal(await p.locator(selector).count(), 1);
    assert.deepEqual(p.errors, []);
  } finally { await p.context().close(); }
}

async function busyService(browser) {
  // Allow a row for different browser fonts. The settled pre-feature notebook showed 6, 12, 9 and 12.
  for (const [width, height, touch, minimum] of [[390, 844, true, 5], [768, 1024, true, 10], [1280, 900, false, 7], [1920, 1080, true, 10]]) {
    const p = await openPrep(browser, fixtures(true), { width, height, touch });
    try {
      await selectSection(p, section);
      const f = fold(p);
      await f.waitFor();
      // Measure the notebook after the separate section-choice confirmation has cleared.
      await p.clock.fastForward(11000);
      await L.settle(p, 300);
      assert.equal(await f.evaluate(e => e.open), false);
      assert.equal(await p.locator('.nb-row[id^="nbr-job"]').count(), 14);
      const full = await p.locator('.nb-row[id^="nbr-job"]').evaluateAll(rows => rows.filter(el => {
        const r = el.getBoundingClientRect(), x = r.left + r.width / 2;
        return [r.top + 1, r.bottom - 2].every(y => y >= 0 && y < innerHeight && el.contains(document.elementFromPoint(x, y)));
      }).length);
      console.log(width + ' x ' + height + ': ' + full + ' unfinished jobs fully visible above app controls');
      assert.ok(full >= minimum, width + ' px must keep at least ' + minimum + ' complete, unobstructed jobs');
      assert.equal(await L.overflow(p), false);
      await unfold(p);
      assert.equal(await f.locator(action('batch') + ':visible').count(), 3);
      await f.locator(action('more')).click();
      assert.equal(await f.locator(action('batch') + ':visible').count(), 11);
      await f.locator(action('upcoming')).click();
      assert.equal(await f.locator(action('batch') + ':visible').count(), 12);
      assert.equal(await inspect(p, other).count(), 0);
      await details(p, a);
      for (const name of ['used', 'discard', 'prep-more']) {
        const size = await p.locator(action(name)).boundingBox();
        assert.ok(size && size.width >= 43.9 && size.height >= 43.9, width + ' px ' + name + ' tap target');
      }
      assert.equal(await L.overflow(p), false);
      await p.emulateMedia({ media: 'print' });
      assert.equal(await p.locator(action('prep-more')).isVisible(), false);
      assert.equal(await p.locator('#nbr-job0').isVisible(), true);
      await p.emulateMedia({ media: 'screen' });
      await selectSection(p, 'Larder');
      await details(p, other);
      assert.equal(await inspect(p, a).count(), 0);
      assert.deepEqual(p.errors, []);
    } finally { await p.context().close(); }
  }
}

// Step 5 of the device coverage plan, F4 (30 Nov 2026): Log wastage is the book's shared sheet, not a plain dialog.
// On a phone it sits on the bottom edge with a grip, from 768 px it is centred, it takes the shared shade, and a swipe
// down on its grip cancels it through the sheet's own Cancel, so nothing is logged.
async function sharedSheet(browser) {
  for (const [width, height, touch] of [[390, 844, true], [1280, 900, false]]) {
    const p = await openPrep(browser, fixtures(), { width, height, touch });
    try {
      await selectSection(p, section);
      await details(p, a);
      await p.locator(action('discard')).click();
      const sheet = p.locator('dialog.px-sheet');
      await L.waitFor(p, () => !!document.querySelector('dialog.px-sheet.ux-modal'));
      const box = await sheet.evaluate(d => { const r = d.getBoundingClientRect(), b = getComputedStyle(d, '::backdrop');
        return { left: Math.round(r.left), right: Math.round(innerWidth - r.right), bottom: Math.round(innerHeight - r.bottom), top: Math.round(r.top),
          grip: !!d.querySelector(':scope > .ux-modal-grip'), shade: b.backgroundColor, head: !!d.querySelector('.ux-modal-head #px-title') }; });
      assert.ok(box.head, width + ' px: the shared header holds the title');
      assert.equal(box.shade, 'rgba(28, 29, 31, 0.533)', width + ' px: the shared shade behind the sheet');
      if (width < 768) {
        assert.ok(box.left === 0 && box.right === 0 && box.bottom === 0 && box.grip, 'phone: a bottom sheet edge to edge, with a grip (' + JSON.stringify(box) + ')');
        const before = records(await dump(p), waste(day(0))).length;
        await p.locator('[data-px-form="discard"] [name="amount"]').fill('1.5');
        const grip = await p.locator('dialog.px-sheet > .ux-modal-grip').boundingBox();
        await p.mouse.move(grip.x + grip.width / 2, grip.y + 8); await p.mouse.down();
        for (let y = 20; y <= 160; y += 20) await p.mouse.move(grip.x + grip.width / 2, grip.y + 8 + y);
        await p.mouse.up();
        await L.waitFor(p, () => !document.querySelector('dialog.px-sheet'));
        assert.equal(records(await dump(p), waste(day(0))).length, before, 'phone: a swipe down on the grip is Cancel, nothing is logged');
      } else {
        assert.ok(Math.abs(box.left - box.right) <= 1 && box.top > 0 && box.bottom > 0, 'laptop: a centred box (' + JSON.stringify(box) + ')');
      }
      assert.equal(await L.overflow(p), false);
      assert.deepEqual(p.errors, []);
    } finally { await p.context().close(); }
  }
}

(async () => {
  const browser = await L.start();
  try {
    for (const test of [sharedSheet, expiryHighlight, partialExpiryHighlight, desktopSidebar, busyService, regularTick, topUp, logDiscard, lastTubFocus, restrictedRoles, sharedTick, physicalQuality, queuedOutcome, repeatPrep, emptySections, midnight, overnightDrafts, rolledLabelDrafts]) {
      await test(browser);
      console.log('PASS ' + test.name);
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exit(1); });
