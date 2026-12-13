# Cover stats in the Kitchen Book: council round 1

**Asked, 2 December 2026:** can KitchenSnap report the numbers it reads from the ODM's Current Shift Stats box back to the book? E is the kitchen (meals done, average minutes to prepare), D is front of house (average minutes to get food to the table, the manager's number). Lunch is the 15:45 picture and dinner the 21:15 picture; they are separate shifts. Covers is always 0.

This is role-based analysis from a written proposal, an evidence packet of the current contracts and Preview screenshots of the admin Inbox (test stand-in, example data). It is not research with staff.

## Verdict: Build smaller (5 of 5)

| Reviewer | Verdict | Main point |
| --- | --- | --- |
| Cook mid-service | Build smaller | Nothing changes on a service page. Keep it that way in writing: a live "kitchen 16 min" at 19:30 is a pressure stick that lumps braises with fries. Day totals only, never by person or section. |
| Head chef | Build smaller | Real but small: one person, once a day, and the email already carries the picture. Test cheaply first: numbers as words in the email. Front of house stays in the email (the manager has no role in the book). A misread number needs a fix where it is seen. |
| Skeptic | Build smaller | The email does most of it. Stage it: numbers in the email beside the picture for two to four weeks, then the book. Break-it: a misread (14 read as 74); a whole-day versus dinner-only count; a late send after midnight; a PC paired at the wrong venue. |
| New starter | Build smaller | E, D, covers and "current shift" mean nothing to a new head chef. Say "Meals" and "Kitchen time". "Not read" and "no report" in words, not a dash or a grey number. |
| Keeper of the book | Build smaller once the write path is proven, Your call until then | App Check is enforced for Firestore (22 Oct 2026): a Windows app cannot get a token without a project-wide debug pass, which would be a master key on the PC. Cheap if folded into the nightly record (no phone reads). |

**Disagreement:** the keeper would not build any book part before a safe write path exists; the others agreed on staging.

## Leading break-it findings

| Scenario | Disposition |
| --- | --- |
| A number misread (14 as 74, a column swapped) | KitchenSnap 1.2: a time over 240 min is not read; meals that differ between E and D are flagged; every number sits under its picture in the email. Checked in synthetic parser fixtures; the Windows reader itself is not evidenced. |
| The PC writing to the book | Not built. App Check rules it out; a later step would read the report email server side. |
| Whole day versus dinner only | Answered by the owner: separate shifts, so the day is lunch plus dinner. |
| A late send after midnight | KitchenSnap 1.2 sends a late report for a day with no email, under that day's date. Schedule checks pass; not evidenced on Windows. |

## Recommendation and what was chosen

Stage 1 (chosen by the owner, 2 December 2026, and built in KBSnap 1.2 (then called KitchenSnap), [note](../kbsnap.md)): the numbers go into the email as words beside the picture, with a data line a program can read later. Nothing changes in the book.

## The owner's direction for stage 2 (2 December 2026)

Asked who should see the numbers, the owner chose B: everyone, as a motivator, with the mascot cheering, and in Your season. Not per chef: the numbers are the whole kitchen's, so no name sits next to them. Round 2 draws three designs from this:

