/** How a currency is written before a number. The plain dollar is the American one, and the plain ¥ is Japan's. Anything else is written with its three letters, after the number. */
export const SYMBOL: Record<string, string> = { USD: '$', GBP: '£', EUR: '€', AUD: 'A$', BRL: 'R$', CAD: 'C$', CNY: 'CN¥', HKD: 'HK$', INR: '₹', JPY: '¥', KRW: '₩', MXN: 'MX$', NZD: 'NZ$', SGD: 'S$', TWD: 'NT$' };
/** Roughly how many of a currency make one dollar, as a round number. It only chooses where a slider starts and which cheque an example uses, and nothing is ever converted with it. */
const PLENTY: [number, string][] = [
  [5, 'AED BGN BRL FJD GEL ILS MYR PEN PLN QAR RON SAR TND'], [10, 'BOB BWP CNY CZK DKK GHS GTQ HKD MAD MDL MXN NAD NOK SCR SEK SVC TTD UAH ZAR ZMW'], [50, 'AFN EGP HNL MKD MUR NIO PHP THB TRY TWD UYU'],
  [100, 'ALL AOA BDT BTN DOP DZD ETB GMD HTG HUF INR ISK JMD JPY KES KGS LKR MZN NPR PKR RSD RUB'], [500, 'AMD CRC KZT XAF XOF'], [1000, 'ARS CLP IQD KRW MWK NGN RWF YER'], [5000, 'COP KHR MGA MMK PYG TZS UGX'], [10000, 'GNF IDR LAK LBP UZS VND'],
];
export const scaleOf = (currency: string): number => PLENTY.find(([, list]) => list.split(' ').includes(currency))?.[0] ?? 1;
/** The cheque an example uses: 10,000 dollars, 1,000,000 yen. It is always a one with noughts after it. */
export const chequeOf = (currency: string): number => 10_000 * 10 ** Math.floor(Math.log10(scaleOf(currency)));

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
for (let p = 10_000; p < 1_000_000_000_000; p *= 10) for (const m of [1, 1.25, 1.5, 1.75, 2, 2.5, 3, 3.5, 4, 5, 6, 7, 8, 9]) LADDER.push(p * m);
/** The amounts people would say out loud between two figures, and the one in the file, if there is one. Sliders and arrow keys move through these. */
export const amounts = (from: number, to: number, own = from): number[] => [...new Set([...LADDER.filter((n) => n >= from && n <= to), own])].sort((a, b) => a - b);
