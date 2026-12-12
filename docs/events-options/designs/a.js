/* Design A, "On the day": the selected day's events as quiet lines under the date, time first; the week inside the
   existing day picker (a word under each day); Hide on the line with Undo, every week; hidden events in a fold at the
   end; cooks get one quiet line at the top of On with you. No new sheet. */
(function (view) {
  var W = window.EVW;
  W.css('.evA{margin:.5rem 0 .25rem;padding:.25rem 0 .5rem;border-top:1px solid var(--line)}.evA h3{margin:.4rem 0 .2rem;font:700 .75rem var(--body);letter-spacing:.06em;text-transform:uppercase;color:var(--muted)}' +
    '.evA ul{list-style:none;margin:0;padding:0}.evA li{display:flex;align-items:center;gap:.5rem;min-height:44px;border-bottom:1px solid var(--line)}.evA li b{min-width:4.2rem;font-variant-numeric:tabular-nums}' +
    '.evA li span{flex:1;overflow-wrap:anywhere}.evA li .p-link{min-height:44px}.tm-daypick small.evA-w{display:block;font-size:.6875rem;color:var(--ink);font-weight:600}' +
    '.evA-home{margin:0 0 .5rem;padding:0 0 .5rem;border-bottom:1px solid var(--line);font-size:.9375rem}.evA-home b{margin-right:.35rem}');
  if (view === 'team' || view === 'team-week') {
    var day = W.days[3], c = document.querySelector('.tm-date-controls');
    var lines = day[3].map(function (e) { return '<li><b>' + W.when(e) + '</b><span>' + e[1] + ' · ' + e[2] + '</span><button type="button" class="p-link">Hide</button></li>'; }).join('');
    W.slot(W.el('<section class="evA" aria-label="At the hotel today"><h3>At the hotel today</h3><ul>' + lines + '</ul><p class="hint">' + W.read + '</p></section>'));
    document.querySelectorAll('.tm-daypick').forEach(function (b, i) {
      var d = W.days[i]; if (!d) return;
      var w = d[3].filter(function (e) { return e[1] === 'Pub night'; }).map(function (e) { return e[3] === 'Live music' ? 'Live ' + e[0] : e[3] + ' ' + e[0]; })[0] || (d[3].length ? 'Special' : '');
      if (w) b.insertAdjacentElement('beforeend', W.el('<small class="evA-w">' + w + '</small>'));
    });
    var work = document.querySelector('.tm-batch');
    if (work) W.after(work, W.el('<details class="tm-batch"><summary>1 hidden event (The Pass loyalty app)</summary><p class="hint">Show it again</p></details>'));
  }
  if (view === 'home') {
    var h = document.querySelector('#hm-with-body');
    h.insertAdjacentElement('afterbegin', W.el('<p class="evA-home"><b>Today</b>Food special · Parmi Thursdays</p>'));
  }
})(window.EV_VIEW);
