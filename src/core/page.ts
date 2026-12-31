import { isMap, parseDocument } from 'yaml';
import { dayWords, money } from './format.js';
import { parse } from './parse.js';
import { preview } from './preview.js';
import { starter, templateFor } from './starter.js';
import type { About, Parsed, SeedFile } from './types.js';

/** The parts of a company an investor asks about, and the question that fills each one. */
export const PARTS_ASKED: { about: About; title: string; ask: string }[] = [
  { about: 'team', title: 'Team', ask: 'Who are you, and what have you done before?' },
  { about: 'customers', title: 'Customers', ask: 'Who uses it, and who has promised to?' },
  { about: 'revenue', title: 'Revenue', ask: 'What comes in, and what do you keep after costs?' },
  { about: 'product', title: 'Product', ask: 'What works today?' },
  { about: 'market', title: 'Market', ask: 'How many people have this problem?' },
  { about: 'risk', title: 'What could go wrong', ask: 'What could stop this from working?' },
];
/** Which part a number from a source belongs to. */
const NUMBERS: Record<string, About> = { 'revenue.monthly': 'revenue', 'revenue.previous': 'revenue', 'revenue.largest_share': 'customers', 'customers.paying': 'customers', 'shipping.weeks': 'product', 'shipping.commits': 'product', 'npm.downloads': 'product', 'npm.downloads_before': 'product', 'pypi.downloads': 'product', 'pypi.downloads_before': 'product' };
const NAMES: Record<string, string> = { stripe: 'Stripe', github: 'GitHub', npm: 'npm', pypi: 'PyPI', website: 'your website', 'companies-house': 'Companies House', sec: 'the SEC' };

export interface PagePart { about?: About; title: string; ask: string; said: string[]; /** Sources that will fill this part once the founder connects them. */ waits: string[] }
/** What a file says about the company, part by part, and which parts are still empty. */
export function pageOf(file: SeedFile): { parts: PagePart[]; missing: { about: About; title: string; ask: string }[] } {
  const facts = file.facts ?? [];
  const parts: PagePart[] = PARTS_ASKED.map((p) => ({
    ...p,
    said: facts.flatMap((f) => ('statement' in f && f.about === p.about ? [f.statement] : [])),
    waits: [...new Set(facts.flatMap((f) => ('metric' in f && NUMBERS[f.metric] === p.about ? [NAMES[f.from] ?? f.from] : [])))],
  }));
  const rest = facts.flatMap((f) => ('statement' in f && !f.about ? [f.statement] : []));
  if (rest.length) parts.push({ title: 'Company', ask: '', said: rest, waits: [] });
  return { parts, missing: parts.flatMap((p) => (p.about && !p.said.length && !p.waits.length ? [{ about: p.about, title: p.title, ask: p.ask }] : [])) };
}

/**
 * A first draft can be shown before anyone has talked about terms. The format needs a round, so a usual one is filled in to make the file whole, and `terms` says that nobody chose it.
 * Whatever shows such a draft has to leave the round out.
 */
export function parseDraft(text: string): Parsed & { yaml: string; terms: boolean } {
  const doc = parseDocument(text, { logLevel: 'error' });
  if (doc.errors.length || !isMap(doc.contents) || doc.has('round')) return { ...parse(text), yaml: text, terms: true };
  const at = doc.getIn(['venture', 'country']);
  const country = typeof at === 'string' && /^[A-Z]{2}$/.test(at) ? at : 'US';
  doc.set('round', parse(starter(templateFor(country), undefined, country)).file!.round);
  const yaml = doc.toString({ lineWidth: 0 });
  return { ...parse(yaml), yaml, terms: false };
}
export const TERMS_ASKED = { title: 'The terms', ask: 'How much do you want to raise, at what valuation cap or price, and has anyone invested already?' };
/** What kind of agreement it is, in one line, because somebody has to agree to that too. */
export function agreement(file: SeedFile): string {
  const { template, terms: t } = file.round;
  if (template === 'priced-round') return `Investors get new shares now, at a set price. What comes with the shares, such as who is paid first if the company is sold, is in the agreement and not here.${file.outstanding?.length ? '' : ' Assumes that nothing signed earlier is still waiting to turn into shares.'}`;
  const kind = template === 'us-post-money-safe' ? 'On a US post-money SAFE.' : `${template === 'local-agreement' ? `The agreement is written where the company is.${t.interest ? ` ${t.interest}% interest a year.` : ''}` : 'On a UK advance subscription.'}${!t.longstop_months ? '' : template === 'local-agreement' ? ` Its last day is ${t.longstop_months} months after signing, and the agreement says what happens then.` : ` It turns into shares within ${t.longstop_months} months, even with no new round.`}`;
  return `${kind}${t.discount ? ` ${t.discount}% discount.` : ''}${file.outstanding?.length ? '' : ' Assumes that nobody has invested before.'}`;
}

