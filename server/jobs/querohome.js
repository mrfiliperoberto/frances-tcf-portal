/**
 * Quero Home (https://www.querohome.com.br): Brazilian board of 100% remote (home office) jobs,
 * mostly CLT. We read its public RSS feed (/feed/, allowed by its robots.txt), keep only the job
 * posts of the last RETENTION_DAYS and link each one back to the Quero Home article, where the
 * site points to the official application page.
 *
 * These jobs are for working from Brazil: the client shows them in the "Brasil" view, not in the
 * Canada-focused feed.
 */
import { capText, decodeEntities, htmlToText, safeHttpUrl, toIsoUtc } from './common.js';

export const QUEROHOME_FEED = 'https://www.querohome.com.br/feed/';
export const QUEROHOME_RETENTION_DAYS = 30;
const DESCRIPTION_LENGTH = 1500; // short: the full text is one click away, and a Vercel response must stay under 4.5 MB
const HEADERS = { 'User-Agent': 'Mozilla/5.0 (compatible; study-portal-job-alerts/1.0)', Accept: 'application/rss+xml' };

/** Generic categories that say nothing about the job's area. */
const GENERIC_CATEGORY = /^(vagas? home office|home office|vagas clt|vagas pj|vagas est[aá]gio|vagas ensino superior|outras [aá]reas|trilha do home office)$/i;

/** Site category → one area label (the site spells the same area in several ways). */
const AREAS = [
  ['Tecnologia', /tecnologia|desenvolvimento|suporte t[eé]cnico|dados|\bbi\b/i],
  ['Atendimento e Suporte', /atendimento|suporte/i],
  ['Comercial e Vendas', /comercial|vendas/i],
  ['Financeiro e Contábil', /financeiro|cont[aá]bil/i],
  ['Marketing e Design', /marketing|design|conte[uú]do/i],
  ['Produto e Projetos', /produto|projetos/i],
  ['RH', /\brh\b|recrutamento|\bdp\b/i],
  ['Jurídico', /jur[ií]dico|direito/i],
  ['Administrativo', /administrativo/i],
  ['Educação', /educa[cç][aã]o|ensino/i],
  ['Saúde', /sa[uú]de/i]
];
export const QUEROHOME_AREAS = Object.freeze([...AREAS.map(([label]) => label), 'Outras áreas']);

/** Area → app track (used by the profile score); other areas have no track. */
export const AREA_TRACK = { Tecnologia: 'dev', 'Atendimento e Suporte': 'support', 'Marketing e Design': 'marketing' };

/** Job titles that name the area better than the site's categories (which are sometimes off). Shared by the Brazilian boards. */
const TITLE_AREAS = [
  ['Atendimento e Suporte', /atendimento|sucesso do cliente|customer|\bsac\b|suporte (?:ao cliente|n[ií]vel|n1|n2)|\bcs\b/i],
  ['Tecnologia', /desenvolvedor|developer|engenheir[oa]|engineer|programador|\bdados\b|\bdata\b|devops|devsecops|\bqa\b|testes|infraestrutura|seguran[cç]a da informa|cibern|cyber|\bsoc\b|cloud|software|full ?stack|front[- ]?end|back[- ]?end|suporte t[eé]cnico|t[eé]cnico de suporte|\bti\b|sistemas|\bdev\b/i],
  ['Marketing e Design', /marketing|design|conte[uú]do|social media|tr[aá]fego|copywriter|redator/i],
  ['Comercial e Vendas', /vendas|vendedor|comercial|closer|\bsdr\b|\bbdr\b|account (?:executive|manager)|executiv[oa] de contas/i],
  ['Financeiro e Contábil', /financeir|fiscal|cont[aá]bil|contador|tesouraria|cobran[cç]a|cr[eé]dito/i],
  ['Produto e Projetos', /product owner|product manager|gerente de produto|projetos|scrum/i],
  ['RH', /recrutamento|\brh\b|recursos humanos|departamento pessoal|talentos/i],
  ['Jurídico', /advogad|jur[ií]dic/i],
  ['Administrativo', /administrativ|back ?office|\bpmo\b|secret[aá]ri/i],
  ['Atendimento e Suporte', /\bsuporte\b|relacionamento/i]
];

export function areaFor(title, categories = []) {
  const fromTitle = TITLE_AREAS.find(([, re]) => re.test(title));
  return fromTitle ? fromTitle[0] : areaFromCategories(categories);
}

export function areaFromCategories(categories) {
  const specific = categories.filter((c) => !GENERIC_CATEGORY.test(c.trim()));
  for (const category of specific) {
    const hit = AREAS.find(([, re]) => re.test(category));
    if (hit) return hit[0];
  }
  return 'Outras áreas';
}

const tag = (item, name) => {
  const match = item.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`));
  return match ? match[1].replace(/^\s*<!\[CDATA\[|\]\]>\s*$/g, '').trim() : '';
};
const allTags = (item, name) =>
  [...item.matchAll(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`, 'g'))].map((m) => decodeEntities(m[1].replace(/^\s*<!\[CDATA\[|\]\]>\s*$/g, '').trim()));

const clean = (text) => String(text || '').replace(/\s+/g, ' ').trim();
const CONTRACT = '(?:\\s+com contratação\\s+([^.]+?))?';

