import type { About, Problem, SeedFile } from './types.js';
import { parseCheck } from './check.js';

export const TEMPLATES = {
  'us-post-money-safe': { name: 'US post-money SAFE', country: 'US', currency: 'USD' },
  'uk-advance-subscription': { name: 'UK advance subscription', country: 'GB', currency: 'GBP' },
  // Any other agreement, in any country: whoever writes it decides what it is called. The sums need only the cap and the discount.
  'local-agreement': { name: 'An agreement written where the company is', country: '', currency: '' },
  // Shares are sold now, at a price both sides agreed. It works in any country, because the sums are the same everywhere.
  'priced-round': { name: 'Priced round, with new shares now', country: '', currency: '' },
} as const;

const MAX_MONEY = 1_000_000_000_000;
type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const say = (v: unknown): string => {
  const s = typeof v === 'string' ? `"${v}"` : JSON.stringify(v) ?? String(v);
  return s.length > 60 ? s.slice(0, 57) + '...' : s;
};

/** Finds the field someone probably meant, so a typing slip gets a useful answer. */
function nearest(word: string, options: readonly string[]): string | undefined {
  let best: string | undefined;
  let bestScore = Math.max(2, Math.floor(word.length / 3)) + 1;
  for (const o of options) {
    let row = Array.from({ length: o.length + 1 }, (_, i) => i);
    for (let i = 1; i <= word.length; i++) {
      const next = [i];
      for (let j = 1; j <= o.length; j++) {
        next[j] = Math.min(row[j]! + 1, next[j - 1]! + 1, row[j - 1]! + (word[i - 1] === o[j - 1] ? 0 : 1));
      }
      row = next;
    }
    if (row[o.length]! < bestScore) { bestScore = row[o.length]!; best = o; }
  }
  return best;
}

class Checker {
  readonly problems: Problem[] = [];
  add(path: string, message: string, fix: string): void { this.problems.push({ path, message, fix }); }

  object(v: unknown, path: string, allowed: readonly string[], required: readonly string[]): Obj | undefined {
    const at = path || 'the file';
    if (!isObj(v)) {
      this.add(path, `${at} should be a set of fields, not ${say(v)}.`, `Put its fields underneath it: ${allowed.join(', ')}.`);
      return undefined;
    }
    // A misspelt field counts as the one it was meant to be, so one slip gives one problem and not two.
    const meant: Obj = { ...v };
    for (const key of Object.keys(v)) {
      if (allowed.includes(key)) continue;
      const guess = nearest(key, allowed);
      if (guess && !(guess in v)) meant[guess] = v[key];
      this.add(join(path, key), `"${key}" is not a field ${path ? `of ${path}` : 'of a seed file'}.`,
        guess ? `Did you mean "${guess}"?` : `Remove it, or use one of: ${allowed.join(', ')}.`);
    }
    for (const key of required) {
      if (!(key in meant)) this.add(join(path, key), `${join(path, key)} is missing.`, `Add ${key} under ${at}.`);
    }
    return meant;
  }

  text(o: Obj, key: string, path: string, max: number, pattern?: RegExp, example?: string): void {
    if (!(key in o)) return;
    const v = o[key];
    const at = join(path, key);
    if (typeof v !== 'string') this.add(at, `${at} should be text, not ${say(v)}.`, `Put it in quotes${example ? `, for example "${example}"` : ''}.`);
    else if (!v.length) this.add(at, `${at} is empty.`, example ? `For example: ${example}.` : 'Add a value or remove the field.');
    else if (pattern && !pattern.test(v)) this.add(at, `${at} is ${say(v)}, which is not in the right form.`, `Write it like this: ${example}`);
    else if ([...v].length > max) this.add(at, `${at} is longer than ${max} characters.`, `Shorten it to ${max} characters or fewer.`);
  }

  /** A real day in the calendar, so 31st February is a mistake and not a goal. */
  day(o: Obj, key: string, path: string): void {
    if (!(key in o)) return;
    const v = o[key];
    const at = join(path, key);
    if (typeof v === 'string' && isDay(v)) return;
    this.add(at, `${at} is ${say(v)}, which is not a day in the calendar.`, 'Write the year, month and day, like this: "2027-03-31"');
  }

