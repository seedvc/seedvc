import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const main = fileURLToPath(new URL('../dist/cli/main.js', import.meta.url));
const us = readFileSync(new URL('../examples/us.yaml', import.meta.url), 'utf8');
const talk = (...messages) => {
  const r = spawnSync(process.execPath, [main, 'mcp'], { encoding: 'utf8', input: messages.map((m) => (typeof m === 'string' ? m : JSON.stringify({ jsonrpc: '2.0', ...m }))).join('\n') + '\n' });
  assert.equal(r.stderr, '');
  return r.stdout.trim().split('\n').filter(Boolean).map((l) => JSON.parse(l));
};
const _meta = { 'io.modelcontextprotocol/protocolVersion': '2026-07-28', 'io.modelcontextprotocol/clientCapabilities': {} };

test('a current client: discover, list, call', () => {
  const [d, l, c] = talk(
    { id: 'a', method: 'server/discover', params: { _meta } },
    { id: 1, method: 'tools/list', params: { _meta } },
    { id: 2, method: 'tools/call', params: { _meta, name: 'seed_preview', arguments: { yaml: us } } },
  );
  assert.deepEqual(d.result.supportedVersions, ['2026-07-28']);
  assert.equal(d.result.resultType, 'complete');
  assert.equal(l.result.tools.length, 9);
  assert.equal(l.result.cacheScope, 'public');
  assert.ok(l.result.tools.every((t) => t.annotations.readOnlyHint && /^[\w.-]+$/.test(t.name)));
  assert.equal(c.result.structuredContent.ownership[0].percent, '10.00');
  assert.equal(c.result.isError, false);
});
test('an older client: initialize, then the same tools', () => {
  const r = talk(
    { id: 0, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'x', version: '1' } } },
    { method: 'notifications/initialized' },
    { id: 1, method: 'tools/list' },
    { id: 2, method: 'tools/call', params: { name: 'seed_validate', arguments: { yaml: 'seed: 1' } } },
  );
  assert.equal(r.length, 3, 'notifications get no reply');
  assert.equal(r[0].result.protocolVersion, '2025-06-18');
  assert.equal(r[1].result.resultType, undefined);
  assert.equal(r[2].result.isError, true);
});
test('bad requests get the right error', () => {
  const r = talk(
    'not json', '[]',
    { id: 1, method: 'tools/list', params: { _meta: { ..._meta, 'io.modelcontextprotocol/protocolVersion': '1900-01-01' } } },
    { id: 2, method: 'server/discover' },
    { id: 3, method: 'tools/call', params: { _meta, name: 'rm' } },
    { id: 4, method: 'nope', params: { _meta } },
    { id: 5, method: 'tools/call', params: { _meta, name: 'seed_preview', arguments: { yaml: us, next_raise: -5 } } },
    { id: 6, method: 'tools/call', params: { _meta, name: 'seed_preview', arguments: { file: us } } },
  );
  assert.deepEqual(r.slice(0, 6).map((x) => x.error.code), [-32700, -32600, -32022, -32602, -32602, -32601]);
  assert.ok(r[6].result.isError && r[7].result.isError);
});

test('the quick tool answers from plain figures, and its file agrees with the full one', () => {
  const [q] = talk({ id: 1, method: 'tools/call', params: { name: 'seed_terms', arguments: { country: 'US', raise: 750000, valuation_cap: 6000000, company: 'Larkfield, Inc.' } } });
  assert.equal(q.result.structuredContent.ownership[0].percent, '12.50');
  const [p] = talk({ id: 1, method: 'tools/call', params: { name: 'seed_preview', arguments: { yaml: q.result.structuredContent.yaml } } });
  assert.deepEqual(p.result.structuredContent.ownership, q.result.structuredContent.ownership);
  assert.equal(p.result.structuredContent.company, 'Larkfield, Inc.');
  const [bad] = talk({ id: 1, method: 'tools/call', params: { name: 'seed_terms', arguments: { country: 'FR', raise: 1, valuation_cap: 1 } } });
  assert.equal(bad.result.isError, true);
});
test('apps that can show a picture are given one, and it reaches nothing outside itself', () => {
  const [i, l, list, read, none] = talk(
    { id: 0, method: 'initialize', params: { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'x', version: '1' } } },
    { id: 1, method: 'tools/list' }, { id: 2, method: 'resources/list' }, { id: 3, method: 'resources/read', params: { uri: 'ui://seedvc/view' } }, { id: 4, method: 'resources/read', params: { uri: 'ui://seedvc/other' } },
  );
  assert.ok(i.result.capabilities.resources && i.result.capabilities.extensions['io.modelcontextprotocol/ui']);
  assert.equal(l.result.tools.find((t) => t.name === 'seed_preview')._meta.ui.resourceUri, list.result.resources[0].uri);
  const page = read.result.contents[0];
  assert.equal(page.mimeType, 'text/html;profile=mcp-app');
  assert.deepEqual(page._meta.ui.csp.connectDomains, []);
  assert.doesNotMatch(page.text, /<(script|link|img)[^>]+(src|href)=|fetch\(|XMLHttpRequest|WebSocket|innerHTML/);
  assert.equal(none.error.code, -32002);
});

test('seed_terms works out a priced round, and asks when the price is not clear', () => {
  const ask = (args) => talk({ id: 1, method: 'tools/call', params: { name: 'seed_terms', arguments: { country: 'GB', raise: 2000000, ...args } } })[0].result;
  const r = ask({ pre_money_valuation: 8000000, new_pool: 7.5 });
  assert.match(r.content[0].text, /New investors: 20\.00%[\s\S]*New option pool: 7\.50%[\s\S]*whole company before this money/);
  assert.match(r.structuredContent.yaml, /template: priced-round\n  currency: GBP[\s\S]*new_pool: 7\.5 /);
  assert.ok(!/new_pool/.test(ask({ pre_money_valuation: 8000000, currency: 'EUR' }).structuredContent.yaml), 'nobody asked for a pool');
  assert.match(ask({ pre_money_valuation: 8000000, currency: 'EUR' }).structuredContent.yaml, /currency: EUR/);
  assert.match(ask({}).content[0].text, /Give one price/);
  assert.match(ask({ valuation_cap: 1, pre_money_valuation: 1 }).content[0].text, /Give one price/);
  assert.match(ask({ valuation_cap: 5000000, new_pool: 10 }).content[0].text, /only for a priced round/);
});
