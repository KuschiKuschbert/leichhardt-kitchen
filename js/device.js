/* A device choice is a preference, never proof of a person's identity or role.
   PIN sessions and Google device grants are checked separately by Firestore. */
(function () {
  'use strict';
  var KEY = 'lk.device.v2', dialog = null, finishDialog = null, requested = false;
  // The person closed the first prompt (View recipes for now, Escape or Back). Memory only: a new page load asks again.
  // Out of date once the saved choice changes (emit()) or the person asks again (sign in, Choose device, Forget).
  var declined = false;
  function read() {
    try {
      var p = JSON.parse(localStorage.getItem(KEY) || 'null');
      return p && p.v === 2 && (p.mode === 'personal' || p.mode === 'shared') && typeof p.ownerId === 'string' ? p : null;
    } catch (e) { return null; }
  }
  function emit() { declined = false; window.dispatchEvent(new Event('lk-device')); }
  // quiet: a change that is not about who may use the device (the screen's section), so the access listeners stay asleep
  function save(p, quiet) {
    try {
      localStorage.setItem(KEY, JSON.stringify(p));
      var saved = read();
      if (!saved || saved.mode !== p.mode || saved.ownerId !== p.ownerId) return false;
      if (!quiet) emit();
      return true;
    } catch (e) { return false; }
  }
  /* This screen's section (26 Nov 2026, docs/cleaning-schedule.md): a shared kitchen screen may be given one kitchen
     section, so Cleaning opens on it for the cooks who sign in there. It is a preference in the same record: a section id
     checked by type, honoured only on a shared screen, gone with Forget and with a change of device type. Never access. */
  function section() { var p = read(); return p && p.mode === 'shared' && typeof p.sec === 'string' && p.sec.length <= 80 ? p.sec : ''; }
  function setSection(id) {
    var p = read();
    if (!p || p.mode !== 'shared' || typeof id !== 'string' || id.length > 80) return false;
    if (id) p.sec = id; else delete p.sec;
    if (!save(p, true) || section() !== id) return false;
    window.dispatchEvent(new Event('lk-device-section'));
    return true;
  }
  function mode() { var p = read(); return p ? p.mode : ''; }
  function ownerId() { var p = read(); return p ? p.ownerId : ''; }
  function choose(value) {
    if (read() || (value !== 'personal' && value !== 'shared')) return false;
    return save({ v: 2, mode: value, ownerId: '' });
  }
  function verify(id) {
    var p = read();
    if (!p || typeof id !== 'string' || !id || id.length > 160) return false;
    if (p.mode === 'shared') return true;
    if (p.ownerId) return p.ownerId === id;
    p.ownerId = id; return save(p);
  }
  function reset() {
    try { localStorage.removeItem(KEY); } catch (e) { return false; }
    if (read()) return false;
    emit(); return true;
  }
  function close() {
    if (!dialog) return;
    var d = dialog; dialog = null; d.close(); d.remove();
  }
  function picker(changing) {
    if (dialog) { dialog.focus(); return; }
    var p = window.LK_PREP, trigger = document.activeElement;
    var d = document.createElement('dialog'); d.className = 'ux-picker device-choice'; d.id = 'lk-device-choice';
    d.setAttribute('aria-labelledby', 'lk-device-title'); d.setAttribute('aria-describedby', 'lk-device-note');
    d.innerHTML = '<header class="ux-picker-head"><div class="ux-picker-grip" aria-hidden="true"></div>' +
      '<h2 id="lk-device-title">How is this device used?</h2><p class="hint" id="lk-device-note">Choose once for this browser or installed app.</p></header>' +
      '<div class="ux-picker-options device-options"><button type="button" class="device-option" data-device="personal"><strong>My own device</strong><span>Just me. No idle lock. My PIN unlocks it each day after 04:00.</span></button>' +
      '<button type="button" class="device-option" data-device="shared"><strong>Shared kitchen screen</strong><span>Used by the team. Locks after 10 minutes and signs out at 04:00.</span></button>' +
      '<p class="hint">On your own device, your Google sign-in stays remembered.</p><p class="hint" role="status" data-device-error></p></div>' +
      '<footer class="ux-picker-footer"><span class="hint">You can change this in Settings after signing in.</span>' + (changing ? '<button type="button" class="btn" data-device-cancel>Keep current setting</button>' : '<button type="button" class="btn" data-device-cancel>View recipes for now</button>') + '</footer>';
    dialog = d; document.body.appendChild(d); d.showModal();
    var historyClose = null, fromHistory = false;
    function finish() { if (dialog !== d) return; finishDialog = null; close(); if (historyClose) historyClose(fromHistory || location.hash !== openedHash); if (trigger && trigger.isConnected) trigger.focus({ preventScroll: true }); }
    finishDialog = finish;
    function cancel() {
      finish();
      if (!changing) {
        declined = true;
        var recipes = function () { if (location.hash !== '#/recipes') location.hash = '#/recipes'; };
        if (p && p.afterOverlay) p.afterOverlay(recipes); else recipes();
      }
    }
    var openedHash = location.hash;
    if (p && p.pickerOverlay) historyClose = p.pickerOverlay(function () { fromHistory = true; cancel(); });
    d.querySelector('[data-device-cancel]').addEventListener('click', cancel);
    d.addEventListener('cancel', function (e) { e.preventDefault(); cancel(); });
    d.addEventListener('click', function (e) {
      var button = e.target.closest('[data-device]'); if (!button) return;
      var value = button.dataset.device;
      if (changing) {
        if (value === mode()) { finish(); return; }
        change(value, { dialog: d, finish: finish }); return;
      }
      if (choose(value)) finish();
      else d.querySelector('[data-device-error]').textContent = 'This browser could not remember the choice. Allow site storage, then try again.';
    });
    d.querySelector('[data-device]').focus();
  }
  function confirmDiscard(reuse) {
    return new Promise(function (resolve) {
      // Keep the existing picker history entry when its next step asks about a draft. Popping one overlay and
      // pushing another in the same turn lets the queued Back consume the new confirmation's history entry.
      var d = reuse ? reuse.dialog : document.createElement('dialog'); d.className = 'ux-picker'; d.id = 'lk-device-discard';
      d.setAttribute('aria-labelledby', 'lk-device-discard-title');
      d.removeAttribute('aria-describedby');
      // Keep working is the main button and Discard the red one, never the orange (head chef, 20 Nov 2026, the consistency sweep, step 3)
      d.innerHTML = '<header class="ux-picker-head"><h2 id="lk-device-discard-title">Unsaved changes</h2></header><div class="ux-picker-options"><p class="hint">Changing this device signs you out. Your unsaved changes will be discarded.</p></div><footer class="ux-picker-footer"><button class="btn dark" type="button" data-keep>Keep working</button><button class="btn lk-del" type="button" data-discard>Discard and continue</button></footer>';
      if (!reuse) { document.body.appendChild(d); d.showModal(); }
      var finishHistory = null, fromHistory = false, settled = false;
      function finish(yes) { if (settled) return; settled = true; if (reuse) reuse.finish(); else { d.close(); d.remove(); if (finishHistory) finishHistory(fromHistory); } resolve(yes); }
      if (!reuse && window.LK_PREP && window.LK_PREP.pickerOverlay) finishHistory = window.LK_PREP.pickerOverlay(function () { fromHistory = true; finish(false); });
      d.querySelector('[data-keep]').addEventListener('click', function () { finish(false); });
      d.querySelector('[data-discard]').addEventListener('click', function () { finish(true); });
      d.addEventListener('cancel', function (e) { e.preventDefault(); finish(false); });
      d.addEventListener('close', function () { finish(false); });
      d.querySelector('[data-keep]').focus();
    });
  }
  function change(value, reuse) {
    var p = window.LK_PREP;
    if (!p || !p.canChangeDevice || !p.canChangeDevice()) return;
    // Unsent work never has a discard path. The auth layer rechecks this before changing anything.
    if (p.unsent && p.unsent()) { if (reuse) reuse.finish(); p.changeDevice(value, false); return; }
    var dirty = p.deviceAsks && p.deviceAsks();
    if (!dirty && reuse) reuse.finish();
    (dirty ? confirmDiscard(reuse) : Promise.resolve(true)).then(function (yes) { if (yes) p.changeDevice(value, !!dirty); });
  }
  window.LK_DEVICE = {
    mode: mode, ownerId: ownerId, classified: function () { return !!read(); }, choose: choose, verify: verify, reset: reset,
    section: section, setSection: setSection,
    // o.auto: an automatic recheck (resume() when the kitchen settings, the sign-in or the clock answer). It never
    // reopens a prompt the person closed; a deliberate ask (sign in, Choose device, Forget) does.
    request: function (o) {
      var auto = !!(o && o.auto);
      if (read() || auto && declined) return;
      if (!auto) declined = false;
      // Deferred scripts run while readyState is interactive. Wait for the Prep overlay API before opening the
      // first prompt, so the browser's Back dismisses it instead of leaving a directly opened kitchen route.
      if (!window.LK_PREP && document.readyState !== 'complete') { document.addEventListener('DOMContentLoaded', function () { window.LK_DEVICE.request(o); }, { once: true }); return; }
      // The open can wait behind an earlier overlay's Back. Another ask may open the prompt meanwhile and the person
      // close it: that answered this ask too, so it must not open a second prompt over Recipes (4 Nov 2026).
      var open = function () { if (!read() && !declined) picker(false); };
      if (window.LK_PREP && window.LK_PREP.afterOverlay) window.LK_PREP.afterOverlay(open); else open();
    },
    settings: function () {
      if (!read()) { window.LK_DEVICE.request(); return; }
      var p = window.LK_PREP, open = function () { if (p && p.canChangeDevice && p.canChangeDevice()) picker(true); };
      if (p && p.afterOverlay) p.afterOverlay(open); else open();
    },
    forget: function () { change('forget'); },
    discard: function () { return confirmDiscard(); }   // the same question before another kitchen PIN (forgetPin() in js/prep.js)
  };
  // the same record's mode and owner: only the screen's section differs, which is not an access change
  function sameAccess(a, b) { try { a = JSON.parse(a || 'null'); b = JSON.parse(b || 'null'); return !!a && !!b && a.v === 2 && b.v === 2 && a.mode === b.mode && a.ownerId === b.ownerId; } catch (e) { return false; } }
  window.addEventListener('storage', function (e) {
    if (e.key !== KEY && e.key !== null) return;
    // Another tab on this device changed only this screen's section: tell Cleaning, and leave the access listeners asleep
    if (e.key === KEY && sameAccess(e.oldValue, e.newValue)) { window.dispatchEvent(new Event('lk-device-section')); return; }
    if (read() && finishDialog) finishDialog();
    emit();
  });
  function start() { if (!requested && !read()) { requested = true; window.LK_DEVICE.request(); } }
  if (document.readyState !== 'complete') document.addEventListener('DOMContentLoaded', start, { once: true }); else setTimeout(start, 0);
}());
