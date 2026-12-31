import { type Preview, type SeedFile, agreement, dayWords, money, pageOf, preview } from '../core/index.js';

/**
 * How seed.vc looks in a terminal. The same rules as the site: the company set like a document, one bar for who owns what,
 * a circle for how sure a fact is, and orange only for what needs a person. Every colour is readable on black and on white,
 * and nothing depends on colour alone.
 */
export interface Look { colour: boolean; rich: boolean; wide: number }
type Tone = 'founder' | 'earlier' | 'new' | 'next' | 'pool' | 'green' | 'orange' | 'soft' | 'bold';
const TONES: Record<Exclude<Tone, 'soft' | 'bold'>, [rgb: string, near: number]> = {
  founder: ['46;139;99', 29], earlier: ['106;184;150', 72], new: ['160;212;186', 115], next: ['138;150;144', 245], pool: ['112;122;117', 243], green: ['46;150;105', 35], orange: ['224;106;46', 166],
};
export const lookOf = (out: { isTTY?: boolean; columns?: number }, env: Record<string, string | undefined>): Look => ({
  colour: !!out.isTTY && !env.NO_COLOR && env.TERM !== 'dumb', rich: /truecolor|24bit/i.test(env.COLORTERM ?? ''), wide: Math.max(40, Math.min(out.columns ?? 80, 80) - 4),
});
export const paint = (l: Look, tone: Tone, s: string): string => {
  if (!l.colour) return s;
  const code = tone === 'bold' ? '1' : tone === 'soft' ? '2' : l.rich ? `38;2;${TONES[tone][0]}` : `38;5;${TONES[tone][1]}`;
  return `\x1b[${code}m${s}\x1b[0m`;
};
/** Nothing that somebody typed may move the cursor or change a colour. */
export const safe = (s: string): string => s.replace(/\p{C}/gu, ' ');
const CODES = /\x1b\[[\d;]*m|\x1b\]8;;[^\x07]*\x07/g;
const WIDE = /[\u1100-\u115f\u2e80-\ua4cf\uac00-\ud7a3\uf900-\ufaff\ufe30-\ufe6f\uff00-\uff60\uffe0-\uffe6\u{1f300}-\u{1faff}\u{20000}-\u{3fffd}]/u;
const cells = (c: string): number => (/^[\p{M}\u200d\ufe0f]$/u.test(c) ? 0 : WIDE.test(c) ? 2 : 1);
/** How many columns it takes in the window. A name in Japanese takes two for each letter. */
export const seen = (s: string): number => [...s.replace(CODES, '')].reduce((n, c) => n + cells(c), 0);
export const fill = (s: string, to: number): string => s + ' '.repeat(Math.max(0, to - seen(s)));
/** Cuts a painted line to fit, and closes the colour that was open. */
export function clip(s: string, to: number): string {
  if (seen(s) <= to) return s;
  let out = ''; let n = 0;
  for (const part of s.split(/(\x1b\[[\d;]*m|\x1b\]8;;[^\x07]*\x07)/)) {
    if (part.startsWith('\x1b')) { out += part; continue; }
    for (const c of part) { if (n + cells(c) > to - 1) { n = Infinity; break; } out += c; n += cells(c); }
    if (n === Infinity) { out += '…'; break; }
  }
  return `${out}${/\x1b\[/.test(s) ? '\x1b[0m' : ''}${s.includes('\x1b]8') ? '\x1b]8;;\x07' : ''}`;
}
/** Words that open an address when they are pressed, in a window that can do it. The address is always one of ours. */
export const link = (l: Look, url: string, words = url): string => (l.colour && /^https?:\/\/[\x21-\x7e]+$/.test(url) ? `\x1b]8;;${url}\x07${words}\x1b]8;;\x07` : words);
export const wrap = (text: string, width: number): string[] => {
  const out = [''];
  for (const w of safe(text).split(/\s+/).filter(Boolean)) {
    const last = out[out.length - 1]!;
    if (last && seen(last) + 1 + seen(w) > width) out.push(w); else out[out.length - 1] = last ? `${last} ${w}` : w;
  }
  return out;
};
export const rule = (l: Look): string => paint(l, 'soft', '─'.repeat(l.wide));
export const logo = (l: Look): string => `${paint(l, 'bold', 'seed')}${paint(l, 'green', '●')}${paint(l, 'bold', 'vc')}`;
/** The logo on the left, and one thing on the right. */
export const head = (l: Look, right = ''): string => `${logo(l)}${right ? `${' '.repeat(Math.max(2, l.wide - 7 - seen(right)))}${paint(l, 'soft', right)}` : ''}`;

