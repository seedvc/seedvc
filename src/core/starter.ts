import { scaleOf } from './format.js';
import type { TemplateId } from './types.js';

/** What a company is likely to raise in. It is only a first guess, and one word to change. */
const EURO = 'AD AT BE BG CY DE EE ES FI FR GR HR IE IT LT LU LV MC ME MT NL PT SI SK SM VA XK';
const OWN: Record<string, string> = { AE: 'AED', AU: 'AUD', BR: 'BRL', CA: 'CAD', CH: 'CHF', CN: 'CNY', CZ: 'CZK', DK: 'DKK', GB: 'GBP', GG: 'GBP', HK: 'HKD', HU: 'HUF', IM: 'GBP', IN: 'INR', IS: 'ISK', JE: 'GBP', JP: 'JPY', KR: 'KRW', LI: 'CHF', MX: 'MXN', MY: 'MYR', NO: 'NOK', NZ: 'NZD', PL: 'PLN', SA: 'SAR', SE: 'SEK', SG: 'SGD', TH: 'THB', TW: 'TWD', ZA: 'ZAR' };
export const currencyOf = (country: string): string => OWN[country] ?? (EURO.includes(country) ? 'EUR' : 'USD');
/** The agreement that is usual where a company is. We know two. Everywhere else, somebody local writes it. */
export const templateFor = (country: string): TemplateId => (country === 'US' ? 'us-post-money-safe' : country === 'GB' ? 'uk-advance-subscription' : 'local-agreement');

/** A valid file to start from, with the choices explained beside them. */
export function starter(template: TemplateId, name = 'Your Company', country = template === 'priced-round' ? 'US' : 'DE'): string {
  const n = JSON.stringify(name);
  const scale = scaleOf(currencyOf(country));
  if (template === 'priced-round') return `seed: "0.1"
venture:
  name: ${n}
  country: ${country}
round:
  template: priced-round
  currency: ${currencyOf(country)}
  target: ${2_000_000 * scale}
  terms:
    pre_money_valuation: ${8_000_000 * scale}  # the whole company, before this money
    new_pool: 10                  # new options for staff, in percent of the company after the round
`;
  if (template === 'local-agreement') return `seed: "0.1"
venture:
  name: ${n}
  country: ${country}
round:
  template: local-agreement
  currency: ${currencyOf(country)}
  target: ${500_000 * scale}
  terms:
    valuation_cap: ${5_000_000 * scale}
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