  whole(o: Obj, key: string, path: string, min: number, max: number, unit: string): void {
    if (!(key in o)) return;
    const v = o[key];
    const at = join(path, key);
    if (typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max) return;
    const digits = typeof v === 'string' ? v.replace(/[^\d.]/g, '') : '';
    const guess = /^\d+$/.test(digits) && !/[a-z]/i.test(String(v)) ? ` Write ${digits}.` : '';
    if (typeof v !== 'number') this.add(at, `${at} should be a plain whole number, not ${say(v)}.`, `Leave out currency signs, commas and quotes.${guess}`);
    else if (!Number.isInteger(v)) this.add(at, `${at} is ${v}, but it has to be a whole number.`, `Round it to a whole ${unit}.`);
    else this.add(at, `${at} is ${v}, which is out of range.`, `Use a whole number from ${min} to ${max}.`);
  }

  choice(o: Obj, key: string, path: string, options: readonly string[]): void {
    if (!(key in o)) return;
    const v = o[key];
    if (typeof v === 'string' && options.includes(v)) return;
    const guess = typeof v === 'string' ? nearest(v, options) : undefined;
    this.add(join(path, key), `${join(path, key)} is ${say(v)}, which seed.vc does not know.`,
      guess ? `Did you mean ${guess}?` : `Use one of: ${options.join(', ')}.`);
  }
}

export const isDay = (s: string): boolean => /^20\d\d-\d\d-\d\d$/.test(s) && new Date(`${s}T00:00:00Z`).toJSON()?.slice(0, 10) === s;
/** What can have happened to a goal. A goal with none of these is still open. */
export const RESULTS = ['met', 'missed', 'dropped'] as const;

/** The parts of a company a founder can say something about. */
export const ABOUT: readonly About[] = ['team', 'customers', 'revenue', 'product', 'market', 'risk'];

const join = (path: string, key: string | number): string => (path ? `${path}.${key}` : String(key));

