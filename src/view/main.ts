import { ASKED, type Asked, type Duty, dayWords, type EndRole, LOOSE, type Preview, ROLES, type Says, type SeedFile, amounts, money, pageOf, parse, preview, priceOf, scaleOf } from '../core/index.js';

/**
 * The page an assistant shows in a chat. It gets the tool's input and answer from the assistant's app, draws them, and works out new terms by itself.
 * It has no network. Anything written by a person goes in as text and never as HTML.
 */
type Json = Record<string, unknown>;
/** The logo's own drawing. The build puts it in, so there is one copy of it. */
declare const LOGO: string[]; declare const LOGO_BOX: string;
const root = document.getElementById('view')!;

// ---- talking to the app around us ----
let last = 0;
const waiting = new Map<number, (r: Json | undefined) => void>();
const post = (m: Json): void => parent.postMessage({ jsonrpc: '2.0', ...m }, '*');
const ask = (method: string, params: Json): Promise<Json | undefined> => new Promise((done) => { const id = ++last; waiting.set(id, done); post({ id, method, params }); });
let can: Json = {};
let input: Json = {};
let answer: { data: Json; text: string; failed: boolean } | undefined;

addEventListener('message', (e) => {
  if (e.source !== parent) return;
  const m = e.data as { id?: number; method?: string; params?: Json; result?: Json; error?: unknown };
  if (typeof m !== 'object' || m === null) return;
  if (m.method === undefined && m.id !== undefined) { waiting.get(m.id)?.(m.error ? undefined : m.result ?? {}); waiting.delete(m.id); return; }
  const p = m.params ?? {};
  if (m.method === 'ui/notifications/tool-input') { input = (p.arguments ?? {}) as Json; draw(); }
  else if (m.method === 'ui/notifications/tool-result') {
    const content = (p.content ?? []) as { type: string; text?: string }[];
    answer = { data: (p.structuredContent ?? {}) as Json, text: content.filter((c) => c.type === 'text').map((c) => c.text ?? '').join('\n'), failed: p.isError === true };
    draw();
  } else if (m.method === 'ui/notifications/host-context-changed') dress(p);
  else if (m.method === 'ui/resource-teardown' && m.id !== undefined) post({ id: m.id, result: {} });
  else if (m.method === 'ping' && m.id !== undefined) post({ id: m.id, result: {} });
});
function dress(c: Json): void {
  if (c.theme === 'light' || c.theme === 'dark') document.documentElement.dataset.theme = c.theme;
  const v = (c.styles as { variables?: Record<string, string> } | undefined)?.variables ?? {};
  for (const name of ['--font-sans', '--color-text-primary', '--color-text-secondary', '--color-border-primary', '--color-border-secondary']) if (v[name]) document.documentElement.style.setProperty(name, v[name]);
}
const tellSize = (): void => post({ method: 'ui/notifications/size-changed', params: { width: Math.ceil(document.documentElement.scrollWidth), height: Math.ceil(root.getBoundingClientRect().height) } });
new ResizeObserver(tellSize).observe(root);

// ---- drawing ----
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', ...inside: (string | Node | undefined)[]): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  e.append(...inside.filter((x) => x !== undefined));
  return e;
};
const ORDER = ['existing', 'pool', 'earlier', 'new', 'next'];
interface Share { who: string; label: string; percent: string }
const sharesOf = (p: Preview): Share[] => ORDER.flatMap((who) => (p.holders ?? []).filter((h) => h.who === who)).map((h) => ({ who: h.who, label: h.label, percent: h.share.short() }));

