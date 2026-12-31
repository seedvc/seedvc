import { createInterface } from 'node:readline/promises';
import { emitKeypressEvents } from 'node:readline';
import { type Look, clip, paint, safe, seen } from './look.js';

/** Raised when somebody presses Ctrl and C, or the input ends. */
export class Left extends Error {}
/** Raised when somebody presses Escape in the full window. They go back one step, and nothing is saved. */
export class Back extends Error {}
export interface Key { name: string; shift: boolean; ctrl: boolean; /** The letter itself, if it was one. */ typed: string }
export interface Option<T extends string> { id: T; words: string; key?: string; about?: string }
type Input = typeof process.stdin; type Output = typeof process.stdout;
const TURN = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'];

/**
 * A small screen. It has two shapes. A single command draws in place, so what was there before stays in the window.
 * `seed` by itself takes the whole window, like an editor does, and gives it back when it ends.
 * Both need a real terminal. Everything they can do also works as a plain command, for scripts and assistants.
 */
export class Screen {
  private lines = 0;
  private body: string[] = [];
  private live: string[] = [];
  private top: (wide: number) => string[] = () => [];
  private foot = '';
  /** What draws the window now. It runs again when the window changes size. */
  private again: (() => void) | undefined;
  full = false;
  /** Ends the wait for a key, when what we waited for has come. */
  private nudge: (() => void) | undefined;
  constructor(public look: Look, private readonly input: Input = process.stdin, private readonly output: Output = process.stdout) {}
  get wide(): number { return Math.min(this.output.columns || 80, 132); }
  get tall(): number { return this.output.rows || 30; }

