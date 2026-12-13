# Front of house side: round 2 evidence packet (13 Dec 2026)

Source commit: `3c89ad8b` on `main`. Round 1 and its packet still hold: [brief](brief.md), [packet](packet.md), [proposal](proposal.md). This page adds what changed since and what round 2 designs. Role-based analysis, not research with staff. The venue manager (VM) has not been asked yet what FOH uses today: anything that depends on that is Not evidenced.

## What the owner chose (10 and 13 Dec 2026)

- The pilot runs at **its own address**, a venue copy of the book (`scripts/venue-site.cjs`) with its own Firebase project, its own saved app and its own 50,000 reads a day. Same brand: "Kitchen Book, Front of house". No side question and no side switch in the kitchen book.
- **A generic FOH team login** for staff in the trial: one shared staff PIN, no staff names. Ticks say "FOH team", not who (a known departure from Chef first rule 5). The VM and the assistant venue managers (AVMs) have their own PINs.
- **Events first in the kitchen book**: built (pull request #1069, Functions and events, 14 days). The FOH copy can show the same hotel events later; not in the pilot.
- The owner asked to start round 2 on 13 Dec 2026.

## What round 2 designs (the pilot pages)

1. **FOH sections**, set by the VM: starter sections Bar, Floor, Beer garden, Gaming. Each shared tablet can be set to one section (as This screen's section in the kitchen: orders the list, grants no access).
2. **Open and setup list** and **pack down and clean down list**, by section, ticked on the shared tablets under the generic login. The VM (and AVMs) add, change and remove jobs where they see them.
3. **Manager to-do**: one private list shared by the VM and AVMs, on their own PINs (the Chef to-do in FOH words). The generic login cannot open it, and the rules refuse it.

Not in the pilot: Today's team with roster names, requests, wastage, events, Night close's scheduled guide (front of house keeps ordinary pages there today), the privacy note's full text (a short one is needed before names come in).

## The kitchen parts each design can reuse (as built at `3c89ad8b`)

- **Cleaning** (`docs/cleaning-schedule.md`): repeating jobs (every day, set weekdays), a method, a responsibility, checks; pack down by section in order; a cook's page by day with their own station first and the rest one line each, folded; This screen's section orders it; the head chef and sous chefs add and change jobs on the page; a release switch.
- **Night close** (`docs/night-close.md`): at a chosen time a shared section screen opens steps (Pack down, Cleaning, Wastage, Orders, Prep), each saying in words what holds it; "Ticks go to Ann" named once above the list; does not lock while open.
- **Chef to-do** (`#/todo`, `docs/chef-todo-options/brief.md`): one private list, one add form, search and filters, due first, Done in the last 30 days read lazily. Open notebook design.
- **Prep** tick rows: 56 px rows, a tick answers in its own frame and says what it did by name (`docs/action-feedback.md`).

## Devices for the pilot (assumed, not yet confirmed with the VM)

| Device | Who | Width checked |
| --- | --- | --- |
| A manager's phone | VM, AVMs | 390 px |
| A shared FOH tablet at the bar or on the floor | FOH team under the generic login | 768 px (portrait) |
| A laptop or office computer | VM, for setting up lists | 1280 px |

The kitchen's five section screens and the FOH functions screen (1920 x 1080) stay kitchen book devices and are not in the pilot. A FOH wall screen at 1920 is not known to exist: Not evidenced.

## FOH words (round 1, plain words finding)

Every kitchen word swaps: no "chef", "station", "prep", "service" (Lunch and Dinner), "Services for this group". "Section" stays. The header says "Front of house · Bar" in words. "Manager to-do", "Shared by the venue manager and the assistant managers".

## Starter content

The book has no confirmed FOH jobs. Starter open and close lists would be examples the VM keeps, changes or removes, shown as such; nothing is presented as the venue's confirmed procedure until the VM saves it (the writing style's "To come" rule). Uploading a list the VM already has (a document or spreadsheet, as `js/sheet.js` does for cleaning) is a candidate, not decided.

## Busy-day fixture used for the previews

Bar open list 14 jobs (6 done), Bar close list 18 jobs, Floor 9 and 12, Beer garden 7 and 10, Gaming 5 and 6. Manager to-do 9 open jobs, 2 due today, 1 overdue. Long job names included ("Restock the glass washer chemical and check the rinse aid level", "Wipe down and sanitise every high-top table in the beer garden").
