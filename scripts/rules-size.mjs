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
const jar = existsSync(dir) && readdirSync(dir).filter(f => /^cloud-firestore-emulator-.*\.jar$/.test(f)).sort().pop();
if (!jar) { console.error('No Firestore emulator jar in ' + dir + ': run the rules tests once (cd tests/rules && npm test).'); process.exit(2); }
const file = process.argv[2] || join(root, 'firestore.rules');
const out = execFileSync('java', ['-cp', join(dir, jar), join(here, 'RulesSize.java'), file], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
const size = +out.split('\n').pop();
const LIMIT = 256000, FAIL = 250000, WARN = 240000;
if (!(size > 0)) { console.error('Could not measure the rules: ' + out); process.exit(1); }
console.log('Rules compiled size: about ' + size + ' bytes of Google\'s ' + LIMIT + ' (fails here from ' + FAIL + ').');
if (size >= FAIL) { console.error('Too big: Google would refuse or nearly refuse this release. Make room first (docs/rules-publication.md).'); process.exit(1); }
if (size >= WARN) console.log('WARN: within ' + (LIMIT - size) + ' bytes of Google\'s limit.');
