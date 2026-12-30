#!/usr/bin/env node
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { parseDocument } from 'yaml';
import { previewData, problemsText } from '../actions.js';
import { Left, Screen } from './keys.js';
import { head, lookOf, owners, page, paint as tint } from './look.js';
import {
  type NextRound, type Receipt, type SeedFile, TEMPLATES, capTableWords, diff, money, parse, parseDraft, preview, readCapTable, starter, toLink, unzip, verifyReceipt,
} from '../core/index.js';
import { VERSION } from '../version.js';

const HELP = `  seed                        Start here. It asks, draws and saves
  seed terms [file]           Move the raise and the cap with the arrow keys
  seed ends                   Find loose ends: who might own part of this?
  seed page [file]            Draw the whole company, the way an investor reads it

  seed init [file]            Start a seed.yaml          --template us | uk | other, --name "Company"
  seed validate [file]        Check it, with line numbers
  seed preview [file]         See who owns what          --next-valuation, --next-raise, --next-pool
  seed diff <before> <after>  Compare two versions
  seed link [file]            Print a link that opens it in the calculator
  seed import <captable>      Bring in earlier SAFEs from an Open Cap Table export  --to seed.yaml
  seed verify <receipt>       Check a signed receipt     --key <public key>
  seed mcp                    Run the local agent server

  With an account:
  seed login, seed logout     Sign in with your browser. Software can set SEEDVC_KEY instead
  seed pull [file]            Get the draft from seed.vc
  seed push [file]            Send it, and ask to publish  --note "Why it changed"
  seed status                 See what is published, read and waiting
  seed ends push              Move the loose ends on this computer to seed.vc

  The file is seed.yaml unless you name another. Use - to read standard input.
  --json gives output for software. Docs: https://seed.vc/docs
`;

class Stop extends Error {
  constructor(message: string, readonly code: 1 | 2, readonly data?: unknown) { super(message); }
}
const out = (s: string): void => { process.stdout.write(s + '\n'); };
const look = lookOf(process.stdout, process.env);
const bold = (s: string): string => tint(look, 'bold', s);
const dim = (s: string): string => tint(look, 'soft', s);
/** Only when a person is at both ends. A script or an assistant always gets plain text, and is never left waiting for a key. */
const screen = (): Screen | undefined => (process.stdin.isTTY && process.stdout.isTTY && !process.env.CI && process.env.TERM !== 'dumb' ? new Screen(look) : undefined);
const needsPerson = (instead: string): never => { throw new Stop(`This one needs a person at a terminal. ${instead}`, 2); };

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

function draw(file: SeedFile, p: ReturnType<typeof preview>): string {
  const lines = ['', bold(file.venture.name.replace(/\p{C}/gu, ' ')), p.headline, '', ...(p.holders ? [...owners(look, p), '', `${money(10_000, file.round.currency)} buys ${p.tenThousand!.percent(3)}%`, ''] : []), ...p.notes.map(dim)];
  return `${lines.map((x) => (x ? `  ${x}` : '')).join('\n')}\n`;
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
  if (!command && !v.help && !v.json) { const s = screen(); if (s) return (await import('./home.js')).home(s, 'seed.yaml'); }
  if (v.help || !command) return out(`\n  ${head(look, VERSION)}\n\n${HELP}`);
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
    case 'terms': {
      const s = screen() ?? needsPerson('Use seed preview to see who owns what.');
      load(path);
      return (await import('./home.js')).adjust(s, path);
    }
    case 'page': {
      const r = parseDraft(text(path));
      if (!r.ok) throw new Stop(problemsText(r.problems), 1, { valid: false, problems: r.problems });
      return out(['', ...page(look, r.file).map((x) => `  ${x}`), ''].join('\n'));
    }
    case 'ends': {
      const home = await import('./home.js');
      if (first === 'push') return out(await home.pushEnds());
      if (first && first !== 'add') throw new Stop('Use: seed ends, seed ends add, or seed ends push', 2);
      if (first === 'add' && !screen()) needsPerson('With an account, software can use POST /v1/ventures/VENTURE/ends.');
      const list = await home.looseEnds(v.json ? undefined : screen(), 'seed.yaml', (lines) => { if (!v.json) out(lines.map((x) => (x ? `  ${x}` : '')).join('\n')); }, look, first === 'add');
      return v.json ? out(JSON.stringify(list, null, 2)) : undefined;
    }
    case 'login': return (await import('./home.js')).signIn(screen() ?? needsPerson('Set SEEDVC_KEY instead. Make a key under Team and assistants.'));
    case 'logout': return out(await (await import('./cloud.js')).signOut());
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
  if (e instanceof Left) { process.stdout.write('\n'); process.exitCode = 130; return; }
  const stop = e instanceof Stop ? e : (e as Error).name === 'CloudError' ? e as Stop : undefined;
  if (argv.includes('--json')) out(JSON.stringify(stop?.data ?? { error: (e as Error).message }));
  else process.stderr.write((e as Error).message + '\n');
  process.exitCode = stop?.code ?? 1;
});
