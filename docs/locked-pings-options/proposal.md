# Proposal: pings for everyone on a locked kitchen screen, and missed pings wait for the next person

Round 1 proposal for the service council, 1 December 2026. No code yet. Source commit and contract excerpts: [evidence.md](evidence.md). Screenshots: `shots/` (Implemented app, test stand-in, synthetic data).

## The problem in the kitchen

The head chef, 1 December 2026: "it was totally stupid of me to think people are constantly logged in ... the shift pings come through when there is noone logged in, so it happened that we've missed important gaming snacks due to not coming up when noone is logged in". The gaming room snacks are a real job with a time on it; the ping for it was missed.

Who has it: everyone on shift. How often: not measured. The head chef reports at least one missed job. The book keeps per-person Got it receipts (`notes/<id>/seen`), but nobody has counted pings that no one read.

The head chef chose the direction after seeing three options (chat, 1 Dec 2026): **A** (pings for everyone show on a locked kitchen screen) and **B** (a missed ping waits for the next person), not C (pushes to staff phones). The screen left on at the pass is **the shared kitchen tablet** (768 px).

## Why it happens today (source review, `js/prep.js` and `firestore.rules` at the source commit)

1. **A locked screen cannot read pings.** `notes` read needs `kitchenRead()`: a live personal PIN session on this device (private kitchen access, 25 Oct 2026). `loadNotes()`, `todaysNotes()` and `noteMaybePop()` all return early without `kitchenAccess()`.
2. **The pass tablet is locked most of the day.** A shared screen locks 10 minutes after the last touch (`SHARED_MS`), deletes its session document and shows the last person's PIN card (`shots/today-locked-prep-768.png`) or, on Home, the signed-out Home (`shots/today-locked-home-768.png`).
3. **A ping that did pop up is wiped by that lock.** `privacyLock()` calls `noteClose('shut')`. The 10 minutes count from the last touch, not from the pop-up: last touched at 13:51, a 14:00 ping is on screen for about a minute.
4. **Signing in later does not bring it back.** A ping is on for 30 minutes from its pop-up time, then gone for everyone (head chef, 24 Oct 2026). `todaysNotes()` only returns pings inside that window, so the start-of-shift sheet of a cook who signs in at 14:35 does not show a 14:00 ping.
5. Personal phones lock at 04:00 until the person's first PIN that day (not in scope: the head chef did not choose pushes).

## The change

**A. A locked kitchen screen shows the pings for everyone that are on now.**
- Only on a shared kitchen screen the head chef turns it on for (a new head-chef-only switch in Settings, beside This screen's section). Personal devices and screens not turned on are unchanged.
- While the screen is locked (the PIN card, Who are you?, the signed-out Home), a ping for everyone that is on now (its 30 minutes) shows on the lock screen with the kitchen's ping sound, and goes when its 30 minutes are up. Pings to one person (`directnotes`) never show there.
- Nobody is signed in, so there is no Got it on the lock screen. The next person who signs in still gets their usual start-of-shift sheet.
- Server: a new head-chef-written record for that screen's anonymous device id, and `notes` (Everyone pings only) readable by a device that has it. This is a looser rule: published before the client.
- A locked screen cannot read the kitchen settings (`config/main`): not the pings on/off setting, not the sound, not the stamp that tells phones a ping was just saved for today. So the locked screen keeps one listener on today's Everyone pings (`until >= today`) and uses the last sound and setting it saw while someone was signed in.

**B. A missed ping waits for the next person.**
- When someone signs in later that day, a ping for everyone (or for them) whose 30 minutes ran out before they signed in, and which they have not read, shows in their start-of-shift sheet as earlier today, until they tap Got it.
- No rules change and no new reads: today's pings are already in memory (`until >= today`).
- Got it writes the same read receipt the head chef already sees.

Not in scope: pushes to phones (C), the Operandio cooling reminder (same gap, separate decision), anything on a personal phone's 04:00 lock.

## Approved decisions this changes (the head chef's to confirm)

| Decision | Today | Proposed |
| --- | --- | --- |
| Private kitchen access, 25 Oct 2026 | Every kitchen read needs a live personal PIN session (exceptions: delivery receipts for all logins) | Add one exception: Everyone pings, read by a kitchen screen the head chef turned on |
| A ping is on for 30 minutes, then gone for everyone, 24 Oct 2026 | Signing in after the 30 minutes shows nothing | A person who signs in later that day and has not read it gets it once, marked earlier today |
| Nothing pops up over Who are you?, 23 Oct 2026 | No ping on any lock screen | A locked kitchen screen that is turned on shows the ping (how it shows is the round 2 question) |

## Cost

- **Reads.** A: one listener per turned-on screen while it is locked: the Everyone pings with `until >= today` on each start (pings set to repeat run to 2099, so they count), then 1 per change; a reconnect after a long sleep reads them again. The number of active pings is not measured; at 10 it is about 10 reads per lock, so a tablet locked 30 times a day is about 300 reads, under 1% of the 50,000 a day. B: none.
- **Writes.** A: one when the head chef turns a screen on or off. B: the existing Got it receipt.
- **Files.** `firestore.rules`, `tests/rules/` (emulator checks, client shapes, the lock probe), `js/prep.js` (the lock screen piece, the listener, the earlier pings in the start sheet), `js/app.js` (the Settings row), `js/device.js` (the screen's local flag), `css/app.css`, click tests (new file, and `ping-life.test.js`, whose 11:00 "gone for everyone" check changes for a later sign-in), `tests/read-budget.test.js`, docs.
- **Risk.** An access change: a lost or stolen pass tablet could read Everyone pings (past ones included) until the head chef turns it off. Pings to one person, config, prep lists and everything else stay closed. Sound only plays where the browser has been touched since the book opened (`docs/ping-sound.md`, known limits).

## Main task, taps and lines (Implemented app today; after is a hypothesis to measure)

Main task: a cook at the pass learns of a ping for everyone.
- Today, tablet locked: not possible until someone signs in (1 tap on a name or none for the last person, 4 digits), and only inside the ping's 30 minutes. After that: never.
- After A: 0 taps while locked and the ping is on. After B: someone signing in later that day sees it in their start sheet (the sign-in they already make).
- Lines on a 390 px phone: no change (A is only on turned-on shared screens; B adds rows to the start sheet only when a ping was missed).

## Design-reference principles to test

- **Flighty:** what matters now, with its real time, from data the screen may read; no polling or listener just for the look (the listener is the cost to justify).
- **Headspace:** calm, short words a new starter understands on a lock screen nobody is using.
- **Duolingo:** honest feedback: a lock screen ping is not "read"; Got it after sign-in is.
- **Things 3:** today's missed pings distinct from ones on now.
- Not relevant: Todoist (no entry), Airbnb (no booking context), Linear (no navigation change).
