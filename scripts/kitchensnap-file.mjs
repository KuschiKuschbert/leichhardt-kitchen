// The KitchenSnap Windows download, unpacked from the repository secret KITCHENSNAP_WINDOWS_GZIP
// (docs/kitchensnap.md). The secret is base64 of either gzip (version 1.0) or Brotli (1.2 and later: smaller,
// so a bigger build still fits GitHub's 48 KB secret limit). Only a build whose SHA-256 is listed here is
// delivered. Both builds are listed while the secret is switched, so a Publish rules run before or after the
// secret changes still delivers a known build; drop 1.0 once every venue has 1.2.
import { createHash } from 'node:crypto';
import { brotliDecompressSync, gunzipSync } from 'node:zlib';

export const KNOWN_BUILDS = {
  '6dd11f01b69eb46929a23343bf381d33e1cc04b5452fe01cf214e3da81f34369': '1.0',
  '58fa82d6cc4da9393df0e2d27ae90e4435df8bad51d777c8b3ebeb77e40d5743': '1.2'
};

const LIMIT = { maxOutputLength: 1024 * 1024 };

export function unpackKitchenSnap(base64) {
  const packed = Buffer.from(base64 || '', 'base64');
  if (packed.length === 0) throw new Error('KitchenSnap secret is empty.');
  const gzip = packed[0] === 0x1f && packed[1] === 0x8b;
  let file;
  try { file = gzip ? gunzipSync(packed, LIMIT) : brotliDecompressSync(packed, LIMIT); }
  catch { throw new Error('KitchenSnap secret is neither gzip nor Brotli.'); }
  const version = KNOWN_BUILDS[createHash('sha256').update(file).digest('hex')];
  if (!version) throw new Error('KitchenSnap checksum mismatch.');
  return { file, version };
}
