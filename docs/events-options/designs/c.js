/* Design C, "Only what is different": the weekly repeats every chef knows fold into one line under the date ("Usual
   this week: ..."), and only one-off events get a line of their own, on their day, with their kind set right there
   (a row of words that opens inline) and "Not kitchen work" for that date. The week picker marks only one-off days.
   Cooks see nothing on a usual day; on a one-off day, one line at the top of On with you. */
(function (view) {
  var W = window.EVW, oneoffDay = view === 'team-oneoff' || view === 'home-oneoff';
  W.css('.evC-usual{margin:.35rem 0 .5rem}.evC-usual .p-link{margin-left:.35rem}.evC-one{margin:.5rem 0;padding:.6rem 0;border-top:1px solid var(--line);border-bottom:1px solid var(--line)}.evC-one p{margin:.1rem 0}' +
    '.evC-one .kind{display:flex;flex-wrap:wrap;gap:.4rem;margin:.4rem 0}.evC-one .chip[aria-pressed=true]{background:var(--ink);color:var(--paper)}.tm-daypick small.evC-w{display:block;font-size:.6875rem;font-weight:700}' +
    '.evC-home{margin:0 0 .5rem;padding:0 0 .5rem;border-bottom:1px solid var(--line);font-size:.9375rem}');
  if (view === 'team' || view === 'team-week' || view === 'team-oneoff') {
    var c = document.querySelector('.tm-date-controls');
    if (oneoffDay) { var ch = c.querySelector('[data-p="tm-date-toggle"]'); if (ch) ch.firstChild.textContent = 'Sunday 20 December '; }
    var html = '<p class="hint evC-usual">Usual this week: Steak and Trivia Tue, Wings Wed, Parmi Thu, Live Fri and Sat, Roast Sun.<button type="button" class="p-link">See them</button></p>';
    if (oneoffDay) html += '<section class="evC-one" aria-label="One-off at the hotel"><p><b>08:00 to 10:00 · One-off · Breakfast with Santa</b></p><p class="hint">From the hotel\'s website. Kind: Family event</p>' +
      '<div class="kind"><button type="button" class="p-link">Change kind</button><button type="button" class="p-link">Not kitchen work</button></div></section>';
    else html += '<p class="hint">No one-off at the hotel today. Next: Sun 20 Dec, Breakfast with Santa.</p>';
    W.slot(W.el('<div>' + html + '</div>'));
  }
  if (view === 'home-oneoff') document.querySelector('#hm-with-body').insertAdjacentElement('afterbegin', W.el('<p class="evC-home"><b>Today 08:00 to 10:00</b> One-off at the hotel · Breakfast with Santa</p>'));
})(window.EV_VIEW);