/** Checks a file that has already been read into plain values. Every problem comes with a way to fix it. */
export function validate(data: unknown): { file?: SeedFile; problems: Problem[] } {
  const c = new Checker();
  const root = c.object(data, '', ['seed', 'venture', 'round', 'outstanding', 'cap_table', 'facts', 'goals', 'checks'], ['seed', 'venture', 'round']);
  if (!root) return { problems: c.problems };

  if ('seed' in root && root.seed !== '0.1') {
    c.add('seed', `seed is ${say(root.seed)}, but this version reads format "0.1".`, 'Write seed: "0.1", with the quotes.');
  }

  if ('venture' in root) {
    const v = c.object(root.venture, 'venture', ['name', 'country', 'entity', 'registration', 'website', 'summary'], ['name', 'country']);
    if (v) {
      c.text(v, 'name', 'venture', 160);
      c.text(v, 'country', 'venture', 2, /^[A-Z]{2}$/, 'US');
      c.text(v, 'entity', 'venture', 80);
      c.text(v, 'registration', 'venture', 40);
      c.text(v, 'website', 'venture', 300, /^https:\/\/\S+$/, 'https://example.com');
      c.text(v, 'summary', 'venture', 200);
    }
  }

  if ('round' in root) {
    const r = c.object(root.round, 'round', ['template', 'currency', 'target', 'minimum_ticket', 'terms'], ['template', 'currency', 'target', 'terms']);
    if (r) {
      c.choice(r, 'template', 'round', Object.keys(TEMPLATES));
      c.text(r, 'currency', 'round', 3, /^[A-Z]{3}$/, 'USD');
      c.whole(r, 'target', 'round', 1, MAX_MONEY, 'amount');
      c.whole(r, 'minimum_ticket', 'round', 1, MAX_MONEY, 'amount');
      if ('terms' in r) terms(c, r);
    }
  }

  if ('outstanding' in root) {
    list(c, root.outstanding, 'outstanding', (item, path) => {
      // What was signed is written down as it was signed. Nothing about it is refused because the sums cannot use it.
      const o = c.object(item, path, ['amount', 'valuation_cap', 'valuation_basis', 'discount', 'mfn', 'interest'], ['amount']);
      if (!o) return;
      c.whole(o, 'amount', path, 1, MAX_MONEY, 'amount');
      price(c, o, path);
    });
  }

  if ('cap_table' in root) {
    const t = c.object(root.cap_table, 'cap_table', ['file'], []);
    if (t) c.text(t, 'file', 'cap_table', 300);
  }

  const metrics = new Set<string>();
  if ('facts' in root) {
    const seen = new Set<string>();
    list(c, root.facts, 'facts', (item, path) => {
      const f = c.object(item, path, ['id', 'metric', 'from', 'statement', 'about'], ['id']);
      if (!f) return;
      id(c, f, path, seen);
      const sourced = 'metric' in f || 'from' in f;
      if (sourced && 'statement' in f) {
        c.add(path, `${path} has both a statement and a source.`, 'A fact is either read from a source (metric and from) or stated by a person (statement). Keep one.');
      } else if (sourced) {
        for (const k of ['metric', 'from']) if (!(k in f)) c.add(join(path, k), `${join(path, k)} is missing.`, 'A sourced fact needs both metric and from.');
      } else if (!('statement' in f)) {
        c.add(path, `${path} says nothing yet.`, 'Add a statement, or a metric and where it comes from.');
      }
      c.text(f, 'metric', path, 80, /^[a-z]+(\.[a-z_]+)+$/, 'revenue.monthly');
      c.text(f, 'from', path, 40, /^[a-z][a-z0-9-]*$/, 'stripe');
      c.text(f, 'statement', path, 240);
      if ('about' in f && sourced) c.add(join(path, 'about'), `${join(path, 'about')} is only for statements.`, 'Remove it. A fact read from a source already says what it measures.');
      else c.choice(f, 'about', path, ABOUT);
      if (typeof f.metric === 'string') metrics.add(f.metric);
    });
  }

  if ('goals' in root) {
    const seen = new Set<string>();
    list(c, root.goals, 'goals', (item, path) => {
      const g = c.object(item, path, ['id', 'goal', 'by', 'result', 'on', 'note'], ['id', 'goal', 'by']);
      if (!g) return;
      id(c, g, path, seen);
      c.text(g, 'goal', path, 160);
      c.day(g, 'by', path);
      c.choice(g, 'result', path, RESULTS);
      c.day(g, 'on', path);
      c.text(g, 'note', path, 240);
      if (g.result === 'met' && !('on' in g)) c.add(join(path, 'on'), `${path} was met, but it does not say when.`, 'Add the day it happened, like this: on: "2027-03-31"');
      if ('on' in g && g.result !== 'met') c.add(join(path, 'on'), `${join(path, 'on')} is only for a goal that was met.`, 'Add result: met, or remove the line.');
    });
  }

  if ('checks' in root) {
    const seen = new Set<string>();
    list(c, root.checks, 'checks', (item, path) => {
      const k = c.object(item, path, ['id', 'when'], ['id', 'when']);
      if (!k) return;
      id(c, k, path, seen);
      if (!('when' in k)) return;
      const parts = typeof k.when === 'string' && k.when.length <= 200 ? parseCheck(k.when) : null;
      if (!parts) {
        c.add(join(path, 'when'), `${join(path, 'when')} is not a check seed.vc can read.`, 'Compare a fact with a whole number, like this: revenue.monthly >= 10000');
        return;
      }
      for (const p of parts) {
        if (!metrics.has(p.metric)) {
          c.add(join(path, 'when'), `This check uses ${p.metric}, but no fact in the file reads it.`, `Add a fact with metric: ${p.metric} and where it comes from.`);
        }
      }
    });
  }

  return c.problems.length ? { problems: c.problems } : { file: data as SeedFile, problems: [] };
}

function list(c: Checker, v: unknown, path: string, each: (item: unknown, path: string) => void): void {
  if (!Array.isArray(v)) { c.add(path, `${path} should be a list.`, 'Start each item on its own line with a dash.'); return; }
  if (v.length > 200) { c.add(path, `${path} has ${v.length} items.`, 'Keep it to 200 or fewer.'); return; }
  v.forEach((item, i) => each(item, join(path, i)));
}

function id(c: Checker, o: Obj, path: string, seen: Set<string>): void {
  c.text(o, 'id', path, 60, /^[a-z0-9-]+$/, 'revenue-10k');
  if (typeof o.id !== 'string') return;
  if (seen.has(o.id)) c.add(join(path, 'id'), `Two items are both called "${o.id}".`, 'Give each one its own id.');
  seen.add(o.id);
}

