# Functions and events, taking them further: the brief (21 Dec 2026)

The owner asked: "Let's improve the events and functions feature and take it to over 9000." The owner's limit since 17 Dec still holds: the whole app stays kitchen first, so there is no new chip, tab or page for functions and events.

This is a study only. Nothing in the book changes. Files:
- `proposal.md`: the menu of 12 items.
- `packet.md`: the evidence every reviewer was given.
- `today/`: today's pictures, taken by `today.cjs` from the show-season proof fixture. They are Preview pictures from the click-test stand-in.

Status: round 1 done. The owner said "yes fix Duplicate and do round 2" (21 Dec 2026). Duplicate's fix is its own pull request (#1207). Round 2 below: the frame, designs A, B and C, scores to come.

## Round 1 verdict: Build smaller (5 of 5)

Five reviewers, each given the packet, the proposal and the pictures: the cook mid-service, the head chef, the skeptic, the new starter and the keeper of the book. All five said **Build smaller**.

What they agree on:
- **Dietary needs (item 6) and allergens on the function (item 1) are the value.** A missed coeliac guest is the mistake that matters. The rest is either already in the book or a record nobody will keep after the first week.
- **A count nobody filled in must never read as 0.** A blank count says "Not entered", and the notes stay the full answer.
- **Allergens are said in words, in the book's four states:** contains, check (shown as "X?"), incomplete, and not checked yet. They are said once per platter, not on every round. The supplier label line goes on the paper. Colour never carries the meaning.

## Per item

B is Build, S is Build smaller, D is Defer, X is Cut, O is Owner's call.

