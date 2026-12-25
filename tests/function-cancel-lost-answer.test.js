const C = require('./function-cancel-lost-answer-fixture.cjs');
const editor = require('./function-stays-cancelled-fixture.cjs');
const { F, L } = C;
const { R, ok } = L.results();

async function withForm(browser, width, action, run, deviceMode) {
  const page = await F.open(browser, width, deviceMode);
  try {
    await F.edit(page);
    await C.ready(page, action);
    await run(page, (await F.record(page)).v);
  } finally { await page.context().close(); }
}

const still = 'Lantern dinner: still no answer. Open the function again before you try again.';
const newer = 'Lantern dinner changed on another device. Open it again to see the latest.';
const unclear = action => 'Lantern dinner: no answer came. ' + (action === 'cancel' ? 'It may be cancelled.' : 'The cancellation may be undone.') +
  ' Read it again before you try again.';
const success = action => action === 'cancel' ? 'cancelled. The kitchen is told.' : 'cancellation undone.';
const result = action => action === 'cancel' ? 'undo' : 'cancel';

const buttonText = page => L.txt(page, C.actionButton);
const isRed = page => page.evaluate(() => !!document.querySelector('.p-toasts .p-toast-bad'));
async function phoneCoverage(page) {
  const overlap = () => {
    const toast = document.querySelector('.p-toasts .p-toast-bad');
    if (!toast) return false;
    const box = toast.getBoundingClientRect();
    return [...document.querySelectorAll('.tabbar a, .fe-bar [data-fe="save"], .fe-bar [data-fe="review"]')].some(el => {
      const r = el.getBoundingClientRect();
      const x = (Math.max(box.left, r.left) + Math.min(box.right, r.right)) / 2;
      const y = (Math.max(box.top, r.top) + Math.min(box.bottom, r.bottom)) / 2;
      return r.width && r.height && box.left < r.right && box.right > r.left && box.top < r.bottom - 1 && box.bottom > r.top + 1 &&
        toast.contains(document.elementFromPoint(x, y));
    });
  };
  const samples = [];
  for (const ms of [0, 100, 200, 9500]) {
    if (ms) await page.clock.runFor(ms);
    samples.push(await page.evaluate(overlap));
  }
  return samples;
}

async function sameDraft(page, before) {
  return (await F.draft(page)).v === before && await page.inputValue(F.notes) === F.localNotes;
}

const pageStatus = '[data-fn="status"][data-id="lantern"]';

async function go(page, hash, selector) {
  await page.evaluate(hash => { location.hash = hash; }, hash);
  await page.locator(selector).first().waitFor();
}

async function withFunctionPage(browser, width, run, deviceMode) {
  const page = await F.open(browser, width, deviceMode);
  try {
    await go(page, '#/fn/lantern', pageStatus);
    await run(page);
  } finally { await page.context().close(); }
}

async function normalRepliesAcrossPages(browser, width) {
  const at = width + ' px, ';
  await withFunctionPage(browser, width, async page => {
    await C.watchReply(page, { holdWrite: true });
    await page.click(pageStatus);
    await C.waitForWrite(page);
    await go(page, '#/prep', '#prep-root');
    ok(await page.evaluate(() => window.LK_FN.statusBusy('lantern')), at + 'Cancel stays busy on Prep while its reply waits');
    await go(page, '#/fn/lantern', '.fn-page');
    ok(await page.evaluate(s => {
      const button = document.querySelector(s);
      return window.LK_FN.statusBusy('lantern') && button && button.disabled;
    }, pageStatus), at + 'the button is still disabled when reopening the booking before the reply');
    await go(page, '#/prep', '#prep-root');
    await C.releaseWrite(page);
    await L.waitFor(page, () => !window.LK_PREP.unsent());
    await L.settle(page, 400);
    ok((await F.record(page)).status === 'cancelled' && (await L.txt(page, C.notice) || '').includes(success('cancel')) &&
      await buttonText(page) === 'Undo' && !await page.evaluate(() => window.LK_FN.statusBusy('lantern')),
      at + 'a normal Cancel answer arrives on Prep with Undo');
  });

  await withFunctionPage(browser, width, async page => {
    await C.watchReply(page, { holdWrite: true, refused: true });
    await page.click(pageStatus);
    await C.waitForWrite(page);
    await go(page, '#/prep', '#prep-root');
    await C.releaseWrite(page);
    await L.settle(page, 500);
    ok((await F.record(page)).v === 1 && (await L.txt(page, C.notice) || '').startsWith('Not changed.') &&
      await buttonText(page) === 'OK', at + 'a definite refusal arrives on Prep with its usual words and OK');
  });

  await withFunctionPage(browser, width, async page => {
    await page.click(pageStatus);
    await C.settled(page, [success('cancel')]);
    await go(page, '#/prep', '#prep-root');
    const onPrep = await buttonText(page) === 'Undo';
    if (onPrep) {
      await page.click(C.actionButton);
      await L.waitFor(page, () => !window.LK_PREP.unsent());
      await L.settle(page, 450);
    }
    ok(onPrep && (await F.record(page)).v === 3 && (await F.record(page)).status === 'confirmed' &&
      (await L.txt(page, C.notice) || '').includes(success('undo')), at + 'Undo follows a successful Cancel to Prep and works there');
  });
}

