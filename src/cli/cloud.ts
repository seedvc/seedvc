import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { parse } from '../core/index.js';
import { problemsText } from '../actions.js';

/** The three commands that talk to seed.vc. Everything else in this tool works offline. */
const STATE = '.seedvc.json';
interface State { venture: string; revision: number }
export class CloudError extends Error { constructor(message: string, readonly code: 1 | 2 = 1) { super(message); } }

async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  const key = process.env.SEEDVC_KEY;
  if (!key) throw new CloudError('Set SEEDVC_KEY first. Make a key on your venture\u2019s Access page, under "Let an assistant in".', 2);
  const base = process.env.SEEDVC_URL ?? 'https://seed.vc';
  if (!/^https:\/\//.test(base) && !/^http:\/\/localhost(:\d+)?$/.test(base)) throw new CloudError('SEEDVC_URL should start with https://', 2);
  let r: Response;
  try {
    r = await fetch(`${base}/v1${path}`, { method, redirect: 'error', headers: { authorization: `Bearer ${key}`, ...(body ? { 'content-type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}), signal: AbortSignal.timeout(20_000) });
  } catch { throw new CloudError(`Could not reach ${base}. Check your connection.`); }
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
  if (now.yaml !== yaml && !force && (known?.venture !== v.id || known.revision !== now.revision)) {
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
  return { text: message, data };
}
