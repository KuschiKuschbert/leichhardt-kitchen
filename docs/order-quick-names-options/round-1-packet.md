# Clean order names: round 1 proposal and evidence packet

The service council's packet for the clean order names study (30 December 2026). Every reviewer got this same file. They also got the current contracts pasted from the skill and the docs it names (service rules, design contracts, references, Try to break it, Where it goes, Chef first, What it records, surface colours, colour meanings, action feedback, design misses).

## The proposal

**Source commit:** `b90a928` on `main`, 30 December 2026.

**What the owner asked.** Should the order list have buttons for quick ordering, made in clean language from the supplier order list, so staff order quicker instead of writing it by hand every time, or is there a better way? After a first plan the owner agreed that (1) staff may see a clean name, the order unit and a simple group for supplier items, nothing else; (2) only the head chef sets the names; and asked for the council and designs before any code.

**The problem.** A cook adds a request on Orders by typing it, or taps a button that repeats what staff typed before. The buttons never see the supplier list. Two spellings of one item make two buttons ("blue gloves L", "Gloves large"). The supplier page matches a request only when its words equal the item's full name or a saved matching name; otherwise the chef links it by hand.

**Who, how often.** Any cook, on any shift. How many requests a day, how many are typed rather than tapped, and how many fail to match: **Not evidenced** (no live data was read).

**The change, as proposed.**
1. A **staff name** the head chef sets on a supplier item ("MILK FULL CREAM 2L" becomes "Milk, full cream"; made-up example). The book offers names from the matching names already saved; the head chef approves or fixes each. An item with no staff name never reaches staff.
2. The nightly job copies staff name, order unit and group into one summary record phones may read. No prices, codes, pars, packs or supplier names.
3. On Orders, in the **existing** Add request sheet: Usually ordered stays first and uses the staff names; typing searches the staff names first; a closed **Browse items** line opens groups, then items; free typing always stays.
4. The staff name also counts as a matching name, so a tapped item lands on its supplier row by itself.

**Cost.**
- Reads: one more record a phone a day (the same way `summary/ordlearned` is read). The nightly job reads the supplier records, one each.
- Rules: phones with kitchen access may already read `summary/<id>`; only the server or admin writes it. No rules change is expected; to be proved on the emulator.
- Saved data: one new optional field on a supplier item. `cleanItem()` in `js/supplier-core.js` **refuses an item with a field it does not know**, so a phone on older code would show a supplier with staff names as unreadable. The code that accepts the field has to reach phones before any name is saved.
- Files: `js/supplier-core.js`, `js/suppliers.js`, `scripts/nightly-learn.mjs`, `js/prep.js`, `css/app.css`, tests, notes. Two or three pull requests.
- Head chef's time: naming items. A supplier can hold up to 600 items (the rules' limit); the live count was not read. Start with those staff order most.
- A new name reaches phones the next morning.
- One product at two suppliers: staff should see one button. `matchRequests()` works on one supplier's items at a time; how the chef's two pages show the same request needs care.

## The book today

### In the code (source review)

- **Usually ordered** (`oRegsHTML()`, `js/prep.js`): up to 10 chips. From the last 14 days (ordered on 2 or more of this weekday, or on 5 or more days), then learned items ordered 3 or more times on this weekday. One tap adds the line with its usual amount and Undo. Text is as staff wrote it.
- **While typing** (`ordSuggest()`): from 2 letters, up to 6 chips: learned items (most used first), then today's lines, then ingredient names from the recipes. If none match, near spellings. A tap fills the item and usual amount; the cook then taps Add.
- **Usual amount** chips: "Add 4 L", one tap, when the amount is not clear cut.
- **Already on the list** stops a second open request for the same item, with Add anyway.
- **Learning**: the nightly job counts every line; the 300 most used go to phones in one record a day. The admin can hide a learned item from the suggestions. Nobody can rename one or join two spellings.
- **Matching** (`matchRequests()`, `js/supplier-core.js`): exact words of the item's name or one of up to 12 matching names, lower case. Two items sharing a name match nothing.
- **A chef already links a stray request where they see it** (3 Dec 2026): on Supplier order, under Staff requests not on this list, "**Gloves large is on this list as...**" saves a matching name with Undo. Those saved matching names are staff's own words for the item.
- Supplier items hold: name, pack, group, category, par, units, matching names. Staff cannot read them (rules).

### Measured (Implemented app)

The real page from this checkout, click-test Firebase stand-in, Ann (staff), touch, the book's own fonts, default text size, 14:00 on a made-up Tuesday: 8 open requests, 15 learned items. The phone keyboard is not simulated. Script: `baseline.cjs`, numbers: `shots/baseline.json`.

| | 390 x 844 | 768 x 1024 | 1920 x 1080 |
| --- | --- | --- | --- |
| Whole request rows on opening Orders | 8 of 8 | 8 of 8 | 8 of 8 |
| Usually ordered chips wholly visible in Add request, of 10 | **2** (the rest are a sideways swipe) | 10 | 10 |
| Height of the Add request sheet | 602 px | 659 px | 659 px |

On the phone the order in the sheet is: item, amount and Add, unit chips, How urgent, typed suggestions, Usually ordered, a hint, Close. So the quick buttons are the lowest thing in the sheet, where a phone keyboard would cover them (reasoned from the layout, not measured).

Typing "crea" offers Sour cream, Thickened cream, Cream, cooking cream, Coconut cream, Ice cream. Typing "glove" offers both "blue gloves L" and "Gloves large" (the same made-up item, two spellings).

| Task, from Orders | Taps today |
| --- | --- |
| Add a usual item that is showing | 2 (Add request, the chip); 1 for each after it, the sheet stays open |
| Add a usual item off the side on a phone | 2 and a swipe |
| Add a known item by typing | 4 and typing (Add request, the box, the suggestion, Add) |
| Add an item nobody ordered before | 3 or 4 and typing it all |

Pictures (open them): `docs/order-quick-names-options/shots/` `today-390-list.png`, `today-390-add.png`, `today-390-typed.png`, `today-768-list.png`, `today-768-add.png`, `today-1920-list.png`, `today-1920-add.png`.

## Decisions that already apply

- 9 Nov 2026, Orders, C chosen: one flat staff request list; "The request list does not allocate items to suppliers or prepare an order"; "No supplier catalogue or supplier modules load merely to display Orders"; the tick means actually ordered.
- 10 Nov 2026: staff see no waiting ages on Orders.
- 3 Dec 2026, staff requests on supplier rows: exact matching only, nothing ticks Orders by itself, a request that matches nothing is named in plain words and can be linked there.
- 29 Nov 2026, Quick add on Prep: three ranked Add rows, with search behind **More suggestions**. Chosen by the head chef over paging and over an always-open search.
- 2 Dec 2026, Use a spreadsheet: supplier items and pars can be downloaded, changed in a spreadsheet and brought back with one checked Save.
- Repo rule: prices, GP and supplier codes never leave the private data. Supplier goods are private Firestore data, never static files.
- Reads: 50,000 a day free. No reads in a loop, no new listeners.

## Design references to test

Todoist (quick adding, usual items easy to find, never guess), Things 3 (occasional things tucked away), Headspace (one name for each thing, plain words), Duolingo (the tap answers honestly). Flighty and Airbnb do not obviously apply.

