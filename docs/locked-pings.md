# Pings on a locked kitchen screen, and missed pings

Head chef, 1 December 2026: shift pings for everyone were missed (the gaming room snacks at 15:00) because nobody was signed in when they came up. After the service council he chose the mix M ([brief](locked-pings-options/brief.md), [decision](head-chef-decisions.md)). This note is the contract.

## What the team sees

- **A screen turned on** (Settings, This phone, **Pings when locked**, the head chef only, signed in on that screen): while nobody is signed in on it (the PIN card, Who are you?, the signed-out Home), a panel beside the sign-in card shows the pings for everyone that are on now, in their 30 minutes. Each ping says "For everyone · sent 15:00 · from Sam". The panel ends "Checked 15:05. Your own pings show after you sign in." The ping sound plays once as each ping comes on. From 700 px the panel is beside the card; on a phone it is below. The card never moves.
- **Nothing on:** one quiet line, "No pings for everyone on now. Checked 15:05."
- **Could not check:** "Could not check pings since 14:58. Sign in to see them." (no signal, or an answer only from the copy in memory; at the start it waits up to 10 seconds for the server, "Checking pings for everyone..."). **Refused:** the screen reads its own record once. Gone (turned off from another device, a kitchen PIN move): it forgets its switch and shows nothing. Still there (the rules not published yet): "This screen cannot check pings. The head chef can turn Pings when locked on again in Settings.", asked again every 30 minutes. Neither ever reads as "no pings".
- **Pings for one person never show** on a lock screen, and nobody's own pings from before the lock either.
- **Several missed pings** stay one line: the newest, the earlier ones in a fold under it ("2 more missed pings"), and **Got it, all 3**.
- **A missed ping:** a ping for everyone (or for the person signed in) whose 30 minutes ran out today, that nobody read or put off on this device (anyone's Got it or Close here), shows as one line at the top of the page the next person lands on (Home, Prep, Orders, Wastage, Transfers): "Missed ping, sent 15:00. ... Nobody read it here. Check it is still needed." with an outline **Got it**. Got it takes the line away at once, writes the same read receipt as the sheet's Got it, and clears it for this device: the first person in on a shared screen, the owner on a phone. A ping shown only on the lock screen, or wiped by the idle lock before anyone tapped Got it, still counts as missed (head chef, 1 Dec 2026). A ping the signed-in person wrote is never missed for them.
- **Turning a screen off:** the same Settings row lists every screen that has it on, with **Turn off**. On the head chef's own phone the list is under Notifications, **Kitchen screens with pings**.

## Data, reads and rules

- `pingscreens/<the screen's anonymous device id>` `{ by, at, name, v: 1 }`. Written only by the head chef signed in on that screen (their own PIN session there) or the admin; listed and deleted by the head chef (from any device) or the admin; read by that screen itself. Not `screens/`: that name holds the removed Screens row's old records (26 Nov 2026), which every device that signed in then saved.
- `notes` (pings for everyone) are readable by a device that has a `pingscreens` record, as well as by a live personal session (`firestore.rules`, `pingScreen()`). Nothing else changes: `directnotes`, the read receipts, `config/main` and every other collection still need a personal session. This is the one exception to the 25 Oct private-access rule ([private kitchen access](private-kitchen-access.md)).
- **Reads.** A turned-on screen keeps one listener on `notes where until >= today`, kept for the kitchen day and outside `stopLive()` and the access epoch, so a lock does not restart it: the pings for everyone not ended yet once when it starts (a new day, a reload, or 5 minutes after a refused or failed answer; repeating pings run to 2099 and count), then 1 per change. The Settings list reads the records once when the row opens (one per screen, at least one). The missed line reads nothing: today's pings are already on the phone.
- **On the phone.** `lk.pingscreen.v1` `{ uid, pin, on, sound, feat }`: the switch, and the ping sound and pings on/off this screen last saw while someone was signed in (a locked screen cannot read the kitchen settings). Out of date with another device id or kitchen PIN; honoured only on a shared screen. `lk.pingscreen.rang`: the pings already rung today. `lk.note.had`: the pings Got it or Close read or put off on this device today. `lk.note.miss`: the missed lines Got it cleared today.
- **Backups and the PIN move** skip `pingscreens` on purpose: a record is a device binding, like `sessions`. After a PIN move the head chef turns each screen on again.

## Known limits

- The pass tablet must stay on and plugged in (the head chef confirmed it does). A screen that sleeps shows nothing and plays nothing.
- After the book reloads itself (04:00, an update) the panel comes back by itself, but the browser plays no sound until someone taps the screen ([ping sound](ping-sound.md), known limits).
- Got it on the missed line is per device: someone who read the ping on their phone may see it again on a shared screen they sign in to later.
- The Operandio cooling reminder still needs someone signed in ([open work](open-work.md)).

## Code

`js/prep.js`, "Pings on a locked kitchen screen, and missed pings": `lpWatch()` (the listener), `lpInner()` and `lpPaint()` (the panel, drawn in place so the PIN card is never redrawn), `lpRing()` (the sound), `lpTick()` (once a minute, from the settings listener and after a sign-in or lock), `lpSetOn()`, `lpOff()`, `lpLoadAll()`, `lpInfo()` (Settings), `missedNotes()`, `missedHTML()`, `missedGot()`. `noteMarkSeen()` and `noteOffSet()` mark `lk.note.had`. `js/app.js`: `lockPingsRow()` in Settings, the panel under `signInBlock()`, `#hm-missed` on Home (repainted by `homePaint()`). `css/app.css`: `.lp-*`, `.hm-missed`.

## Tests

`tests/locked-pings.test.js` (the switch, the panel at 390, 768 and 1920, the sound once and Off, a personal ping never shown, nothing on, refused and no signal in words, the missed line on Home and Prep, once per screen, a ping wiped by the idle lock, read on a phone, a ping the person wrote, a cook with no switch, Turn off from the head chef's phone). `tests/rules/locked-pings.test.mjs` (who may turn a screen on, list and turn off; a locked screen reads pings for everyone and nothing else; an old Screens row record grants nothing), rows in `tests/rules/client-shapes.test.mjs`, three lock probe checks in `tests/rules/probe-checks.mjs`.

## Publish order and rollback

The rules are looser (a new read for a device with a record): publish them first with **Publish rules** from the branch, check the Lock probe passes, then merge the client. Old clients never write a record, so nothing reads through the new rule until the new client is live. Rollback: revert the client in its own pull request, then publish the rules without `pingScreen()` and the `pingscreens` block (stricter, after the client). The records can stay; they grant nothing once the rule is gone.