function bar(list: Share[]): HTMLElement {
  const b = el('div', 'bar', ...list.map((h) => { const s = el('i', h.who); s.style.flexGrow = String(Math.max(0.2, Number(h.percent))); return s; }));
  b.setAttribute('role', 'img');
  b.setAttribute('aria-label', list.map((h) => `${h.label} ${h.percent} percent`).join(', '));
  return b;
}
const legend = (list: Share[], was?: Share[]): HTMLElement => el('dl', 'shares', ...list.map((h) => {
  const old = was?.find((x) => x.label === h.label)?.percent;
  return el('div', h.who, el('dt', '', h.label), el('dd', '', `${h.percent}%`, was && old !== h.percent ? el('span', 'was', old ? `was ${old}%` : 'new') : undefined));
}));

function ownership(file: SeedFile, next: { valuation: number; raise: number; pool: number } | undefined): HTMLElement {
  const { round } = file;
  const price = priceOf(round.terms);
  const scale = scaleOf(round.currency);
  const first = sharesOf(preview(file, next));
  const now = structuredClone(file);
  const out = el('section');
  const picture = el('div');
  const words = el('div', 'under');
  const paint = (): void => {
    const p = preview(now, next);
    const list = sharesOf(p);
    const moved = now.round.target !== round.target || priceOf(now.round.terms)?.amount !== price?.amount;
    picture.replaceChildren(el('p', 'headline', p.headline), ...(next ? [el('p', 'quiet', `And after a later round: ${money(next.raise, round.currency)} raised at a ${money(next.valuation, round.currency)} valuation${next.pool ? `, with a ${next.pool}% option pool` : ''}.`)] : []), ...(list.length ? [bar(list), legend(list, moved ? first : undefined)] : []));
    words.replaceChildren(
      ...(p.cheque ? [el('p', '', el('strong', '', `${money(p.cheque.amount, round.currency)} buys ${p.cheque.share.short(3)}%.`), ' ', p.uncounted.length ? p.uncounted.join(' ') : p.notes[0] ?? '')] : p.notes.map((n) => el('p', '', n))),
      ...(moved ? [el('p', 'actions', useThese, putBack)] : []),
    );
  };
  const putBack = el('button', 'plain', 'Put it back');
  const useThese = el('button', 'main', 'Use these terms');
  const said = el('p', 'said');
  said.setAttribute('role', 'status');
  const dials: (() => void)[] = [];
  const dial = (name: string, start: number, from: number, to: number, set: (n: number) => void): HTMLElement => {
    const list = amounts(Math.min(from, start), Math.max(to, start), start);
    const range = el('input');
    Object.assign(range, { type: 'range', min: '0', max: String(list.length - 1), step: '1', value: String(list.indexOf(start)) });
    const shown = el('output', '', money(start, round.currency));
    const move = (): void => { const n = list[Number(range.value)]!; shown.textContent = money(n, round.currency); range.setAttribute('aria-valuetext', shown.textContent); set(n); said.textContent = ''; paint(); };
    range.setAttribute('aria-valuetext', money(start, round.currency));
    range.addEventListener('input', move);
    dials.push(() => { range.value = String(list.indexOf(start)); move(); });
    return el('label', 'dial', el('span', '', name), shown, range);
  };
  putBack.addEventListener('click', () => { for (const d of dials) d(); });
  useThese.addEventListener('click', async () => {
    const t = now.round.terms;
    const sent = await ask('ui/message', { role: 'user', content: { type: 'text', text: `Use these terms: raise ${money(now.round.target, round.currency)} at a ${money(priceOf(t)!.amount, round.currency)} ${t.pre_money_valuation ? 'pre-money valuation, in a priced round' : `${t.valuation_basis} cap`}.` } });
    said.textContent = sent ? 'Sent to the chat.' : 'Your app did not take that. Type the new terms in the chat instead.';
  });
  out.append(picture);
  if (price) out.append(el('div', 'dials', dial('Raising', round.target, 50_000 * scale, 3_000_000 * scale, (n) => { now.round.target = n; }), dial(price.name, price.amount, 1_000_000 * scale, 30_000_000 * scale, (n) => { now.round.terms[price.key] = n; })));
  out.append(words, said);
  paint();
  return out;
}

