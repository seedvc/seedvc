import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { parseDocument } from 'yaml';
import { type EndRole, type SeedFile, amounts, money, moneyShort, pageOf, parse, parseDraft, preview, readSays, starter, toLink } from '../core/index.js';
import { problemsText } from '../actions.js';
import { Left, type Screen } from './keys.js';
import { head, page, paint, rule, safe, terms, wrap } from './look.js';
import { type Somebody, oneMore, people } from './people.js';

const LIST = 'loose-ends.json';

// ---- terms, moved with the arrow keys ----
export interface Dial { file: SeedFile; row: 0 | 1 }
/** One key, and what it does to the figures. The cap has no row if the agreement has no cap. */
export function turn(d: Dial, key: string, big = false): Dial {
  const cap = d.file.round.terms.valuation_cap;
  if (key === 'up' || key === 'down') return cap ? { ...d, row: d.row ? 0 : 1 } : d;
  if (key !== 'left' && key !== 'right') return d;
  const file = structuredClone(d.file);
  const now = d.row ? cap! : d.file.round.target;
  const list = d.row ? amounts(Math.min(1_000_000, now), Math.max(50_000_000, now), now) : amounts(Math.min(50_000, now), Math.max(5_000_000, now), now);
  const to = list[Math.max(0, Math.min(list.length - 1, list.indexOf(now) + (key === 'left' ? -1 : 1) * (big ? 4 : 1)))]!;
  if (d.row) file.round.terms.valuation_cap = to; else file.round.target = to;
  return { ...d, file };
}
/** Only the two figures change. Notes and order in the file stay as they are. */
export function written(text: string, file: SeedFile): string {
  const doc = parseDocument(text);
  doc.setIn(['round', 'target'], file.round.target);
  if (file.round.terms.valuation_cap) doc.setIn(['round', 'terms', 'valuation_cap'], file.round.terms.valuation_cap);
  return doc.toString({ lineWidth: 0 });
}
export async function adjust(s: Screen, path: string): Promise<void> {
  const l = s.look;
  const text = readFileSync(path, 'utf8');
  const r = parse(text);
  if (!r.ok) { s.say('', paint(l, 'orange', `${path} needs fixing first.`), ...problemsText(r.problems).split('\n')); return; }
  const first = preview(r.file);
  let d: Dial = { file: r.file, row: r.file.round.terms.valuation_cap ? 1 : 0 };
  const show = (keys = true): void => {
    const { round } = d.file;
    const line = (n: 0 | 1, name: string, v: number): string => `${d.row === n ? paint(l, 'green', '›') : ' '} ${name.padEnd(15)}${paint(l, d.row === n ? 'green' : 'soft', '‹')} ${paint(l, 'bold', money(v, round.currency).padStart(12))} ${paint(l, d.row === n ? 'green' : 'soft', '›')}`;
    s.draw([...terms(l, d.file, first), '', line(0, 'Raising', round.target), ...(round.terms.valuation_cap ? [line(1, 'Valuation cap', round.terms.valuation_cap)] : []),
      ...(keys ? ['', paint(l, 'soft', 'Left and right change it. Up and down move. S saves, Q leaves.')] : [])]);
  };
  s.say('');
  show();
  const save = await s.keys((k) => {
    if (k.name === 's' || k.name === 'return') return 'yes';
    if (k.name === 'q' || k.name === 'escape') return 'no';
    d = turn(d, k.name, k.shift);
    show();
    return undefined;
  });
  show(false);
  s.settle();
  const moved = d.file.round.target !== r.file.round.target || d.file.round.terms.valuation_cap !== r.file.round.terms.valuation_cap;
  if (save === 'yes' && moved) { writeFileSync(path, written(text, d.file)); s.say('', `${paint(l, 'green', 'Saved')} in ${path}.`); }
  else s.say('', moved ? `Not saved. ${path} is as it was.` : 'Nothing changed.');
}

// ---- the parts of the page that are still empty ----
export function withFact(text: string, about: string, statement: string): string {
  const doc = parseDocument(text);
  const ids = new Set((parseDraft(text).file?.facts ?? []).map((f) => f.id));
  let id = about;
  for (let n = 2; ids.has(id); n++) id = `${about}-${n}`;
  const fact = doc.createNode({ id, about, statement });
  if (doc.has('facts')) doc.addIn(['facts'], fact); else doc.set('facts', doc.createNode([{ id, about, statement }]));
  return doc.toString({ lineWidth: 0 });
}
async function fill(s: Screen, path: string): Promise<void> {
  const draft = parseDraft(readFileSync(path, 'utf8'));
  if (!draft.ok) return;
  s.say('', paint(s.look, 'soft', 'One or two plain sentences each. Press Enter to leave one for later.'));
  for (const m of pageOf(draft.file).missing) {
    await s.ask(`${m.title}. ${m.ask}`, (t) => {
      if (!t) return { ok: undefined };
      const next = withFact(readFileSync(path, 'utf8'), m.about, t.replace(/\s+/g, ' '));
      const r = parseDraft(next);
      if (!r.ok) return { fix: r.problems[0]!.message };
      writeFileSync(path, next);
      return { ok: undefined };
    });
  }
}

