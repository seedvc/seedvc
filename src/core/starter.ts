import type { TemplateId } from './types.js';

/** A valid file to start from, with the choices explained beside them. */
export function starter(template: TemplateId, name = 'Your Company'): string {
  const n = JSON.stringify(name);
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
