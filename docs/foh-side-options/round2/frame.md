# Front of house pilot: the design frame (round 2, 13 Dec 2026)

Written by a fresh UI and UX designer agent before anything was drawn, from the [round 2 packet](../round2-packet.md), the round 1 [brief](../brief.md) and [packet](../packet.md), and the skill's contracts. Role-based analysis, not research with staff. The VM has not been asked yet.

## 1. Must stay visible, no tap, busiest day

- **Shared tablet (generic login):** "Front of house · Bar" in words; which list is showing, Open or Close, with jobs left ("8 of 14 left"); the jobs not yet ticked, full names wrapping beside a 56 px tick; "Ticks go to FOH team", said once; the other sections, one line each with their counts.
- **Manager phone, 390 px:** each section's jobs left for the list in use, one line each, plus the Manager to-do due today and overdue.
- **Warning:** `todo-390.png` spends about 380 px on the header, add form and filters before the first job. A plain copy of that look fails here. Count the jobs visible at 390 px with the 14-job Bar list and long names.

## 2. Loudness

- On the tablet, nothing earns loud yet. "Jobs left" matters only against an open or close time, which is Not evidenced. If the VM gives one, the loud thing is "6 left, doors at 10:00"; missing it costs a late open.
- For managers, an overdue to-do is loud in words, as the Chef to-do already does.
- An unconfirmed starter job says "Example" quietly on its row, never loud.

## 3. Devices

- **Phone, 390 px:** the managers check and tick here.
- **Tablet, 768 px:** the extra room shows the other sections' counts beside the list; the tick stays where it is.
- **Laptop, 1280 px:** the extra room is for setting up long lists side by side; adding and changing still happen in the same place on the page as on the phone.

## 4. Placements (a new pop-up needs the VM's OK, standing in for the head chef's)

| Piece | Candidate placements and trade-off | Pop-up |
| --- | --- | --- |
| Sections setup | Own page: clear, but off the list. Inline on first run: quick, but clutters later. | No |
| Open list | Inline, the whole page. Or inline with done jobs folded: more room, but hides progress. | No |
| Close list | Same page as Open. Or its own page: clearer, but costs a tap. | No |
| Open or close switch | By the clock: no tap, but needs a time (Not evidenced). Two chips: one tap, can be wrong. | No |
| Job method | Fold under the row: stays on the list. Sheet: room for a long method, but over the list. | Sheet: yes |
| VM add or change | Change on the row: Chef first. Sheet form: tidier, but over the list. Laptop page: misses Fix where you see it. | Sheet: yes |
| Manager to-do | Own page, managers only: safe. Fold on the managers' Home: one tap less. | No |
| Login and who ticked | A line above the list. Or a sign-in screen. Never a sheet asking who you are. | No |
| Starter lists | Inline "Example" plus Keep on each row. Or one confirm page. Or upload a list the VM already has. | No |

## 5. Fiftieth use

- A "Your section" sheet on every open, as `cleaning-390.png` shows today: the tablet's section must be set once by the VM.
- Switching open and close by hand twice a day.
- "Example" left on jobs nobody confirmed.
- Ticked jobs pushing the jobs left down the page.
- "FOH team" on every row instead of said once above the list.

Not evidenced: what FOH uses today, the open and close times, and whether the devices are as assumed.
