import type { TemplateId } from './types.js';

/** What a company is likely to raise in. It is only a first guess, and one word to change. */
const EURO = 'AT BE BG CY DE EE ES FI FR GR HR IE IT LT LU LV MT NL PT SI SK';
const OWN: Record<string, string> = { AE: 'AED', AU: 'AUD', BR: 'BRL', CA: 'CAD', CH: 'CHF', CZ: 'CZK', DK: 'DKK', GB: 'GBP', HK: 'HKD', IN: 'INR', JP: 'JPY', KR: 'KRW', MX: 'MXN', NO: 'NOK', NZ: 'NZD', PL: 'PLN', SE: 'SEK', SG: 'SGD', ZA: 'ZAR' };
export const currencyOf = (country: string): string => OWN[country] ?? (EURO.includes(country) ? 'EUR' : 'USD');
/** The agreement that is usual where a company is. We know two. Everywhere else, somebody local writes it. */
export const templateFor = (country: string): TemplateId => (country === 'US' ? 'us-post-money-safe' : country === 'GB' ? 'uk-advance-subscription' : 'local-agreement');

/** A valid file to start from, with the choices explained beside them. */
export function starter(template: TemplateId, name = 'Your Company', country = 'DE'): string {
  const n = JSON.stringify(name);
  if (template === 'local-agreement') return `seed: "0.1"
venture:
  name: ${n}
  country: ${country}
round:
  template: local-agreement
  currency: ${currencyOf(country)}
  target: 500000
  terms:
    valuation_cap: 5000000
    valuation_basis: pre-money    # before this round
`;
  return template === 'us-post-money-safe'
    ? `seed: "0.1"
venture:
  name: ${n}
  country: US
round:
  template: us-post-money-safe
  currency: USD
  target: 500000
  terms:
    valuation_cap: 5000000
    valuation_basis: post-money   # includes this round
`
    : `seed: "0.1"
venture:
  name: ${n}
  country: GB
round:
  template: uk-advance-subscription
  currency: GBP
  target: 250000
  terms:
    valuation_cap: 2500000
    valuation_basis: pre-money    # before this round
    longstop_months: 6            # HMRC expects 6 or less
`;
}