const list = (items: unknown): string[] => (Array.isArray(items) ? items.filter((x): x is string => typeof x === 'string') : []);
function change(d: Json): HTMLElement {
  const both = d.shares as { before: Share[]; after: Share[] } | undefined;
  const said = (d.changes as { sentence: string }[]).map((c) => c.sentence);
  return el('section', '', el('p', 'headline', said.length ? 'What changes' : 'Nothing changes'),
    ...(said.length ? [el('ul', 'lines', ...said.map((s) => el('li', '', s)))] : []),
    ...(both?.after.length ? [el('p', 'label', 'Before'), bar(both.before), el('p', 'label', 'After'), bar(both.after), legend(both.after, both.before)] : []));
}

function waitingFor(d: Json): HTMLElement {
  const s = d.summary as { what: string; who_sees: string; changed: string[]; undo: string };
  const open = el('button', 'main', 'Read and decide on seed.vc');
  const note = el('p', 'said');
  open.addEventListener('click', async () => {
    const ok = 'openLinks' in can ? await ask('ui/open-link', { url: d.url }) : undefined;
    if (!ok) note.replaceChildren('Open this address: ', el('strong', '', String(d.url)));
  });
  const row = (name: string, ...v: (string | Node)[]): HTMLElement => el('div', '', el('dt', '', name), el('dd', '', ...v));
  return el('section', 'question', el('p', 'state amber', 'Waiting for a person'), el('p', 'headline', s.what),
    el('dl', 'answers', row('Who will see it', s.who_sees), row('What changes', el('ul', 'lines', ...list(s.changed).map((c) => el('li', '', c)))), row('Can it be undone?', s.undo)),
    el('p', 'actions', open), note, el('p', 'quiet', 'Nothing has happened yet. It cannot be approved in this chat.'));
}

interface Fact { state: string; words?: string; untrusted_text?: string; source?: string; read_at?: string }
const STATE: Record<string, string> = { proven: 'Read from the source', confirmed: 'Confirmed by someone else', claimed: 'The founder’s word', stale: 'Out of date', missing: 'Not read yet' };
function facts(items: Fact[]): HTMLElement {
  const when = (at: string): string => { const h = Math.round((Date.now() - Date.parse(at)) / 3_600_000); return h < 1 ? 'less than an hour ago' : h === 1 ? 'an hour ago' : h < 48 ? `${h} hours ago` : `${Math.round(h / 24)} days ago`; };
  return el('ul', 'facts', ...items.map((f) => el('li', f.state, el('span', 'mark', STATE[f.state] ?? f.state), el('span', 'fact', f.words ?? f.untrusted_text ?? ''),
    el('span', 'quiet', f.state === 'claimed' ? 'Nobody has checked this' : [f.source, f.read_at ? when(f.read_at) : ''].filter(Boolean).join(', ')))));
}