async function uncertainReplyAcrossPages(browser, width) {
  await withFunctionPage(browser, width, async page => {
    await C.watchReply(page, { missed: true });
    await page.click(pageStatus);
    await C.settled(page, ['no answer came.']);
    await go(page, '#/prep', '#prep-root');
    const onPrep = await buttonText(page) === 'Read again';
    await C.sendLate(page);
    if (onPrep) {
      await page.click(C.actionButton);
      await L.settle(page, 600);
    }
    const run = await C.replyCounts(page);
    ok(onPrep && run.reads === 2 && run.attempts === 1 &&
      (await L.txt(page, C.notice) || '').includes(success('cancel')) && await buttonText(page) === 'Undo',
      width + ' px, Read again follows the unconfirmed notice to Prep and confirms the arrival with one read');
  });
}

async function errorPathCases(browser) {
  await withFunctionPage(browser, 390, async page => {
    await C.watchReply(page, { failPreflight: true });
    await page.click(pageStatus);
    await C.waitForRead(page);
    await go(page, '#/prep', '#prep-root');
    await C.releaseRead(page);
    await L.settle(page, 500);
    const run = await C.replyCounts(page);
    ok((await F.record(page)).v === 1 && run.attempts === 0 && run.reads === 0 &&
      await L.txt(page, C.notice) === 'Not changed. Check the signal and try again.' && await buttonText(page) === 'OK',
      'a failed read before the write uses the existing refusal on Prep and needs no read-back');
  });

  await withFunctionPage(browser, 390, async page => {
    await C.watchReply(page, { codeLess: true });
    await page.click(pageStatus);
    await C.settled(page, ['Not changed', success('cancel')]);
    const run = await C.replyCounts(page);
    ok((await F.record(page)).v === 2 && run.attempts === 1 && run.reads === 1 &&
      (await L.txt(page, C.notice) || '').includes(success('cancel')) && await buttonText(page) === 'Undo',
      'a code-less rejection after the write checks the saved version once and confirms it');
  });

  await withForm(browser, 390, 'cancel', async page => {
    const before = await C.counts(page);
    await page.evaluate(() => {
      const draw = window.LK_FE.statusChanged;
      window.LK_FE.statusChanged = function (id, saved) {
        if (saved) throw new Error('Lantern dinner and Keep two platters are private test words');
        return draw.apply(this, arguments);
      };
    });
    await page.click(C.selectStatus('cancel'));
    await C.settled(page, ['Not changed', success('cancel')]);
    const n = await C.counts(page);
    const logged = await page.evaluate(() => {
      const log = JSON.parse(localStorage.getItem('lk.errlog') || '{}');
      return Object.values(log.list || {}).find(entry => entry.msg === 'Function status not drawn');
    });
    ok((await F.record(page)).v === 2 && n.reads - before.reads === 1 && n.writes - before.writes === 1 &&
      (await L.txt(page, C.notice) || '').includes(success('cancel')) && await buttonText(page) === 'Undo' &&
      logged && logged.kind === 'event' && !logged.stack && !/Lantern dinner|Keep two platters/.test(JSON.stringify(logged)),
      'a draw error after the acknowledgement leaves the success notice and logs no booking words');
  });
}