/**
 * Title, company and contract from the post summary, which the site writes in a few fixed shapes:
 * "Empresa contrata Cargo em home office com contratação CLT."
 * "Vaga 100% remota de Cargo na Empresa com contratação CLT."
 * "Cargo na Empresa: trabalho 100% remoto, CLT."
 * "A Empresa abriu vaga home office para Cargo."
 */
export function parseSummary(summary) {
  const text = clean(summary).replace(/\s*Veja atividades.*$|\s*Confira requisitos.*$/i, '');
  let m = text.match(new RegExp(`^(.+?) contrata (.+?) em home office${CONTRACT}\\.?$`, 'i'));
  if (m) return { company: m[1], title: m[2], contract: m[3] || '' };
  m = text.match(new RegExp(`^Vaga 100% remota de (.+) na (.+?)${CONTRACT}\\.?$`, 'i'));
  if (m) return { title: m[1], company: m[2], contract: m[3] || '' };
  m = text.match(/^(.+) na (.+?): trabalho 100% remoto(?:,\s*([^.]+?))?\.?(?:\s+Nível:.*)?$/i);
  if (m) return { title: m[1], company: m[2], contract: m[3] || '' };
  m = text.match(/^A (.+?) abriu vaga home office para (.+?)\.?$/i);
  if (m) return { company: m[1], title: m[2], contract: '' };
  m = text.match(/^(.+?) abre vaga home office para (.+?)\.?$/i);
  if (m) return { company: m[1], title: m[2], contract: '' };
  return null;
}

/** Fallback from the post title: "Vaga remota: Cargo na Empresa", "Cargo em home office: vaga na Empresa"… */
export function parseTitle(postTitle) {
  const text = clean(postTitle);
  const patterns = [
    /^Vaga remota: (.+) na (.+)$/i,
    /^Vaga home office de (.+) na (.+)$/i,
    /^Vaga home office: (.+) na empresa (.+)$/i,
    /^(.+?) \(home office\): oportunidade na (.+)$/i,
    /^(.+?) em home office: vaga na (.+)$/i,
    /^(.+?) home office na (.+)$/i
  ];
  for (const re of patterns) {
    const m = text.match(re);
    if (m) return { title: m[1], company: m[2] };
  }
  const hiring = text.match(/^(.+?) contrata (.+?) em home office$/i);
  if (hiring) return { company: hiring[1], title: hiring[2] };
  const opens = text.match(/^(.+?) abre vaga home office para (.+)$/i);
  if (opens) return { company: opens[1], title: opens[2] };
  return null;
}

export function contractFrom(text) {
  const value = String(text || '');
  if (/\bCLT\b/i.test(value)) return 'CLT';
  if (/\bPJ\b/i.test(value)) return 'PJ';
  if (/est[aá]gio/i.test(value)) return 'Estágio';
  if (/jovem aprendiz|menor aprendiz/i.test(value)) return 'Jovem aprendiz';
  if (/aut[oô]nomo/i.test(value)) return 'Autônomo';
  if (/associad/i.test(value)) return 'Associado';
  return '';
}

export function parseQueroHomeFeed(xml, { now = Date.now(), retentionDays = QUEROHOME_RETENTION_DAYS } = {}) {
  const items = String(xml || '').match(/<item>[\s\S]*?<\/item>/g) || [];
  const oldest = now - retentionDays * 24 * 60 * 60 * 1000;
  return items
    .map((item) => {
      const categories = allTags(item, 'category');
      if (!categories.some((c) => /^vagas? home office$/i.test(c.trim()))) return null; // guides and news
      const url = safeHttpUrl(decodeEntities(tag(item, 'link')));
      const postedMs = new Date(tag(item, 'pubDate')).getTime();
      if (!url || !Number.isFinite(postedMs) || postedMs < oldest) return null;
      const summary = decodeEntities(tag(item, 'description'));
      const postTitle = decodeEntities(tag(item, 'title'));
      const parsed = parseSummary(summary) || parseTitle(postTitle);
      const title = clean(parsed?.title || postTitle);
      if (!title) return null;
      if (!parsed && /\b\d+\s+(?:vagas|oportunidades)\b/i.test(title)) return null; // round-up articles
      const area = areaFor(title, categories);
      const contract = contractFrom(`${parsed?.contract || ''} ${summary} ${categories.join(' ')}`);
      const guid = decodeEntities(tag(item, 'guid')).match(/[?&]p=(\d+)/)?.[1];
      return {
        id: `querohome:${guid || url}`,
        source: 'querohome',
        sourceName: 'Quero Home',
        country: 'BR',
        area,
        track: AREA_TRACK[area] || null,
        title,
        company: clean(parsed?.company),
        url,
        postedAt: toIsoUtc(postedMs),
        jobType: contract,
        contract,
        location: 'Brasil',
        locations: ['Brazil'],
        seniority: [],
        salary: '',
        tags: [area, contract].filter(Boolean),
        description: capText(htmlToText(tag(item, 'content:encoded') || summary), DESCRIPTION_LENGTH),
        remote: true
      };
    })
    .filter(Boolean);
}

export async function fetchQueroHomeJobs({ fetchImpl = fetch, timeoutMs = 30000, now = Date.now() } = {}) {
  const res = await fetchImpl(QUEROHOME_FEED, { headers: HEADERS, signal: AbortSignal.timeout(timeoutMs) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return { jobs: parseQueroHomeFeed(await res.text(), { now }), errors: [] };
}
