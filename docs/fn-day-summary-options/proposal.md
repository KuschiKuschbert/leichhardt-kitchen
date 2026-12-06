# Proposal: a card for each day, and a Day prep list (5 December 2026)

Asked by the owner for the Functions page (`#/fn`). Round 1 of the [service council](../../.claude/skills/service-council/SKILL.md). Evidence: [packet.md](packet.md). Label for everything: **implemented app on the click-test stand-in, synthetic data, role-based review.** Nobody has watched a cook or front of house person use these.

## The ask, in the owner's words

"A button next to the day, when all functions are listed for the day, that gives a summarised list for the whole day with the prep for the day. On each individual day, in line with the day, draw a card around all functions of that day."

Answers given: both pieces, and the full council with three designs.

## The kitchen problem

A function day is often several functions. The cook on prep for that day wants one answer: what do I make, and how much of each ingredient, for all of them together. Today the page gives:

- Under each day, **To make for the day**: platter counts only (13 x Antipasto Platter), no ingredients.
- **Print prep sheet** next to each day: paper tiles, one per platter, ingredients **per platter**, "without multiplying or guessing amounts" (`docs/function-printing.md`). The cook multiplies in their head.
- Prep (`fnNeeds()`) and Orders (the **What it needs** fold) both sum ingredients across platters with `M.platterNeeds()`, but only for **today and tomorrow** (Prep) or for the functions with an order line (Orders). There is nothing for day 2 to day 14, and nothing on the Functions page itself.

**The real gap, stated narrowly:** ingredients added up across all of one day's functions, on screen, on the Functions page, for any day in its 7 or 14 day window.

The second ask is about the look. Today's page already wraps each upcoming day in a block (`.fn-day`) with its date and Print prep sheet on one line, then its cards, then the totals box. There is no visible edge, and Today is built differently (`.fn-sec`: a heading with a rule, a button row, cards). A card per day would make every day look the same and say where one day ends.

## The change

1. **Day prep**: a button on each day's line (Today too) that shows the day's platters and their summed ingredients, from `M.platterNeeds()`, with square-bracket or unreadable amounts shown as "To come", never guessed. No new reads: it uses the list the page already has and the recipes in the book.
2. **A card around each day**: the date and its buttons at the top, that day's functions inside, the totals inside. Today gets the same card.

## What it must not break

- One sum: ingredient totals come from `M.platterNeeds()`, never a new adder.
- One day rule: the totals line, the print sheet and the new list must show the same numbers for the same day. **They do not today for an overnight function** (see the packet, Break-it finding 1).
- Cancelled and draft functions stay out of every sum.
- No new reads, writes, listeners or rules.
- Service rules: no new top-bar button; nothing over a list during service unless it stops a mistake; count taps and lines at 390 px.

## Cost

Reads: none. Files: `js/functions.js`, `css/app.css`, one click test, notes. Risk: the day card changes the shape of the most-read part of the page on a phone (see the measurements in the packet).

## Chef first

- **Fix it where you see it:** the list is read-only and each function card already opens its sheet; a chef who sees a wrong amount fixes the recipe from the platter's recipe link (if the design carries one) or the card's existing Change. To be decided in the designs: whether a platter in the list links to its recipe card.
- **Plain words:** "Day prep" and "To come" are kitchen words already in the book. No technical word shows.

## Questions for Round 1

Is it worth building at all, given Print prep sheet and the totals line? Build, Build smaller, Don't build or Your call.