async function refusalReplyCases(browser) {
  for (const action of ['cancel', 'undo']) {
    await withForm(browser, 390, action, async (page, before) => {
      await C.watchReply(page, { landedAs: 'permission-denied' });
      await page.click(C.selectStatus(action));
      await C.settled(page, ['Not changed', success(action)]);
      const saved = await F.record(page), run = await C.replyCounts(page);
      ok(saved.v === before + 1 && saved.status === (action === 'cancel' ? 'cancelled' : 'confirmed') &&
        run.reads === 1 && run.attempts === 1 && (await L.txt(page, C.notice) || '').includes(success(action)),
        action + ' saved before permission-denied is confirmed with one booking check');
    });
  }
  await withForm(browser, 390, 'cancel', async (page, before) => {
    await C.watchReply(page, { missed: true, missedCode: 'invalid-argument', unreadable: true });
    await page.click(C.selectStatus('cancel'));
    await C.settled(page, ['Not changed', 'no answer came.']);
    const run = await C.replyCounts(page);
    ok((await F.record(page)).v === before && run.reads === 1 && run.attempts === 1 &&
      await L.txt(page, C.notice) === 'Not changed. Check the signal and try again.' && await buttonText(page) === 'OK',
      'invalid-argument still gives the usual refusal after its one booking check comes back unreadable');
  });
}

async function unclearDrawErrors(browser) {
  for (const paint of ['booking', 'notice']) {
    await withForm(browser, 390, 'cancel', async page => {
      await C.watchReply(page, { missed: true, hold: 1 });
      await page.click(C.selectStatus('cancel'));
      await C.waitForRead(page);
      await page.evaluate(paint => {
        if (paint === 'booking') {
          window.LK_FE.statusChanged = () => { throw new Error('Private test booking words'); };
        } else {
          const toast = window.LK_PREP.toast;
          window.LK_PREP.toast = function (message) {
            toast.apply(this, arguments);
            if (message.includes('no answer came.')) throw new Error('Private test booking words');
          };
        }
      }, paint);
      await C.releaseRead(page);
      await L.settle(page, 400);
      const logged = await page.evaluate(() => {
        const log = JSON.parse(localStorage.getItem('lk.errlog') || '{}');
        return Object.values(log.list || {}).find(entry => entry.msg === 'Function status not drawn');
      });
      ok(await L.txt(page, C.notice) === unclear('cancel') && await buttonText(page) === 'Read again' &&
        logged && logged.kind === 'event' && !logged.stack && !JSON.stringify(logged).includes('Private test booking words'),
        'an error drawing the ' + paint + ' keeps the unclear answer and logs only fixed words');
    });
  }
}

async function answerWithSettingsLoading(browser) {
  for (const missed of [false, true]) {
    await withFunctionPage(browser, 390, async page => {
      await C.watchReply(page, missed ? { missed: true, hold: 1 } : { holdWrite: true });
      await page.click(pageStatus);
      await (missed ? C.waitForRead(page) : C.waitForWrite(page));
      // The permissions check returns false while configState is loading. The signed-in session is still valid.
      await page.evaluate(() => { window.LK_PREP.fnCancelOK = () => false; });
      await (missed ? C.releaseRead(page) : C.releaseWrite(page));
      await L.settle(page, 500);
      const message = await L.txt(page, C.notice), action = await buttonText(page);
      ok(missed ? message && message.includes('It may be cancelled.') && action === 'OK' :
        message && message.includes(success('cancel')) && !action,
        'while settings load, a ' + (missed ? 'lost' : 'normal') + ' reply remains visible without a role-dependent action');
    });
  }
}

