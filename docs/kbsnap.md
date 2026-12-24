# KBSnap, the Windows covers app

KBSnap (called KitchenSnap until 2 December 2026) runs in the system tray of the Windows kitchen screen. In the lunch window (default 15:45 to 16:00, when the ODM changes to the dinner shift) and at dinner (from 21:10, waiting for an empty pass until the last call at 21:30) it takes a picture of the ODM's **Current Shift Stats** box and sends one email a day with both pictures and the numbers read from them. Admins download it from Admin → Venue → Overview, **Download for Windows** (head chef decision, 30 Nov 2026). Since 6 Dec 2026 that button opens the newest public KBSnap.exe on kbsnap-updates, the same file as the install guide, so every new install gets the updater. The book's own copy (the `adminDownloads/kitchenSnap` document, filled by Publish rules) gave 1.8, which never updates; it is no longer read. It is not part of the book: it never reads or writes the book, and the book only hands out the file.

The service council on the dinner picture window and a council review of the whole of KBSnap for UI and UX (8 Dec 2026): [brief](kbsnap-council-options/brief.md). Advice only; nothing in KBSnap changed.

Settings and More settings by finger on the touch kitchen screens (8 Dec 2026, for 2.5): [brief](kbsnap-touch-settings-options/brief.md). The owner chose the mix, to be built as 2.5.

The tray icon and the Today card by finger (8 Dec 2026, for 2.5): [brief](kbsnap-tray-touch-options/brief.md). The owner chose the mix.

