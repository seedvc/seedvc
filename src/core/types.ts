export type TemplateId = 'us-post-money-safe' | 'uk-advance-subscription' | 'local-agreement';
export type Basis = 'pre-money' | 'post-money';

export interface Terms {
  valuation_cap?: number;
  valuation_basis?: Basis;
  discount?: number;
  mfn?: boolean;
  longstop_months?: number;
}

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
  outstanding?: { amount: number; valuation_cap: number; valuation_basis: 'post-money' }[];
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
