import { spawn } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { type Duty, type EndRole, type Says, parse } from '../core/index.js';
import { problemsText } from '../actions.js';

/** Everything in this tool that talks to seed.vc. The rest works offline. */
const STATE = '.seedvc.json';
interface State { venture: string; revision: number }
export class CloudError extends Error { override name = 'CloudError'; constructor(message: string, readonly code: 1 | 2 = 1) { super(message); } }

const base = (): string => {
  const b = (process.env.SEEDVC_URL ?? 'https://seed.vc').replace(/\/$/, '');
  if (!/^https:\/\//.test(b) && !/^http:\/\/localhost(:\d+)?$/.test(b)) throw new CloudError('SEEDVC_URL should start with https://', 2);
  return b;
};

// ---- signing in ----
interface Kept { base: string; client: string; access: string; refresh: string; until: number }
/** In the person's own settings folder and readable by nobody else. Never in the project, where it could be shared by accident. */
const keptAt = (): string => join(process.env.XDG_CONFIG_HOME || join(homedir(), '.config'), 'seedvc', 'access.json');
const kept = (): Kept | undefined => { try { const k = JSON.parse(readFileSync(keptAt(), 'utf8')) as Kept; return k.base === base() ? k : undefined; } catch { return undefined; } };
const keep = (k: Kept): void => { mkdirSync(dirname(keptAt()), { recursive: true, mode: 0o700 }); rmSync(keptAt(), { force: true }); writeFileSync(keptAt(), JSON.stringify(k), { mode: 0o600 }); };
export const signedIn = (): boolean => !!process.env.SEEDVC_KEY || !!kept();

async function send(url: string, init: RequestInit): Promise<Response> {
  try { return await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(20_000), ...init }); } catch { throw new CloudError(`Could not reach ${new URL(url).origin}. Check your connection.`); }
}
async function trade(at: string, client: string, form: Record<string, string>): Promise<Kept | undefined> {
  const r = await send(`${at}/oauth/token`, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ client_id: client, ...form }).toString() });
  const t = await r.json().catch(() => ({})) as { access_token?: string; refresh_token?: string; expires_in?: number };
  return r.ok && t.access_token && t.refresh_token ? { base: at, client, access: t.access_token, refresh: t.refresh_token, until: Date.now() + (t.expires_in ?? 3600) * 1000 } : undefined;
}
/** Opens an address in the browser. Nothing goes through a shell. If it cannot, the person still has the address on the screen. */
export function open(url: string): void {
  if (process.env.SEEDVC_NO_BROWSER) return;
  const [cmd, ...args] = process.platform === 'darwin' ? ['open', url] : process.platform === 'win32' ? ['rundll32', 'url.dll,FileProtocolHandler', url] : ['xdg-open', url];
  try { spawn(cmd!, args, { stdio: 'ignore', detached: true }).on('error', () => undefined).unref(); } catch { /* the address is on the screen */ }
}
const PAGE = (title: string, words: string): string => `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${title}</title><style>body{font:17px/1.55 system-ui,sans-serif;color:#101513;max-width:460px;margin:18vh auto;padding:0 24px}h1{font-size:32px;letter-spacing:-.03em;margin:0 0 8px}</style><h1>${title}</h1><p>${words}</p></html>`;
/**
 * The person says yes in their own browser, on seed.vc, and chooses the company and what this terminal may do.
 * The answer comes back to this computer only. A password or a key is never typed here.
 */