The other windows by finger, The last 7 days first (8 Dec 2026, for 2.5): [brief](kbsnap-other-windows-options/brief.md). The owner chose the mix and the recommendations. All three are built as KBSnap 2.5 (kbsnap pull request #21), merged and published on 9 Dec 2026 with 2.4 inside it; the measured sizes are in each brief.

Easier setup, Queensland public holidays and a screen off all day (9 Dec 2026, after 2.5): [brief](kbsnap-setup-ease-options/brief.md). The owner chose the mix, built as 2.6 (kbsnap pull request 23, published at 05:39 on 9 Dec 2026, kitchen PCs take it in their next quiet time); no copying of settings to another PC.

## Home page and privacy policy (6 December 2026)

Google needs a public home page and privacy policy before it will publish an app that sends Gmail; unpublished, the sign-in expires every 7 days. They are `kbsnap/index.html` and `kbsnap/privacy.html` on the book's site, named on the KBSnap project's Branding page in Google Cloud. Styled like the book by `kbsnap/kbsnap.css`; they load only the book's fonts and icon and are not in the saved shell. Change the privacy page when KBSnap starts using an account for anything new.

The privacy page also says, since 6 December 2026, what a problem report or idea sends to the KBSnap maker (version, computer name, sending address, the problem and the last 200 log lines; never pictures, covers, passwords or sign-ins; off in Settings) and that signed updates come from the public `KuschiKuschbert/kbsnap-updates` repository.

The install guide (6 December 2026) is a public page in the `KuschiKuschbert/kbsnap-updates` repository, served from its `gh-pages` branch at kuschikuschbert.github.io/kbsnap-updates. Its button downloads `KBSnap.exe` from the top of that repository's `main` (put there by Publish update) and the page shows each step with pictures: Keep and Keep anyway in Edge (real screenshots from a Windows test PC), the Chrome and Windows warnings, signing in, Check everything. The sign-in pictures come from the test recording with a made-up address. The Kitchen Book's KBSnap download and the KBSnap home page link to it.

The guide's KBSnap pictures were retaken on 1.9.3 on a Windows test PC (an Azure virtual machine). The all-green Check everything ran against a stand-in "Kitchen ODM" page in Edge: a dark screen with a Current Shift Stats box (112 items, 16 and 22 minutes), copied from the ODM pictures in KBSnap's tests. Real addresses and the Windows user name are painted over with kitchen@example.com and kitchen. Retake the pictures when the KBSnap session says Settings, More settings, the tray menu or Check everything changed.

## Version 2.2 (7 December 2026)

KBSnap is now on 2.5 (live 9 Dec 2026); what changed since is in its changelog and the briefs above.

KBSnap's own changelog has every version in the kitchen's words: `CHANGELOG.md` in the public `KuschiKuschbert/kbsnap-updates` repository, also opened from **More**, **What's new** in KBSnap's menu by the clock. Versions are named after events in Norse mythology (2.x is Ragnarök); the name is in the changelog and the log, not on the chef's screen. What matters for the book and the head chef:

- **Updates itself.** Every copy from 1.9 on looks for a signed new version every 6 hours and installs it in a quiet time, away from lunch and dinner. A version that keeps crashing puts the one before back by itself.
- **Signs in with the venue's own email** (Google, Microsoft or another email with an app password) and sends from it. It never sees the password.
- **Step-by-step setup (2.1).** A new computer opens a short setup instead of Settings: sign in, who gets the reports, which window is the ODM (a list of open windows with a picture of the chosen one and the numbers read from it), how to open the ODM if it is closed (with Try it), when lunch and dinner finish (turned into the four picture times), and closed days. A setup stopped half way opens at the same step next time. **More**, **Set up KBSnap step by step** runs it again.
- **Closed days each week (2.1).** On a usual closed day there are no pictures, just a short email at dinner time. KBSnap still looks at the ODM once then, and sends the real numbers if it shows items (a function on a closed day). **Closed today** and **Open again today** in the menu by the clock still work for one day.
- **The email (2.2)** says **items**, the ODM's own word ("No. of Items"; its "No. of Covers" stays at 0 and is not used). Dates read "Sat 5 Dec 2026". The heading compares with the same day last week ("631 items today (lunch 214, dinner 417). Up 48 on last Saturday (583)."). Monday's email starts with last week, compared with the week before. Each picture keeps its three boxes: items, kitchen time, front of house time. The data line for a later reader is still in the email, but hidden in the page source.
- **The kitchen screen (2.2).** Messages start with WAITING (orange), DONE (green) or PROBLEM (red). While dinner waits, a slim strip along the bottom keeps the dockets readable. A sign-in problem shows on the screen only before 11:00 or in the hour after lunch, never in service. The KB icon by the clock has a tick when all is good and ! when something needs a look.
- **Learns the kitchen.** Where the covers box and the "<" sit on this screen, the ODM's real shift change (Lunch shift ends moves earlier by itself only after the same early reset on two days), when the computer is usually turned off (a hint only), and a second look when a number is far from the usual.
- **Tells the KBSnap maker.** Problem reports, ideas from the menu, and from 2.2 a weekly "still running" note, all from the venue's own account. Off with problem reports in More settings.
- **The menu by the clock (2.2):** Open Settings, See the last 7 days, Closed today, and under **More** the rest (take the lunch picture now, send today's email now, set up again, the numbers list, KBSnap's notes, check for updates, what's new, send an idea). Sending now and Exit ask first.

**2.7 (live 13 December 2026):** step 1 of the kitchen's numbers in the book. Each report's hidden data line names the venue (`KBSnap data v1: pc=JVLEI132; venue=leichhardt; day=...`, still v1), and **Also send a copy to** sends each daily report as a blind copy to the book's mailbox (Leichhardt: kbkitchenbook+leichhardt@gmail.com). Both come from the KBSnap maker's signed venue list, so nobody changes the kitchen PC. The privacy page says so from 13 December 2026.

Older versions below are kept as history; their defaults and words (meals, a visible data line) are out of date.

## Version 1.8 (6 December 2026)

The 5 Dec dinner picture (21:05) showed two dockets still open on the ODM, E 417 against D 415, and 1.7 cropped it far too wide: its "at least half light" rule grew into the light docket cards. 1.8 is 1.7 with three changes:

- **Dinner waits for an empty pass.** The first look is at 21:10. With no docket showing, that picture is kept. With dockets showing, it looks again every 2 minutes. At the last call, 21:30, it sends the latest picture with a line such as "2 dockets still open at 21:30". Both times are settings (Dinner Cover from, and the new `DinnerLastCall` in `config.ini`). Head chef, 5 Dec 2026: no orders after 21:00, dockets cleared by about 21:30.
- **The crop stops at the box.** Dockets beside the box no longer widen it. Lunch gets this too, but does not wait: with all-day dining there can be dockets at 16:00.
- **A screen message** from 21:10, "Please leave this screen on", then "All done. You can turn off the screen." `ScreenMessage=false` in `config.ini` turns it off.

Upgrading from 1.7 keeps sending as before (the same built-in sending account). The PC keeps its saved dinner time, so set **Dinner Cover from** to 21:10 in Settings (the Leichhardt PC fired at 21:05 on 5 Dec). Tested on the Windows machine in GitHub Actions on the 5 Dec pictures: lunch 214 and 214, 20 and 29 min; dinner 417 and 415, 14 and 18 min, cropped to the box, 2 dockets counted. The source is in the owner's private `kbsnap` repository (pull request 2).

## Version 1.7 (5 December 2026)

Live at Leichhardt from 5 Dec 2026 (Publish rules run 47454841864, the kitchen PC on 1.7). The same day 1.4, 1.5 and 1.6 came off `KNOWN_BUILDS`.

1.6 was the first build to read text on the kitchen PC (no more "Windows answered in an unknown way"), but its Check everything at 09:24 on 5 Dec read no numbers and its picture cut off the D column. Two faults, both seen only with every number at 0 before service:

- **The picture stopped at the E column.** The box grows from its words to its edges, and stopped at the first column with any text. With no number read, the words ended at the labels, so the growth stopped at the yellow E. A column now counts as inside the box while it is at least half light (the screen outside is dark), and the box may grow as wide as the words or twice their height.
- **Windows reads the ODM's 0 as the letter O.** Right of the Items and Average Time labels only numbers sit, so a lone O there is 0. Anywhere else an O stays a letter.

Tested on the Windows machine in GitHub Actions on seven pictures: the six from 1.6 and the 1 Dec lunch box with every number replaced by the ODM's own 0 (taken from its No. of Covers line). All seven right, and the zeros picture is cropped to the whole box.

## Version 1.6 (4 December 2026)

1.4 and 1.5 still waited on Windows' text recognition by looking it up while running, and were never tried on a Windows machine before they went out. The kitchen PC's 4 Dec report (still 1.3) read nothing. 1.6 joins 1.5 (the fold tap and everything before it) with a reading that was tested on Windows:

- **Built against Windows' own description of its text recognition** (the Windows SDK contracts, .NET Framework 4.6.1, part of Windows 10 and 11). No look-up while running, so no "Windows answered in an unknown way".
- **Each number in its own column.** The E and D letters, or a line where both numbers were read, say where each column sits. A lone number goes to the column it sits in. A lone time with no column known is left out, never guessed (1.3's parser would have read the 1 Dec dinner as kitchen 23 min).
- **Several reads, then a vote.** The whole window, then the box close up at three sizes. Each number is the one most reads agree on.
- **A number still missing is read on its own.** Its line and column are cut out, made large on white and read again at several sizes, then in plain black and white. Windows skipped "14" on 1 Dec and "405" on 3 Dec in every full read; read on their own, both came back.

Tested on a Windows machine in GitHub Actions (`windows-latest`, English text recognition) on six pictures from the daily emails, 1, 3 and 4 Dec lunch and dinner, the folded lunch included: all six right. The check ran from a temporary workflow that was removed before merging.

## Version 1.5 (4 December 2026)

At lunch on 4 Dec 2026 the stats on the ODM were folded away by an accidental tap on its white "<" button under ONLINE, so the pictures had no numbers. 1.5 opens them again by itself, carefully:

- **Only when they are missing.** A picture with the ODM's ONLINE word but no Current Shift Stats heading. Never on OFFLINE, another page or a pop-up.
- **Only the one button.** It looks in the picture just under ONLINE for exactly one small white button with the arrow on it. When the stats are open a big white box sits right under that same button (and tapping it would fold them), so a big white box there means no tap. No button, or more than one: no tap.
- **One tap, then look again.** It brings the ODM forward, checks nothing covers that spot, clicks once, puts the pointer and the window in front back, waits 1.5 seconds and takes the picture again. The second picture is the one kept, with its own time.
- **Never twice blindly.** At most one tap every 10 minutes, none in the last 45 seconds before lunch ends, and none for the rest of the day after a tap that did not bring the stats back. Then the email says to tap "<" by hand.
- **Check everything taps too**, so it tests this step.
- **Turn it off** with the line `OpenFoldedStats=false` in KBSnap's settings file. There is no tick box for it.

The button search is tested on the kitchen PC's screenshot of the folded stats and on the lunch and dinner pictures with the stats open (no tap). The tap itself only runs on Windows.

## Version 1.4 (4 December 2026)

1.3 still read no numbers on the kitchen PC: "Windows answered in an unknown way", from memory and from a file (check email, 4 Dec 2026, 11:43). The real fault was the same in 1.2 and 1.3: KBSnap waits for each Windows step by asking it for its status, and looked that status up on the answer's own type. On Windows the answer is a plain COM object with nothing on its own type, so every reading stopped at the first wait. 1.3's change to memory and long paths did not touch it. 1.4 reads the status and the result from the Windows interfaces the answer implements, and if that fails, waits with Microsoft's own AsTask helper. If both fail, the email names what each found. This part only runs on Windows, so the build machine cannot test it: the kitchen PC's **Check everything** is the test.

## Version 1.3 (3 December 2026)

On the kitchen PC, 1.2 took the pictures and sent the email but could not read the numbers: "Windows could not open the screenshot to read it" (3 Dec 2026). 1.3 hands the picture to Windows' text recognition from memory, with no file; where that is not possible it uses a file in its own folder under its full long path. When Windows still refuses, the email gives Windows' own reason. Everything else is as in 1.2.

## What version 1.2 does (2 December 2026)

Opening it on a PC with KitchenSnap 1.0 closes 1.0, takes over its settings, and removes the old start-up entry, watchdog task and program copy. The old downloaded file can be deleted by hand.

Version 1.0 fired only at the exact minute, tried once and showed a failure only as a pop-up, so a restart of the kitchen screen meant no email (1 Dec 2026). Version 1.2:

- **Lunch stays inside the lunch shift.** The Current Shift Stats show the dinner shift once the ODM changes over, so a Lunch Cover is only taken from **Lunch Cover from** until **Lunch shift ends**: at the start, every minute until one reads, fresh every 5 minutes, and always once in the last minute (15:59 with the defaults). The latest picture that reads is kept; a picture finished at or after the shift change is thrown away; after it, lunch is reported as missed, never taken from the wrong shift. A lunch time set to 15:59 with the shift ending at 16:00 gets one try, so 15:55 is the safer start.
- **Catches up and retries.** A Dinner Cover missed while the PC was off or restarting is taken as soon as KBSnap runs (until midnight), marked "Taken late". A picture whose stats box could not be read (a pop-up, another page, the panel folded away, the ODM showing OFFLINE) does not count: it keeps trying and keeps the best picture. A failed dinner picture is tried every 2 minutes, a failed email every 5 minutes. After 20 minutes of failed dinner pictures the email goes anyway, with the reason for each missing picture. A day with no email at all gets a late report the next time it runs.
- **Gets to the ODM window.** It wakes a monitor in standby, restores a minimised ODM, and asks the window to draw itself even when it is covered. If that comes out blank, it brings the ODM to the front for a moment, copies it from the screen and puts back whatever was in front. If the ODM is not open at all and **If it is not open, open this** is set (its web address or program), it opens it and waits up to 60 seconds, at most once every 10 minutes and not in the last minute of lunch. A locked screen still cannot be captured: the kitchen PC should sign in by itself and not lock.
- **Keeps itself running.** It copies itself to `%LOCALAPPDATA%\KitchenSnap`, points the Windows start-up entry there, adds a watchdog task that starts it again within 10 minutes, and keeps the PC from sleeping (the screen may still turn off). Opening a new download closes the old copy and takes over; settings carry over. The old downloaded file is left alone and can be deleted.
- **Reads the numbers.** Windows' own text recognition reads every word with its position. KBSnap finds "Current Shift Stats" by its words (any screen size, orientation or scaling), takes No. of Items and Average Time for E (kitchen) and D (front of house), and crops the picture to the whole light box. A number it cannot read is "not read", never 0 or a guess. Covers (always 0) is not used.
- **The email** keeps the 1.0 look (a card per service with its picture, date and time) and adds the kitchen numbers to the subject, the day's meals under the heading, three boxes under each picture ("Read from the picture above by KBSnap": meals, kitchen time, front of house time), a data line for a later reader, and the version and PC name. The picture stays as the proof for every number.
- **Moves Lunch shift ends by itself.** A clear reset seen inside the lunch window (both meal counts agreeing, the count at least halved) moves Lunch shift ends to the minute after the last reading that still showed lunch, and Lunch Cover from with it when needed. Only ever earlier, never before 10:00. It says so in a tray note, the Settings card (for 7 days), the email footer and the log; Settings can change it back.
- **Learns when the ODM resets.** The meal count only goes up during a shift, so a drop is the ODM starting a new one. Every reading (each picture, and a silent look every 5 minutes between jobs, which never brings the ODM forward) is compared with the last; resets go in a log shown in Settings and at the foot of the email ("ODM numbers reset: today 15:58 to 16:00"). A reset seen before **Lunch shift ends** turns the status to CHECK SETTINGS with the time to set. A later picture with fewer meals than the kept one is never kept.
- **Shows how it is going.** The settings window uses the book's look: the charcoal bar, rounded fields, ink tick boxes like the admin tables, and time fields you type in ("1559") or step a minute with the arrows, the mouse wheel or the arrow keys. Messages use the same look instead of plain Windows boxes. **Check everything** tests each step in turn and ticks it off: the settings, starting with Windows (the start-up entry and the watchdog task), finding or opening the ODM, the picture, the numbers, and a short test email marked "KBSnap check", never the daily report. The tray icon is the book's small KB icon with a dot: green all good, orange working or not set up, red needs a look. Hover shows a short line, one click a note with today's status and the last check, right click the same at the top of the menu. **Open Log** in the menu shows `log.txt`.

## Where it lives

- On the kitchen PC, `%LOCALAPPDATA%\KitchenSnap` (the old name stays for the folder, so settings carry over): `covers.csv` (the numbers, one row per day, opened from the tray's **More**, **Numbers list (covers.csv)**; its column names still say meals; written as each picture is kept, so the numbers are there even on a day the email fails; a row waits when Excel has the file open), `KBSnap.exe`, `config.ini` (settings, same as 1.0), `state.ini` (what was sent), `pending\` (pictures waiting for the email), `log.txt`.
- The build is published by the KBSnap session's **Publish update** to the public `KuschiKuschbert/kbsnap-updates` repository: `KBSnap.exe` at the top of `main` is always the newest, with `versions/<version>/KBSnap.exe`, `latest.json` and its signature. The source is private.

## Replacing the build

Nothing to do in the book. The KBSnap session runs Publish update; the book's Download for Windows and the install guide both give `KBSnap.exe` from `kbsnap-updates` `main`, and installed copies update themselves. Until 6 Dec 2026 the book kept its own copy in a repository secret, delivered by Publish rules to `adminDownloads/kitchenSnap`; that copy, its scripts, its secrets and its rule are removed.

## The venue in the download (13 December 2026)

For other venues, each venue's book gives its own KBSnap, named for the venue (`KBSnap-leichhardt.exe`), so a new kitchen PC knows its venue and the book's copy address with nothing typed. The service council's round 1 had no majority; the owner chose this smaller version over pairing codes ([brief](kbsnap-pairing-options/brief.md)). Built in KBSnap 2.8, published 13 December 2026. Each venue's copy of the book names its venue in `js/firebase-config.js` (`window.LK_VENUE`, made from `venues/<id>.json` by `scripts/venues.cjs`), and Admin's Download for Windows gives `KBSnap-<id>.exe` (`kbsnapFile()` in `js/prep.js`; plain `KBSnap.exe` when a copy names no venue). KBSnap makes a download for every venue in `venues/` by itself (Publish update, and a daily job for a new venue). The install guide still gives plain `KBSnap.exe`, which works but sets no venue.

## Numbers in the book (read each night, no screens yet)

The service council's round 1 (Build smaller, 5 of 5, [brief](cover-stats-options/brief.md)) kept the numbers in the email first, beside their pictures, until they have matched the pictures for a few weeks. A Windows app cannot write to the book (App Check has been enforced since 22 Oct 2026), so the nightly job reads the report email instead (owner, 13 Dec 2026).

- **Where the copies go.** KBSnap 2.7 sends each daily report with a hidden copy to the book's own mailbox, at its `+<venue id>` address. A Gmail filter there puts every "Daily Kitchen Cover Report" to that address under the label `KBSnap/<venue id>` and skips the inbox. The venue file names the mailbox and label (`venues/<id>.json`, `kbsnap`); the mailbox's app password is the secret `KBSNAP_MAIL_APP_PASSWORD` in the venue's GitHub environment.
- **The night read.** `scripts/nightly-kbsnap.mjs`, a step of Nightly learning at 03:00. It reads the label read only (nothing marked read, moved or deleted) and looks back 8 days, so a night it did not run catches up. Each report's hidden data line (`KBSnap data v1: pc=...; venue=...; day=...; lunch=items N, kitchen N, foh N, at HH:MM; dinner=...`, "meals" in older reports) gives items, kitchen minutes and front of house minutes for lunch and dinner. `scripts/kbsnap-core.mjs` reads it.
- **What it keeps.** Only reports Gmail found signed by the sender's own domain (dkim=pass and dmarc=pass in Gmail's own line), for this venue, from the first sender it took (kept as a hash, never the address). The newest email for a day wins. A service with no numbers, a closed day, or numbers past KBSnap's own limits (items over 5000, a time over 240 minutes) is kept as nothing, never guessed. Everything left out is counted in the log, and a service the report names but the book cannot read is counted on its own, so a change in KBSnap's words shows there. If someone else's report is ever taken first, delete the record's `sender` and the next night takes the next signed report's sender.
- **The record.** `kitchens/<PIN>/kbsnap/days`: `{ v, okAt, triedAt, failedAt, sender, days: { 'YYYY-MM-DD': { l, d, pc, got } }, last }`, about 400 days. Only the head chef (their own PIN session) and the admin can read it, and no phone writes it (`firestore.rules`, the kbsnap block; `tests/rules/access.test.mjs`). A night the mailbox cannot be read keeps the days and sets `failedAt`; the step never turns the night red. One read and one write a night. The encrypted nightly backup keeps `kbsnap/days` and `kbsnap/fixes` whole (14 Dec 2026, [backup recovery](backup-recovery.md)); `team` and `cheer` are written again the next night.
- **Not yet.** No screen shows the numbers. That waits for the council's round 2 and the owner's choice, once the numbers have matched the pictures for a few weeks.
- **Check.** `scripts/kbsnap-check.mjs`, made-up reports on the Firestore emulator, in Click tests' rules and nightly checks.

**Counts differ (14 December 2026).** When front of house was still behind the kitchen at the picture, KBSnap ends that service with ", counts differ" (`meals 183, kitchen 9, foh 13, at 21:09, counts differ`). The reader keeps those numbers: the kitchen's items and times are right. Any other trailing words still make the service null. Checked in `scripts/kbsnap-check.mjs` with the 13 December line.

**Gmail drops the data line (14 December 2026).** Gmail rebuilds the copy it delivers to the book's mailbox (its own text part, the HTML reformatted) and leaves HTML comments out, so the data line KBSnap 2.10 hides in a comment never arrives: the first night read 0 of 3 reports, "no data line". The reader now takes the data line from the page or the text part as words too (it ends at the comment's end, the next tag or the line's end), and without one reads the numbers the report shows: each "Lunch Cover" and "Dinner Cover" with its date, time, items, kitchen time and front of house time. Only a Daily Kitchen Cover Report; a service not all there is left out; two services on different days give nothing. Such a report names no venue: it came through the venue's own label, so it counts for that venue. The log says how many were read from the page. KBSnap 2.11 is to put the data line where Gmail keeps it (the owner chose both, 14 Dec 2026). Checked in `scripts/kbsnap-check.mjs` with a copy built the way Gmail delivered the 14 December report.

## Each cook's line from the covers (step 1 of 4, the night job, 13 December 2026)

The owner chose each cook's own line, all five kinds mixed ([brief](cover-stats-options/brief.md#chosen-13-december-2026)). After the mail read, `scripts/cover-lines.mjs` (picking in `scripts/cover-lines-core.mjs`) works out who was on each service from the saved team plan (their own hours, else their shift's; Off today left out; at least 60 minutes over the service), lays the head chef's fixes (`kbsnap/fixes`) over the numbers, holds a record a third above the best until released, and writes `kbsnap/cheer` (its state) and `kbsnap/team` (a dated summary, meals only). It writes each person's `cheer/<staff id>` only once the head chef turns lines on (`kbsnap/fixes` teamOn, step 2, after checking 14 days against the pictures). The head chef (their own PIN session) and the admin can read `kbsnap/team`; no phone can read `kbsnap/cheer` or anyone's `cheer/<staff id>` yet (`tests/rules/access.test.mjs`). About 13 reads a night; a failed mailbox night leaves everything as it was. Check: `scripts/cover-lines-check.mjs`.

## The head chef's covers card (step 2 of 4, 13 December 2026)

`js/cover-chef.js` (lazy, from `coversHTML()` in `js/prep.js`) shows **Lunch and dinner covers** at the foot of the admin Inbox and on the head chef's own Today at a glance. Sous chefs and staff see nothing and read nothing.

- **When the email could not be read** (`failedAt` later than `okAt`, from the same read of `kbsnap/days`): one quiet line above the numbers, "Could not read KBSnap's email last night. The numbers below are from <day>." (the newest day with a lunch or dinner read, or "Nothing has come in yet."). The top line then shows that day's numbers, not an empty last night. Nothing shows when `failedAt` is 0, missing or older. No new read or write.
- **Last night** in words: meals in all, then lunch and dinner each with meals, kitchen minutes and front of house minutes. "Changed by you" when the head chef fixed it.
- **Held for your look:** a record a third above the best so far (from `kbsnap/team.held`). **It is right, show the team** saves a release; the team hears it the next morning, its day named. **Change** opens that day.
- **The team's morning lines** are off until 14 days have numbers (lunch or dinner read; a closed lunch or day does not reset the count). Then **Turn on the team's lines**; once on, **Turn them off**. The head chef is asked to check KBSnap's numbers against the photos in its emails first.
- **Last 7 days and Change**, a fold: a table of the week, each day with **Change** (meals, kitchen and front of house minutes, an empty Meals for a service not read; **Put back KBSnap's numbers** undoes a fix; times with no meals are refused in words; what is typed and the open fold survive a redraw).

Reads: `kbsnap/days`, `kbsnap/team` and `kbsnap/fixes` when the card first shows and on Refresh (3 reads). A save keeps fixes for the last 370 days and releases for the last 30, reads `fixes` again (1 read), refuses when `v` moved ("changed on another device"), and writes `kbsnap/fixes` whole through `W()` with `v` one up: `{ teamOn, days: { day: { l, d } }, release: { day: at }, at, v, by }`. An emptied time stays unknown (null), never 0. The night job reads fixes and never writes it.

Rules: the head chef on their own PIN session (`config/main.headId`) and the admin read `days`, `team` and `fixes` and write `fixes` (only those fields, `teamOn` a bool, at most 400 days, `v` one up). Nobody reads `kbsnap/cheer`; `cheer/<id>` is read only by its person (step 3, below). Tests: `tests/covers-chef.test.js`, `tests/rules/access.test.mjs`, `tests/rules/client-shapes.test.mjs`; proof `tests/proofs/covers-chef.proof.js`.

## Two screens sent the report (KBSnap 2.12, 21 December 2026)

One screen at each venue sends the daily report. The others only keep their ODM logged in (`docs/kbsnap-helper-screens-options/brief.md`, Chosen).

- **KBSnap's data line** gains `screen=<name>` after the venue, from 2.12. The name is plain words, at most 40 characters. The night job keeps it when it is plain words and drops it otherwise (`readDataLine` in `scripts/kbsnap-core.mjs`).
- **The night job** (`pickDays`) notes which screens sent each day's report. The key is the PC, or the screen name when no PC is given. A quiet copy or a correction from the same PC counts once. A day gets `two: [names]` (the screen name, else the PC, at most 5) only when two or more sent its report. All screens send from the venue's account, so the sender check is unchanged.
- **The covers card's top line** (`twoHTML()` in `js/cover-chef.js`, at `?v=4`) names the newest such day in the last 7, the screens and the fix: "Two screens sent the covers report on Sun, 20 Dec: Kitchen ODM 1 and Kitchen ODM 2. Only one should. On the one that should not send: the KB icon by the clock, Settings, More settings, untick Send the daily report from this screen." With more days it reads "on 3 days this week, the last on ...". A name that is not plain words is dropped, never drawn. It comes from the read the card already makes: no new read or write, and no rules change.

Tests: the `two` and `screen=` checks in `scripts/kbsnap-check.mjs`, the two screens checks in `tests/covers-chef.test.js`, a row in `tests/safe-text.test.js`. Proof: `tests/proofs/covers-two-screens.proof.js`.

## The line on Home (step 3 of 4, 14 December 2026)

On a morning the night job wrote a cook their line (`cheer/<id>`, only while the head chef has the team's lines on), the mascot says it in the welcome bubble on Home instead of the welcome: "You and 6 others sent out 341 meals yesterday." Nothing else on Home moves.

- **Their own line only.** One read of `cheer/<me>` from the server on the person's first Home view of the kitchen day on that device (`LK_PREP.cheerRead()`, `cheerSync()` in `js/app.js`). No record, or no line: the usual welcome. Could not tell (no signal, refused): nothing shown, asked again in an hour. A record from another day (the night job not run yet): asked again in an hour, never shown.
- **Never kept on the device.** The words live in the page's memory and show only to their own person. A lock, Not me or another name shows that person's own words; the first person's line comes back with them, with no second read. Only "no line today" is kept on the device (`lk.cheer.<id>`, the day), so a reload does not ask again.
- **A line about working today** (`onToday`) shows only when the phone holds today's saved team plan with the person on it (`LK_PREP.cheerOnToday()`, no read). Otherwise the next line, or the welcome.
- **The head chef** also sees "Not right? Change" under their line, to the covers card on their panel.
- **Fix from tomorrow** (owner, 14 Dec 2026). Lines are not taken back. When the head chef changes last night's number after the night job wrote this morning's lines (`kbsnap/team` dated today), the covers card says "Today's lines already went out with the old number. Tomorrow's use yours." (`js/cover-chef.js`, now at `?v=4`).
- **Serve** (the mascot's play for a record) is left out: there is no Serve sheet in `art/mascot/` yet.

Cost: 1 read on the person's first Home view after each page load while they have a line that day (the page reloads about once a day, at 04:00), none again that day after a day with no line, and at most one more an hour while the night's record is not in. Rules: `cheer/{pid}` is read by its own person on their own session and the admin, nobody else (the head chef included); nobody writes it from a phone. Tests: `tests/covers-home.test.js`, the cheer rows in `tests/rules/access.test.mjs` and `tests/rules/client-shapes.test.mjs`, the Fix from tomorrow check in `tests/covers-chef.test.js`; proof `tests/proofs/covers-home.proof.js`.


## A login picture in problem reports (KBSnap 2.13, 24 December 2026)

When KBSnap cannot log the ODM back in (no grey bar found, or its tap left the ODM logged out), it keeps that picture of the login page and the words Windows read on it, and sends them with its next problem report to the KBSnap maker, at most once a day. The picture shows the venue's ODM account name, never a password. [The privacy page](../kbsnap/privacy.html) says so.
