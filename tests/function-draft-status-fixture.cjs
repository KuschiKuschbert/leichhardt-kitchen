const L = require('./lib');
const M = require('../js/functions');
const id = 'lantern';
const route = '#/functions/' + id;
const key = 'kitchens/' + L.PIN + '/functions/' + id;
const draftKey = 'lk.fe.draft.' + id;
const notes = '[data-ff="notes"]';
const warning = '.fe-conflict';
const localNotes = 'Keep two platters for the late table';
const otherRoom = 'Dining room';
const date = L.ymd(new Date(L.NOW));
const seed = L.seed();
const configKey = 'kitchens/' + L.PIN + '/config/main';
const extra = {
  [configKey]: Object.assign({}, seed[configKey], { fnIds: ['ann', 'sam'] }),
  [key]: M.derive({
    v: 1, name: 'Lantern dinner', status: 'confirmed', date, start: L.NOW, loc: 'Beer garden', guests: 24, mode: 'all',
    notes: 'Booked for dinner', kc: '', rounds: [{ at: L.NOW + 15 * M.MIN, note: '' }],
    lines: [{ rid: 'antipasto-platter', name: 'Antipasto Platter', unit: 'platter', spec: '', fp: '', qty: 3, u: M.toU([3]) }],
    was: {}, chg: [{ at: L.NOW - M.MIN, by: 'sam', what: 'Confirmed' }], cBy: 'sam', cAt: L.NOW - M.DAY, confBy: 'sam', confAt: L.NOW - M.DAY, by: 'sam', upd: L.NOW - M.MIN
  })
};
const band = '#fn-band [data-fn="open"][data-id="' + id + '"]';
const sheet = '.fn-sheet';
const save = '[data-fe="save"]';

async function open(browser, width, deviceMode) {
  const page = await L.open(browser, route, { who: 'ann', width, extra, deviceMode });
  await page.locator(notes).waitFor();
  return page;
}

const record = page => page.evaluate(key => window.__fake.dump()[key], key);
const draft = page => page.evaluate(key => JSON.parse(localStorage.getItem(key)), draftKey);

async function edit(page) {
  await page.fill(notes, localNotes);
  await L.waitFor(page, key => localStorage.getItem(key) != null, draftKey);
}

async function colleagueSaves(page, { contactOnly = false, confirms = false } = {}) {
  const version = await page.evaluate(({ key, otherRoom, contactOnly, confirms }) => {
    const old = window.__fake.dump()[key];
    const upd = window.LK_TIME.now();
    if (contactOnly) window.__fake.write(key.replace('/functions/', '/fncontact/'), { cname: 'Example contact', phone: '', email: '', upd });
    const chg = contactOnly ? old.chg : [{ at: upd, by: 'sam', what: 'Place now ' + otherRoom }].concat(old.chg);
    const change = { v: old.v + 1, loc: contactOnly ? old.loc : otherRoom, by: 'sam', upd, chg };
    if (confirms) change.status = 'confirmed';
    window.__fake.write(key, Object.assign({}, old, change));
    return change.v;
  }, { key, otherRoom, contactOnly, confirms });
  await L.waitFor(page, ({ id, version }) => window.LK_FN.list().some(f => f.id === id && f.v === version), { id, version });
}

async function reopen(page) {
  await page.evaluate(() => { location.hash = '#/functions'; });
  await page.locator(notes).waitFor({ state: 'detached' });
  await page.evaluate(route => { location.hash = route; }, route);
  await page.locator(notes).waitFor();
}

function waitForStatus(page, version) {
  return L.waitFor(page, ({ key, id, version }) => window.__fake.dump()[key].v === version && !window.LK_FN.statusBusy(id),
    { key, id, version });
}

async function status(page, action, version) {
  await page.click(sheet + ' [data-fn="status"][data-v="' + action + '"]');
  await waitForStatus(page, version);
}

async function holdCancellation(page) {
  await page.evaluate(() => {
    const book = window.LK_PREP.book;
    window.LK_PREP.book = function () {
      const api = book(), W = api.W;
      api.W = function () {
        window.LK_PREP.book = book;
        window.__fake.mode = 'hold';
        return W.apply(api, arguments);
      };
      return api;
    };
  });
  await page.click(sheet + ' [data-fn="status"][data-v="cancel"]');
  await L.waitFor(page, () => window.__fake.mode === 'hold');
}

async function releaseCancellation(page, version) {
  await page.evaluate(() => { window.__fake.mode = 'ok'; window.__fake.release(); });
  await waitForStatus(page, version);
}

async function saveNotes(page, previousVersion) {
  await page.click(save);
  await L.waitFor(page, ({ key, previousVersion, warning }) => window.__fake.dump()[key].v > previousVersion || !!document.querySelector(warning),
    { key, previousVersion, warning });
}

module.exports = { L, extra, open, edit, record, draft, colleagueSaves, reopen, status, holdCancellation, releaseCancellation, saveNotes, localNotes, otherRoom, notes, warning, band, sheet };
