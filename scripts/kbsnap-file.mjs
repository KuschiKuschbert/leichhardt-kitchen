// The KBSnap Windows download (once called KitchenSnap), unpacked from the repository secret KITCHENSNAP_WINDOWS_GZIP
// (docs/kitchensnap.md). The secret is base64 of either gzip (version 1.0) or Brotli (1.2 and later: smaller,
// so a bigger build still fits GitHub's 48 KB secret limit). Only a build whose SHA-256 is listed here is
// delivered. When a build is replaced, list the new one beside the old (merge that first, then change the
// secret), and drop the old one once every venue has the new one. A build too big for one
// secret is split in two: the second half goes in KITCHENSNAP_WINDOWS_GZIP_2 and is joined on here.
import { createHash } from 'node:crypto';
import { brotliDecompressSync, gunzipSync } from 'node:zlib';

export const KNOWN_BUILDS = {
  'e6404f985ff4b300001c05ab906606aae488c2eb10550931b7245c8049a5515a': 'KBSnap 1.2',
  '49f6f4325b309d02ccc23d61f35b437c4a9d998cb195f3c8547a4b2869b6e700': 'KBSnap 1.3'
};

const LIMIT = { maxOutputLength: 1024 * 1024 };

export function unpackKBSnap(base64, base64Part2) {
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
