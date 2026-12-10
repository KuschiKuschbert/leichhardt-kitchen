/* Design B, "The week at the hotel": one fold above the team, closed it says how many events and the next one-off;
   open it lists Mon to Sun (one-offs bold). The same closed fold at every width. Tapping an event
   opens a sheet (a new pop-up: the head chef's OK) with its kind, what it means for the kitchen, Hide this week or every
   week, and Change time. Cooks get a Tonight row in Your day, beside their break. */
(function (view) {
  var W = window.EVW;
  W.css('.evB{margin:.5rem 0}.evB summary{min-height:44px;display:flex;align-items:center;font-weight:600;text-decoration:underline;cursor:pointer}.evB summary small{font-weight:400;text-decoration:none;color:var(--muted);margin-left:.4rem}' +
    '.evB ol{list-style:none;margin:0;padding:0}.evB li{display:grid;grid-template-columns:3rem 1fr;gap:.25rem .5rem;padding:.35rem 0;border-bottom:1px solid var(--line)}.evB li>b{color:var(--muted);font-size:.8125rem}' +
    '.evB li button{display:block;width:100%;min-height:44px;text-align:left;background:none;border:0;padding:.2rem 0;font:inherit;color:var(--ink)}.evB li button i{font-style:normal;color:var(--muted);margin-left:.35rem}.evB .one{font-weight:700}' +
    '.evB-card{border:1px solid var(--line);border-radius:var(--radius);background:var(--paper);padding:.5rem .85rem;margin-bottom:.75rem}' +
    '.evB-sheet{position:fixed;left:0;right:0;bottom:0;z-index:50;background:var(--paper);border-radius:16px 16px 0 0;box-shadow:var(--lift-float);padding:1rem 1rem 1.25rem;max-width:560px;margin:0 auto}' +
    '.evB-sheet h3{margin:.2rem 0}.evB-sheet .chips{display:flex;flex-wrap:wrap;gap:.4rem;margin:.5rem 0}.evB-sheet .chip[aria-pressed=true]{background:var(--ink);color:var(--paper)}.evB-sheet .row{display:flex;gap:.5rem;flex-wrap:wrap;margin-top:.6rem}' +
    '.evB-dim{position:fixed;inset:0;background:rgba(0,0,0,.35);z-index:49}');
  function list() {
    return '<ol>' + W.days.map(function (d) {
      return '<li><b>' + d[1] + ' ' + d[2] + '</b><div>' + (d[3].length ? d[3].map(function (e) { return '<button type="button">' + (e[0] ? e[0] + ' · ' : '') + e[2] + '<i>' + e[3] + '</i></button>'; }).join('') : '<span class="hint">Nothing at the hotel</span>') + '</div></li>';
    }).join('') + '<li><b>Sun 20</b><div><button type="button" class="one">' + W.oneoff[2] + ' ' + W.oneoff[3] + ' · ' + W.oneoff[4] + '<i>' + W.oneoff[5] + '</i></button></div></li></ol><p class="hint">' + W.read + ' 1 hidden.</p>';
  }
  if (view === 'team' || view === 'team-week' || view === 'sheet') {
    var sum = '<summary>At the hotel this week<small>7 events · one-off Sun 20</small></summary>';
    /* Under the date line (after the week strip when it is open). A section screen has no free side column beside the
       team, so the fold stays closed there too: the same flow at every width. */
    W.slot(W.el('<details class="evB"' + (view !== 'team' ? ' open' : '') + '>' + sum + list() + '</details>'));
  }
  if (view === 'sheet') {
    document.body.appendChild(W.el('<div class="evB-dim"></div>'));
    document.body.appendChild(W.el('<section class="evB-sheet" role="dialog" aria-label="Leichhardt Live"><p class="hint">Fri 11 Dec · from the hotel\'s website</p><h3>Leichhardt Live</h3><p>21:00 to late · Pub night</p>' +
      '<p class="hint" style="margin-bottom:0">Kind of event</p><div class="chips">' + ['Live music', 'Concert', 'Comedy', 'Bingo', 'Trivia', 'Sport', 'Family event', 'Food special'].map(function (k) { return '<button type="button" class="chip" aria-pressed="' + (k === 'Live music') + '">' + k + '</button>'; }).join('') + '</div>' +
      '<div class="row"><button type="button" class="btn">Change time</button><button type="button" class="btn">Hide this week</button><button type="button" class="btn">Hide every week</button></div><div class="row"><button type="button" class="btn dark">Done</button></div></section>'));
  }
  if (view === 'home') {
    document.querySelector('#hm-day .hm-rows').insertAdjacentElement('beforeend', W.el('<li><span class="hm-a hm-day-row" style="cursor:default"><span class="hm-i" aria-hidden="true">★</span><span class="hm-w"><b class="hm-t">At the hotel today</b><small class="hm-s">Food special · Parmi Thursdays</small></span><b class="hm-day-value" style="font-size:1.1rem">All day</b></span></li>'));
  }
})(window.EV_VIEW);