interface Person { name?: string; role: string; state?: string; loose?: string[]; loose_ends?: string[]; different?: { what: string; ours?: string; theirs?: string; company?: string; person?: string }[]; company_says?: Says; untrusted_text?: { name: string; their_words?: string } }
/** Who might own part of the company, and what is still open about each. Orange is only for what is open. */
function people(list: Person[]): HTMLElement {
  const small = (s: string): string => (s ? s[0]!.toLowerCase() + s.slice(1) : s);
  const open = list.reduce((n, p) => n + (p.loose ?? p.loose_ends ?? []).length, 0);
  const said = el('p', 'said');
  said.setAttribute('role', 'status');
  const talk = el('button', 'main', 'Help me settle these');
  talk.addEventListener('click', async () => {
    const sent = await ask('ui/message', { role: 'user', content: { type: 'text', text: 'Help me settle these loose ends. Start with the easiest one, and ask me one question at a time. Do not write to anybody yet.' } });
    said.textContent = sent ? 'Sent to the chat.' : 'Your app did not take that. Ask your assistant to help you settle them.';
  });
  return el('section', 'people', el('p', 'headline', open ? `${open} loose ${open === 1 ? 'end' : 'ends'}` : 'No loose ends in what you gave'),
    el('ul', '', ...list.map((p) => {
      const name = p.untrusted_text?.name ?? p.name ?? '';
      const who = name.split(' ')[0]!;
      const apart = (p.different ?? []).map((d) => `${d.what}: you say ${small(d.ours ?? d.company ?? '')}, ${who} says ${small(d.theirs ?? d.person ?? '')}`);
      const lines = [...apart, ...(p.loose ?? p.loose_ends ?? []).filter((x) => x !== LOOSE.different.team)];
      return el('li', lines.length ? 'open' : '', el('p', 'who', el('strong', '', name), ' ', el('span', 'quiet', [Object.hasOwn(ROLES, p.role) ? ROLES[p.role as EndRole] : p.role, p.state && Object.hasOwn(ASKED, p.state) ? ASKED[p.state as Asked] : ''].filter(Boolean).join('. '))),
        ...(lines.length ? lines.map((x) => el('p', 'end', x)) : [el('p', 'quiet', 'Nothing open')]), p.untrusted_text?.their_words ? el('p', 'quoted', `“${p.untrusted_text.their_words}”`) : undefined);
    })),
    open ? el('p', 'actions', talk) : undefined, said);
}

