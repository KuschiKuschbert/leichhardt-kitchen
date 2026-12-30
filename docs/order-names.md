# Names staff see

30 December 2026. Step 2 of [quicker order buttons](order-quick-names-options/brief.md). The head chef gives an ordered item one clean name, and staff see it on the order buttons in place of their own spellings.

## The page

`#/order-names`, from **Names staff see** under the order list, or **Change name** in a line's ⋯ menu (opens on that item). The head chef on their PIN, or the admin. Everyone else gets "Head chef only", and nothing loads.

- One row per item, most ordered first, 40 at a time. The order is set when the page opens, so no row moves while names are given.
- **Use Paper towel** takes staff's own word, one tap. Or type a name and Save.
- A name another item has is refused in words. **It is the same item as ...** joins the two instead.
- **Staff also write** lists the other spellings. **Take one off** splits a wrong one out again. An empty name box offers **Take the name off**.
- **On the supplier list as** shows the item a request will match. Nothing found: **Find it**. More than one: the page asks which one is ordered.
- Every save says what it did, with Undo. Undo is refused once a name or that supplier item was saved again, here or on another device.

A name shows on this device at once and on the others from the next morning, after the nightly job. Lines already on a list, and past orders, keep their own words.

## What is saved

- `summary/ordnames`: `{ v, items: [{ name, also: [...] }], at, by }`. At most 200 names, 40 letters each, 12 other words each. No supplier, item id, price or code is in it, because everyone in the kitchen can read `summary`.
- The name and staff's words also become matching names (`aliases`) on the one supplier item, through the same versioned save and audit as "is on this list as..." in Supplier order. This is how a request finds its supplier row. An item holds 12 matching names; a 13th is refused with what to do.
- The supplier item is saved first, then the name. A save that stops half way is tapped again. Two devices never lose each other's names: an old version is refused and the page reads again.

The council's brief had the name as a field on the supplier item. It is not: an older phone would have shown that supplier as unreadable, and so would the book after a rollback. Older code ignores `summary/ordnames`.

## How phones get the names

The nightly job copies names and words only (`orderNames()` in `js/learn.js`) into `summary/ordlearned` as `names` and `namesAt`. Phones read that record once a day already, so the names cost them no read. If `summary/ordnames` cannot be read, last night's names stay and the job shows red. On the phone the names are kept in `lk.ord.learned`; the newest `namesAt` wins, so last night's copy never undoes a name set this morning.

`ordNamed()` in `js/prep.js` gives the name for any spelling. It is used by the usual buttons, the matches, "already on the list" and the order learning. Transfers finds an item by the old words too. A named item always goes on the list by its name, whichever word was typed, with no spelling fix, so it matches its supplier row; what was typed stays on the line as `orig`. `S.ordRaw` keeps staff's own words, so a word taken off a name gets its own count back.

## Reads and rules

- Opening the page: one read for the names and one per supplier. Try again reads them again. Each save reads and writes inside its transaction. No listener.
- `firestore.rules`, `summary/{id}`: the head chef's PIN may create or update `ordnames` only, one version at a time, with those four fields. Sous chefs and staff read it and cannot write it. The rules get looser: **publish the rules before the code merges**, then check the Lock probe.

## Rollback

Revert the code. The saved names stay and nothing reads them. The matching names on supplier items stay too, and old code already understands them.

## Files and tests

`js/order-names.js` (the page, lazy), `ordNamesApi()` and `ordNames` in `js/prep.js`, `mountOrderNames()` in `js/app.js`, `orderNames()` in `js/learn.js`, `scripts/nightly-learn.mjs`, `.on-` in `css/app.css`. Tests: `tests/order-names.test.js` with `tests/order-names-fixture.js`, `tests/learn.test.js`, `tests/leave-editor-error.test.js`, `scripts/emulator-check.mjs`, rows in `tests/rules/client-shapes.test.mjs`. Proof: `tests/proofs/order-names.proof.js`.