// ---- loose ends ----
type Typed = Record<string, string>;
function kept(): Somebody[] {
  let raw: unknown;
  try { raw = JSON.parse(readFileSync(LIST, 'utf8')); } catch (e) { if ((e as NodeJS.ErrnoException).code === 'ENOENT') return []; throw new Error(`${LIST} cannot be read. Fix it, or delete it to start again.`); }
  return (Array.isArray(raw) ? raw as Typed[] : []).map((x, i) => { const r = readSays(x, true); if (!r.ok) throw new Error(`${LIST}, person ${i + 1}: ${r.wrong}`); return { name: String(x.name ?? `Person ${i + 1}`), role: (x.role ?? 'other') as EndRole, ours: r.says }; });
}
const currencyIn = (path: string): string => { try { return parse(readFileSync(path, 'utf8')).file?.round.currency ?? 'USD'; } catch { return 'USD'; } };
export async function looseEnds(s: Screen | undefined, path: string, out: (lines: string[]) => void, look: Screen['look'], adding = false): Promise<unknown> {
  const cloud = await import('./cloud.js');
  const mine = cloud.signedIn();
  const load = async (): Promise<{ list: Somebody[]; currency: string; about: string; ids: { id: string; name: string; state: string }[]; url?: string }> => {
    if (!mine) return { list: kept(), currency: currencyIn(path), about: 'On this computer only', ids: [] };
    const e = await cloud.ends();
    return { currency: e.currency, about: `${e.name} on seed.vc${e.shown ? '. Investors can see how this is going' : ''}`, url: e.url, ids: e.people.map((p) => ({ id: p.id, name: p.untrusted_text.name, state: p.state })),
      list: e.people.map((p) => ({ name: p.untrusted_text.name, role: p.role, ours: p.company_says, theirs: p.they_say ?? undefined, state: p.state_words, ...(p.untrusted_text.their_words ? { words: p.untrusted_text.their_words } : {}) })) };
  };
  let now = await load();
  const show = (): void => out(['', head(look, now.about), '', ...(now.list.length ? people(look, now.list, now.currency) : ['Nobody is on the list yet. Think of founders, people who left, agencies,', 'advisers, earlier investors and anyone who lent you money.', ''])]);
  if (!s) { show(); return now.list; }
  if (!adding) show();
  let add = adding || !now.list.length;
  for (;;) {
    if (add) {
      const { typed } = await oneMore(s, now.currency);
      if (mine) await cloud.endsAdd(typed);
      else { const before = existsSync(LIST) ? JSON.parse(readFileSync(LIST, 'utf8')) as Typed[] : []; writeFileSync(LIST, `${JSON.stringify([...before, typed], null, 2)}\n`, { mode: 0o600 }); }
      now = await load();
      show();
      if (!mine && now.list.length === 1) out([paint(look, 'soft', `Kept in ${LIST} on this computer. It names people, so do not commit it.`)]);
    }
    const waiting = now.ids.filter((p) => p.state === 'new' || p.state === 'silent' || p.state === 'back');
    const next = await s.choose('', [
      { id: 'add', key: 'a', words: 'Add somebody' },
      ...(waiting.length ? [{ id: 'ask', key: 'k', words: `Ask ${waiting.length === 1 ? waiting[0]!.name : `${waiting.length} people`} what they have` }] : []),
      ...(mine ? [{ id: 'open', key: 'o', words: 'Open the list on seed.vc' }] : now.list.length ? [{ id: 'in', key: 'i', words: 'Sign in to ask them. They answer before they see this' }] : []),
      { id: 'quit', key: 'q', words: 'Done' },
    ]);
    add = next === 'add';
    if (next === 'quit') return undefined;
    if (next === 'open') cloud.open(now.url!);
    if (next === 'ask') {
      const url = await cloud.endsAsk(waiting.map((p) => p.id));
      out(['', paint(look, 'orange', 'Waiting for you. Nobody has been written to yet.'), 'Read the email and approve it here:', url]);
      cloud.open(url);
    }
    if (next === 'in') { await signIn(s); if (cloud.signedIn()) { out(['', `Your ${now.list.length === 1 ? 'person is' : `${now.list.length} people are`} still in ${LIST}. Send them with: seed ends push`]); return undefined; } }
  }
}
/** Moves the list on this computer to seed.vc, once. Somebody who is there already is left alone. */
export async function pushEnds(): Promise<string> {
  const cloud = await import('./cloud.js');
  if (!existsSync(LIST)) return `There is no ${LIST} here. Start one with: seed ends`;
  kept();
  const there = new Set((await cloud.ends()).people.map((p) => p.untrusted_text.name.toLowerCase()));
  const list = (JSON.parse(readFileSync(LIST, 'utf8')) as Typed[]).filter((x) => !there.has(String(x.name).toLowerCase()));
  for (const x of list) await cloud.endsAdd(x);
  return list.length ? `${list.length === 1 ? 'One person is' : `${list.length} people are`} on your list on seed.vc. Nobody has been told. You can delete ${LIST} now.` : 'Everybody in it is on seed.vc already.';
}

