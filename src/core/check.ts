export type Comparator = '>=' | '<=' | '==' | '>' | '<';
export interface Comparison { metric: string; op: Comparator; value: number }
export interface Reading { state: 'proven' | 'claimed' | 'stale'; value: number; expires?: string }
export type CheckResult = 'passing' | 'waiting' | 'unknown';

const COMPARISON = /^([a-z]+(?:\.[a-z_]+)+)\s*(>=|<=|==|>|<)\s*(\d{1,15})$/;

/** Reads "revenue.monthly >= 10000 and customers.paying >= 20". Anything else is refused; nothing is ever run as code. */
export function parseCheck(when: string): Comparison[] | null {
  const out: Comparison[] = [];
  for (const part of when.trim().split(/\s+and\s+/)) {
    const m = COMPARISON.exec(part.trim());
    if (!m) return null;
    out.push({ metric: m[1]!, op: m[2] as Comparator, value: Number(m[3]) });
  }
  return out;
}

const holds = (a: number, op: Comparator, b: number): boolean =>
  op === '>=' ? a >= b : op === '<=' ? a <= b : op === '==' ? a === b : op === '>' ? a > b : a < b;

/** A claimed or out-of-date fact gives "unknown". It can never make a check pass. */
export function runCheck(when: string, readings: Record<string, Reading>, now: Date = new Date()): CheckResult {
  const parts = parseCheck(when);
  if (!parts) throw new Error(`Not a check: ${when}`);
  let result: CheckResult = 'passing';
  for (const { metric, op, value } of parts) {
    const r = Object.hasOwn(readings, metric) ? readings[metric] : undefined;
    const usable = r && r.state === 'proven' && (!r.expires || now <= new Date(r.expires));
    if (!usable) { result = 'unknown'; continue; }
    if (!holds(r.value, op, value)) return 'waiting';
  }
  return result;
}
