/* The owner's choice (13 Dec 2026): F2, with front of house seeing the events, 14 days by default, the page called
   Functions and events, and the events in one card across the top, clearly labelled, so they are never taken for
   functions. This preview: the page heading renamed; one Events card under it with this week's events listed and next
   week's behind a fold (open side by side on a wide screen); no lines inside the function days. window.EV_F as F2. */
(function (F) {
  var st = document.createElement('style');
  st.textContent = '.evC{margin:.6rem 0 1rem;padding:.7rem .9rem .5rem;border:1.5px dashed var(--line-strong, #9a9182);border-radius:14px;background:var(--surface-paper)}' +
    '.evC-h{display:flex;flex-wrap:wrap;align-items:baseline;gap:.2rem .6rem;margin:0}.evC-h b{font:700 1.25rem var(--display)}.evC-h span{color:var(--muted);font-size:.8125rem}' +
    '.evC-not{margin:.1rem 0 .5rem;color:var(--muted);font-size:.8125rem}.evC-wk h4{margin:.5rem 0 .15rem;font:700 .75rem var(--display);letter-spacing:.12em;text-transform:uppercase;color:var(--small-ink)}' +
    '.evC ul{list-style:none;margin:0;padding:0}.evC li{display:grid;grid-template-columns:4.2rem 4.2rem 1fr;column-gap:.45rem;align-items:baseline;padding:.2rem 0;border-top:1px solid var(--line)}' +
    '.evC li .d{font-weight:600}.evC li b{font-variant-numeric:tabular-nums}.evC li .nm{overflow-wrap:anywhere}.evC li i{font-style:normal;color:var(--muted);font-size:.8125rem;margin-left:.35rem}' +
    '.evC li.one .nm,.evC li.one b{font-weight:700}.evC li.one .t{grid-column:2/4}.evC li.one .w{grid-column:2/4}' +
    '.evC details summary{min-height:44px;display:flex;align-items:center;font-weight:600;cursor:pointer}.evC details summary small{font-weight:400;color:var(--muted);margin-left:.4rem}' +
    '.evC-old{margin:.2rem 0 .4rem;padding:.4rem .6rem;border-left:3px solid var(--warn-edge, #b7791f)}' +
    '@media (min-width:1100px){.evC-cols{display:grid;grid-template-columns:1fr 1fr;gap:0 1.6rem}.evC details>summary{display:none}.evC details{display:block}}';
  document.head.appendChild(st);
  function short(name) { return name.replace(/^(\w{3}) (\d+) \w+$/, '$1 $2'); }
  function rows(days) {
    var out = [];
    days.forEach(function (x) { x.ev.forEach(function (e, i) {
      var t = e[0] || 'All day', w = '<span class="w"><span class="nm">' + e[1] + '</span><i>' + (e[2] || 'Kind to come') + (e[3] ? ' · one‑off' : '') + '</i></span>';
      out.push('<li' + (e[3] ? ' class="one"' : '') + '><span class="d">' + (i ? '' : short(x.name)) + '</span>' + (e[3] ? '<b class="t">' + t + '</b><span></span>' + w : (e[0] ? '<b>' + t + '</b>' : '<span>' + t + '</span>') + w) + '</li>');
    }); });
    return out.length ? '<ul>' + out.join('') + '</ul>' : '<p class="hint">Nothing on at the hotel.</p>';
  }
  var all = [{ d: 'today', name: F.todayName, ev: F.today }].concat(F.days), wk1 = all.slice(0, 7), wk2 = all.slice(7, 14);
  var n2 = wk2.reduce(function (s, x) { return s + x.ev.length; }, 0);
  var card = '<section class="evC" aria-label="Events at the hotel"><p class="evC-h"><b>Events at the hotel</b><span>the next 14 days</span></p>' +
    '<p class="evC-not">From the hotel\'s website. Not functions: nothing to prep or send.</p>' +
    (F.failed ? '<p class="evC-old">Couldn\'t read the hotel\'s website last night. This is what it said on ' + F.failed + '.</p>' : '') +
    '<div class="evC-cols"><div class="evC-wk"><h4>This week</h4>' + rows(wk1) + '</div>' +
    '<div class="evC-wk"><details' + (innerWidth >= 1100 ? ' open' : '') + '><summary>Next week<small>' + n2 + ' events</small></summary><h4>Next week</h4>' + rows(wk2) + '</details></div></div></section>';
  var h = document.querySelector('.fn-list-page > h2'); if (h) h.textContent = 'Functions and events';
  var hint = document.querySelector('.fn-list-page > .hint'); if (hint) hint.textContent = 'Confirmed functions and their platters, and what is on at the hotel.';
  (hint || h).insertAdjacentElement('afterend', (function () { var t = document.createElement('template'); t.innerHTML = card; return t.content.firstElementChild; })());
})(window.EV_F);
