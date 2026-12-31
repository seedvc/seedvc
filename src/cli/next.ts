import { existsSync, readFileSync } from 'node:fs';
import { looseEnds, money, pageOf, parseDraft, priceOf, stillDue } from '../core/index.js';
import type { Overview } from './cloud.js';
import { kept } from './home.js';

/** One thing to do, in words, and the command that does it. The window, `seed next` and an assistant all read this list. */
export interface Step { id: string; do: string; run?: string; url?: string; /** Somebody is waiting for this one. */ waits?: boolean }
export function stepsFor(path: string, there?: Overview): Step[] {
  const named = path === 'seed.yaml' ? '' : ` ${path}`;
  if (!existsSync(path)) return [{ id: 'start', do: 'Set up your raise. It takes a minute, and stays on this computer', run: 'seed init --name "Your company"' }];
  const draft = parseDraft(readFileSync(path, 'utf8'));
  if (!draft.ok) return [{ id: 'fix', do: `Fix ${path}. ${draft.problems.length === 1 ? 'One line has' : `${draft.problems.length} lines have`} a problem`, run: `seed validate${named}`, waits: true }];
  const out: Step[] = [];
  const asked = there?.questions.filter((x) => !x.answer).length ?? 0;
  if (there?.waiting) out.push({ id: 'decide', do: `${there.waiting === 1 ? 'One thing is' : `${there.waiting} things are`} waiting for your yes or no`, url: `${there.url}/approvals`, waits: true });
  if (asked) out.push({ id: 'questions', do: `Answer ${asked === 1 ? 'a question' : `${asked} questions`} from ${asked === 1 ? 'an investor' : 'investors'}`, run: 'seed questions', url: `${there!.url}/questions`, waits: true });
  const apart = there?.people.filter((p) => p.state === 'different') ?? [];
  if (apart.length) out.push({ id: 'ends', do: `${apart[0]!.untrusted_text.name}${apart.length > 1 ? ` and ${apart.length - 1} more` : ''} told us something different from you`, run: 'seed ends', url: `${there!.url}/ends`, waits: true });
  const due = stillDue(there?.after ?? []).find((d) => d.due);
  if (due) out.push({ id: 'after', do: `${due.title}, by ${due.due}`, run: 'seed after', url: `${there!.url}/access#after` });
  const { missing } = pageOf(draft.file);
  if (missing.length) out.push({ id: 'fill', do: `Write ${missing.length === 1 ? 'the part' : `the ${missing.length} parts`} of your page that ${missing.length === 1 ? 'is' : 'are'} still empty`, run: 'seed write' });
  const list = there ? there.people.length : kept().length;
  if (!list) out.push({ id: 'ends', do: 'Find the loose ends: who might own part of this?', run: 'seed ends' });
  const silent = there?.people.filter((p) => p.state === 'new') ?? [];
  if (silent.length) out.push({ id: 'ends', do: `Ask ${silent.length === 1 ? silent[0]!.untrusted_text.name : `${silent.length} people`} what they have`, run: 'seed ends' });
  if (!there) out.push({ id: 'in', do: list ? 'Sign in, so that they can answer for themselves' : 'Sign in, to share it with investors', run: 'seed login' });
  else if (!there.version) out.push({ id: 'send', do: 'Send it to seed.vc, and publish the first version', run: `seed push${named}` });
  else if (!there.readers.length) out.push({ id: 'invite', do: 'Invite the first investor', url: `${there.url}/access` });
  return out.slice(0, 5);
}
/** A step as a sentence. A question keeps its own mark. */
export const sentence = (x: Step): string => (/[.?]$/.test(x.do) ? x.do : `${x.do}.`);
export const stepsText = (list: Step[]): string => (list.length ? list.map((x, i) => `${i + 1}. ${sentence(x)}${x.run ? `\n   ${x.run}` : ''}${x.url ? `\n   ${x.url}` : ''}`).join('\n') : 'Nothing is waiting for you.');
/** Loose ends that are open, in what is written so far. */
export const openEnds = (currency: string, there?: Overview): number => (there ? there.people.map((p) => looseEnds(p.company_says, p.they_say ?? undefined, currency).length) : kept().map((p) => looseEnds(p.ours, p.theirs, currency).length)).reduce((a, b) => a + b, 0);
export const figures = (path: string): string => { const d = parseDraft(readFileSync(path, 'utf8')); if (!d.ok) return ''; const { target, currency, terms } = d.file.round; return `${money(target, currency)}${priceOf(terms) ? ` at ${money(priceOf(terms)!.amount, currency)}` : ''}`; };
