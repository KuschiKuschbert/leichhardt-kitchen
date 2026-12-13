/* Shared synthetic week for the three event designs (preview only, never the live book). The week of Mon 7 to Sun 13
   Dec 2026, from the hotel's What's On as read on 10 Dec 2026; today is Thursday 10 December at 14:00. */
window.EVW = {
  days: [
    ['2026-12-07', 'Mon', 7, []],
    ['2026-12-08', 'Tue', 8, [['', 'Food special', 'Steak Special Tuesdays', 'Food special'], ['18:30', 'Pub night', 'Honky Tonk Trivia Tuesday', 'Trivia']]],
    ['2026-12-09', 'Wed', 9, [['', 'Food special', 'Wild Wing Wednesdays', 'Food special']]],
    ['2026-12-10', 'Thu', 10, [['', 'Food special', 'Parmi Thursdays', 'Food special']]],
    ['2026-12-11', 'Fri', 11, [['21:00', 'Pub night', 'Leichhardt Live', 'Live music']]],
    ['2026-12-12', 'Sat', 12, [['21:00', 'Pub night', 'Leichhardt Live', 'Live music']]],
    ['2026-12-13', 'Sun', 13, [['', 'Food special', "Rockin' Sunday Brisket Roast", 'Food special']]]],
  oneoff: ['2026-12-20', 'Sun 20 Dec', '08:00 to 10:00', 'One-off', 'Breakfast with Santa', 'Family event'],
  hidden: ['The Pass loyalty app'],
  read: 'From the hotel\'s What\'s On, read 03:00 today.',
  el: function (html) { var t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; },
  css: function (s) { var st = document.createElement('style'); st.textContent = s; document.head.appendChild(st); },
  when: function (e) { return e[0] || 'All day'; },
  /* Today's team is one named grid ('head' 'date' 'week' 'notice' 'toolbar' ...), so a new piece needs a named place
     or the grid puts it first. A build adds an 'events' row after 'week'; the preview borrows 'notice', the row the
     future-day note uses, and keeps that note in it. */
  slot: function (el) {
    var s = document.querySelector('.ev-slot');
    if (!s) {
      s = window.EVW.el('<div class="ev-slot" style="grid-area:notice;margin:0 .85rem;min-width:0"></div>');
      var note = document.querySelector('.tm-future-note'); if (note) { note.style.margin = '.35rem 0'; s.appendChild(note); }
      document.querySelector('.tm-nbook').appendChild(s);
    }
    s.appendChild(el); return el;
  },
  /* Keep a piece right after a part of the grid: both share that part's row. */
  after: function (target, el) {
    var row = getComputedStyle(target).gridRowStart, w = window.EVW.el('<div style="min-width:0"></div>');
    w.style.gridArea = row; target.replaceWith(w); w.appendChild(target); w.appendChild(el); return el;
  }
};
