#!/usr/bin/env node
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { parseDocument } from 'yaml';
import { previewData, problemsText } from '../actions.js';
import {
  type NextRound, type Preview, type Receipt, type SeedFile, TEMPLATES, capTableWords, diff, money, parse, preview, readCapTable, starter, toLink, unzip, verifyReceipt,
} from '../core/index.js';
import { VERSION } from '../version.js';

const HELP = `seed.vc ${VERSION}. The open file format behind a seed raise.

  seed init [file]            Start a seed.yaml          --template us | uk | other, --name "Company"
  seed validate [file]        Check it, with line numbers
  seed preview [file]         See who owns what          --next-valuation, --next-raise, --next-pool
  seed diff <before> <after>  Compare two versions
  seed link [file]            Print a link that opens it in the calculator
  seed import <captable>      Bring in earlier SAFEs from an Open Cap Table export  --to seed.yaml
  seed verify <receipt>       Check a signed receipt     --key <public key>
  seed mcp                    Run the local agent server

  With an account, and a key in SEEDVC_KEY:
  seed pull [file]            Get the draft from seed.vc
  seed push [file]            Send it, and ask to publish  --note "Why it changed"
  seed status                 See what is published, read and waiting

  The file is seed.yaml unless you name another. Use - to read standard input.
  --json gives output for software. Docs: https://seed.vc/docs
`;

class Stop extends Error {
  constructor(message: string, readonly code: 1 | 2, readonly data?: unknown) { super(message); }
}
const out = (s: string): void => { process.stdout.write(s + '\n'); };
const colour = process.stdout.isTTY && !process.env.NO_COLOR;
const paint = (code: string, s: string): string => (colour ? `\x1b[${code}m${s}\x1b[0m` : s);
const bold = (s: string): string => paint('1', s);
const dim = (s: string): string => paint('2', s);

function text(path: string): string {
  try {
    return readFileSync(path === '-' ? 0 : path, 'utf8');
  } catch (e) {
    const missing = (e as NodeJS.ErrnoException).code === 'ENOENT';
    throw new Stop(missing ? `There is no ${path} here. Start one with: seed init` : `Could not read ${path}: ${(e as Error).message}`, 2);
  }
}

function load(path: string): SeedFile {
  const r = parse(text(path));
  if (r.ok) return r.file;
  const n = r.problems.length;
  throw new Stop(`${path === '-' ? 'The file' : path} has ${n === 1 ? 'one problem' : `${n} problems`}.\n\n${problemsText(r.problems).replace(/^/gm, '  ')}`, 1, { valid: false, problems: r.problems });
}

function whole(flag: string, v: string | undefined): number | undefined {
  if (v === undefined) return undefined;
  if (!/^\d{1,13}$/.test(v)) throw new Stop(`--${flag} should be a plain whole number, such as 8000000.`, 2);
  return Number(v);
}

function draw(file: SeedFile, p: Preview): string {
  const lines = ['', `  ${bold(file.venture.name)}`, `  ${p.headline}`, ''];
  if (p.holders) {
    const width = 48;
    const marks = { new: ['█', '92'], earlier: ['▓', '33'], next: ['▒', '36'], pool: ['·', '35'], existing: ['░', '37'] } as const;
    const sizes = p.holders.map((h) => Math.max(1, Math.round(h.share.toNumber() * width)));
    sizes[sizes.length - 1]! += width - sizes.reduce((a, b) => a + b, 0);
    lines.push('  ' + p.holders.map((h, i) => paint(marks[h.who][1], marks[h.who][0].repeat(Math.max(1, sizes[i]!)))).join(''), '');
    const label = Math.max(...p.holders.map((h) => h.label.length));
    for (const h of p.holders) lines.push(`  ${paint(marks[h.who][1], marks[h.who][0])} ${h.label.padEnd(label)}  ${h.share.percent().padStart(6)}%`);
    lines.push('', `  ${money(10_000, file.round.currency)} buys ${p.tenThousand!.percent(3)}%`, '');
  }
  for (const n of p.notes) lines.push(`  ${dim(n)}`);
  return lines.join('\n') + '\n';
}