| Item | Cook | Head chef | Skeptic | New starter | Keeper | Council |
| --- | --- | --- | --- | --- | --- | --- |
| 1 Allergens on the function | B (front of house screen and run sheet; phone if measured) | B | B (four states, once per platter) | B | B (four states) | **Build** |
| 2 Functions in Today's team's week | B (not evidenced) | B (measure at 390) | O | B | B (confirmed only) | **Build, after a picture of the real strip** |
| 3 Book again | B | B | X as new: fix Duplicate | B | B (never copy notes, dietaries, contact) | **Already built as Duplicate: fix it** |
| 4 Allergens in the platter picker | B | B (same helper as 1) | D | B | B | **Build, after 1** |
| 5 "Do not send" on paper after a cleared cancellation | B | O | O | O | O | **Owner's call** (open since 9 Dec) |
| 6 Dietary needs as counts | B ("Not entered") | B | S (blank, notes stay) | B (blank, not 0) | B with repairs | **Build, with the repairs below** |
| 7 Show night beside the function | B (`#/fn` only) | D | X on `#/fn`, D elsewhere | D | B (`#/fn` only) | **Defer** (the events card already says it) |
| 8 Platters that came back | D | D | D | D | D | **Defer** |
| 9 Band's meals from a show | D | O | D | D | D | **Defer** |
| 10 A new show in the Inbox | D | X | D | D | D | **Defer** |
| 11 Upload the booking form | O | D | O | O | X | **Not now** (outside service, guests' health details) |
| 12 Covers against shows and functions | X | D | D | X | D | **Defer** (needs KBSnap stage 2) |

## Where they disagree

- **Item 2:** four Build, but only after a picture. The skeptic leaves it to the owner. The week strip is folded away until the date is tapped, and past days show no function, because the listener starts from today.
- **Item 3:** the skeptic and the keeper found that Book again already exists. It is the **Duplicate** button at the foot of a function's form (`js/fnedit.js`, `openNew(copyOf)`). The proposal was wrong to offer it as new.
- **Item 7:** two say build it on `#/fn` only. Three say the events card already puts today's show above the function there.
- **Where the allergens go on a phone.** The cook wants them off the round rows at 390 px: one dietary line at the top of the service board, and the allergens on the front of house screen and the run sheet. The head chef wants the dietary line first wherever a function shows, Home's Function this week card included.

## Try to break it

1. **Duplicate loses a half-typed booking.** A manager has a new booking half typed on this device, opens an old function and taps Duplicate. `openNew(copyOf)` skips the kept new draft, and `keep()` then writes over `lk.fe.draft.new` with no warning.
   - Status: confirmed by reading the source; not reproduced in a browser.
   - Repair: ask before replacing the draft, with a test that fails on today's code. This is a fix, so it needs no council.
2. **A 0 reads as "no dietaries".** Front of house types "coeliac table 4" in the notes and leaves the counts alone. A 0 by default shows "none" beside a real allergy.
   - Repair: blank by default, "Not entered" in words, and a test for it.
3. **A phone that has not updated wipes the counts.** The editor saves the whole booking with `set` from the fields it knows (`toDoc()`), so an older phone drops `diet` without a word.
   - Repair: a rule that a booking which had `diet` keeps it (the pattern of `effects` in `fnCheck`), and the `API` bumped on both sides, with an emulator test.
4. **Allergens go stale.**
   - The always-on front of house screen picks up recipe changes only on start, when shown again, or after 30 minutes (`RX_STALE`).
   - Paper outlives a recipe change.
   - Repair: print the supplier label line on the paper, and say when a platter is no longer in the book.
5. **The charcoal service board at 390 px.** Twelve platter lines with allergen words could push Send below the first screen. The contrast of the allergen words on dark is not measured.

## Claims the keeper checked

- **"No new read" holds** for items 1, 2, 4 and 6, from the source:
  - the functions listener runs for every private PIN session on every page (`watch()` in `js/functions.js`);
  - allergens come from `LK_APP.tags`, `missing` and `unchecked`, worked out on the phone from `js/data.js` and the overlay, so function-only staff have them too.
- **Rules for item 6:** a six-number map adds about 20 checks to `fnCheck`, far under the 1000-step limit. The compiled size was 229,634 of 256,000 bytes on 10 Dec; measure it again on the branch.

## Contract fit

Not evidenced yet: there are no designs, only today's Preview pictures. Round 2 draws the designs and measures the service view at 390, 768 and 1920 px.

## Recommendation

1. **Fix Duplicate now**, as its own small pull request: ask before it replaces a half-typed booking. Today Duplicate copies the notes and the kitchen comment on purpose (`openNew(copyOf)`). The keeper would copy neither, nor the dietaries or the contact, because they belong to the last guests. That is the owner's call, not part of the fix.
2. **Round 2 on the safety pair, items 6 and 1, designed together.** Three designs for where the dietary line and the allergen words sit on:
   - the function card, Home's Function this week card and the band's sheet;
   - the service board, at 390 px and on the front of house screen;
   - the run sheet;
   - the booking form.
   They follow the repairs above: blank means "Not entered", the four states in words, once per platter, the rule and the `API` bump.
3. **Next, items 2 and 4**, once 1 and 6 are in use. Item 2 needs a picture of the real week strip first.
4. Defer the rest. Item 5 stays the owner's call.

The council advises; the owner decides.

## Round 2: dietary needs and allergens on the function (items 6 and 1)

Pictures: `previews/<design>/<view>.png`, drawn by `study.cjs` over the click-test stand-in (Preview, not the implemented app), with `designs/common.js` and `designs/a.js`, `b.js`, `c.js`; `previews/now/` is the book today from the same made-up functions. Made-up data, today at 14:00: Club lunch (25 guests, one round at 15:00, no dietary counts entered), Jones wedding (80 guests, three rounds from 18:30, 2 coeliac, 1 nut allergy, 3 vegetarian, with its typed notes), Smith 60th on Thursday for Home (4 gluten free, 6 vegetarian). The counts are made up: the `diet` field does not exist yet. The allergens are the book's own, from `LK_APP.tags`, `missing` and `unchecked`.

Views: `now-390` (Ann, the service board on a phone), `now-1920` (Fay, the front of house screen), `sheet-390` (the function's sheet, from its name on the board), `fn-390` (today's cards on `#/fn`), `home-390` (Home's Function this week), `form-390` (the booking form at the notes), `paper-768` (the run sheet as printed).

Shared by all three: blank counts say "not entered" in words, never 0 or "none". The allergy counts (coeliac, nut allergy, gluten free, dairy free, other allergy) are bold; vegan and vegetarian are not. Nothing is red: red is a failed save. Each platter's allergens are said once, in the book's four states ("contains ...", "Check the label: ..." for X?, "incomplete: ...", "Not checked yet: ...") with "Worked out from the ingredients. Check the supplier labels before answering a guest." No new tab, page or pop-up: the sheet is the one the name already opens.

### The design frame (the UI and UX designer, before anything was drawn)

1. **Must stay visible** on `#/fn/now` at 390 px: the next round's time, function, platters, Send, and that function's dietary line, read before Send. Allergens need not fit; Send must.
2. **Loudness budget:** one loud thing, an entered allergy count, on the board and the run sheet. Loud means first and bold words, never red or colour alone. "Not entered" stays quiet; the allergen words stay quiet.
3. **Devices:** phone, the dietary line and Send, allergens one tap away at most; tablet, the same; section screen, the dietary line read from the bench (whether it shows `#/fn/now` is not evidenced); front of house screen and laptop, allergens per platter in the empty right side.
4. **Placements:** the board's dietary line on every round and trip (the 26 Nov contract) or once at the top (a departure); dietary first everywhere including Home, or not on Home; counts inline on the form or in a fold like Booking contact; allergens under the first board row, in the sheet behind the name, or only on the front of house screen and paper.
5. **Fiftieth use:** "not entered" on every round beside the notes' "None entered", two words for blank; the same Antipasto allergens every day.
Found by the frame: the 26 Nov choice puts the dietaries on every round and trip, so a single line at the top is a departure; "None entered" is already the notes' word for blank.

### The three designs

**A, "Beside the notes" (changes the least).** The counts go where the dietary notes already are: the board's box on every round, now "Dietary needs" with the counts first, then the notes; the card's Notes line on `#/fn` (now "Dietary"); a Dietary row above Notes on Home; the sheet's heading "Dietary needs and notes". On the form, a grid of number boxes beside the notes, empty until typed. Allergens are not on the phone at all: on the front of house screen they sit to the right of each function's first round; on paper, "Allergens by platter" after the totals.

**B, "Safety first" (rethinks the flow).** The dietary line leads, above the name, wherever a function shows: the board, the card, Home and the sheet. On the board it is said once, on the function's first round, with each platter's allergens under that round's platters, at every width; later rounds say "Dietary needs and allergens: as 18:30". On the form, a fold "Dietary needs" with steppers, its closed line the counts. The run sheet opens with a boxed Dietary needs and puts the allergens in the totals.

**C, "Behind the name" (removes the most friction).** The board stays short: each round keeps one line, "Dietary 2 coeliac, 1 nut allergy, 3 vegetarian", and "Notes and allergens: tap Jones wedding". The typed notes and the allergens move into the sheet the name already opens. The card on `#/fn` does not change; Home's Notes row becomes "Dietary" with the counts first. On the form, only the needs entered show, with steppers; the rest are "+ Coeliac" buttons, so nothing empty shows. Paper: counts first in the notes, allergens at the foot. A departure: the notes leave the board's rounds (26 Nov).

### Measured (Preview, the stand-in)

| | Today | A | B | C |
| --- | --- | --- | --- | --- |
| Board height at 390 px, 4 rounds | 1256 px | 1370 | 1627 | 1284 |
| First Send's top at 390 px (first screen ends at 776) | 389 | 442 | 562 | 435 |
| Board height at 1920 x 1080 | 619 | 733 | 838 | 666 |
| Taps to send a round | 1 | 1 | 1 | 1 |
| Taps to read a platter's allergens on a phone | none on the board | not on the phone | 0 | 1 (the name) |
| Taps to enter 2 coeliac on the form | (typed in notes) | 2 (box, type) | 3 (fold, + twice) | 2 (+ Coeliac, + once) |
| Dietary words on the board for Jones wedding | notes on 3 rounds | counts and notes on 3 rounds | once, on round 1 | counts on 3 rounds, notes behind the name |
| Departure from an approved choice | | none | dietaries once, not on every round | notes off the rounds |
| New reads or rules (when built) | | one field and its rule, for all three | | |

How they differ: A keeps every place and adds the counts there; B moves the dietary line to the front and once, and puts the allergens on the board; C shortens the board and moves the detail behind the name. A and B differ in the board's order, the allergens' place, the form and Home; A and C in the notes on the board, the allergens' place and the form; B and C in where the dietary line sits, the allergens' place and the card.
