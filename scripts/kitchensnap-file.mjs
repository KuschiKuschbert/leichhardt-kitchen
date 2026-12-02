// The KBSnap Windows download (once called KitchenSnap), unpacked from the repository secret KITCHENSNAP_WINDOWS_GZIP
// (docs/kitchensnap.md). The secret is base64 of either gzip (version 1.0) or Brotli (1.2 and later: smaller,
// so a bigger build still fits GitHub's 48 KB secret limit). Only a build whose SHA-256 is listed here is
// delivered. Both builds are listed while the secret is switched (merge this first, then change the secret), so
// a Publish rules run before the secret changes still delivers 1.0; drop 1.0 once every venue has 1.2. A build too big for one
// secret is split in two: the second half goes in KITCHENSNAP_WINDOWS_GZIP_2 and is joined on here.
import { createHash } from 'node:crypto';
import { brotliDecompressSync, gunzipSync } from 'node:zlib';

export const KNOWN_BUILDS = {
  '6dd11f01b69eb46929a23343bf381d33e1cc04b5452fe01cf214e3da81f34369': 'KitchenSnap 1.0',
  'e6404f985ff4b300001c05ab906606aae488c2eb10550931b7245c8049a5515a': 'KBSnap 1.2'
};

const LIMIT = { maxOutputLength: 1024 * 1024 };

export function unpackKitchenSnap(base64, base64Part2) {
  const packed = Buffer.from((base64 || '').trim() + (base64Part2 || '').trim(), 'base64');
  if (packed.length === 0) throw new Error('KBSnap secret is empty.');
  const gzip = packed[0] === 0x1f && packed[1] === 0x8b;
  let file;
  try { file = gzip ? gunzipSync(packed, LIMIT) : brotliDecompressSync(packed, LIMIT); }
  catch { throw new Error('KBSnap secret is neither gzip nor Brotli.'); }
  const version = KNOWN_BUILDS[createHash('sha256').update(file).digest('hex')];
  if (!version) throw new Error('KBSnap checksum mismatch.');
  return { file, version };
}
