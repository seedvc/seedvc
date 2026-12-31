/**
 * Who already publishes the answer, country by country. seed.vc is not the authority on any country's law, and does not try to be.
 * Each line names a publisher, says what is on their page, and links to it. It never copies their document and never states their rule.
 * A line is here only if somebody opened the page and read it. `CHECKED` is the day the whole list was last gone through. Leave a country out before you guess.
 */
export type Job = 'agreement' | 'showing' | 'filing';
export const JOBS: Record<Job, string> = { agreement: 'The usual early agreement', showing: 'Who may be shown a raise', filing: 'What to file afterwards' };
export interface Pointer { job: Job; by: string; what: string; url: string; /** A government, a regulator or the law itself. */ official?: true; /** What the publisher asks of people who use it. */ ask?: string; language?: string }
export interface Country { code: string; name: string; list: Pointer[] }
export const CHECKED = '2026-12-31';

const YC = (which: string): Pointer => ({ job: 'agreement', by: 'Y Combinator', what: `SAFE forms for companies in ${which}, with a cap, a discount or the best later terms`, url: 'https://www.ycombinator.com/safe', ask: 'See a lawyer in that country first.' });
export const COUNTRIES: Country[] = [
  { code: 'AU', name: 'Australia', list: [
    { job: 'agreement', by: 'Airtree', what: 'A SAFE template from an Australian fund', url: 'https://www.airtree.vc/open-source-vc/safe-template', ask: 'Its page calls the cap post-money in one place and pre-money in another, so read the document.' },
    { job: 'showing', by: 'ASIC', what: 'When a company can raise money without a disclosure document', url: 'https://www.asic.gov.au/regulatory-resources/fundraising/disclosure-documents-to-be-provided-to-potential-investors-when-raising-funds', official: true },
    { job: 'filing', by: 'ASIC', what: 'Form 484, for a change to a company’s shares', url: 'https://www.asic.gov.au/regulatory-resources/forms/forms-folder/484-change-to-company-details', official: true }] },
  { code: 'BR', name: 'Brazil', list: [
    { job: 'agreement', by: 'Complementary Law 182, article 5', what: 'The kinds of agreement a start-up may use, with the convertible loan among them. It is a list, and not a form to fill in', url: 'https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp182.htm', official: true, language: 'Portuguese' },
    { job: 'showing', by: 'CVM', what: 'Resolution 88, on public offers by small companies through a crowdfunding platform', url: 'https://conteudo.cvm.gov.br/legislacao/resolucoes/resol088.html', official: true, language: 'Portuguese' }] },
  { code: 'CA', name: 'Canada', list: [
    YC('Canada'),
    { job: 'showing', by: 'British Columbia Securities Commission', what: 'How a young private company can raise money, and what it reports. Each province has its own regulator', url: 'https://www.bcsc.bc.ca/industry/issuer-regulation/raising-capital/private-early-stage-businesses', official: true }] },
  { code: 'FR', name: 'France', list: [
    { job: 'agreement', by: 'Kanopée Avocats', what: 'A law firm explains the BSA AIR', url: 'https://bsa-air.fr/investisseur/comprendre/', language: 'French' }] },
  { code: 'DE', name: 'Germany', list: [
    { job: 'agreement', by: 'German Standards Setting Institute', what: 'A convertible loan, with notes on how to use it', url: 'https://standardsinstitute.de/standardvertraege/wandeldarlehen', ask: 'You register first. It is free.', language: 'German' },
    { job: 'filing', by: 'The GmbH law, section 57', what: 'New shares go in the commercial register', url: 'https://www.gesetze-im-internet.de/gmbhg/__57.html', official: true, language: 'German' }] },
  { code: 'IN', name: 'India', list: [
    { job: 'agreement', by: '100X.VC', what: 'Four forms of iSAFE, a SAFE made for Indian company law, from an Indian fund', url: 'https://www.100x.vc/isafe', ask: 'The page gives no terms of use, so ask them or your lawyer.' },
    { job: 'showing', by: 'The Companies Act, section 42', what: 'Who may be offered shares in private, and what a company may not do', url: 'https://www.incometaxindia.gov.in/w/section-42-118', official: true },
    { job: 'filing', by: 'Ministry of Corporate Affairs', what: 'Form PAS-3, for shares a company has given out, and when it is due', url: 'https://www.mca.gov.in/content/dam/mca-af-forms/instruction-kits/Instruction_Kit_PAS-3.pdf', official: true }] },
  { code: 'JP', name: 'Japan', list: [
    { job: 'agreement', by: 'Coral Capital', what: 'J-KISS, a seed agreement from a Japanese fund that anyone may use', url: 'https://coralcap.co/j-kiss/', language: 'Japanese' }] },
  { code: 'NL', name: 'Netherlands', list: [
    { job: 'agreement', by: 'Capital Waters', what: 'A convertible loan and a SAFE under Dutch law', url: 'https://capitalwaters.nl/investment-documents/', ask: 'You leave your details first, and you say what you changed.' },
    { job: 'showing', by: 'AFM', what: 'The exemption for smaller public offers, and what to send the regulator before one', url: 'https://www.afm.nl/nl-nl/sector/effectenuitgevende-ondernemingen/prospectustoezicht/12-miljoen-vrijstelling', official: true, language: 'Dutch' },
    { job: 'filing', by: 'KVK', what: 'The register of shareholders, and why new shares need a notary', url: 'https://www.kvk.nl/wetten-en-regels/het-belang-van-het-aandeelhoudersregister/', official: true, language: 'Dutch' }] },
  { code: 'SG', name: 'Singapore', list: [
    { job: 'agreement', by: 'Singapore Academy of Law and SVCA', what: 'The VIMA set, with CARE and a convertible note', url: 'https://www.svca.org.sg/model-legal-documents', ask: 'It is a place to start. Take advice before you use it.' },
    YC('Singapore'),
    { job: 'filing', by: 'ACRA', what: 'The return a company files when it gives out shares', url: 'https://www.acra.gov.sg/manage/companies/shares/allotment-of-shares/', official: true }] },
  { code: 'KR', name: 'South Korea', list: [
    { job: 'agreement', by: 'Korea’s venture investment portal', what: 'A standard investment contract, changed in 2026, with notes on each clause', url: 'https://www.vcs.go.kr/web/portal/bbs/form/130808?cp=1&pageSize=10&bcId=form&baNotice=false&baCommSelec=false&baOpenDay=false&baUse=true', official: true, ask: 'The page does not mention a SAFE.', language: 'Korean' }] },
  { code: 'AE', name: 'United Arab Emirates', list: [
    { job: 'filing', by: 'Abu Dhabi Global Market', what: 'What a company registered there files when something changes, with new shares among it', url: 'https://assets.adgm.com/download/assets/QuickGuide_EventDrivenFilings_Company_V1.2_2025.pdf/22cde9c84d6f11ef83a79e987e404f70', official: true, ask: 'It is only for companies in that free zone. Dubai’s DIFC and the mainland have their own rules.' }] },
  { code: 'GB', name: 'United Kingdom', list: [
    { job: 'agreement', by: 'HMRC', what: 'What it looks for in an advance subscription, if investors want SEIS relief', url: 'https://www.gov.uk/hmrc-internal-manuals/venture-capital-schemes-manual/vcm33025', official: true },
    { job: 'showing', by: 'Financial Conduct Authority', what: 'When inviting somebody to invest needs approval', url: 'https://handbook.fca.org.uk/handbook/perg8', official: true },
    { job: 'filing', by: 'Companies House', what: 'Form SH01, and the other forms that follow an event', url: 'https://www.gov.uk/government/publications/life-of-a-company-event-driven-filings/life-of-a-company-part-2-event-driven-filings', official: true }] },
  { code: 'US', name: 'United States', list: [
    YC('the US'),
    { job: 'showing', by: 'SEC', what: 'The ways to raise without registering, and who each one is for', url: 'https://www.sec.gov/resources-small-businesses/exempt-offerings', official: true },
    { job: 'filing', by: 'SEC', what: 'Form D, and when it is due', url: 'https://www.sec.gov/resources-small-businesses/exempt-offerings/filing-form-d-notice', official: true }] },
];
/** "in the Netherlands", "in Germany". */
export const inCountry = (c: Country): string => `in ${/^(United|Nether)/.test(c.name) ? 'the ' : ''}${c.name}`;
export const countryOf = (code: string): Country | undefined => COUNTRIES.find((c) => c.code === code.toUpperCase());
/** The first line for one job, for the place where somebody needs it. */
export const pointerFor = (code: string, job: Job): Pointer | undefined => countryOf(code)?.list.find((p) => p.job === job);
export const NOT_LISTED = 'We have not read a source for that country yet, so there is nothing to point to. Ask a lawyer there. If you know who publishes the usual agreement, tell us at https://github.com/seedvc/seedvc/issues';
/** One country as text, for a chat or a terminal. */
export function whereWords(c: Country): string {
  return [`${c.name}. Other people publish these, and seed.vc only points to them.`,
    ...c.list.flatMap((p) => ['', `${JOBS[p.job]}: ${p.by}${p.official ? ' (official)' : ''}`, `${p.what}.${p.language ? ` In ${p.language}.` : ''}${p.ask ? ` ${p.ask}` : ''}`, p.url]),
    ...(Object.keys(JOBS) as Job[]).filter((j) => !c.list.some((p) => p.job === j)).map((j) => `\n${JOBS[j]}: we have not read a source yet. Ask a lawyer there.`),
    '', 'We read each page before we listed it, and last went through the list on 31st December 2026. Rules change, and none of this is legal advice.'].join('\n');
}
