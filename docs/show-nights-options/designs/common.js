/* Shared synthetic season for the show nights designs (preview only, never the live book; docs/show-nights-options/brief.md).
   Made-up shows and acts in the shape of the hotel's ticket listing as read on 17 Dec 2026: 10 shows over 8 months, one
   with two sessions, one cancelled by the listing's own flag. Today comes from the study (window.SN_TODAY). The usual
   week is the hotel's weekly What's On, as the live card shows it. */
(function () {
  var T = window.SN_TODAY;
  var p = function (d) { var a = d.split('-'); return new Date(Date.UTC(+a[0], +a[1] - 1, +a[2], 12)); };
  var ymd = function (dt) { return dt.toISOString().slice(0, 10); };
  var add = function (d, n) { var x = p(d); x.setUTCDate(x.getUTCDate() + n); return ymd(x); };
  var WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MO = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var WEEK = { 2: [['18:30', 'Honky Tonk Trivia Tuesday', 'Trivia'], ['', 'Steak Special Tuesdays', 'Food special']], 3: [['', 'Wild Wing Wednesdays', 'Food special']],
    4: [['', 'Parmi Thursdays', 'Food special']], 5: [['21:00', 'Leichhardt Live', 'Live music']], 6: [['21:00', 'Leichhardt Live', 'Live music'], ['', 'Beer Garden Sessions', 'Live music']],
    0: [['', "Rockin' Sunday Brisket Roast", 'Food special']] };
  // ticketed shows: d day, t time (t2 a second show that night), n name, a act line, k kind, g genre (two words at most), x Cancelled
  var SHOWS = [
    { d: T, t: '19:30', n: 'Solo Singer - The Songbook: Unplugged', a: 'with A Guest (Old Band)', k: 'Concert', g: 'Acoustic, rock' },
    { d: add(T, 4), t: '21:00', n: 'Summer Party', a: 'with DJ Example and special guests', k: 'Live music', g: 'Pop, DJ' },
    { d: add(T, 14), t: '21:00', n: 'No Strings: NYE Party', a: '', k: 'Live music', g: 'Pop, rock' },
    { d: '2027-01-28', t: '20:00', n: 'Rapper Example - Summer Tour', a: 'with special guest A Support', k: 'Concert', g: 'Hip hop, rap' },
    { d: '2027-02-18', t: '19:00', n: 'Example Tribute Show', a: '', k: 'Concert', g: 'Tribute, rock' },
    { d: '2027-03-14', t: '19:30', n: 'THE EXAMPLE BAND', a: '', k: 'Concert', g: 'Indie, rock' },
    { d: '2027-04-21', t: '19:00', n: 'Reggae Example - Regional Tour', a: 'with special guests A Pie', k: 'Concert', g: 'Reggae, indie', x: 'Cancelled' },
    { d: '2027-05-13', t: '19:30', n: 'A Comic: Now We Are Talking', a: '', k: 'Comedy', g: '' },
    { d: '2027-06-09', t: '18:00', t2: '20:00', n: 'Another Comic - Show and Tell', a: '', k: 'Comedy', g: '' },
    { d: '2027-06-25', t: '18:30', n: 'A Third Comic - I Stand Corrected', a: '', k: 'Comedy', g: '' },
    { d: '2027-08-27', t: '19:00', n: 'A Fourth Comic - Full Circle', a: '', k: 'Comedy', g: '' }];
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var SN = window.SN = {
    today: T, shows: SHOWS, add: add, esc: esc, MONTH: MONTH,
    wd: function (d) { return WD[p(d).getUTCDay()]; },
    // the day label: Today, "Fri 18" inside 14 days, "Thu 28 Jan" beyond (the month on every far date, round 1)
    day: function (d, full) { if (d === T) return 'Today'; var x = p(d); return WD[x.getUTCDay()] + ' ' + x.getUTCDate() + (full || d > add(T, 13) ? ' ' + MO[x.getUTCMonth()] : ''); },
    month: function (d) { var x = p(d); return MONTH[x.getUTCMonth()] + (x.getUTCFullYear() !== p(T).getUTCFullYear() ? ' ' + x.getUTCFullYear() : ''); },
    // one day's events: the weekly ones and that day's shows, a show's two sessions on one line
    on: function (d) {
      var l = (WEEK[p(d).getUTCDay()] || []).map(function (w) { return { d: d, t: w[0], n: w[1], k: w[2], one: false }; });
      SHOWS.forEach(function (s) { if (s.d === d) l.push(Object.assign({ one: true }, s)); });
      return l.sort(function (a, b) { return (a.t || '99') < (b.t || '99') ? -1 : 1; });
    },
    ahead: function () { return SHOWS.filter(function (s) { return s.d > add(T, 13); }); },
    when: function (x) { return x.t + (x.t2 ? ' and ' + x.t2 : ''); },
    // the grey line: kind, then genre (round 1: its own field, two words), one-off, Cancelled in words
    sub: function (x, o) { o = o || {}; return [x.x ? '' : x.k, o.noGenre ? '' : x.g, x.one && !o.noOne ? 'one-off' : ''].filter(Boolean).join(' \u00b7 '); },
    // a row in the live card's own markup (js/functions.js evRows()), so the preview keeps its look
    row: function (x, label, o) {
      o = o || {};
      var sub = SN.sub(x, o), t = o.noTime ? '' : (x.t2 ? x.t + '<br>' + x.t2 : x.t);
      return '<li class="' + (x.one ? 'ev-one' : '') + (x.x ? ' sn-x' : '') + '"><span class="ev-d">' + esc(label || '') + '</span><b class="ev-t">' + t + '</b><span class="ev-w">' +
        (x.x ? '<b class="sn-xw">' + esc(x.x) + ':</b> ' : '') + '<span class="ev-n">' + esc(x.n) + '</span> ' + (x.a ? '<span class="ev-a">' + esc(x.a) + '</span> ' : '') + (sub ? '<i>' + esc(sub) + '</i>' : '') + '</span></li>';
    },
    rows: function (days) { var out = []; days.forEach(function (d) { SN.on(d).forEach(function (x, i) { out.push(SN.row(x, i ? '' : SN.day(d))); }); }); return out; },
    week: function (n) { var l = []; for (var i = n * 7; i < n * 7 + 7; i++) l.push(add(T, i)); return l; },
    css: function (s) { var st = document.createElement('style'); st.textContent = s; document.head.appendChild(st); }
  };
  // the card in the live card's own frame (js/functions.js evHTML()): a phone with a function today gets the closed line
  SN.short = function () { return !!document.querySelector('.ev-card.ev-short'); };
  SN.closed = function () {
    var l = SN.on(T), x = l.filter(function (e) { return e.one; })[0] || l[0];
    return x ? 'Today: ' + (x.x ? x.x + ': ' : '') + (x.t ? x.t + ' ' : '') + x.n + (l.length > 1 ? ' +' + (l.length - 1) : '') : '';
  };
  SN.card = function (inner) {
    var card = document.querySelector('.ev-card'); if (!card) return;
    var src = 'From the hotel\'s website, read each night.', html;
    if (SN.short()) html = '<section class="ev-card ev-short" aria-label="Events at the hotel"><details id="ev-all"><summary class="tm-fold"><b>Events at the hotel</b><span>' + esc(SN.closed()) + '</span></summary>' +
      '<p class="ev-not">Not functions: nothing to prep or send</p><p class="ev-src">' + src + '</p>' + inner + '</details></section>';
    else html = '<section class="ev-card" aria-label="Events at the hotel"><h3 class="fn-h fn-sec-h ev-h">Events at the hotel <span class="fn-sec-d ev-not">Not functions: nothing to prep or send</span><span class="fn-sec-fresh ev-src">' + src + '</span></h3>' + inner + '</section>';
    var t = document.createElement('template'); t.innerHTML = html; card.replaceWith(t.content.firstElementChild);
  };
  SN.wide = function () { return window.matchMedia('(min-width: 1100px)').matches; };
  SN.list = function (r) { return '<ul>' + r.join('') + '</ul>'; };
  // shared look for the new pieces: tokens only, words before colour
  SN.css('.ev-card li.sn-x .ev-n, .ev-card li.sn-x .ev-a { text-decoration: line-through; text-decoration-thickness: 1px; color: var(--muted); }' +
    '.sn-xw { font-weight: 700; color: var(--ink, inherit); }' +
    '.ev-card .sn-season li { grid-template-columns: 5.6rem 2.7rem minmax(0, 1fr); }' +
    '@media (min-width: 600px) { .ev-card .sn-season li { grid-template-columns: 6rem 2.8rem minmax(0, 1fr); } }' +
    '.sn-mh { margin: 0.55rem 0 0.1rem; font: 700 0.75rem var(--display); letter-spacing: 0.12em; text-transform: uppercase; color: var(--muted); }');
})();
