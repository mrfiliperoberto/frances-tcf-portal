/**
 * Target companies for Mobilité francophone: employers with offices outside Québec that hire
 * French/English bilingual staff. Shared by the server (/api/jobs reads the boards that have a
 * public API) and the client (the "Empresas-alvo" view and its alerts).
 * Public company information only — nothing personal.
 *
 * monitor:
 * - { ats: 'workday', tenant, wd, site }: Workday public job search (server/jobs/workday.js);
 * - { ats: 'smartrecruiters', token } (any ATS of server/jobs/companies.js);
 * - 'company-list': already read with the Canadian career pages (server/jobs/companyList.js);
 * - null: no public API — only the careers link (checked by hand).
 */
import { CANADIAN_COMPANIES, careersPageUrl } from './companyList.js';

export const TARGET_COMPANIES = Object.freeze([
  {
    id: 'td',
    name: 'TD Bank',
    aliases: ['TD', 'TD Bank Group', 'TD Insurance', 'Toronto-Dominion Bank'],
    sector: 'Banco e seguros',
    hq: 'Toronto, ON',
    provinces: ['ON', 'NB'],
    cities: 'Toronto, Markham, Dieppe/Moncton',
    why: 'Centrais de atendimento bilíngues da TD Insurance em Dieppe (NB) e da TD em Ontário.',
    monitor: { ats: 'workday', tenant: 'td', wd: 'wd3', site: 'TD_Bank_Careers' }
  },
  {
    id: 'rbc',
    name: 'RBC',
    aliases: ['Royal Bank of Canada', 'RBC Royal Bank'],
    sector: 'Banco',
    hq: 'Toronto, ON',
    provinces: ['ON'],
    cities: 'Toronto, Ottawa',
    why: 'Centros de contato e agências que atendem clientes francófonos fora do Québec.',
    monitor: { ats: 'workday', tenant: 'rbc', wd: 'wd3', site: 'RBCGLOBAL1' }
  },
  {
    id: 'bmo',
    name: 'BMO',
    aliases: ['Bank of Montreal', 'BMO Financial Group'],
    sector: 'Banco',
    hq: 'Toronto, ON',
    provinces: ['ON'],
    cities: 'Toronto, Ottawa',
    why: 'Atendimento bilíngue a clientes de todo o país a partir de Ontário.',
    monitor: { ats: 'workday', tenant: 'bmo', wd: 'wd3', site: 'External' }
  },
  {
    id: 'cibc',
    name: 'CIBC',
    aliases: ['Canadian Imperial Bank of Commerce'],
    sector: 'Banco',
    hq: 'Toronto, ON',
    provinces: ['ON'],
    cities: 'Toronto, Ottawa',
    why: 'Contact centres em Ontário com vagas para quem fala francês e inglês.',
    monitor: { ats: 'workday', tenant: 'cibc', wd: 'wd3', site: 'search' }
  },
  {
    id: 'desjardins',
    name: 'Desjardins',
    aliases: ['Desjardins Group', 'Mouvement Desjardins', 'Desjardins Insurance'],
    sector: 'Cooperativa financeira e seguros',
    hq: 'Lévis, QC',
    provinces: ['ON', 'AB'],
    cities: 'Toronto, Mississauga, Ottawa, Calgary',
    why: 'Empresa francófona com seguradora e caisses fora do Québec: valoriza o francês.',
    monitor: { ats: 'workday', tenant: 'desjardins', wd: 'wd10', site: 'Desjardins', searches: ['Ontario', 'bilingue'] }
  },
  {
    id: 'sunlife',
    name: 'Sun Life',
    aliases: ['Sun Life Financial'],
    sector: 'Seguros e investimentos',
    hq: 'Toronto, ON',
    provinces: ['ON'],
    cities: 'Toronto, Waterloo, Ottawa',
    why: 'Atendimento a clientes e corretores no Canadá todo, muitas vagas pedem francês.',
    monitor: { ats: 'workday', tenant: 'sunlife', wd: 'wd3', site: 'Experienced-Jobs' }
  },
  {
    id: 'manulife',
    name: 'Manulife',
    aliases: ['Manulife Financial', 'Manulife Bank'],
    sector: 'Seguros e investimentos',
    hq: 'Toronto, ON',
    provinces: ['ON', 'NS'],
    cities: 'Toronto, Waterloo, Halifax',
    why: 'Centros de atendimento em Waterloo e Halifax com equipes bilíngues.',
    monitor: { ats: 'workday', tenant: 'manulife', wd: 'wd3', site: 'MFCJH_Jobs' }
  },
  {
    id: 'medavie',
    name: 'Medavie',
    aliases: ['Medavie Blue Cross', 'Medavie Health Services', 'Croix Bleue Medavie'],
    sector: 'Seguro-saúde',
    hq: 'Moncton, NB',
    provinces: ['NB', 'NS', 'ON'],
    cities: 'Moncton, Dartmouth, Ottawa',
    why: 'Sede em Moncton, a cidade bilíngue do NB: muitas vagas de atendimento bilíngue.',
    monitor: { ats: 'workday', tenant: 'medaviehs', wd: 'wd10', site: 'medavie_external' }
  },
  {
    id: 'ciena',
    name: 'Ciena',
    aliases: [],
    sector: 'Tecnologia (redes)',
    hq: 'Ottawa, ON',
    provinces: ['ON'],
    cities: 'Ottawa (Kanata)',
    why: 'Grande polo de engenharia em Ottawa, cidade com forte presença francófona.',
    monitor: { ats: 'workday', tenant: 'ciena', wd: 'wd5', site: 'Careers' }
  },
  {
    id: 'ubisoft',
    name: 'Ubisoft',
    aliases: ['Ubisoft Toronto', 'Ubisoft Halifax', 'Ubisoft Winnipeg'],
    sector: 'Games',
    hq: 'Toronto, Halifax e Winnipeg (estúdios)',
    provinces: ['ON', 'NS', 'MB'],
    cities: 'Toronto, Halifax, Winnipeg',
    why: 'Empresa francesa com estúdios fora do Québec: o francês ajuda no dia a dia.',
    monitor: { ats: 'smartrecruiters', token: 'Ubisoft2' }
  },
  {
    id: 'd2l',
    name: 'D2L',
    aliases: [],
    sector: 'Tecnologia educacional',
    hq: 'Kitchener, ON',
    provinces: ['ON'],
    cities: 'Kitchener, Toronto',
    why: 'Atende escolas e universidades francófonas; suporte e implantação em francês.',
    monitor: 'company-list'
  },
  {
    id: 'assent',
    name: 'Assent',
    aliases: [],
    sector: 'SaaS (compliance)',
    hq: 'Ottawa, ON',
    provinces: ['ON'],
    cities: 'Ottawa',
    why: 'SaaS de Ottawa com clientes na Europa e no Canadá francófono.',
    monitor: 'company-list'
  },
  {
    id: 'fullscript',
    name: 'Fullscript',
    aliases: [],
    sector: 'Saúde digital',
    hq: 'Ottawa, ON',
    provinces: ['ON'],
    cities: 'Ottawa',
    why: 'Atendimento a clientes no Canadá todo a partir de Ottawa.',
    monitor: 'company-list'
  },
  {
    id: 'wealthsimple',
    name: 'Wealthsimple',
    aliases: [],
    sector: 'Fintech',
    hq: 'Toronto, ON',
    provinces: ['ON'],
    cities: 'Toronto',
    why: 'Suporte bilíngue (francês/inglês) para clientes de todo o Canadá.',
    monitor: 'company-list'
  },
  {
    id: 'koho',
    name: 'KOHO',
    aliases: [],
    sector: 'Fintech',
    hq: 'Toronto, ON',
    provinces: ['ON'],
    cities: 'Toronto',
    why: 'Fintech nacional com atendimento em francês e inglês.',
    monitor: 'company-list'
  },
  {
    id: 'introhive',
    name: 'Introhive',
    aliases: [],
    sector: 'SaaS (CRM)',
    hq: 'Fredericton, NB',
    provinces: ['NB'],
    cities: 'Fredericton',
    why: 'Tecnologia no New Brunswick, a única província oficialmente bilíngue.',
    monitor: 'company-list'
  },
  {
    id: 'bulletproof',
    name: 'Bulletproof',
    aliases: [],
    sector: 'TI e cibersegurança',
    hq: 'Fredericton, NB',
    provinces: ['NB'],
    cities: 'Fredericton, Moncton',
    why: 'Serviços de TI no NB, com clientes francófonos.',
    monitor: 'company-list'
  },
  {
    id: 'uni',
    name: 'UNI Coopération financière',
    aliases: ['UNI Financial Cooperation', 'UNI'],
    sector: 'Cooperativa financeira',
    hq: 'Caraquet, NB',
    provinces: ['NB'],
    cities: 'Caraquet, Moncton, Edmundston',
    why: 'Instituição acadiana: trabalha em francês no NB, inclusive na Península Acadiana.',
    monitor: null,
    careersUrl: 'https://www.uni.ca/en/careers/'
  },
  {
    id: 'canadalife',
    name: 'Canada Life',
    aliases: ['Great-West Life'],
    sector: 'Seguros',
    hq: 'Winnipeg, MB',
    provinces: ['MB', 'ON'],
    cities: 'Winnipeg, London, Toronto',
    why: 'Sede em Winnipeg (comunidade francófona de Saint-Boniface) e escritórios em Ontário.',
    monitor: null,
    careersUrl: 'https://jobs.canadalife.com/'
  },
  {
    id: 'aircanada',
    name: 'Air Canada',
    aliases: [],
    sector: 'Aviação',
    hq: 'Montréal, QC',
    provinces: ['ON', 'BC', 'AB', 'NS'],
    cities: 'Toronto, Vancouver, Calgary, Halifax',
    why: 'Por lei, atende em francês e inglês: muitas vagas bilíngues nos aeroportos fora do Québec.',
    monitor: null,
    careersUrl: 'https://careers.aircanada.com/ca/en'
  },
  {
    id: 'shopify',
    name: 'Shopify',
    aliases: [],
    sector: 'Tecnologia (e-commerce)',
    hq: 'Ottawa, ON',
    provinces: ['ON'],
    cities: 'Ottawa, remoto no Canadá',
    why: 'Nasceu em Ottawa; suporte a lojistas em francês.',
    monitor: null,
    careersUrl: 'https://www.shopify.com/careers'
  },
  {
    id: 'rogers',
    name: 'Rogers',
    aliases: ['Rogers Communications'],
    sector: 'Telecom',
    hq: 'Toronto, ON',
    provinces: ['ON', 'NB'],
    cities: 'Toronto, Ottawa, Moncton',
    why: 'Centrais de atendimento bilíngues, inclusive em Moncton.',
    monitor: null,
    careersUrl: 'https://jobs.rogers.com/'
  },
  {
    id: 'kinaxis',
    name: 'Kinaxis',
    aliases: [],
    sector: 'SaaS (cadeia de suprimentos)',
    hq: 'Ottawa, ON',
    provinces: ['ON'],
    cities: 'Ottawa (Kanata)',
    why: 'Tecnologia em Ottawa, com clientes francófonos na Europa.',
    monitor: null,
    careersUrl: 'https://careers-kinaxis.icims.com/'
  },
  {
    id: 'ustboniface',
    name: 'Université de Saint-Boniface',
    aliases: ['USB'],
    sector: 'Educação (francófona)',
    hq: 'Winnipeg, MB',
    provinces: ['MB'],
    cities: 'Winnipeg',
    why: 'Universidade de língua francesa no Manitoba: vagas de suporte, TI e comunicação em francês.',
    monitor: null,
    careersUrl: 'https://carrieres.ustboniface.ca/'
  },
  {
    id: 'umoncton',
    name: 'Université de Moncton',
    aliases: [],
    sector: 'Educação (francófona)',
    hq: 'Moncton, NB',
    provinces: ['NB'],
    cities: 'Moncton, Edmundston, Shippagan',
    why: 'Maior universidade francófona fora do Québec: tudo em francês.',
    monitor: null,
    careersUrl: 'https://www.umoncton.ca/emploi/'
  }
]);

