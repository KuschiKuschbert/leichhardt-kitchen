# Night close on a station screen: fewer taps, no lock during the close (1 December 2026)

The head chef tested the guided pack down on the night of 1 December 2026, the first night after [Night close's new look](../night-close-look-options/brief.md): "it was not as stream lined as I thought it would be. Too many double taps and confirmations on who ticked what for the section, the night close is supposed to be on all the time not logged out when the night pack down is on. Let's audit and workshop that a bit."

Role-based analysis, not research with staff. Measured in the Implemented app at main `dbae9e17` on the click-test stand-in, with the live book's 85 open jobs and its close time (21:05), made-up people, Tuesday 1 December 2026 at 21:06. Tonight's live records were read once, read only, and are summarised here without names.

## The audit

One cook closing Grill (11 Pack down jobs and 1 Cleaning job), section screen 1920 x 1080 and phone 390 px alike:

| Case | Taps | Box | Checks | Record done | Who did this | Others | PIN | Steps | Marks |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| One cook | 55 | 12 | 18 | 7 | 12 | 0 | 0 | 4 | 2 |
| Two cooks, the second never signed in on this screen | 61 | 12 | 18 | 7 | 12 | 6 | 0 | 4 | 2 |
| One cook, one 10-minute lock | 60 | 12 | 18 | 7 | 12 | 0 | 5 | 4 | 2 |

- A job with checks (7 of Grill's 12): the box opens the job; each check (2 to 4), Record done, Who did this, the name: 5 to 7 taps. Most checks repeat the job's name.
- Who did this opened on every tick and listed one name: the cook who had just put in her PIN.
- A recorded job stayed open (method, checks, a Reason to reopen box, about 500 px each at 1920), pushing the next job down.
- The shared screen locked after 10 minutes untouched, during the close too, and showed only "Ann, enter your PIN": nothing of the close, even when 21:05 passed while locked. The same cook back: 5 taps. Another cook: 8 taps, landing on Home with the Your section today sheet, and the band "Pack down is ready when this entry is finished" (no entry was open).
- Prep stayed "Not started" with nothing to tap until tomorrow's night list was recognised (6 lines in one batch), so every walk ended "4 of 5 done" with no Finish.
- Checks ticked but not recorded showed the step as "Not sent" (nothing had been sent).

Tonight in the live book: 35 cleaning records from 4 recorders, 20:34 to 21:40. In all 35 the worker was the recorder. Ticks came in bursts after the work (4 to 9 ticks within 1 to 2 minutes, jobs with checks 6 to 20 seconds apart), each after a gap of 14 to 44 minutes. Which device each tick came from is not in the records.

## Round 1

Verdict: **Build smaller, 5 of 5** (cook, head chef, skeptic, new starter, keeper).

Agreed: stop asking Who did this on every tick (4 of 5: tick for the cook whose PIN is on the screen, name them, keep a way to name someone else; the new starter: ask once who is closing); fix the wrong words and land every PIN on Night close; fold a recorded job; no one tap for every check and no recording on the last check (a mis-tap goes into the trail that cannot be edited), trim the checks that only repeat the job instead; no station authority without a PIN (rules, emulator, still no answer on who did it); what Prep means without a list is the head chef's call.

Disagreement: **the lock during the close.** No (keeper, skeptic): the PIN at the start of each burst is what proves who ticked; with no lock every tick and book line goes to the first cook, and with Prep holding Finish it runs to 04:00. The head chef's call (cook, new starter). Yes, Night close only (head chef reviewer). The lock screen showing the close's steps: yes (three), yes without counts (skeptic: stale behind the lock), his call (keeper: showing what holds each step behind the lock needs a read exception like pull request 958's).

Break-it findings:

| Scenario | Status | Repair or check |
| --- | --- | --- |
| No lock while Prep holds Finish: the first cook goes home, their session stays on the station until 04:00 | Risk | The hold ends at midnight too; the screen shows only the guide and its book visits; a gap of 10 minutes or more locks the screen as soon as the hold ends. `tests/night-close-hold.test.js` |
| Ticks for the PIN cook: a second cook ticks within 10 minutes of the first and every tick names the first | Risk | Ticks go to the cook named above the list; Someone else turns Who did this on; it clears with the sign-in. `tests/cleaning-night-close.test.js` |
| Recording on the last check: a mis-tap records the job | Risk (source) | Not built: the checks are trimmed instead |

## The head chef's calls (1 December 2026)

1. **No lock while the close is open** (his choice, against the council's advice). Built with the safeguards from the break-it findings: only an open station close holds (the guide and its four book visits, nothing else); it ends at Finish, when the close goes off, at midnight and at 04:00; a gap of 10 minutes or more during the hold locks the screen the moment the hold ends; Change cook still locks at once; a reload keeps it. Nothing on the server changes.
2. **A shared-screen cleaning tick goes to the PIN cook**, on the Cleaning page and in Night close: one tap, the name above the list ("Ticks go to Ann"), the name in the saved words, Someone else for another cook.
3. **Trim the checks that repeat the job**: his data, from a keep or drop list he approves, in its own change (68 checks to 22 on 35 Pack down jobs in the proposal).
4. **Prep last, startable in the close**: "In tonight's close they should be able to start the prep list. Right after they're done with the other tasks in night close."

Not built: the lock screen showing the close (no longer needed while the close holds), a station authority without a PIN, recording on the last check.

## Built (Implemented app, measured)

The same walk on the built branch, the click-test stand-in with the live jobs, one cook (made-up), Tuesday 1 December 2026 at 21:06:

| One cook closes Grill | Before | Built | Built, with the checks trimmed as proposed |
| --- | --- | --- | --- |
| Section screen 1920 x 1080 | 55 taps, no Finish (Prep held it) | 45 taps, Finish included | 30 taps, Finish included |
| Phone 390 px (shared mode) | 55, no Finish | 45, Finish included | 30, Finish included |
| Salads and dessert, tablet 768 px | | 38, Finish included | |
| Who did this sheets | 12 | 0 | 0 |
| PINs during the close | one per 10-minute gap (5 taps each; tonight's bursts came after 14 to 44 minutes) | 0 | 0 |

The Pack down list after the walk: every recorded job folded to one line, all 11 in view at 1920 (it ran off the screen after the second job before). Screenshots and numbers stay out of the repository (made-up people; the walk scripts are in the session's scratchpad).

Checked in the click tests: the hold (40 minutes away, a reload, the close going off after a gap, Change cook, midnight, a second cook after a lock, a personal phone), one-tap ticks and Someone else on the Cleaning page and in the close, a refused and a held tick, the fold, Prep last and startable from the close time (and not before it), step order and add words. Not evidenced: the live section screens (after publishing), Large and Extra large text with the new line, a station left on the close past midnight on a real screen.

## Code review (medium) and what was done

- **A stored hold trusted on a reopened tab** (important): fixed. The hold and its gap now live in the tab (sessionStorage), like the close's own open state: a reload keeps them, a closed tab does not, so a tab opened again after a gap locks as usual (`tests/night-close-hold.test.js`).
- **Someone else stayed on after a lock and the same cook's PIN**: fixed, it clears when the screen locks.
- **The step was kept by its number**, so an update with the new order reopened the wrong step: fixed, kept by name.
- **Lines started in the close before the night list is recognised** (important): left as it is, and said here. The book recognises tomorrow's list once 6 lines are written in one batch (`LK_LEARN`, unchanged). Until then lines written in the close count as today's open lines, and on a night with fewer than 6 lines in all they roll over as carried over, as early night-list lines always have. The live night list ran 10, 17, 13, 10 and 14 lines on the last nights with a list. Writing them as planned for tomorrow would need the admin-only plan-ahead path and its rules.
- **Any line written after the close time shows on the Prep step** (important): left as it is, and said here. The owner sets the close time as the end of dinner; a dinner line added after it shows on the step for the cook to see before marking it.
