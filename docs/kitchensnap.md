# KitchenSnap, the Windows covers app

KitchenSnap runs in the system tray of the Windows kitchen screen. In the lunch window (default 15:55 to 16:00, when the ODM changes to the dinner shift) and at dinner (default 21:15) it takes a picture of the ODM's **Current Shift Stats** box and sends one email a day with both pictures. Admins download it from Admin → Venue → Overview, **Download for Windows** (head chef decision, 30 Nov 2026). It is not part of the book: it never reads or writes the book, and the book only hands out the file.

## What version 1.2 does (2 December 2026)

Version 1.0 fired only at the exact minute, tried once and showed a failure only as a pop-up, so a restart of the kitchen screen meant no email (1 Dec 2026). Version 1.2:

- **Lunch stays inside the lunch shift.** The Current Shift Stats show the dinner shift once the ODM changes over, so a Lunch Cover is only taken from **Lunch Cover from** until **Lunch shift ends**: at the start, every minute until one reads, fresh every 5 minutes, and always once in the last minute (15:59 with the defaults). The latest picture that reads is kept; a picture finished at or after the shift change is thrown away; after it, lunch is reported as missed, never taken from the wrong shift. A lunch time set to 15:59 with the shift ending at 16:00 gets one try, so 15:55 is the safer start.
- **Catches up and retries.** A Dinner Cover missed while the PC was off or restarting is taken as soon as KitchenSnap runs (until midnight), marked "Taken late". A picture whose stats box could not be read (a pop-up, another page, the panel folded away, the ODM showing OFFLINE) does not count: it keeps trying and keeps the best picture. A failed dinner picture is tried every 2 minutes, a failed email every 5 minutes. After 20 minutes of failed dinner pictures the email goes anyway, with the reason for each missing picture. A day with no email at all gets a late report the next time it runs.
- **Gets to the ODM window.** It wakes a monitor in standby, restores a minimised ODM, and asks the window to draw itself even when it is covered. If that comes out blank, it brings the ODM to the front for a moment, copies it from the screen and puts back whatever was in front. If the ODM is not open at all and **If it is not open, open this** is set (its web address or program), it opens it and waits up to 60 seconds, at most once every 10 minutes and not in the last minute of lunch. A locked screen still cannot be captured: the kitchen PC should sign in by itself and not lock.
- **Keeps itself running.** It copies itself to `%LOCALAPPDATA%\KitchenSnap`, points the Windows start-up entry there, adds a watchdog task that starts it again within 10 minutes, and keeps the PC from sleeping (the screen may still turn off). Opening a new download closes the old copy and takes over; settings carry over. The old downloaded file is left alone and can be deleted.
- **Reads the numbers.** Windows' own text recognition reads every word with its position. KitchenSnap finds "Current Shift Stats" by its words (any screen size, orientation or scaling), takes No. of Items and Average Time for E (kitchen) and D (front of house), and crops the picture to the whole light box. A number it cannot read is "not read", never 0 or a guess. Covers (always 0) is not used.
- **The email** keeps the 1.0 look (a card per service with its picture, date and time) and adds the kitchen numbers to the subject, the day's meals under the heading, three boxes under each picture ("Read from the picture above by KitchenSnap": meals, kitchen time, front of house time), a data line for a later reader, and the version and PC name. The picture stays as the proof for every number.
- **Learns when the ODM resets.** The meal count only goes up during a shift, so a drop is the ODM starting a new one. Every reading (each picture, and a silent look every 5 minutes between jobs, which never brings the ODM forward) is compared with the last; resets go in a log shown in Settings and at the foot of the email ("ODM numbers reset: today 15:58 to 16:00"). A reset seen before **Lunch shift ends** turns the status to CHECK SETTINGS with the time to set. A later picture with fewer meals than the kept one is never kept.
- **Shows how it is going.** The settings window uses the book's look. The tray icon is the book's small KB icon with a dot: green all good, orange working or not set up, red needs a look. Hover shows a short line, one click a note with today's status and the last check, right click the same at the top of the menu. **Open Log** in the menu shows `log.txt`.

## Where it lives

- On the kitchen PC, `%LOCALAPPDATA%\KitchenSnap`: `KitchenSnap.exe`, `config.ini` (settings, same as 1.0), `state.ini` (what was sent), `pending\` (pictures waiting for the email), `log.txt`.
- The build is in the repository secret `KITCHENSNAP_WINDOWS_GZIP`: base64 of gzip (1.0) or Brotli (1.2 and later, so the build fits GitHub's 48 KB limit for a secret). The source is kept outside this public repository by the owner, because the build carries the sending account's details. Never commit the build, its source with those details, or the secret's value.

## Replacing the build

1. Add the new build's SHA-256 to `KNOWN_BUILDS` in `scripts/kitchensnap-file.mjs`, in its own pull request. Keep the previous one listed until every venue has the new build, so a Publish rules run before or after the secret changes still delivers a known build.
2. Replace the secret with base64 of the Brotli-compressed build (quality 11). One secret holds at most 49,152 characters; a longer value is split, the rest going in the repository secret `KITCHENSNAP_WINDOWS_GZIP_2` (leave it unset otherwise).
3. After both, run **Publish rules** in publish mode for all venues. Its log names the version it delivered to each venue.
4. Install on each kitchen PC by downloading from Admin → Venue → Overview and opening the file once.

`scripts/kitchensnap-file.mjs` refuses an empty secret, one that is neither gzip nor Brotli, and any build it does not list.

## Numbers in the book (not built)

The service council's round 1 (Build smaller, 5 of 5, [brief](cover-stats-options/brief.md)) kept the numbers in the email first, beside their pictures, until they have matched the pictures for a few weeks. A Windows app cannot write to the book (App Check has been enforced since 22 Oct 2026), so a later step would have the nightly job read the report email instead. That needs the owner's OK and round 2 designs.
