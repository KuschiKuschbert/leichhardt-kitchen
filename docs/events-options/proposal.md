# The hotel's events in the kitchen book: the proposal (council round 1, 10 Dec 2026)

Written by the lead for the service council. No code, no app change. The owner asked for it on 10 Dec 2026 ("I still want the events in the kitchen book before we start with foh"), after asking whether the book could read the hotel's What's On and ticket pages for planning, and saying the main use is rostering.

## The problem

The head chef and sous chefs plan the team, the prep and the orders without the pub's events in front of them. The events are on the hotel's own website, not in the book. Some change the kitchen's night directly:

- **Weekly specials:** Steak Special Tuesdays, Wild Wing Wednesdays, Parmi Thursdays, Rockin' Sunday Brisket Roast, Kids Eat Free, Tradie Club.
- **Weekly entertainment:** Honky Tonk Trivia Tuesday (from 18:30), Leichhardt Live (every Friday and Saturday from 21:00), Boot Scootin' Bingo, Drag Queen Bingo, Beer Garden Sessions, Family Sundays, Uni Club.
- **Dated events:** Breakfast with Santa (Sun 20 Dec, 08:00 to 10:00), Christmas Day Buffet (Fri 25 Dec), New Year's Eve (Thu 31 Dec, 16:00 to 19:00).
- **Not kitchen work:** "No Set Spend on Sundays" (function bookings), "The Pass" loyalty app, "We Are Mobilise".

How often the kitchen is caught out today is **not known**; nothing is measured. The owner's stated use is rostering: seeing a busy night when setting Today's team.

## What the lead found (10 Dec 2026, read from this container)

- **What's On** (`leichhardthotel.com.au/whats-on/`) is plain HTML: three groups (Weekly Specials, Weekly Entertainment, Upcoming Events), 21 event links under `/events/`. The site's robots file allows everyone.
- **Each event page** has the same head: the title, a "when" line and usually a time line. Read on four pages:
  - Leichhardt Live: "Every Friday & Saturday", "'til late"; the text says "from 9pm".
  - Breakfast with Santa: "Sunday 20th December", "8am - 10am".
  - Parmi Thursdays: "Every Thursday" (no time; "Available 'til sold out").
  - Honky Tonk Trivia Tuesday: the time only in the page summary ("from 6.30pm").
  The descriptions carry prices ("$25"); the book never keeps them.
- **Ticketed Events** fills its list in the visitor's browser from the hotel group's Oztix event search. Opened in a headless browser today, that search answered "not found" (404) and the page showed **"There are currently no events scheduled."** to every visitor. So there are no ticketed gigs to read right now; the hotel's own page looks broken. The owner chose (10 Dec 2026) to read this page in a browser, the way a visitor does.

## The change

1. **A nightly server job** (GitHub Actions, the venue's own environment, beside the 03:00 nightly jobs) reads What's On and each event page, and the Ticketed Events page in a headless browser. It keeps only: the event's name, its when and time words as written, what the book could read from them (which weekdays, or which date, or a date range, and a start time when written), the group it sat in (special, entertainment, event, ticketed) and its link. Never prices, descriptions, pictures or anything else.
2. **Never guess.** A when line the job cannot read for certain ("Available 'til sold out", a missing time) is kept as written and marked "When not read"; it is never put on a day. A time only in prose is "Time to come".
3. **It writes one record** to the kitchen's Firestore with the server key: the list, when it was read, and in words whether each page was read ("Couldn't read the hotel's What's On page last night: showing Tuesday's list"). A failed night keeps the last good list with its date; it never becomes an empty list.
4. **The book reads that record once a day** on a device that shows it (`dayCache()`), and shows the day's events where the kitchen plans. Candidate places for round 2: Today's team (the day and the week strip, the owner's rostering use), the chef panel's Today at a glance, Home's On today for everyone, the week ahead on Prep. Round 2 picks.
5. **Fix where you see it:** a chef can mark an event as not for the kitchen (hide it for everyone: The Pass app, a function promo) and change that back; each change is named, attributed and undoable. Marking a night "Expect busy" is a candidate for round 2, not assumed.
6. **Later, not now:** busy nights raising Today's team's minimum, learning how busy event nights were from KBSnap's numbers, events on the FOH pilot.

## Cost

- **Reads:** about 1 read a day per device that shows it (one record). No listener, no polling.
- **Rules:** one read rule for the new record (who may read it). Writes come only from the server key, which the rules do not govern. A few hundred compiled bytes against about 26,000 left (229,634 of 256,000, measured 10 Dec 2026).
- **Server:** about 25 page reads a night from the hotel's site; a headless browser in the job for the ticketed page (about a minute). The phones load nothing new from outside, so the security header does not change.
- **Files:** a new server script and its check, a small shown piece in the book, tests, notes.
- **Risk:** the site's layout changes and the job reads nothing or reads wrong. A wrong day on Today's team would mislead the roster.

## Chef first, answered by the lead (for the reviewers to challenge)

- **Fix where you see it:** hide an event that is not kitchen work from where it shows, in the chef's role. Correcting a wrong day or time from the book is not proposed: the website is the source, and the fix there is the venue's.
- **Plain words:** event names as the hotel writes them; times in 24-hour (21:00); "When not read" and "Time to come" in words; no "scraper", "sync" or "feed" on screen.
- **Upload what they have:** nothing to type or upload; the book reads it.
- **Defaults:** works with nothing set up: every event shows until a chef hides one.

## Design references the lead thinks apply

- **Flighty:** what is on tonight and next, with real times, and a stale list said as stale.
- **Things 3:** today's events distinct from the week ahead.
- **Airbnb:** an event's time, place and what it means for the kitchen together.
- **Headspace:** calm, short event lines; no promotional words.
- Not relevant at round 1: Linear, Todoist, Duolingo.
