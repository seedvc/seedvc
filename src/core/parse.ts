import { LineCounter, isAlias, isCollection, isPair, isScalar, parseDocument } from 'yaml';
import type { Parsed, Problem } from './types.js';
import { validate } from './validate.js';

const MAX_BYTES = 64 * 1024;

/** Reads seed.yaml text. Uses a plain, safe part of YAML: no tags, no anchors, no repeated fields. */
export function parse(text: string): Parsed {
  if (new TextEncoder().encode(text).length > MAX_BYTES) {
    return { ok: false, problems: [{ path: '', message: 'The file is larger than 64 KB.', fix: 'A seed file is usually under 2 KB. Check you have the right file.' }] };
  }
  const lines = new LineCounter();
  const doc = parseDocument(text, { lineCounter: lines, schema: 'core', uniqueKeys: true, prettyErrors: false, logLevel: 'error', customTags: [], merge: false });
  const problems: Problem[] = [...doc.errors, ...doc.warnings].map((e) => ({
    path: '',
    line: lines.linePos(e.pos[0]).line,
    message: e.code === 'DUPLICATE_KEY' ? 'The same field appears twice.' : `This line cannot be read: ${e.message.replace(/\.$/, '')}.`,
    fix: e.code === 'DUPLICATE_KEY' ? 'Keep one and delete the other.' : 'Check the indentation, the colon after each field name, and any quotes.',
  }));
  if (problems.length) return { ok: false, problems };
  if (usesShortcuts(doc.contents)) {
    return { ok: false, problems: [{ path: '', message: 'The file uses YAML shortcuts (& or *).', fix: 'Write each value out in full, so anyone can read it.' }] };
  }
  if (doc.contents === null) {
    return { ok: false, problems: [{ path: '', message: 'The file is empty.', fix: 'Start from a template with: seed init' }] };
  }

  const result = validate(doc.toJS({ maxAliasCount: 0 }));
  if (result.file) return { ok: true, file: result.file, problems: [] };
  return {
    ok: false,
    problems: result.problems.map((p) => {
      const line = lineOf(doc, lines, p.path);
      return line ? { ...p, line } : p;
    }),
  };
}

type Doc = ReturnType<typeof parseDocument>;

function usesShortcuts(node: unknown): boolean {
  if (isAlias(node)) return true;
  if (isPair(node)) return usesShortcuts(node.key) || usesShortcuts(node.value);
  if (isScalar(node) || isCollection(node)) {
    if (node.anchor) return true;
    if (isCollection(node)) return node.items.some(usesShortcuts);
  }
  return false;
}

/** Finds the line for a path, or for the nearest parent that exists. */
function lineOf(doc: Doc, lines: LineCounter, path: string): number | undefined {
  const keys: (string | number)[] = path ? path.split('.').map((k) => (/^\d+$/.test(k) ? Number(k) : k)) : [];
  while (keys.length) {
    const last = keys[keys.length - 1];
    const parent = keys.length > 1 ? doc.getIn(keys.slice(0, -1), true) : doc.contents;
    const items = (parent as { items?: unknown[] } | undefined)?.items;
    if (items) {
      const hit = typeof last === 'number'
        ? (items[last] as { range?: number[] } | undefined)
        : (items as { key?: { value?: unknown; range?: number[] } }[]).find((i) => i.key?.value === last)?.key;
      if (hit?.range) return lines.linePos(hit.range[0]!).line;
    }
    keys.pop();
  }
  return undefined;
}
