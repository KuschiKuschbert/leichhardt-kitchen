// Fictional Sunday service. The job wording and checks come from the book's cleaning templates.
const workTasks = {
  Grill: [
    [
      ['Scrub grill and remove build-up', ['Grill scrubbed with brush and spatula', 'Build-up removed']],
      ['Wipe under grill'],
      ['Wipe and sanitise grill screen']
    ],
    [
      ['Wipe under the meat sticks'],
      ['Canopies, filters and panelling', ['Canopy and panelling cleaned', 'Filters cleaned']],
      ['Walls']
    ]
  ],
  Pans: [
    [
      ['Empty poaching pots'],
      ['Wrap and label nine-drawer pans fridge', ['All pans-fridge ingredients wrapped', 'Service stickers applied']],
      ['Turn off kick oven']
    ],
    [
      ['Wipe down the kick oven door'],
      ['Cover and label all food', ['All food covered', 'All food labelled'], true]
    ]
  ],
  'Hot larder': [
    [
      ['Decant ingredients and clean hot larder', ['Ingredients decanted into fresh containers', 'Sauce bottles and fridge wiped', 'Overhead shelves scrubbed', 'Bench tops scrubbed']],
      ['Clean impingers and shelf extensions', ['Impinger tops wiped', 'Shelf extensions removed and cleaned']],
      ['Wipe hot larder back wall and cryovac machine', ['Back wall wiped', 'Cryovac machine wiped']]
    ],
    [
      ['Clean down the Hot larder shelves'],
      ['Deep clean the coldroom floors'],
      ['Sinks', ['Filter emptied', 'Sink washed, rinsed and dried']]
    ]
  ]
};
const workPeople = ['Cook 1', 'Cook 2', 'Cook 3'];
const workUnits = ['g', 'kg', 'L', 'portions', 'pieces'];
const workReasons = ['Prep waste', 'Expired stock', 'Cooking fault', 'Returned', 'Excess production'];
const workDest = ['Pack down', 'Cleaning', 'Wastage', 'Tonight, for tomorrow', 'Order list'];
const workDates = ['', '', 'Sun 29 Nov', 'Mon 30 Nov', 'Next order cycle'];
const workAdds = ['', '', 'Log waste', 'Add to Monday prep', 'Add order request'];

function initialLedger() {
  const book = {};
  for (const section of Object.keys(workTasks)) {
    book[section] = workTasks[section].map(tasks => ({
      jobs: tasks.map(() => ({ state: 'open', by: '', recorder: '', checks: [] }))
    })).concat([2, 3, 4].map(() => ({ entries: [], reviewed: '' })));
  }
  Object.assign(book.Grill[0].jobs[0], { state: 'done', by: 'Cook 3', recorder: 'Cook 3', checks: [0, 1] });
  Object.assign(book.Pans[1].jobs[1], { state: 'pass', by: 'Cook 1', recorder: 'Cook 1', checks: [0, 1] });
  book.Grill[3].entries.push({ id: 'fixture-prep', item: 'Portion grill steaks', amount: '12 portions', by: 'Cook 3' });
  book.Pans[2].reviewed = 'Cook 3';
  return book;
}

function workLocal(section, k) {
  const key = 'work|' + s.currentUser + '|' + section + '|' + k;
  if (!drafts[key]) drafts[key] = { form: {}, edits: {}, detail: -1 };
  return drafts[key];
}

function seedItem(section, k, text) {
  if (!workTasks[section] || ![2, 3, 4].includes(k) || !String(text || '').trim()) return false;
  const form = workLocal(section, k).form;
  if (form.item && form.item.trim()) return false;
  form.item = String(text).trim().slice(0, k === 2 ? 80 : 160);
  saveDrafts();
  return true;
}

function statusFor(k, section) {
  const page = ledger[section][k];
  if (k > 1) return { done: Boolean(page.reviewed), label: page.reviewed ? 'Reviewed' : 'To review' };
  const count = page.jobs.filter(job => job.state === 'done').length;
  const done = count === page.jobs.length && count > 0;
  let label = count + '/' + page.jobs.length + ' done';
  if (page.jobs.some(job => job.state === 'blocked')) label = 'Unable to complete';
  else if (page.jobs.some(job => job.state === 'pass')) label = 'Awaiting Pass check';
  return { done, label };
}