export async function signIn(show: (url: string) => void, stop?: AbortSignal): Promise<void> {
  const at = base();
  const secret = randomBytes(32).toString('base64url');
  const state = randomBytes(16).toString('base64url');
  const server = createServer();
  await new Promise<void>((done, fail) => { server.once('error', fail); server.listen(0, '127.0.0.1', done); });
  try {
    const back = `http://127.0.0.1:${(server.address() as AddressInfo).port}/done`;
    const made = await send(`${at}/oauth/register`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ client_name: 'seed.vc in the terminal', redirect_uris: [back] }) });
    const { client_id: client } = await made.json().catch(() => ({})) as { client_id?: string };
    if (!made.ok || !client) throw new CloudError('seed.vc could not start the sign-in. Try again in a minute.');
    const url = `${at}/oauth/authorize?${new URLSearchParams({ response_type: 'code', client_id: client, redirect_uri: back, code_challenge: createHash('sha256').update(secret).digest('base64url'), code_challenge_method: 'S256', state, resource: `${at}/mcp` })}`;
    const code = new Promise<string>((done, fail) => {
      const late = setTimeout(() => fail(new CloudError('Nobody answered in ten minutes, so the sign-in was stopped.')), 600_000);
      stop?.addEventListener('abort', () => { clearTimeout(late); fail(new CloudError('Nothing was shared.')); }, { once: true });
      server.on('request', (req, res) => {
        const u = new URL(req.url ?? '/', back);
        if (u.pathname !== '/done' || u.searchParams.get('state') !== state) { res.writeHead(404).end(); return; }
        const got = u.searchParams.get('code');
        res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', connection: 'close' }).end(got ? PAGE('You are signed in', 'Go back to your terminal. You can close this page.') : PAGE('Nothing was shared', 'You said no, so this terminal has no access. You can close this page.'));
        clearTimeout(late);
        if (got) done(got); else fail(new CloudError('You said no, so nothing was shared.'));
      });
    });
    show(url);
    open(url);
    const k = await trade(at, client, { grant_type: 'authorization_code', code: await code, code_verifier: secret, redirect_uri: back });
    if (!k) throw new CloudError('That sign-in did not work. Try again.');
    keep(k);
  } finally { server.close(); server.closeAllConnections(); }
}
export async function signOut(): Promise<string> {
  const k = kept();
  rmSync(keptAt(), { force: true });
  if (!k) return 'You were not signed in here.';
  await send(`${k.base}/oauth/revoke`, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ token: k.refresh }).toString() });
  return 'You are signed out, and this terminal can no longer reach your company.';
}
async function access(): Promise<string> {
  if (process.env.SEEDVC_KEY) return process.env.SEEDVC_KEY;
  const k = kept();
  if (!k) throw new CloudError('Sign in first: seed login. Software can use a key instead, in SEEDVC_KEY. Make one under Team and assistants.', 2);
  if (k.until > Date.now() + 60_000) return k.access;
  const fresh = await trade(k.base, k.client, { grant_type: 'refresh_token', refresh_token: k.refresh });
  if (!fresh) throw new CloudError('Your sign-in has ended. Sign in again: seed login', 2);
  keep(fresh);
  return fresh.access;
}

