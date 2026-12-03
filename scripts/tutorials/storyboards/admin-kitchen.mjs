// The admin Team, Prep and Kitchen setup rooms (docs/tutorial-videos.md): the last video of the series. Filmed as the
// synthetic Head chef in the admin demo kitchen (admin-today.mjs, adminDemo). Reset PIN is shown, never used, and
// Kitchen PIN and backup is never opened. Suppliers and pars opens its own page, so it is the last step. The roster file is made up (tests/roster-fixture.js, our own names).
import { createRequire } from 'module';
import { adminDemo, hide, showTab } from './admin-today.mjs';
import { L } from '../kit.mjs';

const require = createRequire(import.meta.url);
const roster = require('../../../tests/roster-fixture.js');
// next week's roster, Monday to Sunday, for the book's own people (no wages or award roles show on the page)
const monday = L.ymd(new Date(L.NOW + 6 * 86400000));
export const rosterFile = () => ({
  name: 'WeeklyDepartmentRosterReport.csv', mimeType: 'text/csv',
  buffer: Buffer.from(roster.build({ monday, people: [
    ['Sam Lee', 'Sous Chef', { 0: '10:00-21:00', 1: '10:00-21:00', 3: '10:00-21:00', 4: '10:00-21:00', 5: '10:00-21:00' }],
    ['Ann Moss', 'Chef de Partie', { 0: '10:00-15:00', 1: '16:00-22:00', 2: '10:00-22:00', 4: '16:00-22:00', 5: '10:00-22:00' }],
    ['Bo Tran', 'Demi Chef', { 1: '10:00-15:00', 2: '16:00-22:00', 3: '10:00-22:00', 5: '16:00-22:00', 6: '10:00-21:00' }]
  ] }))
});

// a person's editor on Staff and roles, and an admin page tab tapped in sentence s
const ed = '#pp-editor';
const tab = (t, s) => [{ s: s || 0, d: 0.1, clear: true, run: showTab(t) }, { s: s || 0, d: 0.4, tap: '.a-tab[data-t="' + t + '"]' }];
const toast = '.p-toast:not(.p-toast-old)';

