# The error log

The head chef asked on 11 December 2026 for the book's own error log, not an outside service, and for app events too:
"Unnecessary logout, flicker disturbances stuff like that." It catches what goes wrong on the kitchen's phones and
tablets, groups it, and shows it to the admin in **Admin, Kitchen setup, Error log**, where each group can be marked
fixed.

## What is caught

| Kind | Where | Words in the log |
| --- | --- | --- |
| Error | `js/boot.js`, any error the page did not catch (`window` `error`) | fixed words (Fixed words below), the file and line |
| Failed task | `js/boot.js`, a promise nobody caught (`unhandledrejection`) | fixed words, with its code |
| Caught error | `LK_ERR.note(err, where)`, for a failure the book handles but wants on the log | the place, then fixed words |
| Event | `LK_ERR.event(msg, detail)` from `js/prep.js` and `js/boot.js` | fixed words, with the detail of that time |

The events (fixed words, so each groups by itself; the detail says who, why and when):

- **Lock screen: <reason>**: `privacyLock()`. Detail: who, shared or personal device, minutes since last use, the page.
  **Lock screen: revoked** also ends with its cause, one of the fixed words under Fixed causes below.
- **Signed out**: `signOutPerson()`. Detail: who, and Tapped Sign out or Handed over.
- **Device sign-in lost**: Firebase signed the device's own sign-in out (the book signs in again).
- **Typed time not kept**: the device's sign-in changed and the function form could not take in a time still in its box.
  The lock goes on. No detail: the error can hold a recipe or a name.
- **Unsaved work not read at a lock**, **Sales reminder not read at a lock**, **Batch labels not put away** and
  **Open form not closed at a lock**: an open form threw while the book was locking, or handing over (the batch labels).
  The lock goes on, and work it could not read counts as held (`docs/device-sessions.md`). Detail: for the first and
  the last, which form (Cleaning, Delivery, Recipes, Functions, Suppliers or Prep pages), Recipes for a drawing too, and
  Night close for the last; nothing for the other two. Never the error, which can hold a recipe or a name. It comes after its Lock screen line.
- **Unsaved work not read**: an open form threw when the book asked it for unsaved work outside a lock. It counts as
  unsaved, so the person is asked first. Detail: which form, as above, or Night close. Once for each form each time the
  book opens. Never the error.
- **Open form not put away**: a page threw as Sign out or Not me put it away, its page closed for
  another one, or one clean-up threw at a lock or a hand-over. The next page, the lock or the hand-over still comes. Detail: which page (Prep standards, Admin insights, Proofreader,
  Delivery, Cleaning, Suppliers, Supplier list, Recipes, Functions, Night close) or which step (Open sheet, Open list,
  Cooling, Functions list, Error log, Live lists, Notes, Lock screen).
  Recipes covers drawings and print cards. Two pages at once are one line in the log, with the first page's name.
- **Database part failed**: the Firestore SDK threw as the book asked for the kitchen's settings. Its own queue has
  failed. The page shows Try again, which opens the book again. No detail, and the error itself is not logged there.
- **Live list not stopped**: the Firestore SDK threw as a lock or a hand-over stopped a live list or ended the session.
  Its own queue has failed. The lock goes on. No detail.
- **Google sign-in ended by itself**: the owner's Google sign-in ended without the book ending it (`dropGoogle()`
  clears it first, so the book's own sign-outs are not logged here).
- **Book reloaded by itself: <why>**: the next open after a reload the book made (the 04:00 refresh, an update nobody
  asked for, a saved copy repaired, the kitchen PIN changed in another tab, Try again after the database part failed). **Book reloaded: Update now tapped** when someone asked for it. Before each such
  reload the book calls `LK_ERR.why()`.
- **Book opened again and again**: four or more opens of the book in 3 minutes on one device, whatever caused them.
- **Screen redrawn again and again**: more than 40 redraws (`draw()`) in 2 seconds, at most once a minute. This is
  the flicker the head chef saw.

The general error handler ignores browser extension errors, the browser's `ResizeObserver loop` notice and missing assets. The separate detector below covers local scripts and stylesheets.

## Fixed words