const isPercent = (v: unknown): boolean => typeof v === 'number' && v > 0 && v < 100 && /^\d{1,2}(\.\d{1,4})?$/.test(String(v));
/** What sets the price of an agreement. This round and the earlier ones are read in the same way. */
function price(c: Checker, t: Obj, at: string): void {
  c.whole(t, 'valuation_cap', at, 1, MAX_MONEY, 'amount');
  c.choice(t, 'valuation_basis', at, ['pre-money', 'post-money']);
  c.whole(t, 'discount', at, 1, 99, 'percentage');
  if ('mfn' in t && t.mfn !== true) c.add(`${at}.mfn`, `${at}.mfn is ${say(t.mfn)}.`, 'Write mfn: true, or remove the line.');
  if ('interest' in t && !isPercent(t.interest)) c.add(`${at}.interest`, `${at}.interest is ${say(t.interest)}.`, 'Write the percentage for one year as a plain number, such as interest: 8. If there is none, remove the line.');
  if ('valuation_cap' in t && !('valuation_basis' in t)) {
    c.add(`${at}.valuation_basis`, 'The cap does not say whether it is before or after the new money.', 'Add valuation_basis: pre-money or valuation_basis: post-money. It changes how much you sell.');
  }
}

function terms(c: Checker, r: Obj): void {
  const at = 'round.terms';
  const t = c.object(r.terms, at, ['valuation_cap', 'valuation_basis', 'discount', 'mfn', 'longstop_months', 'interest', 'pre_money_valuation', 'new_pool'], []);
  if (!t) return;
  price(c, t, at);
  c.whole(t, 'longstop_months', at, 1, 60, 'number of months');
  c.whole(t, 'pre_money_valuation', at, 1, MAX_MONEY, 'amount');
  if ('new_pool' in t && !isPercent(t.new_pool)) c.add(`${at}.new_pool`, `${at}.new_pool is ${say(t.new_pool)}.`, 'Write the percentage of the company after the round as a plain number, such as new_pool: 10. If there is no new pool, remove the line.');

  if (r.template === 'priced-round') {
    if (!('pre_money_valuation' in t)) c.add(`${at}.pre_money_valuation`, 'A priced round needs a valuation.', 'Add pre_money_valuation: what the whole company is worth before this money. If your term sheet gives the value after it, take the money off first.');
    for (const k of ['valuation_cap', 'valuation_basis', 'discount', 'mfn', 'longstop_months', 'interest']) if (k in t) c.add(`${at}.${k}`, `A priced round has no ${k}, because investors get their shares now.`, 'Remove the line. If it belongs to an earlier agreement, put it under outstanding.');
    return;
  }
  for (const k of ['pre_money_valuation', 'new_pool']) if (k in t) c.add(`${at}.${k}`, `${k} is only for a priced round.`, 'Use template: priced-round if investors get shares now at a set price, or remove the line.');

  if (r.template === 'us-post-money-safe') {
    const kinds = ['valuation_cap', 'discount', 'mfn'].filter((k) => k in t);
    if (kinds.length !== 1) {
      c.add(at, kinds.length ? `A US SAFE cannot have both ${kinds.join(' and ')}.` : 'This SAFE has no price terms yet.',
        'The official forms offer one of three: a valuation_cap, a discount, or mfn. Keep one.');
    }
    if (t.valuation_basis === 'pre-money') c.add(`${at}.valuation_basis`, 'The US SAFE uses a post-money cap.', 'Write valuation_basis: post-money.');
  }
  if (r.template === 'uk-advance-subscription') {
    if (!('longstop_months' in t)) c.add(`${at}.longstop_months`, 'The agreement does not say when it must turn into shares.', 'Add longstop_months: 6. HMRC expects six months or less.');
    else if (typeof t.longstop_months === 'number' && t.longstop_months > 6) c.add(`${at}.longstop_months`, `A longstop of ${t.longstop_months} months is longer than HMRC expects for SEIS and EIS.`, 'Use 6 or fewer. HMRC says it is unlikely to give advance assurance for a longer one.');
    if ('mfn' in t) c.add(`${at}.mfn`, 'The UK template does not use mfn.', 'Remove the line.');
  }
  if (r.template !== 'local-agreement' && 'interest' in t) c.add(`${at}.interest`, r.template === 'us-post-money-safe' ? 'A SAFE is not a loan, so it has no interest.' : 'An advance subscription has no interest. HMRC looks for that.', 'Remove the line. If this is a loan, use template: local-agreement.');
}
