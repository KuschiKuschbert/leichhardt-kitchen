# Clean order names: round 1 reviews

30 December 2026. Five fresh Opus agents, the same [packet](round-1-packet.md) each, working separately. Role-based analysis, not research with staff. **Build smaller, 5 of 5.** The reviews are as given, with only the layout tidied.

## The cook mid-service: Build smaller

1. **Names alone save me no taps.** A visible usual item is 2 taps now and stays 2. A typed one is 4 plus typing. On my phone only 2 of 10 usual buttons show, at the bottom where the keyboard may cover them (not measured).
2. **Clean names do help.** "blue gloves L" and "Gloves large" make me stop and think. One name, one button (Headspace). Keep free typing.
3. **Leave Browse items out of the first build.** Opening groups with wet hands is slower than three letters, and it crowds a 602 px sheet. How often staff add unlisted items is Not evidenced.

**Best change:** on the phone, put wrapped usual buttons directly under the item box, above Unit and How urgent. Let a tapped suggestion with a clear usual amount add straight away, with Undo. That cuts 4 taps to 3 (my count).

**Chef first:** partly fails. A chef seeing a bad name on Orders needs Change name there. Next-morning updates need saying plainly. "Staff name" could mean a person; say "Name staff see".

**What it records:** the name shows on Orders buttons and the supplier item. It must replace old spellings, or I get three glove buttons.

**Contract fit:** Needs work. The existing sheet, so no new pop-up; list rows should stay 8 of 8. Not evidenced: keyboard cover, long names, bench reading, failed adds. Check these in the complete app.

## The head chef: Build smaller

1. **Real problem, unknown size.** Double spellings and hand linking waste time, but requests typed or unmatched a day are Not evidenced. Without it, ordering still works.
2. **The cheapest win needs no names.** On a phone only 2 of 10 usual buttons show, at the bottom of the sheet. Put them first and wrapped.
3. **Naming up to 600 items a supplier is my time.** Start with the most ordered, using matching names already saved. Leave Browse items out until typing demonstrably fails staff.

**Chef first: fails as written.** If I see a bad name on Orders, no fix is offered there, and corrections wait until morning. Give me a quiet Change name there. "Staff name" sounds like a person's name; say "Kitchen name". Let me fill names through the existing spreadsheet. A new venue must work with none set.

**What it records:** one kitchen name, seen on Orders and the supplier page. It should replace duplicate spellings in learned suggestions; the packet does not say how old ones are joined.

**References:** Todoist (usual items easy to find) and Headspace (one name each) fit.

**Contract fit: Needs work.** The existing sheet avoids a new pop-up. Older phones refusing the new field, two-supplier items and save states are Not evidenced.

**Best change:** buttons first, then names for the top 30 or so items, fixable on Orders.

## The skeptic: Build smaller

Join spellings and fix the phone sheet. Leave out Browse items.

1. **The need is Not evidenced.** Nobody counted typed requests or failed matches. Usually ordered, typed suggestions and usual amounts already do most of this.
2. **The measured fault is layout.** On a 390 px phone, 2 of 10 quick buttons show whole, below Unit and How urgent. Clean names do not fix that.
3. **It is heavy.** Up to 600 items a supplier to name, a field older phones reject, and next-morning updates. Browse adds taps and may go unused.

**Most useful change:** move Usually ordered directly under Add and wrap it on phones. Then count typed and unmatched requests before building a catalogue.

**Chef first:** Partly fails. A chef cannot fix a bad button on Orders. "Is on this list as..." already works on Supplier order; reuse it.

**What it records:** The staff name shows on buttons and supplier rows. It overlaps matching names, so consider marking one matching name as the staff one. Learned spellings need joining, not a second list.

**Contract fit:** Needs work. The 9 November Orders decision bars a supplier catalogue loading merely to display Orders; the head chef must confirm a names summary is acceptable. Contrast, failure states and keyboard cover: Not evidenced.