async function closeTogether(browser) {
  await withFunctionPage(browser, 390, async page => {
    const other = 'terrace';
    const booking = await F.record(page);
    await page.evaluate(({ booking, other, pin }) => {
      window.__fake.write('kitchens/' + pin + '/functions/' + other, Object.assign({}, booking, { name: 'Terrace lunch' }));
    }, { booking, other, pin: L.PIN });
    await C.watchReply(page, { landedAs: 'permission-denied', hold: 1 });
    await page.click(pageStatus);
    await L.waitFor(page, () => !!window.__statusReply.release || !window.LK_FN.statusBusy('lantern'));
    const pending = await page.evaluate(() => window.LK_FN.statusBusy('lantern'));
    const otherStatus = '[data-fn="status"][data-id="terrace"]';
    await go(page, '#/fn/terrace', otherStatus);
    await page.click(otherStatus);
    await L.waitFor(page, sel => (document.querySelector(sel) || {}).textContent?.includes('Terrace lunch: cancelled.'), C.notice);
    const normal = await buttonText(page) === 'Undo';
    if (pending) await C.releaseRead(page);
    await L.settle(page, 450);
    const lost = (await L.txt(page, C.notice) || '').includes('Lantern dinner: cancelled.') && await buttonText(page) === 'Undo';
    if (lost) {
      await page.click(C.actionButton);
      await L.waitFor(page, pin => window.__fake.dump()['kitchens/' + pin + '/functions/lantern'].status === 'confirmed', L.PIN);
    }
    const otherBooking = await page.evaluate(pin => window.__fake.dump()['kitchens/' + pin + '/functions/terrace'], L.PIN);
    ok(pending && normal && lost && (await F.record(page)).v === 3 && otherBooking.v === 2 && otherBooking.status === 'cancelled',
      'two close cancellations keep their own answers and Undo changes only the booking it names');
  });
}


const prepAction = '#prep-root [data-p="toast-act"]';
const noRole = page => page.evaluate(() => { window.LK_PREP.state.configState = 'loading'; });
const cannotCancel = 'Only a chef, function manager or admin can cancel a function.';
const accessChanged = 'Your access changed. The function has not been changed.';

async function cancelThenPrep(page) {
  await C.watchReply(page, { holdWrite: true });
  await page.click(pageStatus);
  await C.waitForWrite(page);
  await go(page, '#/prep', '#prep-root');
  await C.releaseWrite(page);
  await page.locator(prepAction).waitFor();
}

async function prepActionsAfterAccessChanges(browser, width) {
  await withFunctionPage(browser, width, async page => {
    await cancelThenPrep(page);
    const before = await C.counts(page);
    await noRole(page);
    await page.click(prepAction);
    await L.settle(page, 300);
    ok((await L.txt(page, C.notice)) === cannotCancel && (await F.record(page)).status === 'cancelled' &&
      (await C.counts(page)).writes === before.writes, width + ' px, a Prep Undo with no role explains why it did nothing');
  });

  await withFunctionPage(browser, width, async page => {
    await cancelThenPrep(page);
    await C.watchReply(page, { holdWrite: true });
    await page.click(prepAction);
    await C.waitForWrite(page);
    await L.settle(page, 300);
    // The fake applies the batch locally before returning its reply. Busy and unsent show it still waits.
    const beforeReply = await page.evaluate(sel => ({
      busy: window.LK_FN.statusBusy('lantern'),
      unsent: window.LK_PREP.unsent(),
      notice: document.querySelector(sel)?.textContent || '',
      spoken: document.getElementById('lk-live')?.textContent || ''
    }), C.notice);
    const waiting = beforeReply.busy && beforeReply.unsent && !/Undone:|cancellation undone\./i.test(beforeReply.notice + ' ' + beforeReply.spoken);
    await C.releaseWrite(page);
    await C.settled(page, [success('undo')]);
    ok(waiting && (await F.record(page)).status === 'confirmed' && (await C.replyCounts(page)).attempts === 1,
      width + ' px, an ordinary Prep Undo only confirms after the save');
  });

  await withFunctionPage(browser, width, async page => {
    await C.watchReply(page, { missed: true, hold: 1 });
    await page.click(pageStatus);
    await C.waitForRead(page);
    await go(page, '#/prep', '#prep-root');
    await C.releaseRead(page);
    await page.locator(prepAction).waitFor();
    await noRole(page);
    await page.click(prepAction);
    await L.settle(page, 300);
    const text = await L.txt(page, C.notice) || '', n = await C.replyCounts(page);
    ok(text.includes('It may be cancelled.') && text.endsWith('Open the function again before you try again.') &&
      await buttonText(page) === 'OK' && n.reads === 1 && n.attempts === 1,
      width + ' px, Read again without the role keeps the warning with OK and makes no extra read');
  });
}

