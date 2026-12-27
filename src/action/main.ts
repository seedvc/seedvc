import { execFileSync } from 'node:child_process';
import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { type Problem, type SeedFile, diff, parse, preview } from '../core/index.js';

/**
 * The GitHub check. It reads a seed file in a pull request and writes down what the change does to who owns what.
 * It needs no key and sends nothing to seed.vc.
 */
const input = (name: string, otherwise: string): string => process.env[`INPUT_${name.toUpperCase()}`]?.trim() || otherwise;
const quiet = (args: string[]): string | undefined => {
  try { return execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch { return undefined; }
};
/** Text from the file goes into Markdown and into GitHub's own commands, so anything that could act as either is made plain. */
export const plain = (s: string): string => s.replace(/[\r\n]+/g, ' ').replace(/[\\`*_{}[\]()#+!|<>~@]/g, (c) => `&#${c.charCodeAt(0)};`);
const command = (s: string): string => s.replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A');
const setting = (s: string): string => command(s).replace(/:/g, '%3A').replace(/,/g, '%2C');

/** The commit this change is compared with: where a pull request branched into, or what a push replaced. */
function before(): string | undefined {
  try {
    const e = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH ?? '', 'utf8')) as { pull_request?: { base?: { sha?: string } }; before?: string };
    const sha = e.pull_request?.base?.sha ?? e.before;
    return sha && /^[0-9a-f]{40,64}$/.test(sha) && !/^0+$/.test(sha) ? sha : undefined;
  } catch { return undefined; }
}
function earlier(path: string): string | undefined {
  const sha = before();
  if (!sha) return undefined;
  // A normal checkout has only the newest commit, so the older one is fetched on its own.
  if (quiet(['cat-file', '-e', `${sha}^{commit}`]) === undefined) quiet(['fetch', '--quiet', '--depth=1', 'origin', sha]);
  return quiet(['show', `${sha}:${path}`]);
}

const bar = (file: SeedFile): string => {
  const marks = { new: '█', earlier: '▓', next: '▒', pool: '·', existing: '░' };
  return (preview(file).holders ?? []).map((h) => marks[h.who].repeat(Math.max(1, Math.round(h.share.toNumber() * 40)))).join('');
};
export function report(now: SeedFile, was: SeedFile | undefined): string {
  const p = preview(now);
  const old = was && preview(was);
  const d = was && diff(was, now);
  const lines = [`## ${plain(now.venture.name)}`, '', `${plain(p.headline)}.`, ''];
  if (d) lines.push(...(d.changes.length ? ['**What this changes**', '', ...d.changes.map((c) => `- ${plain(c.sentence)}`), ''] : ['Nothing in the terms changes.', '']));
  if (p.holders) {
    const share = (label: string): string => { const h = old?.holders?.find((x) => x.label === label); return h ? `${h.share.percent()}%` : 'none'; };
    lines.push('```', bar(now), '```', '', old ? '| | Before | After |' : '| | Share |', old ? '| --- | ---: | ---: |' : '| --- | ---: |');
    for (const h of p.holders) lines.push(old ? `| ${plain(h.label)} | ${share(h.label)} | ${h.share.percent()}% |` : `| ${plain(h.label)} | ${h.share.percent()}% |`);
    for (const h of old?.holders ?? []) if (!p.holders.some((x) => x.label === h.label)) lines.push(`| ${plain(h.label)} | ${h.share.percent()}% | none |`);
    lines.push('');
  }
  if (p.notes.length) lines.push(...p.notes.map((n) => `${plain(n)}  `), '');
  lines.push('This is arithmetic. It is not advice.', '');
  return lines.join('\n');
}
const problems = (path: string, list: Problem[]): string => [`## ${plain(path)} needs fixing`, '', ...list.map((p) => `- ${p.line ? `Line ${p.line}. ` : ''}${plain(p.message)} ${plain(p.fix)}`), ''].join('\n');

export function run(): number {
  const path = input('file', 'seed.yaml');
  const write = (s: string): void => { if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, s); else console.log(s); };
  if (path.startsWith('/') || path.split('/').includes('..')) { console.log(`::error::${command('Give a path inside the repository, such as seed.yaml.')}`); return 1; }
  if (!existsSync(path)) { console.log(`::error::${command(`There is no ${path} in this repository. Start one with: npx seed.vc init`)}`); return 1; }
  const r = parse(readFileSync(path, 'utf8'));
  if (!r.ok) {
    for (const p of r.problems) console.log(`::error file=${setting(path)}${p.line ? `,line=${p.line}` : ''},title=${setting(p.message)}::${command(p.fix)}`);
    write(problems(path, r.problems));
    return 1;
  }
  const text = earlier(path);
  const was = text === undefined ? undefined : parse(text);
  write(report(r.file, was?.ok ? was.file : undefined));
  if (was && !was.ok) write('The earlier version had problems, so there is nothing to compare with.\n');
  console.log(command(preview(r.file).headline));
  return 0;
}
if (process.env.GITHUB_ACTIONS === 'true') process.exitCode = run();