/** Public Workday board of a target (the page a person opens). */
export function workdayBoardUrl({ tenant, wd, site }) {
  return `https://${tenant}.${wd}.myworkdayjobs.com/${site}`;
}

/** Careers page of a target: explicit URL, the Workday board, or the ATS board (own or from the company list). */
export function targetCareersUrl(target) {
  if (target?.careersUrl) return target.careersUrl;
  const monitor = target?.monitor;
  if (monitor?.ats === 'workday') return workdayBoardUrl(monitor);
  if (monitor === 'company-list') return careersPageUrl(CANADIAN_COMPANIES.find((c) => c.name === target.name));
  if (monitor && typeof monitor === 'object') return careersPageUrl(monitor);
  return null;
}

/** Province facts for the "Empresas-alvo" guide (Mobilité francophone: any province outside Québec). */
export const FRANCOPHONE_PROVINCES = Object.freeze([
  {
    code: 'NB',
    name: 'New Brunswick',
    highlight: 'Única província oficialmente bilíngue; cerca de 1 em cada 3 moradores fala francês.',
    communities: 'Moncton/Dieppe, Edmundston, Bathurst, Península Acadiana (Caraquet, Shippagan)'
  },
  {
    code: 'ON',
    name: 'Ontário',
    highlight: 'Maior população francófona fora do Québec e o maior mercado de trabalho do país.',
    communities: 'Ottawa, Sudbury, Timmins, Toronto, Hearst'
  },
  {
    code: 'MB',
    name: 'Manitoba',
    highlight: 'Comunidade francófona histórica em Saint-Boniface, bairro de Winnipeg.',
    communities: 'Winnipeg (Saint-Boniface), St. Pierre Jolys'
  },
  {
    code: 'NS',
    name: 'Nova Scotia',
    highlight: 'Comunidades acadianas e mercado de tecnologia crescendo em Halifax.',
    communities: 'Halifax, Clare, Argyle, Chéticamp'
  },
  {
    code: 'AB',
    name: 'Alberta',
    highlight: 'Comunidade francófona em crescimento e salários altos.',
    communities: 'Calgary, Edmonton (Bonnie Doon)'
  },
  {
    code: 'BC',
    name: 'Colúmbia Britânica',
    highlight: 'Mercado de tecnologia grande; comunidade francófona menor.',
    communities: 'Vancouver, Victoria, Kelowna'
  }
]);

/** Communities of the Francophone Community Immigration Pilot (IRCC, January 2025). */
export const FCIP_COMMUNITIES = Object.freeze([
  'Península Acadiana (NB)',
  'Sudbury (ON)',
  'Timmins (ON)',
  'Superior East Region (ON)',
  'St. Pierre Jolys (MB)',
  'Kelowna (BC)'
]);

export const FCIP_URL = 'https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/rural-franco-pilots/franco-immigration.html';
