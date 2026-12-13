/* Design F, the owner's idea (13 Dec 2026): the hotel's events read-only on Functions (#/fn), beside the functions, for
   the next 7 days or the next 14 with the page's own button. A quiet "At the hotel" line under each day's heading; a day
   with events and no function gets a short row of its own, in date order; a one-off's time is bold. No Change, no Hide,
   nothing to save. window.EV_F = { today: [events], days: [{ d, name, ev: [[time, name, kind, oneoff]] }] } comes from
   fnstudy.cjs. The week strip words on Today's team (design M, previews/m/team-week-390.png) go with it. */
(function (F) {
  var st = document.createElement('style');
  st.textContent = '.evF-w{margin:.15rem 0 .55rem}.evF-w .lab{margin:0;color:var(--muted);font-size:.8125rem}.evF{list-style:none;margin:0;padding:0}' +
    '.evF li{display:grid;grid-template-columns:4.4rem 1fr;column-gap:.5rem;align-items:baseline;padding:.12rem 0;color:var(--ink)}.evF b{font-variant-numeric:tabular-nums}' +
    '.evF .nm{overflow-wrap:anywhere}.evF i{font-style:normal;color:var(--muted);font-size:.8125rem;margin-left:.35rem;white-space:nowrap}' +
    '.evF .one{grid-template-columns:1fr}.evF .one b,.evF .one .nm{font-weight:700}' +
    '.evF-only{display:grid;grid-template-columns:5.8rem 1fr;gap:0 .5rem;align-items:baseline;padding:.45rem 0;border-bottom:1px solid var(--line)}' +
    '.evF-only h4{margin:0;font:700 1rem var(--display)}.evF-only .evF-w{margin:0}.evF-only .lab{display:none}';
  document.head.appendChild(st);
  function lines(ev) {
    return '<div class="evF-w"><p class="lab">At the hotel</p><ul class="evF" aria-label="At the hotel">' + ev.map(function (e) {
      return '<li' + (e[3] ? ' class="one"' : '') + '>' + (e[0] ? '<b>' + e[0] + '</b>' : '<span>All day</span>') +
        '<span><span class="nm">' + e[1] + '</span><i>' + e[2] + (e[3] ? ' \u00b7 one\u2011off' : '') + '</i></span></li>';
    }).join('') + '</ul></div>';
  }
  function el(h) { var t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstElementChild; }
  var secs = document.querySelectorAll('.fn-list-page .fn-sec'), todaySec = secs[0], up = secs[1];
  if (todaySec && F.today.length) (todaySec.querySelector('.fn-sec-acts') || todaySec.querySelector('.fn-sec-h')).insertAdjacentElement('afterend', el(lines(F.today, true)));
  if (!up) return;
  var byName = {}; F.days.forEach(function (x) { byName[x.name] = x.d; });
  [].forEach.call(up.querySelectorAll('.fn-day'), function (b) { var h = b.querySelector('h4'); if (h) b.setAttribute('data-evd', byName[h.textContent.trim()] || ''); });
  var tail = up.querySelector('.fn-quiet') || up.querySelector('.btn-row'), quiet = 0;
  F.days.forEach(function (x) {
    var box = [].filter.call(up.querySelectorAll('.fn-day'), function (b) { var h = b.querySelector('h4'); return h && h.textContent.trim() === x.name; })[0];
    if (box) { if (x.ev.length) box.querySelector('.fn-day-h').insertAdjacentElement('afterend', el(lines(x.ev, true))); return; }
    if (!x.ev.length) { quiet++; return; }
    // a day with events only: a short row, before the next later function day, or at the end
    var next = [].filter.call(up.querySelectorAll('.fn-day'), function (b) { return b.getAttribute('data-evd') > x.d; })[0];
    var row = el('<div class="evF-only" data-evd="' + x.d + '"><h4>' + x.name + '</h4>' + lines(x.ev, false) + '</div>');
    (next || tail).insertAdjacentElement('beforebegin', row);
  });
  var q = up.querySelector('.fn-quiet');
  if (q) { if (quiet) q.textContent = 'Nothing booked and nothing on at the hotel on the other ' + quiet + ' day' + (quiet > 1 ? 's' : '') + '.'; else q.remove(); }
  var hint = document.querySelector('.fn-list-page > .hint');
  if (hint) hint.textContent = 'Confirmed functions and their platters, and what is on at the hotel (from its website, read 03:00 today).';
})(window.EV_F);
