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
  function map(x) { return Object.prototype.toString.call(x) === '[object Object]'; }
  /* The mark (docs/error-log.md, Another kitchen): a random word, never anything of a PIN. The device keeps the current
     one (lk.err.mark), and every saved log carries the one its tab is on (mine), never read again at a save. So a
     tab still on the kitchen this device left can write its old log back, and the next tab to read it drops it. It starts
     with 0 until the device has left a kitchen, then 1. No log is stored without one. */
  // turn: the kitchens this page has left. told: what this page sent, or gave up on, that the phone had no room to note
  var MARK = 'lk.err.mark', mine = markNow(), turn = 0, told = {}, pinNow = null;
  function markNow() { try { return localStorage.getItem(MARK) || ''; } catch (e) { return mine || ''; } }
  /* A mark this page does not have: the device left a kitchen, or another tab made a mark, since this page read it. When
     this page runs on the kitchen PIN the device has saved (pinNow, from js/prep.js) it takes that mark and carries on,
     with only what is already stored under it. Otherwise it is on another kitchen: nothing is read, kept or sent here. No mark on either side
     (a phone with no room for one) is no match: only the PIN says. */
  function left() {
    var m = markNow(), pin = '', was;
    if (m && m === mine || blocked()) return false;
    try { pin = pinNow ? pinNow() : ''; if (!pin || pin !== localStorage.getItem('lk.prep.pin')) return true; } catch (e) { return true; }
    if (!m && !mine) return false;   // no mark to take
    mine = m; told = {};
    // what is stored under this mark already is this kitchen's, and stays
    try { was = stored(); if (was && (!m || was.mark !== m)) { was.list = {}; st = was; save(); } } catch (e) {}
    return false;
  }
  // the log as the phone has it, whoever's mark it carries
  function stored() {
    var s = null;
    try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
    return s && map(s) && map(s.list) ? s : null;
  }
  function keep(start) {
    var m = start + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
    try { localStorage.setItem(MARK, m); } catch (e) { return false; }   // full or blocked
    mine = m; return true;
  }
  // storage that cannot be read at all (blocked): no other tab can write there, so the log in memory is this page's own
  function blocked() { try { localStorage.getItem(MARK); return false; } catch (e) { return true; } }
  if (!mine) keep('0');
  function empty() { return { day: '', sends: 0, made: 0, dropped: 0, list: {} }; }
  function load() {
    if (left()) st = empty();
    else {
      // read again each time, so two tabs of the book on one phone do not write over each other's entries
      try { st = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { st = st || null; }
      if (!st || !map(st) || !map(st.list)) st = empty();
      // the entries of a kitchen this device left go, from the phone too; the day's limits stay. A log from before the mark
      // has none: it stays while the device has left no kitchen
      if (!blocked() && (st.mark || '') !== mine && (st.mark || mine.charAt(0) === '1')) { var old = Object.keys(st.list).length; st.list = {}; if (old) save(); }
      Object.keys(told).forEach(function (k) {
        var x = st.list[k], y = told[k];
        if (!x) return;
        if (y.sent > (x.sent || 0)) { x.sent = y.sent; x.at = y.at; }
        if (y.fails > (x.fails || 0)) x.fails = y.fails;
      });
    }
    st.madeEv = st.madeEv || 0; st.sendsEv = st.sendsEv || 0; st.healthSends = st.healthSends || 0;
    if (st.day !== LK_TIME.day()) {
      // a new day: fresh limits; what was sent before today goes, what is still unsent stays and goes to its own day
      Object.keys(st.list).forEach(function (k) { var x = st.list[k]; if (x.day !== LK_TIME.day() && x.sent >= x.n) delete st.list[k]; });
      st.day = LK_TIME.day(); st.sends = 0; st.made = 0; st.dropped = 0; st.madeEv = 0; st.sendsEv = 0; st.healthSends = 0;
    }
    return st;
  }
  function save() {
    if (left() || !mine && !blocked() && !keep('0')) return false;
    st.mark = mine;
    var keys = Object.keys(st.list), health = [], ordinary = [];
    keys.forEach(function (k) { (isHealth(st.list[k]) ? health : ordinary).push(k); });
    // The oldest sent entries go first within each allowance.
    function trim(list, limit) {
      if (list.length <= limit) return;
      list.sort(function (a, b) { return (st.list[a].sent >= st.list[a].n ? 0 : 1) - (st.list[b].sent >= st.list[b].n ? 0 : 1) || st.list[a].last - st.list[b].last; })
        .slice(0, list.length - limit).forEach(function (k) { delete st.list[k]; });
    }
    trim(ordinary, KEEP); trim(health, HEALTH_KEEP);
    try { localStorage.setItem(KEY, JSON.stringify(st)); told = {}; return true; } catch (e) { return false; }   // full or blocked: only this page has it
  }
  // js/prep.js, as this device leaves its kitchen PIN: a new mark, and what this kitchen left in the log goes. The log
  // goes first, so a full phone has room for the mark. With no room even then the mark and the day's counts go too:
  // nothing stored before can match. It never throws, so the PIN always goes
  function leave() {
    var was = stored();   // the day's counts, also for a page whose mark is old
    turn++; told = {};
    if (st) st.list = {};   // and the copy in memory: with storage blocked it is the only one
    try { localStorage.removeItem(KEY); } catch (e) {}
    if (!keep('1')) { try { localStorage.removeItem(MARK); } catch (e) {} mine = ''; return; }
    if (was) try { was.list = {}; st = was; save(); } catch (e) {}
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
  /* The log keeps fixed words (docs/error-log.md). An error is written as its type, one sentence of the list below, a code
     and its places in the code, never as its own text. */
  var TYPES = ['Error', 'TypeError', 'ReferenceError', 'SyntaxError', 'RangeError', 'URIError', 'NetworkError', 'AbortError', 'TimeoutError',
    'QuotaExceededError', 'NotAllowedError', 'NotFoundError', 'InvalidStateError', 'SecurityError', 'FirebaseError',
    'UnknownError', 'DataError', 'VersionError', 'TransactionInactiveError'];   // the last four: the phone's own database (IndexedDB)
  // Firestore's codes, then the ones the book gives its own errors, last the supplier, sales, expiry and cleaning pages' (tests/error-log-words.test.js looks for a new one)
  var CODES = ('cancelled unknown invalid-argument deadline-exceeded not-found already-exists permission-denied resource-exhausted failed-precondition aborted ' +
    'out-of-range unimplemented internal unavailable data-loss unauthenticated ' +
    'already-saved changed chart-data cleaning-copy conflict context cooling-active denied expiry-copy invalid missing name night-review-confirmed no no-answer no-plate no-session ' +
    'nosw notok offline partial-order permission review-conflict slow stale standards-data standards-limit standards-save standards-unavailable too-big too-many-records ' +
    'too-many-words version wait who workspace-version ' +
    'adjustments aliases archive archive-unavailable archived browser cleaning-on columns concurrent csv cutoff-conflict duplicate empty factor field file history id ' +
    'immutable item items number par portion quantity recorded required rows shape source split stock supplier-ambiguous template-ambiguous template-missing text too-many ' +
    'uncertain unit venue xlsx').split(' ');
  // the browsers' and Firestore's own sentences (Chrome, Safari, Firefox): the first that fits. A new one joins docs/error-log.md too
  var SAID = [
    [/INTERNAL ASSERTION FAILED/, 'Firestore internal assertion'],
    [/called with invalid data/, 'Firestore invalid data'],
    [/Missing or insufficient permissions/, 'not allowed by the rules'],
    [/because the client is offline/, 'document read while offline'],
    [/query requires an index/, 'missing index'],
    // the phone's own database (the device's sign-in, the drawings): an iPad can lose it while the book is open (WebKit bugs 197050, 273827)
    [/Connection to Indexed Database server lost/, 'IndexedDB server lost'],
    [/internal error was encountered in the Indexed Database server/, 'IndexedDB internal error'],
    [/without (an )?in-progress transaction/, 'IndexedDB without a transaction'],
    [/transaction (is inactive or finished|is not active|has finished)/, 'IndexedDB transaction already finished'],
    [/Database deleted by request of the user/, 'IndexedDB deleted by the user'],
    [/Internal error opening backing store|Unable to open database file|Unable to establish IDB database/, 'IndexedDB could not be opened'],
    [/database connection is clos(ing|ed)|Database( or transaction| connection)? is closed/, 'IndexedDB connection closing'],
    [/before initialization|uninitialized variable/, 'used before it is ready'],
    [/not valid JSON|JSON Parse error|JSON\.parse|in JSON at position|end of JSON input/, 'not valid JSON'],
    [/Cannot read propert|(null|undefined) is not an object|can't access property/, 'cannot read a property of null or undefined'],
    [/Cannot set propert/, 'cannot set a property of null or undefined'],
    [/Cannot convert undefined or null/, 'cannot use null or undefined as an object'],
    [/is not a function/, 'is not a function'],
    [/is not defined$|^Can't find variable: /, 'is not defined'],
    [/is not iterable/, 'is not iterable'],
    [/Maximum call stack|too much recursion/, 'too much recursion'],
    [/not a valid selector/, 'not a valid selector'],
    [/did not match the expected pattern/, 'text not in the expected form'],   // Safari, for a selector, a server answer that is not JSON and more
    [/exceeded the quota|quota has been exceeded|Encountered full disk/, 'storage is full'],
    [/dynamically imported module|Importing a module script failed/, 'could not load a script'],
    [/Failed to fetch|^Load failed|NetworkError when attempting/, 'could not reach the network'],
    [/Invalid time value|Invalid Date/, 'not a valid date'],
    [/not a child of this node/, 'page element already gone'],
    [/^Script error\.?$/, 'an error in another site\'s script']
  ];
  function said(text) { for (var i = 0; i < SAID.length; i++) if (SAID[i][0].test(text)) return SAID[i][1]; return text ? 'text not kept' : 'no message'; }
  // A page by the first word of its address, from the router's own list (js/app.js, pageWord()). '' until that has loaded.
  // Small letters and dashes only: a word with a / or % left in it is no page
  var pages = null, early = {};   // early: the entries made before that, each once, with the address it was last made at
  function page(h) { try { if (!pages) return ''; var w = pages(String(h || '')); return '#/' + (/^[a-z-]*$/.test(w) ? w : 'other'); } catch (e) { return ''; } }
  // The book's own words for an event: the end of a lock or a reload is one of a list, anything that is no plain words goes
  var LOCKS = ['idle', 'daily', 'handover', 'revoked'];
  var WHYS = ['Update now', 'an update nobody asked for', 'the 04:00 refresh', 'saved copy repaired', 'kitchen PIN changed in another tab', 'Try again after the database part failed'];
  function oneOf(list, w) { return list.indexOf(w) >= 0 ? w : 'other'; }
  function words(msg) {
    var m = /^(Lock screen|Book reloaded by itself): ([\s\S]*)$/.exec(msg);
    return m ? m[1] + ': ' + oneOf(m[1] === 'Lock screen' ? LOCKS : WHYS, m[2]) : /^[A-Za-z0-9 :,-]{1,80}$/.test(msg) && !/\d{4}/.test(msg) ? msg : 'Other event';
  }
  // An event's detail in one of the forms the book writes: who (errWho()), with how they left or the device and the page; a
  // count of draws on a page; plain words. Any other is left out
  function detailOf(msg, d) {
    d = String(d || '').slice(0, 400).replace(/( Last reload: )([\s\S]*)$/, function (all, says, w) { return says + oneOf(WHYS, w); });
    if (/^Typed time/.test(msg)) return '';   // has no detail (docs/error-log.md)
    var who = /^(Lock screen|Signed out|Google sign-in)/.test(msg), m = who ?
      /^((?:.{1,60} \([\w -]{1,20}\)|Owner, Google only|Nobody signed in)(?:\. Tapped Sign out\.|\. Handed over\.|\. (?:Shared|Personal) device\. Last used -?\d{1,9} min ago\. Page (?=.))?)(.*?)(\.?(?: Cause: [A-Za-z \/-]{1,50}\.)?)$/.exec(d) :
      /^(\d{1,6} draws in 2 seconds on )(.*)(\.)$/.exec(d);
    if (m && / (Page|on) $/.test(m[1])) return m[1] + (m[2] && page(m[2])) + m[3];
    return who ? (m && !m[2] ? d : '') : /^[\w ,.:\/-]*$/.test(d) && !/\d{4}/.test(d) ? d : '';
  }
  // one of the book's files or Firebase's, with its line; null: a browser extension; anything else by no name
  function known(src) {
    return src === null || src === '' ? src : /^(js\/[\w\/.-]{1,60}\.js|index\.html|www\.gstatic\.com\/firebase-[a-z-]+\.js)(:\d{1,6}){0,2}$/.test(src) ? src : '(another site)';
  }
  // a name as the code has it: no more than 40 letters, no three digits in a row. One with a dot (Object.x) can be a key
  function plain(name, dots) { return (dots ? /^[A-Za-z_$][\w$.]{0,39}$/ : /^[A-Za-z_$][\w$]{0,39}$/).test(name || '') && !/\d{3}/.test(name); }
  // the lines of a stack as function and place. The message, which the browsers repeat at its top, is cut off first, and
  // what is left to a fixed length, before any pattern runs over it
  function frames(stack, message) {
    stack = String(stack || '');
    var cut = message ? stack.indexOf(message) : -1, list = [], own = false, i, m, lines;
    // at the top only as a line of its own or after a type: Safari and Firefox have no message there, a short one can be part of a function's name
    if (cut >= 0 && cut < 60 && (cut ? /^[^\n@]*: $/.test(stack.slice(0, cut)) : /^(\n|$)/.test(stack.substr(message.length, 1)))) stack = stack.slice(cut + message.length, cut + message.length + 4000);
    else { stack = stack.slice(0, 4000); cut = stack.search(/^\s+at /m); if (cut > 0) stack = stack.slice(cut); }
    lines = stack.split('\n').filter(function (l) { return l.trim(); });
    for (i = 0; i < lines.length && list.length < 10; i++) {
      m = lines[i].match(/^\s*at (?:(.*) \()?(\S+?):(\d+):(\d+)\)?\s*$/) || lines[i].match(/^(?:(.*)@)?(\S+?):(\d+):(\d+)\s*$/);
      if (!m) continue;
      var name = (m[1] || '').replace(/^(new|async) /, ''), src = known(place(m[2], m[3], m[4])), fn = plain(name) && src !== '(another site)' ? name : '', text = fn ? fn + ' (' + src + ')' : src;
      if (!i) own = !!src && src.charAt(0) !== '(' && src.indexOf('www.') !== 0;   // thrown in the book's own code, not inside the browser or Firebase
      if (!list.length || list[list.length - 1].text !== text) list.push({ fn: fn, src: src, text: text });
    }
    return { list: list, own: own, text: list.filter(function (f) { return f.src; }).map(function (f) { return f.text; }).join('\n') };
  }
  // the one name kept: what the code called or named, where the browser itself says so, for an error thrown in the book's
  // own code. Never the property of a null: the browser gives its value there, not its name in the code
  function named(er, text, own) {
    var m = !own ? null : er instanceof TypeError ? /^(\S+) is not a function(\. \(In '[\s\S]*)?$/.exec(text) : er instanceof ReferenceError ? /^(\S+) is not defined$/.exec(text) || /^Can't find variable: (\S+)$/.exec(text) : null;
    return m && plain(m[1], true) ? ': ' + m[1] : '';
  }
  function codeOf(c) { return typeof c === 'string' && (CODES.indexOf(c) >= 0 || /^auth\/[a-z-]{1,40}$/.test(c)) ? ' (' + c + ')' : ''; }
  function typeOf(n) { return TYPES.indexOf(n) >= 0 ? n : 'Error'; }
  // an error, a failed task or a caught error: er as it was thrown; line: the browser's own line, all there is without one
  function fault(kind, er, line, file, ln, col, where) {
    if (inside) return '';
    try {
      var none = er === null || er === undefined, obj = !none && typeof er === 'object', text = String((obj ? er.message : none ? line : '') || '');
      if (/^(?:Uncaught )?(?:Error: )?ResizeObserver loop (?:completed with undelivered notifications|limit exceeded)\.?$/.test(text)) return '';
      var f = frames(obj ? er.stack : '', text), first = f.list[0], src = known(place(file, ln, col));
      if (src === null || first && first.src === null) return '';   // a browser extension's error, not the book's
      if (!src) src = first && first.src || (/^Script error\.?$/.test(text) ? '(another site)' : '');
      // a plain text thrown or rejected with is not one of the browser's own sentences, whatever it looks like
      var msg = none ? typeOf((/^(?:Uncaught )?(\w+):/.exec(text) || [])[1]) + ': ' + said(text) : !obj ? 'Error: text not kept' : typeOf(er.name) + ': ' + said(text) + named(er, text, f.own) + codeOf(er.code);
      return record(kind, (/^[A-Za-z ]{1,40}$/.test(where || '') ? where + ': ' : '') + msg, src, first && first.fn, f.text);
    } catch (e) { return record(kind, 'Error: text not kept', known(place(file, ln, col)) || '', '', ''); }   // one that cannot be read is still an error
  }
  /* Every field of every record again, just before it is sent: an older book left some on the phone, and one open in
     another tab can still add its own. What is in the form stays as it is; the rest gets the form, its new group and the
     counts it had, sent ones too. false: the phone could not store it, so nothing goes now. */
  var FORM = new RegExp('^(?:[A-Za-z ]{1,40}: )?(?:' + TYPES.join('|') + '): (?:text not kept|no message|' + SAID.map(function (x) { return x[1]; }).join('|') + ')(?:: [\\w$.]{1,40})?(?: \\((?:' + CODES.join('|') + '|auth/[a-z-]{1,40})\\))?$');
  var PLACES = /^(?:(?:[A-Za-z_$][\w$]* \()?(?:js\/[\w\/.-]+\.js|index\.html|www\.gstatic\.com\/firebase-[a-z-]+\.js)(?::\d{1,6}){0,2}\)?(?:\n|$)|\(another site\)(?:\n|$))*$/;
  function clean(x) {
    var ev = x.kind === 'event', raw = String(x.msg || ''), src = ev ? '' : known(String(x.src || '')) || '', msg, stack = String(x.stack || ''), fn = '';
    if (ev) { msg = words(raw); stack = detailOf(msg, stack); }
    else {
      var m = /^(\w+): ([\s\S]*)$/.exec(raw), type = m && TYPES.indexOf(m[1]) >= 0 ? m[1] : '', text = type ? m[2] : raw, code = codeOf((/^Rejected: (\S+)$/.exec(raw) || [])[1]);
      msg = FORM.test(raw) ? raw : (type || 'Error') + ': ' + (code ? 'no message' + code : x.kind === 'promise' && !stack ? 'text not kept' : said(text));
      if (stack.length > 1500 || !PLACES.test(stack)) { var f = frames(stack, text); stack = f.text; fn = f.list[0] && f.list[0].fn; }
    }
    var kind = ['error', 'promise', 'caught', 'event'].indexOf(x.kind) >= 0 ? x.kind : 'error', same = msg === raw && kind === x.kind && src === String(x.src || '') && /^[a-f0-9]{12}$/.test(x.fp);
    return entry(/^\d{4}-\d\d-\d\d$/.test(x.day) ? x.day : LK_TIME.day(), same ? x.fp : groupOf(kind, msg, src, fn), kind, msg, src, stack, x.page ? page(x.page) : '', +x.n || 1, +x.sent || 0, +x.at || 0, +x.last || 0, +x.fails || 0);
  }
  function entry(day, fp, kind, msg, src, stack, page, n, sent, at, last, fails) {
    return { day: day, fp: fp, kind: kind, msg: msg, src: src, stack: stack, page: page, n: n, sent: sent, at: at, last: last, fails: fails };
  }
  function tidy(s) {
    var changed = false;
    Object.keys(s.list).forEach(function (k) {
      var x = s.list[k], y = map(x) ? clean(x) : null, id = y && y.day + '_' + y.fp, had;
      if (y && id === k && JSON.stringify(x) === JSON.stringify(y)) return;
      changed = true; delete s.list[k];
      if (y && (had = s.list[id])) { had.n += y.n; had.sent += y.sent; } else if (y) s.list[id] = y;
    });
    return !changed || save();
  }
  // grouped by the kind, the fixed words, the file and the function, so a line moving in a new version keeps the same
  // group; without a function name the line number decides
  function groupOf(kind, msg, src, fn) { return hash(kind + '|' + msg.replace(/\d+/g, '#') + '|' + src.replace(/:\d+(:\d+)?$/, '') + '|' + (fn || src)); }
  function record(kind, msg, src, fn, stack) {
    if (inside) return '';
    inside = true;
    try {
      msg = String(msg || '').slice(0, 300); src = src.slice(0, 160); stack = String(stack || '').slice(0, 1500);
      var fp = groupOf(kind, msg, src, fn), s = load(), k = s.day + '_' + fp, x = s.list[k], at = t();
      var health = kind === 'event' && msg.indexOf('Health: ') === 0;
      if (health && x) return 'before';   // one threshold sample per kind per device and kitchen day
      if (!x) {
        // events have their own allowance, so a day of lock screens never pushes a real error out
        if (!health) {
          if ((kind === 'event' ? s.madeEv : s.made) >= MAX_NEW) { s.dropped++; save(); return ''; }
          if (kind === 'event') s.madeEv++; else s.made++;
        }
        x = s.list[k] = entry(s.day, fp, kind, msg, src, stack, '', 0, 0, 0, at, 0);
      }
      x.n++; x.last = at;
      if (!health) { x.page = page(location.hash); if (!pages) early[k] = location.hash; }
      if (stack) x.stack = stack;
      var kept = save(); soon(FIRST);
      return kept ? 'kept' : '';
    } catch (e) { return ''; } finally { inside = false; }
  }
  // js/app.js has loaded: the entries made since this page opened (a reload, an error at the start) get their page now
  function setPages(fn) {
    pages = fn;
    try {
      var s = load(), was = early, made = Object.keys(was); early = {};
      if (!made.length) return;
      made.forEach(function (k) { if (s.list[k]) s.list[k].page = page(was[k]); });
      save();
    } catch (e) {}
  }
  function event(msg, detail) { msg = words(String(msg || '')); return record('event', msg, '', '', detailOf(msg, detail)); }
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
      var s = load();
      // what cannot be noted as sent is not sent, or it would go again and again
      if (!mine && !blocked() && !left() && !keep('0')) { soon(60000); return; }
      if (!tidy(s)) { soon(60000); return; }
      var go = due(s, false).slice(0, Math.min(5, MAX_SEND - s.sends)), ev = 0, health = false;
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
      var p = sender(out), era = turn + ' ' + mine;   // a send that lands after a change of kitchen marks nothing: the same error there is its own
      function same() { return era === turn + ' ' + mine; }
      if (!p || typeof p.then !== 'function') return;
      if (health) healthBusy = true; else busy = true;
      p.then(function () {
        if (health) healthBusy = false; else busy = false;
        var s2 = load(), at = t();
        if (same()) out.forEach(function (o) { var x = s2.list[o.id]; told[o.id] = { sent: o.upto, at: at, fails: 0 }; if (x) { x.sent = o.upto; x.at = at; x.fails = 0; } });
        if (health) s2.healthSends += out.length;
        else { s2.sends += out.length; s2.sendsEv += out.filter(function (o) { return o.kind === 'event'; }).length; }
        save(); soon(FIRST);
      }, function (e) {
        // the rules refused it: a record refused three times is given up, so it cannot hold back the others in its
        // batch for ever. Anything else (no signal, the person changed, a session ending) only tries again in a minute.
        if (health) { healthBusy = false; healthRetry = Date.now() + 60000; } else busy = false;
        var code = String(e && e.code || ''), s2 = load();
        if (same() && /permission-denied|invalid-argument|failed-precondition/.test(code)) {
          out.forEach(function (o) {
            var x = s2.list[o.id];
            if (!x) return;
            if ((x.fails = (x.fails || 0) + 1) >= 3) x.sent = x.n;
            told[o.id] = { sent: x.sent, at: x.at, fails: x.fails };
          });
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
    fault('error', e ? e.error : null, e && e.message, e && e.filename, e && e.lineno, e && e.colno);
  });
  window.addEventListener('unhandledrejection', function (e) { fault('promise', e && e.reason, ''); });
  /* Reloads (Kuschi, 11 Dec 2026: flicker and disturbances). A reload the book makes by itself says why first
     (why(), sessionStorage lk.err.why); the next open logs it. Four or more opens of the book in 3 minutes on this
     device is logged as a reload run, whatever caused it. */
  try {
    var why = sessionStorage.getItem('lk.err.why'); sessionStorage.removeItem('lk.err.why');
    if (why) why = oneOf(WHYS, why);
    // a reload someone asked for (Update now) is said as theirs, so the log does not read as the book jumping by itself
    if (why) event(why === 'Update now' ? 'Book reloaded: Update now tapped' : 'Book reloaded by itself: ' + why);
    var opens = JSON.parse(localStorage.getItem('lk.err.opens') || '[]'), at0 = Date.now();
    opens = (Array.isArray(opens) ? opens : []).filter(function (x) { return at0 - x < 180000; }).concat([at0]);
    localStorage.setItem('lk.err.opens', JSON.stringify(opens));
    if (opens.length >= 4) event('Book opened again and again', opens.length + ' opens in 3 minutes on this device' + (why ? '. Last reload: ' + why : ''));
  } catch (e) {}
  return {
    API: 1,
    // an app event worth seeing in the log (a lock screen, a sign-out, a sign-in lost): msg is fixed words, so each
    // kind of event groups by itself; detail is the book's own words for that time (who, why, how long away), never any
    // other text or an error. A page in it keeps the first part of its address
    event: event,
    // just before a reload the book makes by itself (an update, a cache repair), so the next open can say why: one of WHYS
    why: function (reason) { try { sessionStorage.setItem('lk.err.why', oneOf(WHYS, reason)); } catch (e) {} },
    // a failure the book caught but wants on the log (where: a short name for the place, for example 'prep save')
    note: function (err, where) { return fault('caught', err, '', '', 0, 0, where); },
    // js/app.js: the first word of a page's address, or 'other'; page() is that as the log writes it
    setPages: setPages,
    leave: leave,
    page: page,
    // js/prep.js: send(list) returns a promise that settles once the records are saved
    // pin(): the kitchen PIN js/prep.js is running on now (left())
    setSender: function (fn, pin) { sender = fn; if (pin) pinNow = pin; soon(FIRST); },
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
