import { createInterface } from 'node:readline/promises';
import { emitKeypressEvents } from 'node:readline';
import { type Look, paint, seen } from './look.js';

/** Raised when somebody presses Ctrl and C, or the input ends. */
export class Left extends Error {}
export interface Key { name: string; shift: boolean }

/**
 * A small screen that redraws itself in place, so what was there before stays in the window.
 * It needs a real terminal. Everything it can do also works as a plain command, for scripts and assistants.
 */
export class Screen {
  private lines = 0;
  constructor(readonly look: Look, private readonly input = process.stdin, private readonly output = process.stdout) {}
  say(...lines: string[]): void { this.lines = 0; for (const x of lines) this.output.write(`${x ? `  ${x}` : ''}\n`); }
  /** Draws over what it drew last time. */
  draw(lines: string[]): void {
    const wide = this.output.columns || 80;
    const tall = Math.max(4, (this.output.rows || 40) - 1);
    // A frame taller than the window cannot be drawn over, so its middle is left to the window's own history.
    const fit = lines.length > tall ? lines.slice(-tall) : lines;
    this.output.write(`${this.lines ? `\x1b[${this.lines}A` : ''}\x1b[0J${fit.map((x) => `${x ? `  ${x}` : ''}\n`).join('')}`);
    this.lines = fit.reduce((n, x) => n + Math.max(1, Math.ceil((seen(x) + 2) / wide)), 0);
  }
  settle(): void { this.lines = 0; }
  /** Hands over each key until `on` gives an answer. The window is always put back, whatever happens. */
  keys<T>(on: (k: Key) => T | undefined): Promise<T> {
    const { input, output } = this;
    emitKeypressEvents(input);
    return new Promise<T>((done, fail) => {
      const stop = (): void => { input.off('keypress', press); input.off('end', end); input.setRawMode?.(false); input.pause(); output.write('\x1b[?25h'); };
      const end = (): void => { stop(); fail(new Left()); };
      const press = (s: string | undefined, k: { name?: string; ctrl?: boolean; shift?: boolean }): void => {
        if (k.ctrl && (k.name === 'c' || k.name === 'd')) return end();
        let r: T | undefined;
        try { r = on({ name: k.name ?? s ?? '', shift: !!k.shift }); } catch (e) { stop(); fail(e as Error); return; }
        if (r !== undefined) { stop(); done(r); }
      };
      input.setRawMode?.(true);
      input.resume();
      output.write('\x1b[?25l');
      input.on('keypress', press);
      input.on('end', end);
    });
  }
  /** One question and one line to type. `check` gives back what to fix, and the question is asked again. */
  async ask<T>(question: string, check: (typed: string) => { ok: T } | { fix: string }, hint = ''): Promise<T> {
    const l = this.look;
    this.say('', paint(l, 'bold', question), ...(hint ? [paint(l, 'soft', hint)] : []));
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
  /** Arrows and Enter, or the letter or number in front. */
  async choose<T extends string>(question: string, options: { id: T; words: string; key?: string }[], at = 0): Promise<T> {
    const l = this.look;
    this.say('');
    const show = (final = false): void => this.draw([...(question ? [paint(l, 'bold', question)] : []), ...options.map((o, i) => {
      const mark = i === at ? paint(l, 'green', '›') : ' ';
      const k = o.key ?? String(i + 1);
      return `${mark} ${paint(l, i === at ? 'green' : 'soft', k)}  ${i === at ? paint(l, 'bold', o.words) : o.words}`;
    }), ...(final ? [] : ['', paint(l, 'soft', 'Arrows and Enter, or press the letter or number')])]);
    show();
    const pick = await this.keys((k) => {
      if (k.name === 'up' || k.name === 'down') { at = (at + (k.name === 'up' ? options.length - 1 : 1)) % options.length; show(); return undefined; }
      if (k.name === 'return' || k.name === 'enter') return options[at]!.id;
      const n = options.findIndex((o, i) => (o.key ?? String(i + 1)) === k.name.toLowerCase());
      if (n >= 0) { at = n; return options[n]!.id; }
      return undefined;
    });
    show(true);
    this.settle();
    return pick;
  }
}
