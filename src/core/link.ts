import type { SeedFile } from './types.js';
import { validate } from './validate.js';

const MAX = 12_000;

/** Packs a file into the part of a web address after the #. Browsers never send that part to a server. */
export function toLink(file: SeedFile, base = 'https://seed.vc/preview'): string {
  const bytes = new TextEncoder().encode(JSON.stringify(file));
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  const packed = btoa(s).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
  if (packed.length > MAX) throw new Error('This file is too long to fit in a link. Send the file instead.');
  return `${base}#v1.${packed}`;
}

/** Reads a link back. Returns undefined for anything that is not a valid seed file. */
export function fromLink(link: string): SeedFile | undefined {
  const m = /#v1\.([A-Za-z0-9_-]+)$/.exec(link);
  if (!m || m[1]!.length > MAX) return undefined;
  try {
    const s = atob(m[1]!.replaceAll('-', '+').replaceAll('_', '/'));
    return validate(JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(s, (c) => c.charCodeAt(0))))).file;
  } catch {
    return undefined;
  }
}