**Break-it scenarios** (source review; all Risk / Not evidenced, none run)
- **Two spellings stay.** Cook, Add request. `oRegsHTML()` builds buttons on the phone from raw 14-day order text. The proposed summary carries only name, unit and group, so the phone cannot tell that "blue gloves L" is "Gloves large". Expected one button; likely two. Repair: join spellings in the nightly job, or get the owner's OK to send matching names too. Test with both spellings in recent history.
- **Ordered twice.** Two chefs, one staff name at two suppliers. `matchRequests()` checks one supplier at a time, so the request can match on both pages. Expected one order; possible two. Repair: head chef picks one usual supplier per staff name, or both pages show "Also at...". Test with two suppliers.
- **Wrong amount.** Rushed cook taps "Milk, full cream", used to "6 L", but the order unit is a carton. Expected 6 L; possible 6 cartons. Repair: never attach an old number to a new unit; show the unit and ask for the amount. Test with mismatched units.

## The new starter: Build smaller

1. One clean name helps me. Today "glove" offers "blue gloves L" and "Gloves large", and I cannot tell they are the same thing. Headspace: one name for each thing.
2. The phone hides the help. Only 2 of 10 usual buttons show, below Unit and How urgent. I would type first and miss them. Clean names alone do not fix that.
3. Similar taps do different things. Usually ordered adds at once; a typed suggestion only fills the box and needs Add. I could close the sheet thinking it was ordered. Browse must not add a third behaviour.

**Browse items:** leave it out first. I may not know the group, and unnamed items are missing, so I could think we do not stock them. How often staff cannot find a word: Not evidenced.

**Chef first:** Needs work. A chef who sees a bad name on Orders needs Change there. "Name staff see" is plainer than "staff name", which sounds like a person.

**What it records:** the name shows on buttons and the supplier item. Old spellings must stop showing as buttons, but still find the item when typed.

**Contract fit:** Needs work. Saved, Not sent, failed states and keyboard cover are Not evidenced. Check them in the complete app.

**One change:** put Usually ordered directly under the item box on phones, wrapped, using the clean names.

## The keeper of the book: Build smaller

1. Reads are cheap: one a phone daily, plus one per supplier nightly. No listener or rules change is needed. Still, prove staff and chef reads on the emulator.
2. The benefit is unproven. Typed, tapped and unmatched counts are Not evidenced. Up to 600 names per supplier is real chef work, and Browse adds a second finder.
3. The shared record is not enough to clean today's buttons. Usually ordered comes from old typed words, and name, unit and group cannot join "blue gloves L" to "Gloves large".

**Best change:** pilot about 30 most ordered items, without Browse. Have the nightly job join old spellings to approved names. Ship the reader first, names later.

**Chef first: Needs work.** Offer naming beside the existing "is on this list as..." link, so a chef fixes it there. A wrong name otherwise stays until morning. Avoid "alias" and "summary" on screen.

**Records:** the staff name shows on Orders and the supplier item. It replaces duplicate chips only if old spellings are joined. Order lines and history stay unchanged.

**References:** Todoist's quick add fits. Reject a catalogue in the sheet for now.

**Contract fit: Needs work.** Reuse `addOrder()`, Undo and "already on the list". Offline, stale-day, keyboard and role behaviour are Not evidenced.

**Technical failure scenarios** (source review only, nothing reproduced)
1. **Old code drops the whole supplier.** `cleanItem()` refuses unknown fields; `loadSuppliers()` (`js/supplier-store.js:165-189`) then leaves that supplier out and names it as bad. Nothing is overwritten. The change needs an API and `?v=` bump, and a rollback version must still accept the field. Check: a client test with an old-shape and a new-shape supplier, plus the revert case.
2. **A tapped name misses its row, or matches at two suppliers.** `addOrder()` spell-corrects tapped text too, and matching needs the exact words, so approved names must skip correction. Matching runs per supplier, so the same name at two suppliers shows on both pages; twice within one supplier it matches neither. The matching names editor splits on commas, so "Milk, full cream" becomes two names: keep a separate field or avoid commas. Check: one client test for each case.
3. **Names vanish or stay wrong.** `sumList()` rejects a record older than yesterday, and staff cannot read suppliers, so there is no fallback: keep the last good copy, and never show a failed read as "no items". The nightly job builds the record from an explicit list of allowed fields, because any kitchen reader sees the whole record. Check: a node test that private fields are absent, and a client test with a record two days old.

**One access point to settle:** the packet says only the head chef sets names. Does the supplier rule's `headWrite()` include sous chefs? If so, "no rules change" is wrong. (The lead's answer is in the brief.)
