import { readFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { actions, badInput } from '../actions.js';
import { VERSION } from '../version.js';
import { EXTENSION, pictured, resources } from './view.js';

/**
 * An agent server that keeps nothing. Every tool only reads what it is given and calculates.
 * On your own computer it speaks over standard input and output and works offline. seed.vc also runs the same code at /mcp/open.
 * It answers clients on the 2026-07-28 protocol, which describe themselves on each request,
 * and older clients, which open with "initialize".
 */
const MODERN = '2026-07-28';
const OLDER = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'];
const META = 'io.modelcontextprotocol/';
const serverInfo = { name: 'seed.vc', title: 'seed.vc', version: VERSION };
const instructions = 'Tools for seed.yaml, one file that describes a company and the money it is raising. '
  + 'For a quick answer about terms, use seed_terms. To help a founder start, read what they already have, draft the file, and show it with seed_page. Ask only for what you cannot find. To find out who might own part of the company, ask about people who left, freelancers, advisers and earlier investors, and use seed_loose_ends. Use the figures the person gives you, and validate after every edit. '
  + 'Report percentages exactly as returned, with their notes. These tools do arithmetic. They do not give legal or investment advice, and they cannot send, sign or publish anything.';

const tools = actions.map((a) => ({
  name: a.name,
  title: a.title,
  description: a.description,
  inputSchema: a.input,
  annotations: { title: a.title, readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  ...pictured(a.name),
}));
const capabilities = { tools: {}, resources: {}, extensions: EXTENSION };
let page: string | undefined;
const fromDisk = (): string => (page ??= readFileSync(new URL('../view.html', import.meta.url), 'utf8'));

type Message = { jsonrpc?: unknown; id?: unknown; method?: unknown; params?: unknown };
type Reply = { jsonrpc: '2.0'; id?: string | number; result?: unknown; error?: { code: number; message: string; data?: unknown } };

export function handle(line: string, view: () => string = fromDisk): Reply | undefined {
  let m: Message;
  try {
    m = JSON.parse(line) as Message;
  } catch {
    return { jsonrpc: '2.0', error: { code: -32700, message: 'That line is not JSON.' } };
  }
  const isRequest = typeof m === 'object' && m !== null && !Array.isArray(m) && (typeof m.id === 'string' || Number.isInteger(m.id));
  if (!isRequest || typeof m.method !== 'string') {
    const notification = typeof m === 'object' && m !== null && !Array.isArray(m) && m.id === undefined && typeof m.method === 'string';
    return notification ? undefined : { jsonrpc: '2.0', error: { code: -32600, message: 'Not a valid request.' } };
  }
  const id = m.id as string | number;
  const params = (typeof m.params === 'object' && m.params !== null ? m.params : {}) as Record<string, unknown>;
  const fail = (code: number, message: string, data?: unknown): Reply => ({ jsonrpc: '2.0', id, error: { code, message, ...(data === undefined ? {} : { data }) } });

  if (m.method === 'initialize') {
    const asked = params.protocolVersion;
    return { jsonrpc: '2.0', id, result: { protocolVersion: OLDER.includes(asked as string) ? asked : OLDER[0], capabilities, serverInfo, instructions } };
  }

  const meta = params._meta as Record<string, unknown> | undefined;
  const version = meta?.[`${META}protocolVersion`];
  const modern = version !== undefined || m.method === 'server/discover';
  if (modern) {
    if (typeof version !== 'string' || typeof meta?.[`${META}clientCapabilities`] !== 'object') {
      return fail(-32602, `Each request needs _meta with ${META}protocolVersion and ${META}clientCapabilities.`);
    }
    if (version !== MODERN) return fail(-32022, 'Unsupported protocol version', { supported: [MODERN], requested: version });
  }
  const reply = (result: Record<string, unknown>, cache = false): Reply => ({
    jsonrpc: '2.0',
    id,
    result: modern
      ? { resultType: 'complete', ...result, ...(cache ? { ttlMs: 3_600_000, cacheScope: 'public' } : {}), _meta: { [`${META}serverInfo`]: serverInfo } }
      : result,
  });

  switch (m.method) {
    case 'server/discover': return reply({ supportedVersions: [MODERN], capabilities, instructions }, true);
    case 'ping': return reply({});
    case 'tools/list': return reply({ tools }, true);
    case 'tools/call': {
      const action = actions.find((a) => a.name === params.name);
      if (!action) return fail(-32602, `Unknown tool: ${String(params.name)}`);
      const input = params.arguments ?? {};
      const wrong = badInput(action, input);
      if (wrong) return reply({ content: [{ type: 'text', text: wrong }], isError: true });
      const out = action.run(input as Record<string, unknown>);
      return reply({ content: [{ type: 'text', text: out.text }], structuredContent: out.data, isError: !out.ok });
    }
    case 'resources/list': case 'resources/templates/list': case 'resources/read': {
      const r = resources(m.method, params, view);
      return r ? reply(r, true) : fail(-32002, `There is nothing at ${String(params.uri)}.`);
    }
    default: return fail(-32601, `Unknown method: ${m.method}`);
  }
}

export async function serve(): Promise<void> {
  for await (const line of createInterface({ input: process.stdin, crlfDelay: Infinity })) {
    if (!line.trim()) continue;
    const reply = handle(line);
    if (reply) process.stdout.write(JSON.stringify(reply) + '\n');
  }
}