  // ---- the whole window ----
  enter(): void {
    this.full = true;
    this.output.write('\x1b[?1049h\x1b[?25l\x1b[?2004h\x1b[2J');
    this.output.on('resize', this.sized);
  }
  /** The window goes back to how it was, with one last thing said in it. */
  leave(...lines: string[]): void {
    if (!this.full) return;
    this.full = false;
    this.output.off('resize', this.sized);
    this.output.write('\x1b[?2004l\x1b[?25h\x1b[?1049l');
    if (lines.length) this.output.write(`${lines.map((x) => (x ? `  ${x}` : '')).join('\n')}\n`);
  }
  private readonly sized = (): void => { this.look = { ...this.look, wide: Math.max(40, Math.min(this.output.columns || 80, 80) - 4) }; this.again?.(); this.show(); };
  /** Starts an empty page. `top` stays where it is while the rest changes. */
  fresh(top: (wide: number) => string[], foot = ''): void { this.body = []; this.live = []; this.top = top; this.foot = foot; this.again = undefined; if (this.full) this.show(); }
  /** What draws this page, if it should fit itself to a new size. */
  fits(again: () => void): void { this.again = again; }
  private show(): void {
    if (!this.full) return;
    const wide = this.output.columns || 80;
    const top = ['', ...this.top(this.wide - 4).map((x) => (x ? `  ${x}` : ''))];
    const foot = this.foot ? ['', `  ${paint(this.look, 'soft', this.foot)}`] : [];
    const room = Math.max(3, this.tall - top.length - foot.length);
    const all = [...this.body, ...this.live].map((x) => (x ? `  ${x}` : ''));
    // The end is where the person is, so that is what stays in sight.
    const middle = all.length > room ? all.slice(-room) : [...all, ...Array<string>(room - all.length).fill('')];
    // One write, that the window shows in one go. Nothing flickers.
    this.output.write(`\x1b[?2026h\x1b[H${[...top, ...middle, ...foot].slice(0, this.tall).map((x) => `${clip(x, wide)}\x1b[K`).join('\r\n')}\x1b[J\x1b[?2026l`);
  }

  // ---- saying and drawing ----
  say(...lines: string[]): void {
    if (this.full) { this.body.push(...this.live, ...lines); this.live = []; this.show(); return; }
    this.lines = 0;
    for (const x of lines) this.output.write(`${x ? `  ${x}` : ''}\n`);
  }
  /** Draws over what it drew last time. */
  draw(lines: string[]): void {
    if (this.full) { this.live = lines; this.show(); return; }
    const wide = this.output.columns || 80;
    const tall = Math.max(4, (this.output.rows || 40) - 1);
    // A frame taller than the window cannot be drawn over, so its middle is left to the window's own history.
    const fit = lines.length > tall ? lines.slice(-tall) : lines;
    this.output.write(`${this.lines ? `\x1b[${this.lines}A` : ''}\x1b[0J${fit.map((x) => `${x ? `  ${x}` : ''}\n`).join('')}`);
    this.lines = fit.reduce((n, x) => n + Math.max(1, Math.ceil((seen(x) + 2) / wide)), 0);
  }
  settle(): void { if (this.full) { this.body.push(...this.live); this.live = []; } this.lines = 0; }

  /** Hands over each key until `on` gives an answer. The window is always put back, whatever happens. `every` runs in between, to look for news. */
  keys<T>(on: (k: Key) => T | undefined, every?: { ms: number; run: () => void }): Promise<T> {
    const { input, output } = this;
    emitKeypressEvents(input, { escapeCodeTimeout: 60 } as never);
    return new Promise<T>((done, fail) => {
      const timer = every ? setInterval(every.run, every.ms) : undefined;
      const stop = (): void => { clearInterval(timer); this.nudge = undefined; input.off('keypress', press); input.off('end', end); input.setRawMode?.(false); input.pause(); if (!this.full) output.write('\x1b[?25h'); };
      const end = (): void => { stop(); fail(new Left()); };
      const press = (s: string | undefined, k: { name?: string; ctrl?: boolean; shift?: boolean; meta?: boolean }): void => {
        if (k.ctrl && (k.name === 'c' || k.name === 'd')) return end();
        let r: T | undefined;
        try { r = on({ name: k.name ?? s ?? '', shift: !!k.shift, ctrl: !!k.ctrl, typed: !k.ctrl && !k.meta && s && !/\p{C}/u.test(s) ? s : '' }); } catch (e) { stop(); fail(e as Error); return; }
        if (r !== undefined) { stop(); done(r); }
      };
      this.nudge = () => press(undefined, { name: '' });
      input.setRawMode?.(true);
      input.resume();
      output.write('\x1b[?25l');
      input.on('keypress', press);
      input.on('end', end);
    });
  }

  // ---- asking ----
  /** One question and one line to type. `check` gives back what to fix, and the question is asked again. */
  async ask<T>(question: string, check: (typed: string) => { ok: T } | { fix: string }, hint = '', start = ''): Promise<T> {
    const l = this.look;
    this.say('', paint(l, 'bold', question), ...(hint ? [paint(l, 'soft', hint)] : []));
    if (this.full) return this.line(check, start);
    for (;;) {
      const rl = createInterface({ input: this.input, output: this.output });
      let typed: string;
      try {
        typed = await new Promise<string>((done, fail) => { rl.once('SIGINT', () => fail(new Left())); rl.once('close', () => fail(new Left())); // Pressing Ctrl and D, or the input ending.
          rl.question(`  ${paint(l, 'green', '›')} `).then(done, fail); });
      } finally { rl.close(); }
      const r = check(typed.trim());
      if ('ok' in r) return r.ok;
      this.say(paint(l, 'orange', r.fix));
    }
  }
  /** A line to type on in the full window, with the keys that people expect. */
  private async line<T>(check: (typed: string) => { ok: T } | { fix: string }, start: string): Promise<T> {
    const l = this.look;
    const cut = new Intl.Segmenter();
    let text = [...cut.segment(start)].map((x) => x.segment); let at = text.length; let wrong = ''; let pasting = false;
    const show = (final = false): void => {
      const room = this.wide - 8;
      const rows: string[] = ['']; let n = 0;
      [...text, ...(final ? [] : [' '])].forEach((c, i) => { const w = seen(c); if (n + w > room) { rows.push(''); n = 0; } rows[rows.length - 1] += !final && i === at ? `\x1b[7m${c}\x1b[27m` : c; n += w; });
      this.draw([...rows.map((x, i) => `${i ? ' ' : paint(l, 'green', '›')} ${x}`), ...(wrong && !final ? [paint(l, 'orange', wrong)] : [])]);
    };
    show();
    const r = await this.keys<{ ok: T }>((k) => {
      if (k.name === 'paste-start') { pasting = true; return undefined; }
      if (k.name === 'paste-end') { pasting = false; show(); return undefined; }
      if (k.name === 'escape') throw new Back();
      if ((k.name === 'return' || k.name === 'enter') && !pasting) { const got = check(text.join('').trim()); if ('ok' in got) return got; wrong = got.fix; show(); return undefined; }
      const word = (): number => { let i = at; while (i > 0 && text[i - 1] === ' ') i--; while (i > 0 && text[i - 1] !== ' ') i--; return i; };
      if (k.name === 'left') at = Math.max(0, at - 1);
      else if (k.name === 'right') at = Math.min(text.length, at + 1);
      else if (k.name === 'home' || (k.ctrl && k.name === 'a')) at = 0;
      else if (k.name === 'end' || (k.ctrl && k.name === 'e')) at = text.length;
      else if (k.ctrl && k.name === 'u') { text.splice(0, at); at = 0; }
      else if (k.ctrl && k.name === 'w') { const i = word(); text.splice(i, at - i); at = i; }
      else if (k.name === 'backspace') { if (at) text.splice(--at, 1); }
      else if (k.name === 'delete') text.splice(at, 1);
      else { const c = k.typed || (pasting && /^(return|enter|tab)$/.test(k.name) ? ' ' : ''); if (!c) return undefined; const before = [...cut.segment(text.slice(0, at).join('') + c)].map((x) => x.segment); text = [...before, ...text.slice(at)]; at = before.length; }
      wrong = '';
      if (!pasting) show();
      return undefined;
    });
    show(true);
    this.settle();
    return r.ok;
  }
  /** Arrows and Enter, or the letter or number in front. */
  async choose<T extends string>(question: string, options: Option<T>[], at = 0): Promise<T> {
    const l = this.look;
    this.say('');
    const show = (final = false): void => this.draw(final && this.full ? [`${paint(l, 'bold', question)}  ${options[at]!.words}`] : [...(question ? [paint(l, 'bold', question)] : []), ...options.flatMap((o, i) => {
      const mark = i === at ? paint(l, 'green', '›') : ' ';
      const k = o.key ?? String(i + 1);
      return [`${mark} ${paint(l, i === at ? 'green' : 'soft', k)}  ${i === at ? paint(l, 'bold', o.words) : o.words}`, ...(o.about && (this.full ? i === at : true) ? [`     ${paint(l, 'soft', o.about)}`] : [])];
    }), ...(final ? [] : ['', paint(l, 'soft', 'Arrows and Enter, or press the letter or number')])]);
    show();
    const pick = await this.keys((k) => {
      if (k.name === 'up' || k.name === 'down' || k.name === 'tab') { at = (at + (k.name === 'up' || (k.name === 'tab' && k.shift) ? options.length - 1 : 1)) % options.length; show(); return undefined; }
      if (k.name === 'return' || k.name === 'enter') return options[at]!.id;
      if (k.name === 'escape' && this.full) throw new Back();
      const n = options.findIndex((o, i) => (o.key ?? String(i + 1)) === k.name.toLowerCase());
      if (n >= 0) { at = n; return options[n]!.id; }
      return undefined;
    });
    show(true);
    this.settle();
    return pick;
  }
  /** Several at once. Used only where somebody really does want more than one. */
  async many<T extends string>(question: string, options: (Option<T> & { on?: boolean })[], done: (n: number) => string): Promise<T[]> {
    const l = this.look;
    const on = new Set(options.filter((o) => o.on).map((o) => o.id));
    let at = 0;
    this.say('');
    const show = (final = false): void => this.draw(final ? [`${paint(l, 'bold', question)}  ${options.filter((o) => on.has(o.id)).map((o) => o.words).join(', ') || 'None'}`] : [paint(l, 'bold', question), ...options.map((o, i) => {
      const box = on.has(o.id) ? paint(l, 'green', '[x]') : paint(l, 'soft', '[ ]');
      return `${i === at ? paint(l, 'green', '›') : ' '} ${box} ${i === at ? paint(l, 'bold', o.words) : o.words}${o.about ? `  ${paint(l, 'soft', o.about)}` : ''}`;
    }), '', paint(l, 'soft', `Space ticks one, A ticks all. Enter: ${done(on.size)}`)]);
    show();
    await this.keys((k) => {
      if (k.name === 'return' || k.name === 'enter') return true;
      if (k.name === 'escape' || k.name === 'q') { if (this.full) throw new Back(); on.clear(); return true; }
      if (k.name === 'up') at = (at + options.length - 1) % options.length;
      if (k.name === 'down' || k.name === 'tab') at = (at + 1) % options.length;
      const id = options[at]!.id;
      if (k.name === 'space' && !on.delete(id)) on.add(id);
      if (k.name === 'a') { if (on.size === options.length) on.clear(); else options.forEach((o) => on.add(o.id)); }
      show();
      return undefined;
    });
    show(true);
    this.settle();
    return options.filter((o) => on.has(o.id)).map((o) => o.id);
  }
  /** Something longer than the window. Arrows, space, and Escape to go back. */
  async read(make: (l: Look) => string[], more: Record<string, string> = {}): Promise<string> {
    let from = 0;
    const page = (): number => Math.max(3, this.tall - this.top(this.wide - 4).length - 1 - (this.foot ? 2 : 0));
    const show = (): number => { const all = make(this.look); const last = Math.max(0, all.length - page()); from = Math.max(0, Math.min(from, last)); this.draw(all.slice(from, from + page())); return last; };
    this.fits(() => { show(); });
    let last = show();
    return this.keys((k) => {
      if (k.name === 'escape' || k.name === 'q' || k.name === 'left') return 'back';
      if (more[k.name]) return more[k.name];
      const step = ({ up: -1, down: 1, k: -1, j: 1, pageup: 1 - page(), pagedown: page() - 1, space: page() - 1, home: -1e6, end: 1e6 } as Record<string, number>)[k.name];
      if (step) { from += step; last = show(); }
      return undefined;
    }).then((x) => { void last; return x; });
  }
  /** Something that takes a moment. It says what, and it stops as soon as the answer is there. */
  async busy<T>(words: string, work: Promise<T>): Promise<T> {
    const l = this.look;
    let n = 0;
    const show = (): void => this.draw([`${paint(l, 'green', TURN[n++ % TURN.length]!)} ${words}`]);
    show();
    const timer = setInterval(show, 90);
    try { return await work; } finally { clearInterval(timer); this.draw([]); }
  }
  /** The same, for something that waits for a person somewhere else. Escape gives up. */
  async waiting<T>(words: string, work: Promise<T>, giveUp: () => void): Promise<T> {
    let over = false;
    const end = work.finally(() => { over = true; });
    end.catch(() => undefined);
    const l = this.look; let n = 0;
    const show = (): void => this.draw(['', `${paint(l, 'green', TURN[n++ % TURN.length]!)} ${words}`]);
    show();
    try { await this.keys<true>((k) => { if (k.name === 'escape') { giveUp(); throw new Back(); } return over || undefined; }, { ms: 90, run: () => { show(); if (over) this.nudge?.(); } }); } finally { this.draw([]); }
    return end;
  }
}
/** What somebody typed, on one line. */
export const quoted = (s: string): string => safe(s).replace(/\s+/g, ' ').trim();
