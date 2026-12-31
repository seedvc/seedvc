import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';

/**
 * Adds seed.vc to the assistants on this computer, for the folder somebody is in.
 * It only ever adds. A file it cannot read is left alone, and what to add is printed instead.
 */
export type AssistantId = 'claude' | 'codex' | 'cursor' | 'gemini' | 'vscode';
type Entry = Record<string, unknown>;
interface Kind { name: string; home: string; file?: string; under?: string; local?: Entry; account?: ((url: string) => Entry) | undefined; say: (url: string) => { local: string; account: string }; then: string }
const RUN = process.platform === 'win32' ? { command: 'cmd', args: ['/c', 'npx', '-y', 'seed.vc', 'mcp'] } : { command: 'npx', args: ['-y', 'seed.vc', 'mcp'] };
const SHELL = 'npx -y seed.vc mcp';
/** In alphabetical order. No maker comes first. */
export const ASSISTANTS: Record<AssistantId, Kind> = {
  claude: { name: 'Claude Code', home: '.claude', file: '.mcp.json', under: 'mcpServers', local: RUN, account: (url) => ({ type: 'http', url }), say: (url) => ({ local: `claude mcp add seed -- ${SHELL}`, account: `claude mcp add --transport http seedvc ${url}` }), then: 'It asks you once if you trust the servers in this folder.' },
  codex: { name: 'Codex', home: '.codex', say: (url) => ({ local: `codex mcp add seed -- ${SHELL}`, account: `codex mcp add seedvc --url ${url}` }), then: '' },
  cursor: { name: 'Cursor', home: '.cursor', file: '.cursor/mcp.json', under: 'mcpServers', local: RUN, account: (url) => ({ url }), say: () => ({ local: '', account: '' }), then: 'Turn it on under Settings, MCP.' },
  gemini: { name: 'Gemini CLI', home: '.gemini', file: '.gemini/settings.json', under: 'mcpServers', local: RUN, say: (url) => ({ local: `gemini mcp add seed ${SHELL}`, account: `gemini mcp add --transport http seedvc ${url}` }), then: '' },
  vscode: { name: 'VS Code', home: '.vscode', file: '.vscode/mcp.json', under: 'servers', local: { type: 'stdio', ...RUN }, account: (url) => ({ type: 'http', url }), say: () => ({ local: '', account: '' }), then: 'Open the file and press Start above it.' },
};
export const IDS = Object.keys(ASSISTANTS) as AssistantId[];
export const isAssistant = (s: string): s is AssistantId => IDS.includes(s as AssistantId);
const account = (): string => `${(process.env.SEEDVC_URL ?? 'https://seed.vc').replace(/\/$/, '')}/mcp`;

export interface Plan { id: AssistantId; name: string; found: boolean; added: boolean; file?: string; adds: string[]; text?: string; run: string[]; then: string; wrong?: string }
/** What would happen, and nothing has happened yet. `both` adds the company on seed.vc as well as the tools that work offline. */
export function plan(id: AssistantId, both: boolean): Plan {
  const a = ASSISTANTS[id];
  const say = a.say(account());
  const found = existsSync(join(homedir(), a.home)) || existsSync(a.home) || (id === 'claude' && existsSync('.mcp.json'));
  const base = { id, name: a.name, found, then: a.then };
  if (!a.file) return { ...base, added: false, adds: [], run: [say.local, ...(both ? [say.account] : [])] };
  const want: Record<string, Entry> = { seed: a.local!, ...(both && a.account ? { seedvc: a.account(account()) } : {}) };
  // One of them takes the second address only from its own command.
  const run = both && !a.account ? [say.account] : [];
  let was = '';
  try { was = readFileSync(a.file, 'utf8'); } catch (e) { if ((e as NodeJS.ErrnoException).code !== 'ENOENT') return { ...base, added: false, file: a.file, adds: [], run, wrong: `${a.file} could not be read.` }; }
  let file: Record<string, unknown> = {};
  if (was.trim()) {
    try { file = JSON.parse(was) as Record<string, unknown>; } catch { file = undefined as never; }
    const box = file?.[a.under!];
    if (!file || typeof file !== 'object' || Array.isArray(file) || (box !== undefined && (typeof box !== 'object' || box === null || Array.isArray(box)))) {
      return { ...base, added: false, file: a.file, adds: [], run, wrong: `${a.file} has notes in it, or is not finished, so it was left alone. Add this under "${a.under}":\n${JSON.stringify(want, null, 2)}` };
    }
  }
  const box = (file[a.under!] ?? {}) as Record<string, unknown>;
  const adds = Object.keys(want).filter((k) => !(k in box));
  if (!adds.length) return { ...base, added: true, file: a.file, adds, run };
  const indent = /^([ \t]+)"/m.exec(was)?.[1] ?? '  ';
  return { ...base, added: 'seed' in box, file: a.file, adds, run, text: `${JSON.stringify({ ...file, [a.under!]: { ...box, ...Object.fromEntries(adds.map((k) => [k, want[k]])) } }, null, indent)}\n` };
}
export function carryOut(p: Plan): void {
  if (!p.file || !p.text) return;
  mkdirSync(dirname(p.file), { recursive: true });
  writeFileSync(p.file, p.text);
}
/** The first thing to say to it. The same words as on the site. */
export const FIRST = 'Read https://seed.vc/start.md and set up my raise.';
export const outcome = (p: Plan): string[] => [
  p.wrong ? `${p.name}: ${p.wrong}` : p.text ? `${p.name}: added to ${p.file}.${p.then ? ` ${p.then}` : ''}` : p.file ? `${p.name}: it is in ${p.file} already.` : `${p.name}: run this yourself, because it keeps its own list.`,
  ...p.run.map((x) => `  ${x}`),
];