function workEntryText(k, row) {
  if (k === 2) return row.item + ' · ' + row.amount + ' ' + row.unit + ' · ' + row.reason;
  return row.item + (row.amount ? ' · ' + row.amount : '');
}

function savedRows(k, section) {
  const page = ledger[section][k];
  if (k > 1) return page.entries.map(row => workEntryText(k, row) + ' · ' + row.by);
  return page.jobs.flatMap((job, i) => {
    const title = workTasks[section][k][i][0];
    if (job.state === 'done') return [title + ' · Done by ' + job.by + (job.verified ? ' · Checked by ' + job.verified : '')];
    if (job.state === 'pass') return [title + ' · ' + job.by + ' · Awaiting Pass check'];
    if (job.state === 'blocked') return [title + ' · Unable to complete · ' + job.reason];
    return job.checks.length ? [title + ' · ' + job.checks.length + (job.checks.length === 1 ? ' check saved' : ' checks saved')] : [];
  });
}

function workButton(act, val, content, css = '', extra = '') {
  return '<button type="button" class="nw-btn ' + css + '" data-act="nw-' + act + '" data-val="' + esc(val) + '" ' + extra + '>' + content + '</button>';
}

function workMessage(local) {
  return '<p class="nw-response ' + (local.error ? 'nw-error' : '') + '" aria-live="polite"' + (local.note ? '' : ' hidden') + '>' + esc(local.note || '') + '</p>';
}

function workWho(i, local) {
  if (!local.who || local.who.i !== i) return '';
  return '<div class="nw-picker"><strong>Who did this?</strong><div class="nw-controls">' +
    workPeople.map(by => workButton('who', by, esc(by))).join('') + workButton('cancel', '', 'Cancel', 'nw-subtle') + '</div></div>';
}

function workJob(k, section, i, local) {
  const [title, required = [], pass] = workTasks[section][k][i];
  const job = ledger[section][k].jobs[i];
  const complete = job.state === 'done';
  const awaiting = job.state === 'pass';
  const expanded = local.detail === i;
  const blocked = job.state === 'blocked';
  const count = job.checks.length;
  const detail = required.length || blocked;
  const caption = complete ? 'Done by ' + job.by + (job.verified ? ' · Checked by ' + job.verified : '') :
    awaiting ? 'Awaiting Pass check · ' + job.by :
    blocked ? 'Unable to complete · ' + job.reason :
    required.length ? (count ? count + '/' + required.length + ' checks saved' : required.length + ' required checks') : 'To do';
  const affordance = complete ? '' : awaiting ? (s.currentUser === 'Cook 2' ? workButton('verify', i, 'Verify Pass check') : '<small class="nw-by">Assigned to Cook 2</small>') :
    detail ? workButton('detail', i, expanded ? 'Hide' : 'Checks', 'nw-small', 'aria-expanded="' + expanded + '" aria-label="' + esc((expanded ? 'Hide checks for ' : 'Open checks for ') + title) + '"') :
    workButton('done', i, 'Tick', 'nw-small', 'aria-label="' + esc('Tick ' + title) + '"');
  let extra = '';
  if (expanded && detail && !complete && !awaiting) {
    const edits = local.edits[i] ?? job.checks;
    extra = '<div class="nw-detail">' +
      required.map((check, idx) => '<label class="nw-check"><input type="checkbox" data-nw-check="' + idx + '" data-nw-job="' + i + '"' + (edits.includes(idx) ? ' checked' : '') + '><span>' + esc(check) + '</span></label>').join('') +
      (pass ? '<small>Pass checks this after the work is recorded.</small>' : '') +
      '<small class="nw-unsaved" data-nw-edits="' + i + '"' + (local.edits[i] ? '' : ' hidden') + '>Checks edited on this device</small>' +
      '<div class="nw-controls">' + workButton('done', i, 'Record done', 'nw-primary') +
      (required.length ? workButton('checks', i, 'Save checks') : '') +
      workButton('block-open', i, 'Unable to complete', 'nw-subtle') + '</div>' +
      (local.block === i ? '<label class="nw-label">What stopped the job?<input data-nw-block="' + i + '" maxlength="120" value="' + esc(local.blockReason || '') + '"></label>' + workButton('block', i, 'Save reason') : '') + '</div>';
  }
  return '<li class="nw-job"><div class="nw-jobline"><span class="nw-stamp ' + (complete ? 'nw-done' : blocked || awaiting ? 'nw-attn' : '') + '" aria-hidden="true">' +
    (complete ? icon('check', 16) : blocked || awaiting ? icon('clock', 16) : '') + '</span><div class="nw-jobwords"><strong>' + esc(title) +
    '</strong><small>' + esc(caption) + '</small></div>' + affordance + '</div>' + extra + (complete || awaiting ? '' : workWho(i, local)) + '</li>';
}