async function main(argv: string[]): Promise<void> {
  let args;
  try {
    args = parseArgs({
      args: argv, allowPositionals: true,
      options: {
        json: { type: 'boolean' }, help: { type: 'boolean', short: 'h' }, version: { type: 'boolean', short: 'v' },
        note: { type: 'string' }, to: { type: 'string' }, force: { type: 'boolean' }, template: { type: 'string' }, name: { type: 'string' }, key: { type: 'string' },
        'next-valuation': { type: 'string' }, 'next-raise': { type: 'string' }, 'next-pool': { type: 'string' },
      },
    });
  } catch (e) {
    throw new Stop(`${(e as Error).message.split('. To specify')[0]}\nSee: seed --help`, 2);
  }
  const { values: v, positionals } = args;
  const [command, first, second] = positionals;
  if (v.version) return out(VERSION);
  if (v.help || !command) return out(HELP);
  const path = first ?? 'seed.yaml';

  switch (command) {
    case 'init': {
      const template = ({ us: 'us-post-money-safe', uk: 'uk-advance-subscription', gb: 'uk-advance-subscription', other: 'local-agreement' } as const)[(v.template ?? 'us').toLowerCase()]
        ?? (v.template && v.template in TEMPLATES ? (v.template as keyof typeof TEMPLATES) : undefined);
      if (!template) throw new Stop('--template should be us, uk or other.', 2);
      const file = starter(template, v.name);
      if (path === '-') return process.stdout.write(file), undefined;
      if (existsSync(path)) throw new Stop(`${path} already exists, so nothing was written. Name a different file.`, 2);
      writeFileSync(path, file, { flag: 'wx' });
      return out(v.json ? JSON.stringify({ created: path, template }) : `Created ${path} with placeholder terms. Edit it, then run: seed preview${first ? ` ${path}` : ''}`);
    }
    case 'validate': {
      const file = load(path);
      return out(v.json ? JSON.stringify({ valid: true, problems: [] }) : `${file.venture.name}: ${path} is valid.`);
    }
    case 'preview': {
      const valuation = whole('next-valuation', v['next-valuation']);
      const raise = whole('next-raise', v['next-raise']);
      const pool = whole('next-pool', v['next-pool']) ?? 0;
      if ((valuation === undefined) !== (raise === undefined)) throw new Stop('A next round needs both --next-valuation and --next-raise.', 2);
      if (valuation === undefined && v['next-pool'] !== undefined) throw new Stop('--next-pool only applies with --next-valuation and --next-raise.', 2);
      if (!valuation !== !raise || (valuation === 0)) throw new Stop('The next round needs amounts above zero.', 2);
      const next: NextRound | undefined = valuation && raise ? { valuation, raise, pool } : undefined;
      const file = load(path);
      const p = preview(file, next);
      return out(v.json ? JSON.stringify(previewData(file, p), null, 2) : draw(file, p));
    }
    case 'diff': {
      if (!first || !second) throw new Stop('Name two files: seed diff before.yaml after.yaml', 2);
      const d = diff(load(first), load(second));
      if (v.json) return out(JSON.stringify(d, null, 2));
      if (!d.changes.length) return out('Nothing changed.');
      return out(['', ...d.changes.map((c) => `  ${c.sentence}`), ...(d.effects.length ? ['', ...d.effects.map((e) => `  ${bold(e)}`)] : []), ''].join('\n'));
    }
    case 'import': {
      if (!first) throw new Stop('Name the export: seed import captable.ocf.zip', 2);
      const target = v.to ?? 'seed.yaml';
      const file = load(target);
      let table;
      try {
        const raw = readFileSync(first);
        const zip = raw[0] === 0x50 && raw[1] === 0x4b;
        table = readCapTable(zip ? await unzip(new Uint8Array(raw)) : [{ name: first, text: raw.toString('utf8') }], file.round.currency);
      } catch (e) { throw new Stop((e as NodeJS.ErrnoException).code === 'ENOENT' ? `There is no ${first} here.` : (e as Error).message, 1); }
      if (table.agreements.length) {
        const doc = parseDocument(text(target));
        doc.set('outstanding', doc.createNode(table.agreements));
        writeFileSync(target, doc.toString({ lineWidth: 0 }));
      }
      return out(v.json ? JSON.stringify(table, null, 2) : `${capTableWords(table)}${table.agreements.length ? ` ${target} is updated. See what it does: seed preview ${target}` : ''}`);
    }
    case 'link': {
      const url = toLink(load(path));
      return out(v.json ? JSON.stringify({ url }) : url);
    }
    case 'verify': {
      if (!first || !v.key) throw new Stop('Name a receipt and a key: seed verify receipt.json --key <public key>', 2);
      let receipt: Receipt;
      try { receipt = JSON.parse(text(first)) as Receipt; } catch (e) { if (e instanceof Stop) throw e; throw new Stop(`${first} is not a receipt. It should be JSON.`, 1); }
      const ok = typeof receipt === 'object' && receipt !== null && await verifyReceipt(receipt, v.key);
      if (!ok) throw new Stop('This receipt does not match its signature. Do not rely on it.', 1, { verified: false });
      return out(v.json ? JSON.stringify({ verified: true }) : `Verified. ${receipt.source} gave ${receipt.metric} as ${receipt.value}${receipt.currency ? ` ${receipt.currency}` : ''} on ${receipt.read_at}.`);
    }
    case 'pull': case 'push': case 'status': {
      const cloud = await import('./cloud.js');
      try {
        const r = command === 'status' ? await cloud.status() : command === 'pull' ? await cloud.pull(path, v.force === true) : await cloud.push(path, v.note, v.force === true);
        return out(v.json ? JSON.stringify(r.data, null, 2) : r.text);
      } catch (e) { if (e instanceof cloud.CloudError) throw new Stop(e.message, e.code); throw e; }
    }
    case 'mcp': return (await import('../mcp/server.js')).serve();
    default: throw new Stop(`There is no "${command}" command.\nSee: seed --help`, 2);
  }
}

const argv = process.argv.slice(2);
main(argv).catch((e: unknown) => {
  const stop = e instanceof Stop ? e : undefined;
  if (argv.includes('--json')) out(JSON.stringify(stop?.data ?? { error: (e as Error).message }));
  else process.stderr.write((e as Error).message + '\n');
  process.exitCode = stop?.code ?? 1;
});
