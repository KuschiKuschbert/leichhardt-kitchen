# Bookings Numbers, the SevenRooms browser extension

Owner, 1 January 2027: "can you implement the extension download to kitchenbook in the settings page downloadable for all?"

Bookings Numbers shows covers for today and the next 7 days from SevenRooms in a small window that stays on top, in Edge or Chrome on a computer. Settings, About and help, **Bookings on your computer** hands it out to everyone, signed in or not, with the five steps to set it up. The book only hands out the file: the extension never reads or writes the book, and nothing from SevenRooms comes into the book.

It is not [KBSnap](kbsnap.md): KBSnap reports the items a service **did** from the ODM. This shows what is **booked**.

## What it does

- Uses the SevenRooms sign-in the person already has in that browser. It gives nobody access they do not have. It never sees the password.
- Reads `/api-yoa/actuals/day` on `www.sevenrooms.com`, the address SevenRooms' own day page reads, every 5 minutes while the browser is open: 8 requests a round, up to 3 a day shown until it knows the date spelling. It only reads.
- Learns the venue from the SevenRooms page the person opens.
- Keeps bookings in memory until the browser closes. Only the venue and the date spelling are saved.
- Says what it does not know: `?` for a day it could not read, italics for an old number, `+` when a booking has no guest number.

**Not an official connection.** The address and the field names come from SevenRooms' public page code, not its partner API, so a change there can stop it. Copy problem report, in the window the icon opens, gives field names and states only, never a guest's details.

**Not yet checked on a real SevenRooms account** (1 January 2027). Tested in Chromium against a made-up SevenRooms. Before this goes to the team, the owner compares today and one other day with SevenRooms.

## Changing it

The source is `scripts/bookings-addon/`. After a change: raise `version` in its `manifest.json` and `ADDON_V` in `js/app.js` to match, then run `node scripts/bookings-addon-zip.mjs`, which writes `downloads/bookings-numbers.zip`. `tests/bookings-addon.test.js` fails when one of the three is behind. An extension loaded from a folder does not update itself: each person downloads it again. The Chrome Web Store would fix that and make it one button, and needs a privacy page, as the Humanforce extension did.

Nothing of it is in the saved shell. The zip is asked for with `?v=`, which the service worker always asks the network for first.

## Council quick check, 1 January 2027

One row on a page the book has, asked for there by the owner: a small change. Role-based check by the session, no reviewers.

- **Needed:** asked for by the owner. Each person who wants upcoming covers opens SevenRooms today. No work page changes: 0 taps added, 0 lines lost on Prep, Orders or Wastage.
- **Where it goes:** inline, a folded row beside Open on another phone, the other row about another device. Two taps from Settings to the file. Nothing loud: missing it costs nothing. One more folded row in About and help.
- **Chef first:** plain words, but Developer mode and Load unpacked are the browser's own, so the steps name them as the browser does.
- **Records and replaces:** records nothing, replaces nothing.
- **Break-it:** downloaded on a phone it does nothing, so the row's value and first line say it is for a computer (checked at 390 px). On a shared kitchen screen everyone would see guest names, so the row says not to (words only, not enforced). A wrong number is believed: the add-on refuses answers it cannot read (tested), but the real account check above is still open.
- **Contract fit:** the existing Settings row, hint and button styles; one new rule, `.st-steps`, for the numbered steps. No new colour.
