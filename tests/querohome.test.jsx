import { describe, it, expect, vi } from 'vitest';
import React from 'react';
import { renderToString } from 'react-dom/server';
import {
  parseQueroHomeFeed,
  parseSummary,
  parseTitle,
  areaFor,
  contractFrom,
  fetchQueroHomeJobs,
  QUEROHOME_FEED
} from '../server/jobs/querohome.js';
import { classifyJob, isVisibleInFeed, isBrazilJob } from '../src/services/jobs/jobClassifier.js';
import { buildBrazilFeed, brazilAreaCounts, BrazilJobsView } from '../src/features/jobs/BrazilJobsView.jsx';
import { buildFeed, refreshSummary } from '../src/features/jobs/JobAlertsTab.jsx';
import { JobPost } from '../src/features/jobs/JobPost.jsx';

const NOW = Date.parse('2026-12-01T18:00:00Z');

const item = ({ title, link, date = 'Tue, 01 Dec 2026 14:00:00 +0000', categories = ['Vagas Home Office'], description, content = '<p>Descrição da vaga.</p>', id = 1 }) => `
  <item>
    <title>${title}</title>
    <link>${link}</link>
    <pubDate>${date}</pubDate>
    ${categories.map((c) => `<category><![CDATA[${c}]]></category>`).join('\n')}
    <guid isPermaLink="false">https://www.querohome.com.br/?p=${id}</guid>
    <description><![CDATA[${description}]]></description>
    <content:encoded><![CDATA[${content}]]></content:encoded>
  </item>`;

const FEED = `<?xml version="1.0"?><rss><channel><title>Quero Home</title>
${item({
  id: 10,
  title: 'Vaga remota: Analista de Controle Operacional Pleno &#8211; 13h às 22h na Contabilizei',
  link: 'https://www.querohome.com.br/analista-controle-contabilizei-11b9/',
  categories: ['Financeiro e Contábil', 'Vagas Home Office', 'vagas home office'],
  description: 'Contabilizei contrata Analista de Controle Operacional Pleno - 13h às 22h em home office com contratação CLT. Veja atividades, requisitos e como se candidatar.',
  content: '<p>Atividades:</p><ul><li>Acompanhar indicadores</li></ul><p>Inglês intermediário.</p>'
})}
${item({
  id: 11,
  title: 'Vaga home office de Desenvolvedor PHP Júnior na Nava',
  link: 'https://www.querohome.com.br/dev-php-nava/',
  categories: ['Vagas Home Office', 'Outras áreas'],
  description: 'Desenvolvedor PHP Júnior na Nava: trabalho 100% remoto, PJ. Veja atividades, requisitos e como se candidatar.'
})}
${item({
  id: 12,
  title: 'Stefanini Group abre vaga home office para Analista de Suporte N1',
  link: 'https://www.querohome.com.br/suporte-stefanini/',
  categories: ['Vagas Home Office', 'Tecnologia', 'Suporte técnico'],
  description: 'Texto sem o formato padrão.'
})}
${item({
  id: 13,
  title: 'Como consultar o CNIS no Meu INSS',
  link: 'https://www.querohome.com.br/cnis/',
  categories: ['Direitos do trabalhador'],
  description: 'Veja como consultar o CNIS.'
})}
${item({
  id: 14,
  title: 'Vaga remota: Assistente Administrativo na Work On Time',
  link: 'https://www.querohome.com.br/antiga/',
  date: 'Thu, 01 Oct 2026 10:00:00 +0000',
  description: 'Vaga 100% remota de Assistente Administrativo na Work On Time com contratação Autônomo.'
})}
${item({
  id: 15,
  title: 'Vagas de estágio home office: 5 oportunidades remotas para começar',
  link: 'https://www.querohome.com.br/lista-estagios/',
  description: 'Lista de vagas da semana.'
})}
${item({
  id: 16,
  title: 'Link inseguro',
  link: 'javascript:alert(1)',
  description: 'Empresa X contrata Analista em home office com contratação CLT.'
})}
</channel></rss>`;