async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  const r = await send(`${base()}/v1${path}`, { method, headers: { authorization: `Bearer ${await access()}`, ...(body ? { 'content-type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
  const data = await r.json().catch(() => ({})) as T & { error?: { message: string } };
  if (!r.ok) throw new CloudError(data.error?.message ?? `seed.vc answered with ${r.status}.`);
  return data;
}
const venture = async (): Promise<{ id: string; name: string; version: number | null }> => {
  const { ventures } = await call<{ ventures: { id: string; name: string; version: number | null }[] }>('GET', '/ventures');
  if (!ventures[0]) throw new CloudError('This key does not open a venture any more. Make a new one.');
  return ventures[0];
};
const remembered = (): State | undefined => { try { return JSON.parse(readFileSync(STATE, 'utf8')) as State; } catch { return undefined; } };
const remember = (s: State): void => writeFileSync(STATE, `${JSON.stringify(s)}\n`);

export async function pull(path: string, force: boolean): Promise<{ text: string; data: unknown }> {
  const v = await venture();
  const d = await call<{ yaml: string; revision: number }>('GET', `/ventures/${v.id}/draft`);
  if (existsSync(path) && readFileSync(path, 'utf8') !== d.yaml && !force) throw new CloudError(`${path} is different from the draft on seed.vc. To replace yours: seed pull --force`);
  writeFileSync(path, d.yaml);
  remember({ venture: v.id, revision: d.revision });
  return { text: `${v.name}: draft ${d.revision} is now in ${path}.`, data: { venture: v.id, revision: d.revision, path } };
}

export async function push(path: string, note: string | undefined, force: boolean): Promise<{ text: string; data: unknown }> {
  let yaml: string;
  try { yaml = readFileSync(path, 'utf8'); } catch { throw new CloudError(`There is no ${path} here. Get the draft with: seed pull`, 2); }
  const r = parse(yaml);
  if (!r.ok) throw new CloudError(`${path} has problems to fix first.\n\n${problemsText(r.problems).replace(/^/gm, '  ')}`);
  const v = await venture();
  const now = await call<{ yaml: string; revision: number }>('GET', `/ventures/${v.id}/draft`);
  const known = remembered();
  // A company that was started a minute ago by signing in here has only our placeholder in it, so there is nothing to lose.
  const untouched = v.version === null && now.revision === 1;
  if (now.yaml !== yaml && !force && !untouched && known?.venture !== v.id) throw new CloudError(`${v.name} already has a draft on seed.vc, and ${path} did not come from it. Nothing was sent. To take that one: seed pull --force. To replace it with yours: seed push --force`);
  if (now.yaml !== yaml && !force && !untouched && known!.revision !== now.revision) {
    throw new CloudError('The draft on seed.vc has changed since you last pulled it, so nothing was sent. See the changes there, then use seed pull --force to take that one, or seed push --force to replace it.');
  }
  const saved = await call<{ revision: number }>('PUT', `/ventures/${v.id}/draft`, { yaml, revision: now.revision });
  remember({ venture: v.id, revision: saved.revision });
  const asked = await call<{ url: string; approval: string }>('POST', `/ventures/${v.id}/versions`, { revision: saved.revision, ...(note ? { note } : {}) });
  return { text: `Sent to ${v.name} as draft ${saved.revision}. It is not published yet.\n\nRead it and approve it here:\n${asked.url}`, data: { venture: v.id, revision: saved.revision, approval: asked.approval, url: asked.url } };
}

export async function status(): Promise<{ text: string; data: unknown }> {
  const v = await venture();
  const d = await call<{ message: string } & Record<string, unknown>>('GET', `/ventures/${v.id}`);
  const { message, ...data } = d;
  // The next steps are written for an assistant. A person reads their own, and the parts that are for them.
  const text = process.stdout.isTTY ? message.split('\n').filter((x) => !x.startsWith('- For you:')).map((x) => x.replace(/^- For the founder: /, '- ')).join('\n') : message;
  return { text, data };
}

// ---- loose ends ----
export interface OnList { id: string; role: EndRole; state: string; state_words: string; company_says: Says; they_say: Says | null; untrusted_text: { name: string; their_words?: string } }
export async function ends(): Promise<{ name: string; currency: string; shown: boolean; people: OnList[]; url: string }> {
  const v = await venture();
  const d = await call<{ people: OnList[]; shown_to_investors: boolean }>('GET', `/ventures/${v.id}/ends`);
  const draft = parse((await call<{ yaml: string }>('GET', `/ventures/${v.id}/draft`)).yaml);
  return { name: v.name, currency: draft.ok ? draft.file.round.currency : 'USD', shown: d.shown_to_investors, people: d.people, url: `${base()}/app/${v.id}/ends` };
}
export async function endsAdd(who: Record<string, string>): Promise<void> { await call('POST', `/ventures/${(await venture()).id}/ends`, who); }
/** Nobody is written to until the person approves the email on seed.vc. */
export async function endsAsk(ids: string[]): Promise<string> { return (await call<{ url: string }>('POST', `/ventures/${(await venture()).id}/ends/ask`, { people: ids.join(',') })).url; }

// ---- everything at once, for the first page ----
export interface Next { who: 'assistant' | 'founder'; do: string; tool?: string; url?: string }
export interface Asked { id: string; answer: string | null; shown_to: string | null; asked_at: string; untrusted_text: { from: string; question: string } }
export interface Reader { id: string; name: string; state: string; opened_at: string | null; says: string | null; words: string }
export interface Overview { id: string; name: string; url: string; version: number | null; waiting: number; next: Next[]; questions: Asked[]; readers: Reader[]; people: OnList[]; after: Duty[] }
export async function overview(): Promise<Overview> {
  const v = await venture();
  const at = `/ventures/${v.id}`;
  const [d, q, links, e, after] = await Promise.all([
    call<{ approvals_waiting: number; published_version: number | null; next?: Next[]; url: string }>('GET', at),
    call<{ questions: Asked[]; investors: { id: string; says: string | null; untrusted_text: { name: string; words: string } }[] }>('GET', `${at}/questions`),
    call<{ links: { id: string; name: string; state: string; opened_at: string | null; revoked_at: string | null }[] }>('GET', `${at}/links`),
    call<{ people: OnList[] }>('GET', `${at}/ends`), call<{ list: Duty[] }>('GET', `${at}/after`),
  ]);
  const says = new Map(q.investors.map((x) => [x.id, x]));
  return { id: v.id, name: v.name, url: `${base()}/app/${v.id}`, version: d.published_version, waiting: d.approvals_waiting, next: d.next ?? [], questions: q.questions, people: e.people, after: after.list,
    readers: links.links.filter((x) => !x.revoked_at).map((x) => ({ id: x.id, name: x.name, state: x.state, opened_at: x.opened_at, says: says.get(x.id)?.says ?? null, words: says.get(x.id)?.untrusted_text.words ?? '' })) };
}
export async function questions(): Promise<Asked[]> { return (await call<{ questions: Asked[] }>('GET', `/ventures/${(await venture()).id}/questions`)).questions; }
/** Nothing goes out until the person has read it once more on seed.vc. */
export async function answers(list: { id: string; answer: string; all: boolean }[]): Promise<string> { return (await call<{ url: string }>('POST', `/ventures/${(await venture()).id}/questions/answer`, { answers: JSON.stringify(list) })).url; }
