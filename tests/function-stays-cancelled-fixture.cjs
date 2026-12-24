const F = require('./function-draft-status-fixture.cjs');
const { L } = F;
const M = require('../js/functions');
const id = 'lantern', root = 'kitchens/' + L.PIN + '/', booking = root + 'functions/' + id;
const configKey = root + 'config/main';
const route = '#/functions/' + id, badge = '.fe-head .fn-tag';
const save = '[data-fe="save"]', keep = '[data-fe="mine"]';
const remoteNotes = 'Booked for dinner with room for two more';
const day = M.kday(L.NOW), at = M.kat(day, M.hmMin('14:10'));
const order = root + 'orders/' + day + '/lines/fn-' + id;
const prep = root + 'days/' + day + '/items/fn-lantern-antipasto-platter';

async function open(browser, width, status = 'confirmed') {
  const first = M.derive(Object.assign({}, F.extra[booking], {
    status, od: status === 'confirmed' ? day : '',
    confAt: status === 'draft' ? 0 : F.extra[booking].confAt,
    confBy: status === 'draft' ? '' : 'sam'
  }));
  if (status === 'cancelled') { first.canAt = L.NOW - M.MIN; first.canBy = 'sam'; }
  first.effects = M.effects(first, id);
  const cfg = F.extra[configKey];
  const extra = Object.assign({}, F.extra, { [booking]: first, [configKey]: Object.assign({}, cfg, {
    fnIds: cfg.fnIds.concat('tom'), people: cfg.people.concat({ id: 'tom', name: 'Tom', role: 'staff', active: true })
  }) });
  if (status === 'confirmed') {
    extra[order] = Object.assign({}, first.effects.order, { deleted: false, addedBy: 'Sam', addedById: 'sam', addedAt: L.NOW });
    extra[prep] = Object.assign({}, first.effects.prep['fn-lantern-antipasto-platter'], { deleted: false, addedBy: 'Sam', addedById: 'sam', addedAt: L.NOW });
  }
  const page = await L.open(browser, route, { who: 'ann', width, deviceMode: 'shared', clock: at + M.MIN, extra });
  await page.locator(F.notes).waitFor();
  return page;
}

async function remoteStatus(page, status, by = 'sam', removed = false, change = {}) {
  await page.evaluate(({ booking, order, prep, day, at, id, status, by, removed, remoteNotes, notes, loc, action }) => {
    const fake = window.__fake, before = fake.dump()[booking];
    const next = Object.assign({}, before, { v: before.v + 1, by, upd: at, status, removed, od: status === 'confirmed' ? day : '' });
    if (status === 'cancelled' && before.status !== 'cancelled') {
      next.canBy = by;
      next.canAt = at;
      if (!next.confAt) { next.confAt = at - 60000; next.confBy = by; }
    } else if (status === 'confirmed' && before.status !== 'confirmed') {
      next.confBy = by;
      next.confAt = at;
    }
    if (notes != null) next.notes = notes;
    else if (!removed && !before.removed && before.status === status) next.notes = remoteNotes;
    if (loc != null) next.loc = loc;
    const what = action || (removed ? 'Deleted from list' : before.removed ? 'Restored to cancelled list' :
      before.status === status ? 'Service and dietary notes changed' :
        status === 'cancelled' ? 'Cancelled' : status === 'confirmed' ? 'Confirmed' : 'Back to draft');
    next.chg = [{ by, at, what }].concat(before.chg || []).slice(0, 8);
    window.LK_FN.M.derive(next);
    next.effects = window.LK_FN.M.effects(next, id);
    fake.write(booking + '/hist/' + before.v, { was: before, at, what });
    if (before.od && !next.od) {
      for (const key of [order, prep]) {
        const row = fake.dump()[key];
        if (row) fake.write(key, Object.assign({}, row, { deleted: true, deletedAt: at, deletedBy: 'Sam' }));
      }
    }
    fake.write(booking, next);
  }, { booking, order, prep, day, at: at + (change.after || 0), id, status, by, removed, remoteNotes, notes: change.notes, loc: change.loc, action: change.action });
}

async function lock(page) {
  await page.evaluate(() => {
    localStorage.setItem('lk.prep.seen', String(Date.now() - 11 * 60000));
    window.dispatchEvent(new Event('lk-clock'));
  });
  await L.waitFor(page, () => !!window.LK_PREP.workLock() && !window.LK_PREP.privateAccess());
}

async function unlock(page, version = 2) {
  await page.evaluate(() => window.LK_PREP.signIn(location.hash));
  const name = '.p-name[data-id="ann"]';
  await L.waitFor(page, name => !!document.querySelector('#pf1,' + name), name);
  if (!await page.$('#pf1')) await page.click(name);
  await page.locator('#pf1').waitFor();
  await page.fill('#pf1', '2222');
  await L.waitFor(page, () => window.LK_PREP.privateAccess(), null, 10000);
  if (!await page.evaluate(route => location.hash === route, route)) await page.evaluate(route => { location.hash = route; }, route);
  await page.locator(F.notes).waitFor();
  await L.waitFor(page, ({ id, version }) => window.LK_FN.list().some(f => f.id === id && f.v === version), { id, version });
}

async function ask(page) {
  await page.click(save);
  await page.locator(F.warning).waitFor();
}

async function waitSaved(page, version) {
  await L.waitFor(page, ({ booking, version }) => window.__fake.dump()[booking].v === version &&
    !document.querySelector('.fe-saving'), { booking, version });
}

async function keepMine(page, version = 3) {
  await page.click(keep);
  await waitSaved(page, version);
}

async function cancellationEffects(page) {
  return page.evaluate(({ booking, order, prep }) => {
    const store = window.__fake.dump();
    return { doc: store[booking], order: store[order], prep: store[prep], history: store[booking + '/hist/2'],
      band: (document.getElementById('fn-band') || {}).textContent || '' };
  }, { booking, order, prep });
}

const bookingReads = page => page.evaluate(key => window.__fake.reads.filter(path => path === key).length, booking);
const bookingWrites = page => page.evaluate(key => window.__fake.writes.filter(batch => batch.some(op => op.path === key)).length, booking);

module.exports = { F, L, open, remoteStatus, lock, unlock, ask, keepMine, waitSaved, cancellationEffects, bookingReads, bookingWrites, remoteNotes, badge, save, at };
