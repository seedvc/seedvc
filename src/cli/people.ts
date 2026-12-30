import { type EndRole, HAS, LOOSE, RIGHTS, ROLES, type Says, compare, looseEnds, readSays, sizeWords } from '../core/index.js';
import type { Screen } from './keys.js';
import { type Look, paint, safe, wrap } from './look.js';

export interface Somebody { name: string; role: EndRole; ours: Says; theirs?: Says | undefined; state?: string; words?: string }
const small = (s: string): string => s[0]!.toLowerCase() + s.slice(1);
const brief = (s: Says): string => `${s.has === 'money' ? 'money in' : s.has === 'promise' ? 'a promise' : small(HAS[s.has])}${s.size ? `, ${sizeWords(s.size)}` : ''}`;

/** The list as it reads in a terminal. Orange is only for what is open. */
export function people(l: Look, list: Somebody[], currency: string): string[] {
  const open = list.map((p) => looseEnds(p.ours, p.theirs, currency));
  const n = open.reduce((a, x) => a + x.length, 0);
  return [
    paint(l, 'bold', n ? `${n} loose ${n === 1 ? 'end' : 'ends'}` : 'No loose ends in what you wrote'), '',
    ...list.flatMap((p, i) => {
      const who = safe(p.name).split(' ')[0]!;
      const sides = p.theirs ? compare(p.ours, p.theirs, currency).filter((s) => !s.same) : [];
      const has = p.theirs && (p.ours.has !== p.theirs.has || sides.some((s) => s.what === 'How much'));
      const said = !p.theirs ? [] : has ? [`You say ${brief(p.ours)}. ${who} says ${brief(p.theirs)}`] : sides.map((s) => `${s.what}: you say ${small(s.ours)}, ${who} says ${small(s.theirs)}`);
      const lines = [...said, ...open[i]!.filter((x) => x !== 'different').map((x) => LOOSE[x].team as string)];
      return [
        `${lines.length ? paint(l, 'orange', '◌') : paint(l, 'green', '●')} ${paint(l, 'bold', safe(p.name))}  ${paint(l, 'soft', `${ROLES[p.role]}${p.state ? `. ${p.state}` : ''}`)}`,
        ...(lines.length ? lines.flatMap((x) => wrap(x, l.wide - 2)).map((x) => `  ${paint(l, 'orange', x)}`) : [`  ${p.theirs ? 'You both say the same' : `You wrote: ${brief(p.ours)}`}`]),
        ...(p.words ? wrap(`“${p.words}”`, l.wide - 2).map((x) => `  ${x}`) : []), '',
      ];
    }),
  ];
}

/** Asks about one person, in the words the site uses. A question that does not apply is not asked. */
export async function oneMore(s: Screen, currency: string): Promise<{ typed: Record<string, string>; who: Somebody }> {
  const typed: Record<string, string> = {};
  const name = await s.ask('What is their name?', (t) => (t && t.length <= 120 ? { ok: t } : { fix: 'Type a name, up to 120 letters.' }), 'Think of anyone you hesitate over. A person or an agency.');
  const pick = <T extends string>(o: Record<T, string>): { id: T; words: string }[] => (Object.keys(o) as T[]).map((id) => ({ id, words: o[id] }));
  const sure = { yes: 'Yes', no: 'No', unsure: 'Not sure' };
  const role = await s.choose('Who are they?', pick(ROLES as Record<EndRole, string>));
  typed.has = await s.choose('What do they have?', pick(HAS as Record<string, string>));
  /** Each answer is read by the same code as on seed.vc, so what is accepted here is accepted there. */
  const field = async (k: string, q: string, hint: string): Promise<void> => { typed[k] = await s.ask(q, (t) => { const r = readSays({ ...typed, [k]: t }, true); return r.ok ? { ok: t } : { fix: r.wrong }; }, hint); };
  if (['shares', 'options', 'promise'].includes(typed.has)) await field('size', 'How much?', 'Such as 2%, or 20,000 shares. Press Enter if you do not know.');
  if (typed.has === 'money') { await field('amount', `How much money, in ${currency}?`, 'A whole number. Press Enter if you do not know.'); await field('cap', 'At what valuation cap?', 'Press Enter if there is none, or you do not know.'); }
  if (!['nothing', 'unsure'].includes(typed.has)) typed.written = await s.choose('Is it in writing, and signed?', pick(sure));
  typed.made = await s.choose('Did they make anything the company uses, such as code, a design or a name?', pick({ yes: 'Yes', no: 'No' }));
  if (typed.made === 'yes') typed.over = await s.choose('Is there a signed paper that says the company owns it?', pick(sure));
  await field('owed', `Does the company owe them money? How much, in ${currency}?`, 'Unpaid fees, wages or a loan. Press Enter for nothing.');
  if (typed.has === 'money') { const right = await s.choose('Were they promised anything else?', pick({ none: 'Nothing else', ...RIGHTS })); if (right !== 'none') typed.rights = right; }
  const r = readSays(typed, true);
  if (!r.ok) throw new Error(r.wrong);
  return { typed: Object.fromEntries(Object.entries({ name, role, ...typed }).filter(([, v]) => v)), who: { name, role, ours: r.says } };
}