async function accessChangedBeforeWrite(browser, width) {
  for (const action of ['cancel', 'undo']) {
    await withForm(browser, width, action, async (page, before) => {
      await C.watchReply(page, { holdPreflight: true });
      await page.click(C.selectStatus(action));
      await C.waitForRead(page);
      await noRole(page);
      await C.releaseRead(page);
      await L.settle(page, 550);
      const n = await C.replyCounts(page);
      ok(await L.txt(page, C.notice) === accessChanged && await buttonText(page) === 'OK' &&
        n.attempts === 0 && (await F.record(page)).v === before,
        width + ' px, ' + action + ' checks access again before starting the write');
    });
  }
}

async function lockOnPrep(page) {
  await go(page, '#/prep', '#prep-root');
  await page.evaluate(() => {
    localStorage.setItem('lk.prep.seen', String(Date.now() - 11 * 60000));
    window.dispatchEvent(new Event('lk-clock'));
  });
  await L.waitFor(page, () => !!window.LK_PREP.workLock() && !window.LK_PREP.privateAccess());
}

async function enterPin(page, person, pin) {
  const signedIn = person => window.LK_PREP.privateAccess() && window.LK_PREP.state.who === person;
  await L.waitFor(page, person => !!document.querySelector('#pf1') ||
    (window.LK_PREP.privateAccess() && window.LK_PREP.state.who === person), person);
  if (!await page.evaluate(signedIn, person)) await page.fill('#pf1', pin);
  await L.waitFor(page, signedIn, person, 10000);
}

const busyOnLantern = page => page.evaluate(() => window.LK_FN.statusBusy('lantern'));
const showsOldAnswer = page => page.evaluate(sel => {
  const notice = document.querySelector(sel), live = document.getElementById('lk-live');
  return /Lantern dinner|Cancelling is waiting/.test((notice?.textContent || '') + ' ' + (live?.textContent || ''));
}, C.notice);

async function statusAcrossLock(browser, width) {
  for (const checking of [false, true]) {
    await withFunctionPage(browser, width, async page => {
      await C.watchReply(page, checking ? { landed: true, hold: 1, capture: true } : { holdWrite: true });
      await page.click(pageStatus);
      await (checking ? C.waitForRead(page) : C.waitForWrite(page));
      await lockOnPrep(page);
      const busy = await busyOnLantern(page);
      await (checking ? C.releaseRead(page) : C.releaseWrite(page));
      await L.waitFor(page, key => window.__fake.dump()[key].status === 'cancelled', 'kitchens/' + L.PIN + '/functions/lantern');
      await L.settle(page, 250);
      const lockedAndQuiet = await busyOnLantern(page) && !await showsOldAnswer(page);
      await enterPin(page, 'ann', '2222');
      await L.settle(page, 550);
      const n = await C.replyCounts(page);
      ok(busy && lockedAndQuiet && !await busyOnLantern(page) && (await L.txt(page, C.notice) || '').includes(success('cancel')) &&
        (await F.record(page)).v === 2 && n.attempts === 1 && n.reads === (checking ? 1 : 0),
        width + ' px, ' + (checking ? 'a booking check' : 'an accepted Cancel') +
        ' stays busy and private on the lock screen, then answers Ann after her PIN');
    }, 'shared');
  }

  await withFunctionPage(browser, width, async page => {
    await C.watchReply(page, { landed: true, hold: 1, capture: true });
    await page.click(pageStatus);
    await C.waitForRead(page);
    await lockOnPrep(page);
    await C.releaseRead(page);
    await L.settle(page, 300);
    const heldAndQuiet = await busyOnLantern(page) && !await showsOldAnswer(page);
    for (let i = 0; i < 2 && await page.$('[data-p="who-change"]'); i++) await page.locator('[data-p="who-change"]').first().click();
    await page.click('.p-name[data-id="bo"]');
    await enterPin(page, 'bo', '3333');
    const noOldForBo = !await busyOnLantern(page) && !await showsOldAnswer(page);
    // Bo's own sign-in may still be sending: Sign out then says Not sent yet and is tapped again (25 Dec 2026)
    await L.waitFor(page, () => window.LK_PREP.signOut(false, true) === true);
    await go(page, '#/prep', '.p-name[data-id="ann"]');
    await page.click('.p-name[data-id="ann"]');
    await enterPin(page, 'ann', '2222');
    await L.settle(page, 400);
    ok(heldAndQuiet && noOldForBo && !await busyOnLantern(page) && !await showsOldAnswer(page) &&
      (await F.record(page)).v === 2 && (await C.replyCounts(page)).attempts === 1,
      width + ' px, Ann’s held answer leaves with the handover and never appears for Bo or for Ann again');
  }, 'shared');
}

