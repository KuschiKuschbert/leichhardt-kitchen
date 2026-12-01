// Google's compiled size of firestore.rules (2 Dec 2026, docs/rules-publication.md): fails from 250,000 bytes, so a
// pull request finds out before Publish rules does (Google refuses from 256,000). Needs Java and the Firestore
// emulator jar, which tests/rules downloads (npm test there, or firebase emulators:exec once).
import { execFileSync } from 'node:child_process';
import { readdirSync, existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url)), root = join(here, '..');
const dir = join(homedir(), '.cache', 'firebase', 'emulators');
// the newest emulator by version number (v1.19.8 after v1.9.4), the one tests/rules downloads
const ver = f => (f.match(/v(\d+)\.(\d+)\.(\d+)/) || [0, 0, 0, 0]).slice(1).map(Number);
const newer = (a, b) => { const x = ver(a), y = ver(b); return x[0] - y[0] || x[1] - y[1] || x[2] - y[2]; };
const jar = existsSync(dir) && readdirSync(dir).filter(f => /^cloud-firestore-emulator-.*\.jar$/.test(f)).sort(newer).pop();
if (!jar) { console.error('No Firestore emulator jar in ' + dir + ': run the rules tests once (cd tests/rules && npm test).'); process.exit(2); }
const file = process.argv[2] || join(root, 'firestore.rules');
let out = '';
try { out = execFileSync('java', ['-cp', join(dir, jar), join(here, 'RulesSize.java'), file], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim(); }
catch (e) { console.error('Could not measure the rules: ' + String(e.stdout || '').trim() + ' ' + String(e.stderr || '').split('\n').filter(l => !/^Picked up/.test(l)).slice(0, 5).join(' ').trim()); process.exit(1); }
const size = +out.split('\n').pop();
const LIMIT = 256000, FAIL = 250000, WARN = 240000;
if (!(size > 0)) { console.error('Could not measure the rules: ' + out); process.exit(1); }
console.log('Rules compiled size: about ' + size + ' bytes of Google\'s ' + LIMIT + ' (fails here from ' + FAIL + ').');
if (size >= FAIL) { console.error('Too big: Google would refuse or nearly refuse this release. Make room first (docs/rules-publication.md).'); process.exit(1); }
if (size >= WARN) console.log('WARN: within ' + (LIMIT - size) + ' bytes of Google\'s limit.');
