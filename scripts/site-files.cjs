/*
  The files the live site serves (13 Dec 2026, docs/site-publishing.md).
  Publish site used to upload the whole repository: about 555 MB a publish, of which about 20 MB is what the phones
  use (docs/ alone is about 515 MB of design study pictures). This is the one list of what a copy of the book holds:
    node scripts/site-files.cjs list           the files, one a line, and their total size on the last line
    node scripts/site-files.cjs build <folder> copy them into an empty folder (the Pages artifact, _site)
  scripts/venue-site.cjs uses isBookFile() too, so the two lists never drift apart.
  Not served: the notes (docs/, every .md), tests (run by node), scripts, workflows, .claude/, venues/ (read by the
  workflows only), the rules template and .gitignore. Same as what scripts/site-changed.sh calls "not needed".
  Leichhardt also serves two things a venue's copy does not: its own QR files (a venue makes its own) and
  tests/contact.html with tests/contact-page.js, which the live click tests open from the site (tests/library.test.js).
  Dotfiles such as .nojekyll are kept (git lists them).
*/
'use strict';
const fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const NOT_SERVED = /^(docs\/|scripts\/|\.github\/|\.claude\/|tests\/|venues\/)|\.md$|^firestore\.rules$|^\.gitignore$/;
const LIVE_TEST_PAGES = ['tests/contact.html', 'tests/contact-page.js'];

// A file every copy of the book holds (a venue's copy too).
function isBookFile(f) { return !!f && !NOT_SERVED.test(f); }
// A file the Leichhardt site serves.
function isServed(f) { return isBookFile(f) || LIVE_TEST_PAGES.indexOf(f) >= 0; }

function siteFiles(root) {
  root = root || ROOT;
  return execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28 }).split('\0').filter(isServed);
}

function build(out, root) {
  root = root || ROOT;
  if (fs.existsSync(out) && fs.readdirSync(out).length) throw new Error('The folder is not empty: ' + out);
  for (const f of siteFiles(root)) {
    const to = path.join(out, f);
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.copyFileSync(path.join(root, f), to);
  }
}

module.exports = { NOT_SERVED, LIVE_TEST_PAGES, isBookFile, isServed, siteFiles, build };

if (require.main === module) {
  const [cmd, out] = process.argv.slice(2);
  if (cmd === 'list') {
    const files = siteFiles();
    const bytes = files.reduce((n, f) => n + fs.statSync(path.join(ROOT, f)).size, 0);
    console.log(files.join('\n'));
    console.log(files.length + ' files, ' + (bytes / 1048576).toFixed(1) + ' MB');
  } else if (cmd === 'build' && out) {
    build(path.resolve(out));
    console.log('Built ' + out + ': ' + siteFiles().length + ' files.');
  } else { console.error('Usage: node scripts/site-files.cjs list | build <empty folder>'); process.exit(2); }
}