export async function signIn(s: Screen): Promise<void> {
  const cloud = await import('./cloud.js');
  const l = s.look;
  s.say('', 'Your browser opens seed.vc. Choose the company, and what this terminal may do.', paint(l, 'soft', 'It can never publish, invite or approve anything. If the browser does not open:'));
  await cloud.signIn((url) => process.stdout.write(`\n${url}\n`));
  s.say('', `${paint(l, 'green', 'Signed in.')} To end it later: seed logout`);
}

// ---- the first thing somebody sees ----
async function begin(s: Screen, path: string): Promise<void> {
  const l = s.look;
  s.say('', head(l), '', 'Let us set up your raise. It takes a minute, and everything stays on', 'this computer.');
  const name = await s.ask('What is the company called?', (t) => (t && t.length <= 120 ? { ok: safe(t) } : { fix: 'Type a name, up to 120 letters.' }));
  const where = await s.choose('Where is it?', [{ id: 'us', words: 'United States' }, { id: 'uk', words: 'United Kingdom' }, { id: 'other', words: 'Somewhere else' }]);
  const text = starter(({ us: 'us-post-money-safe', uk: 'uk-advance-subscription', other: 'local-agreement' } as const)[where], name);
  const file = parse(text).file!;
  const c = file.round.currency;
  const figure = (t: string): { ok: number } | { fix: string } => {
    const m = /^[$£€]?\s*(\d[\d,]*(?:\.\d+)?)\s*(k|m|million|thousand)?$/i.exec(t);
    const n = m ? Math.round(Number(m[1]!.replaceAll(',', '')) * (/^m/i.test(m[2] ?? '') ? 1e6 : m[2] ? 1e3 : 1)) : 0;
    return n >= 1000 && n <= 1e11 ? { ok: n } : { fix: 'Type an amount, such as 500k, 1.5m or 750,000.' };
  };
  file.round.target = await s.ask(`How much do you want to raise, in ${c}?`, figure, 'Such as 500k. You can change it with the arrow keys afterwards.');
  if (file.round.terms.valuation_cap) file.round.terms.valuation_cap = await s.ask('At what valuation cap?', (t) => (t ? figure(t) : { ok: file.round.terms.valuation_cap! }), `Such as 5m. Not sure is normal. Press Enter for ${moneyShort(file.round.terms.valuation_cap, c)}, and try others next.`);
  writeFileSync(path, written(text, file), { flag: 'wx' });
  s.say('', `${paint(l, 'green', 'Saved')} in ${path}. It holds your terms, so do not commit it to shared code.`);
}
/** What went wrong is said where it happened, and the person is still where they were. */
async function trying(s: Screen, f: () => Promise<void>): Promise<void> {
  try { await f(); } catch (e) { if (e instanceof Left) throw e; s.say('', ...(e as Error).message.split('\n').flatMap((x) => wrap(x, s.look.wide)).map((x) => paint(s.look, 'orange', x))); }
}
export async function home(s: Screen, path: string): Promise<void> {
  const l = s.look;
  const cloud = await import('./cloud.js');
  if (!existsSync(path)) { await begin(s, path); await adjust(s, path); }
  for (;;) {
    const text = readFileSync(path, 'utf8');
    const draft = parseDraft(text);
    const list = cloud.signedIn() ? undefined : kept().length;
    s.say('', head(l, path), rule(l), '');
    if (draft.ok) s.say(...page(l, draft.file)); else s.say(paint(l, 'orange', `${path} needs fixing.`), '', ...problemsText(draft.problems).split('\n'));
    const empty = draft.ok ? pageOf(draft.file).missing.length : 0;
    const next = await s.choose('What next?', [
      ...(empty ? [{ id: 'fill', key: 'w', words: `Write the ${empty === 1 ? 'part that is' : `${empty} parts that are`} still empty` }] : []),
      { id: 'terms', key: 't', words: 'Try other terms' }, { id: 'ends', key: 'e', words: list ? `Loose ends, ${list} ${list === 1 ? 'person' : 'people'} so far` : 'Find loose ends: who might own part of this?' },
      { id: 'open', key: 'o', words: 'Open it in the calculator' }, ...(cloud.signedIn() ? [{ id: 'send', key: 's', words: 'Send it to seed.vc, to publish' }] : [{ id: 'in', key: 'i', words: 'Sign in, to share it with investors' }]), { id: 'quit', key: 'q', words: 'Leave' },
    ]);
    if (next === 'quit') return;
    if (next === 'terms') await adjust(s, path);
    if (next === 'fill') await fill(s, path);
    if (next === 'ends') await trying(s, async () => { await looseEnds(s, path, (x) => s.say(...x), l); });
    if (next === 'in') await trying(s, () => signIn(s));
    if (next === 'open' && draft.ok) { const url = toLink(draft.file); cloud.open(url); s.say('', 'The file travels inside the link, so anyone who has it can read it.'); process.stdout.write(`${url}\n`); }
    if (next === 'send') await trying(s, async () => { const r = await cloud.push(path, undefined, false); s.say('', ...r.text.split('\n')); cloud.open((r.data as { url: string }).url); });
  }
}
