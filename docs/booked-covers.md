# Booked covers

Booked covers for today and the next 7 days, lunch and dinner, and by the hour for today and tomorrow. They come from the booking system's own scheduled report emails, so nobody uploads or types anything. Covers include functions (head chef, 2 Jan 2027). Walk-ins are not counted.

## On screen

The mix, chosen by the head chef on 2 January 2027 ([brief](bookings-home-options/brief.md)). `js/booked.js`, read only.

- **Home on a phone or a tablet:** one line under the date, today's total with lunch and dinner. From 15:00 dinner leads.
- **Home from 1100 px (the section screens):** a card under On with you, with today by the hour and a strip of the next 7 days, each with its total (head chef: "should we have a screen or something that briefly shows that too"). Never the line as well.
- **The page, `#/covers`:** today and tomorrow by the hour, then lunch and dinner for the six days after. The line, the card's strip and Back are the ways in and out. No tab and no menu row.

Old (4.5 hours after they were sent) numbers say so and where to look. No bookings says None; a day that is not in says so, never None. A venue with no numbers shows nothing.

**Reads.** One record when Home or the page opens and a new send is due (every two hours, 15 minutes after the hour), else none. While a send is late or today's hours are missing, at most one more each 30 minutes, and only with the screen on. About 12 a day for a screen left on Home. The last numbers stay on the device (`lk.bk`), so Home does not jump. Nobody signed in, or Functions only: nothing shown, no read.

## How the numbers arrive

1. The booking system emails three reports to the book's mailbox every even hour (Queensland time): **Bookings day parts** (lunch and dinner for each day, today and the next ten), **Bookings hours today** and **Bookings hours tomorrow** (one day's covers by arrival time).
2. A Gmail filter puts them under the label in `venues/<id>.json`, `bookings`.
3. Cut-off pushes runs its own Bookings job (`scripts/bookings-read.mjs`) from 10 minutes past each even hour. It looks up to four times, until that send's three reports are in.
4. It writes one record, `summary/bookings`, which the phones may already read. No rules change.

The mailbox login is the one the cover reports use (`KBSNAP_MAIL_APP_PASSWORD`, [kbsnap.md](kbsnap.md)). The mailbox is opened read only.

## What is kept

`{ v, at, okAt, triedAt, failedAt, slot, tries, days: { 'YYYY-MM-DD': { l, d, o?, h?, hAt? } } }`. `at` is when the numbers were sent: judge how old they are by it. `l` and `d` are lunch and dinner covers, `o` any other service, `h` the covers by the hour (`{ l: { '12': 15 }, d: { '19': 20 } }`). Today and the next eight days, overwritten each time. `summary` is in the nightly backup.

Never kept or logged: names, phone numbers, money. The hours reports also hold files about spending: they are never unpacked. The log has counts of emails only, because it is public.

## When something is wrong

| What happens | What the book does |
| --- | --- |
| The mailbox is closed, a report is missing, changed, unsigned or from another sender | Keeps the last good numbers and their time, sets `failedAt` |
| The hours do not add up to the day's lunch and dinner | Keeps the totals, leaves the hours out |
| A day is past the last day in the report | Leaves it out: unknown, not "none" |

**Which day the hours are for.** The hours files do not name their day, and before 10:00 the report may count its days in world time (UTC), a day behind Queensland. Both are tried, and the hours are used only when one fits the day parts and the other does not. Which one is right is **not proven yet**: read the job's log for a send before 10:00 ("the report counts days in ...").

## Checks

`scripts/bookings-check.mjs` (with the rules tests, on the emulator, made-up reports), `tests/venues.test.js`, `tests/booked-covers.test.js` (the screen), `tests/rules/client-shapes.test.mjs` (who reads it). The three sample reports of 1 January 2027 were read on a session's own machine and agreed with the booking system's totals; they are not in the repo.

Look again by hand: Actions, Cut-off pushes, Run workflow, venue `leichhardt`. That also runs the venue's cut-off check, which sends nothing twice.