export default {
  id: 'admin-kitchen',
  title: 'Admin: Team, Prep and Kitchen setup',
  sub: 'The people, the prep and how the kitchen is set up',
  done: "That's the whole Kitchen Book",
  hash: '#/admin',
  open: { admin: true, adminPage: 'people', wait: 2200 },
  extra: adminDemo(),
  setup: hide,
  intro: ['The admin panel, Team, Prep and Kitchen setup.', "Here's how to set up the people, the prep and the kitchen."],
  outro: ["That's the whole Kitchen Book. Thanks for watching."],
  steps: [
    {
      title: 'Staff and roles',
      say: ['Team opens on Staff and roles: everyone in the book.', 'Tap a name to open it. Pick a role, then tick what they may do: add, tick and remove lines.', 'The functions box sets who may create and edit functions.', 'Reset PIN lets a person choose a new PIN. Do it with them there.'],
      do: [
        { s: 0, d: 0.5, circle: '.a-tab[data-t="people"]', opts: { pad: 6 } },
        { s: 1, d: 0.3, tap: '[data-p="a-person-open"][data-id="ann"]' },
        { s: 1, d: 1.6, circle: ed + ' .ux-picker-trigger', opts: { pad: 4 } },
        { s: 1, d: 3.0, circle: ed + ' [data-perm="add"]', opts: { pad: 8 } },
        { s: 1, d: 3.8, circle: ed + ' [data-perm="tick"]', opts: { pad: 8 } },
        { s: 1, d: 4.6, circle: ed + ' [data-perm="del"]', opts: { pad: 8 } },
        { s: 2, d: 0.4, circle: ed + ' [data-perm="fn"]', opts: { pad: 8 } },
        // shown, never tapped: a reset is done with the person there
        { s: 3, d: 0.3, circle: '[data-p="a-reset-pin"][data-id="ann"]', opts: { pad: 6 } },
        { s: 3, d: 3.2, clear: true },
        // the phone shows the editor on its own, closed with the back arrow
        { s: 3, d: 3.4, tap: { desktop: '[data-p="a-person-close"]', phone: '.wtop [data-act="back"]' } }
      ]
    },
    {
      title: "Today's team",
      say: ["Today's team sets who is on each shift, their section and their break.", 'Each row is one person, with their hours, sections and break.', 'Choose roster file fills next week from the Humanforce roster.', 'The days come in as drafts. Check each one, then save it.'],
      do: [
        { s: 0, d: 0.5, tap: '.a-tab[data-t="plan"]' },
        { s: 1, d: 0.3, circle: '.tm-tlrow[data-id="ann"]' },
        { s: 2, d: 0.1, clear: true },
        { s: 2, d: 0.1, run: page => { page.once('filechooser', fc => fc.setFiles(rosterFile()).catch(() => {})); } },
        { s: 2, d: 1.4, tap: '[data-p="tm-roster-choose"]' },
        { s: 3, d: 0.3, circle: '.tm-roster [role="status"]' }
      ]
    },
    {
      title: 'Meeting minutes',
      say: ['Meeting minutes: write them after the meeting.', 'The team reads them and signs with their own PIN. The register shows who has signed.'],
      do: [
        ...tab('minutes'),
        { s: 0, d: 2.2, circle: '[data-p="mn-new"]', opts: { pad: 6 } },
        { s: 1, d: 0.6, circle: '.mn-tiles' }
      ]
    },
    {
      title: 'Prep minimums',
      say: ['The Prep room opens on Prep minimums: what each section should have ready before service.', "Pick a section, and set each item's minimum.", 'Smart prep par levels turns it on for the whole team.'],
      do: [
        { s: 0, d: 0.1, clear: true },
        { s: 0, d: 0.4, tap: '.a-group[data-g="prep"]' },
        { s: 1, d: 0.2, circle: '.ps-section .ux-picker-trigger >> nth=0', opts: { pad: 6 } },
        { s: 1, d: 2.0, circle: '[data-ps="edit"][data-id="rump"]', opts: { pad: 6 } },
        { s: 2, d: 0.3, circle: '[data-p="ps-rollout"]', opts: { pad: 10 } }
      ]
    },
    {
      title: 'Guides',
      say: ["Guides are the team's how-to sheets. Tap Add a guide to add one."],
      do: [
        ...tab('guides'),
        { s: 0, d: 2.6, circle: '[data-p="g-new"]', opts: { pad: 6 } }
      ]
    },
    {
      title: 'Match item names',
      say: ['Match item names is a review desk for the names the team writes.', 'Tap a name to check its recipe or supplier item.', 'This one already has its recipe. Tap Save and return to confirm the match.'],
      do: [
        ...tab('references'),
        { s: 0, d: 2.2, circle: '[data-ai="review-reference"] >> nth=0' },
        { s: 1, d: 0.4, clear: true },
        { s: 1, d: 0.6, tap: '[data-ai="review-reference"][data-value="ref:recipe:burger"]' },
        { s: 1, d: 2.2, circle: '#ai-recipeId-picker', opts: { pad: 6 } },
        { s: 2, d: 2.4, tap: '[data-ai="save"]' },
        { s: 2, d: 3.6, circle: toast }
      ]
    },
    {
      title: 'Spelling fixes',
      say: ['Spelling fixes shows lines where autocorrect saved other words.', 'Here, brie became brine.', 'Tap Restore original to put back what was typed. Or tap Edit wording.'],
      do: [
        ...tab('proofreader'),
        { s: 0, d: 2.4, tap: '[data-pr="review"] >> nth=0' },
        { s: 1, d: 0.2, circle: '.pr-comparison', opts: { pad: 6 } },
        { s: 2, d: 0.3, circle: '[data-pr="restore"]', opts: { pad: 6 } },
        { s: 2, d: 2.6, circle: '[data-pr="edit"]', opts: { pad: 6 } },
        { s: 2, d: 3.6, clear: true },
        { s: 2, d: 3.8, tap: '[data-pr="restore"]' },
        { s: 2, d: 4.8, circle: toast }
      ]
    },
    {
      title: 'Kitchen settings',
      say: ['Kitchen setup opens on Kitchen settings.', 'Each row says what it is set to. Tap it to change it.', 'Kitchen sections opens in place. Roster shift times sets the hours for each shift.', 'Pages staff see and the weekly top tickers are here too.'],
      do: [
        { s: 0, d: 0.1, clear: true },
        { s: 0, d: 0.4, tap: '.a-group[data-g="kitchen"]' },
        { s: 1, d: 0.3, circle: '[data-p="k-row"][data-r="shifts"]' },
        { s: 2, d: 0.3, tap: '[data-p="k-row"][data-r="secs"]' },
        { s: 2, d: 1.3, circle: '[data-k="a-ks0"]', opts: { pad: 6 } },
        { s: 3, d: 0.2, circle: '[data-p="k-row"][data-r="see"]' },
        { s: 3, d: 1.8, circle: '[data-p="k-row"][data-r="badges"]' }
      ]
    },
    {
      title: 'Deadlines and suppliers',
      say: ['Order deadlines: pick the days each supplier delivers, and when the order closes.', 'Remind us sets how long before, and the book reminds the team.', 'Suppliers and pars opens the catalogue and the supplier order.'],
      do: [
        ...tab('cutoffs'),
        { s: 0, d: 2.6, circle: 'fieldset.cut-dd >> nth=0' },
        { s: 0, d: 4.4, circle: '#cut-p0-picker', opts: { pad: 6 } },
        { s: 1, d: 0.3, circle: '#cut-r0-picker', opts: { pad: 6 } },
        ...tab('suppliers', 2),
        { s: 2, d: 2.4, circle: ':is(a, button):has-text("Manage catalogue")', opts: { pad: 6 } }
      ]
    }
  ]
};
