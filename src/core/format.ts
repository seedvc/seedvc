const SYMBOL: Record<string, string> = { USD: '$', GBP: '£', EUR: '€' };

export function money(amount: number, currency: string): string {
  const digits = String(amount).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const symbol = SYMBOL[currency];
  return symbol ? symbol + digits : `${digits} ${currency}`;
}

/** £4 million, $5.5 million, £250,000. */
export function moneyShort(amount: number, currency: string): string {
  for (const [size, word] of [[1_000_000_000, 'billion'], [1_000_000, 'million']] as const) {
    if (amount >= size && (amount * 100) % size === 0) {
      const symbol = SYMBOL[currency];
      const n = `${amount / size} ${word}`;
      return symbol ? symbol + n : `${n} ${currency}`;
    }
  }
  return money(amount, currency);
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/** "2027-03-31" as people write it: 31st March 2027. */
export function dayWords(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number) as [number, number, number];
  return `${d}${d > 3 && d < 21 ? 'th' : ['th', 'st', 'nd', 'rd'][d % 10] ?? 'th'} ${MONTHS[m - 1]} ${y}`;
}

const LADDER: number[] = [];
for (let p = 10_000; p < 100_000_000; p *= 10) for (const m of [1, 1.25, 1.5, 1.75, 2, 2.5, 3, 3.5, 4, 5, 6, 7, 8, 9]) LADDER.push(p * m);
/** The amounts people would say out loud between two figures, and the one in the file. Sliders and arrow keys move through these. */
export const amounts = (from: number, to: number, own: number): number[] => [...new Set([...LADDER.filter((n) => n >= from && n <= to), own])].sort((a, b) => a - b);