function workOptions(values, selected, prompt) {
  return '<option value="">' + esc(prompt) + '</option>' + values.map(value =>
    '<option value="' + esc(value) + '"' + (value === selected ? ' selected' : '') + '>' + esc(value) + '</option>').join('');
}

function workField(name, label, value, options) {
  const id = 'nw-' + name;
  return '<div class="nw-label"><label for="' + id + '">' + esc(label) + '</label>' +
    (options.values ? '<select id="' + id + '" data-nw-field="' + name + '">' + workOptions(options.values, value, options.prompt) + '</select>' :
      '<input id="' + id + '" data-nw-field="' + name + '" type="text" maxlength="' + options.max + '" value="' + esc(value || '') + '" placeholder="' + esc(options.placeholder || '') + '"' + (options.decimal ? ' inputmode="decimal"' : '') + '>') + '</div>';
}

function workHasInput(form) {
  return ['item', 'amount', 'unit', 'reason'].some(key => String(form[key] || '').trim());
}

function workWriter(k, section, local) {
  const form = local.form;
  const page = ledger[section][k];
  const itemLabels = ['', '', 'What was wasted?', 'What needs prepping?', 'What do we need?'];
  const optional = k === 2 ? '' : ' (optional)';
  const list = page.entries.length ? '<ul class="nw-saved">' + page.entries.map(row =>
    '<li>' + icon('check', 15) + '<span><strong>' + esc(workEntryText(k, row)) + '</strong><small>' + esc(row.by) + '</small></span></li>').join('') + '</ul>' : '';
  const review = page.reviewed ?
    '<span class="nw-reviewed">' + icon('checkcircle', 17) + ' Reviewed by ' + esc(page.reviewed) + '</span>' + workButton('reopen', '', 'Reopen', 'nw-subtle') :
    '<span>' + (page.entries.length ? 'Finished checking ' + esc(section) + '?' : 'Checked ' + esc(section) + ' and nothing to add?') + '</span>' + workButton('review', '', 'Mark reviewed');
  return '<div class="nw-target">' + icon(k === 2 ? 'waste' : k === 3 ? 'prep' : 'orders', 16) +
    '<b>' + esc(workDest[k]) + '</b><span>' + esc(workDates[k]) + ' · ' + esc(section) + '</span></div>' +
    '<div class="nw-fields">' + workField('item', itemLabels[k], form.item, { max: k === 2 ? 80 : 160, placeholder: k === 3 ? 'Prep job' : 'Item name' }) +
    '<div class="nw-quantity">' + workField('amount', 'Amount' + optional, form.amount, { max: 40, decimal: k === 2, placeholder: k === 2 ? '0' : 'e.g. 2 trays' }) +
    (k === 2 ? workField('unit', 'Unit', form.unit, { values: workUnits, prompt: 'Select unit' }) : '') + '</div>' +
    (k === 2 ? workField('reason', 'Reason', form.reason, { values: workReasons, prompt: 'Select reason' }) : '') +
    '<div class="nw-controls">' + workButton('add', '', icon('plus', 16) + esc(workAdds[k]), 'nw-primary', workHasInput(form) ? '' : 'disabled') + '<small>Recording as ' + esc(s.currentUser) + '</small></div></div>' +
    workMessage(local) + list + '<div class="nw-review">' + review + '</div>';
}

