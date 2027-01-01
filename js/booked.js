/*
  Booked covers on Home and on their own page, #/covers (2 Jan 2027, docs/booked-covers.md; the mix, chosen from
  docs/bookings-home-options/brief.md). Read only: the numbers are the booking system's own, written by
  scripts/bookings-read.mjs into summary/bookings.

  Home, a phone or a tablet: one line under the date. From 1100 px: a card under On with you with today by the hour and
  the next 7 days in a strip. Both are in the page and css/app.css shows one of them. Each opens the page.

  Reads: one record when Home or the page opens and the numbers on this device are due for a new send (every two hours),
  else none. While a send is overdue, or today's hours are missing, at most one more each 30 minutes, only while the
  screen is on and showing them (each 5 minutes with no answer, which costs nothing). No listener. The last numbers stay on the device for its kitchen PIN (lk.bk).
*/
(function () {
  'use strict';
  var SEND = 2 * 3600000, AFTER = 15 * 60000, AGAIN = 30 * 60000, SOON = 5 * 60000, OLD = 4.5 * 3600000, NEXT = 7, LUNCH_OVER = 15;
  var D = { pin: '', v: null, tried: 0, busy: false, failed: false }, timer = null;
  var T = window.LK_TIME;
  function P() { return window.LK_PREP; }
  function esc(s) { return String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function allowed() { var p = P(); return !!(p && p.homeOn && p.homeOn() && p.book); }
  function count(n) { return typeof n === 'number' && n >= 0 && n < 10000 && Math.floor(n) === n ? n : null; }
  function addDay(ymd, n) { var d = new Date(ymd + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
  function hourNow() { return +T.clock(T.now()).slice(0, 2); }

  // The record as whole numbers only, whatever it holds. Null when it is not one.
  function clean(raw) {
    if (!raw || typeof raw !== 'object' || !count(Math.floor(raw.at / 1e9)) || !raw.days || typeof raw.days !== 'object') return null;
    var out = { at: +raw.at, days: {} };
    Object.keys(raw.days).forEach(function (day) {
      var r = raw.days[day]; if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !r) return;
      var l = count(r.l), d = count(r.d), o = r.o === undefined ? 0 : count(r.o); if (l === null || d === null || o === null) return;
      var c = { l: l, d: d, o: o, h: null }, ok = !!(r.h && r.h.l && r.h.d), h = { l: {}, d: {} };
      if (ok) ['l', 'd'].forEach(function (s) { Object.keys(r.h[s]).forEach(function (k) { var n = count(r.h[s][k]); if (!/^([01]\d|2[0-3])$/.test(k) || n === null) ok = false; else h[s][k] = n; }); });
      if (ok) c.h = h;
      out.days[day] = c;
    });
    return out;
  }
  function pinNow() {
    var api = P().book(), pin = api.pin() || '';
    if (D.pin !== pin) { D.pin = pin; D.tried = 0; D.failed = false; D.v = pin ? clean(api.dayCache('lk.bk', pin)) : null; }
    return pin;
  }
  function due() {
    var v = D.v, t = T.now();
    if (D.tried && Math.abs(t - D.tried) < (D.failed ? SOON : AGAIN)) return false;
    if (!v) return true;
    var today = v.days[T.day()];
    return t >= Math.floor(v.at / SEND) * SEND + SEND + AFTER || !today || !today.h && today.l + today.d > 0;
  }
  function load() {
    if (D.busy || document.visibilityState === 'hidden' || !allowed()) return;
    var pin = pinNow(); if (!/^\d{4,6}$/.test(pin) || !due()) return;
    var api = P().book();
    D.busy = true; D.tried = T.now();
    api.ready().then(function () { return api.fs().getDoc(api.docRef('summary', 'bookings')); }).then(function (sn) {
      if (D.pin !== pin) { D.busy = false; return; }
      // an answer from this device's own copy says nothing new, and never "no numbers"
      if (sn.metadata && sn.metadata.fromCache) throw new Error('no signal');
      D.busy = D.failed = false;
      var v = sn.exists() ? clean(sn.data()) : null;
      if (v) { D.v = v; api.dayCacheSet('lk.bk', pin, v); }
      paint();
    }).catch(function () { D.busy = false; D.failed = D.pin === pin; paint(); });   // the numbers on screen stay, with their own time; tried again in 5 minutes
  }

  /* ---------- words ---------- */
  function total(r) { return r.l + r.d + r.o; }
  function some(n) { return n ? String(n) : 'None'; }
  function isOld() { return T.now() - D.v.at > OLD; }
  function when() {
    var day = T.day(D.v.at), c = (day === T.day() ? '' : dayName(day) + ' ') + T.clock(D.v.at);
    return isOld() ? 'Old numbers, from ' + c + '. Look in SevenRooms.' : 'Numbers from ' + c;
  }
  function dayBits(ymd) { var d = new Date(ymd + 'T00:00:00Z'); return { w: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getUTCDay()], n: d.getUTCDate(), m: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getUTCMonth()] }; }
  function dayName(ymd) { var b = dayBits(ymd); return b.w + ' ' + b.n; }
  function oldCls() { return isOld() ? ' class="bk-old"' : ''; }
  function missing() { return 'Today\'s booked covers are not in. Look in SevenRooms.'; }

  /* ---------- pieces ---------- */
  function topHour(rows) {
    var m = 1;
    rows.forEach(function (r) { if (r && r.h) ['l', 'd'].forEach(function (s) { Object.keys(r.h[s]).forEach(function (k) { m = Math.max(m, r.h[s][k]); }); }); });
    return m;
  }
  function two(n) { return ('0' + n).slice(-2); }
  function hoursHTML(h, max) {
    var ks = Object.keys(h).map(Number).sort(function (a, b) { return a - b; }), out = '';
    if (!ks.length) return '';
    for (var k = ks[0]; k <= ks[ks.length - 1]; k++) {
      var n = h[two(k)] || 0;
      out += '<li class="bk-hr"><span>' + two(k) + ':00 to ' + two((k + 1) % 24) + ':00</span><span class="nb-hbar" aria-hidden="true"><i style="width:' + Math.round(n / max * 100) + '%"></i></span><b>' + some(n) + '</b></li>';
    }
    return '<ul class="bk-hrs">' + out + '</ul>';
  }
  function lineHTML() {
    var r = D.v && D.v.days[T.day()], words;
    if (!D.v) return '';
    if (!r) words = '<b class="bk-miss">' + missing() + '</b>';
    else if (!total(r)) words = 'Nobody booked today yet';
    else if (hourNow() >= LUNCH_OVER) words = 'Dinner <b>' + some(r.d) + '</b> booked <small class="bk-was">lunch was ' + r.l + '</small>';
    else words = 'Booked today <b>' + total(r) + '</b>: lunch <b>' + r.l + '</b>, dinner <b>' + r.d + '</b>' + (r.o ? ', other <b>' + r.o + '</b>' : '');
    return '<a class="bk-line" href="#/covers"><span>' + words + '<small' + oldCls() + '>' + esc(when()) + (isOld() ? '' : ' · Hours and the week') + '</small></span><i aria-hidden="true">›</i></a>';
  }
  function stripHTML() {
    var out = '', said = [];
    for (var i = 1; i <= NEXT; i++) {
      var day = addDay(T.day(), i), r = D.v.days[day], b = dayBits(day), n = r ? some(total(r)) : '?';
      out += '<span><small>' + b.w + ' ' + b.n + '</small><b>' + n + '</b></span>';
      said.push(b.w + ' ' + b.n + ' ' + (r ? n : 'not in'));
    }
    return '<a class="bk-strip" href="#/covers" aria-label="Next 7 days, booked covers: ' + said.join(', ') + '. Open lunch and dinner for each day"><span class="bk-sl">Next 7 days<i aria-hidden="true">›</i></span><span class="bk-days" aria-hidden="true">' + out + '</span></a>';
  }
  function cardHTML() {
    if (!D.v) return '';
    var r = D.v.days[T.day()], max = topHour([r]);
    return '<div class="hm-ph"><h3 class="hm-pt">Booked today' + (r ? ' · ' + some(total(r)) : '') + '</h3><span' + oldCls() + '>' + esc(when()) + '</span></div>' +
      (!r ? '<p class="bk-q">' + missing() + '</p>' : '<div class="bk-two">' + [['Lunch', 'l'], ['Dinner', 'd']].map(function (s) {
        return '<div><div class="bk-big"><span>' + s[0] + '</span><b>' + some(r[s[1]]) + '</b></div>' + (r.h ? hoursHTML(r.h[s[1]], max) : '') + '</div>';
      }).join('') + '</div>' + (r.o ? '<p class="bk-q">Other services: ' + r.o + ' booked.</p>' : '') + (r.h || !total(r) ? '' : '<p class="bk-q">Hours not in yet.</p>')) + stripHTML();
  }
  function dayHTML(ymd, name, max) {
    var r = D.v.days[ymd], b = dayBits(ymd);
    return '<section class="hm-paper bk"><div class="hm-ph"><h3 class="hm-pt">' + name + ' · ' + b.w + ' ' + b.n + ' ' + b.m + '</h3>' + (r ? '<span>' + some(total(r)) + ' booked</span>' : '') + '</div>' +
      (!r ? '<p class="bk-q">Not in. Look in SevenRooms.</p>' : '<div class="bk-two">' + [['Lunch', 'l'], ['Dinner', 'd']].map(function (s) {
        return '<div><div class="bk-sh"><b>' + s[0] + '</b><span>' + some(r[s[1]]) + ' booked</span></div>' + (r.h ? hoursHTML(r.h[s[1]], max) : '') + '</div>';
      }).join('') + '</div>' + (r.o ? '<p class="bk-q">Other services: ' + r.o + ' booked.</p>' : '') + (r.h || !total(r) ? '' : '<p class="bk-q">Hours not in yet.</p>')) + '</section>';
  }
  function pageHTML() {
    var head = '<h2 class="wall-h" id="rtitle" tabindex="-1">Booked covers</h2>', t = T.day(), rows = '';
    if (!D.v) return head + '<p class="wall-date">' + (D.busy || !D.tried ? 'Getting the numbers...' : D.failed ? 'No connection, so no numbers here yet. Look in SevenRooms. The book tries again by itself.' : 'No numbers in yet. Look in SevenRooms. The book looks again by itself.') + '</p>';
    for (var i = 2; i <= NEXT; i++) {
      var day = addDay(t, i), r = D.v.days[day];
      rows += '<tr><th scope="row">' + dayName(day) + '</th>' + (r ? '<td>' + some(r.l) + '</td><td>' + some(r.d) + '</td><td><b>' + some(total(r)) + '</b></td>' : '<td colspan="3">Not in</td>') + '</tr>';
    }
    var max = topHour([D.v.days[t], D.v.days[addDay(t, 1)]]);
    return head + '<p class="wall-date"><span' + oldCls() + '>' + esc(when()) + (isOld() ? '' : '.') + '</span> By the hour people are booked to arrive. Functions included. Walk-ins not counted.</p><div class="bk-page">' +
      dayHTML(t, 'Today', max) + dayHTML(addDay(t, 1), 'Tomorrow', max) +
      '<section class="hm-paper bk"><div class="hm-ph"><h3 class="hm-pt">After that</h3></div><table class="bk-w"><thead><tr><th scope="col">Day</th><th scope="col">Lunch</th><th scope="col">Dinner</th><th scope="col">Day total</th></tr></thead><tbody>' + rows + '</tbody></table></section></div>';
  }

  /* ---------- on screen ---------- */
  function put(id, html) {
    var el = document.getElementById(id); if (!el) return false;
    if (el.bkH !== html) {
      var had = el.contains(document.activeElement) ? document.activeElement.className || document.activeElement.id : '';
      el.innerHTML = html; el.bkH = html;
      if (had) { var to = el.querySelector(had === 'bk-line' || had === 'bk-strip' ? '.' + had : '#rtitle'); if (to) to.focus({ preventScroll: true }); }
    }
    el.hidden = !html;
    return true;
  }
  function paint() {
    var on = allowed(); if (on) pinNow();
    var a = put('hm-covline', on ? lineHTML() : ''), b = put('hm-covers', on ? cardHTML() : ''), c = put('covers-root', on ? pageHTML() : '');
    return a || b || c;
  }
  // Home or the page was just drawn, or the clock moved: draw what is here, then read if a new send is due
  function look() { if (paint()) load(); }
  function open() {
    if (!timer) timer = setInterval(look, 30000);   // the clock only: a read needs due()
    look();
  }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') look(); });
  ['lk-who', 'lk-cfg', 'lk-clock'].forEach(function (n) { window.addEventListener(n, look); });
  window.LK_BOOKED = { open: open, page: function () { return '<div class="page"><main id="main"><div id="covers-root"></div></main></div>'; } };
})();
