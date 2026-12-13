/* Design F repaired (the seven reviewers, 13 Dec 2026): F's read-only lines on Functions, with
   - "At the hotel" on every group, a function day's and an events-only day's alike, so a gig never reads as a booking;
   - the same two-column line everywhere (time, then the name with its kind), so no name is squeezed on a phone;
   - a day's hotel lines below its functions, so today's first function card stays where it is;
   - "Kind to come" when the nightly read's word list has no match, never a guess;
   - the read time said only when the list is old or the read failed (EV_F.failed draws that state);
   - the page's intro line unchanged.
   window.EV_F = { today, days: [{ d, name, ev }], failed } from fnstudy.cjs. */
(function (F) {
  var st = document.createElement('style');
  st.textContent = '.evF-w{margin:.35rem 0 .55rem;padding-top:.35rem;border-top:1px solid var(--line)}.evF-w .lab{margin:0 0 .1rem;color:var(--muted);font-size:.8125rem;font-weight:600}' +
    '.evF{list-style:none;margin:0;padding:0}.evF li{display:grid;grid-template-columns:4.4rem 1fr;column-gap:.5rem;align-items:baseline;padding:.12rem 0;color:var(--ink)}' +
    '.evF b{font-variant-numeric:tabular-nums}.evF .nm{overflow-wrap:anywhere}.evF i{font-style:normal;color:var(--muted);font-size:.8125rem;margin-left:.35rem}' +
    '.evF .one{grid-template-columns:1fr}.evF .one b,.evF .one .nm{font-weight:700}' +
    '.evF-only{padding:.5rem 0 .2rem}.evF-only h4{margin:0;font:700 1.05rem var(--display)}.evF-only .evF-w{border-top:0;padding-top:0;margin-top:.1rem}' +
    '.evF-old{margin:.4rem 0 .2rem;padding:.45rem .6rem;border-left:3px solid var(--warn-edge, #b7791f);background:var(--surface-paper)}';
  document.head.appendChild(st);
  function lines(ev) {
    return '<div class="evF-w"><p class="lab">At the hotel</p><ul class="evF">' + ev.map(function (e) {
      return '<li' + (e[3] ? ' class="one"' : '') + '>' + (e[0] ? '<b>' + e[0] + '</b>' : '<span>All day</span>') +
        '<span><span class="nm">' + e[1] + '</span><i>' + (e[2] || 'Kind to come') + (e[3] ? ' · one‑off' : '') + '</i></span></li>';
    }).join('') + '</ul></div>';
  }
  function el(h) { var t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstElementChild; }
  var secs = document.querySelectorAll('.fn-list-page .fn-sec'), todaySec = secs[0], up = secs[1];
  if (todaySec && F.today.length) todaySec.appendChild(el(lines(F.today)));
  if (!up) return;
  if (F.failed) up.querySelector('.fn-sec-h').insertAdjacentElement('afterend', el('<p class="evF-old">Couldn\'t read the hotel\'s website last night. At the hotel shows what it said on ' + F.failed + '.</p>'));
  var byName = {}; F.days.forEach(function (x) { byName[x.name] = x.d; });
  [].forEach.call(up.querySelectorAll('.fn-day'), function (b) { var h = b.querySelector('h4'); if (h) b.setAttribute('data-evd', byName[h.textContent.trim()] || ''); });
  var tail = up.querySelector('.fn-quiet') || up.querySelector('.btn-row'), quiet = 0;
  F.days.forEach(function (x) {
    var box = [].filter.call(up.querySelectorAll('.fn-day'), function (b) { return b.getAttribute('data-evd') === x.d; })[0];
    if (box) { if (x.ev.length) box.appendChild(el(lines(x.ev))); return; }
    if (!x.ev.length) { quiet++; return; }
    var next = [].filter.call(up.querySelectorAll('.fn-day'), function (b) { return b.getAttribute('data-evd') > x.d; })[0];
    (next || tail).insertAdjacentElement('beforebegin', el('<div class="evF-only" data-evd="' + x.d + '"><h4>' + x.name + '</h4>' + lines(x.ev) + '</div>'));
  });
  var q = up.querySelector('.fn-quiet');
  if (q) { if (quiet) q.textContent = 'Nothing booked or on at the hotel on the other ' + quiet + ' day' + (quiet > 1 ? 's' : '') + '.'; else q.remove(); }
})(window.EV_F);
