// Design C, "The ping takes the top of the screen" (removes the most friction, the loudest). Same live read and
// narrow rule as B, turned on per screen from an admin page that lists the kitchen screens. While a ping for everyone
// is on and the screen is locked, a charcoal band across the top shows it in words big enough to read from the bench,
// with the ping sound once, and "I'll do it" signs the cook in to take it: their Got it is recorded and the band says
// who has it, on this screen, for the rest of its 30 minutes. Nothing shows when there is nothing on; a failed check
// says so. A ping nobody took goes to the next person in, in the existing pings sheet.
const BAND = (text, extra) => '<section class="pvc" aria-labelledby="pvc-h"><h3 class="pvc-h" id="pvc-h">Shift ping for everyone · 15:00</h3><p class="pvc-t">' + text + '</p>' +
  '<div class="pvc-row"><span class="pvc-m">From Sam. On this screen until 15:30.</span><button type="button" class="pvc-btn">I\'ll do it</button></div>' + (extra || '') + '</section>';
const GAMING = 'Gaming room snacks: 2 platters to the gaming room by 15:15';
module.exports = {
  css: `
.pvc { margin: 0 0 16px; padding: 16px 20px 14px; border-radius: var(--radius); background: var(--bar); color: var(--bar-text); }
.pvc-h { margin: 0; font: 700 0.875rem var(--display); letter-spacing: 0.12em; text-transform: uppercase; color: var(--bar-accent); }
.pvc-t { margin: 6px 0 10px; font: 700 1.5rem/1.25 var(--body); overflow-wrap: anywhere; }
.pvc-row { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px 16px; }
.pvc-m { font-size: 1rem; font-weight: 600; color: var(--edge); }
.pvc-btn { min-height: 48px; padding: 0 22px; border: 2px solid var(--bar-accent); border-radius: var(--r-act); background: var(--bar-accent); color: var(--bar); font: 700 1.0625rem var(--body); }
.pvc + .pvc, .pvc-two { margin-top: 0; }
.pvc-tag { display: inline-block; margin-right: 8px; padding: 1px 8px; border: 1.5px solid var(--bar-accent); border-radius: 6px; font: 700 0.75rem var(--body); letter-spacing: 0.06em; text-transform: uppercase; color: var(--bar-accent); vertical-align: middle; }
.pvc-bad { margin: 0 0 12px; font-size: 1rem; font-weight: 700; color: var(--bad-ink); }
@media (min-width: 700px) { .pvc-t { font-size: 1.875rem; } }
@media (min-width: 1400px) { .pvc { padding: 22px 28px 18px; } .pvc-t { font-size: 2.75rem; } .pvc-h { font-size: 1.125rem; } .pvc-m { font-size: 1.25rem; } .pvc-btn { min-height: 56px; font-size: 1.25rem; } }
.pvc-chk { display: block; margin: 2px 0 0; font-size: 0.9375rem; font-weight: 500; color: var(--ink); }
.pvc-admin { max-width: 46rem; }
`,
  pin: () => ({ html: BAND(GAMING), where: { before: '.p-card' } }),
  who: () => ({ html: BAND('<span class="pvc-tag">Safety</span>Walk-in door sticks. Push it shut until the fridge tech comes.') + BAND(GAMING), where: { before: '.p-card' } }),
  home: () => ({ html: BAND(GAMING), where: { before: '.wall-h' } }),
  // nothing on now: the lock screen is as it is today (no line)
  quiet: null,
  fail: () => ({ html: '<p class="pvc-bad">Could not check pings since 14:58. Sign in to see them.</p>', where: { before: '.p-card' } }),
  // a ping nobody took: the next person in gets the existing sheet, once
  missed: () => ({
    html: '<div class="nt-wrap"><div class="nt-bg"></div><section class="nt nt-board" role="dialog" aria-modal="true" aria-labelledby="nt-h"><div class="nt-grip" aria-hidden="true"></div><div class="nt-in">' +
      '<header class="nt-head"><span class="nt-eb">Bo</span><h2 class="nt-h" id="nt-h">Nobody took this ping</h2><span class="nt-date">Tuesday 1 December</span></header>' +
      '<div class="nt-body"><ul class="nt-list"><li class="nt-i t-none is-new"><span class="nt-dot" aria-hidden="true"></span><div class="nt-w"><p>Gaming room snacks: 2 platters to the gaming room by 15:15</p><span class="nt-meta"><span class="nt-tag">Missed</span> For everyone · from Sam</span><span class="pvc-chk">On the pass tablet from 15:00 to 15:30. Nobody said I\'ll do it. Check it is still needed.</span></div><time class="nt-at">15:00</time></li></ul></div>' +
      '<footer class="nt-foot"><button type="button" class="nt-got">Got it</button><button type="button" class="nt-later">Close</button></footer></div></section></div>',
    where: 'body', cls: 'note-open'
  }),
  // the head chef's own admin page for the kitchen screens (shown here in Settings' place, at 1280)
  setting: () => ({
    html: '<section class="set-block pvc-admin"><span class="label">Kitchen screens</span><span class="hint">Shared screens that show pings for everyone while locked. Turn one on from that screen, signed in as head chef. Turn any of them off here.</span>' +
      '<div class="st-row"><span class="st-btn"><span class="st-l">Pass tablet</span><span class="st-v"><span>On, set 1 Dec 14:20</span></span></span><button type="button" class="btn">Turn off</button></div>' +
      '<div class="st-row"><span class="st-btn"><span class="st-l">Grill screen</span><span class="st-v"><span>On, set 1 Dec 14:31</span></span></span><button type="button" class="btn">Turn off</button></div></section>',
    where: { afterText: 'How this device is used' }
  })
};
