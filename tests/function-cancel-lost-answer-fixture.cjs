const F = require('./function-draft-status-fixture.cjs');
const { L } = F;
const notice = '.p-toasts .p-toast-msg';
const actionButton = '.p-toasts .p-toast-btn';
const selectStatus = action => '[data-fe="status"][data-v="' + action + '"]';

async function ready(page, action) {
  if (action !== 'undo') return;
  await page.click(selectStatus('cancel'));
  await L.waitFor(page, () => !!document.querySelector('[data-fe="status"][data-v="undo"]:not([disabled])'));
}

async function settled(page, message) {
  await L.waitFor(page, ({ notice, message }) => {
    const el = document.querySelector(notice);
    return !window.LK_FN.statusBusy('lantern') && el && message.some(s => el.textContent.includes(s));
  }, { notice, message });
}

function loseAfterWrite(page) {
  return page.evaluate(() => { window.__fake.lose = /\/functions\/lantern$/; });
}

async function watchReply(page, options) {
  await page.evaluate(options => {
    const control = window.__statusReply = { reads: 0, attempts: 0, options };
    const book = window.LK_PREP.book, path = /\/functions\/lantern$/;
    const matches = ref => path.test(Array.isArray(ref.path) ? ref.path.join('/') : ref.path);
    if (options.landed) window.__fake.lose = path;
    if (options.refused) window.__fake.deny = path;
    window.LK_PREP.book = function () {
      const api = book(), write = api.W, read = api.fromServer;
      api.W = function (ops, context) {
        if (!ops.some(op => matches(op[1]))) return write(ops, context);
        control.attempts++;
        control.ops = ops;
        if (options.unreadable) window.__fake.failReads = path;
        if (options.missed) return Promise.reject({ code: options.missedCode || 'unavailable' });
        if (options.landedAs) return write(ops, context).then(() => { throw { code: options.landedAs }; });
        if (options.codeLess) return write(ops, context).then(() => { throw new Error('The reply was lost after the booking was saved.'); });
        if (!options.holdWrite) return write(ops, context);
        if (options.refused) {
          const reply = write(ops, context).then(() => null, err => err);
          return new Promise((resolve, reject) => {
            control.releaseWrite = () => reply.then(err => { if (err) reject(err); else resolve(); });
          });
        }
        window.__fake.mode = 'hold';
        control.releaseWrite = () => { window.__fake.mode = 'ok'; window.__fake.release(); };
        return write(ops, context);
      };
      api.fromServer = function (ref) {
        if (!matches(ref)) return read(ref);
        if (options.failPreflight && !control.attempts) {
          return new Promise((_, reject) => { control.release = () => reject({ code: 'unavailable' }); });
        }
        if (!control.attempts) {
          const reply = read(ref);
          if (!options.holdPreflight) return reply;
          return new Promise(resolve => { control.release = () => resolve(reply); });
        }
        control.reads++;
        if (control.reads !== options.hold) return read(ref);
        // capture: the answer is in before the test goes on. A lock meanwhile refuses a read still on its way, and the
        // book then rightly says that no answer came (25 Dec 2026)
        if (!options.capture) return new Promise(resolve => { control.release = () => resolve(read(ref)); });
        const reply = read(ref);
        return new Promise(resolve => {
          const hold = () => { control.release = () => resolve(reply); };
          reply.then(hold, hold);
        });
      };
      return api;
    };
  }, options);
}

const waitForWrite = page => L.waitFor(page, () => !!window.__statusReply.releaseWrite);
const releaseWrite = page => page.evaluate(() => window.__statusReply.releaseWrite());

const replyCounts = page => page.evaluate(() => ({ reads: window.__statusReply.reads, attempts: window.__statusReply.attempts }));
const waitForRead = page => L.waitFor(page, () => !!window.__statusReply.release);
const releaseRead = page => page.evaluate(() => { const c = window.__statusReply; const release = c.release; delete c.release; release(); });

async function sendLate(page) {
  await page.evaluate(() => {
    const store = window.__fake.dump();
    window.__statusReply.ops.forEach(([kind, ref, body, merge]) => {
      if (kind !== 'set') throw new Error('The status batch should only set records.');
      const path = Array.isArray(ref.path) ? ref.path.join('/') : ref.path;
      window.__fake.write(path, Object.assign({}, merge ? store[path] : {}, body));
    });
  });
}

function counts(page) {
  return page.evaluate(() => {
    const booking = /\/functions\/lantern$/;
    return {
      reads: window.__fake.reads.filter(k => booking.test(k)).length,
      histories: window.__fake.reads.filter(k => /\/functions\/lantern\/hist\//.test(k)).length,
      writes: window.__fake.writes.filter(batch => batch.some(op => booking.test(op.path))).length
    };
  });
}

module.exports = { F, L, notice, actionButton, selectStatus, ready, settled, loseAfterWrite, counts, watchReply, waitForWrite, releaseWrite, replyCounts, waitForRead, releaseRead, sendLate };