const ORDER = ['existing', 'pool', 'earlier', 'new', 'next'] as const;
const OWNS = { existing: ['founder', '█'], pool: ['pool', '▓'], earlier: ['earlier', '▒'], new: ['new', '░'], next: ['next', '·'] } as const;
/** Who owns what. With colour it is solid, and without it each holder has its own shade. `was` adds what each share used to be. */
export function owners(l: Look, p: Preview, was?: Preview): string[] {
  if (!p.holders) return [];
  const list = ORDER.flatMap((who) => p.holders!.filter((h) => h.who === who));
  const room = l.wide - (list.length - 1);
  const sizes = list.map((h) => Math.max(1, Math.round(h.share.toNumber() * room)));
  sizes[sizes.indexOf(Math.max(...sizes))]! += room - sizes.reduce((a, b) => a + b, 0);
  const mark = (who: (typeof ORDER)[number], n: number): string => paint(l, OWNS[who][0], (l.colour ? '█' : OWNS[who][1]).repeat(Math.max(1, n)));
  const bar = list.map((h, i) => mark(h.who, sizes[i]!)).join(' ');
  const label = Math.max(...list.map((h) => h.label.length));
  return [bar, bar, '', ...list.map((h) => {
    const old = was?.holders?.find((x) => x.label === h.label)?.share.short();
    return `${mark(h.who, 1)} ${h.label.padEnd(label)}  ${paint(l, 'bold', `${h.share.short()}%`.padStart(7))}${old && old !== h.share.short() ? paint(l, 'soft', `   was ${old}%`) : ''}`;
  })];
}

export function terms(l: Look, file: SeedFile, was?: Preview): string[] {
  const p = preview(file);
  return [paint(l, 'bold', p.headline), '', ...owners(l, p, was), '', ...(p.cheque ? [`${money(p.cheque.amount, file.round.currency)} buys ${p.cheque.share.short(3)}%`] : []), ...p.uncounted.flatMap((x) => wrap(x, l.wide)), ...wrap(agreement(file), l.wide).map((x) => paint(l, 'soft', x))];
}
/** The whole company, the way an investor would read it. */
export function page(l: Look, file: SeedFile): string[] {
  const left = Math.min(21, Math.floor(l.wide / 3));
  const row = (title: string, lines: string[]): string[] => lines.map((x, i) => `${paint(l, 'soft', (i ? '' : title).padEnd(left))}${x}`);
  const line = (mark: string, words: string): string[] => wrap(words, l.wide - left - 2).map((w, i) => `${i ? ' ' : mark} ${w}`);
  const goals = (file.goals ?? []).filter((g) => !g.result).slice(0, 4);
  return [
    paint(l, 'bold', safe(file.venture.name)), ...(file.venture.summary ? wrap(file.venture.summary, l.wide) : []), rule(l),
    ...pageOf(file).parts.flatMap((x) => row(x.title, x.said.length || x.waits.length
      ? [...x.said.flatMap((s) => line(paint(l, 'green', '○'), s)), ...(x.waits.length ? line(paint(l, 'soft', '◌'), `Numbers from ${x.waits.join(' and ')}, once connected`) : [])]
      : [paint(l, 'soft', '  Nothing yet')])),
    ...(goals.length ? row('What comes next', goals.flatMap((g) => line(' ', `${g.goal.replace(/\.$/, '')}, by ${dayWords(g.by)}`))) : []),
    rule(l), ...terms(l, file),
  ];
}
