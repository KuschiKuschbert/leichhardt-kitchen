// The KBSnap Windows download (once called KitchenSnap), unpacked from the repository secret KITCHENSNAP_WINDOWS_GZIP
// (docs/kitchensnap.md). The secret is base64 of either gzip (version 1.0) or Brotli (1.2 and later: smaller,
// so a bigger build still fits GitHub's 48 KB secret limit). Only a build whose SHA-256 is listed here is
// delivered. When a build is replaced, list the new one beside the old (merge that first, then change the
// secret), and drop the old one once every venue has the new one. A build too big for one
// secret is split in two: the second half goes in KITCHENSNAP_WINDOWS_GZIP_2 and is joined on here.
import { createHash } from 'node:crypto';
import { brotliDecompressSync, gunzipSync } from 'node:zlib';

export const KNOWN_BUILDS = {
  '8a66fab95848545c2d84280a836a8dc73c8a7144d9ae0edbb3f19b99d0d8adc8': 'KBSnap 1.4',
  '96376432bdc39bb5197dd8c1da3a2a4b3e9d165045efcd652eef9f5a7d79fa10': 'KBSnap 1.5',
  '375a97b1308cc9d7aa7ce742881df0770fb53a9195913b49410d08796d7b1f0e': 'KBSnap 1.6',
  '9337635423d5a4cce32bfa3accaf6b5187db034bb36b8f58d71e058c22aa17d3': 'KBSnap 1.7'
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
