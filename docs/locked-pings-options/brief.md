# Pings for everyone on a locked kitchen screen, and missed pings

**Chosen, 1 December 2026: M.** The head chef chose the recommended mix: B's live panel beside the sign-in card on a screen he turns on, and B's one-line missed ping, with A's ping row and quiet line and C's sent time. His answers: the pass tablet stays on and plugged in; the gaming snacks ping repeats and was saved ahead; a ping shown on the lock screen still counts as missed for the first person in on that screen. See [Chosen](#chosen) at the end.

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

## Round 2: designs

### The design frame (UX and interaction designer, before anything was drawn)

1. **Must stay visible.** Locked: the PIN card, the names and Kitchen sign in stay where they are; an arriving ping never moves the PIN boxes. The ping shows "For everyone", the head chef's words in full, the time it was sent, and the checked line. Keep "on until" quiet: a ping that says "by 14:30" but ends at 14:20 reads as a deadline. After sign-in: the missed ping's words and sent time, with the main job still on screen.
2. **Loudness budget.** Only a ping on now, on a locked screen that is turned on: missing it loses a timed job. Big words, one sound when it arrives, no looping motion, and never louder than the orange Open the prep list. Everything else quiet.
3. **Devices.** Phone: A does not apply; B's missed row at 390 with a long ping. Tablet: about 310 px free beside the card, 580 px below; never over it. Section screen: about 800 px free beside; must read from the bench, but card text is about 13 px; reading distance Not evidenced. Laptop: the screen list and Turn off, with a mouse.
4. **Placements.** The ping: inline beside or below the card (no pop-up; Home needs its own spot); a charcoal band above (reads from afar, pushes the PIN boxes down); the existing sheet with no Got it (familiar, but a new pop-up on `#/prep` that needs the head chef's OK, and it breaks carried point 1). The checked line: always, quiet (honest, one line); or on failure only (no noise, but a quiet screen stays ambiguous). The missed ping: a start sheet row (known, but on every sign-in it is a pop-up every 10 minutes, needs the OK); an inline line where they land (no pop-up, costs a Prep line at 390, the 19 Nov miss); the bell dot only (too quiet for a timed job). The switch: inline in Settings beside This screen's section, on that screen. The list: a fold in an admin room, or its own admin page.
5. **Fiftieth use.** A makes B fire nearly every time: nobody taps Got it on a lock screen, so a ping shown there runs out unread and comes back as Missed. Each design must say whether being shown on the lock screen counts. Also: the 15:00 and 21:00 snacks chiming on six screens. Not evidenced: that, screens staying awake, sound after 04:00, failed reads, several pings at once.

### The three designs

Previews are the real book in the click-test stand-in (synthetic data, 15:05 Queensland, Ann's shared session idle-locked at 15:04, the gaming snacks ping sent for 15:00) with each design's markup laid over it: `designs/preview.cjs`, `designs/a.cjs`, `b.cjs`, `c.cjs`, screenshots in `designs/shots/` (`<design>-<state>-<width>.png`; states: `pin` the last person's PIN card, `who` Who are you? with two pings, `home` the signed-out Home, `quiet` nothing on, `fail` could not check, `missed` the next person in at 15:40, `setting` the head chef's control). These are **Preview** measurements: the shell is real, the new piece is laid over it, and no state changes, sound or timing were exercised. The lock screen piece is drawn at 768 (the pass tablet) and 1920 x 1080 (a section screen); the missed ping also at 390 (a phone).

**A. What this screen already knows** (changes the least). No rules change, no listener, no switch. Every shared kitchen screen keeps the pings for everyone it read while someone was signed in (in memory, its own list, never a person's pings). When one comes on while the screen is locked, a quiet card in the existing ping row look sits **below** the sign-in card, with the sound once, and a line saying when the screen last checked ("Pings as of 14:54, when Ann last signed in. A newer one shows after the next sign-in."). After a reload it knows nothing and says so ("This screen has not checked pings since it restarted at 04:00. Sign in to check."). Being shown on the lock screen does not count as read: the next person to sign in **on this screen** gets a ping that ran out while it was locked, once, in the existing pings sheet ("Missed while the screen was locked", "Sent 15:00, when nobody was signed in here. Check it is still needed.", Got it).

**B. A live pings panel beside the sign-in** (rethinks the flow). The head chef turns a screen on in Settings on that screen ("Pings when locked", On or Off, beside How this device is used); Admin, People lists every screen that has it, with Turn off. A turned-on screen reads today's pings for everyone itself (a narrow rule, one listener kept for the day). While it is locked, a panel **beside** the sign-in card (below it on a narrow screen) shows the pings on now in large words (22 px on the tablet, 32 px on a section screen), the sound once, and **always** a checked line ("Checked 15:05. Pings for one person never show here."; "No pings on now. Checked 15:05."; "Could not check pings. Sign in to see them. Last checked 14:58."). Shown on the lock screen does not count as read: the next person in on this screen gets **one line at the top of the page they land on** ("Missed at 15:00 ... Nobody was signed in here. Check it is still needed.", Got it). No sheet.

**C. The ping takes the top of the screen** (removes the most friction, the loudest). The same live read and rule as B; the head chef turns a screen on from that screen and sees every kitchen screen on **an admin page** with Turn off. While a ping is on and the screen is locked, a **charcoal band across the top** shows it in words readable from the bench (30 px on the tablet, 44 px on a section screen), the sound once, and **I'll do it**: the cook signs in to take it, their Got it is recorded, and the band says who has it, on this screen, until its 30 minutes are up. Nothing shows when nothing is on; a failed check says so above the card ("Could not check pings since 14:58. Sign in to see them."). A ping nobody took goes to the next person in, once, in the existing pings sheet ("Nobody took this ping").

### How they differ

| | A | B | C |
| --- | --- | --- | --- |
| Where the pings come from | What the screen read while someone was signed in | Its own live read | Its own live read |
| Where the ping sits | Below the sign-in card | Beside the sign-in card | A band above it |
| How loud | Quiet, the ping row look | Large words in a bordered panel | Charcoal band, the largest words |
| Checked line | Always ("as of") | Always ("Checked") | Only when it failed |
| Who owns the ping | The next person in on this screen (sheet) | The next person in on this screen (one line) | Whoever taps I'll do it; else the next person in (sheet) |
| Turning it on and off | Not needed: every shared screen | Settings on the screen; a list in Admin, People | On the screen; an admin page of kitchen screens |

### Measured (Preview, `designs/shots/metrics-abc.json`)

| | Today | A | B | C |
| --- | --- | --- | --- | --- |
| Taps to see a ping for everyone on now, tablet locked | Sign in (a name, 4 digits), within 30 minutes only | 0, if the screen read it before the lock; else sign in | 0 | 0 |
| Taps to take it as yours | Sign in, Got it | Sign in, Got it | Sign in, Got it | I'll do it, then 4 digits (Got it recorded) |
| The sign-in card moves | | 0 px | 0 px (beside from 700 px; below on a phone) | Down 217 px at 768, 275 px at 1920; 418 and 534 px with two pings |
| New piece, height at 768 | | 201 px (two pings 303) | 250 px (two pings 423) | 201 px (two pings 402) |
| Prep lines on a 390 phone after sign-in with a missed ping (fixture of 6) | 6 | 0 while the sheet is up, 6 after Got it or Close | 3 until Got it | 0 while the sheet is up, 6 after |
| Extra taps for the missed ping | | 1 (Got it) | 1 (Got it), not blocking | 1 (Got it), only if nobody took it |
| Navigation levels | | none | none (a Settings row, an admin fold) | none (an admin page) |
| Build size | | 1 pull request, client only | 2 to 3: rules and their checks first, then the client | 3: rules, the admin page, the band and its take-it flow |
| Relearning | | None for staff | A panel on the lock screen | A band and a new button |
| New reads or rules | None. Departs from the lock clearing private data: Everyone ping text read under a session stays on the locked screen | One listener per turned-on screen for the day (its active pings once, then 1 per change, again after a long sleep); a narrow rule; screen records; lock probe, backup and PIN move | As B |
| Risk | Blind to a ping saved after the last sign-in, or after a reload (it says so) | An access change, a stolen tablet reads Everyone pings until turned off | As B, plus a loud band every 15:00 and 21:00 on every turned-on screen, and the PIN pushed down |

### Lead's contract fit (before scoring)

| Check | A | B | C |
| --- | --- | --- | --- |
| Surface purpose | Works: quiet paper, the existing ping row | Works: paper with the ink border of a ping row | Needs work: charcoal is for current live boards; a ping on now is live, but a band on a sign-in page is new |
| State meaning | Works: no Saved or read implied; "as of" in words | Works: "Checked" and "Could not check" in words, failure in `--bad-ink` | Needs work: "has it" is shown only on this screen, so other screens do not know someone took it |
| Words and exceptions | Works | Works | Works |
| Real contrast | Not evidenced (tokens only) | Not evidenced | Not evidenced (`--edge` on `--bar` to measure) |
| Relevant states | Ordinary, two pings, quiet, failed, missed drawn; sound, timing, reload Not evidenced | Same, plus the setting | Same; the take-it flow Not evidenced |
| Service continuity | Works: PIN first, no move | Works: PIN first, no move | Needs work: the PIN card moves down on every ping |

Departures for the head chef in every design: a ping on a locked screen (23 Oct), a missed ping after its 30 minutes (24 Oct); B and C also the 25 Oct access rule.

### Scores (out of 10, seven fresh reviewers; role-based analysis of Preview stills, nothing exercised)

| Reviewer | A | B | C | First choice |
| --- | --- | --- | --- | --- |
| Cook mid-service | 6 | 7 | 3 | B, with a quiet line for nothing on, an outline Got it and "Sent 15:00" |
| Head chef | 7 | 6 | 3 | A's remembered pings in B's place beside the card, with B's missed line |
| Skeptic | 6 | 5 | 3 | A's remembered pings with B's missed line and C's hiding when empty, once the tablet is known to stay awake |
| New starter | 6 | 8 | 4 | B with A's Safety look; "Your own pings show after you sign in." |
| Keeper of the book | 7 | 6 | 3 | A's remembered pings in B's place with B's missed line, plus a hold on updates while a ping is on |
| Kitchen screen designer | 6 | 7 | 4 | B with A's Safety row, an outline Got it and the sent time |
| UX and interaction designer | 6 | 7 | 4 | B with A's one quiet line instead of an empty panel |
| **Total** | **44** | **46** | **24** | B first for 4 of 7 |

**What all seven agree on.** Reject C's band and I'll do it: the PIN card moves 217 to 534 px under a cook's finger, and at 1920 with two pings Who are you? falls below the installed window; "has it" is known on one screen only. Take B's one-line missed ping, not a sheet (a sheet on Prep is a pop-up that needs the head chef's OK). Keep the PIN card first and still. No boxed panel when nothing is on. Keep the Safety and Allergen look. Say "sent 15:00".

**Where they split: where the pings come from.** Four want B's live read: it sees a ping saved or changed after the lock and survives a reload, and only a live read can honestly say "Checked". Three (the head chef, the keeper, the skeptic) want A's remembered pings: one client pull request, no rules change, no listener. The keeper and the skeptic found two ways the remembered version goes wrong: an update published at 15:05 reloads the locked tablet inside the 15:00 ping's 30 minutes and it forgets the ping, and a ping removed after the lock ("Gaming room closed tonight") still shows, with its sound.

### The mix of all three

| From | Part | Take or reject | Why, and the principle | Cost or conflict |
| --- | --- | --- | --- | --- |
| A | Remembered pings | Offered as the cheaper alternative, not in the recommendation | No reads or rules (Flighty: data the screen already has); but stale after an edit and lost at a reload | A hold on updates while a ping is on; the list must outlive Not me |
| A | The existing ping row, Safety's filled tag and tinted row | Take | One name, one look; the category meaning stays | None |
| A | One quiet line when nothing is on | Take | An empty board hides (9 Nov); Flighty | None |
| A | Missed ping in a sheet | Reject | A pop-up on Prep (service rules 2 and 3) | |
| B | Live read on a screen the head chef turns on | Take | Sees pings saved or changed after the lock; honest "Checked" | The access change: rules, screen records, lock probe, backup and PIN move, 2 to 3 pull requests |
| B | Panel beside the card from 700 px, large words | Take | PIN first and still; readable at 768 and 1920 | None measured; bench distance Not evidenced |
| B | One-line missed ping, Got it | Take, as an outline button | Inline is the start; loud only for a consequence | 3 of 6 lines at 390 until Got it |
| B | Settings switch on the screen, list in Admin, People | Take | The head chef can turn any screen off from elsewhere | One Settings row, one admin fold |
| C | Band above the card, I'll do it | Reject | Moves a live target; Got it is not "I'm on it" (Duolingo) | |
| C | Nothing shown when nothing is on | Take, as A's one quiet line | | |
| C | The sent time with the ping | Take | Airbnb: the time sits with the job | None |

All three together would mean two ways of owning a ping and a band fighting the panel. The recommended mix takes B's flow with small parts of A and C. It is one coherent layout: `designs/m.cjs`, shots `designs/shots/m-*.png`, measurements `designs/shots/metrics-m.json`.

### The combined preview M (Preview, same fixture)

| | Today | M |
| --- | --- | --- |
| Taps to see a ping for everyone on now, tablet locked | Sign in, within 30 minutes only | 0 |
| The sign-in card moves | | 0 px at 768 and 1920 |
| Panel height at 768 | | 280 px (two pings 456); nothing on: one 44 px line |
| Prep lines after sign-in with a missed ping, of 6 | 6 | 3 at 390 until Got it; 6 at 768 and 1920 |
| Extra taps for a missed ping | | 1 (Got it), not blocking |

Review status: a lead synthesis. Every part comes from a reviewed design or a part a scorer named; no new flow was added, so no follow-up review was run. It has not been scored as a whole.

### Recommendation

**Recommend M: B's live panel beside the sign-in card and B's one-line missed ping, with A's ping row and quiet line and C's sent time.** It covers the cases the remembered version misses: a ping saved or changed after the lock, and the book reloading itself (at 04:00, or an update from 15:05). Whether either caused the snacks miss is not known: if that ping repeats daily and was saved ahead, the remembered version would likely have caught it. The PIN card never moves. After a reload the ping shows again but plays no sound until someone taps the tablet (a browser limit, `docs/ping-sound.md`). The main downside is cost: an access change (Everyone pings, read by a screen the head chef turns on), its rules checks, and 2 to 3 pull requests before it helps.

The cheaper alternative the head chef, keeper and skeptic preferred is the same look on A's remembered pings: one pull request, no rules change, but blind to a ping saved or changed after the last sign-in on that screen, and it needs a hold on updates while a ping is on.

### Decisions for the head chef

1. M (recommended), or M on remembered pings, or another design.
2. The departures this needs: a ping on a locked screen (23 Oct), a missed ping after its 30 minutes (24 Oct), and for M the 25 Oct access rule (Everyone pings only, on screens the head chef turns on).
3. Does a ping shown on a lock screen count as seen? Recommended: no. The first person to sign in on that screen after it ran out gets the one line, once, and their Got it or Close clears it for that screen; a phone gets it once for its owner. The cost: a daily routine ping that runs with nobody signed in gives one line per turned-on screen. The other way (shown counts as seen on that screen) is quieter, but a ping nobody walked past is lost there.
4. Fact needed: does the pass tablet's screen stay on and plugged in all day? If it sleeps, nothing on the lock screen is seen and no sound plays.

### Break-it findings, round 2

| Scenario | Designs | Evidence | Disposition |
| --- | --- | --- | --- |
| An update published at 15:05 reloads the locked tablet inside a ping's 30 minutes | A | Risk, source review (`js/upkeep.js` `lkIdle()`, publish windows) | M's live read recovers after the reload; the remembered alternative needs a hold, with a click test |
| A ping removed or rewritten after the lock still shows | A | Checked in source (`privacyLock()` stops the config listener) | M's listener hears the change; a click test of an edit after the lock |
| A refused or cached listener looks like no pings; "Checked" freezes while nothing changes | B, M | Risk / Not evidenced | "Checked" only from a server answer, refreshed while the connection is healthy; "Could not check" in words; rules-emulator rows (no record, another device, staff-written record, missing `removed`, after midnight) and a client test |
| Not me clears the pings and the sound in memory | A, M | Checked in source (`leave()` clears `S.notes` and `S.config`) | M keeps its own list of Everyone pings, and remembers the sound and the on/off setting in the screen's device record |
| Two people take the same job on two screens | C | Not evidenced | C rejected |
| Off and held-back pings after a reload, with no kitchen settings | B, M | Risk, source review (`pingSound()`, `featOn()`) | The screen remembers both in its device record each time someone signs in; a test |

## Chosen

M, 1 December 2026 (`docs/head-chef-decisions.md`). Built as: the rules first (a screen record the head chef writes for this device, and pings for everyone readable by a device that has one), then the client (the Settings switch and the list of screens, the locked panel and its listener, the missed line). The contract is in [docs/locked-pings.md](../locked-pings.md).

### Built, and how it differs from the preview (Implemented app, test stand-in, 1 Dec 2026)

Screenshots in `built/`: `locked-pin-768.png` and `locked-pin-1920.png` (the last person's PIN card with two pings, Safety first), `locked-home-768.png` and `locked-home-1920.png` (the signed-out Home), `missed-390.png`, `missed-768.png` and `missed-1920.png` (a busy day of 20 prep lines, three pings missed by 21:35), `settings-1280.png` (Pings when locked with the list).

- **The sign-in card never moves** (checked at 768: same top with and without a ping, the panel to its right).
- **Lines lost to the missed line, busy fixture, until Got it:** 390 px 6 to 5, 768 px 11 to 8, 1920 x 1080 12 to 10 (the fold and Got it share one row under the words; with Got it on its own row it was 6 to 4 at 390, and Click tests caught a 390 phone keeping only 2 lines). The preview's fixture of 6 lines showed no loss at 768 and 1920; the real cost is 2 to 3 lines until one tap.
- **Several missed pings stay one line** (not in the preview): the newest, with "2 more missed pings" in a fold under it, and **Got it, all 3**, which writes each one's read receipt. Three stacked lines would have pushed the prep list off a phone.
- **The list of screens is in Settings**, not Admin, People: Pings when locked on the shared screen itself, Kitchen screens with pings under Notifications on the head chef's own phone.
- **A screen turned off from another device goes quiet:** refused, it reads its own record once and, finding none, forgets its switch and shows nothing. Only a screen whose record is still there (the rules not published yet) says "This screen cannot check pings."
- **Words:** the missed line says "Nobody read it here", not "Nobody was signed in here" (someone may have been signed in and not tapped Got it). A screen reader hears a ping when the pings on now change, not the Checked minute.
- **Code review** (medium): five findings fixed before release, three small ones fixed or answered; see the pull request.