describe('Quero Home parser', () => {
  it('keeps only recent job posts with a safe link', () => {
    const jobs = parseQueroHomeFeed(FEED, { now: NOW });
    expect(jobs.map((j) => j.id)).toEqual(['querohome:10', 'querohome:11', 'querohome:12']);
  });

  it('reads title, company, contract and area', () => {
    const [control, dev, support] = parseQueroHomeFeed(FEED, { now: NOW });
    expect(control).toMatchObject({
      source: 'querohome',
      sourceName: 'Quero Home',
      country: 'BR',
      title: 'Analista de Controle Operacional Pleno - 13h às 22h',
      company: 'Contabilizei',
      contract: 'CLT',
      area: 'Financeiro e Contábil',
      locations: ['Brazil'],
      remote: true,
      url: 'https://www.querohome.com.br/analista-controle-contabilizei-11b9/',
      postedAt: '2026-12-01T14:00:00.000Z'
    });
    expect(control.description).toContain('• Acompanhar indicadores');
    // the job title beats the site's category ("Outras áreas")
    expect(dev).toMatchObject({ title: 'Desenvolvedor PHP Júnior', company: 'Nava', contract: 'PJ', area: 'Tecnologia', track: 'dev' });
    // falls back to the post title when the summary has another shape
    expect(support).toMatchObject({ title: 'Analista de Suporte N1', company: 'Stefanini Group', area: 'Atendimento e Suporte', track: 'support' });
  });

  it('understands the summary and title shapes the site uses', () => {
    expect(parseSummary('A Radix abriu vaga home office para Analista de Comunicação Junior. Confira requisitos.')).toEqual({ company: 'Radix', title: 'Analista de Comunicação Junior', contract: '' });
    expect(parseSummary('Vaga 100% remota de Cientista de Dados na Atlântico com contratação CLT (efetivo). Veja atividades.')).toMatchObject({ title: 'Cientista de Dados', company: 'Atlântico', contract: 'CLT (efetivo)' });
    expect(parseTitle('Product Owner em home office: vaga na Zallpy Digital')).toEqual({ title: 'Product Owner', company: 'Zallpy Digital' });
    expect(parseTitle('Vaga Home Office: Analistas Júnior de SOC na empresa Stefanini')).toEqual({ title: 'Analistas Júnior de SOC', company: 'Stefanini' });
    expect(contractFrom('Jovem aprendiz')).toBe('Jovem aprendiz');
    expect(areaFor('Estágio em Product Design', ['Comercial e Vendas'])).toBe('Marketing e Design');
    expect(areaFor('Analista Fiscal', ['Vagas Home Office'])).toBe('Financeiro e Contábil');
    expect(areaFor('Analista de Licitação', ['Vagas Home Office', 'Outras áreas'])).toBe('Outras áreas');
  });

  it('fetches the public feed with a browser-like user agent', async () => {
    const fetchImpl = vi.fn(async () => ({ ok: true, text: async () => FEED }));
    const { jobs, errors } = await fetchQueroHomeJobs({ fetchImpl, now: NOW });
    expect(jobs).toHaveLength(3);
    expect(errors).toEqual([]);
    expect(fetchImpl.mock.calls[0][0]).toBe(QUEROHOME_FEED);
    expect(fetchImpl.mock.calls[0][1].headers['User-Agent']).toMatch(/Mozilla/);
    await expect(fetchQueroHomeJobs({ fetchImpl: async () => ({ ok: false, status: 503 }) })).rejects.toThrow('HTTP 503');
  });
});

describe('Brasil view', () => {
  const profile = { tracks: ['dev', 'support'], keywords: ['php'], acceptRemote: true };
  const jobs = parseQueroHomeFeed(FEED, { now: NOW }).map((j) => ({ ...classifyJob(j, profile), status: 'new', firstSeenAt: '2026-12-01T15:00:00.000Z' }));
  const canadian = { ...classifyJob({ id: 'jobbank:1', title: 'Customer Support Agent', track: 'support', locations: [], remote: true, description: '', postedAt: '2026-12-01T10:00:00Z' }, profile), status: 'new' };

  it('keeps Brazilian jobs out of the feed and in their own list', () => {
    expect(jobs.every(isBrazilJob)).toBe(true);
    expect(jobs.some((j) => isVisibleInFeed(j, profile))).toBe(false);
    expect(buildFeed([...jobs, canadian], profile).map((j) => j.id)).toEqual(['jobbank:1']);
    expect(buildBrazilFeed([...jobs, canadian]).map((j) => j.id)).toHaveLength(3);
  });

  it('filters by area, level, contract and text, and hides dismissed jobs', () => {
    expect(buildBrazilFeed(jobs, { area: 'Tecnologia' }).map((j) => j.company)).toEqual(['Nava']);
    expect(buildBrazilFeed(jobs, { level: 'mid' }).map((j) => j.company)).toEqual(['Contabilizei']);
    expect(buildBrazilFeed(jobs, { contract: 'PJ' }).map((j) => j.company)).toEqual(['Nava']);
    expect(buildBrazilFeed(jobs, { query: 'stefanini suporte' }).map((j) => j.company)).toEqual(['Stefanini Group']);
    expect(buildBrazilFeed(jobs, { query: 'desenvolvedor', sort: 'relevance' })).toHaveLength(1);
    const dismissed = jobs.map((j) => (j.company === 'Nava' ? { ...j, status: 'dismissed' } : j));
    expect(buildBrazilFeed(dismissed)).toHaveLength(2);
    expect(brazilAreaCounts(dismissed)).toEqual([
      ['Atendimento e Suporte', 1],
      ['Financeiro e Contábil', 1]
    ]);
  });

  it('summarizes a refresh by destination', () => {
    expect(refreshSummary(['querohome:10', 'jobbank:1'], [...jobs, canadian])).toBe('🍁 1 vaga(s) nova(s) no feed • 🏠 1 no Brasil!');
    expect(refreshSummary([], [])).toBe('Feed atualizado: nenhuma vaga nova.');
  });

  it('renders the view and a Brazilian post', () => {
    const html = renderToString(<BrazilJobsView classified={jobs} onStatusChange={() => {}} />);
    expect(html).toContain('Vagas 100% remotas para trabalhar do Brasil');
    expect(html).toContain('Tecnologia (1)');
    expect(html).toContain('Contabilizei');
    const post = renderToString(<JobPost job={jobs[0]} isNew onStatusChange={() => {}} />);
    expect(post).toContain('Vaga no Brasil');
    expect(post).toContain('CLT • Financeiro e Contábil');
    expect(post).toContain('Português + inglês (citado no anúncio)');
    expect(post).not.toContain('Remoto do Brasil');
    expect(post).toMatch(/📍 (<!-- -->)?Brasil/);
  });
});
