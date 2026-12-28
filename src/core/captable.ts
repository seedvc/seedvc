import type { SeedFile } from './types.js';

/** What was found in a cap table export: the agreements this format can work with, and everything it had to leave out, with the reason. */
export interface CapTable { company?: string; agreements: NonNullable<SeedFile['outstanding']>; skipped: { name: string; why: string }[] }

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const MOST = 20_000_000;

/** Unpacks a zip file with what every modern browser and Node already have. Anything odd is refused. */
export async function unzip(data: Uint8Array): Promise<{ name: string; text: string }[]> {
  const v = new DataView(data.buffer, data.byteOffset, data.byteLength);
  let end = data.length - 22;
  while (end >= 0 && v.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) throw new Error('This is not a zip file that can be read.');
  const count = v.getUint16(end + 10, true);
  let at = v.getUint32(end + 16, true);
  if (count > 500) throw new Error('This zip file has more than 500 files in it.');
  const out: { name: string; text: string }[] = [];
  let total = 0;
  for (let i = 0; i < count; i++) {
    if (at + 46 > data.length || v.getUint32(at, true) !== 0x02014b50) throw new Error('This zip file is damaged.');
    const [method, size, long, extra, note, from] = [v.getUint16(at + 10, true), v.getUint32(at + 20, true), v.getUint16(at + 28, true), v.getUint16(at + 30, true), v.getUint16(at + 32, true), v.getUint32(at + 42, true)];
    const name = new TextDecoder().decode(data.subarray(at + 46, at + 46 + long));
    at += 46 + long + extra + note;
    if (!/\.json$/i.test(name) || /(^|\/)(__MACOSX|\.)/.test(name)) continue;
    if (from + 30 > data.length || v.getUint32(from, true) !== 0x04034b50) throw new Error('This zip file is damaged.');
    const start = from + 30 + v.getUint16(from + 26, true) + v.getUint16(from + 28, true);
    const packed = data.slice(start, start + size);
    if (method !== 0 && method !== 8) throw new Error(`${name} is packed in a way that cannot be read here.`);
    const stream = method ? new Blob([packed]).stream().pipeThrough(new DecompressionStream('deflate-raw')) : new Blob([packed]).stream();
    const parts: Uint8Array[] = [];
    const reader = stream.getReader() as ReadableStreamDefaultReader<Uint8Array>;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.length;
      if (total > MOST) { await reader.cancel(); throw new Error('This cap table is larger than 20 MB when unpacked.'); }
      parts.push(value);
    }
    const whole = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
    let to = 0;
    for (const p of parts) { whole.set(p, to); to += p.length; }
    out.push({ name, text: new TextDecoder().decode(whole) });
  }
  return out;
}

/** Whole amounts only, because that is what a seed file holds. "150000.00" is one, "150000.50" is not. */
const whole = (v: unknown): number | undefined => {
  const m = /^\+?(\d{1,13})(?:\.0+)?$/.exec(typeof v === 'number' ? String(v) : typeof v === 'string' ? v : '');
  return m && Number(m[1]) > 0 ? Number(m[1]) : undefined;
};