- **Home, the next morning, for the whole team:** one line, team words only, for example "Yesterday the kitchen sent out 312 meals. Busiest Tuesday yet." Volume and records are celebrated. A slow night is never shown to the team and nothing is ranked; kitchen time stays with the head chef (the cook's warning in round 1: a live time on the pass becomes a pressure stick).
- **The mascot cheers on a record:** the busiest day so far, the best for that weekday, a milestone (for example the 10,000th meal of the season), with his existing plays (`docs/kitchen-mascot.md`). Once a kitchen day, never during service, never over a list.
- **Your season:** the meals go into the kitchen's season panel and "our biggest night" ([Your season](../staff-recap-options/brief.md)). A personal "meals sent out on your shifts" panel would put the kitchen's number next to one person, so round 2 asks the council and the owner before it is drawn.
- **The head chef keeps the detail:** the Inbox line with kitchen and front of house times, the weekday trend and prep hints (option A), as before.
- **Before any of it:** 14 days in a row where KBSnap's numbers match the pictures (the nightly check in [Kitchen covers log](../kbsnap.md) says when), and a way for the numbers to reach the book without the kitchen PC writing to it (App Check), which round 2's keeper settles.

Stage 2 (not built, needs the owner's OK after the numbers have matched the pictures for a few weeks): the nightly job reads the report email and keeps the kitchen numbers in the nightly record, an Inbox line and a Dashboard trend, with a Change to fix a misread; front of house stays in the email; nothing on service pages. Round 2 (three designs) runs then.

# Round 2: how the numbers show (13 December 2026)

The numbers now reach the book: KBSnap 2.7 sends a hidden copy of each nightly report to the book's mailbox and the 03:00 job keeps each day in `kitchens/<PIN>/kbsnap/days` ([note](../kbsnap.md#numbers-in-the-book-read-each-night-no-screens-yet), pull request 1083). Round 2 draws how they show, following the owner's direction above. Role-based analysis on a mock Home shell with synthetic data (source `origin/main` 0cbb9ad2). It is not research with staff, and every measurement is **Preview**.

Previews: [previews/design.html](previews/design.html) `?d=a|b|c|m&view=home|record|admin|wait|held|report|season[&role=head]`. Screenshots in [previews/shots/](previews/shots/) at 390 x 844, 768 x 1024, 1280 x 800 and 1920 x 1080 (Playwright, system Chrome).

## Design frame (UI and UX designer)

- **Must stay visible at 390:** my section, shift, break, who is on, a due cut-off, the functions strip, the first Prep lines. Budget for a team line: no new height, or one line of about 24 px below the staff-first answers.
- **Loudness:** nothing earns loud. Missing yesterday's number costs nothing. A record uses the mascot's existing once-a-day play: no band, colour, amber or confetti. "Not read" is words.
- **Devices:** the phone is the design width; the tablet the same flow; whether Home is on a section screen before service is Not evidenced; admin is where the detail, trend, Change and the times go.
- **Fiftieth use:** the same "sent out 287 meals" every morning becomes wallpaper, and true records are rare; 14 mornings of "Waiting" in the Inbox annoy; a late send after midnight needs checking.

## The three designs

| | A: the bubble says it | B: a yesterday line and a covers report | C: only records speak |
| --- | --- | --- | --- |
| Team sees | Every morning after a fully read day, as one of the welcome bubble's lines ("312 meals out yesterday, Ann. Nice work.") | Every such morning, a paper line under the date ("312 meals went out yesterday") | Record mornings only (busiest day, best for a weekday, every 10,000th of the season) |
| Height on Home at 390 | 0 (Your day 199 px; 219 on a record, the bubble wraps) | 35 px, 38 on a record, 41 with the head chef's Change (Your day 236) | 0 most days (189); 219 on a record |
| Record | Serve plays once, the bubble says it | Words only, handwritten green, mascot unchanged | Serve plays once, the bubble says it |
| Head chef fixes a misread | Inline Change on an Inbox tile (yesterday only) | Change on the Home line, and per row on a new Covers page | Inbox fold, 7 days, Change per row |
| Trend | None | Weekday chart and a prep hint on Reports: Covers | 7-day table |
| Season | One line in "The kitchen's lines" | A new panel, "Our biggest night" | The cover total and the line signed Chef |
| New pages | None | Reports: Covers | None |

All three: nothing shows until the 14-day check passes; nothing on a work page; no pop-up, tab or button; times admin-only; a day with a service not read shows the team nothing (never 0, never a low total); no sideways scroll at 390, 768 or 1920. The 03:00 job writes a small team-safe summary (no times) that each phone reads once per kitchen day.

## Round 2 scores (seven reviewers, out of 10)

| Reviewer | A | B | C | Recommends |
| --- | --- | --- | --- | --- |
| Cook mid-service | 7 | 5 | 8 | C |
| Head chef | 7 | 5 | 6 | A with C's fold, and a head chef Change on Home |
| Skeptic | 5 | 3 | 7 | C |
| New starter | 5 | 6 | 8 | C with B's plain sentence, no name |
| Keeper of the book | 7 | 5 | 8 | C with a separate fixes record |
| Kitchen screen designer | 6 | 5 | 8 | C with A's inline editor |
| UI and UX designer | 7 | 5.5 | 7.5 | A's bubble with C's fold and season |

C first for six of seven. All seven ranked B last or second last: a line on every morning's Home (the cut-off and Your day move down 37 px), a new page repeating the email, a new season panel, and green handwriting that borrows success green for a celebration (about 3.9:1 on paper, estimated, under 4.5:1).

**Disagreement.** The head chef ranked A first: C is a departure from the owner's "a line every morning", not a smaller version of it, and A and C fail Fix where you see it (the fix is in admin). The UI and UX designer would keep A's daily bubble line, rotated with the usual welcomes. The new starter would drop the name from the record line ("Nice work, Ann" praises a first-week cook for a night they did not work); the screen designer would keep it.

## Leading break-it findings

| Scenario | Disposition |
| --- | --- |
| A misread (14 read as 74) becomes a "busiest yet" cheer to the whole team, and the wrong figure becomes the baseline for later records and the season | Risk / Not evidenced. Repair in the mix: a record far above the best so far is held for the head chef; a Change rewrites the summary and the record baseline |
| A chef's Change lost: the 03:00 job rewrites the whole `kbsnap/days` record each night, and a later email within the 8-day look-back wins | Reproduced in source (`ref.set` and `mergeDays` keep the newer email). Repair: corrections in a separate admin-only record the job lays over and never writes |
| A late send after midnight, a failed 03:00 run, or a stale summary shown as "yesterday" | Risk / Not evidenced. Repair: the day comes from the report's own date; a failed night leaves the old summary; the summary carries its date and a phone shows it only when that is its own yesterday |
| The early flood: in the first weeks almost every day is a "best Tuesday yet" | Risk. Repair: no weekday records until that weekday has 4 weeks of data |
| The 14-day gate passing on another venue's PC | Risk. The reader already checks venue and sender; the gate counts only this venue's PC |

## Contract fit

Works: service rules 1 to 3 in all three (no work page, pop-up or band); colour for A and C (no amber, Not read in words). Needs work: B's green record words (colour meaning and contrast), B's 32 px Change (under 44 px), Chef first in A and C (fixed in the mix). Not evidenced for all: the real Home with the season offer and festive hats, a section screen read from the bench, dark mode, measured contrast, reduced motion for Serve (it must be a still), a real night's data.

## Mix considered

| From | Part | Take or reject | Why (principle) |
| --- | --- | --- | --- |
| A | Daily bubble line | Reject | Wallpaper by the fiftieth morning; name next to the kitchen's number (Headspace: calm, no filler) |
| A | Inline editor (four boxes, Save, Cancel) | Take | Fixes a number in place without a sheet (Todoist: quick, in place) |
| B | Home line every morning | Reject | 35 to 41 px on the busiest mornings; says it twice beside the bubble (Say it once) |
| B | Covers page, weekday chart, prep hint | Reject for now | Repeats the email; the prep hint has no evidence yet (Things 3: tuck away rare detail) |
| B | A Change where the number shows | Take, head chef only, record mornings only | Chef first: a wrong record is fixed where it is seen |
| B | Plain sentence "meals went out" | Take | Clearer than "meals out" (new starter) |
| C | Records only on Home | Take | Ordinary mornings unchanged; a record means something (Duolingo: cheer tied to real work) |
| C | Inbox fold, 7 days, Change per row, Not read in words | Take | Detail and the check in one place (Flighty: real data, never stale as live) |
| C | Season cover and Chef's closing line | Take | No extra panel to tap through |

All three blended whole does not work: a daily line, a daily bubble and records-only cannot all be true, and B's page duplicates C's fold.

## Recommendation: C's team side + A's editor + B's Change where the number shows (`?d=m`)

- **Team:** Home is unchanged on ordinary mornings. On a record morning the day's play is Serve (a still with reduced motion) and the bubble says "Busiest Tuesday yet, Ann: 341 meals went out".
- **Head chef on Home:** on a record morning only, "Not right? Change" under the date, which opens the same editor.
- **Inbox:** the Meals yesterday tile with lunch, dinner, kitchen time and front of house time; a fold "Last 7 days and Change" with A's inline editor per row; "13 of 14 days match KBSnap's photos of the till screen. Saturday dinner was not read, so the team saw nothing that morning."
- **Held record:** a record a third above the best so far waits for the head chef ("Held for your look ... It is right, show the team" or Change).
- **Guards:** corrections in a separate admin-only record; the summary carries its date; no weekday records for each weekday's first 4 weeks; nothing until the 14-day check passes.
- **Season:** the season total on the cover and the biggest night in the line signed Chef.

Why it beats C alone: it keeps C's calm Home and adds the two repairs C needed (Fix where you see it, and a false record stopped before the team sees it). Main downside: the team sees the numbers only a few mornings a month, less than the owner's "a line every morning". **That is a departure from the owner's direction and is the owner's call.**

Measured (Preview, mock shell): ordinary mornings identical to today (Your day 189 px, Prep by section 610 at 390 x 844); a record morning Your day 219, Prep 640; the head chef on a record morning Your day 267, Prep 688. No sideways scroll at 390, 768, 1920. Review status: lead synthesis of reviewer parts; focused follow-up from the skeptic and head chef below.

### Focused follow-up on the mix (skeptic and head chef)

- **Head chef: M 8 of 10, over A** if the owner accepts records only; if the owner wants a line every morning, A with M's fixes. Gap: a head chef at a new venue may use the Chef panel, not the admin Inbox, so the 7-day fold and its Change must reach the head chef's own role there too (Chef first). "KBSnap" needs one line of explanation the first time; "Serve" stays out of sight.
- **Skeptic: M 8 of 10, over C's 7.** Two new risks (Risk / Not evidenced):
  1. A record released late ("It is right, show the team" at 10:00) never reaches phones that already read the day, and is dropped the next morning as no longer yesterday. Repair: a late release shows the next morning with its own day in the words ("On Tuesday the kitchen sent out 452 meals"); test a release before and after a device's daily read.
  2. A Change on Home that lowers a record does not reach screens that already read the day, so the false cheer stays all day. Repair: a lowered record tells phones to read the day again, or Home's Change is offered only before the team's first read.

Both repairs go into the build plan. The head chef chooses.

## Build plan (after the owner chooses)

1. The 03:00 job writes the team summary (dated, no times) and reads corrections from a separate admin-only record; rules on the emulator (staff read the summary, never `days` or the corrections; only the head chef and admin write corrections). Node checks for a late email, a service not read, a stale date, the hold and the 4-week warm-up.
2. The Inbox tile and fold with the inline editor, and the same fold in the Chef panel's Kitchen room for the head chef's role.
3. The record morning on Home: the bubble line, Serve once (a still with reduced motion), the head chef's Change; the late release and lowered record repairs; `tests/read-budget.test.js` up by one read per device per day.
4. Your season: the cover total and the line signed Chef, from the 2027 season (the owner, 14 December 2026: "Keep it for next year"; the 2026 count would have only about 11 nights of numbers).

Nothing shows to anyone until the 14-day check passes.

## Chosen (13 December 2026)

The owner asked for a better way than records only: "Find a better way to turn the last days covers into motivational messages for the team. Maybe compare if they've worked in the past on those days." Shown five kinds of message, the owner chose them all mixed together: "We already avoid the wrong person on with the daily swap in Today's team and keep it up to date."

**What each cook sees.** One line of their own a day, said by the mascot in the welcome bubble on Home (A's place, 0 px), only when a line is true for them. Otherwise the usual welcome. The kinds, mixed:

| Kind | Example | True when |
| --- | --- | --- |
| You were there | "You and 6 others sent out 341 meals last night. Busiest Tuesday yet." | The person was on for that service in the saved team plan |
| Today is like a day you worked | "Saturdays run about 480 meals. You were on the last three. Big one tonight." | They are on today, and worked the same weekday and service before |
| Your own best | "Your biggest shift is still Sat 3 Jan, 512 meals. Last night came close at 470." | Last night was within about 10% of their own best, or beat it |
| Your milestones | "That's 5,000 meals out on your shifts this season." | They crossed 500, 1,000, then every 1,000 |
| Team streaks | "Third night in a row over 300." | The team kept a run going; shown to whoever was on for it |

**Picking the line.** A record or milestone first, then your own best, then you were there, then today like your days, then a streak. The same kind is not said two mornings running when another is true. The 03:00 job picks the line and writes it into each person's own small record; the phone only shows it.

**Who was on.** The saved team plan for that day (`team/<day>`), with its swaps and off marks, which the head chefs keep up to date. A person counts for a service when their rostered hours overlap it (lunch to the 15:45 picture, dinner to the 21:15 picture).

**Never.** No ranking, no other person's name, no slow night (a slow night picks another true line or says nothing), no low number, no kitchen or front of house times, no credit for a night someone was not on (a first-week cook gets the welcome).

**Kept from the council's mix.** Nothing until the 14-day check passes; a record far above the best waits for the head chef's look; fixes in their own admin-only record, which the night job reads and never writes; the head chef's "Not right? Change" on Home on a morning a number shows; the Inbox fold with 7 days and Change per row (and in the Chef panel's Kitchen room); no weekday records in each weekday's first 4 weeks; a late release or a lowered number reaches phones that already read the day (the skeptic's repairs); Your season's cover total and the line signed Chef.

**Departs from round 1:** a personal line puts the kitchen's number next to one person, which round 1 asked the owner about first. The owner chose it, as shared credit with no ranking.

**Build steps.** 1. The night job: who was on, the message pool, each person's line, the team summary, fixes and the hold; node checks and the rules on the emulator. 2. The Inbox and Kitchen room fold. 3. The line on Home, with the head chef's Change and the read again after a late release or a lowered number. 4. Your season, for the 2027 season. Each step its own pull request, with proof.