An error is written in fixed words, not its own text. `fault()` in `js/boot.js` writes it as `<type>: <sentence>`, with ` (<code>)`
when there is one. `tests/error-log-words.test.js` holds it to that.

- **Type:** a browser's own type of error, or FirebaseError. Any other is `Error`.
- **Sentence:** one of the list below, chosen by the words the browsers and Firestore use. No match is `text not kept`; an
  error without a text is `no message`. A plain text that was thrown or rejected with is always `text not kept`,
  whatever it says. An error that cannot be read at all is `Error: text not kept` too.
- **Code:** one of Firestore's codes, one the book gives its own errors (`CODES`), or `auth/` and small letters. Any other
  is left out.
- **One name**, after `is not a function` and `is not defined` only (`is not a function: row.trim`): what the code
  called it, from the browser's own sentence, for an error thrown in the book's own files. At most 40 letters, a plain
  code name, no three digits in a row. The property looked for on null is not kept.
- **Stack:** at most 10 lines of `function (file:line:column)`, without the message. Only the book's files and Firebase's
  are named, the rest is `(another site)`. A function keeps a plain name only; one with a dot (`Object.x`) keeps its place.
- **Page:** the first word of the address, when the router knows it (`pageWord()` in `js/app.js`): `#/fn`. The same in the
  detail of an event. Any other address is `#/other`. What happens before `js/app.js` has loaded (a reload, an error at the
  start) gets its page as soon as it has; without it the page stays empty.
- **Group:** the fingerprint is made from these words and the place, never from the text.

Sentences: Firestore internal assertion, Firestore invalid data, not allowed by the rules, document read while offline,
missing index, IndexedDB server lost, IndexedDB internal error, IndexedDB without a transaction, IndexedDB transaction
already finished, IndexedDB deleted by the user, IndexedDB could not be opened, IndexedDB connection closing, used
before it is ready, not valid JSON, cannot read a property of null or undefined, cannot set a property of null or
undefined, cannot use null or undefined as an object, is not a function, is not defined, is not iterable, too much
recursion, not a valid selector, text not in the expected form, storage is full, could not load a script, could not
reach the network, not a valid date, page element already gone, an error in another site's script. An error that keeps
coming back as `text not kept` gets a sentence of its own (`SAID`).

**IndexedDB** is the phone's own database. The book keeps drawings in it, Firebase the device's sign-in, and the service
worker which saved copy of the book is current (`docs/saved-shell-generations.md`). An error inside the service worker
itself is not in this log. An iPad can lose the database while the book is open (WebKit's reports 197050 and 273827,
mostly after the book was behind another app): that is `IndexedDB server lost` or `IndexedDB internal error`, and
`without a transaction` or `connection closing` can follow. `text not in the expected form` is Safari's one sentence for
several faults, among them a bad selector and a server answer that is not JSON: the place says which.

**A closed list:** the type, the sentence, the code (but `auth/`), the page, why a screen locked, why the book was opened
again, and the words under Fixed causes. Anything else is `other`, or left out.

**Checked by its form only:** the one name, a function's name, the name of a file in `js/`, an `auth/` code, the place
given to `LK_ERR.note()`, and an event's words and detail. An event's words are the book's own, written in its code: plain
letters, no four digits in a row. A detail is one of three forms: who and their role, with how they left or the device,
the minutes and the page; a count of draws and the page; or plain words. Any other detail is left out. So this keeps any
other text, names and addresses from getting in by accident. It does not stop code that puts them there: a new event never
takes any other text or an error.

Every record is put through this again just before it is sent (`tidy()`), whoever wrote it: an older book can have left
some on the phone, and one open in another tab can still add its own. One that is not in the form gets it, with a new
group and the counts it had, so one marked fixed can show as new once. When the phone cannot store that, nothing is sent
and it tries again a minute later.

## Fixed causes

Three signals say which of a few things happened. Each word comes from a closed list in `js/prep.js` (`LOCK_WHY`,
`SAVE_KIND`, `waitStep()`), never from a name, an id, a path, typed words or an error. `tests/error-log-causes.test.js`
tries them and checks that each word is here. A new word joins the code, this note and that test together.