async function keepChangesAfterLostCancel(browser, width, fromList) {
  const page = await editor.open(browser, width);
  const from = fromList ? 'Cancel from the list' : 'Cancel from the form';
  try {
    await F.edit(page);
    const starting = await F.record(page);
    if (fromList) {
      const all = '[data-fe="chip"][data-v="all"]';
      await go(page, '#/functions', '#fe-q');
      await L.choose(page, all);
    }
    await C.watchReply(page, { landed: true, hold: 1, capture: true });
    await page.click(C.selectStatus('cancel') + '[data-id="lantern"]');
    await C.waitForRead(page);
    await editor.lock(page);
    await C.releaseRead(page);
    await L.settle(page, 250);
    const cancellation = await F.record(page);
    ok(cancellation.status === 'cancelled' && cancellation.v === starting.v + 1 &&
      (await F.draft(page)).d.notes === F.localNotes && await busyOnLantern(page) && !await showsOldAnswer(page),
      from + ': the landed cancellation and typed draft stay private while the reply waits for the PIN');

    await enterPin(page, 'ann', '2222');
    await C.settled(page, [success('cancel')]);
    await go(page, '#/functions/lantern', F.notes);
    const reply = await C.replyCounts(page);
    ok(await L.txt(page, editor.badge) === 'Cancelled' && await page.inputValue(F.notes) === F.localNotes &&
      reply.reads === 1 && reply.attempts === 1 && (await F.record(page)).v === cancellation.v,
      from + ': one check confirms the cancellation after unlock without saving the draft or repeating the write');

    await page.evaluate(() => { window.__fake.lose = null; });
    await F.colleagueSaves(page);
    const colleague = await F.record(page), writes = (await C.counts(page)).writes;
    await editor.ask(page);
    ok((await L.txt(page, F.warning)).includes('Sam') && (await F.record(page)).loc === F.otherRoom &&
      (await C.counts(page)).writes === writes,
      from + ': Save asks before overwriting the colleague’s later room change');
    await editor.keepMine(page, colleague.v + 1);
    const { doc, prep, order, band } = await editor.cancellationEffects(page);
    ok(doc.status === 'cancelled' && doc.canBy === cancellation.canBy && doc.canAt === cancellation.canAt &&
      doc.notes === F.localNotes && doc.loc === starting.loc && doc.od === '' && prep.deleted && order.deleted &&
      band.includes('Cancelled') && (await C.counts(page)).writes === writes + 1,
      from + ': Keep mine saves the chosen words once and leaves service and buying off');
  } finally { await page.context().close(); }
}

