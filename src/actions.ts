import { CHECKED, COUNTRIES, type EndRole, JOBS, LOOSE, NOT_LISTED, type NextRound, type Preview, type Problem, type SeedFile, ROLES, TERMS_ASKED, agreement, compare, countryOf, diff, drawPage, inCountry, looseEnds, money, pageOf, parse, parseDraft, preview, readSays, starter, templateFor, toLink, whereWords } from './core/index.js';

/** Everything seed.vc can do is defined once, here. The command line and the agent server are both built from this list. */
export interface Action {
  name: string;
  title: string;
  description: string;
  input: Record<string, unknown>;
  run: (input: Record<string, unknown>) => Outcome;
}
export interface Outcome { ok: boolean; text: string; data: Record<string, unknown> }

const yaml = (description: string) => ({ type: 'string', maxLength: 65_536, description });
const amount = (description: string) => ({ type: 'integer', minimum: 1, maximum: 1_000_000_000_000, description });
const schema = (properties: Record<string, unknown>, required: string[]) => ({ type: 'object', additionalProperties: false, properties, required });

export const problemsText = (problems: Problem[]): string =>
  problems.map((p) => `${p.line ? `Line ${p.line}. ` : ''}${p.message} ${p.fix}`).join('\n');

const invalid = (problems: Problem[], which = 'The file'): Outcome => ({
  ok: false,
  text: `${which} has ${problems.length === 1 ? 'one problem' : `${problems.length} problems`}.\n${problemsText(problems)}`,
  data: { valid: false, problems },
});

export function previewData(file: SeedFile, p: Preview): Record<string, unknown> {
  return {
    valid: true,
    company: file.venture.name,
    round: p.headline,
    ownership: p.holders?.map((h) => ({ who: h.who, label: h.label, percent: h.share.percent() })) ?? null,
    ten_thousand_buys_percent: p.tenThousand?.percent(3) ?? null,
    example_cheque: p.cheque ? { amount: p.cheque.amount, currency: file.round.currency, buys_percent: p.cheque.share.percent(3) } : null,
    notes: p.notes,
    not_counted: p.uncounted,
  };
}

/** The page as data: what each part says, and the questions that would fill the empty ones. */
export const pageData = (file: SeedFile, terms = true): Record<string, unknown> => {
  const { parts, missing } = pageOf(file);
  return { summary: file.venture.summary ?? null, agreement: terms ? agreement(file) : null, parts: parts.map(({ title, about, said, waits }) => ({ title, ...(about ? { about } : {}), lines: [...said.map((untrusted_text) => ({ state: 'claimed', untrusted_text })), ...waits.map((source) => ({ state: 'missing', words: `Numbers from ${source}, once connected` }))] })), missing: terms ? missing : [TERMS_ASKED, ...missing] };
};
export const sides = (a: SeedFile, b: SeedFile): Record<string, unknown> => ({ before: previewData(a, preview(a)).ownership ?? [], after: previewData(b, preview(b)).ownership ?? [] });

