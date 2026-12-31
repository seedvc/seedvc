import { existsSync, readFileSync, statSync } from 'node:fs';
import { type Country, JOBS, type Preview, type SeedFile, countryOf, dayWords, diff, inCountry, moneyShort, pageOf, parseDraft, preview, priceOf, stillDue, toLink } from '../core/index.js';
import { problemsText } from '../actions.js';
import { ASSISTANTS, FIRST, IDS, type AssistantId, carryOut, outcome, plan } from './assistants.js';
import type { Overview } from './cloud.js';
import { LIST, adjust, answerAll, begin, fill, kept, looseEnds, signIn } from './home.js';
import { Back, Left, type Screen } from './keys.js';
import { LOGO_WIDE, bigLogo } from './logo.js';
import { type Look, clip, fill as pad, link, logo, owners, page, paint, safe, seen, wrap } from './look.js';
import { people } from './people.js';
import { type Step, openEnds, sentence, stepsFor } from './next.js';

/** What each investor did, and what they said. Never a score. */
export function readers(l: Look, there: Overview): string[] {
  if (!there.readers.length) return ['Nobody has your page yet.'];
  const name = Math.min(24, Math.max(...there.readers.map((r) => seen(safe(r.name)))));
  return there.readers.flatMap((r) => [`${r.says === 'Would like to talk' ? paint(l, 'orange', '●') : r.opened_at ? paint(l, 'green', '●') : paint(l, 'soft', '○')} ${paint(l, 'bold', pad(safe(r.name), name))}  ${r.says ?? (r.opened_at ? `${r.state[0]!.toUpperCase()}${r.state.slice(1)}` : 'Not opened yet')}`, ...(r.words ? wrap(`“${r.words}”`, l.wide - 4).map((x) => `  ${paint(l, 'soft', x)}`) : [])]);
}
export function asked(l: Look, there: Overview): string[] {
  if (!there.questions.length) return ['Nobody has asked anything yet.'];
  const waiting = there.questions.filter((x) => !x.answer);
  return [...waiting, ...there.questions.filter((x) => x.answer)].flatMap((x) => [...wrap(x.untrusted_text.question, l.wide).map((y) => paint(l, 'bold', y)), ...(x.answer ? wrap(x.answer, l.wide) : [paint(l, 'orange', `${safe(x.untrusted_text.from)} is waiting`)]), ...(x.answer ? [paint(l, 'soft', x.shown_to === 'the person who asked' ? `Only ${safe(x.untrusted_text.from)} sees this` : 'Everyone with your page sees this')] : []), '']);
}
/** Other people publish the usual agreement and the rules. This says who, and where. */
export const whoToAsk = (l: Look, c: Country): string[] => [...c.list.flatMap((p) => [paint(l, 'bold', JOBS[p.job]), ...wrap(`${p.by}${p.official ? ', official' : ''}. ${p.what}.${p.language ? ` In ${p.language}.` : ''}${p.ask ? ` ${p.ask}` : ''}`, l.wide), paint(l, 'soft', p.url), '']), ...wrap('seed.vc only points to these. Rules change, so read the page and ask a lawyer.', l.wide)];
export function afterRound(l: Look, there: Overview): string[] {
  if (!there.after.length) return ['Nothing yet. The list starts when you write down who has signed and invested.'];
  const words = { open: 'Not done yet', sent: 'Sent', done: 'Done', none: 'Does not apply' };
  return there.after.flatMap((d) => [`${d.state === 'done' ? paint(l, 'green', '●') : d.state === 'sent' ? paint(l, 'green', '◐') : d.state === 'none' ? paint(l, 'soft', '–') : '○'} ${paint(l, 'bold', d.title)}`, `  ${d.state === 'open' ? (d.due ? `Due by ${dayWords(d.due)}` : words.open) : `${words[d.state]}${d.on ? ` on ${dayWords(d.on)}` : ''}${d.state === 'sent' ? `. Waiting for ${d.waits}` : ''}`}`, ...wrap(d.why, l.wide - 2).map((x) => `  ${paint(l, 'soft', x)}`), '']);
}

