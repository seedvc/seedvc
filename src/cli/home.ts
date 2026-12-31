import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { parseDocument } from 'yaml';
import { type EndRole, SYMBOL, type SeedFile, amounts, money, moneyShort, pageOf, parse, parseDraft, preview, priceOf, readSays, scaleOf, starter } from '../core/index.js';
import { problemsText } from '../actions.js';
import { Back, Left, type Screen, quoted } from './keys.js';
import { head, link as openIt, paint, safe, terms, wrap } from './look.js';
import { type Somebody, oneMore, people } from './people.js';

export const LIST = 'loose-ends.json';

// ---- terms, moved with the arrow keys ----
export interface Dial { file: SeedFile; row: 0 | 1 }
/** One key, and what it does to the figures. The cap has no row if the agreement has no cap. */
export function turn(d: Dial, key: string, big = false): Dial {
  const price = priceOf(d.file.round.terms);
  if (key === 'up' || key === 'down') return price ? { ...d, row: d.row ? 0 : 1 } : d;
  if (key !== 'left' && key !== 'right') return d;
  const file = structuredClone(d.file);
  const now = d.row ? price!.amount : d.file.round.target;
  const x = scaleOf(d.file.round.currency);
  const list = d.row ? amounts(Math.min(1_000_000 * x, now), Math.max(50_000_000 * x, now), now) : amounts(Math.min(50_000 * x, now), Math.max(5_000_000 * x, now), now);
  const to = list[Math.max(0, Math.min(list.length - 1, list.indexOf(now) + (key === 'left' ? -1 : 1) * (big ? 4 : 1)))]!;
  if (d.row) file.round.terms[price!.key] = to; else file.round.target = to;
  return { ...d, file };
}
/** Only the two figures change. Notes and order in the file stay as they are. */
export function written(text: string, file: SeedFile): string {
  const doc = parseDocument(text, { logLevel: 'error' });
  doc.setIn(['round', 'target'], file.round.target);
  const price = priceOf(file.round.terms);
  if (price) doc.setIn(['round', 'terms', price.key], price.amount);
  return doc.toString({ lineWidth: 0 });
}
/** An amount the way people type it. */
export function figure(t: string): { ok: number } | { fix: string } {
  const sign = Object.values(SYMBOL).find((s) => t.startsWith(s)) ?? '';
  const m = /^\s*(\d[\d,]*(?:\.\d+)?)\s*(k|m|b|bn|million|billion|thousand)?$/i.exec(t.slice(sign.length));
  const n = m ? Math.round(Number(m[1]!.replaceAll(',', '')) * (/^b/i.test(m[2] ?? '') ? 1e9 : /^m/i.test(m[2] ?? '') ? 1e6 : m[2] ? 1e3 : 1)) : 0;
  return n >= 1000 && n <= 1e12 ? { ok: n } : { fix: 'Type an amount, such as 500k, 1.5m or 750,000.' };
}
/** 500k, 50m or 5b: the short way to type an amount. */
const easy = (n: number): string => (n >= 1e9 ? `${n / 1e9}b` : n >= 1e6 ? `${n / 1e6}m` : `${n / 1e3}k`);
const places = new Intl.DisplayNames(['en'], { type: 'region' });
/** A country by its two letters or its English name. */
export function countryNamed(t: string): string | undefined {
  const is = (c: string): boolean => /^[A-Z]{2}$/.test(c) && places.of(c) !== c && !/^(EU|UN|EZ|QO|X[AB]|ZZ)$/.test(c);
  const word = t.trim();
  if (is(word.toUpperCase())) return word.toUpperCase() === 'UK' ? 'GB' : word.toUpperCase();
  const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  for (const a of A) for (const b of A) if (is(a + b) && places.of(a + b)!.toLowerCase() === word.toLowerCase()) return a + b;
  return undefined;
}
export async function adjust(s: Screen, path: string): Promise<void> {
  const l = s.look;
  const text = readFileSync(path, 'utf8');
  const r = parse(text);
  if (!r.ok) { s.say('', paint(l, 'orange', `${path} needs fixing first.`), ...problemsText(r.problems).split('\n')); return; }
  const first = preview(r.file);
  let d: Dial = { file: r.file, row: priceOf(r.file.round.terms) ? 1 : 0 };
  let typed = ''; let wrong = '';
  const show = (keys = true): void => {
    const { round } = d.file;
    const price = priceOf(round.terms);
    const wide = Math.max(15, (price?.name.length ?? 0) + 1);
    const line = (n: 0 | 1, name: string, v: number): string => `${d.row === n ? paint(l, 'green', '›') : ' '} ${name.padEnd(wide)}${d.row === n && typed ? `${paint(l, 'green', '›')} ${paint(l, 'bold', typed)}\x1b[7m \x1b[27m` : `${paint(l, d.row === n ? 'green' : 'soft', '‹')} ${paint(l, 'bold', money(v, round.currency).padStart(12))} ${paint(l, d.row === n ? 'green' : 'soft', '›')}`}`;
    s.draw([...terms(l, d.file, first), '', line(0, 'Raising', round.target), ...(price ? [line(1, price.name, price.amount)] : []),
      ...(keys ? ['', ...wrong ? [paint(l, 'orange', wrong)] : wrap(typed ? 'Such as 750k or 12.5m. Enter uses it, Escape forgets it.' : 'Left and right change it, or type a figure. Up and down move. S saves, Q leaves.', l.wide).map((x) => paint(l, 'soft', x))] : [])]);
  };
  s.say('');
  show();
  const save = await s.keys((k) => {
    wrong = '';
    // A figure can be typed as well. The letters that mean something here only do so once a number has been started.
    if (/^[\d.,]$/.test(k.typed) || (typed && /^[kmb]$/i.test(k.typed))) { if (typed.length < 14) typed += k.typed; show(); return undefined; }
    if (typed) {
      if (k.name === 'backspace') typed = typed.slice(0, -1);
      if (k.name === 'escape') typed = '';
      if (k.name === 'return' || k.name === 'enter' || k.name === 's') {
        const got = figure(typed);
        if ('ok' in got) { d = { ...d, file: structuredClone(d.file) }; if (d.row) d.file.round.terms[priceOf(d.file.round.terms)!.key] = got.ok; else d.file.round.target = got.ok; typed = ''; } else wrong = got.fix;
      }
      show();
      return k.name === 's' && !wrong ? 'yes' : undefined;
    }
    if (k.name === 's' || k.name === 'return' || k.name === 'enter') return 'yes';
    if (k.name === 'q' || k.name === 'escape') return 'no';
    d = turn(d, k.name, k.shift);
    show();
    return undefined;
  });
  show(false);
  s.settle();
  const moved = d.file.round.target !== r.file.round.target || priceOf(d.file.round.terms)?.amount !== priceOf(r.file.round.terms)?.amount;
  if (save === 'yes' && moved) { writeFileSync(path, written(text, d.file)); s.say('', `${paint(l, 'green', 'Saved')} in ${path}.`); }
  else s.say('', moved ? `Not saved. ${path} is as it was.` : 'Nothing changed.');
}

// ---- the parts of the page that are still empty ----
export function withFact(text: string, about: string, statement: string): string {
  const doc = parseDocument(text, { logLevel: 'error' });
  const ids = new Set((parseDraft(text).file?.facts ?? []).map((f) => f.id));
  let id = about;
  for (let n = 2; ids.has(id); n++) id = `${about}-${n}`;
  const fact = doc.createNode({ id, about, statement });
  if (doc.has('facts')) doc.addIn(['facts'], fact); else doc.set('facts', doc.createNode([{ id, about, statement }]));
  return doc.toString({ lineWidth: 0 });
}
export async function fill(s: Screen, path: string): Promise<void> {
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
export function kept(): Somebody[] {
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
  const show = (): void => out([...(s?.full ? ['', paint(look, 'soft', now.about), ''] : ['', head(look, now.about), '']), ...(now.list.length ? people(look, now.list, now.currency) : ['Nobody is on the list yet. Think of founders, people who left, agencies,', 'advisers, earlier investors and anyone who lent you money.', ''])]);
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
      const who = waiting.length > 1 ? await s.many('Who should we ask?', waiting.map((p) => ({ id: p.id, words: p.name, on: true })), (n) => (n ? `write to ${n === 1 ? 'one person' : `${n} people`}` : 'nobody yet')) : waiting.map((p) => p.id);
      if (!who.length) continue;
      const url = await cloud.endsAsk(who);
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
  const link = (url: string): void => { if (s.full) s.say('', `${openIt(l, url, 'Press here to open it again')}. Or leave with Escape, and type: seed login`); else process.stdout.write(`\n${url}\n`); };
  const stopped = s.full ? new AbortController() : undefined;
  const work = cloud.signIn(link, stopped?.signal);
  if (stopped) await s.waiting('Waiting for your answer in the browser', work, () => stopped.abort()); else await work;
  s.say('', `${paint(l, 'green', 'Signed in.')} To end it later: seed logout`);
}

// ---- the first thing somebody sees ----
export async function begin(s: Screen, path: string): Promise<void> {
  const l = s.look;
  s.say(...(s.full ? [] : ['', head(l), '']), 'Let us set up your raise. It takes a minute, and everything stays on', 'this computer.');
  const name = await s.ask('What is the company called?', (t) => (t && t.length <= 120 ? { ok: safe(t) } : { fix: 'Type a name, up to 120 letters.' }));
  const where = await s.choose('Where is it?', [{ id: 'us', words: 'United States' }, { id: 'uk', words: 'United Kingdom' }, { id: 'other', words: 'Somewhere else' }]);
  const country = where === 'other' ? await s.ask('Which country?', (t) => { const c = countryNamed(t); return c ? { ok: c } : { fix: 'Type its name in English, or its two letters, such as DE.' }; }, 'It sets the currency. You can change both in the file.') : undefined;
  const text = starter(({ us: 'us-post-money-safe', uk: 'uk-advance-subscription', other: 'local-agreement' } as const)[where], name, country);
  const file = parse(text).file!;
  const c = file.round.currency;
  file.round.target = await s.ask(`How much do you want to raise, in ${c}?`, figure, `Such as ${easy(500_000 * scaleOf(c))}. You can change it with the arrow keys afterwards.`);
  if (file.round.terms.valuation_cap) file.round.terms.valuation_cap = await s.ask('At what valuation cap?', (t) => (t ? figure(t) : { ok: file.round.terms.valuation_cap! }), `Such as ${easy(5_000_000 * scaleOf(c))}. Not sure is normal. Press Enter for ${moneyShort(file.round.terms.valuation_cap, c)}, and try others next.`);
  writeFileSync(path, written(text, file), { flag: 'wx' });
  s.say('', `${paint(l, 'green', 'Saved')} in ${path}. It holds your terms, so do not commit it to shared code.`);
}
/** What went wrong is said where it happened, and the person is still where they were. */
export async function trying(s: Screen, f: () => Promise<void>): Promise<void> {
  try { await f(); } catch (e) { if (e instanceof Left || e instanceof Back) throw e; s.say('', ...(e as Error).message.split('\n').flatMap((x) => wrap(x, s.look.wide)).map((x) => paint(s.look, 'orange', x))); }
}

// ---- questions from investors ----
/** One at a time, and all of them approved together on seed.vc. */
export async function answerAll(s: Screen): Promise<void> {
  const cloud = await import('./cloud.js');
  const l = s.look;
  const list = (await s.busy('Reading the questions', cloud.questions())).filter((x) => !x.answer);
  if (!list.length) { s.say('', 'Nobody is waiting for an answer.'); return; }
  s.say('', paint(l, 'soft', 'Everyone with your page can read an answer, and nobody is told who asked. Press Enter to leave one for later.'));
  const done: { id: string; answer: string; all: boolean }[] = [];
  for (const x of list) {
    s.say('', paint(l, 'soft', `${safe(x.untrusted_text.from)} asked`), ...wrap(quoted(x.untrusted_text.question), l.wide).map((y) => paint(l, 'bold', y)));
    const answer = await s.ask('Your answer', (t) => (t.length > 1500 ? { fix: `Keep it to 1,500 characters. This has ${t.length}.` } : { ok: t }));
    if (!answer) continue;
    done.push({ id: x.id, answer, all: await s.choose('Who may read it?', [{ id: 'all', words: 'Everyone with your page' }, { id: 'one', words: `Only ${safe(x.untrusted_text.from)}` }]) === 'all' });
  }
  if (!done.length) { s.say('', 'Nothing was sent.'); return; }
  const url = await s.busy('Sending it to seed.vc, for you to read once more', cloud.answers(done));
  s.say('', paint(l, 'orange', 'Waiting for you. Nobody has seen it yet.'), `Read ${done.length === 1 ? 'your answer' : 'your answers'} and approve ${done.length === 1 ? 'it' : 'them'} here:`, openIt(l, url));
  cloud.open(url);
}