export const actions: Action[] = [
  {
    name: 'seed_terms',
    title: 'Work out what a raise sells',
    description: 'The quickest way to answer "what would we give up?". Give the amount to raise and either the valuation cap, or the pre-money valuation if investors get shares now at a set price (a priced round), and it returns who owns what, exactly, with a seed.yaml to keep. Use only figures the person gave you. For earlier agreements, a discount or a later round, edit that file and use seed_preview.',
    input: schema({
      country: { type: 'string', pattern: '^[A-Z]{2}$', maxLength: 2, description: 'Where the company is, in two letters. US uses a post-money SAFE in dollars. GB uses an advance subscription with a pre-money cap in pounds. Anywhere else, a lawyer there writes the agreement, so ask if the cap counts the new money and give valuation_basis.' },
      raise: amount('How much the company is raising, as a whole number.'),
      valuation_cap: amount('The valuation cap, as a whole number. Leave it out for a priced round.'),
      pre_money_valuation: amount('Only for a priced round, where new shares are sold now: what the whole company is worth before this money. If the person said "valuation", ask if it is a cap or a set price, and if it counts the new money.'),
      new_pool: { type: 'number', minimum: 0, maximum: 99, description: 'Only for a priced round: new options for staff created in it, as a percentage of the company after the round. Leave out options that were set aside before.' },
      valuation_basis: { type: 'string', enum: ['pre-money', 'post-money'], description: 'Only with a cap, for a company outside the US and the UK, where it is needed.' },
      currency: { type: 'string', pattern: '^[A-Z]{3}$', maxLength: 3, description: 'Only for a company outside the US and the UK, if it is not the usual one there. Also for a priced round anywhere.' },
      company: { type: 'string', maxLength: 160, description: 'Company name, if you know it.' },
    }, ['country', 'raise']),
    run: (i) => {
      const country = String(i.country);
      if (!/^[A-Z]{2}$/.test(country)) return { ok: false, text: 'country should be two capital letters, such as US, GB or DE.', data: {} };
      const now = i.pre_money_valuation !== undefined;
      if (now === (i.valuation_cap !== undefined)) return { ok: false, text: 'Give one price: valuation_cap if the money turns into shares later, or pre_money_valuation if investors get new shares now. If you do not know which, ask.', data: {} };
      if (!now && i.new_pool) return { ok: false, text: 'new_pool is only for a priced round. For a cap, use seed_preview with next_pool to see a later round.', data: {} };
      const local = !now && templateFor(country) === 'local-agreement';
      if (local && !i.valuation_basis) return { ok: false, text: 'Ask if the cap is before this round\u2019s money (pre-money) or counts it (post-money), and give valuation_basis. It changes how much is sold.', data: {} };
      const money_ = (now || local) && /^[A-Z]{3}$/.test(String(i.currency));
      const text = starter(now ? 'priced-round' : templateFor(country), (i.company as string) || undefined, country)
        .replace(/^( *valuation_basis: )pre-money.*$/m, (line, key: string) => (local ? `${key}${i.valuation_basis as string}` : line)).replace(/^( *currency: )\w+/m, (line, key: string) => (money_ ? `${key}${i.currency as string}` : line))
        .replace(/^( *target: )\d+/m, `$1${i.raise as number}`).replace(/^( *(?:valuation_cap|pre_money_valuation): )\d+/m, `$1${(i.valuation_cap ?? i.pre_money_valuation) as number}`)
        .replace(/^ *new_pool: \d+(.*)\n/m, (_, words: string) => (i.new_pool ? `    new_pool: ${i.new_pool as number}${words}\n` : ''));
      const r = parse(text);
      if (!r.ok) return invalid(r.problems, 'That');
      const p = preview(r.file);
      const there = countryOf(country);
      const usual = there?.list.find((x) => x.job === 'agreement');
      const out = previewData(r.file, p);
      return { ok: true, text: [`${p.headline}.`, ...(p.holders ?? []).map((h) => `${h.label}: ${h.share.percent()}%`), ...(p.cheque ? [`${money(p.cheque.amount, r.file.round.currency)} buys ${p.cheque.share.percent(3)}%`] : []), ...p.notes, ...(local && there && usual ? [`For the usual agreement ${inCountry(there)}, read ${usual.by}: ${usual.url}`] : [])].join('\n'), data: { ...out, yaml: text } };
    },
  },
  {
    name: 'seed_template',
    title: 'Start a seed file',
    description: 'Returns a valid seed.yaml to start from. Use us-post-money-safe for a Delaware company, uk-advance-subscription for a UK company and local-agreement anywhere else. Use priced-round in any country when investors get new shares now at a set price. The amounts are placeholders: replace them with what the person tells you, and never invent terms.',
    input: schema({
      template: { type: 'string', enum: ['us-post-money-safe', 'uk-advance-subscription', 'local-agreement', 'priced-round'] },
      company: { type: 'string', maxLength: 160, description: 'Company name.' },
      country: { type: 'string', pattern: '^[A-Z]{2}$', maxLength: 2, description: 'Only for local-agreement and priced-round: where the company is, in two capital letters. It sets the usual currency, and placeholders that make sense in it.' },
    }, ['template']),
    run: (i) => {
      const text = starter(i.template as SeedFile['round']['template'], (i.company as string) || undefined, /^[A-Z]{2}$/.test(String(i.country)) ? String(i.country) : undefined);
      return { ok: true, text, data: { yaml: text } };
    },
  },
  {
    name: 'seed_validate',
    title: 'Check a seed file',
    description: 'Checks a seed.yaml file and explains every problem with its line number and how to fix it. Run this after every edit.',
    input: schema({ yaml: yaml('The whole text of the seed.yaml file.') }, ['yaml']),
    run: (i) => {
      const r = parse(i.yaml as string);
      // A company can be drafted before its terms are chosen, so that is not a mistake.
      const d = r.ok ? undefined : parseDraft(i.yaml as string);
      if (d?.ok) return { ok: true, text: `${d.file.venture.name}: the draft is fine so far. The terms are not set yet, so it cannot be published. Leave them out until the founder has chosen them.`, data: { valid: false, draft: true, problems: [] } };
      return r.ok ? { ok: true, text: `${r.file.venture.name}: the file is valid.`, data: { valid: true, problems: [] } } : invalid(r.problems);
    },
  },
  {
    name: 'seed_preview',
    title: 'See who owns what',
    description: 'Works out ownership from a seed.yaml file, exactly. Give next_valuation and next_raise to see what is left after a later priced round. Always pass on the notes, because they state the assumptions. This is arithmetic, not legal or investment advice.',
    input: schema({
      yaml: yaml('The whole text of the seed.yaml file.'),
      next_valuation: amount('Valuation of the next priced round, before its money goes in.'),
      next_raise: amount('How much the next priced round raises.'),
      next_pool: { type: 'integer', minimum: 0, maximum: 50, description: 'New option pool, as a percentage of the company after the next round.' },
    }, ['yaml']),
    run: (i) => {
      const r = parse(i.yaml as string);
      if (!r.ok) return invalid(r.problems);
      if ((i.next_valuation === undefined) !== (i.next_raise === undefined)) {
        return { ok: false, text: 'A next round needs both next_valuation and next_raise.', data: { valid: true, problems: [] } };
      }
      const next: NextRound | undefined = i.next_valuation === undefined ? undefined
        : { valuation: i.next_valuation as number, raise: i.next_raise as number, pool: (i.next_pool as number | undefined) ?? 0 };
      const p = preview(r.file, next);
      const lines = [`${r.file.venture.name}. ${p.headline}.`];
      if (p.holders) {
        lines.push(...p.holders.map((h) => `${h.label}: ${h.share.percent()}%`));
        lines.push(`${money(p.cheque!.amount, r.file.round.currency)} buys ${p.cheque!.share.percent(3)}%`);
      }
      lines.push(...p.notes);
      return { ok: true, text: lines.join('\n'), data: previewData(r.file, p) };
    },
  },
  {
    name: 'seed_compare',
    title: 'Compare two versions',
    description: 'Compares two versions of a seed.yaml file in plain English and says what the change does to ownership.',
    input: schema({ before: yaml('The earlier version.'), after: yaml('The later version.') }, ['before', 'after']),
    run: (i) => {
      const a = parse(i.before as string);
      if (!a.ok) return invalid(a.problems, 'The earlier version');
      const b = parse(i.after as string);
      if (!b.ok) return invalid(b.problems, 'The later version');
      const d = diff(a.file, b.file);
      return { ok: true, text: d.changes.length ? [...d.changes.map((c) => c.sentence), ...d.effects].join('\n') : 'Nothing changed.', data: { ...d, shares: sides(a.file, b.file) } };
    },
  },
  {
    name: 'seed_page',
    title: 'See the page so far',
    description: 'Draws the page a founder would keep on seed.vc, from a seed.yaml file: what each part of the company says, which parts are still empty, and who owns what. The round can be left out at first, to show the company before the terms. Once they are in, it also returns a link the founder can open to check the page and keep it as a private draft. The file travels inside the link, so give it only to the founder. Nothing is published or sent.',
    input: schema({ yaml: yaml('The whole text of the seed.yaml file.') }, ['yaml']),
    run: (i) => {
      const r = parseDraft(i.yaml as string);
      if (!r.ok) return invalid(r.problems);
      const page = pageData(r.file, r.terms);
      const missing = page.missing as { title: string; ask: string }[];
      let url: string | undefined;
      // A link with terms nobody chose would look like a decision, so there is none until they are set.
      if (r.terms) try { url = toLink(r.file, 'https://seed.vc/keep'); } catch { /* Too long for a link. The page is still worth seeing. */ }
      return { ok: true, text: [drawPage(r.file, r.terms), '', ...(missing.length ? ['Still empty:', ...missing.map((m) => `- ${m.title}: ${m.ask}`), ''] : []), url ? `The founder can check it and keep it here: ${url}` : r.terms ? 'The file is too long for a link. The founder can paste it at https://seed.vc/keep' : 'Add the terms to get a link the founder can open.'].join('\n'), data: { ...(r.terms ? previewData(r.file, preview(r.file)) : { valid: true, company: r.file.venture.name, round: null, ownership: null }), page, ...(url ? { url } : {}) } };
    },
  },
  {
    name: 'seed_loose_ends',
    title: 'Find the loose ends in who owns what',
    description: 'Goes through the people who might own part of a company, be owed something by it, or have built something it uses, and says what is still open: a promise nobody wrote down, work that was never signed over, money owed. It only works out what it is given. It keeps nothing, writes to nobody, gives no score and is not legal advice. Ask the founder about each kind of person first: founders, employees, contractors, advisers, earlier investors and people who left.',
    input: schema({ people: { type: 'string', maxLength: 32_768, description: `A JSON list, up to 40 people. Each has name, role (${Object.keys(ROLES).join(', ')}) and has (shares, options, promise, money, nothing, or unsure if the founder does not know). "money" is a SAFE or a loan that turns into shares. A loan that is simply paid back goes in owed, as a whole number, with has "nothing". Add what the founder told you: size ("2%" or a number of shares), amount and cap for money in, written (yes, no or unsure: is it signed?), made (true if they made something the company uses) with over (yes, no or unsure: is it signed over to the company?), owed (what the company owes them) and rights (a list: invest, terms, news, seat). If the person has said something themselves, put the same fields under they_say. Never fill in what nobody told you.` }, currency: { type: 'string', pattern: '^[A-Z]{3}$', maxLength: 3, description: 'Such as USD, GBP or EUR.' } }, ['people']),
    run: (i) => {
      const currency = /^[A-Z]{3}$/.test(String(i.currency ?? '')) ? String(i.currency) : 'USD';
      let list: unknown;
      try { list = JSON.parse(i.people as string); } catch { return { ok: false, text: 'people should be a JSON list, such as [{"name":"Tom","role":"employee","has":"options","size":"2%","written":"no"}].', data: {} }; }
      if (!Array.isArray(list) || !list.length || list.length > 40) return { ok: false, text: 'people should be a list of 1 to 40 people.', data: {} };
      const out: { name: string; role: string; loose: string[]; different: { what: string; company: string; person: string }[] }[] = [];
      const wrong: string[] = [];
      for (const [n, x] of (list as Record<string, unknown>[]).entries()) {
        const name = String(x?.name ?? '').trim().slice(0, 120) || `Person ${n + 1}`;
        if (!Object.hasOwn(ROLES, String(x?.role))) { wrong.push(`${name}: role should be one of ${Object.keys(ROLES).join(', ')}.`); continue; }
        const ours = readSays(x, true);
        if (!ours.ok) { wrong.push(`${name}: ${ours.wrong}`); continue; }
        const said = x.they_say === undefined ? undefined : readSays(x.they_say as Record<string, unknown>);
        if (said && !said.ok) { wrong.push(`${name}, in they_say: ${said.wrong}`); continue; }
        const theirs = said?.ok ? said.says : undefined;
        out.push({ name, role: ROLES[x.role as EndRole], loose: looseEnds(ours.says, theirs, currency).map((l) => LOOSE[l].team), different: theirs ? compare(ours.says, theirs, currency).filter((r) => !r.same).map((r) => ({ what: r.what, company: r.ours, person: r.theirs })) : [] });
      }
      if (wrong.length) return { ok: false, text: wrong.join('\n'), data: {} };
      const open = out.reduce((n, p) => n + p.loose.length, 0);
      return { ok: true, text: [open ? `${open} loose ${open === 1 ? 'end' : 'ends'} with ${out.filter((p) => p.loose.length).length} of ${out.length} people.` : `No loose ends in what you gave, for ${out.length} ${out.length === 1 ? 'person' : 'people'}.`,
        ...out.flatMap((p) => [`${p.name}, ${p.role.toLowerCase()}: ${p.loose.length ? p.loose.join('. ') : 'nothing open'}.`, ...p.different.map((d) => `  ${d.what}: the company says ${d.company}, they say ${d.person}`)]),
        'This is the founder\u2019s side unless they_say was given. On seed.vc each person can be asked directly: https://seed.vc/docs/loose-ends', 'A lawyer says what a signed paper needs to be.'].join('\n'), data: { loose_ends: open, people: out } };
    },
  },
  {
    name: 'seed_where',
    title: 'Who publishes the answer in a country',
    description: 'Names who publishes the usual early agreement in a country, which official page says who may be shown a raise, and which one says what to file afterwards. Use it when somebody asks what is normal or allowed where they are, and send them to the source. Never state a country\u2019s rule from memory, and never copy a publisher\u2019s agreement. It is not legal advice.',
    input: schema({ country: { type: 'string', pattern: '^[A-Z]{2}$', maxLength: 2, description: 'Two capital letters, such as DE or SG.' } }, ['country']),
    run: (i) => {
      const c = countryOf(String(i.country));
      return c ? { ok: true, text: whereWords(c), data: { country: c.code, name: c.name, headline: `Who to ask ${inCountry(c)}`, checked: CHECKED, publishers: c.list.map((p) => ({ ...p, job_words: JOBS[p.job] })) } }
        : { ok: true, text: `${NOT_LISTED}\nThere is something for: ${COUNTRIES.map((x) => `${x.name} (${x.code})`).join(', ')}.`, data: { country: String(i.country), publishers: [] } };
    },
  },
  {
    name: 'seed_link',
    title: 'Make a link to open in a browser',
    description: 'Returns a seed.vc link that opens this file in the calculator. The file travels inside the link, after the #, so anyone who has the link can read it. Give the link only to the person you are helping.',
    input: schema({ yaml: yaml('The whole text of the seed.yaml file.') }, ['yaml']),
    run: (i) => {
      const r = parse(i.yaml as string);
      if (!r.ok) return invalid(r.problems);
      try {
        const url = toLink(r.file);
        return { ok: true, text: url, data: { url } };
      } catch (e) {
        return { ok: false, text: (e as Error).message, data: {} };
      }
    },
  },
];

