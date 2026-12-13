/* The council's mix (round 2, 10 Dec 2026): A's day lines and week strip words, trimmed (no caps heading, no daily
   read line: it shows only when the list is old or the read failed); each line says its kind, and the kind is a quiet
   Change on the line that opens the kinds in place, for this day only (B's chips, without B's sheet); C's bold time for
   a one-off; Home only on a one-off day, as one small line on the Your day board, never a row beside your section. */
(function (view) {
  var W = window.EVW, oneoffDay = view === 'team-oneoff' || view === 'home-oneoff';
  W.css('.evM{margin:.4rem 0 .2rem;max-width:40rem}.evM ul{list-style:none;margin:0;padding:0}.evM li{display:flex;flex-wrap:wrap;align-items:center;column-gap:.5rem;min-height:44px;border-bottom:1px solid var(--line)}' +
    '.evM li:first-child{border-top:1px solid var(--line)}.evM .t{min-width:4.6rem;font-weight:700;font-variant-numeric:tabular-nums}.evM .n{flex:1;min-width:8rem;overflow-wrap:anywhere}.evM .n small{display:block;color:var(--muted);font-size:.8125rem}' +
    '.evM .p-link{min-height:44px}.evM .one .t,.evM .one .n{font-weight:700}.evM .one .t{flex-basis:100%;padding-top:.35rem}.evM .acts{display:flex;gap:.5rem;white-space:nowrap}.evM .kinds{flex-basis:100%;padding:.2rem 0 .5rem}.evM .kinds p{margin:.1rem 0 .35rem}.evM .chips{display:flex;flex-wrap:wrap;gap:.4rem}' +
    '.evM .chip[aria-pressed=true]{background:var(--ink);color:var(--paper)}.evM .lab{font-size:.8125rem;color:var(--muted);margin:0 0 .15rem}' +
    '.tm-daypick small.evM-w{display:block;font-size:.6875rem;font-weight:600;color:inherit}' +
    '.evM-home{margin:.1rem 0 .55rem;font-size:.875rem;opacity:.92}');
  var KINDS = ['Food special', 'Live music', 'Trivia', 'Bingo', 'Comedy', 'Concert', 'Sport', 'Family event'];
  function line(e, one, open) {
    var kinds = open ? '<div class="kinds"><p class="hint">Kind for Thu 10 Dec only. The kitchen\'s covers compare by kind.</p><div class="chips">' +
      KINDS.map(function (k) { return '<button type="button" class="chip" aria-pressed="' + (k === e.k) + '">' + k + '</button>'; }).join('') + '</div></div>' : '';
    return '<li' + (one ? ' class="one"' : '') + '><span class="t">' + e.t + '</span><span class="n">' + e.n + '<small>' + e.k + (one ? ' · one\u2011off' : '') + '</small></span>' +
      '<span class="acts"><button type="button" class="p-link" aria-expanded="' + !!open + '">Change</button><button type="button" class="p-link">Hide</button></span>' + kinds + '</li>';
  }
  if (view === 'team' || view === 'team-week' || view === 'kind' || view === 'team-oneoff') {
    var c = document.querySelector('.tm-date-controls');
    if (oneoffDay) { var ch = c.querySelector('[data-p="tm-date-toggle"]'); if (ch) ch.firstChild.textContent = 'Sunday 20 December '; }
    var items = oneoffDay ? [{ t: '08:00 to 10:00', n: 'Breakfast with Santa', k: 'Family event', one: true }]
      : W.days[3][3].map(function (e) { return { t: W.when(e), n: e[2], k: e[3] }; });
    W.slot(W.el('<section class="evM" aria-label="At the hotel"><p class="lab">At the hotel</p><ul>' + items.map(function (e) { return line(e, e.one, view === 'kind'); }).join('') + '</ul></section>'));
    document.querySelectorAll('.tm-daypick').forEach(function (b, i) {
      var d = W.days[i]; if (!d || !d[3].length) return;
      var timed = d[3].filter(function (e) { return e[0]; })[0], w = timed ? (timed[3] === 'Live music' ? 'Live' : timed[3]) + ' ' + timed[0] : 'Special';
      b.insertAdjacentElement('beforeend', W.el('<small class="evM-w">' + w + '</small>'));
    });
    var work = document.querySelector('.tm-batch');
    if (work) W.after(work, W.el('<details class="tm-batch"><summary>Hidden at the hotel (1)</summary><p class="hint">The Pass loyalty app, every week. <button type="button" class="p-link">Show again</button></p></details>'));
  }
  if (view === 'home-shift') {   /* the other choice for cooks: a line on any event night during their shift */
    document.querySelector('#hm-day .hm-rows').insertAdjacentElement('beforebegin', W.el('<p class="evM-home"><b>21:00</b> Leichhardt Live at the hotel (live music)</p>'));
  }
  if (view === 'home-oneoff') {
    document.querySelector('#hm-day .hm-rows').insertAdjacentElement('beforebegin', W.el('<p class="evM-home"><b>08:00 to 10:00</b> Breakfast with Santa at the hotel</p>'));
  }
})(window.EV_VIEW);
