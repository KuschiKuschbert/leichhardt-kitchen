/* Design C, "Plan them in the week" (removes the most: the season lives where the roster is planned; frame placement c).
   Functions and events keeps its 14 days, with the genre in the grey line and Cancelled in words, and one quiet line at
   the card's foot: the next show past the two weeks and how many follow. The season itself is on Today's team's week:
   its existing ‹ › arrows go to any week the hotel lists shows for; a show day's word in the strip says "Show 20:00"
   ("Cancelled" for a cancelled one), and under the strip one line per show that week, with its act and genre. The
   preview draws the week of Thu 28 Jan, as reached by the › arrow; nothing else on Today's team moves. */
window.SN_DRAW = function (view) {
  var SN = window.SN, ahead = SN.ahead();
  if (!/^team/.test(view)) {
    var r1 = SN.rows(SN.week(0)), r2 = SN.rows(SN.week(1)), nx = ahead[0];
    var foot = '<p class="sn-next">Next show after these two weeks: <b>' + SN.esc(SN.day(nx.d, true)) + ', ' + SN.esc(nx.n) + '</b>. ' + (ahead.length - 1) + ' more to ' + SN.esc(SN.day(ahead[ahead.length - 1].d, true).replace(/^\w+ /, '')) + ', on Today\'s team\'s week.</p>';
    SN.card('<div class="ev-cols"><div class="ev-wk"><h4 class="ev-wl">This week</h4>' + SN.list(r1) + '</div>' +
      '<div class="ev-wk"><details id="ev-next"' + (SN.wide() ? ' open' : '') + '><summary class="tm-fold">Next week<small>' + r2.length + ' events</small></summary><h4 class="ev-wl">Next week</h4>' + SN.list(r2) + '</details></div></div>' + foot);
    SN.css('.sn-next { margin: 0.45rem 0 0; color: var(--muted); font-size: 0.875rem; } .sn-next b { color: var(--ink, inherit); font-weight: 600; }');
    return;
  }
  // Today's team, the week of the Rapper Example show (28 Jan), as the › arrow reaches it
  var target = ahead.filter(function (x) { return x.d >= '2027-01-25'; })[0], start = '2027-01-25';
  var bar = document.querySelector('.tm-weekbar span'); if (bar) bar.textContent = '25 Jan to 31 Jan';
  var cells = document.querySelectorAll('.tm-daypick');
  cells.forEach(function (c, i) {
    var d = SN.add(start, i), shows = SN.shows.filter(function (s) { return s.d === d; });
    c.classList.remove('is-today'); c.setAttribute('aria-pressed', String(d === target.d));
    c.querySelector('b').textContent = String(+d.slice(8));
    var w = c.querySelector('.tm-ev'), word = shows.length ? (shows[0].x ? 'Cancelled' : 'Show ' + shows[0].t) : (SN.on(d)[0] ? (SN.on(d)[0].k === 'Live music' ? 'Live' : SN.on(d)[0].k === 'Food special' ? 'Special' : SN.on(d)[0].k) + (SN.on(d)[0].t ? ' ' + SN.on(d)[0].t : '') : '');
    if (!w && word) { w = document.createElement('small'); w.className = 'tm-ev'; c.appendChild(w); }
    if (w) { w.textContent = word; if (!word) w.remove(); }
  });
  var wk = []; for (var i = 0; i < 7; i++) wk.push(SN.add(start, i));
  var lines = SN.shows.filter(function (s) { return wk.indexOf(s.d) >= 0; }).map(function (s) {
    return '<li><b>' + SN.esc(SN.day(s.d, true)) + ' ' + SN.esc(SN.when(s)) + '</b> ' + (s.x ? '<b>Cancelled:</b> ' : '') + '<span>' + SN.esc(s.n) + '</span>' + (s.a ? ' ' + SN.esc(s.a) : '') + ' <i>' + SN.esc(SN.sub(s, { noOne: true })) + '</i></li>';
  });
  var nav = document.querySelector('.tm-weeknav');
  if (nav && lines.length) nav.insertAdjacentHTML('beforeend', '<div class="sn-weekshows"><h4 class="ev-wl">Shows at the hotel this week</h4><ul>' + lines.join('') + '</ul></div>');
  SN.css('.sn-weekshows { margin: 0.5rem 0 0.2rem; text-align: left; } .sn-weekshows ul { list-style: none; margin: 0; padding: 0; } .sn-weekshows li { padding: 0.2rem 0; border-top: 1px solid var(--line); font-size: 0.9375rem; }' +
    '.sn-weekshows i { font-style: normal; color: var(--muted); font-size: 0.8125rem; }');
};