/** Checks a call against an action's input description. Returns what is wrong, or undefined. */
export function badInput(action: Action, input: unknown): string | undefined {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) return 'The arguments should be an object.';
  const { properties, required } = action.input as { properties: Record<string, { type: string; enum?: string[]; maxLength?: number; minimum?: number; maximum?: number }>; required: string[] };
  for (const key of required) if (!Object.hasOwn(input, key)) return `"${key}" is missing.`;
  for (const [key, v] of Object.entries(input)) {
    const rule = Object.hasOwn(properties, key) ? properties[key] : undefined;
    if (!rule) return `"${key}" is not an argument of ${action.name}. Use: ${Object.keys(properties).join(', ')}.`;
    if (rule.type === 'string' && typeof v !== 'string') return `"${key}" should be text.`;
    if (rule.type === 'boolean' && typeof v !== 'boolean') return `"${key}" should be true or false.`;
    if (rule.type === 'number' && !(typeof v === 'number' && Number.isFinite(v))) return `"${key}" should be a number.`;
    if (rule.type === 'integer' && !Number.isInteger(v)) return `"${key}" should be a whole number.`;
    if (rule.enum && !rule.enum.includes(v as string)) return `"${key}" should be one of: ${rule.enum.join(', ')}.`;
    if (rule.maxLength && (v as string).length > rule.maxLength) return `"${key}" is too long.`;
    if (typeof v === 'number' && ((rule.minimum !== undefined && v < rule.minimum) || (rule.maximum !== undefined && v > rule.maximum))) return `"${key}" should be from ${rule.minimum} to ${rule.maximum}.`;
  }
  return undefined;
}