const WIDE = 72;
const wrap = (text: string, width: number): string[] => {
  const out = [''];
  // Nothing in a file may move the cursor or change a colour in somebody's terminal.
  for (const w of text.replace(/\p{C}/gu, ' ').split(/\s+/).filter(Boolean)) {
    const last = out.length - 1;
    if (out[last] && out[last]!.length + 1 + w.length > width) out.push(w); else out[last] = out[last] ? `${out[last]} ${w}` : w;
  }
  return out;
};
const ORDER = ['existing', 'pool', 'earlier', 'new', 'next'];
const FILL: Record<string, string> = { existing: '█', pool: '▓', earlier: '▒', new: '░', next: '·' };

/** The page as plain text, for a terminal. It is 72 characters wide and needs no colour. */
export function drawPage(file: SeedFile, terms = true): string {
  const { parts } = pageOf(file);
  const p = preview(file);
  const left = 21;
  const name = file.venture.name.replace(/\p{C}/gu, ' ');
  const lines = [name.length < WIDE - 9 ? `${name.padEnd(WIDE - 7)}seed.vc` : name, ...(file.venture.summary ? wrap(file.venture.summary, WIDE) : []), '─'.repeat(WIDE)];
  for (const x of parts) {
    const words = [...x.said.flatMap((s) => wrap(s, WIDE - left)), ...(x.waits.length ? wrap(`Numbers from ${x.waits.join(' and ')}, once connected`, WIDE - left) : [])];
    (words.length ? words : ['(empty)']).forEach((w, i) => lines.push(`${(i ? '' : x.title).padEnd(left)}${w}`));
  }
  (file.goals ?? []).filter((g) => !g.result).slice(0, 4).flatMap((g) => wrap(`${g.goal.replace(/\.$/, '')}, by ${dayWords(g.by)}`, WIDE - left)).forEach((w, i) => lines.push(`${(i ? '' : 'What comes next').padEnd(left)}${w}`));
  lines.push('─'.repeat(WIDE));
  if (!terms) return [...lines, `${'The terms'.padEnd(left)}(not set yet)`].join('\n');
  lines.push(...wrap(p.headline, WIDE), ...wrap(agreement(file), WIDE));
  if (p.holders) {
    const list = ORDER.flatMap((who) => p.holders!.filter((h) => h.who === who));
    // Every holder gets at least one block. Whatever is left over goes to the largest.
    const sizes = list.map((h) => Math.max(1, Math.round(h.share.toNumber() * WIDE)));
    sizes[sizes.indexOf(Math.max(...sizes))]! += WIDE - sizes.reduce((a, b) => a + b, 0);
    lines.push(list.map((h, i) => FILL[h.who]!.repeat(sizes[i]!)).join(''));
    for (const h of list) lines.push(`${FILL[h.who]} ${h.label} ${h.share.short()}%`);
    if (p.cheque) lines.push(`${money(p.cheque.amount, file.round.currency)} buys ${p.cheque.share.short(3)}%`);
  }
  for (const x of p.uncounted) lines.push(...wrap(x, WIDE));
  return lines.join('\n');
}
