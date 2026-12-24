/* Your season: the story (head chef, 1 and 2 Dec 2026; docs/staff-recap-options/brief.md, the chosen mix and the still
   texture blend). Lazy: js/app.js seasonOpen() loads it when a person taps Open on Home's offer or Your season in the
   chef hat menu, with their own recap and the kitchen's already read. No reads and no writes here; started() stamps
   seen (js/app.js). One full-screen story over the page (the head chef's OK, 1 Dec 2026): Skip in words (it waits 600 ms
   so a PIN tap cannot land on it), Back and Next in words, tap the sides or swipe, no auto turn. Everything read from
   Firestore goes through esc(). Reduced motion or Seasonal celebrations Still: no particles and nothing moves. The
   particles wait for the New Year show to end, and stop on a hidden tab, on close and on a lock. */
(function () {
  'use strict';
  var W = window, D = document;
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  // '2026-11-05' as '5 Nov'; anything else as nothing
  function dayWords(d) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(d || '')); return m ? +m[3] + ' ' + MONTHS[+m[2] - 1] : ''; }
  function count(n) { n = Number(n); return isFinite(n) && n >= 0 ? Math.round(n) : 0; }
  function quiet() {
    try { if (W.matchMedia('(prefers-reduced-motion: reduce)').matches) return true; } catch (e) { /* no media queries */ }
    var st = W.KB_SEASONAL && W.KB_SEASONAL.status ? W.KB_SEASONAL.status() : null, pr = st && st.preferences;
    return !!(pr && (pr.motion === 'still' || pr.selection === 'off'));
  }

  /* The styles load once, from the book's own address (the security header allows it). */
  var cssWait = null;
  function css() {
    if (cssWait) return cssWait;
    cssWait = new Promise(function (ok, no) {
      if (D.getElementById('ys-css')) { ok(); return; }
      var l = D.createElement('link'), t = setTimeout(function () { fail(); }, 8000);
      function fail() { clearTimeout(t); cssWait = null; l.remove(); no(new Error('styles')); }
      l.rel = 'stylesheet'; l.href = 'css/season.css?v=1'; l.id = 'ys-css';
      l.onload = function () { clearTimeout(t); ok(); };
      l.onerror = fail;
      D.head.appendChild(l);
    });
    return cssWait;
  }

  /* Particles on one canvas, in the book's palette. Capped: 90 on a phone, 220 from 600 px (the keeper measured the
     preview's 160 and 320 as too busy on a slowed phone, 2 Dec 2026). */
  var COLS = ['#E2602A', '#F08A4B', '#FBF8F1', '#2E8B57', '#9FE0B7', '#F7C8A8', '#C2451A'];
  function Fx(canvas) {
    var self = this; this.c = canvas; this.x = canvas.getContext('2d'); this.p = []; this.on = false; this.raf = 0;
    this.dpr = Math.min(2, W.devicePixelRatio || 1);
    this.size = function () { self.w = canvas.clientWidth; self.h = canvas.clientHeight; canvas.width = self.w * self.dpr; canvas.height = self.h * self.dpr; self.x.setTransform(self.dpr, 0, 0, self.dpr, 0, 0); };
    this.size();
  }
  Fx.prototype.cap = function () { return this.w < 600 ? 90 : 220; };
  Fx.prototype.add = function (o) { if (this.off || this.p.length >= this.cap()) return; this.p.push(o); if (!this.on) { this.on = true; this.raf = requestAnimationFrame(this.tick.bind(this)); } };
  Fx.prototype.clear = function () { this.p = []; if (this.raf) cancelAnimationFrame(this.raf); this.raf = 0; this.on = false; if (this.x) this.x.clearRect(0, 0, this.w, this.h); };
  Fx.prototype.burst = function (x, y, n, kind) {
    n = this.w < 600 ? Math.round(n * 0.5) : n;
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2, s = 2 + Math.random() * (kind === 'spark' ? 7 : 5);
      this.add({ k: kind || 'spark', x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - (kind === 'confetti' ? 3 : 0), g: kind === 'spark' ? 0.06 : 0.12, life: 0, max: 50 + Math.random() * 40, r: kind === 'spark' ? 2 + Math.random() * 2 : 4 + Math.random() * 4, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3, c: COLS[i % COLS.length] });
    }
  };
  Fx.prototype.rain = function (n) {
    n = this.w < 600 ? Math.round(n * 0.5) : n;
    for (var i = 0; i < n; i++) this.add({ k: 'confetti', x: Math.random() * this.w, y: -20 - Math.random() * this.h * 0.5, vx: (Math.random() - 0.5) * 1.5, vy: 1.5 + Math.random() * 2, g: 0.02, life: 0, max: 260, r: 4 + Math.random() * 4, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.2, c: COLS[i % COLS.length] });
  };
  Fx.prototype.steam = function (n) { for (var i = 0; i < n; i++) this.add({ k: 'steam', x: this.w * (0.2 + Math.random() * 0.6), y: this.h + 10, vx: (Math.random() - 0.5) * 0.4, vy: -1 - Math.random() * 1.4, g: 0, life: 0, max: 200 + Math.random() * 80, r: 10 + Math.random() * 18, c: '#FBF8F1' }); };
  Fx.prototype.firework = function (x, y) {
    var self = this, sx = x + (Math.random() - 0.5) * 80;
    this.add({ k: 'trail', x: sx, y: this.h + 10, vx: (x - sx) / 40, vy: -(this.h + 10 - y) / 40, g: 0, life: 0, max: 40, r: 2.5, c: '#F08A4B', done: function () { self.burst(x, y, 50, 'spark'); } });
  };
  Fx.prototype.tick = function () {
    var x = this.x, keep = [], i, p, a;
    x.clearRect(0, 0, this.w, this.h);
    for (i = 0; i < this.p.length; i++) {
      p = this.p[i]; p.life++; p.vy += p.g; p.x += p.vx; p.y += p.vy; if (p.vr) p.rot += p.vr;
      if (p.k === 'spark') { p.vx *= 0.97; p.vy *= 0.97; }
      a = 1 - p.life / p.max;
      if (a <= 0 || p.y > this.h + 40) { if (p.done) p.done(); continue; }
      keep.push(p);
      x.globalAlpha = p.k === 'steam' ? a * 0.18 : Math.min(1, a * 1.4); x.fillStyle = p.c;
      if (p.k === 'confetti') { x.save(); x.translate(p.x, p.y); x.rotate(p.rot); x.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); x.restore(); }
      else { x.beginPath(); x.arc(p.x, p.y, p.r * (p.k === 'spark' ? a + 0.2 : 1), 0, Math.PI * 2); x.fill(); }
    }
    x.globalAlpha = 1; this.p = keep;
    if (this.p.length) this.raf = requestAnimationFrame(this.tick.bind(this)); else { this.on = false; this.raf = 0; x.clearRect(0, 0, this.w, this.h); }
  };

  /* The panels, from the two records; a panel with nothing to say is left out (thin ones were hidden by the script). */
  function panels(o) {
    var k = o.kitchen || {}, r = o.mine || {}, P = [], from = dayWords(k.from), to = dayWords(k.to);
    P.push({ mat: 'char', fx: 'open', h: '<div class="ys-k ys-k-a">Kitchen Book</div><div class="ys-big ys-pop">Your season</div>' +
      '<p>' + (from && to ? esc(from) + ' to ' + esc(to) + '. ' : '') + 'What we made together' + (o.name ? ', ' + esc(o.name) : '') + '.</p>' });
    if (count(k.lines)) P.push({ mat: 'orange', fx: 'rain', h: '<div class="ys-k">The kitchen, together</div><div class="ys-big" data-n="' + count(k.lines) + '">0</div><p>prep lines made by the whole kitchen.</p>' +
      '<div class="ys-chips">' + (count(k.deliveries) ? '<span>' + count(k.deliveries) + (count(k.deliveries) === 1 ? ' delivery' : ' deliveries') + ' checked in</span>' : '') + (count(k.functions) ? '<span>' + count(k.functions) + ' functions</span>' : '') + '</div>' });
    if (k.dish && k.dish.name) P.push({ mat: 'green', fx: 'steam', h: '<div class="ys-plate ys-pop" aria-hidden="true"></div><div class="ys-k">The dish we made most</div><div class="ys-mid">' + esc(k.dish.name) + '</div>' +
      '<p><b data-n="' + count(k.dish.n) + '">0</b> prep lines, by the whole kitchen.</p>' });
    if (k.fn && k.fn.name && count(k.fn.guests)) P.push({ mat: 'char', fx: 'fireworks', h: '<div class="ys-k ys-k-a">Our biggest night</div><div class="ys-mid">' + esc(k.fn.name) + '</div>' +
      '<div class="ys-big" data-n="' + count(k.fn.guests) + '">0</div><p>guests' + (dayWords(k.fn.day) ? ' on ' + esc(dayWords(k.fn.day)) : '') + '.</p>' });
    var since = dayWords(r.from) ? '<div class="ys-since">Counted since ' + esc(dayWords(r.from)) + '</div>' : '';
    if (r.mine && r.mine.name && count(r.mine.n)) P.push({ mat: 'orange2', fx: 'burst', h: '<div class="ys-k">Your dish</div><div class="ys-mid ys-pop">' + esc(r.mine.name) + '</div>' +
      '<div class="ys-big" data-n="' + count(r.mine.n) + '">0</div><p>times you made it.</p>' + since });
    if (r.firsts && count(r.firsts.n)) {
      var names = (Array.isArray(r.firsts.names) ? r.firsts.names : []).slice(0, 4), more = count(r.firsts.n) - names.length;
      P.push({ mat: 'green', fx: 'list', h: '<div class="ys-k">New to you</div><div class="ys-big" data-n="' + count(r.firsts.n) + '">0</div><p>recipes you made for the first time.</p>' +
        '<ul class="ys-list">' + names.map(function (n, i) { return '<li style="animation-delay:' + (0.6 + i * 0.25) + 's">' + esc(n) + '</li>'; }).join('') +
        (more > 0 ? '<li style="animation-delay:' + (0.6 + names.length * 0.25) + 's">and ' + more + ' more</li>' : '') + '</ul>' + since });
    }
    if (r.sections && Array.isArray(r.sections.names) && r.sections.names.length) {
      var fresh = Array.isArray(r.sections.fresh) ? r.sections.fresh : [], show = (fresh.length ? fresh : r.sections.names).slice(0, 3);
      P.push({ mat: 'orange', fx: 'stamps', h: '<div class="ys-k">' + (fresh.length ? 'New sections for you' : 'Where you cooked') + '</div><div class="ys-stamps">' +
        show.map(function (n) { return '<span class="ys-stamp">' + esc(n) + '</span>'; }).join('') + '</div>' + since });
    }
    P.push({ mat: 'char', fx: 'finale', last: true, h: '<div class="ys-k ys-k-a">From the head chef</div><div class="ys-paper"><div class="ys-msg">' +
      esc(r.note || ((o.name ? o.name + ', thanks' : 'Thanks') + ' for everything you put into this season.')) + '</div><div class="ys-sig">Chef</div></div>' +
      '<div class="ys-end"><button type="button" class="btn ys-done">Back to the book</button></div>' });
    return P;
  }

  var S = null;   // the open story
  function busy() { return !!S; }
  function who() { return S ? S.who : ''; }
  function stopAll() { if (!S) return; S.timers.forEach(clearTimeout); S.timers = []; S.fx.clear(); }
  function later(f, ms) { if (S) S.timers.push(setTimeout(f, ms)); }
  // viaHistory: phone Back or leaving the page (the history step is already gone); a close from inside takes its step back
  function end(viaHistory) {
    if (!S) return;
    var s = S; stopAll(); clearTimeout(s.arm);
    D.removeEventListener('keydown', s.key); D.removeEventListener('visibilitychange', s.vis); W.removeEventListener('resize', s.fx.size);
    if (s.root.parentNode) s.root.parentNode.removeChild(s.root);
    D.documentElement.classList.remove('ys-on');
    S = null;
    if (s.back) s.back(!!viaHistory);
    if (s.closed) s.closed();
  }
  function go(n, force) {
    if (!S) return;
    var t = Date.now();   // only time passing on the phone (taps 350 ms apart), never a saved time
    if (!force && t - S.last < 350) return;   // a double tap moves one panel, not two
    if (n < 0 || n >= S.P.length || n === S.at) return;
    S.last = t; stopAll(); S.at = n;
    var els = S.pans.children, bars = S.bars.children, i;
    for (i = 0; i < els.length; i++) { els[i].classList.toggle('on', i === n); els[i].setAttribute('aria-hidden', i === n ? 'false' : 'true'); }
    for (i = 0; i < bars.length; i++) bars[i].className = i < n ? 'done' : i === n ? 'now' : '';
    S.frame.setAttribute('data-mat', S.P[n].mat);
    S.frame.classList.toggle('ys-last', !!S.P[n].last);
    S.count.textContent = n === 0 ? '' : n + ' of ' + (S.P.length - 1);
    S.prev.hidden = n === 0; S.next.hidden = n === S.P.length - 1;
    els[n].querySelectorAll('[data-n]').forEach(function (e) { countUp(e, +e.getAttribute('data-n')); });
    if (!S.quiet) later(function () { effect(S.P[n].fx); }, 250);
    if (n === S.P.length - 1) later(function () { var d = S && S.root.querySelector('.ys-done'); if (d) d.focus(); }, 50);
    else if (!S.root.contains(D.activeElement) || D.activeElement.hidden) S.next.focus();
  }
  function countUp(el, to) {
    if (!S || S.quiet) { el.textContent = to.toLocaleString('en-AU'); return; }
    var t0 = 0, ms = 1500;
    later(function () {
      (function step(t) {
        if (!S || !el.closest('.ys-pan.on')) return;   // its panel left the screen: this count stops (coming back starts a fresh one)
        if (!t0) t0 = t;
        var k = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - k, 3);
        el.textContent = Math.round(to * e).toLocaleString('en-AU');
        if (k < 1) requestAnimationFrame(step);
      })(performance.now());
    }, 300);
  }
  function effect(k) {
    if (!S) return;
    // the New Year show (31 Dec and 1 Jan) runs for about 7 s at the first Home view: the story's particles wait for it
    if (D.getElementById('kb-ny-show')) { later(function () { effect(k); }, 700); return; }
    var fx = S.fx, w = fx.w, h = fx.h;
    if (k === 'open') { fx.burst(w / 2, h * 0.45, 90, 'spark'); fx.steam(8); }
    if (k === 'rain') fx.rain(120);
    if (k === 'steam') fx.steam(22);
    if (k === 'fireworks') [0, 500, 1000, 1700].forEach(function (d, j) { later(function () { fx.firework(w * (0.25 + 0.5 * (j % 2)), h * (0.2 + 0.1 * j)); }, d); });
    if (k === 'burst') fx.burst(w / 2, h * 0.42, 100, 'confetti');
    if (k === 'list') fx.rain(40);
    if (k === 'stamps') { fx.burst(w * 0.3, h * 0.45, 40, 'spark'); later(function () { fx.burst(w * 0.65, h * 0.45, 40, 'spark'); }, 500); }
    if (k === 'finale') { fx.rain(100); [0, 400, 900, 1400].forEach(function (d) { later(function () { fx.firework(w * (0.15 + 0.7 * Math.random()), h * (0.1 + 0.1 * Math.random())); }, d); }); }
  }

  /* o: { who, name, mine (the person's recap), kitchen (the kitchen's, or null), keep ('7 May'), still() (this person, this page,
     no lock), started(), closed() }.
     It opens only from a tap on Home's offer or the chef hat row, so no sheet is up then (the chef hat menu closes first). */
  function open(o) {
    if (S || !o || !o.mine) return Promise.resolve(false);
    return css().then(function () {
      // the styles can come after a lock, a hand-over or another page: the story is this person's only (24 Dec 2026)
      if (S || o.still && !o.still()) return false;
      var P = panels(o), root = D.createElement('div');
      root.className = 'ys-st';
      root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'Your season');
      root.innerHTML = '<div class="ys-frame" data-mat="char"><div class="ys-tex" aria-hidden="true"><i class="ys-t-char"></i><i class="ys-t-orange"></i><i class="ys-t-green"></i><i class="ys-bokeh"></i><i class="ys-grain"></i></div>' +
        '<canvas class="ys-fx" aria-hidden="true"></canvas>' +
        '<div class="ys-top"><div class="ys-bars">' + P.map(function () { return '<i><b></b></i>'; }).join('') + '</div>' +
        '<div class="ys-head"><div class="ys-who"><b>Your season</b>' + (o.keep ? 'Kept for you until ' + esc(o.keep) : '') + '</div><button type="button" class="ys-skip" aria-disabled="true">Skip</button></div></div>' +
        '<button type="button" class="ys-tap ys-tap-l" tabindex="-1" aria-label="Back"></button><button type="button" class="ys-tap ys-tap-r" tabindex="-1" aria-label="Next"></button>' +
        '<div class="ys-pans">' + P.map(function (p) { return '<section class="ys-pan" aria-hidden="true">' + p.h + '</section>'; }).join('') + '</div>' +
        '<div class="ys-foot"><span class="ys-count" aria-live="polite"></span><div class="ys-nav"><button type="button" class="ys-prev">‹ Back</button><button type="button" class="ys-next">Next ›</button></div></div></div>';
      D.body.appendChild(root);
      D.documentElement.classList.add('ys-on');
      var frame = root.querySelector('.ys-frame');
      S = { who: o.who || '', P: P, root: root, frame: frame, pans: root.querySelector('.ys-pans'), bars: root.querySelector('.ys-bars'), count: root.querySelector('.ys-count'),
        prev: root.querySelector('.ys-prev'), next: root.querySelector('.ys-next'), skip: root.querySelector('.ys-skip'), at: -1, last: 0, timers: [], quiet: quiet(), closed: o.closed || null };
      S.fx = new Fx(root.querySelector('.ys-fx')); S.fx.off = S.quiet;
      if (S.quiet) frame.classList.add('ys-still');
      W.addEventListener('resize', S.fx.size);
      S.key = function (e) { if (!S) return; if (e.key === 'ArrowRight') go(S.at + 1); else if (e.key === 'ArrowLeft') go(S.at - 1); else if (e.key === 'Escape') { e.preventDefault(); if (S.skip.getAttribute('aria-disabled') !== 'true') end(); } };
      S.vis = function () { if (D.hidden && S) { stopAll(); var on = S.pans.children[S.at]; if (on) on.querySelectorAll('[data-n]').forEach(function (e) { e.textContent = (+e.getAttribute('data-n')).toLocaleString('en-AU'); }); } };
      D.addEventListener('keydown', S.key); D.addEventListener('visibilitychange', S.vis);
      // phone Back closes it, like every sheet (LK_PREP.pickerOverlay())
      if (W.LK_PREP && W.LK_PREP.pickerOverlay) S.back = W.LK_PREP.pickerOverlay(function () { if (S) { S.back = null; end(true); } });
      root.addEventListener('click', function (e) {
        var t = e.target;
        if (t.closest('.ys-done')) { end(); return; }
        if (t.closest('.ys-skip')) { if (S.skip.getAttribute('aria-disabled') !== 'true') end(); return; }
        if (t.closest('.ys-next') || t.closest('.ys-tap-r')) { go(S.at + 1); return; }
        if (t.closest('.ys-prev') || t.closest('.ys-tap-l')) { go(S.at - 1); }
      });
      var sx = null;
      frame.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
      frame.addEventListener('touchend', function (e) { if (sx == null || !S) return; var dx = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(dx) > 50) go(S.at + (dx < 0 ? 1 : -1)); });
      // Skip waits 600 ms so the tap that opened it cannot land on it (its own timer: moving panels must not cancel it)
      S.arm = setTimeout(function () { if (S) S.skip.removeAttribute('aria-disabled'); }, 600);
      go(0, true);
      S.next.focus();
      if (o.started) o.started();
      return true;
    });
  }
  W.LK_SEASON = { api: 1, open: open, end: end, busy: busy, who: who, panels: panels };
})();
