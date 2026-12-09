# Cancelled functions that keep showing

Status: chosen and built 9 Dec 2026 (see Chosen and Built at the end).

## The request (head chef, 9 Dec 2026, 21:16)

"Looking at our function bar, can we somehow not show functions that have been cancelled, or have someone from the kitchen team that is not functions confirm when a function has been cancelled, and then not show the function as to be prepped or upcoming?"

Read as two alternatives (voice to text, lightly cleaned):

- **(a) Hide.** A cancelled function does not show on the functions band, the Prep strip or the Coming up lines.
- **(b) Kitchen confirms.** Someone from the kitchen team (not the Functions person who cancelled it) confirms they have seen the cancellation. From then on the function no longer shows as to be prepped or upcoming, for everyone.

## The problem in the kitchen

When Functions (or a chef) cancels a confirmed booking, the book keeps telling the kitchen about it, loudly, and nobody can clear it. Measured in the click-test stand-in (Implemented app, source commit `f5e57a7`, cook Ann on a personal phone, 14:00 Queensland, fixture in `capture-baseline.cjs`: Smith 60th tonight cancelled at 10:00, Jones wedding tonight confirmed, Brown wake tomorrow cancelled yesterday, Lee birthday in 3 days):

| Where | What shows | For how long | Can it be cleared? |
| --- | --- | --- | --- |
| The band on Orders, Recipes, Wastage, Transfers, Cleaning, Today's team, a recipe card and `#/fn` | A red "Cancelled" row first: "~~Smith 60th~~ · Function room. Was 18:30, 7 platters. Do not send." The band is 174 px at 390 px with one live function beside it. The fold pages (Orders and five more) open the fold for it. | From 00:00 on its day until 2 hours after its event start or 30 minutes after its last round (Smith 60th: 00:00 to 20:00) | No. The minus is off ("Function alerts are shown", head chef 26 Nov 2026) |
| The Prep strip | "Functions · Cancelled, do not send · Smith 60th · +1". The real function tonight (Jones wedding, 19:00) is behind "+1" | The same window | No |
| Home, Now and next board | "Smith 60th, Cancelled, do not send", marked hot | The same window | No |
| The Next function line under the top bar, and Home's Coming up line | "Cancelled · Thu 10 Dec · Do not prep: ~~Brown wake~~ · +1 more this week". It takes the slot of the next real function (Lee birthday) | From its cancellation (once it is inside 7 days) until its day | The line's minus hides the whole line on this phone until tomorrow |
| Home's Function this week card | A Cancelled card, once per person who had seen it before | Until that person taps Got it | Yes, per person (already built, writes `fnseen` with card `off`) |
| `#/fn` | A red Cancelled card under Today, and under its day in Upcoming | Until its day passes | No (this is the full list, by design) |

Screenshots at 390, 768 and 1920 x 1080 (touch) for Home, Prep, Orders, Recipes and `#/fn`: `baseline/*.png`. Measurements: `baseline/measures.json`.

What cancel already does to the work (unchanged by this proposal): it takes the function's platter lines off Prep and Orders; lines already ticked stay; a past order gets a "Function cancelled, check the order" line. So the band notice is the only thing left that says "do not send" to someone who prepped from paper or memory.

**Who has it:** every cook and chef on every screen on the day of a cancelled function, and on the days before it in Coming up. **How often:** Not evidenced. The book holds no count of cancellations that the council can see; the head chef raised it on 9 Dec 2026.

**What people do today:** read past it. A chef can open the function, but nothing there clears the notice.

## Who may cancel today

Functions managers (`fnIds`), the head chef, sous chefs and the verified admin (`docs/function-cancellation.md`). Cooks cannot. A cancel by a chef has the same loud notice afterwards.

## The change, and its cost