**Lock screen: revoked** ends with `Cause: <words>.` The lock, the words on screen and the PIN are the same for all.

| Cause | What it says |
| --- | --- |
| `held work` | The book was about to settle a save whose person had lost the right to make it, and locked for that. It does not say whether the save was sent, accepted or refused. |
| `session time over / settings refused` | The server refused the kitchen's settings two minutes or more after this session's own end, by this device's clock: its own estimate, not the server's answer. |
| `session in date / settings refused` | The same refusal while the session still had two minutes or more left, by the same estimate. Behind it can be: the person's PIN was reset or changed, they were taken off the staff list, the session was ended in another tab or on a handover, or the rules changed. The device cannot tell these apart. |
| `device sign-in lost` | Firebase ended the device's own sign-in. A Device sign-in lost line comes with it. |
| `device sign-in changed` | The device has another sign-in than the one the session belongs to, for example from another tab. |
| `locked before a reload` | The book opened again on a screen that was locked as revoked. The first lock is the earlier one: do not count this as another. |
| `other` | The settings were refused with no session to compare with, before the clock was checked, or within two minutes of the session's end, before or after, where the device's clock and the server's can disagree. |

A repeat of the same event keeps only the latest detail, so with several revoked locks on one device in a day the log
shows the number of them and the cause of the last. A reload of the locked screen before the next PIN is such a repeat: its
`locked before a reload` can take the place of the first cause, and the cause is then not known. The kitchen's record is
also one for each message and day, so when a second device sends the same message its detail (cause, kind or step) takes
the place of the first device's.

**Health: Save refused** has the kind of save as its detail. It goes by the collection, the kind of write and which
fields are there, never by what is in them (`saveKind()`). A save of several records is named by what the person did: a
booking with its prep and order lines is `booking`, a drawing with its recipe is `drawing`. Records that only go along
(the past day mark, a section tally, a batch label, an earlier version, an audit line) are named only on their own.

| Kind | Kind | Kind | Kind |
| --- | --- | --- | --- |
| `prep line` | `prep tick` | `order line` | `wastage` |
| `transfer` | `delivery` | `batch label` | `supplier order tick` |
| `booking` | `cancellation clear` | `function sent` | `recipe` |
| `drawing` | `minutes` | `minutes sign` | `guide` |
| `ping` | `mail` | `to-do` | `team` |
| `shift` | `section tally` | `close check` | `cleaning` |
| `cooling` | `prep standard` | `drinks` | `suggestion` |
| `setting` | `change mark` | `admin` | `other` |
| `mixed` | | | |

`change mark` is the note that a past day changed, or that the mail was opened. `mixed` is several unrelated kinds in one
save, `other` a collection not on the list. Only the first refused kind of the day is kept on each device. The note does
not say that a line was lost: a refused `section tally` leaves its prep line saved.

**Health: Slow kitchen load** has the step the card was waiting for at 8 seconds as its detail:

| Step | Waiting for |
| --- | --- |
| `clock` | the server's time (it gives up after 10 seconds) |
| `files` | the database files |
| `device sign-in` | the device's own Firebase sign-in |
| `roster` | the names for the sign-in page |
| `settings` | the kitchen's own settings, after the names |
| `invalid setting` | nothing: the kitchen code kept on this device cannot be one, so the card never ends by itself |
| `other` | none of these |

The count starts with the loading card and goes on from Prep to Orders. It ends when the person leaves for a page that
is not itself loading, and starts again when they come back, so time spent on Recipes is not counted. The words on the card keep their
own time. A visit that another app, a lost signal or a lock broke is not counted. When the 8 seconds are looked at more
than 3 seconds late, the device slept or stood still: nothing is noted and the count starts again.

**Health: Kitchen opened later** follows only a Slow kitchen load kept in the log, in the same visit, once the page's own
list (Prep, Orders, Wastage or Transfers) is up for the person signed in and the server has answered for it. The card
going away, a list from the copy on the device, another page (Guides, Functions, Deliveries), a PIN box, the names, an error or no signal is not that. Without it nobody knows whether the kitchen opened: the person may have
gone elsewhere, closed the book, or opened a page this does not follow. Its detail is always `opened in the same visit`.

## Service diagnostics

