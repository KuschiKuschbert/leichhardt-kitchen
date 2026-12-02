# Every admin page, in plain words (3 Dec 2026, source 024d0dd4)

The head chef's answer to round 1 (3 Dec 2026): "We can reorganise the whole admin panel, I just need it more organised. We can take things out, move into other rooms, rename it. It has to make sense but not too technical. Ideally with a brief explanation."

So round 2 may move, merge, rename or take out pages, and every room and page gets a one-line explanation. Limits stay: no capability is lost unless the head chef agrees to take it out, no new reads, page ids and saved data stay (a renamed or moved page keeps its id), Find keeps finding everything, no room opens on a 60-day report (about 2,400 reads a tap; Inbox costs about 140), and the head chef / sous chef panel keeps its service-side places (Shift pings in Today).

| Today's room | Page (id) | What it is for, in plain words | How often (lead's estimate) |
| --- | --- | --- | --- |
| pinned | Inbox (inbox) | What needs you now: requests, approvals, due jobs, missed things | Daily |
| pinned | Dashboard (dashboard) | The kitchen's numbers for 7, 30 or 90 days, the week ahead, a watch list, charts | Daily or weekly |
| Today | Name links (references) | Match a typed item name to its recipe or supplier item (a review queue) | Weekly |
| Today | Things to check (overview) | The review desk behind Name links (not a tab of its own) | Weekly |
| Today | Proofreader (proofreader) | Words the book corrected as staff typed; protect a word | Weekly |
| Today | Kitchen mail (mail) | Messages to the head chef, including guide fixes from cooks | Daily |
| Reports | Insights (insights) | How the prep list went: days, timing, sections, people, problem lines | Weekly |
| Reports | Records (records) | Food safety records by month: the nightly count, cleaning by section, night close | Weekly, and for an inspection |
| Reports | Wastage (waste) | What was thrown out and why; the end-of-day review | Daily or weekly |
| Reports | Transfers (transfers) | Stock lent to or borrowed from the other venues | Weekly |
| Reports | Team (team) | Who writes and ticks prep, by section; who has worked where | Weekly |
| Reports | Where items came from (analysis) | One item followed across prep, orders, wastage and transfers | Rarely |
| Reports | Learning (learning) | What the prep list has learned; when tomorrow's list gets written | Rarely |
| Team | People (people) | Staff, roles and what each may do; reset a PIN; add from a spreadsheet | Weekly |
| Team | Today's team (plan) | Shifts, sections and breaks for a day | Daily |
| Venue | Overview (kitchen-home) | Settings rows in 8 groups: service times; sections and screens; ordering and reminders; what staff can see; files and roster uploads; lunch and dinner covers download; April Fools; records, backup and PIN | Monthly |
| Venue | Order cut-offs (cutoffs) | Supplier order deadlines and order days | Monthly |
| Venue | Suppliers & pars (suppliers) | The supplier catalogue and pars; add from a spreadsheet | Weekly |
| Venue | Shift pings (notes) | Reminders that pop up at set times; the ping sound | Monthly |
| Venue | Minutes (minutes) | Meeting minutes | Weekly |
| Venue | Guides (guides) | How-to guides for the team, and whether staff see them | Monthly |
| Venue | Saved name links (reference-records) | Name links already confirmed | Rarely |
| Venue | Backup and PIN (tools) | Change the kitchen PIN; the nightly backup | Rarely |
| Prep | Prep minimums (prep-standards) | What each section should have ready before service; add from a spreadsheet | Monthly |

Outside the admin panel but the head chef's: the recipe editor (#/manage), Functions (#/functions), Deliveries, Cleaning planning, Chef to-do (#/todo). The chef panel's Kitchen room has rows for Recipes, Suppliers, Functions, Deliveries, Guides; the admin panel has no such rows.

Head chef / sous chef panel today: Today (Dashboard, Chef to-do, Shift pings, Kitchen mail); Reports (Prep history, Order history); Team (Today's team, Manage staff, Meeting minutes); Kitchen (Overview: rows for Recipes, Suppliers, Functions, Deliveries, Guides); Prep (Prep minimums).

Round 1 findings that every design must answer: one name per thing ("Team" twice; name links under three names; three PINs); no page reachable two ways from the same screen (Venue Overview rows repeating its tabs; Inbox and Dashboard pinned and in Today); admin and chef panels agree; Settings' Venue group shows what is there; room labels in Settings and Find come from one list.