/** Reads the open format that cap table tools share (Open Cap Table Format), and picks out the SAFEs that still stand. */
export function readCapTable(files: { name: string; text: string }[], currency: string): CapTable {
  const items: Obj[] = [];
  let company: string | undefined;
  let known = false;
  for (const f of files) {
    let d: unknown;
    try { d = JSON.parse(f.text.replace(/^\ufeff/, '')); } catch { continue; }
    const lists = Array.isArray(d) ? d : isObj(d) ? (Array.isArray(d.items) ? d.items : Object.values(d).flatMap((x) => (Array.isArray(x) ? x : []))) : [];
    if (isObj(d) && typeof d.file_type === 'string' && /^OCF_/.test(d.file_type)) known = true;
    if (isObj(d) && isObj(d.issuer) && typeof d.issuer.legal_name === 'string') company = d.issuer.legal_name;
    for (const x of lists) if (isObj(x) && typeof x.object_type === 'string') { items.push(x); known = true; if (x.object_type === 'ISSUER' && typeof x.legal_name === 'string') company = x.legal_name; }
  }
  if (!known) throw new Error('This does not look like an Open Cap Table Format export. Ask your cap table tool for an "OCF" export, as a .zip or .json file.');

  // Something that was cancelled, converted, transferred or taken back no longer stands as it was first written.
  const changed = new Map<string, string>();
  const WHY: Record<string, string> = { CANCELLATION: 'It was cancelled, in whole or in part.', CONVERSION: 'It has already turned into shares.', RETRACTION: 'It was taken back.', TRANSFER: 'It was transferred, so the numbers may have moved.' };
  for (const x of items) {
    const m = /^TX_CONVERTIBLE_(CANCELLATION|CONVERSION|RETRACTION|TRANSFER)$/.exec(x.object_type as string);
    if (m && typeof x.security_id === 'string') changed.set(x.security_id, WHY[m[1]!]!);
  }
  const agreements: CapTable['agreements'] = [];
  const skipped: CapTable['skipped'] = [];
  for (const x of items) {
    if (x.object_type !== 'TX_CONVERTIBLE_ISSUANCE') continue;
    const name = typeof x.custom_id === 'string' && x.custom_id ? x.custom_id.slice(0, 60) : 'One agreement';
    const skip = (why: string): void => { skipped.push({ name, why }); };
    const gone = changed.get(x.security_id as string);
    if (gone) { skip(gone); continue; }
    if (x.convertible_type !== 'SAFE') { skip(x.convertible_type === 'NOTE' ? 'It is a loan note. A seed file cannot work out interest.' : 'It is not a SAFE.'); continue; }
    const how = (Array.isArray(x.conversion_triggers) ? x.conversion_triggers : []).flatMap((t): Obj[] => (isObj(t) && isObj(t.conversion_right) && isObj(t.conversion_right.conversion_mechanism) && t.conversion_right.conversion_mechanism.type === 'SAFE_CONVERSION' ? [t.conversion_right.conversion_mechanism] : []));
    const terms = new Set(how.map((h) => JSON.stringify([h.conversion_valuation_cap, h.conversion_timing, h.conversion_discount])));
    const h = how[0];
    if (!h || terms.size > 1) { skip('Its price terms are not written in a way this can read.'); continue; }
    const paid = isObj(x.investment_amount) ? x.investment_amount : {};
    const cap = isObj(h.conversion_valuation_cap) ? h.conversion_valuation_cap : undefined;
    if (!cap) { skip('It has no valuation cap.'); continue; }
    if (paid.currency !== currency || cap.currency !== currency) { skip(`It is in ${String(paid.currency).slice(0, 3)}, and this raise is in ${currency}.`); continue; }
    if (h.conversion_timing !== 'POST_MONEY') { skip(h.conversion_timing === 'PRE_MONEY' ? 'Its cap is before the new money. A seed file can only work out post-money ones.' : 'It does not say if its cap is before or after the money.'); continue; }
    if (h.conversion_discount && Number(h.conversion_discount) > 0) { skip('It has a cap and a discount. A seed file can only hold the cap.'); continue; }
    const [amount, valuation_cap] = [whole(paid.amount), whole(cap.amount)];
    if (!amount || !valuation_cap) { skip('Its amounts are not whole numbers.'); continue; }
    agreements.push({ amount, valuation_cap, valuation_basis: 'post-money' });
  }
  return { ...(company ? { company } : {}), agreements, skipped };
}
/** What was read, in one or two sentences. */
export const capTableWords = (c: CapTable): string => {
  const n = c.agreements.length;
  const s = c.skipped.length;
  const from = c.company ? ` from the cap table of ${c.company.replace(/\.$/, '')}` : '';
  const left = s ? ` ${s} left out: ${c.skipped.slice(0, 4).map((x) => `${x.name}. ${x.why}`).join(' ')}${s > 4 ? ` And ${s - 4} more.` : ''}` : '';
  return `${n ? `${n} earlier ${n === 1 ? 'agreement' : 'agreements'} read${from}.` : 'No earlier agreements that a seed file can hold.'}${left}`;
};