The existing log also carries fixed Health events. A threshold crossing is a reason to investigate. It cannot establish that a particular person was locked out, a tap was wasted or data was lost.

| Signal | Trigger |
| --- | --- |
| Book script or stylesheet did not load | Separate signals for local scripts and stylesheets. Ignore known offline failures. A network problem can also prevent a file loading. |
| Slow startup or slow kitchen load | Record visible startup taking at least five seconds separately from a kitchen wait lasting eight seconds in the same visit, with the step it waited on (Fixed causes). |
| Kitchen opened later | After a slow kitchen load, the page's list came up in the same visit (Fixed causes). |
| Slow interaction | Two distinct clicks taking at least 500 ms in a minute on a browser with Event Timing. |
| Slow save or save still waiting | Record a confirmation after at least eight seconds separately from no confirmation after 30 seconds. The same save may trigger both. |
| Save refused, connection failure or other failure | Separate signals for ordinary foreground batches. Exclude quiet diagnostics, transactions and batches containing only background writes: activity, daily, view or miss tallies, and the marks a second device can be refused by design (April Fools started, Your season opened, a shift ping seen, Got it on a function card). One real write in the batch makes it count. A refusal because another device has just done the same thing is not counted either: the write is looked for once on the server (`alreadySo()`), and it counts unless every record is already so, apart from who and when. A refused prep tick is not counted when the line itself is ticked on the server, whoever ticked it, even if its batch label was not written; the page says Not saved as for any refusal, then takes it back if those words are still up (one read, only after the refusal). A return counts only while the loan is still open: one another device has returned or removed first does not. A refusal counts even if the page was behind another app when it came. A refused batch of more than three records always counts, except Mark all returned, which is looked at whole up to 30 items. When another device wrote some of the morning's rolled lines first, the rest roll again at once, so a line refused for good still counts. A refused minutes sign-off counts unless the server itself confirms the signature is there. Nothing counts after a lock or a change of person. |
| Repeated sign-in refusals | The existing three-failure wait starts. Refusals can span days. No PIN digits are recorded. The next person to sign in can be the sender. |
| Prep add sheet reopened | Three quick closes of the untouched sheet with its Close button, within 45 seconds of the first. Back, Escape or a tap on the dimmed page starts the count again. |
| Repeated tab returns | Four consecutive taps alternating between the same two main tabs, within 30 seconds of the first. Comparing two lists can be intentional. |

There is no tap trail. The phone keeps a short counter in memory. Samples contain fixed words and no typed text, page path or staff name in the detail. The existing private sender still attaches its normal role, writer, device and version metadata at upload. A sample during lockout stays local until the device has an authorised session and a connection. A phone which cannot recover, cannot start the logger or never reconnects may send nothing.

Only the first sample of each kind per device and kitchen day is queued. One the device could not store (full or blocked storage) does not count: the next of its kind tries once more. All 14 kinds share a separate daily allowance of 14 successful record sends and 28 retained samples. Ordinary errors and events go first. The admin Error log reads the newest 300 records of both kinds together, so on a busy fortnight samples can push the oldest errors off that page. The only extra reads on the phone are the look after a refused save (`docs/firestore-usage.md`). There are no new endpoints or listeners. The original local limits below describe ordinary entries. Clearing local storage can lose unsent samples. A previous release ignores the detector and still understands event records.

The separate owner-side watch reads bounded diagnostic fields and daily speed buckets. It keeps recent classifications private. Do not use absence of reports as proof of normal service. Reproduce with synthetic data before assigning a repair. No automated changes to grants, PINs, records, or live releases.

## On the phone

`js/boot.js` (`window.LK_ERR`, API 1) keeps every error in `localStorage` `lk.errlog`, so an error before sign-in, or
offline, is not lost. One entry per error per day: the fingerprint is the kind, the fixed words,
the file and the function (or the line, without one).

Limits on each device, each day:

- at most 15 different errors and, on their own allowance, 15 different events (the rest are counted as dropped, not
  kept), so a day of lock screens never pushes a real error out;
- at most 40 records sent, events at most 20 of them, errors first; 5 records a send, the first 5 seconds after an error;
- a repeat of an error already sent is added at most every 10 minutes (one timer; the earliest send wins, so errors
  that keep coming never push the send back; no polling);