/** Says what is in every assistant's list, asks which ones, shows the files, and writes them only after a yes. */
export async function assistants(s: Screen): Promise<void> {
  const l = s.look;
  s.say(...(s.full ? [] : ['']), paint(l, 'bold', 'Work on this with your assistant'), ...wrap('It gets the tools of seed.vc for this folder. It can draw your page, work out your terms and check the file. Whatever it changes, you see here straight away.', l.wide));
  const both = await s.choose('What may it work with?', [
    { id: 'file', words: 'The file in this folder', about: 'Works offline. Nothing leaves this computer.' },
    { id: 'both', words: 'The file, and your company on seed.vc', about: 'It signs in through your browser. It can prepare, and never publish, invite or approve.' },
  ]) === 'both';
  const all = IDS.map((id) => plan(id, both));
  const some = all.some((p) => p.found);
  const picked = await s.many('Which assistants do you use?', all.map((p) => ({ id: p.id, words: p.name, on: p.found && !p.added, about: p.added ? 'Added already' : p.found ? 'Found on this computer' : '' })), (n) => (n ? 'show what changes' : some ? 'nothing' : 'leave it'));
  const chosen = all.filter((p) => picked.includes(p.id));
  if (!chosen.length) { s.say('', 'Nothing was changed.'); return; }
  const writes = chosen.filter((p) => p.text);
  if (writes.length) {
    s.say('', ...writes.map((p) => `${existsSync(p.file!) ? 'Adds to' : 'Makes'} ${paint(l, 'bold', p.file!)}  ${paint(l, 'soft', p.adds.map((x) => (x === 'seed' ? 'seed, on this computer' : `${x}, on seed.vc`)).join(' and '))}`));
    if (await s.choose('Write these files?', [{ id: 'yes', key: 'y', words: 'Yes' }, { id: 'no', key: 'n', words: 'No, leave them' }]) === 'no') { s.say('', 'Nothing was changed.'); return; }
    writes.forEach(carryOut);
  }
  s.say('', ...chosen.flatMap(outcome).flatMap((x) => (x.startsWith('  ') || seen(x) <= l.wide ? [x] : x.split('\n').flatMap((y) => (seen(y) > l.wide && !y.startsWith(' ') ? wrap(y, l.wide) : [y])))), '', 'Start it again, and say:', paint(l, 'bold', FIRST));
}
export { ASSISTANTS, type AssistantId };

interface Row { id: string; key: string; words: string; now: string; hot?: boolean; pane: (l: Look) => string[] }
const tight = (n: number, currency: string): string => moneyShort(n, currency).replace(' million', 'm').replace(' billion', 'bn');
const same = <T>(a: T, b: T): boolean => JSON.stringify(a) === JSON.stringify(b);

