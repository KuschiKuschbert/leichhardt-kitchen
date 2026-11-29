// Synthetic preview only. This runs inside the browser fixture against the PR 932 layout.
function applyVenueStudy(design) {
  const pane = document.querySelector('.a-pane');
  const groups = [...pane.querySelectorAll(':scope > .k-home')];
  if (design === 'A') return;
  if (!window.studyObserver) {
    window.studyObserver = new MutationObserver(() => {
      const next = document.querySelector('.a-pane > .k-home');
      if (next && !next.dataset.study) applyVenueStudy(design);
    });
    window.studyObserver.observe(document.getElementById('app'), { childList: true, subtree: true });
  }
  if (!groups.length || groups[0].dataset.study) return;
  groups[0].dataset.study = design;
  const heading = group => group.querySelector('h3').textContent.trim();
  const jumps = document.querySelector('.a-onpage');
  const css = document.createElement('style');
  css.textContent = '.study-menu{display:grid;gap:.5rem;grid-template-columns:repeat(auto-fit,minmax(min(100%,18rem),1fr))}.study-menu button,.study-back,.study-fold{background:var(--surface-paper);color:var(--ink);font:inherit;text-align:left;border:1px solid var(--line);border-radius:.4rem;padding:.65rem .85rem;min-height:44px}.study-menu strong{display:block;font:700 1.3rem var(--display)}.study-menu small{display:block;margin-top:.25rem;color:var(--muted)}.study-back{margin-bottom:.6rem}.study-fold{width:100%;font-weight:700}.study-fold[aria-expanded=false]::after{content:" +";float:right}.study-fold[aria-expanded=true]::after{content:" −";float:right}.a-pane .k-home[hidden],.a-pane .study-menu[hidden],.a-pane .st-rows[hidden]{display:none}';
  if (!document.getElementById('study-css')) { css.id = 'study-css'; document.head.append(css); }
  jumps.style.display = 'none';
  if (design === 'B') {
    const menu = document.createElement('nav');
    menu.className = 'study-menu';
    menu.setAttribute('aria-label', 'Venue settings');
    pane.insertBefore(menu, groups[0]);
    const back = document.createElement('button');
    back.className = 'study-back';
    back.textContent = '‹ All venue settings';
    back.hidden = true;
    menu.after(back);
    let selected;
    for (const group of groups) {
      group.hidden = true;
      const button = document.createElement('button');
      const label = document.createElement('strong');
      label.textContent = heading(group);
      const names = document.createElement('small');
      names.textContent = group.querySelector('#up-toggle') ? 'File uploads, meeting minutes, guides' : [...group.querySelectorAll('.st-l')].slice(0,2).map(el=>el.textContent).join(' · ');
      button.append(label, names);
      menu.append(button);
      button.onclick = () => { window.studySection = label.textContent; selected = button; menu.hidden = true; back.hidden = false; group.hidden = false; back.focus(); };
      if (window.studySection === label.textContent) { selected = button; menu.hidden = true; back.hidden = false; group.hidden = false; }
    }
    back.onclick = () => { window.studySection = ''; groups.forEach(g=>g.hidden=true); menu.hidden=false; back.hidden=true; selected.focus(); };
    return;
  }
  const first = groups[0];
  first.querySelector('h3').textContent = 'Shifts, pack down & uploads';
  const upload = document.querySelector('#up-toggle');
  const files = upload.closest('.k-home');
  first.querySelector('.st-rows').append(upload, files.querySelector('#up-jobs'));
  files.querySelector('h3').textContent = 'Guides & minutes';
  for (const group of groups.slice(1)) {
    const title = group.querySelector('h3');
    const rows = group.querySelector('.st-rows');
    const toggle = document.createElement('button');
    toggle.className = 'study-fold';
    toggle.textContent = title.textContent;
    toggle.setAttribute('aria-expanded','false');
    title.replaceWith(toggle);
    rows.hidden = true;
    toggle.onclick = () => { rows.hidden = !rows.hidden; toggle.setAttribute('aria-expanded',String(!rows.hidden)); };
  }
}
