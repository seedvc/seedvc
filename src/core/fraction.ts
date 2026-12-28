/** Exact fractions, so ownership never picks up rounding errors on the way to the page. */
export class Fraction {
  readonly n: bigint;
  readonly d: bigint;

  constructor(n: bigint | number, d: bigint | number = 1n) {
    let a = BigInt(n);
    let b = BigInt(d);
    if (b === 0n) throw new RangeError('A fraction cannot be divided by zero.');
    if (b < 0n) { a = -a; b = -b; }
    let x = a < 0n ? -a : a;
    let y = b;
    while (y) [x, y] = [y, x % y];
    const g = x || 1n;
    this.n = a / g;
    this.d = b / g;
  }

  static readonly zero = new Fraction(0n);
  static readonly one = new Fraction(1n);

  /** Reads a decimal such as 12.5 exactly, without going through binary floating point. */
  static decimal(value: number | string): Fraction {
    const m = /^(-?)(\d+)(?:\.(\d+))?$/.exec(String(value));
    if (!m) throw new RangeError(`Not a plain decimal: ${value}`);
    const places = m[3] ?? '';
    const n = BigInt((m[2] ?? '0') + places) * (m[1] ? -1n : 1n);
    return new Fraction(n, 10n ** BigInt(places.length));
  }

  add(o: Fraction): Fraction { return new Fraction(this.n * o.d + o.n * this.d, this.d * o.d); }
  sub(o: Fraction): Fraction { return new Fraction(this.n * o.d - o.n * this.d, this.d * o.d); }
  mul(o: Fraction): Fraction { return new Fraction(this.n * o.n, this.d * o.d); }
  div(o: Fraction): Fraction { return new Fraction(this.n * o.d, this.d * o.n); }
  cmp(o: Fraction): number { const x = this.n * o.d - o.n * this.d; return x < 0n ? -1 : x > 0n ? 1 : 0; }
  max(o: Fraction): Fraction { return this.cmp(o) >= 0 ? this : o; }

  /** Rounds half away from zero. percent(2) of 1/3 is "33.33". */
  percent(places = 2): string {
    const scale = 10n ** BigInt(places);
    const neg = this.n < 0n;
    const n = (neg ? -this.n : this.n) * 100n * scale;
    const q = (n * 2n + this.d) / (this.d * 2n);
    const whole = q / scale;
    const rest = (q % scale).toString().padStart(places, '0');
    return `${neg && q ? '-' : ''}${whole}${places ? '.' + rest : ''}`;
  }

  /** The way a person would write it: 10 and not 10.00, but still 33.33. */
  short(places = 2): string { const p = this.percent(places); return p.includes('.') ? p.replace(/\.?0+$/, '') : p; }

  /** Only for drawing bars. Never feed this back into a calculation. */
  toNumber(): number { return Number((this.n * 1_000_000_000n) / this.d) / 1e9; }
}
