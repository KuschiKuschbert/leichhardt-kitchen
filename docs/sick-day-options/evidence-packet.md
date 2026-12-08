# Evidence packet: a person sick on Today's team

Source `main` at `a5022fb` (7 Dec 2026). Every reviewer gets this packet and `proposal.md`, with the service council's Current design contracts, Design references, Try to break it, Where it goes and Chef first sections (`.claude/skills/service-council/SKILL.md`).

## Current contracts (excerpts)

**Service rules (head chef, 5 Nov 2026):** the main job of each work page is one tap from its tab; no new tab, top bar or tab bar button, or pop-up on a service page without the head chef's OK; nothing over a list during service unless it stops a mistake; a change that adds taps or takes away visible lines says why.

**Chef first (owner, 2 Dec 2026):** the head chefs are not technical. A chef who sees something out of date on a service page fixes it there, in their role; plain kitchen words, nothing technical; sensible defaults; every quick change named, attributed and undoable.

**Today's team as built (`js/prep.js` `teamPageHTML()`, `tmPlanRowHTML()`; `docs/prep-book.md` Today's team):** one notebook (sage people cover, warm paper). Top: date picker with the week (Draft, Saved, Not set per day), Add staff and Find a person, the Dishy line (one picker per service), a head line with each service's hours and "N no section", the day's hour scale. Then **one row per person on the day**: name (and Head chef or Sous chef), a quiet **+ Break** by the name while they have none, a read-only bar of their rostered hours on the day's clock, one sentence ("Rostered hours 10:00 to 21:00 · Break 15:00"), then one line per service: service name, **Take off <service>** (a quiet ink link; first tap arms it red "Tap again to take off", second tap removes; then "Mo taken off Dinner. Not saved yet. Undo"), the section picker; the last line ends with "Add a service". Undo covers only the last Take off. Below: the Save dock (`.sv-dock`, sticky): state words, the amber Too few band (Go to <name>'s break, Accept N on), "Save <date>". Then folds: Copy a day or spread breaks (with Clear this day in the admin panel), Next planned breaks today, Saved shift overview. Right page from 1100 px: the charcoal On break now board (saved plan only).

**Where the planner appears:** `#/team` (sous chefs with their PIN, the head chef's Google device), the chef panel's Team (`chefPage('plan')`) and the admin panel's Today's team (`adminPage('plan')`). Same code in all three. Writes: head chef, sous chefs, verified admin only (`teamOk()` in `firestore.rules`). Every signed-in kitchen phone reads `team/<day>`.

**Data:** `team/<day>` { day, on: [{ id, sh, sec, from?, to? }], br: [{ id, sh, at, len }], ok?, dishy?, v, at, upd, by }. Rules: `keys().hasOnly(['day','on','br','ok','dishy','v','at','upd','by'])`, sizes checked, `v` must be one more. One Save writes the whole day.

**What reads `on` as "working":** the planner, Home's On today and the cook's own Home, Your day, chip and prep header line, `mySec()` and `tmSecAuto()` (a cook's default section), Too few (`tmShortOf()`), Dishy and its fair fill, Cleaning (`mySecNow()`, `cleaningDishy()`), the nightly analysis (`teamStints()`, `teamUsual()`, `teamDishy()` in `js/analysis-core.js`: training counts, usual sections, Dishy fairness), the Inbox's team Not set and Dishy rows, the backup.

**Roster file:** fills only days with no saved plan. A day saved with nobody on reads as Not set and can be refilled.

**Copy last <weekday>:** only while nobody is on the day; copies last week's shifts, sections and breaks.

**Where it goes, and how loud (head chef, 26 Nov 2026):** inline is the start; a fold for detail a cook wants sometimes; a sheet or centred modal for a side task with its own choices (on a service page, a new sheet needs the head chef's OK); its own page for big state. Loud is for a consequence (the amber Too few band). Say it once. A choice most days never need is off the everyday path (the hidden Smoker shift, 15 Nov 2026). Check the opening screen on the busiest day at 390 px.

**Design misses that apply:** the planner was too noisy after release (9 Nov 2026, reworked twice the same day); a choice most days never need was on the everyday path (Smoker, 15 Nov 2026); On today showed names twice (10 Nov 2026); the Too few warning was first too quiet (16 Nov 2026).

**Action feedback:** answer in the tap's own frame; confirm in words where the eye is, by name; Saved only after the write resolved; Undo says Undone.

**Destructive look:** a Take off stays ink until armed, then red (`.lk-del`) "Tap again".

**Colours:** people books sage (`--surface-people`); orange is action and attention; amber the Too few band; green confirmed success; red failure and destructive actions. Colour always with words.

**Writing:** no em dashes, Australian English, 24-hour time, plain short sentences.

## Measurements (Implemented app, test stand-in, sous chef on `#/team`, `measured-baseline.txt`)

Taking Mo (three services, 10:00 to 21:00) off the whole day and saving: **7 taps** at 390, 768 and 1920 x 1080. A one-service cook: 3 taps. After the Take offs the planner already says: "! Nobody on Larder at Dinner. Pick another section or Not set.", "Too few 18:00 to 20:00: 4 on, 6 needed", "Mo is not on this day now: Undo, or Add staff". **After Save nothing says Mo was rostered or why Mo is off**, on the planner or on staff Home.

Screenshots: `baseline-390.png` (opening screen: board hidden, date, Add staff, Dishy line, head line, the first row Gus with + Break, rostered hours, two service lines), `baseline-768.png`, `baseline-1920.png`, `baseline-off-390.png`, `baseline-after-390.png`.

**Not evidenced:** how often a cook calls in sick at this kitchen; whether the head chef wants sick visible to all staff; real phones and fonts.
