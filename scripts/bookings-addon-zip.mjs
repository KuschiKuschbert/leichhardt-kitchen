// Packs scripts/bookings-addon/ (the Bookings Numbers browser extension, docs/bookings-addon.md) into
// downloads/bookings-numbers.zip, the file Settings hands out. Same files in, same bytes out: names in order, a fixed
// date, nothing squeezed, so tests/bookings-addon.test.js can say the zip is the source.
//   node scripts/bookings-addon-zip.mjs       (after any change there: also raise its version, and ADDON_V in js/app.js)
import fs from 'node:fs';
import path from 'node:path';
import { crc32 } from 'node:zlib';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
export const FROM = path.join(ROOT, 'scripts/bookings-addon'), TO = path.join(ROOT, 'downloads/bookings-numbers.zip');

export function pack(dir = FROM) {
  const files = fs.readdirSync(dir).filter(f => !f.startsWith('.')).sort(), parts = [], index = [];
  let at = 0;
  for (const f of files) {
    const data = fs.readFileSync(path.join(dir, f)), name = Buffer.from(f), h = Buffer.alloc(26);
    h.writeUInt16LE(20, 0);                        // version needed; no flags, stored as it is
    h.writeUInt16LE(((2027 - 1980) << 9) | (1 << 5) | 1, 8);   // 1 January 2027
    h.writeUInt32LE(crc32(data), 10); h.writeUInt32LE(data.length, 14); h.writeUInt32LE(data.length, 18); h.writeUInt16LE(name.length, 22);
    const local = Buffer.concat([Buffer.from('PK\x03\x04', 'latin1'), h, name, data]);
    const tail = Buffer.alloc(14); tail.writeUInt32LE(at, 10);
    index.push(Buffer.concat([Buffer.from('PK\x01\x02', 'latin1'), Buffer.from([20, 0]), h, tail, name]));
    parts.push(local); at += local.length;
  }
  const dirs = Buffer.concat(index), end = Buffer.alloc(22);
  end.write('PK\x05\x06', 'latin1'); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10); end.writeUInt32LE(dirs.length, 12); end.writeUInt32LE(at, 16);
  return Buffer.concat([...parts, dirs, end]);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) { fs.writeFileSync(TO, pack()); console.log(path.relative(ROOT, TO) + ', ' + fs.statSync(TO).size + ' bytes'); }