function workPanel(k, section) {
  const local = workLocal(section, k);
  const content = k < 2 ?
    '<div class="nw-top"><strong>' + (k === 0 ? 'End-of-night jobs' : 'Section clean') + '</strong><span>' + esc(statusFor(k, section).label) + '</span></div>' +
    '<ul class="nw-jobs">' + workTasks[section][k].map((_, i) => workJob(k, section, i, local)).join('') + '</ul>' + workMessage(local) :
    workWriter(k, section, local);
  return '<div class="nw-work" data-nw-step="' + k + '" data-nw-snapshot="' + esc(JSON.stringify(ledger[section][k])) + '" data-nw-owner="' + esc(sessionKey()) + '" data-nw-section="' + esc(section) + '">' + content + '</div>';
}

function workInput(el) {
  const panel = el.closest('.nw-work');
  if (!panel || panel.dataset.nwOwner !== sessionKey()) return;
  const k = Number(panel.dataset.nwStep);
  const section = panel.dataset.nwSection;
  const local = workLocal(section, k);
  if (el.dataset.nwField) {
    local.form[el.dataset.nwField] = el.value;
    delete local.big;
    const add = panel.querySelector('[data-act="nw-add"]');
    if (add) add.disabled = !workHasInput(local.form);
  } else if (el.dataset.nwCheck !== undefined) {
    const i = Number(el.dataset.nwJob);
    const check = Number(el.dataset.nwCheck);
    const edited = new Set(local.edits[i] ?? ledger[section][k].jobs[i].checks);
    if (el.checked) edited.add(check); else edited.delete(check);
    local.edits[i] = Array.from(edited);
    const hint = panel.querySelector('[data-nw-edits="' + i + '"]');
    if (hint) hint.hidden = false;
  } else if (el.dataset.nwBlock !== undefined) {
    local.blockReason = el.value;
  } else return;
  local.note = '';
  const message = panel.querySelector('.nw-response');
  if (message) message.hidden = true;
  saveDrafts();
}

function workSay(local, message, error = false, focusField = '') {
  local.note = message;
  local.error = error;
  saveDrafts();
  draw();
  if (focusField) document.querySelector('[data-nw-field="' + focusField + '"]')?.focus();
  notify(message);
}

function workCommit(local, apply, message, fresh = () => true) {
  if (!s.online) {
    workSay(local, 'Not sent. Your work is here. Restore signal and try this action again.', true);
    return;
  }
  const accepted = commit(() => {
    apply();
    local.note = message;
    local.error = false;
    saveDrafts();
  }, message, fresh);
  if (!accepted) {
    delete local.who;
    workSay(local, 'Another cook changed this record. Check the latest entry before trying again.', true);
  }
}

function workWrite(k, section, local) {
  const form = local.form;
  const item = (form.item || '').trim();
  let amount = (form.amount || '').trim();
  if (!item) return workSay(local, k === 3 ? 'Write the prep job first.' : 'Write the item first.', true, 'item');
  if (k === 2) {
    const n = Number(amount.replace(',', '.'));
    if (!(n > 0 && n < 100000)) return workSay(local, 'Enter a positive amount under 100,000.', true, 'amount');
    if (!workUnits.includes(form.unit)) return workSay(local, 'Choose the unit.', true, 'unit');
    if (!workReasons.includes(form.reason)) return workSay(local, 'Choose the reason.', true, 'reason');
    amount = String(n);
    const big = { g: 2000, kg: 20, L: 20, portions: 100, pieces: 100 };
    if (n > big[form.unit] && local.big !== amount + form.unit) {
      local.big = amount + form.unit;
      return workSay(local, amount + ' ' + form.unit + '? Check the unit. Tap Log waste again if it is right.', true);
    }
  }
  if (!form.id) form.id = 'draft-' + (globalThis.crypto?.randomUUID?.() || Math.random().toString(36).slice(2));
  const record = { id: form.id, item, amount, by: s.currentUser };
  if (k === 2) Object.assign(record, { unit: form.unit, reason: form.reason });
  workCommit(local, () => {
    const page = ledger[section][k];
    if (!page.entries.some(row => row.id === record.id)) {
      page.entries.push(record);
      page.reviewed = '';
    }
    local.form = {};
    delete local.big;
  }, item + ' saved to ' + workDest[k] + ' · ' + section + '.');
}

