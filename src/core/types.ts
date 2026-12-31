export type TemplateId = 'us-post-money-safe' | 'uk-advance-subscription' | 'local-agreement' | 'priced-round';
export type Basis = 'pre-money' | 'post-money';

export interface Terms {
  valuation_cap?: number;
  valuation_basis?: Basis;
  discount?: number;
  mfn?: boolean;
  longstop_months?: number;
  /** Percentage a year, for an agreement that is a loan. It is kept and shown. The sums never guess what becomes of it. */
  interest?: number;
  /** Only for a priced round: what the whole company is worth before this round's money. */
  pre_money_valuation?: number;
  /** Only for a priced round: options created in it for future staff, as a percentage of the company after it. */
  new_pool?: number;
}

/** An agreement somebody has signed already, that has not turned into shares. Everything that sets its price is kept, also what cannot be worked out yet. */
export interface Earlier { amount: number; valuation_cap?: number; valuation_basis?: Basis; discount?: number; mfn?: true; interest?: number }

export interface SeedFile {
  seed: '0.1';
  venture: {
    name: string;
    country: string;
    entity?: string;
    registration?: string;
    website?: string;
    summary?: string;
  };
  round: {
    template: TemplateId;
    currency: string;
    target: number;
    minimum_ticket?: number;
    terms: Terms;
  };
  outstanding?: Earlier[];
  cap_table?: { file?: string };
  facts?: ({ id: string; metric: string; from: string } | { id: string; statement: string; about?: About })[];
  goals?: Goal[];
  checks?: { id: string; when: string }[];
}

/** Something the company said it would do by a day. `result` is what happened, and nobody but the company says so. */
export interface Goal { id: string; goal: string; by: string; result?: 'met' | 'missed' | 'dropped'; on?: string; note?: string }

/** The part of the company a statement is about. `risk` is what could go wrong. */
export type About = 'team' | 'customers' | 'revenue' | 'product' | 'market' | 'risk';

/** One thing wrong with a file: where it is, what is wrong, and how to put it right. */
export interface Problem {
  path: string;
  line?: number;
  message: string;
  fix: string;
}

export type Parsed =
  | { ok: true; file: SeedFile; problems: [] }
  | { ok: false; file?: undefined; problems: Problem[] };