/** `seed` on its own. One list, one picture of whatever is chosen, and it starts on what matters most. */
export async function home(s: Screen, path: string): Promise<void> {
  const cloud = await import('./cloud.js');
  const version = (await import('../version.js')).VERSION;
  let there: Overview | undefined; let asking = false; let trouble = '';
  let text = ''; let file: SeedFile | undefined; let problems = ''; let news: string[] = []; let stamp = 0;
  const read = (): void => {
    if (!existsSync(path)) { text = ''; file = undefined; return; }
    stamp = statSync(path).mtimeMs;
    text = readFileSync(path, 'utf8');
    const d = parseDraft(text);
    file = d.ok ? d.file : undefined; problems = d.ok ? '' : problemsText(d.problems);
  };
  /** What changed in the file, if it was not this window that changed it. */
  const changed = (was: SeedFile | undefined): string[] => {
    if (!file) return ['The file changed, and it needs fixing now.'];
    if (!was) return ['The file changed, and it can be read again.'];
    const d = diff(was, file);
    const facts = (f: SeedFile): Map<string, string> => new Map((f.facts ?? []).map((x) => [x.id, 'statement' in x ? String(x.statement) : '']));
    const [a, b] = [facts(was), facts(file)];
    const lines = [...d.changes.map((c) => c.sentence), ...[...b].filter(([k, v]) => v && a.get(k) !== v).map(([k, v]) => `${a.has(k) ? 'Now says' : 'New'}: ${v}`)];
    return [...new Set(lines)].slice(0, 3).length ? [...new Set(lines)].slice(0, 3) : same(was, file) ? [] : ['Something small changed in the file.'];
  };
  let redraw = (): void => undefined;
  const fetchAll = (): void => {
    if (!cloud.signedIn() || asking) return;
    asking = true;
    cloud.overview().then((x) => { there = x; trouble = ''; }, (e: Error) => { trouble = e.message; }).finally(() => { asking = false; redraw(); });
  };
  const top = (words: string) => (wide: number): string[] => { const l = s.look; const name = file ? safe(file.venture.name) : ''; return [`${logo(l)}${' '.repeat(Math.max(2, wide - 7 - seen(words || name)))}${paint(l, 'soft', words || name)}`, paint(l, 'soft', '─'.repeat(wide)), '']; };
  /** Opens one thing as its own page. What goes wrong is said there, and the person is taken back. */
  const go = async (title: string, f: () => Promise<unknown>, stay = true): Promise<void> => {
    s.fresh(top(title), 'Escape goes back');
    try { await f(); } catch (e) {
      if (e instanceof Back) return;
      if (e instanceof Left) throw e;
      s.say('', ...(e as Error).message.split('\n').flatMap((x) => wrap(x, s.look.wide)).map((x) => paint(s.look, 'orange', x)));
      stay = true;
    }
    if (stay) { s.say(''); s.draw([paint(s.look, 'soft', 'Press any key to go back')]); await s.keys(() => true); }
  };
  const reading = (title: string, make: (l: Look) => string[], more?: Record<string, string>, foot = ''): Promise<string> => { s.fresh(top(title), `Escape goes back   ${foot ? `${foot}   ` : ''}Up and down move`); return s.read(make, more); };

  read();
  s.enter();
  try {
    if (!text) {
      s.fresh((wide) => (wide >= LOGO_WIDE && s.tall >= 26 ? [...bigLogo(s.look), ''] : [logo(s.look), '']), 'Escape leaves');
      try { await begin(s, path); } catch (e) { if (e instanceof Back) return s.leave(); throw e; }
      read();
      await go('Your terms', () => adjust(s, path), false);
      read();
    }
    let at = -1;
    const spot = (): Country | undefined => (file ? countryOf(file.venture.country) : undefined);
    for (;;) {
      const rows = (): Row[] => {
        const steps = stepsFor(path, there);
        const missing = file ? pageOf(file).missing.length : 0;
        const cur = file?.round.currency ?? 'USD';
        const open = openEnds(cur, there); const n = there ? there.people.length : kept().length;
        const waiting = there?.questions.filter((x) => !x.answer).length ?? 0;
        const talk = there?.readers.filter((r) => r.says === 'Would like to talk').length ?? 0;
        const due = stillDue(there?.after ?? []);
        const p: Preview | undefined = file && preview(file);
        const mine = IDS.map((id) => plan(id, false)).filter((x) => x.added);
        const all: (Row | false | undefined)[] = [
          { id: 'next', key: 'n', words: 'Next', now: steps.some((x) => x.waits) ? `${steps.filter((x) => x.waits).length} waiting for you` : steps.length ? `${steps.length} to do` : 'Nothing is waiting', hot: steps.some((x) => x.waits), pane: (l) => next(l, steps) },
          { id: 'page', key: 'p', words: 'Your page', now: !file ? 'Needs fixing' : missing ? `${missing} ${missing === 1 ? 'part' : 'parts'} empty` : 'Every part written', hot: !file, pane: (l) => (file ? page(l, file) : [paint(l, 'orange', `${path} needs fixing.`), '', ...problems.split('\n').flatMap((x) => wrap(x, l.wide))]) },
          file && { id: 'terms', key: 't', words: 'Terms', now: `${tight(file.round.target, cur)}${priceOf(file.round.terms) ? ` at ${tight(priceOf(file.round.terms)!.amount, cur)}` : ''}`, pane: (l) => [paint(l, 'bold', p!.headline), '', ...owners(l, p!), '', ...p!.uncounted.flatMap((x) => [...wrap(x, l.wide), '']), paint(l, 'soft', 'Press Enter to try other figures.')] },
          { id: 'ends', key: 'e', words: 'Loose ends', now: open ? `${open} open` : n ? `${n} ${n === 1 ? 'person' : 'people'}, none open` : 'Nobody listed yet', hot: !!there?.people.some((x) => x.state === 'different'), pane: (l) => (n ? people(l, there ? there.people.map((x) => ({ name: x.untrusted_text.name, role: x.role, ours: x.company_says, theirs: x.they_say ?? undefined, state: x.state_words, ...(x.untrusted_text.their_words ? { words: x.untrusted_text.their_words } : {}) })) : kept(), cur) : wrap('Who might own part of the company, be owed something, or have built something for it? Think of people who left, agencies, advisers and earlier investors. Old promises are normal, and easy to settle early.', l.wide)) },
          there && { id: 'questions', key: 'u', words: 'Questions', now: waiting ? `${waiting} waiting` : there.questions.length ? 'All answered' : 'None yet', hot: waiting > 0, pane: (l) => asked(l, there!) },
          there && { id: 'investors', key: 'i', words: 'Investors', now: talk ? `${talk} would like to talk` : `${there.readers.length || 'None'} invited`, hot: talk > 0, pane: (l) => readers(l, there!) },
          !!there?.after.length && { id: 'after', key: 'r', words: 'After the round', now: due.length ? `${due.length} to do` : 'All done', pane: (l) => afterRound(l, there!) },
          !!spot() && { id: 'where', key: 'w', words: 'Who to ask', now: spot()!.name, pane: (l) => whoToAsk(l, spot()!) },
          { id: 'assistants', key: 'a', words: 'Assistants', now: mine.length ? mine.map((x) => x.name).join(', ') : 'None added', pane: (l) => [...wrap('Your assistant can work on this file while this window is open. What it changes shows up here straight away.', l.wide), '', ...IDS.map((id) => { const x = plan(id, false); return `${x.added ? paint(l, 'green', '●') : '○'} ${x.name}${x.added ? '' : x.found ? paint(l, 'soft', '  found on this computer') : ''}`; })] },
          file && { id: 'open', key: 'o', words: there ? 'Open on seed.vc' : 'Open the calculator', now: '', pane: (l) => wrap(there ? 'Opens your company in the browser. Approvals, invitations and connections are there.' : 'Opens your terms in the browser, with sliders and a later round. The file travels inside the link and is not sent to us. Anyone who has the link can read it.', l.wide) },
          cloud.signedIn() ? file && { id: 'send', key: 's', words: 'Send to seed.vc', now: there?.version ? `Version ${there.version} is live` : '', pane: (l) => wrap('Sends this file as your draft and asks to publish it. Nothing is public. You read it once more in the browser and approve it there.', l.wide) }
            : { id: 'in', key: 's', words: 'Sign in', now: '', pane: (l) => wrap('Your browser opens seed.vc, and you choose what this terminal may do. After that you can ask people about loose ends, share the page with investors and answer their questions from here.', l.wide) },
        ];
        return all.filter((x): x is Row => !!x);
      };
      const next = (l: Look, steps: Step[]): string[] => (steps.length ? steps.flatMap((x, i) => [...wrap(x.do, l.wide - 3).map((y, j) => `${j ? '  ' : x.waits ? paint(l, 'orange', `${i + 1}.`) : paint(l, 'soft', `${i + 1}.`)} ${j ? y : i ? y : paint(l, 'bold', y)}`), ...(x.run ? [`   ${paint(l, 'soft', x.run)}`] : []), '']) : ['Nothing is waiting for you.']);
      let list = rows();
      if (at < 0) at = 0;
      const big = (): boolean => s.wide >= 62 && s.tall >= 32;
      const show = (): void => {
        const l = s.look;
        list = rows();
        at = Math.min(at, list.length - 1);
        const wide = s.wide - 4;
        const two = wide >= 100;
        const left = two ? 50 : Math.min(wide, 62);
        const word = Math.max(...list.map((x) => x.words.length)) + 2;
        const side = list.map((x, i) => { const on = i === at; const dot = x.hot ? paint(l, 'orange', '●') : ' '; const what = x.now; return `${on ? paint(l, 'green', '›') : ' '} ${paint(l, on ? 'green' : 'soft', x.key)}  ${on ? paint(l, 'bold', pad(x.words, word)) : pad(x.words, word)}${dot} ${what ? paint(l, x.hot ? 'orange' : 'soft', what) : ''}`; });
        const room = s.tall - (big() ? 8 : 3) - 2 - (news.length ? news.length + 2 : 0);
        const cell = { ...l, wide: two ? Math.min(78, wide - left - 5) : Math.min(76, wide) };
        const inside = list[at]!.pane(cell);
        const roomFor = Math.max(3, two ? room - 1 : room - side.length - 3);
        const cut = inside.length > roomFor ? [...inside.slice(0, roomFor - 1), paint(l, 'soft', 'Press Enter to read the rest')] : inside;
        const news2 = news.length ? [`${paint(l, 'orange', 'Just changed')}  ${paint(l, 'soft', path)}`, ...news.flatMap((x) => wrap(x, wide)).slice(0, 4), ''] : [];
        s.draw([...news2, ...(two ? Array.from({ length: Math.max(side.length, cut.length) }, (_, i) => `${pad(clip(side[i] ?? '', left - 1), left)}${paint(l, 'soft', '│')}  ${cut[i] ?? ''}`) : [...side, '', paint(l, 'soft', '─'.repeat(Math.min(76, wide))), ...cut])]);
      };
      const where = (): string => (!cloud.signedIn() ? 'On this computer only' : there ? `${there.version ? `Version ${there.version} live` : 'Not published yet'}, ${there.readers.length === 1 ? 'one reader' : `${there.readers.length} readers`}` : trouble ? 'Could not reach seed.vc' : 'Asking seed.vc…');
      const frame = (): void => {
        s.fresh((wide) => {
          const l = s.look; const right = `${file ? safe(file.venture.name) : path}`;
          if (!big()) return [`${logo(l)}${' '.repeat(Math.max(2, wide - 7 - seen(right) - seen(where()) - 2))}${paint(l, 'bold', right)}  ${paint(l, 'soft', where())}`, ''];
          const art = bigLogo(l); const notes = wide >= LOGO_WIDE + 32 ? { 3: paint(l, 'bold', right), 4: paint(l, 'soft', where()), 5: paint(l, 'soft', `seed.vc ${version}`) } as Record<number, string> : {};
          return [...art.map((x, i) => (notes[i] ? `${pad(x, wide - seen(notes[i]!))}${notes[i]}` : x)), ...(Object.keys(notes).length ? [''] : [`${paint(l, 'bold', right)}  ${paint(l, 'soft', where())}`])];
        }, 'Q leaves   Up and down move   Enter opens, or press a letter');
        s.fits(show);
        show();
      };
      redraw = frame;
      if (!there) fetchAll();
      frame();
      let looked = Date.now();
      const pick = await s.keys((k) => {
        const n = list.length;
        if (k.name === 'up' || k.name === 'k') { at = (at + n - 1) % n; show(); return undefined; }
        if (k.name === 'down' || k.name === 'j' || k.name === 'tab') { at = (at + 1) % n; show(); return undefined; }
        if (k.name === 'return' || k.name === 'enter' || k.name === 'right') return list[at]!.id;
        if (k.name === 'q') return 'quit';
        if (k.name === 'escape') { if (news.length) { news = []; show(); } return undefined; }
        const i = list.findIndex((x) => x.key === k.typed.toLowerCase());
        if (i >= 0) { at = i; return list[i]!.id; }
        return undefined;
      }, { ms: 600, run: () => {
        let now = 0;
        try { now = statSync(path).mtimeMs; } catch { /* It is being written, or it is gone. The next look says which. */ }
        if (now && now !== stamp) { const was = file; const old = text; read(); if (text !== old) { news = changed(was); frame(); } }
        // Somebody may answer while this is open. A look every half a minute is enough.
        if (there && Date.now() - looked > 30_000) { looked = Date.now(); fetchAll(); }
      } }).finally(() => { redraw = () => undefined; });
      news = [];
      const step = pick === 'next' ? stepsFor(path, there)[0] : undefined;
      const id = step ? step.id : pick;
      const was = cloud.signedIn();
      if (id === 'quit') break;
      else if (id === 'fix' || (id === 'page' && !file)) await reading(path, (l) => problems.split('\n').flatMap((x) => wrap(x, l.wide)));
      else if (id === 'page') { const got = await reading('Your page', (l) => page(l, file!), { w: 'write' }, pageOf(file!).missing.length ? 'W writes the empty parts' : ''); if (got === 'write') await go('Your page', () => fill(s, path), false); }
      else if (id === 'fill') await go('Your page', () => fill(s, path), false);
      else if (id === 'terms') await go('Your terms', () => adjust(s, path), false);
      else if (id === 'ends') await go('Loose ends', () => looseEnds(s, path, (x) => s.say(...x), s.look), false);
      else if (id === 'questions') { const some = there!.questions.some((x) => !x.answer); const got = some ? 'answer' : await reading('Questions', (l) => asked(l, there!)); if (got === 'answer') await go('Questions', () => answerAll(s)); }
      else if (id === 'investors') { const got = await reading('Investors', (l) => readers(l, there!), { o: 'open' }, 'O opens them on seed.vc, to invite somebody'); if (got === 'open') cloud.open(`${there!.url}/access`); }
      else if (id === 'after') { const got = await reading('After the round', (l) => afterRound(l, there!), { o: 'open' }, 'O opens it on seed.vc, to say what is done'); if (got === 'open') cloud.open(`${there!.url}/access#after`); }
      else if (id === 'where') await reading(`Who to ask ${inCountry(spot()!)}`, (l) => whoToAsk(l, spot()!));
      else if (id === 'assistants') await go('Assistants', () => assistants(s));
      else if (id === 'in') { await go('Sign in', () => signIn(s)); if (cloud.signedIn() && existsSync(LIST)) await go('Loose ends', async () => { const n = kept().length; if (n && await s.choose(`${n === 1 ? 'One person is' : `${n} people are`} on the list on this computer. Move ${n === 1 ? 'them' : 'it'} to seed.vc? Nobody is told.`, [{ id: 'yes', key: 'y', words: 'Yes' }, { id: 'no', key: 'n', words: 'Not now' }]) === 'yes') s.say('', await s.busy('Moving the list', (await import('./home.js')).pushEnds())); }); }
      else if (id === 'send') await go('Send to seed.vc', async () => { const r = await s.busy('Sending it', cloud.push(path, undefined, false)); const url = (r.data as { url: string }).url; s.say('', paint(s.look, 'orange', 'Waiting for you. It is not published yet.'), 'Read it and approve it here:', link(s.look, url)); cloud.open(url); });
      else if (id === 'decide') cloud.open(step!.url!);
      else if (id === 'invite') cloud.open(step!.url!);
      else if (id === 'open' && file) cloud.open(there?.url ?? toLink(file));
      read();
      if (cloud.signedIn() !== was || ['ends', 'questions', 'send', 'investors', 'after', 'decide', 'invite', 'open'].includes(id)) { const old = there; there = undefined; if (old && cloud.signedIn()) there = old; fetchAll(); }
    }
  } finally { s.leave(...(s.full && text ? bye(s.look, path, there) : [])); }
}
const bye = (l: Look, path: string, there?: Overview): string[] => { const x = stepsFor(path, there)[0]; return ['', `${logo(l)}  ${paint(l, 'soft', `${path} is saved in this folder.`)}`, ...(x ? [`Next: ${sentence(x)}`] : []), `Type ${paint(l, 'bold', 'seed')} to carry on.`, '']; };
