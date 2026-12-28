import type { Goal, SeedFile } from './types.js';

/** A goal, with everything the company has said about it since the first time. */
export interface Kept extends Goal {
  /** The first day that was given, and the first words, if either has changed since. */
  first: string; was?: string | undefined;
  /** The version it was first said in. */
  since: number;
  /** `late` is open and past its day. `gone` was said in an earlier version and is not in this one. */
  state: 'open' | 'late' | 'met' | 'missed' | 'dropped' | 'gone';
  /** Days between the first day that was given and the day it was met. Below zero is early. */
  days?: number | undefined;
}
const ORDER: Kept['state'][] = ['late', 'open', 'met', 'missed', 'dropped', 'gone'];
export const daysBetween = (a: string, b: string): number => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);

/**
 * What was said and what happened, worked out from every version. The founder writes the result, and the versions keep the promise:
 * a day that was moved shows the day it was moved from, and a goal that was taken out does not disappear.
 */
export function goalsKept(versions: { number: number; file: SeedFile }[], today: string): Kept[] {
  const first = new Map<string, { goal: Goal; since: number }>();
  const last = new Map<string, Goal>();
  for (const v of [...versions].sort((a, b) => a.number - b.number)) for (const g of v.file.goals ?? []) {
    if (!first.has(g.id)) first.set(g.id, { goal: g, since: v.number });
    last.set(g.id, g);
  }
  const now = new Set((versions.reduce<{ number: number; file: SeedFile } | undefined>((a, b) => (a && a.number > b.number ? a : b), undefined)?.file.goals ?? []).map((g) => g.id));
  const out = [...last].map(([id, g]): Kept => {
    const f = first.get(id)!;
    const state = !now.has(id) ? 'gone' : g.result ?? (g.by < today ? 'late' : 'open');
    return { ...g, first: f.goal.by, since: f.since, state, ...(f.goal.goal === g.goal ? {} : { was: f.goal.goal }), ...(g.on ? { days: daysBetween(f.goal.by, g.on) } : {}) };
  });
  return out.sort((a, b) => ORDER.indexOf(a.state) - ORDER.indexOf(b.state) || (a.state === 'open' || a.state === 'late' ? a.by.localeCompare(b.by) : (b.on ?? b.by).localeCompare(a.on ?? a.by)));
}
