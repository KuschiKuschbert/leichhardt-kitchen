// Standalone design study. The preview controller owns draft changes and the saved venue setting.
function serviceAdmin(ctx) {
  const savedTime = Number.isInteger(ctx.endMinute) && ctx.endMinute >= 0 && ctx.endMinute < 1440
    ? [Math.floor(ctx.endMinute / 60), ctx.endMinute % 60].map(n => String(n).padStart(2, '0')).join(':')
    : '';
  const validTime = /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(ctx.timeInput);
  const canSave = ctx.adminDirty && (ctx.manualOn || validTime);
  const feedback = ctx.adminFeedback || (ctx.adminDirty ? 'Unsaved change.' : '');
  return `<section class="night-admin" aria-labelledby="night-admin-title">
    <header class="night-admin-head">
      <p class="ad-eyebrow">Admin panel · Kitchen · Overview</p>
      <h1 id="night-admin-title" tabindex="-1">End of dinner service</h1>
    </header>
    <div class="night-admin-sheet">
      <section class="night-admin-editor" aria-labelledby="night-admin-setting">
        <div class="night-admin-current">
          <h2 class="label" id="night-admin-setting">Venue-wide setting</h2>
          <p>Currently <strong>${savedTime ? savedTime + ' Qld' : 'manual start'}</strong></p>
        </div>
        <fieldset class="night-admin-fieldset">
          <legend>When to start Night close</legend>
          <div class="night-admin-choices">
            <button type="button" aria-pressed="${ctx.manualOn}" data-night="set-manual">Manual start</button>
            <button type="button" aria-pressed="${!ctx.manualOn}" data-night="set-scheduled">At a set time</button>
          </div>
        </fieldset>
        ${ctx.manualOn ? '' : `<div class="night-admin-time">
          <label for="night-admin-time">Dinner service ends</label>
          <input id="night-admin-time" type="time" lang="en-GB" step="60" required data-night-time
            aria-describedby="night-admin-time-help" value="${esc(ctx.timeInput)}">
          <small id="night-admin-time-help">Queensland time (Qld), 24-hour clock. <output for="night-admin-time" data-night-clock>${validTime ? esc(ctx.timeInput) : ''}</output></small>
        </div>`}
        <p class="night-admin-effect">${ctx.manualOn
          ? 'Cooks open Night close from Home when their section is ready.'
          : 'Shared kitchen stations open their section’s pack down and keep it in front until all five steps are checked. An open entry waits for the cook to finish. Personal phones get one invitation.'}</p>
        <div class="night-admin-dock">
          <button type="button" class="btn dark" data-night="save-time"${canSave ? '' : ' disabled'}>Save setting</button>
          <button type="button" class="btn" data-night="cancel-time"${ctx.adminDirty ? '' : ' disabled'}>Cancel</button>
          <p class="night-admin-feedback" role="status" aria-live="polite">${esc(feedback)}</p>
        </div>
      </section>
      <details class="night-admin-access"><summary>Simulated owner admin</summary>
        <p>At Leichhardt, the owner needs a verified Google account, an active head chef PIN session and a matching grant on this device. Saving here only changes the preview.</p>
      </details>
    </div>
  </section>`;
}
