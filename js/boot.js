/* Runs in <head> before anything draws (moved out of index.html for the security header, 20 Oct 2026). */
// A known lost connection stops decorative waiting motion immediately. This never tests or retries the network.
(function () {
  function motionConnection() { document.documentElement.classList.toggle('ink-offline', navigator.onLine === false); }
  motionConnection();
  window.addEventListener('online', motionConnection);
  window.addEventListener('offline', motionConnection);
})();
// Catch the browser's install offer the moment it arrives, before the app scripts load.
// Chrome only lets the page open its install box after preventDefault() has been called on the event.
window.lkInstall = null;
window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); window.lkInstall = e; window.dispatchEvent(new Event('lk-install')); });
window.addEventListener('appinstalled', function () { window.lkInstall = null; });
// Apply the saved text size before the page draws, so nothing jumps.
try { var s = JSON.parse(localStorage.getItem('lk.settings.v1') || '{}'); if (s.text) document.documentElement.setAttribute('data-text', s.text); } catch (e) {}
// One clock for the whole book: the server's time, in kitchen time (Queensland, UTC+10, no daylight saving).
// A phone's own clock can be minutes or hours out, or set to another zone. The update check further down asks the site
// for its headers anyway; their Date is the server's time, so the book keeps the gap (lk.clock.gap) and adds it.
// now() is the time to save on a line and to compare with saved times. Time passing on this phone (a timer, a lock,
// "30 minutes away") still uses Date.now(). day, hour, mins, dow and clock read a time in kitchen time.
// ready() turns true once this visit has asked the server (or after 10 s without an answer); the prep pages wait for it
// before rolling lines onto today, so a phone with the wrong date never rolls them onto the wrong day.
window.LK_TIME = (function () {
  var ZONE = 10 * 3600000, gap = 0, checked = false;
  try { gap = +localStorage.getItem('lk.clock.gap') || 0; } catch (e) {}
  function now() { return Date.now() + gap; }
  function done(changed) { var first = !checked; checked = true; if (first || changed) window.dispatchEvent(new Event('lk-clock')); }
  setTimeout(function () { if (!checked) done(false); }, 10000);
  function k(ms) { return new Date((ms == null ? now() : ms) + ZONE); }   // read with the getUTC... methods
  function p(n) { return (n < 10 ? '0' : '') + n; }
  return {
    now: now,
    gap: function () { return gap; },
    ready: function () { return checked; },
    day: function (ms) { var d = k(ms); return d.getUTCFullYear() + '-' + p(d.getUTCMonth() + 1) + '-' + p(d.getUTCDate()); },
    hour: function (ms) { return k(ms).getUTCHours(); },
    mins: function (ms) { var d = k(ms); return d.getUTCHours() * 60 + d.getUTCMinutes(); },
    dow: function (ms) { return k(ms).getUTCDay(); },
    clock: function (ms) { var d = k(ms); return p(d.getUTCHours()) + ':' + p(d.getUTCMinutes()); },
    // a kitchen date (YYYY-MM-DD) and minutes after midnight, as a time
    at: function (ymd, min) { var a = ymd.split('-'); return Date.UTC(+a[0], a[1] - 1, +a[2]) - ZONE + (min || 0) * 60000; },
    /* When the database's free reads come back after ms (5 Nov 2026): the free plan's 50,000 reads a day reset at
       midnight in California, 18:00 kitchen time, or 17:00 while California is on daylight saving. 0 if this phone
       cannot tell. On the two nights a year California changes its clocks it can be an hour out. */
    quotaBack: function (ms) {
      var t = ms == null ? now() : ms, x = {};
      try { new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', hourCycle: 'h23', hour: 'numeric', minute: 'numeric', second: 'numeric' }).formatToParts(new Date(t)).forEach(function (q) { x[q.type] = +q.value; }); }
      catch (e) { return 0; }
      if (!isFinite(x.hour) || !isFinite(x.minute) || !isFinite(x.second)) return 0;
      return t - (t % 1000) - ((x.hour % 24) * 3600 + x.minute * 60 + x.second) * 1000 + 86400000;
    },
    // learn the gap from a server answer, sent at t0 and back at t1 (phone time). Date is whole seconds, so add half a second.
    // With no answer (no signal) the saved gap stays. lk-clock tells the pages to draw again.
    learn: function (r, t0, t1) {
      var s = Date.parse((r && r.headers && r.headers.get('date')) || '');
      if (!isFinite(s) || t1 - t0 > 5000) return done(false);
      var g = Math.round(s + 500 - (t0 + t1) / 2);
      if (Math.abs(g - gap) < 1500) return done(false);
      var jump = Math.abs(g - gap) > 60000;
      gap = g;
      try { localStorage.setItem('lk.clock.gap', String(g)); } catch (e) {}
      done(jump);
    }
  };
})();
/* The book's own error log (11 Dec 2026, docs/error-log.md). Catches errors and unhandled promise failures on this
   device, from the first script on, and keeps them on the phone (lk.errlog). js/prep.js sends them to the kitchen's own
   Firestore (errors) once someone is signed in with their PIN; the admin panel lists them. No outside service.
   One record per error per day: the same error again only adds to its count. Limits keep one broken screen from
   flooding the store: at most 15 different errors and 40 sends a day from this device, and repeats of one error go
   at most once every 10 minutes. Nothing here may throw: a failure in the log is dropped, never logged. */
window.LK_ERR = (function () {
  // each device, each day: 15 different errors and 15 different events kept, 40 records sent (events at most 20 of them,
  // errors first), a repeat at most every 10 minutes, 30 entries on the phone (15 + 15, so nothing waiting is cut), the first send 5 seconds after
  var KEY = 'lk.errlog', MAX_NEW = 15, MAX_SEND = 40, MAX_EV_SEND = 20, GAP = 600000, KEEP = 30, FIRST = 5000;
  // Health has its own small allowance, so on this phone it cannot displace ordinary errors or app events. The admin
  // Error log reads the newest 300 records of both kinds together (docs/error-log.md).
  var HEALTH_SEND = 14, HEALTH_KEEP = 28;
  var st = null, sender = null, timer = 0, timerAt = 0, busy = false, healthBusy = false, healthRetry = 0, inside = false;
  function isHealth(x) { return x.kind === 'event' && typeof x.msg === 'string' && x.msg.indexOf('Health: ') === 0; }
  function t() { return LK_TIME.now(); }
  function load() {
    // read again each time, so two tabs of the book on one phone do not write over each other's entries
    try { st = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { st = st || null; }
    if (!st || typeof st !== 'object' || !st.list) st = { day: '', sends: 0, made: 0, dropped: 0, list: {} };
    st.madeEv = st.madeEv || 0; st.sendsEv = st.sendsEv || 0; st.healthSends = st.healthSends || 0;
    if (st.day !== LK_TIME.day()) {
      // a new day: fresh limits; what was sent before today goes, what is still unsent stays and goes to its own day
      Object.keys(st.list).forEach(function (k) { var x = st.list[k]; if (x.day !== LK_TIME.day() && x.sent >= x.n) delete st.list[k]; });
      st.day = LK_TIME.day(); st.sends = 0; st.made = 0; st.dropped = 0; st.madeEv = 0; st.sendsEv = 0; st.healthSends = 0;
    }
    return st;
  }
  function save() {
    var keys = Object.keys(st.list), health = [], ordinary = [];
    keys.forEach(function (k) { (isHealth(st.list[k]) ? health : ordinary).push(k); });
    // The oldest sent entries go first within each allowance.
    function trim(list, limit) {
      if (list.length <= limit) return;
      list.sort(function (a, b) { return (st.list[a].sent >= st.list[a].n ? 0 : 1) - (st.list[b].sent >= st.list[b].n ? 0 : 1) || st.list[a].last - st.list[b].last; })
        .slice(0, list.length - limit).forEach(function (k) { delete st.list[k]; });
    }
    trim(ordinary, KEEP); trim(health, HEALTH_KEEP);
    try { localStorage.setItem(KEY, JSON.stringify(st)); return true; } catch (e) { return false; }   // full or blocked: only this page has it
  }
  // a short, stable name for an error (FNV-1a, twice): the same error in the same place gives the same 12 letters
  function hash(s) {
    var a = 0x811c9dc5, b = 0x01000193 ^ 0x5bd1e995, i, c;
    for (i = 0; i < s.length; i++) { c = s.charCodeAt(i); a = Math.imul(a ^ c, 0x01000193) >>> 0; b = Math.imul(b ^ c, 0x5bd1e995) >>> 0; }
    return ('0000000' + a.toString(16)).slice(-8) + ('0000000' + b.toString(16)).slice(-4);
  }
  // the file, line and column without the site's address or ?v=, so every device names the place the same way
  function place(file, line, col) {
    file = String(file || '');
    if (!file) return '';
    var m = file.match(/^[a-z-]+-extension:/i) ? null : file.split('#')[0].split('?')[0];
    if (!m) return null;
    var here = location.href.split('#')[0].split('?')[0].replace(/[^/]*$/, '');
    m = m.indexOf(here) === 0 ? m.slice(here.length) : m.replace(/^https?:\/\/([^/]+)\/.*?([^/]*)$/, '$1/$2');
    return (m || 'index.html') + (line ? ':' + line + (col ? ':' + col : '') : '');
  }
  function firstFrame(stack) {
    var lines = String(stack || '').split('\n'), i, m;
    for (i = 0; i < lines.length; i++) {
      m = lines[i].match(/at (?:(?:new|async) )?(?:(\S+) \()?(\S+?):(\d+):(\d+)\)?\s*$/) || lines[i].match(/^(?:(\S*)@)?(\S+?):(\d+):(\d+)\s*$/);
      if (m) return { fn: m[1] || '', src: place(m[2], m[3], m[4]) };
    }
    return null;
  }
  function record(kind, msg, file, line, col, stack) {
    if (inside) return;
    inside = true;
    try {
      msg = String(msg == null || msg === '' ? 'Unknown error' : msg).replace(/\s+/g, ' ').trim().slice(0, 300);
      if (/ResizeObserver loop/.test(msg)) return;
      stack = String(stack || '').slice(0, 1500);
      var f = kind === 'event' ? null : firstFrame(stack), src = place(file, line, col);
      if (src === null || f && f.src === null) return;   // a browser extension's error, not the book's
      if (!src) src = f && f.src || (msg === 'Script error.' ? '(another site)' : '');
      // grouped by the kind, the message with its numbers taken out, the file and the function, so a line moving in
      // a new version keeps the same group; without a function name the line number decides
      var file0 = src.replace(/:\d+(:\d+)?$/, ''), fp = hash(kind + '|' + msg.replace(/\d+/g, '#') + '|' + file0 + '|' + (f && f.fn ? f.fn : src));
      var s = load(), k = s.day + '_' + fp, x = s.list[k], at = t();
      var health = kind === 'event' && msg.indexOf('Health: ') === 0;
      if (health && x) return 'before';   // one threshold sample per kind per device and kitchen day
      if (!x) {
        // events have their own allowance, so a day of lock screens never pushes a real error out
        if (!health) {
          if ((kind === 'event' ? s.madeEv : s.made) >= MAX_NEW) { s.dropped++; save(); return; }
          if (kind === 'event') s.madeEv++; else s.made++;
        }
        x = s.list[k] = { day: s.day, fp: fp, kind: kind, msg: msg, src: src.slice(0, 160), stack: stack, page: '', n: 0, sent: 0, at: 0, last: at };
      }
      x.n++; x.last = at;
      if (!health) x.page = String(location.hash || '#/').split('?')[0].slice(0, 80);
      if (stack) x.stack = stack;
      var kept = save(); soon(FIRST);
      return kept ? 'kept' : '';
    } catch (e) {} finally { inside = false; }
  }
  // one timer; the earliest deadline wins, so errors that keep coming never push the send back
  function soon(ms) {
    var at = Date.now() + ms;
    if (timer && timerAt <= at) return;
    clearTimeout(timer); timerAt = at;
    timer = setTimeout(function () { timer = 0; timerAt = 0; flush(); }, ms);
  }
  function due(s, health) {
    var at = t();
    return Object.keys(s.list).map(function (k) { return s.list[k]; }).filter(function (x) {
      return isHealth(x) === health && x.n > x.sent && (x.sent === 0 || at - x.at >= GAP) &&
        (health ? s.healthSends < HEALTH_SEND : x.kind !== 'event' || s.sendsEv < MAX_EV_SEND);
    })
      .sort(function (a, b) { return (a.kind === 'event' ? 1 : 0) - (b.kind === 'event' ? 1 : 0) || a.last - b.last; });
  }
  // hands what is due to js/prep.js (sender), five at a time; a failure leaves it on the phone for the next try
  function flush() {
    try {
      if (!sender || busy) return;
      var s = load(), go = due(s, false).slice(0, Math.min(5, MAX_SEND - s.sends)), ev = 0, health = false;
      go = go.filter(function (x) { return x.kind !== 'event' || s.sendsEv + ++ev <= MAX_EV_SEND; });
      if (!go.length) {
        wake();
        if (healthBusy) return;
        go = due(s, true).slice(0, Math.min(5, HEALTH_SEND - s.healthSends));
        if (!go.length) return;
        if (Date.now() < healthRetry) { soon(healthRetry - Date.now()); return; }
        health = true;
      }
      var out = go.map(function (x) { return { id: x.day + '_' + x.fp, day: x.day, fp: x.fp, kind: x.kind, msg: x.msg, src: x.src, stack: x.stack, page: x.page, add: x.n - x.sent, upto: x.n }; });
      var p = sender(out);
      if (!p || typeof p.then !== 'function') return;
      if (health) healthBusy = true; else busy = true;
      p.then(function () {
        if (health) healthBusy = false; else busy = false;
        var s2 = load(), at = t();
        out.forEach(function (o) { var x = s2.list[o.id]; if (x) { x.sent = o.upto; x.at = at; x.fails = 0; } });
        if (health) s2.healthSends += out.length;
        else { s2.sends += out.length; s2.sendsEv += out.filter(function (o) { return o.kind === 'event'; }).length; }
        save(); soon(FIRST);
      }, function (e) {
        // the rules refused it: a record refused three times is given up, so it cannot hold back the others in its
        // batch for ever. Anything else (no signal, the person changed, a session ending) only tries again in a minute.
        if (health) { healthBusy = false; healthRetry = Date.now() + 60000; } else busy = false;
        var code = String(e && e.code || ''), s2 = load();
        if (/permission-denied|invalid-argument|failed-precondition/.test(code)) {
          out.forEach(function (o) { var x = s2.list[o.id]; if (x && (x.fails = (x.fails || 0) + 1) >= 3) x.sent = x.n; });
          save();
        }
        soon(60000);
      });
    } catch (e) { busy = false; }
  }
  // the next repeat that waits for its 10 minutes: one timer, no polling
  function wake() {
    var s = load(), at = t(), next = 0;
    Object.keys(s.list).forEach(function (k) { var x = s.list[k]; if (x.n > x.sent && x.sent > 0) { var w = x.at + GAP - at; if (!next || w < next) next = w; } });
    if (next && s.sends < MAX_SEND) soon(Math.max(next, FIRST));
  }
  window.addEventListener('error', function (e) {
    if (e && e.target && e.target !== window && !e.error && !e.message) return;   // an image or script that failed to load
    // the error's own words ("TypeError: x is not a function"), not the browser's "Uncaught ..." line, where there is one
    var er = e && e.error, msg = er && er.message ? (er.name && er.name !== 'Error' ? er.name + ': ' : '') + er.message : String(e && e.message || '').replace(/^Uncaught /, '');
    record('error', msg, e && e.filename, e && e.lineno, e && e.colno, er && er.stack);
  });
  window.addEventListener('unhandledrejection', function (e) {
    var r = e && e.reason, msg = r && (r.message || (r.code ? 'Rejected: ' + r.code : '')) || (typeof r === 'string' ? r : 'Unhandled promise failure');
    record('promise', msg, '', 0, 0, r && r.stack);
  });
  /* Reloads (Kuschi, 11 Dec 2026: flicker and disturbances). A reload the book makes by itself says why first
     (why(), sessionStorage lk.err.why); the next open logs it. Four or more opens of the book in 3 minutes on this
     device is logged as a reload run, whatever caused it. */
  try {
    var why = sessionStorage.getItem('lk.err.why'); sessionStorage.removeItem('lk.err.why');
    // a reload someone asked for (Update now) is said as theirs, so the log does not read as the book jumping by itself
    if (why) record('event', why === 'Update now' ? 'Book reloaded: Update now tapped' : 'Book reloaded by itself: ' + why.slice(0, 60), '', 0, 0, '');
    var opens = JSON.parse(localStorage.getItem('lk.err.opens') || '[]'), at0 = Date.now();
    opens = (Array.isArray(opens) ? opens : []).filter(function (x) { return at0 - x < 180000; }).concat([at0]);
    localStorage.setItem('lk.err.opens', JSON.stringify(opens));
    if (opens.length >= 4) record('event', 'Book opened again and again', '', 0, 0, opens.length + ' opens in 3 minutes on this device' + (why ? '. Last reload: ' + why : ''));
  } catch (e) {}
  return {
    API: 1,
    // an app event worth seeing in the log (a lock screen, a sign-out, a sign-in lost): msg is fixed words, so each
    // kind of event groups by itself; detail is free words for that time (who, why, how long away)
    event: function (msg, detail) { return record('event', msg, '', 0, 0, String(detail || '')); },
    // just before a reload the book makes by itself (an update, a cache repair), so the next open can say why
    why: function (reason) { try { sessionStorage.setItem('lk.err.why', String(reason || '').slice(0, 60)); } catch (e) {} },
    // a failure the book caught but wants on the log (where: a short name for the place, for example 'prep save')
    note: function (err, where) { record('caught', (where ? where + ': ' : '') + (err && (err.message || err.code) || String(err)), '', 0, 0, err && err.stack); },
    // js/prep.js: send(list) returns a promise that settles once the records are saved
    setSender: function (fn) { sender = fn; soon(FIRST); },
    kick: function () { soon(FIRST); },
    flush: flush,
    pending: function () { try { var s = load(); return due(s, false).length + due(s, true).length; } catch (e) { return 0; } },
    stats: function () { var s = load(); return { sends: s.sends, made: s.made, events: s.madeEv, eventSends: s.sendsEv, dropped: s.dropped, kept: Object.keys(s.list).length }; }
  };
})();

/* Passive runtime samples. The error log keeps only the first threshold sample of each kind per kitchen day. */
window.LK_HEALTH = (function () {
  var run = 0, resumedAt = 0, firstSlowTap = -Infinity, lastInteraction = 0, startup = !document.hidden;
  var sampleDay = '', sampled = new Set();
  function changed() { run++; resumedAt = performance.now(); startup = false; firstSlowTap = -Infinity; }
  document.addEventListener('visibilitychange', changed);
  window.addEventListener('offline', changed);
  function active() { return document.hidden || navigator.onLine === false ? -1 : run; }
  // true when this one went into the log: the first of its kind on this device today. One the phone could not store does
  // not count as said: the next report of its kind tries again, once
  function report(name, detail) {
    try {
      var day = window.LK_TIME.day();
      if (sampleDay !== day) { sampleDay = day; sampled.clear(); }
      if (sampled.has(name)) return false;
      var got = window.LK_ERR.event('Health: ' + name, detail);
      if (got) sampled.add(name);
      return got === 'kept';
    } catch (e) {}   // A diagnostic failure must never interrupt a lock, save or page change.
  }

  // Resource errors do not bubble. Only app scripts and styles under this copy of the book count.
  var base = new URL('.', location.href).href;
  function assetKind(el) {
    var script = el.tagName === 'SCRIPT', url = script ? el.src : el.tagName === 'LINK' && el.rel === 'stylesheet' ? el.href : '';
    if (!url || url.indexOf(base) !== 0) return '';
    var local = url.slice(base.length).split(/[?#]/)[0];
    if (script && /^js\/[a-z0-9/.-]+\.js$/i.test(local)) return 'Book script';
    if (!script && /^css\/[a-z0-9/.-]+\.css$/i.test(local)) return 'Book stylesheet';
    return '';
  }
  window.addEventListener('error', function (e) {
    var kind = assetKind(e.target || {});
    if (kind && navigator.onLine !== false) report(kind + ' did not load', kind);
  }, true);
  document.addEventListener('DOMContentLoaded', function () {
    // The shell styles start before boot.js. Their sheets have settled by this point.
    var missed = Array.from(document.querySelectorAll('link[rel="stylesheet"][href^="css/"]')).some(function (el) {
      if (el.disabled || !assetKind(el)) return false;
      // A failed load can leave an inaccessible CSSStyleSheet object behind.
      try { return !el.sheet || el.sheet.cssRules.length === 0; } catch (e) { return true; }
    });
    if (missed && navigator.onLine !== false) report('Book stylesheet did not load', 'Book stylesheet');
    if (startup && active() >= 0 && performance.now() >= 5000) report('Slow startup', 'Page startup took at least 5 seconds');
  }, { once: true });

  // Event Timing supplies real click-to-paint samples without a listener on every tap.
  try {
    if (window.PerformanceObserver && (PerformanceObserver.supportedEntryTypes || []).indexOf('event') >= 0) {
      new PerformanceObserver(function (list) {
        if (active() < 0) return;
        list.getEntries().forEach(function (e) {
          if (e.name !== 'click' || !e.interactionId || e.interactionId === lastInteraction || e.startTime < resumedAt || e.duration < 500) return;
          lastInteraction = e.interactionId;
          if (e.startTime - firstSlowTap <= 60000) {
            report('Slow interaction', 'Two taps took at least half a second each within one minute');
            firstSlowTap = -Infinity;
          } else firstSlowTap = e.startTime;
        });
      }).observe({ type: 'event', durationThreshold: 500 });
    }
  } catch (e) {}   // Event Timing is optional.
  return { active: active, report: report };
})();