- 30 entries kept; the oldest sent go first;
- a record the rules refuse three times is given up, so it cannot hold back the others in its batch; no signal or a
  session ending only tries again a minute later;
- the entries are read again from `localStorage` each time, so two tabs on one phone do not write over each other.

### Another kitchen

Another kitchen PIN on this device clears the entries, unsent ones too: they belong to the kitchen it leaves. The day's
limits stay. Clearing is not enough with the book open in two tabs: the second can have read the log just before and
write it back just after. So the log has a mark (29 Dec 2026, `leave()` in `js/boot.js`):

- The mark is a random word, never the PIN or anything made from it. The device keeps the current one in `lk.err.mark`.
  It starts with 0 until the device has left a kitchen, then 1. No log is stored without one.
- A new one is made when the kitchen PIN is forgotten, after the live lists have stopped (what stopping them logs goes
  too), when another PIN than the saved one is typed, as from a second tab still on the PIN card, and when the server
  refuses the saved PIN. Each time the saved PIN changes first, so no tab takes the new mark while the old PIN is still
  saved.
- Every saved log carries the mark its tab is on. Whoever reads a log with another mark drops its entries, from
  the phone too, before anything is shown or sent.
- A send still on its way at the change marks nothing when it lands, so the same error in the new kitchen is sent.
- A tab whose mark is not the device's current one looks again each time it logs or sends. If the kitchen PIN it is
  running on is the one the device has saved, it takes the current mark and carries on: with what is already stored
  under that mark, and nothing else. Otherwise it keeps and sends nothing. No mark on the tab or the phone (no room for
  one) is no match: only the PIN says. So a tab that opened during a change, or missed one, works again without a reload.
- What a tab has sent it remembers until it closes, so a phone with no room to note the send does not send it again from
  that tab.
- The log is removed before the new mark is stored, so a full phone has room for it. If the mark still cannot be
  stored, the old mark is removed too and the day's counts go with the log: nothing stored before can match.
- A log from before the mark has none. It stays while the device has left no kitchen, so what waited at the update is
  sent. After that it is dropped.
- While an update is under way, a tab still on the older book can leave a note behind for the next kitchen until it
  reloads. A change of kitchen made in such a tab only clears the list, as before. A phone too full to store the mark,
  with a tab on the older book, is the same gap.
- A mistyped or refused PIN counts as another kitchen, so notes waiting on the phone may be dropped.
- Prep logs none of its events while the device has no kitchen PIN, and after a refused PIN none until the next
  kitchen's names have come in: the name on the screen may be the last kitchen's.
- A kitchen that moves to a new PIN (`movePin()`) keeps its entries only on the phone that made the move. On every other
  phone the change of PIN counts as another kitchen, so notes waiting there may be dropped.
- While no mark can be stored nothing is sent from the log: it could not be noted as sent, and would go again and again.
  It tries again a minute later.
- Storage that cannot be read at all (blocked) is different: no other tab can write there, so the log stays in the page
  and is sent from it, and a change of kitchen empties it.

`tests/kitchen-pin-change-tabs.test.js` forces each order, and `tests/kitchen-pin-change-log.test.js` holds the cases with one tab. Pictures: `tests/proofs/two-tabs-old-log.proof.js`.

## Sending

`errSend()` in `js/prep.js` sends only when the device may write (`canW()`, a PIN session) and is online; otherwise the
errors wait and `accessChanged()` tries again after the next sign-in. It is one `W()` batch of merged sets to
`kitchens/KITCHEN_PIN/errors/<day>_<fingerprint>`:

`day, fp, kind, msg (300), src (160), stack (1500, the detail for an event), page (80), ver (20), dev (60), role (12),
n (an increment), last, done: false, by`

`ver` is the book's publish time (`document.lastModified`, kitchen time), `dev` the kind of device and browser
("iPhone Safari 18 app"), `role` the person's role or `function`. The write is **quiet**: `W(ops, null, null, true)`
leaves it off the Not sent strip and out of the handover wait, so an error record never holds up a Sign out.

`done: false` on every send: an error marked fixed that happens again opens itself again.