| | (a) Hide | (b) Kitchen confirms |
| --- | --- | --- |
| What changes | Cancelled functions leave the band, strip, Now and next and Coming up. `#/fn`, Manage functions and the Home card stay | One tap on the cancelled row (band, strip's function sheet, Coming up) by a kitchen person: "Seen". Then the row leaves those places for everyone. Before that it shows as today |
| Taps | 0 | 1 per cancellation, by one person |
| Writes | None | One small write per cancellation (who and when), to the booking or a small record |
| Reads | None | None new: the change reaches other screens through the functions listener they already hold (one document read per listening device per confirm) |
| Rules | None | A new narrow rule: any kitchen PIN session may set "seen" on a cancelled booking, nothing else. Rules are about 228,000 bytes of Google's 256,000 (fails in CI from 250,000) |
| Files | `js/functions.js` (`showing()`, `stripItems()`, `ahList()`, `fnHomeRows()`), tests | Those, plus the sheet, `firestore.rules`, rules tests, click tests |
| Risk | A cook who prepped from the printed prep sheet or ticked lines before the cancel sends platters, because nothing tells them | A cook taps Seen without reading, or the person who taps is not the one who prepped; the notice is gone for the rest of the kitchen |

## Chef first

- **Fix where you see it:** (b) puts the action on the notice itself, on the service page. (a) needs nothing. Neither sends anyone to the admin panel.
- **Plain words:** both. The words for (b)'s button and what it does need checking with a new starter.

## Design references that apply

- **Flighty:** now and next must be true. A cancelled function leading the strip all day hides the function that is really on tonight.
- **Things 3:** today's work and upcoming work are distinct; finished things get out of the way.
- **Duolingo:** a tap answers at once and truthfully: Seen must not say done before the server has it.
- **Headspace:** calm short words; one name for each thing.

## Round 1 (9 Dec 2026)

Five fresh reviewers (opus), the same evidence packet (`evidence.md`), no lead opinion. Role-based analysis, not research with staff.

**Verdict: Build smaller (5 of 5).** Every reviewer said the problem is real (Chef first fails: nothing clears the notice; Flighty fails: the Prep strip hides tonight's real function behind "+1" all day) and every reviewer rejected plain (a) or (b) as written. They split on how:

| Reviewer | Build smaller as | Main reason |
| --- | --- | --- |
| Cook | (a), softened: keep the cancelled row quiet and second until its last round, then hide it everywhere but `#/fn` | The strip reads "Cancelled, do not send · S…" all day; a whole-kitchen Seen is one wet-hand tap with no Undo |
| Head chef | (b), per person: a Got it on the cancelled row clears it for that person only, reusing Home's Got it and its `fnseen` mark | Hide removes the only "Do not send" for someone who prepped from paper; one cook clearing it for everyone may not be the one who prepped |
| Skeptic | (a), time-boxed: loud for 3 hours after the cancel (the Changed window), then it folds like any row, sits behind tonight's live function on the strip and leaves at its first round | No taps, writes, reads or rules; (b) adds a rule on the heaviest collection and a second "seen" beside Got it |
| New starter | (b), chefs only: a head or sous chef clears it for everyone, the button says so ("Clear for everyone"), names them, has Undo, and says Saved only once the server has it | A first-week cook cannot know who prepped what; "Seen" reads as "I saw it", not "gone for everyone" |
| Keeper | (b), the mark on the booking: `seen: { c: canAt, by, at }`, no version bump, first mark only, never by the person who cancelled | No new listener (the functions listener carries it, about 15 to 30 reads per cancellation [Inference]); Undo, editors and history checks unchanged |

**Where they agree:**
- Do not hide a cancellation outright the moment it is made (4 of 5; the cook keeps it, quiet, until its last round).
- A cancelled function must not push tonight's live function behind "+1" on the Prep strip for the whole day.
- Any clear needs Undo, and must not show Saved before the server has it (Duolingo).
- Both alternatives change the head chef's 19 Nov (strip leads with a cancellation, never dropped) and 26 Nov (a cancellation keeps the band open) decisions. These are proposed departures for the head chef, not violations.

**Disagreement, one line each:**
- Who clears it: everyone for themselves (head chef), a chef for everyone (new starter, keeper), or nobody, time does (skeptic, cook).
- Writes and rules: the skeptic and cook want none; the keeper says a rule of about 1 kB fits the 22 kB headroom [Inference].
- Words: "Seen" is unclear (new starter, head chef); use the book's existing "Got it" or say "Clear for everyone".

**Leading Break-it findings (round 1, all Risk / Not evidenced, source review only):**

| Scenario | Expected | Hypothesis | Smallest repair or check |
| --- | --- | --- | --- |
| A chef cancels at 18:20 with the 18:30 platters plated (time-boxed or hidden) | "Do not send" on the pass | It is gone from all but `#/fn` and the food goes out | A same-day cancel stays at least until its first round |
| A mark on the booking inside the cancel's 2-minute Undo | Undo still works | A version bump breaks Undo (it needs `upd == canAt`) and stales an open manager's form | Keep the mark off the version; emulator test: mark, then Undo |
| Cancel, clear, Back on, cancel again | The second cancel shows | A plain flag hides it from everyone | The mark stores the `canAt` it covers |
| A clear made with no signal in the cool room | Says Not sent until the server answers | The row vanishes on that phone as if done | Pending state on the row; refused marks say so |
| Two cooks clear at once | One mark, no red failure | The second is refused and shows as an error | Treat "already cleared by Ann" as done |

**Evidence fault found:** `baseline/measures.json` counts 0 prep lines on every first screen, but `prep-390.png` shows five. The count's selector was wrong; round 2 measures again.

**Keeper's correction:** `showing()` also feeds `#/fn` Today and the service view, so a filter belongs in `bandRows()`, `stripItems()`, `fnHomeRows()` and `ahList()`, not in `showing()`.

## Round 2 (9 Dec 2026)

### The design frame (UI and UX designer, before anything was drawn)

- **Must stay visible on a 390 px phone, no tap:** tonight's live function and its time ("19:00 Jones wedding"); a same-day cancel's name and "Do not send" until at least its first round; Prep's opening lines under a one-line strip. Not needed there: cancels for other days, or any clear action.
- **Loudness budget:** only a same-day cancel before its first round earns loud. Missing it sends platters to a cancelled room. Everything else is quiet words that keep the Cancelled tag.
- **Devices:** phone, one strip line, live function first. Tablet, the same flow, a sheet becomes a centred modal. Section screen: most of the strip is empty yet Jones still hides behind "+1" (`baseline/prep-1920.png`); use the room to show both; from the bench a cook must read tonight's time and name, and "Cancelled" (reading distance Not evidenced). Laptop: the clear never lives only there (Chef first).
- **Placements:** inline and quiet after the first round, no tap; inline with a word action (fixed where it is seen, one more target in the band); the action inside the existing function sheet (two taps, the list untouched); a "Clear for everyone?" modal stops no mistake (service rule 3) and is the only new pop-up, so it is not used.
- **Fiftieth use:** the red Prep strip, read all shift on the section screens, saying "Cancelled, do not send · S…" when it is usually nothing. Under a per-person Got it, whose Got it counts on a shared section screen is Not evidenced.

### Three designs

All three keep: the cancel itself, its Undo and what it does to Prep and Orders; the red Cancelled card on `#/fn` and in Manage functions; Home's Function this week card and its Got it; a moved or changed function as today. All three change the 19 Nov (strip leads with a cancellation, never dropped) and 26 Nov (a cancellation keeps the band open) decisions in some way: that is the head chef's choice.

**A. A chef clears it for everyone, from the function's sheet.** The kitchen signs the cancellation off once, and then it is gone for the whole kitchen.
- Until it is cleared: exactly as today.
- A head chef or sous chef taps the red row (or the strip, or the Coming up line), which opens the function's sheet as today. Its last row is **Clear from the screens**, with one line: "Takes Smith 60th off the functions bar on every screen. Functions still lists it as cancelled." (`previews/a-sheet-390.png`, `-768`, `-1920`). Not for cooks, Functions-only people or the person who cancelled it.
- The answer is in place of the row: "Not sent yet · Clearing Smith 60th for everyone…" until the server has it, then "Cleared for everyone. Smith 60th is off the functions bar. Undo" (`a-pending-390.png`, `a-answer-390.png`). Undo for the person who cleared it.
- Then, on every screen through the functions listener: the band folds again (Orders 174 px to 50 px, `a-after-orders-*`), the strip leads with tonight's function (`a-after-prep-*`), Now and next and Coming up drop it (`a-after-home-390.png`). `#/fn` keeps the card: "Off the functions bar: cleared by Sam, 14:05." (`a-fn-390.png`).
- Data: `seen: { c: canAt, by, at }` on the booking, no version bump, first mark only; a Back on and a new cancel shows again. A new rule of about 1 kB [Inference], published before the client.

**B. Each person says Got it, on the row.** The notice is a message to each person, like Home's function card, and each person clears it with the Got it they already know.
- Until they say Got it: as today.
- **Got it** sits at the right end of the red row on the band, the place Confirm out already uses (`b-row-390.png`, `-768`, `-1920`); on the Coming up line in place of "+1 more" (`b-home-390.png`); at the end of the function's sheet, which the Prep strip opens (`b-prep-sheet-390.png`). One tap, anyone with a PIN session.
- The answer in place: "Got it. Smith 60th is off your screens, Ann. Undo" (`b-answer-390.png`). Then gone for that person on that device from the band, strip, Now and next and Coming up. One Got it also clears Home's cancelled card, and the reverse.
- It writes the mark Home's Got it already writes (`fnseen`, card `off`), so the chefs see who has and has not in the function's sheet (the existing Got it / Not yet list). No rules change [Inference: `fnseen` already allows card `off`].
- On a shared section screen it is the Got it of the person signed in there; the next person to sign in sees it until they say Got it.

**C. Time makes it quiet, no tap.** Loud only while it can still stop a mistake.
- Loud, exactly as today, for 3 hours after the cancel (the window the band already uses for Changed).
- Then quiet: on the band a plain row after tonight's functions, "Cancelled · Smith 60th · was 18:30, 7 platters. Do not send.", and the minus works (`c-recipes-390.png`, `-1920`); on the fold pages the folded line names it after tonight's function, or counts it in "+1" on a phone (`c-orders-390.png`, `-768`, `-1920`); the Prep strip leads with tonight's function and says "+1 cancelled" (`c-prep-390.png`, `-768`, `-1920`); Now and next lists it last, not hot.
- Gone from the band, strip and Now and next at its first round time. The Coming up line names a cancellation only for the 3 hours after it, then moves on to the next live function (`c-home-390.png`).
- No tap, write, read or rule.

### Measured (Preview, click-test stand-in, commit `f5e57a7`, cook Ann unless noted, touch, `previews/measures*.json`)

| | Today | A | B | C |
| --- | --- | --- | --- | --- |
| Taps to clear it | Cannot | 2 (a chef, once, for everyone) | 1 (each person) | 0 |
| Band on Orders, 390 px | 174 px, minus off | 174 px until cleared, then 50 px | 174 px until Got it, then 50 px for that person | 50 px folded once 3 hours have passed |
| Prep strip leads with | Cancelled, do not send · S… (+1) | the same until cleared, then 19:00 Jones wedding | the same until Got it, then 19:00 Jones wedding | 19:00 Jones wedding, "+1 cancelled" after 3 hours |
| Prep lines on the 390 px first screen | 6 | 6 | 6 | 6 |
| Coming up line | Do not prep: Brown wake | the same until cleared | Got it on the line | the next live function after 3 hours |
| New writes | | 1 per cancellation | 1 per person per cancellation (existing `fnseen`) | 0 |
| New reads | | about 1 per open device per clear (listener) | 0 | 0 |
| Rules | | new, about 1 kB [Inference] | none [Inference] | none |
| Pull requests | | 2 (rules first, then the book) | 1 | 1 |
| Relearning | chefs: one button in the sheet | everyone: Got it on the band | none |
| Leading risk | | a chef clears it before the cook who prepped from paper has seen it | a shared screen: the next person still sees it until their own Got it | a cancel made yesterday is quiet all of its day |

Prep lines counted as fully visible `li.nb-row` (the baseline's count used a wrong selector and read 0). Orders has two lines in this fixture, so its line count shows nothing. Not measured: the Implemented app (none is built), Extra large text, reading distance on the section screen, contrast of the quiet row.

### How they differ

| | A | B | C |
| --- | --- | --- | --- |
| Who clears it | a chef, for everyone | each person, for themselves | nobody: time |
| Where the action is | the function's sheet (2 taps) | inline on the row and the line (1 tap) | none |
| What is stored | a mark on the booking, new rule | the existing per-person mark | nothing |
| What the cook sees after | nothing (gone) | nothing, after their own tap | a quiet row until its first round |

### Scores (seven fresh reviewers, opus, out of 10, role-based analysis of Preview stills)

| Reviewer | A | B | C | Ranking |
| --- | --- | --- | --- | --- |
| Cook | 6 | 4 | 7 | C, A, B |
| Head chef | 7 | 4 | 6 | A, C, B |
| Skeptic | 5 | 3 | 6 | C, A, B |
| New starter | 7 | 5 | 4 | A, B, C |
| Keeper | 7 | 4 | 5 | A, C, B |
| Kitchen screen designer | 7 | 5 | 6 | A, C, B |
| UI and UX designer | 6 | 4 | 7 | C, A, B |
| **Total** | **45** | **29** | **41** | A first for 4, C first for 3, B last for all 7 |

All seven said the designs differ structurally (who clears it, where the action is, what is stored).

**Why not B (7 of 7):** on a shared section screen the person signed in clears it for everyone reading that screen; its marks live on one device and `fnseen` is never read back, so "off your screens" and "your chefs see who has said Got it" are not true in the source (`huKey()`, `seenHTML()` draws nothing for a cancelled booking: Checked in source by the keeper and skeptic); Got it would mean two things (Home's card and the band); the white Got it is louder than "Do not send".

**Why not C as drawn (6 of 7):** its 3-hour quiet dropped the name and "Do not send" 4.5 hours before Smith 60th's first round: the Orders fold said only "+1" at 390 px and the strip's "+1 cancelled" measured 1.76:1 (Reproduced in Preview, screen designer and skeptic). Leaving at the first round would drop "Do not send" for the 19:15 round (keeper).

**Why not A alone:** until a chef gets to the sheet it is today's red strip all shift, with tonight's function behind "+1" (cook, screen designer). Two filled orange buttons in the sheet (UI and UX, keeper). Three names for one thing: "Clear from the screens", "Cleared for everyone", "functions bar" (new starter). `a-fn-390.png` drew the red row above "cleared by Sam" (a preview fault, fixed in the mix).

### The mix

| Source and part | Take or reject | Principle | Kitchen benefit | Conflict or cost | Evidence |
| --- | --- | --- | --- | --- | --- |
| C: tonight's live function leads the band and strip, the cancellation second | Take (7 of 7) | Flighty | the strip says what is really on tonight, all day | none: a `stripItems()` and `bandRows()` order change | `c-prep-*`, `c-recipes-*` |
| C: the cancellation named, with "Do not send", never a bare "+1" | Take (repair asked by 5) | Flighty, Headspace | the pass keeps its warning | at 390 px one line has to fit both: a red "1 cancelled" pill in the band's Cancelled colours (about 6.6:1 [screen designer]) | `m-prep-*` |
| C: the 3-hour timer | Reject (6 of 7) | Flighty: end on a real time | | | `c-orders-390.png` |
| C: gone at its first round | Reject: keep today's end of window | Things 3 | covers a second round | | keeper, source |
| A: a head or sous chef clears it for everyone, in the sheet's last row | Take (5 of 7; skeptic against, UI and UX only if it just ends it early) | Linear (same place as Cancel), Chef first | the kitchen signs it off once; the head chef's ask | a new rule branch, 2 pull requests, emulator tests | `a-sheet-*`, keeper |
| A: Not sent yet, then Cleared for everyone with Undo | Take (6 of 7) | Duolingo | never says done before the server has it | | `a-pending-390.png`, `a-answer-390.png` |
| A: the `#/fn` line saying who cleared it and when | Take | Airbnb | status and reason together | | `m-fn-390.png` |
| A: a filled orange button and the words "functions bar" | Reject | Headspace, Linear | one name for the action: Clear for everyone; a plain button | | new starter, UI and UX |
| B: Got it on the band, the line and the sheet | Reject (7 of 7) | Headspace, Duolingo | | a second meaning for Got it; untrue words | keeper, skeptic |

All three together was rejected by every reviewer who assessed it: three ways for one notice to leave, three times the tests.

**Combined preview:** `previews/m-*.png` (`m-orders`, `m-prep` at 390, 768 and 1920; `m-sheet` at 390 and 768; `m-pending`, `m-answer`, `m-after-orders`, `m-after-prep`, `m-fn`), measurements in `previews/measures-m.json`.

| Mix, measured (Preview) | Today | Mix before a clear | Mix after a clear |
| --- | --- | --- | --- |
| Prep strip, 390 px | Cancelled, do not send · S… +1 (44 px) | two lines (73 px): 19:00 Jones wedding · All: 4 × Antipasto, 3 × Pi…; then Cancelled do not send · Smith 60th | 19:00 All: 4 × Antipasto, 3 × Pizza · Jones wedding (44 px) |
| Prep strip, 768 px | the same (44 px) | two lines (59 px) | one line |
| Prep strip, 1920 | the same | tonight's function, then "Cancelled do not send · Smith 60th" | tonight's function |
| Band on Orders, 390 px | 174 px, cancelled first, minus off | 174 px, tonight's function first, minus off | 50 px fold, minus on |
| Taps to clear | cannot | 2 (a chef: the row, then Clear for everyone) | |
| Prep lines on the first screen, 390 px | 6 | 6 | 6 |

**Focused follow-up on the combined preview** (the two reviewers whose findings the mix changes, on `m-*`):
- Screen designer: contrast Works (the Cancelled pill 6.6:1, the plain Clear for everyone button 16.9:1 at 185 x 44 px, its line 6.7:1; Preview pixels). One coherent flow Works: one clear in one place, the same Cancelled tag and words on the band, strip, sheet, answer and `#/fn`, the plain Clear does not compete with the filled Open the full sheet. Needs work: a one-line strip at 390 px cut tonight's name ("19:00 All: 4 × Antipa…") even before the pill, because the platters come first. Repaired in the preview: the name first, and on a phone and the tablet a second line for the cancellation while it is up (`m-prep-390.png`, `-768`; the label and chevron placement there is a preview shortcut). Needs work: the band goes 174, 160, 172, then 50 px through a clear, so a list can move under a finger; the build keeps the band's existing rule of not resizing while a finger is down. Reading 11 px letters from the bench at 1920: Not evidenced, unlikely [Inference].
- Skeptic: the objection stands, narrower. The service view never lists a cancelled booking, so after a clear only `#/fn` and paper say "Do not send". It falls away if nobody sends function platters from a printed run sheet or prep sheet; otherwise Clear should make it quiet (a plain line after tonight's function, the band folds, no red) rather than gone until its last round. New Risk / Not evidenced: the person who cancelled clears it themselves, so nobody else ever sees it loud; repair: the rule refuses `seen.by == canBy` and the button is not shown to them, with an emulator test.

### Recommendation

**Recommend the mix: C's order + A's chef clear, keeping today's end.**
1. All day, tonight's live function leads the functions band and the Prep strip. A cancellation for today stays, red and named ("Cancelled, do not send · Smith 60th"), second. On a phone and the tablet the Prep strip takes a second line for it while it is up, instead of hiding either behind "+1".
2. A head or sous chef taps the cancelled row and, at the end of its sheet, **Clear for everyone** (a plain button). It says Not sent yet until the server has it, then "Cleared for everyone" with Undo for them. Then it leaves the band, the strip, Home's Now and next and the Coming up line on every screen. Not for cooks, Functions-only people or the person who cancelled it. `#/fn` keeps the card: "Cleared for everyone by Sam, 14:05."
3. Nobody clears it: it ends exactly when it does today.

Why it beats the rest: it fixes what all seven saw (tonight's function hidden all day) for every screen with no tap; it gives the head chef the kitchen sign-off he asked for, in one place, with honest feedback and Undo (Flighty, Duolingo, Linear); it keeps "Do not send" until someone who runs the kitchen has seen it, which C's timer did not. B adds a second meaning for Got it and words the code cannot keep. Main downside: a new rule on bookings (about 1 kB of the 22 kB headroom [Inference]) and two pull requests, rules first; and after a clear only `#/fn` and paper say "Do not send".

Unresolved before building: the paper question below; the band's height change through a clear; Extra large text and long names on the two-line strip; keyboard focus and the failure state of Clear (Not evidenced); the emulator checks the keeper listed (chef only, never the canceller, first mark per `canAt`, Undo after a mark, a form save carrying `seen`, the 12-line 8-round booking, compiled size).

Departures for the head chef's choice: the 19 Nov decision (a cancellation leads the strip) and the 26 Nov decision (a cancellation keeps the band open, with no way to clear it) both change.

### Questions for the head chef

1. The mix as recommended, A alone, C's order alone (no clear, one pull request, no rules), or another mix?
2. Who may clear it: a head or sous chef who did not cancel it (recommended), any head or sous chef, or anyone in the kitchen with a PIN?
3. Do function platters ever go out from a printed run sheet or prep sheet? If yes, Clear makes the row quiet, not gone, until its last round.

### Chosen (head chef, 9 Dec 2026)

- **The recommended mix:** C's order plus A's chef clear, keeping today's end.
- **Who may clear it: anyone in the kitchen** with a PIN session, not Functions-only people. Broader than the council's recommendation (a head or sous chef who did not cancel it). The person who cancelled it may clear it too.
- **Clear means gone:** no function platters go out from a printed run sheet or prep sheet, so the skeptic's remaining objection falls away.

### Built (9 Dec 2026)

As chosen, with these details:
- The answer after a tap is the book's usual answer line with Undo (as Cancel does), and the sheet keeps **Undo clear** for two minutes, rather than an answer drawn in place of the band row as the preview showed. The words are the same.
- On a phone the strip's second line measures 57 px in the implemented app (the preview's shortcut drew 73 px).
- The strip names tonight's function before its platters on every day, as the chosen preview did, so a phone cuts the platters, never the name.
- Contract and tests: `docs/function-cancellation.md` (Clear for everyone), `tests/fn-cleared.test.js`, `tests/rules/rules.test.mjs` (clear:), `tests/proofs/cancelled-fn-clear.proof.js`.
