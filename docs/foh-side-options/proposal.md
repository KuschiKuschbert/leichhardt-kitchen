# Front of house side: the proposal (council round 1, 10 Dec 2026)

Written by the lead for the service council. No code, no app change. The owner asked for this in a conversation on 10 Dec 2026; the steps that led here are at the end.

## The problem

Front of house (FOH) at the Leichhardt Hotel has a venue manager (VM) and assistant venue managers (AVMs), bar, floor, beer garden and gaming staff. How they plan and share their day today is **not known**: the owner has not yet asked the VM. The owner's guess is paper lists, a group chat and memory. Nobody has measured how often a FOH task is missed or how long the open and close take.

The owner's end goal: FOH gets the kitchen's everyday tools for its own work, **not** finance or admin tools, and FOH data never mixes with kitchen data.

## Who and how often

- The VM and two or three AVMs: daily, planning and sharing tasks.
- FOH staff on shared tablets: every open and every close.
- The owner (also the book's platform owner) and the head chef: occasionally, if at all.

## The change, as a whole picture

1. **One app, two sides.** The same Kitchen Book app and address. The first time a device opens it, before anyone logs in, it asks "Kitchen or Front of house?". The FOH side talks to **its own Firebase project** (its own database, rules, sign-in, daily read allowance and backups). Kitchen data cannot be read from the FOH side and the reverse, because they are different databases.
2. **Shared FOH tablets** are set to the FOH side and an area (Bar, Floor, Beer garden, Gaming), the way a kitchen section screen is set today. Only a manager changes that.
3. **People who work both sides** (the owner, maybe the head chef or the VM) switch sides on their own phone. Each side has its own PIN session and 04:00 lock. Switching locks the side you left.
4. **On the phone, two drawers.** Everything the book keeps on a device (drafts, PIN details, saved day copies) is labelled by side, so a kitchen draft never shows on the FOH side.
5. **The FOH side reuses kitchen parts in FOH words:**
   - The VM sets up FOH sections (like the head chef's kitchen sections).
   - Open and setup lists, pack down and clean down lists, by section, ticked on the tablet (the Cleaning page's repeating section jobs and the Night close guide).
   - Manager to-do: one private list shared by the VM and AVMs (the Chef to-do, which the head chef and sous chefs share).
   - Today's team: the VM and AVMs put people on sections and breaks.
   - Later: requests (like Orders), wastage (spills, breakages, comps; quantities only, never dollars), events from the hotel's own website.
6. **Roles on the FOH side:** the VM in the head chef's place, the AVMs in the sous chefs' place, the owner through the existing platform-owner admin.
7. **People:** a generic "FOH team" login for the trial, with no staff names. Later the VM uploads the FOH roster from Humanforce; the book lists the FOH names it found (names and shift times only, never wages or contact details) and the VM ticks who to add. Those people are **names only, not logins**: labels for Today's team and sections, with ticks still made under the generic login.
8. **A privacy note on the FOH side** in plain words: what is kept, what is never kept, who sees it, where it is stored, how long, and how to be removed.
9. **Kitchen-only parts are off on the FOH side:** recipes, cooling, KBSnap covers, supplier orders, functions (functions stay in the kitchen book with the existing front of house functions role for now).
10. **Pilot first:** FOH sections, open and close lists, and the Manager to-do, with the generic login. Then Today's team with roster names, then requests, wastage and events, one at a time, each only if the pilot is used.

## Cost

- **Build:** the biggest part is plumbing, not pages: a second Firebase connection chosen by side, side labels on everything the phone keeps, a "front of house" kind that swaps kitchen words for FOH words and turns kitchen-only pages off, the side question before login, and the side switch. Then each FOH page is a reuse with FOH words. Several pull requests; the plumbing touches the startup files (`js/prep.js`, `js/device.js`, `js/boot.js`, `sw.js`, `js/upkeep.js`) and the security header.
- **Owner setup:** a new Firebase project, its GitHub environment and secrets, using the existing venue checklist (`docs/venues.md`).
- **Reads:** the FOH project has its own 50,000 a day; the kitchen's reads do not change except a small cost at the side question (none expected).
- **Rules:** the FOH project publishes its own rules. The kitchen's rules (229,634 of Google's 256,000 compiled bytes, measured 10 Dec 2026) are not touched.
- **Tests:** every kitchen change must also keep the FOH side working, so the click tests grow (now about 6 minutes on five runners per pull request).
- **Updates:** one app means one update. A kitchen change also asks FOH tablets to reload, and the reverse.
- **Risk:** the two drawers on the phone are the main one. A kitchen draft, PIN session or saved day showing on the FOH side, or a person's authority carrying across, would break the separation.

## What was considered and set aside

- **FOH inside the kitchen's own project and rules:** the rules have about 20,000 bytes of room before our own check fails (250,000), and the Your season personal panels are already waiting for room. A device's area setting grants no access today, so "only FOH staff log in on FOH tablets" would need new server rules too.
- **Two apps at two addresses** (like the Strand venue): the strongest separation on the phone, but people who work both sides have two apps and two sign-ins. The owner asked for one app.

## How we got here (owner, 10 Dec 2026, in conversation)

Asked about reading the hotel's What's On page for planning; wanted events for rostering and a start on FOH for the VM and AVMs; then an end goal of FOH's own prep-style, to-do, request, wastage and team pages, completely independent; then a separate Firebase project but one app ("Kitchen Book as the main brand app"); then VM-set sections, staff on sections, open and setup and pack down and clean down lists; then names from a FOH roster upload, with a privacy note, the owner to talk to the VM about privacy.

## Chef first, answered by the lead (for the reviewers to challenge)

- **Fix where you see it:** the VM and AVMs fix FOH lists from the FOH tablet or their phone, in their role, as the head chef does on Cleaning today. Not evidenced until designs exist.
- **Plain words:** the FOH side needs its own words (section, manager, open, close) and no kitchen words (station, chef, prep). The side question must make sense to someone who has never seen the book.
- **Upload what they have:** the Humanforce roster upload for names; open and close lists the VM may already have on paper or in a document could be uploaded like the cleaning schedule was (not in the proposal yet).
- **Defaults:** a new FOH side should start with sensible sections (Bar, Floor, Beer garden, Gaming) and starter open and close lists, not an empty setup.

## Design references the lead thinks apply

- **Things 3:** today's open and close jobs distinct from later ones; the manager to-do.
- **Todoist:** quick add of a manager task with visible defaults.
- **Linear:** one frame for both sides, the same names and placements, the side clear without a second navigation system.
- **Headspace:** the side question and the privacy note in calm, plain words.
- Not relevant at round 1: Airbnb, Flighty, Duolingo (no design yet).