## The rules

`match /kitchens/KITCHEN_PIN/errors/{id}` in `firestore.rules`:

- read and delete: the admin only (`isAdmin()`);
- create: any PIN session or the admin, with the shape above, the id equal to `day_fp`, a 12 letter hex fingerprint,
  a known kind, the length limits, `n` a whole number above 0 and `done` false;
- update by a PIN session: the same shape, `n` growing by 1 to 1000, only `msg, src, stack, page, ver, dev, role, n,
  last, done, by` changing, `done` only false;
- update by the admin: only `done, doneAt, doneBy, by`.

`tests/rules/errlog.test.mjs` walks every role; `tests/rules/client-shapes.test.mjs` has the book's four calls. This is
a new collection, a looser rule: it publishes **before** the code.

## The admin page

`js/errlog-admin.js` (`window.LK_ERRLOG`, API 1), loaded when the page opens, on the owner's admin device only
(`intelligenceAllowed()`). It reads once on open and on Refresh: the last 14 days, newest first, at most 300 records
(300 reads; `tests/read-budget.test.js`). A laptop reopened on it by an update opens the Inbox instead (`startTab()`).

One card a group (the same fingerprint over all days and devices): the kind and state, the message, where, how often
and on how many days, the pages, devices, roles and versions, who sent it last, and the detail of the latest record
behind a fold. Filters: Open (the default), Errors, Events, Fixed, All; sort by last seen or seen most.

- **Mark fixed** sets `done`, `doneAt` and `doneBy` on every open record of the group.
- **Open again** clears them on every record of the group.
- A group with an open record after a fix says **Came back after it was marked fixed**.

`tests/error-log.test.js` covers catching, sending after sign-in, the 10 minute repeat, the daily limit, nothing
written with nobody signed in, the grouped page, Mark fixed, Open again, a refused save and hostile text.

## Privacy

The records are admin only. An event's detail can name the person it happened to (their name and role), the page and
the kind of device: what the book already knows. No PIN, no email, no typed text from a form, no address beyond the
book's own page names. An error is kept in fixed words (Fixed words).

## Council (quick check, 11 December 2026)

The head chef asked for this page by name and for its room ("visible in one of the rooms in the admin panel"), so the
session ran the quick check, not the five reviewers. It is a new admin tab, which counts as major: if the head chef
wants the full round 1 before it is published, it runs then.

- **Verdict:** Build smaller. One tab in Kitchen setup, nothing on any service page, no new sheet or pop-up, no prompt
  to staff. Cut: no alerts, no badge on the rail, no count in the Inbox, no export, no delete button (all could come
  later if the log proves its worth).
- **Chef first.** Fix where you see it: not relevant, staff never see the log and the fix is in the code; the head chef
  can only mark a group fixed, from the card itself. Plain words: the card's own words are plain ("Seen 5 times on 2
  days", "Came back after it was marked fixed", "Lock screen: idle"); an error shows its type and a fixed sentence (Fixed words; until 25 Dec 2026 the browser's own message); the stack is behind a fold
  named Technical detail. Works with nothing set.
- **Where it goes.** Its own page, because it is a list to work through over days, not something a service needs.
  Loudest thing: the state tag, Came back after it was marked fixed, in failure ink (a fix that did not work costs the
  most). Fiftieth use: Open is the first filter, so fixed groups stay out of the way; nothing on the page moves by
  itself.
- **Taps:** Admin, Kitchen setup, Error log: three taps from the admin panel, like Order deadlines. Mark fixed: one.
- **Devices:** the same flow at 390 px and 1280 px (the click test runs both). Widths not measured as screenshots in
  this session: Not evidenced.
- **Break-it findings.** (1) A device sending the same error with a different number in its message: the id leaves
  the numbers out, and the rules let the message change, so it joins the group (Checked in `tests/rules/errlog.test.mjs`).
  (2) A record the rules refuse could block its whole batch for ever: refused three times, it is given up (code review;
  Risk / Not evidenced on a real device). (3) The log writing while a person signs out: the write is quiet, off the Not
  sent strip and out of the handover wait (Checked in `tests/error-log.test.js`, Not sent strip).
