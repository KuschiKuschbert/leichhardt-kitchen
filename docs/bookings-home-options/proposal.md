# Booked covers on every phone: the proposal

2 January 2027. The head chef asked for "the one that shows daily totals on every phone", then "the spread for the day by hour but for services". Every number on this page and in the pictures is made up.

## The problem

How many people are booked is known in SevenRooms, on a computer with a login. A cook planning prep, a chef setting breaks or ordering for the weekend asks somebody, or guesses. The head chef has it on his own PC (the Bookings Numbers add-on); nobody else does. How often: the head chef says he wants it daily; how often cooks ask today is not measured.

## The change

- **Who sees it:** everyone signed in to the kitchen. No guest names, no money, covers and times only.
- **What:** today and the next 7 days, each with lunch and dinner covers and the day's total. Under today (and tomorrow, once known) the covers by hour, split into lunch and dinner.
- **Where it comes from:** SevenRooms' own scheduled report emails, three every 2 hours, to the book's mailbox. The book reads that mailbox, as it already does each night for KBSnap. No phone talks to SevenRooms.
- **How fresh:** up to about 2 hours 10 minutes old, and SevenRooms itself refreshes hourly. So the screen says when the numbers are from. If the emails stop, it says the numbers are old.
- **Hours are booked arrival times,** grouped by hour (18:00, 18:15 and 18:45 make one 18:00 figure). Not people seated, and no walk-ins for a coming time.

## What is proven, and what is not

- Proven on one real set of files (1 January 2027): the lunch and dinner report agrees with the daily report on every one of 11 days, and the hours add up to lunch and dinner exactly on both days, with everything before 16:00 as lunch.
- A day or service with no bookings is simply missing from the report. It is 0 only when the report itself was read and covers that date.
- The reports count days in UTC. Between 00:00 and 10:00 Queensland time the report called "today" is expected to hold yesterday and "tomorrow" to hold today. Not evidenced yet. The hours file has no date in it. The reader works the date out from the report's own time and uses the hours only if they add up to that day's lunch and dinner; otherwise hours are left out and the totals still show.
- So tomorrow's hours can only show from about 10:00.

## Cost

- **Reads:** one small record, `summary/bookings`. One read when Home opens, and again at most once in 2 hours while Home is in use. About 25 people on 1 to 3 devices: an estimate of 100 to 250 reads a day of 50,000. No listener, no timer.
- **Rules:** none. `summary/*` is already read by everyone signed in to the kitchen and written by the server only.
- **Server:** a mail reader run about every 10 minutes from the job that already runs then, or less often. One new small script, tests with made-up files.
- **Phone:** one card or line, words and numbers. No new outside service, font or script.
- **Risk:** a changed report layout (shown as old, never guessed), a wrong day (checked by the sums), emails stopping (shown as old).

## Chef first

- **Fix where you see it:** the numbers belong to SevenRooms, so they are not changed in the book. A chef who sees old numbers needs one plain sentence on what to do.
- **Plain words:** "covers" is the kitchen's own word. Lunch, Dinner, "Booked at 14:10". No SevenRooms, sync, feed, CSV or UTC on a staff screen unless needed.

## What it records, and what it replaces

- Records: one record holding today and the next 7 days, overwritten each time. Every field is on the screen. No history is kept.
- Replaces: nothing in the book. The Bookings Numbers download in Settings does part of this for one PC; whether it stays is the head chef's call.

## Smaller versions to weigh

1. Today's lunch and dinner only, one line.
2. Eight days of totals, no hours.
3. All of it, hours tucked behind a tap.
4. Nothing: the head chef writes the covers in a ping each morning.

## Today's Home, measured (Implemented app, stand-in, 14:00, source a6fa7d3, fallback fonts)

A cook at 390 x 844: Your day, a function card and On with you end at 983 px, Now and next starts at 1000, Prep by section at 1124. The tab bar starts at 776. At 1920 x 1080 all of Home fits, ending at 1030. Pictures: `previews/today-*.png`. Home is not a work page: no list line is added or lost on Prep, Orders or Recipes.
