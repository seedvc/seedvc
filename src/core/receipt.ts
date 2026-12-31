/** A signed record that a source said something at a time. See spec/0.1/receipts.md. */
export interface Receipt {
  v: 1;
  subject: string;
  metric: string;
  value: number;
  currency?: string;
  source: string;
  method: string;
  read_at: string;
  key: string;
  signature: string;
}
export type ReceiptBody = Omit<Receipt, 'signature'>;

/**
 * One exact spelling for any value: sorted fields, whole numbers only. The same facts always give the same bytes.
 * A file can hold interest such as 4.5, with four decimals at most, so its fingerprint may. What is signed never does.
 */
export function canonicalise(v: unknown, decimals = false): string {
  if (v === null || typeof v === 'boolean' || typeof v === 'string') return JSON.stringify(v);
  if (typeof v === 'number') {
    if (decimals && /^\d+\.\d{1,4}$/.test(String(v))) return String(v);
    if (!Number.isSafeInteger(v)) throw new Error('Signed data can only hold whole numbers.');
    return String(v);
  }
  if (Array.isArray(v)) return `[${v.map((x) => canonicalise(x, decimals)).join(',')}]`;
  if (typeof v === 'object') {
    const o = v as Record<string, unknown>;
    return `{${Object.keys(o).filter((k) => o[k] !== undefined).sort().map((k) => `${JSON.stringify(k)}:${canonicalise(o[k], decimals)}`).join(',')}}`;
  }
  throw new Error(`Cannot sign a ${typeof v}.`);
}

const bytes = (s: string): Uint8Array<ArrayBuffer> => new Uint8Array(new TextEncoder().encode(s));
const toB64 = (b: ArrayBuffer): string => btoa(String.fromCharCode(...new Uint8Array(b)));
const fromB64 = (s: string): Uint8Array<ArrayBuffer> => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

/** Fingerprint of an exact action or file. Change anything and the fingerprint changes. */
export async function fingerprint(v: unknown): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', bytes(canonicalise(v, true)));
  return 'sha256:' + [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function signReceipt(body: ReceiptBody, privateKey: CryptoKey): Promise<Receipt> {
  return { ...body, signature: toB64(await crypto.subtle.sign('Ed25519', privateKey, bytes(canonicalise(body)))) };
}

/** publicKey is the raw 32-byte Ed25519 key in base64. */
export async function verifyReceipt(receipt: Receipt, publicKey: string): Promise<boolean> {
  try {
    const { signature, ...body } = receipt;
    const key = await crypto.subtle.importKey('raw', fromB64(publicKey), 'Ed25519', false, ['verify']);
    return await crypto.subtle.verify('Ed25519', key, fromB64(signature), bytes(canonicalise(body)));
  } catch {
    return false;
  }
}
