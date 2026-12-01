/* Your season previews: synthetic data, a mock Home and the particle engine. Never loaded by the book. */
(function () {
  'use strict';
  var q = new URLSearchParams(location.search);
  var still = q.has('still') || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  if (still) document.documentElement.classList.add('still');

  /* Synthetic season. Every number and name is invented for the preview. */
  var R = {
    name: 'Jordan Lee', first: 'Jordan', initial: 'J',
    to: '24 Dec',
    kitchen: { from: '6 Oct', lines: 9412, deliveries: 214, functions: 38, busiest: 'Saturday 13 Dec', busiestLines: 412 },
    dish: { name: 'Pulled pork', times: 186, note: 'the whole kitchen, prep lines made' },
    fn: { name: 'Wedding reception', guests: 140, when: 'Saturday 20 Dec' },
    mine: { item: 'Pickled red onion', times: 41, since: '5 Nov' },
    firsts: { count: 9, since: '5 Nov', names: ['Smoked brisket rub', 'Chimichurri', 'Burnt butter mash', 'Pork crackle', 'Jus gras', 'Slaw dressing', 'Brioche crumb', 'Pickled chilli', 'Herb oil'] },
    sections: { since: '5 Nov', names: ['Grill', 'Larder'], before: 'Fry' },
    note: 'Jordan, you made the larder your own this season. Thanks for every early start and for teaching the new starters the onion. Chef'
  };
  window.SEASON = R;
  window.STILL = still;

  /* Count a number up into an element. */
  window.countUp = function (el, to, ms) {
    if (still) { el.textContent = to.toLocaleString('en-AU'); return; }
    var t0 = performance.now(); ms = ms || 1400;
    (function step(t) {
      var k = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - k, 3);
      el.textContent = Math.round(to * e).toLocaleString('en-AU');
      if (k < 1) requestAnimationFrame(step);
    })(t0);
  };

  /* Mock Home, the page under the showing. Shell only. */
  window.mockHome = function (host, extra) {
    host.innerHTML =
      '<header class="mh-bar"><span class="mh-kb">K<b>B</b> Kitchen Book</span><button class="mh-hat" id="hat" aria-label="Jordan Lee, menu">J</button></header>' +
      '<div class="mh-menu" id="menu"><div class="who"><b>Jordan Lee</b><span style="color:var(--muted)">Cook · Larder</span></div>' + (extra && extra.menu || '') +
      '<button>Settings</button><button>Not you? Sign out</button></div>' +
      '<main class="mh-main" id="home-main">' + (extra && extra.top || '') +
      '<h1 class="mh-h1">Welcome, Jordan Lee</h1><p class="mh-sub">Tuesday 30 December · 09:12</p>' +
      '<section class="mh-card people"><h3>Your day</h3><div class="mh-row"><span>Larder</span><b>09:00 to 17:30</b></div><div class="mh-row"><span>Break</span><b>13:00 to 13:30</b></div><div class="mh-row"><span>On with you</span><b>Ari, Sam, Noor</b></div></section>' +
      '<section class="mh-card"><h3>Now and next</h3><div class="mh-row"><span>Prep: 14 lines for Larder</span><b>Open</b></div><div class="mh-row"><span>Bidfood cut-off</span><b>14:00</b></div><div class="mh-row"><span>Function: Smith 60th, 40 guests</span><b>18:30</b></div></section>' +
      '<section class="mh-card"><h3>On today</h3><div class="mh-row"><span>Grill</span><b>Ari</b></div><div class="mh-row"><span>Fry</span><b>Sam</b></div><div class="mh-row"><span>Pass</span><b>Noor</b></div></section>' +
      '</main><div class="mh-pad"></div><nav class="mh-tabs"><span>Home</span><span>Recipes</span><span>Prep</span><span>Orders</span><span>More</span></nav>';
    var hat = host.querySelector('#hat'), menu = host.querySelector('#menu');
    hat.onclick = function (e) { e.stopPropagation(); menu.classList.toggle('on'); };
    document.addEventListener('click', function (e) { if (!menu.contains(e.target)) menu.classList.remove('on'); });
  };

  /* Particles on one canvas: confetti, sparks, glitter, steam and stars. Book palette only. */
  var COLS = ['#E2602A', '#F08A4B', '#FBF8F1', '#2E8B57', '#9FE0B7', '#F7C8A8', '#C2451A'];
  function Fx(canvas) {
    this.c = canvas; this.x = canvas.getContext('2d'); this.p = []; this.on = false; this.dpr = Math.min(2, window.devicePixelRatio || 1);
    var self = this;
    function size() { self.w = canvas.clientWidth; self.h = canvas.clientHeight; canvas.width = self.w * self.dpr; canvas.height = self.h * self.dpr; self.x.setTransform(self.dpr, 0, 0, self.dpr, 0, 0); }
    size(); this.size = size; addEventListener('resize', size);
    document.addEventListener('visibilitychange', function () { if (document.hidden) self.clear(); });
  }
  Fx.prototype.cap = function () { return this.w < 600 ? 160 : 320; };
  Fx.prototype.add = function (o) { if (still || this.p.length > this.cap()) return; this.p.push(o); if (!this.on) { this.on = true; requestAnimationFrame(this.tick.bind(this)); } };
  Fx.prototype.clear = function () { this.p = []; this.x.clearRect(0, 0, this.w, this.h); };
  Fx.prototype.burst = function (x, y, n, kind) {
    n = this.w < 600 ? Math.round(n * .6) : n;
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2, s = 2 + Math.random() * (kind === 'spark' ? 7 : 5);
      this.add({ k: kind || 'spark', x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - (kind === 'confetti' ? 3 : 0), g: kind === 'spark' ? .06 : .12, life: 0, max: 50 + Math.random() * 40, r: kind === 'spark' ? 2 + Math.random() * 2 : 4 + Math.random() * 4, rot: Math.random() * 6, vr: (Math.random() - .5) * .3, c: COLS[i % COLS.length] });
    }
  };
  Fx.prototype.rain = function (n) {
    n = this.w < 600 ? Math.round(n * .6) : n;
    for (var i = 0; i < n; i++) this.add({ k: 'confetti', x: Math.random() * this.w, y: -20 - Math.random() * this.h * .5, vx: (Math.random() - .5) * 1.5, vy: 1.5 + Math.random() * 2, g: .02, life: 0, max: 260, r: 4 + Math.random() * 4, rot: Math.random() * 6, vr: (Math.random() - .5) * .2, c: COLS[i % COLS.length] });
  };
  Fx.prototype.steam = function (n) {
    for (var i = 0; i < n; i++) this.add({ k: 'steam', x: this.w * (.2 + Math.random() * .6), y: this.h + 10, vx: (Math.random() - .5) * .4, vy: -1 - Math.random() * 1.4, g: 0, life: 0, max: 200 + Math.random() * 80, r: 10 + Math.random() * 18, c: '#FBF8F1' });
  };
  Fx.prototype.firework = function (x, y) {
    var self = this;
    if (still) return;
    var sx = x + (Math.random() - .5) * 80;
    var shell = { k: 'trail', x: sx, y: this.h + 10, vx: (x - sx) / 40, vy: -(this.h + 10 - y) / 40, g: 0, life: 0, max: 40, r: 2.5, c: '#F08A4B', done: function () { self.burst(x, y, 60, 'spark'); } };
    this.add(shell);
  };
  Fx.prototype.tick = function () {
    var x = this.x; x.clearRect(0, 0, this.w, this.h);
    var keep = [];
    for (var i = 0; i < this.p.length; i++) {
      var p = this.p[i]; p.life++; p.vy += p.g; p.x += p.vx; p.y += p.vy; if (p.vr) p.rot += p.vr;
      if (p.k === 'spark') { p.vx *= .97; p.vy *= .97; }
      var a = 1 - p.life / p.max;
      if (a <= 0 || p.y > this.h + 40) { if (p.done) p.done(); continue; }
      keep.push(p);
      x.globalAlpha = p.k === 'steam' ? a * .18 : Math.min(1, a * 1.4);
      x.fillStyle = p.c;
      if (p.k === 'confetti') { x.save(); x.translate(p.x, p.y); x.rotate(p.rot); x.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); x.restore(); }
      else { x.beginPath(); x.arc(p.x, p.y, p.r * (p.k === 'spark' ? a + .2 : 1), 0, Math.PI * 2); x.fill(); }
    }
    x.globalAlpha = 1; this.p = keep;
    if (this.p.length) requestAnimationFrame(this.tick.bind(this)); else { this.on = false; x.clearRect(0, 0, this.w, this.h); }
  };
  window.Fx = Fx;

  window.pvNote = function (html) { var d = document.createElement('div'); d.className = 'pv-note'; d.innerHTML = 'Preview, synthetic data. ' + html + ' · <a href="?' + (still ? '' : 'still') + '">' + (still ? 'With motion' : 'Reduced motion') + '</a>'; document.body.appendChild(d); };
})();