(async () => {
  const browser = await L.start();
  try {
    for (const width of [390, 1280]) {
      await normalRepliesAcrossPages(browser, width);
      await uncertainReplyAcrossPages(browser, width);
      await prepActionsAfterAccessChanges(browser, width);
      await accessChangedBeforeWrite(browser, width);
      await statusAcrossLock(browser, width);
      await keepChangesAfterLostCancel(browser, width, width === 1280);
      for (const action of ['cancel', 'undo']) {
        let unconfirmedCoverage;
        await withForm(browser, width, action, async (page, before) => {
          const at = width + ' px, ' + action + ': ';
          const prior = await C.counts(page);
          await C.loseAfterWrite(page);
          await page.click(C.selectStatus(action));
          await C.settled(page, ['Not changed', action === 'cancel' ? 'cancelled. The kitchen is told.' : 'cancellation undone.']);
          const saved = await F.record(page), draft = await F.draft(page), n = await C.counts(page);
          ok(saved.v === before + 1 && saved.status === (action === 'cancel' ? 'cancelled' : 'confirmed'),
            at + 'the server took the action before the reply was lost');
          ok(await page.$(C.selectStatus(action === 'cancel' ? 'undo' : 'cancel')) && draft.v === saved.v &&
            await page.inputValue(F.notes) === F.localNotes && !(await L.txt(page, C.notice)).includes('Not changed'),
            at + 'the form shows the confirmed change and keeps its notes');
          ok(n.reads - prior.reads === 2 && n.histories - prior.histories === (action === 'undo' ? 1 : 0) && n.writes - prior.writes === 1,
            at + 'one extra booking read checks the lost reply, with no second write');
        });
        await withForm(browser, width, action, async (page, before) => {
          const at = width + ' px, ' + action + ' before arrival: ';
          await C.watchReply(page, { missed: true, hold: 2 });
          await page.click(C.selectStatus(action));
          await C.settled(page, ['no answer came.']);
          ok(await L.txt(page, C.notice) === unclear(action) && await buttonText(page) === 'Read again' && await isRed(page) &&
            (await F.record(page)).v === before && await sameDraft(page, before), at + 'the old server version leaves the outcome unconfirmed');
          if (width === 390) {
            unconfirmedCoverage = await phoneCoverage(page);
            ok(await buttonText(page) === 'Read again', at + 'the red notice stays on the phone');
          }
          await C.sendLate(page);
          await page.click(C.actionButton);
          await C.waitForRead(page);
          ok(await L.txt(page, C.notice) === 'Reading again...', at + 'Read again says it is checking');
          await page.click(C.actionButton);
          const run = await C.replyCounts(page);
          ok(run.attempts === 1 && run.reads === 2, at + 'a second tap sends neither a read nor a write');
          await C.releaseRead(page);
          await C.settled(page, [success(action)]);
          ok((await F.record(page)).v === before + 1 && await page.$(C.selectStatus(result(action))) &&
            (await F.draft(page)).v === before + 1, at + 'Read again confirms the late arrival and updates the kept draft');
        });

        await withForm(browser, width, action, async (page, before) => {
          const at = width + ' px, ' + action + ' unreadable: ';
          await C.watchReply(page, { landed: true, unreadable: true });
          await page.click(C.selectStatus(action));
          await C.settled(page, ['no answer came.']);
          ok(await L.txt(page, C.notice) === unclear(action) && await buttonText(page) === 'Read again' &&
            (await F.record(page)).v === before + 1 && await sameDraft(page, before), at + 'an unreadable result leaves the form and draft alone');
          await page.click(C.actionButton);
          await C.settled(page, ['still no answer.']);
          const run = await C.replyCounts(page);
          ok(await L.txt(page, C.notice) === still && await buttonText(page) === 'OK' && await isRed(page) && run.reads === 2 && run.attempts === 1,
            at + 'one unanswered retry gives OK without another write');
          await page.click(C.actionButton);
          ok(!await page.$(C.notice), at + 'OK closes the notice');
        });

        await withForm(browser, width, action, async (page, before) => {
          const at = width + ' px, ' + action + ' refused: ';
          await C.watchReply(page, { refused: true });
          await page.click(C.selectStatus(action));
          await C.settled(page, ['Not changed']);
          const run = await C.replyCounts(page);
          ok(await L.txt(page, C.notice) === 'Not changed. Your access or the function changed. Read the list again.' &&
            await buttonText(page) === 'OK' && (await F.record(page)).v === before && await sameDraft(page, before) &&
            run.reads === 1 && run.attempts === 1, at + 'a definite refusal uses the usual words after one booking check');
          if (width === 390) {
            const refusalCoverage = await phoneCoverage(page);
            ok(unconfirmedCoverage.every((covered, i) => !covered || refusalCoverage[i]),
              at + 'the unconfirmed notice covers the tab bar or Save no longer than the ordinary refusal ' +
                JSON.stringify({ unconfirmed: unconfirmedCoverage, refused: refusalCoverage }));
          }
          await page.click(C.actionButton);
          ok(!await page.$(C.notice), at + 'OK closes the refusal');
        });

        await withForm(browser, width, action, async (page, before) => {
          const at = width + ' px, ' + action + ' competing save: ';
          await C.watchReply(page, { landed: true, hold: 1 });
          await page.click(C.selectStatus(action));
          await C.waitForRead(page);
          await F.colleagueSaves(page, { confirms: true });
          await C.releaseRead(page);
          await C.settled(page, ['no answer came.']);
          ok(await L.txt(page, C.notice) === unclear(action) && await sameDraft(page, before) &&
            (await F.record(page)).loc === F.otherRoom, at + 'the first read does not call a colleague’s change our success');
          await page.click(C.actionButton);
          await C.settled(page, ['changed on another device.']);
          const run = await C.replyCounts(page);
          ok(await L.txt(page, C.notice) === newer && await buttonText(page) === 'OK' && await sameDraft(page, before) &&
            (await F.record(page)).loc === F.otherRoom && run.reads === 2 && run.attempts === 1,
            at + 'Read again names the newer booking and keeps the old draft');
        });

        await withForm(browser, width, action, async (page, before) => {
          const at = width + ' px, ' + action + ' sign-in changed: ';
          await C.watchReply(page, { missed: true, hold: 2, capture: true });
          await page.click(C.selectStatus(action));
          await C.settled(page, ['no answer came.']);
          await C.sendLate(page);
          await page.click(C.actionButton);
          await C.waitForRead(page);
          await page.evaluate(async () => {
            const fb = await window.LK_PREP.book().ready();
            await fb.au.updateCurrentUser(fb.auth, { uid: 'anon-other-device', isAnonymous: true });
          });
          await L.waitFor(page, () => !window.LK_PREP.privateAccess());
          ok(!await page.$(C.notice), at + 'the old notice goes when the phone locks');
          if (width === 390 && action === 'cancel') {
            await page.evaluate(() => { location.hash = '#/prep'; });
            await page.locator('[data-p="who-change"]').first().waitFor();
            for (let i = 0; i < 2 && await page.$('[data-p="who-change"]'); i++) await page.locator('[data-p="who-change"]').first().click();
            await page.click('.p-name[data-id="sam"]');
            const samIsIn = () => window.LK_PREP.privateAccess() && window.LK_PREP.state.who === 'sam';
            await L.waitFor(page, () => !!document.querySelector('#pf1') || (window.LK_PREP.privateAccess() && window.LK_PREP.state.who === 'sam'));
            if (!await page.evaluate(samIsIn)) await page.fill('#pf1', '1111');
            await L.waitFor(page, samIsIn);
            ok(!await page.$(C.notice), at + 'the previous person’s notice is gone after Sam signs in');
          }
          await C.releaseRead(page);
          await L.settle(page, 450);
          const run = await C.replyCounts(page);
          ok(!await page.$(C.notice) && (await F.record(page)).v === before + 1 && run.attempts === 1,
            at + 'the late reply stays private and sends no write');
        }, 'shared');
      }
    }
    await errorPathCases(browser);
    await refusalReplyCases(browser);
    await unclearDrawErrors(browser);
    await answerWithSettingsLoading(browser);
    await closeTogether(browser);
    await withForm(browser, 390, 'cancel', async (page, before) => {
      await C.watchReply(page, { missed: true });
      await page.click(C.selectStatus('cancel'));
      await C.settled(page, ['no answer came.']);
      await C.sendLate(page);
      await page.clock.runFor(115000);
      await page.click(C.actionButton);
      await C.settled(page, [success('cancel')]);
      ok((await F.record(page)).v === before + 1 && await buttonText(page) === 'Undo',
        'a cancellation found just inside two minutes still offers Undo');
      await page.clock.runFor(5500);
      ok(!await buttonText(page) && !await page.$(C.selectStatus('undo')),
        'Undo ends two minutes after the saved time, even when the reply arrived later');
    });
  } finally { await browser.close(); }
  console.log(R.join('\n'));
  const failed = R.filter(s => s.startsWith('FAIL')).length;
  console.log(failed + ' failed of ' + R.length);
  process.exit(failed ? 1 : 0);
})().catch(error => { console.error(R.join('\n')); console.error(error); process.exit(1); });
