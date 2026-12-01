# Pings for everyone on a locked kitchen screen, and missed pings

Service council brief, started 1 December 2026. The head chef chose the direction (A and B, the shared tablet at the pass) after seeing three options in chat. The proposal is [proposal.md](proposal.md); every reviewer got [evidence.md](evidence.md) and today's screenshots in `shots/`. This is role-based analysis, not research with staff.

## Round 1: should we build it?

**Verdict: Build (3 of 5).** The cook mid-service, the new starter and the head chef said Build. The skeptic and the keeper of the book said Build smaller.

### Each reviewer in one line

| Reviewer | Verdict | Main point | The one change |
| --- | --- | --- | --- |
| Cook mid-service | Build | A is the real win: 0 taps on a locked tablet, and the room beside the PIN card is empty today | Missed pings only in the first start sheet of the day and as the bell dot; no sheet on later sign-ins |
| Head chef | Build, A first, B small | Only A fixes a timed job with nobody signed in; B reaches only someone who signs in before the job is due | The lock screen says when it last checked pings, or that it could not |
| Skeptic | Build smaller | One reported miss; nobody owns a lock screen ping (no Got it); the screen may not stay awake | A as a nudge from pings the screen already read while someone was signed in: no rules change, no listener |
| New starter | Build | A ping under "Sam, enter your PIN" reads as Sam's; a missed ping with a vague "earlier today" may be done twice or not at all | Below the PIN card, never over it: "For everyone, 13:50, on until 14:20"; missed: "Missed, sent 13:50. Check it is still needed." |
| Keeper of the book | Build smaller | B as written misses a second sign-in; the access change cannot be turned off from elsewhere; a dead screen looks like a quiet one | A narrow rule (Everyone pings, not removed, still on) and an admin list of screens with Turn off |

### Disagreement

- **Read live or remember.** The skeptic (and, as an option to test, the head chef) would have the locked screen use only the pings it read while someone was signed in: no rules change, no listener, but blind to a ping saved after the last sign-in or after a reload. The cook, the new starter and the keeper accept a narrow read for a screen the head chef turns on.
- **How loud B is.** The cook wants no sheet on later sign-ins (the tablet locks every 10 minutes). The skeptic and the keeper show that the first-sheet-only rule misses the case the head chef reported.

### Leading Break-it findings

| Scenario | Expected | Observed or hypothesis | Evidence | Repair or check |
| --- | --- | --- | --- | --- |
| A cook had today's start sheet on the tablet at 09:00, the idle lock comes, a ping is due at 14:00, they sign in again at 14:40 (or sign in only to tick) | The missed ping shows | Nothing: the start sheet opens once per person per device per day (`lk.board.<id>`), and a tick-only sign-in gets only Safety, Allergen and Off pings | Risk, source review (`noteMaybePop()`), skeptic and keeper | B checks for a missed ping on every sign-in, not only the start sheet; a click test of both paths |
| Ann reads the ping on her phone, then signs in on two other screens | Seen once | Got it is kept per device (`lk.note.seen.<id>`), so it comes back, with the sound, on each screen | Risk, source review, keeper and skeptic | Bound B: a ping that ran out while this screen was locked, shown to the next person in on this screen |
| The screen's read is refused or answers from an empty cache (site data cleared, switch off, PIN move, no signal) | "Pings could not be checked" in words | Nothing shows, the same as no ping: a dead screen looks quiet | Risk / Not evidenced, head chef, skeptic and keeper | A "Checked 14:02" or "Could not check pings" line; client tests for refusal, no signal and reload |
| Ann signed in with a ping just for her, then the idle lock | Only Everyone pings on the lock screen | `privacyLock()` does not clear `S.notes` (only `leave()` does, js/prep.js line 1838, checked): a lock screen view built from `S.notes` could show her ping | Checked in source; display not built | The lock screen uses its own list of Everyone pings only; a client test |
| The head chef set the ping sound to Off; the tablet reloads at 04:00 and is locked all morning | No sound | With no kitchen settings, `pingSound()` falls back to the Pass bell | Risk, source review, keeper | The screen knows the sound and the on/off setting from somewhere it may read; a test |

### Costs the proposal left out (keeper)

- The backup and the kitchen PIN move must copy, or deliberately skip, the new screen records, or every turned-on screen goes dark after a PIN move.
- The lock probe needs a check that a signed-out device without the record still cannot read pings.
- Rollback must publish the old rules again; reverting the code leaves the looser rule.
- `until >= today` also matches removed pings and repeating ones to 2099; a listener started on every lock reads them all each time. One listener kept for the day costs less.
- Extend `ping-life.test.js` rather than add a new click test file.

### Not evidenced yet (for round 2 and the build)

- Whether the pass tablet's screen stays awake while locked. The book holds the screen on only with a recipe open (`docs/keep-screen-on-options/brief.md`).
- Whether the sound plays on the real tablet after the 04:00 reload and after an update reload, untouched since (a known browser limit, `docs/ping-sound.md`).
- Where the cook who does the gaming snacks stands at 15:00 (the routine is "Gaming snacks: 15:00 and 21:00" in the team notes template, js/prep.js line 12912).
- Every "after" claim (0 taps, no lines lost) until the designs are drawn and measured.

### Carried into round 2

1. The ping sits beside or below the PIN card, never over it. PIN entry stays first.
2. It says who it is for and its real time ("For everyone, 13:50, on until 14:20").
3. A line in words says when the screen last checked, or that it could not.
4. B works on any sign-in where the ping was missed, without piling up across devices, and without a new sheet on every sign-in.
5. A missed ping says when it was sent, so nobody does it twice.
6. The lock screen view uses its own list of Everyone pings, never a person's pings.
7. The sound and the on/off setting are honoured on a locked screen.
8. The head chef can see and turn off every screen that has it.