function workAction(name, val, el) {
  if (!name.startsWith('nw-')) return false;
  const panel = el.closest('.nw-work');
  if (!panel) return false;
  const k = Number(panel.dataset.nwStep);
  const section = panel.dataset.nwSection;
  const local = workLocal(section, k);
  const page = ledger[section][k];
  const action = name.slice(3);
  const visiblePage = JSON.parse(panel.dataset.nwSnapshot);
  const samePage = () => JSON.stringify(ledger[section][k]) === panel.dataset.nwSnapshot;
  if (k > 1) {
    if (action === 'add') workWrite(k, section, local);
    if (action === 'review' && !page.reviewed) {
      if (workHasInput(local.form)) workSay(local, 'Save the entry or clear its fields before marking this section reviewed.', true);
      else workCommit(local, () => { ledger[section][k].reviewed = s.currentUser; }, section + ' reviewed in ' + workDest[k] + '.', samePage);
    }
    if (action === 'reopen' && page.reviewed) workCommit(local, () => { ledger[section][k].reviewed = ''; }, section + ' reopened in ' + workDest[k] + '.', samePage);
    return true;
  }
  const i = action === 'who' ? local.who?.i : Number(val);
  const job = page.jobs[i];
  if (action === 'cancel') { delete local.who; saveDrafts(); draw(); return true; }
  if (!job) return true;
  const [title, required = [], pass] = workTasks[section][k][i];
  const sameJob = () => JSON.stringify(ledger[section][k].jobs[i]) === JSON.stringify(visiblePage.jobs[i]);
  if (action === 'detail' || action === 'block-open') {
    if (action === 'detail') local.detail = local.detail === i ? -1 : i;
    else local.block = i;
    delete local.who;
    saveDrafts();
    draw();
    return true;
  }
  if (action === 'verify') {
    if (job.state === 'pass' && s.currentUser === 'Cook 2') workCommit(local, () => {
      Object.assign(ledger[section][k].jobs[i], { state: 'done', verified: s.currentUser });
    }, title + ' verified by ' + s.currentUser + '.', sameJob);
    return true;
  }
  if (job.state === 'done' || job.state === 'pass') return true;
  const checks = (local.edits[i] ?? job.checks).slice();
  const intended = action === 'who' ? local.who?.act : action;
  if (!['done', 'checks', 'block'].includes(intended)) return true;
  if (intended === 'done' && !required.every((_, n) => checks.includes(n))) {
    workSay(local, 'Tick every required check before recording ' + title + '.', true);
    return true;
  }
  if (intended === 'block' && !String(local.blockReason || '').trim()) {
    workSay(local, 'Write what stopped the job.', true);
    return true;
  }
  if (s.device === 'shared' && action !== 'who') {
    local.who = { i, act: intended };
    local.note = '';
    saveDrafts();
    draw();
    return true;
  }
  const by = action === 'who' ? val : s.currentUser;
  if (!workPeople.includes(by)) return true;
  const message = intended === 'checks' ? 'Checks saved for ' + title + '.' : intended === 'block' ?
    title + ' recorded as unable to complete.' : title + (pass ? ' recorded. Awaiting Pass check.' : ' recorded for ' + by + '.');
  workCommit(local, () => {
    const entry = ledger[section][k].jobs[i];
    if (entry.state !== 'done' && entry.state !== 'pass') {
      entry.checks = checks;
      if (intended !== 'checks') {
        Object.assign(entry, { by, recorder: s.currentUser, state: intended === 'block' ? 'blocked' : pass ? 'pass' : 'done' });
        entry.reason = intended === 'block' ? local.blockReason.trim() : '';
      }
    }
    delete local.edits[i];
    delete local.who;
    delete local.block;
    delete local.blockReason;
    if (intended !== 'checks') local.detail = -1;
  }, message, sameJob);
  return true;
}