interface Line { state: string; words?: string; untrusted_text?: string; source?: string }
interface Page { summary?: string | null; agreement?: string | null; parts: { title: string; about?: string; lines: Line[] }[]; missing: { title: string; ask: string }[] }
/** The page so far: each part in one or two lines, the round as a bar, and at most two things to press. */
function company(name: string, page: Page, shares: Share[] | undefined, round: string, url: string | undefined): HTMLElement {
  const said = el('p', 'said');
  said.setAttribute('role', 'status');
  const buttons: HTMLElement[] = [];
  if (url) {
    const open = el('button', 'main', url.includes('/keep') ? 'Open it, and keep it' : 'Open it on seed.vc');
    open.addEventListener('click', async () => { if (!('openLinks' in can) || !await ask('ui/open-link', { url })) said.replaceChildren('Open this address: ', el('strong', '', url)); });
    buttons.push(open);
  }
  if (page.missing.length) {
    const fill = el('button', 'second', page.missing.length === 1 ? 'Fill the empty part' : `Fill the ${page.missing.length} empty parts`);
    fill.addEventListener('click', async () => {
      const sent = await ask('ui/message', { role: 'user', content: { type: 'text', text: `Help me fill what is still empty: ${page.missing.map((m) => m.title.toLowerCase()).join(', ')}. Ask me one short question for each.` } });
      said.textContent = sent ? 'Sent to the chat.' : 'Your app did not take that. Ask your assistant to fill the empty parts.';
    });
    buttons.push(fill);
  }
  return el('section', 'page', el('header', '', el('p', 'name', name), page.summary ? el('p', '', page.summary) : undefined),
    el('dl', 'parts', ...page.parts.map((p) => el('div', p.lines.length ? '' : 'empty', el('dt', '', p.title), el('dd', '', ...(p.lines.length ? p.lines.map((l) => { const s = el('p', `line ${l.state}`, l.words ?? l.untrusted_text ?? ''); s.title = STATE[l.state] ?? ''; return s; }) : ['Nothing yet']))))),
    shares?.length ? el('div', 'round', el('p', '', round), bar(shares), legend(shares), page.agreement ? el('p', 'quiet', page.agreement) : undefined) : round ? el('p', 'round', round) : undefined,
    buttons.length ? el('p', 'actions', ...buttons) : undefined, said);
}
interface Question { id: string; answer: string | null; shown_to: string | null; untrusted_text: { from: string; question: string } }
interface Investor { says: string | null; untrusted_text: { name: string; words?: string } }
/** What investors asked. Those with no answer come first, because somebody is waiting. */
function questions(list: Question[], investors: Investor[]): HTMLElement {
  const waiting = list.filter((x) => !x.answer);
  const said = el('p', 'said');
  said.setAttribute('role', 'status');
  const draft = el('button', 'main', waiting.length === 1 ? 'Help me answer it' : 'Help me answer them');
  draft.addEventListener('click', async () => {
    const sent = await ask('ui/message', { role: 'user', content: { type: 'text', text: 'Help me answer the questions that are waiting. Take one at a time, ask me what you do not know, and show me the words before you ask to send them.' } });
    said.textContent = sent ? 'Sent to the chat.' : 'Your app did not take that. Ask your assistant to help you answer.';
  });
  const spoke = investors.filter((x) => x.says);
  return el('section', 'people', el('p', 'headline', waiting.length ? `${waiting.length} ${waiting.length === 1 ? 'question is' : 'questions are'} waiting` : list.length ? 'Every question is answered' : 'No questions yet'),
    el('ul', '', ...[...waiting, ...list.filter((x) => x.answer)].map((x) => el('li', '', el('p', 'who', el('strong', '', x.untrusted_text.question)), x.answer ? el('p', '', x.answer) : el('p', 'end', `${x.untrusted_text.from} is waiting`), x.answer ? el('p', 'quiet', x.shown_to === 'the person who asked' ? `Only ${x.untrusted_text.from} sees this` : 'Everyone with the page sees this') : undefined))),
    ...(spoke.length ? [el('p', 'label', 'Where investors say they are'), el('ul', '', ...spoke.map((x) => el('li', '', el('p', 'who', el('strong', '', x.untrusted_text.name), ' ', el('span', 'quiet', x.says!)), x.untrusted_text.words ? el('p', 'quoted', `“${x.untrusted_text.words}”`) : undefined)))] : []),
    waiting.length ? el('p', 'actions', draft) : undefined, said);
}
/** What still has to happen after the round. A day is there only if an official rule gives one. */
function duties(list: Duty[]): HTMLElement {
  const open = list.filter((d) => d.state === 'open').length;
  const now = { open: 'Not done yet', sent: 'Sent', done: 'Done', none: 'Does not apply' };
  return el('section', 'people', el('p', 'headline', open ? `${open} of ${list.length} still to do` : 'Everything after the round is done'),
    el('ul', '', ...list.map((d) => el('li', '', el('p', 'who', el('strong', '', d.title), ' ', el('span', 'quiet', d.state === 'open' && d.due ? `Due by ${dayWords(d.due)}` : `${now[d.state]}${d.on ? ` on ${dayWords(d.on)}` : ''}`)), el('p', 'quiet', d.why)))));
}
/** The name of the maker, once, at the foot. */
function mark(): HTMLElement {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', LOGO_BOX); s.setAttribute('role', 'img'); s.setAttribute('aria-label', 'seed.vc');
  for (const d of LOGO) { const x = document.createElementNS('http://www.w3.org/2000/svg', 'path'); x.setAttribute('d', d); s.append(x); }
  return el('span', 'logo', s as unknown as Node);
}
interface Published { job_words: string; by: string; what: string; url: string; official?: boolean; ask?: string; language?: string }
/** Other people's pages. The card names them and opens them, and holds none of what they wrote. */
const where = (headline: string, list: Published[]): HTMLElement => el('section', 'people', el('p', 'headline', headline),
  el('ul', '', ...list.map((p) => { const b = el('button', 'plain', p.by); b.addEventListener('click', async () => { if (!('openLinks' in can) || !await ask('ui/open-link', { url: p.url })) b.replaceWith(`${p.by}, ${p.url}`); }); return el('li', '', el('p', 'who', el('strong', '', p.job_words), ' ', el('span', 'quiet', p.official ? 'Official' : '')), el('p', '', b, `. ${p.what}.${p.language ? ` In ${p.language}.` : ''}${p.ask ? ` ${p.ask}` : ''}`)); })));
/** While the answer is on its way, the page can already be drawn from what the assistant sent. */
const fromInput = (): HTMLElement | undefined => {
  const r = typeof input.yaml === 'string' ? parse(input.yaml) : undefined;
  if (!r?.ok) return undefined;
  const { parts } = pageOf(r.file);
  const p = preview(r.file);
  return company(r.file.venture.name, { summary: r.file.venture.summary ?? null, missing: [], parts: parts.map((x) => ({ title: x.title, lines: [...x.said.map((t) => ({ state: 'claimed', untrusted_text: t })), ...x.waits.map((w) => ({ state: 'missing', words: `Numbers from ${w}, once connected` }))] })) }, sharesOf(p), p.headline, undefined);
};

function draw(): void {
  if (!answer) {
    const early = fromInput();
    if (early) { root.replaceChildren(early); tellSize(); }
    return;
  }
  const { data: d } = answer;
  const parts: (HTMLElement | undefined)[] = [];
  if (answer.failed) parts.push(el('section', '', el('p', 'headline', 'Something needs fixing'), el('p', 'words', answer.text)));
  else if (d.status === 'needs_approval' && d.summary) parts.push(waitingFor(d));
  else if (Array.isArray(d.changes)) parts.push(change(d));
  else if (Array.isArray(d.questions)) parts.push(questions(d.questions as Question[], (d.investors ?? []) as Investor[]));
  else if (Array.isArray(d.publishers) && d.publishers.length) parts.push(where(String(d.headline), d.publishers as Published[]));
  else if (Array.isArray(d.list) && d.list.length && 'round' in d) parts.push(duties(d.list as Duty[]));
  else if (Array.isArray(d.people) && d.people.length) parts.push(people(d.people as Person[]));
  else if (d.page && typeof d.company === 'string') parts.push(company(d.company, d.page as Page, Array.isArray(d.ownership) ? ORDER.flatMap((who) => (d.ownership as Share[]).filter((h) => h.who === who)).map((h) => ({ ...h, percent: String(Number(h.percent)) })) : undefined, String(d.round ?? ''), typeof d.url === 'string' ? d.url : undefined));
  else {
    const text = (typeof d.yaml === 'string' ? d.yaml : input.yaml) as string | undefined;
    const r = typeof text === 'string' ? parse(text) : undefined;
    const n = input.next_valuation && input.next_raise ? { valuation: Number(input.next_valuation), raise: Number(input.next_raise), pool: Number(input.next_pool ?? 0) } : undefined;
    if (typeof d.company === 'string' && d.company !== 'Your Company') parts.push(el('p', 'company', d.company));
    if (r?.ok) parts.push(ownership(r.file, n));
    else if (Array.isArray(d.ownership)) parts.push(el('section', '', el('p', 'headline', String(d.round ?? '')), bar(d.ownership as Share[]), legend(d.ownership as Share[])));
    if (Array.isArray(d.facts)) parts.push(facts(d.facts as Fact[]));
  }
  if (!parts.length) parts.push(el('p', 'words', answer.text));
  root.replaceChildren(...parts.filter((x) => x !== undefined), el('p', 'foot', mark(), el('span', '', Array.isArray(d.people) ? 'A lawyer says what a signed paper needs to be. This is not advice.' : 'This is not advice.')));
  tellSize();
}

const app = { name: 'seed.vc', version: '1.0.0' };
// The written standard calls the first field clientInfo and its own library calls it appInfo, so both are sent.
void ask('ui/initialize', { protocolVersion: '2026-01-26', appInfo: app, clientInfo: app, appCapabilities: { availableDisplayModes: ['inline'] } }).then((r) => {
  can = (r?.hostCapabilities ?? {}) as Json;
  dress((r?.hostContext ?? {}) as Json);
  post({ method: 'ui/notifications/initialized', params: {} });
  tellSize();
});
