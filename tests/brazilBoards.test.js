import { describe, it, expect, vi, beforeEach } from 'vitest';
import { parseColunaTechTitle, applyLinkFrom, normalizeColunaTechPost, fetchColunaTechJobs } from '../server/jobs/colunatech.js';
import { splitVacancies, companyFromHeading, companyFromApplyUrl, normalizeVagasRemotasPost, fetchVagasRemotasJobs } from '../server/jobs/vagasremotas.js';
import { wpPostsUrl, fetchWpPosts, daysAgoIso } from '../server/jobs/wordpress.js';
import { getJobsPayload, clearJobsCache, regionFromUrl, JOB_SOURCES, BRAZIL_JOB_SOURCES, createJobsHandler } from '../api/jobs.js';

const NOW = Date.parse('2026-12-01T18:00:00Z');
const jsonResponse = (body, headers = {}) => ({ ok: true, status: 200, json: async () => body, headers: { get: (name) => headers[name.toLowerCase()] ?? null } });

const COLUNA_POST = {
  id: 26487,
  date_gmt: '2026-12-01T13:50:40',
  link: 'https://vagas.colunatech.com.br/vaga-home-office-desenvolvedor-full-stack-na-simworx-26479/',
  title: { rendered: 'Vaga Home Office: Desenvolvedor Full Stack na SIMWORX &#8211; Salário R$ 6.879,00' },
  content: {
    rendered:
      '<p>A SIMWORX abre uma <a href="https://vagas.colunatech.com.br/tag/home-office/">vaga home office</a>, regime CLT.</p><ul><li>PHP e Laravel</li></ul><p><a href="https://simworx.gupy.io/job/abc?jobBoardSource=gupy_portal">Enviar Currículo</a></p>'
  }
};

const VR_POST = {
  id: 900,
  date_gmt: '2026-12-01T13:35:49',
  link: 'https://vagasremotas.net/analista-de-atendimento-e-remotas-14/',
  content: {
    rendered: `
<p>Foto de <a href="https://www.pexels.com/@alguem">Alguém</a></p>
<p>Vagas Remotas para Analista de Atendimento e Analista Fiscal.</p>
<h2 class="wp-block-heading">Vagas Remotas na Contabilizei</h2>
<h3 class="wp-block-heading">Analista Fiscal Pleno</h3>
<p>Apurações e auditorias. Contratação CLT.</p>
<h4>Requisitos:</h4><ul><li>Ensino Superior completo.</li></ul>
<h3 class="wp-block-heading">Analista de Atendimento <strong>Júnior</strong></h3>
<p>Atender clientes por chat.</p>
<h2 class="wp-block-heading">Como se Candidatar na Contabilizei?</h2>
<p>Benefícios.</p><a class="button" href="https://contabilizei.inhire.app/vagas">Candidatar</a>
<p>OBS: Apenas divulgamos as vagas.</p>
<h2>Então, gostou de “Analista de Atendimento”? Compartilhe!</h2>
<h3>Leia também</h3>
<p><a href="https://amzn.to/xyz">promoções</a></p>`
  }
};

const VR_MULTI = {
  id: 901,
  date_gmt: '2026-12-01T12:50:10',
  link: 'https://vagasremotas.net/web-designer-e-mais-vagas-100-remotas-4/',
  content: {
    rendered: `
<h2>Vagas Remotas </h2>
<h3>Analista de Suporte Técnico Júnior – PCD</h3><p>Suporte N1.</p><p><a href="https://atracaodetalentos.totvs.app/vempratotvs">Candidatar</a></p>
<h3>Executivo de Contas B2B</h3><p>Vendas.</p><p><a href="https://vemserbancorbras.gupy.io/">Candidatar</a></p>
<h2>Então, gostou de “Web Designer e mais vagas”? Compartilhe!</h2>`
  }
};

describe('WordPress helper', () => {
  it('builds the posts query and follows pages', async () => {
    expect(wpPostsUrl('https://x.com/', { after: '2026-11-01T00:00:00', page: 2 })).toBe(
      'https://x.com/wp-json/wp/v2/posts?per_page=100&page=2&_fields=id%2Cdate_gmt%2Clink%2Ctitle%2Cexcerpt%2Ccontent&orderby=date&order=desc&after=2026-11-01T00%3A00%3A00'
    );
    expect(daysAgoIso(30, NOW)).toBe('2026-11-01T18:00:00');
    const fetchImpl = vi.fn(async (url) =>
      jsonResponse(url.includes('page=1') ? [{ id: 1 }, { id: 2 }] : [{ id: 3 }], { 'x-wp-totalpages': '2' })
    );
    const posts = await fetchWpPosts('https://x.com', { fetchImpl, perPage: 2, maxPages: 3 });
    expect(posts.map((p) => p.id)).toEqual([1, 2, 3]);
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    expect(fetchImpl.mock.calls[0][1].headers['User-Agent']).toMatch(/Mozilla/);
  });
});

describe('Coluna Tech Vagas', () => {
  it('reads title, company and salary from the post title', () => {
    expect(parseColunaTechTitle('Vaga Home Office: Desenvolvedor Full Stack na SIMWORX &#8211; Salário R$ 6.879,00')).toEqual({
      title: 'Desenvolvedor Full Stack',
      company: 'SIMWORX',
      salary: 'R$ 6.879,00'
    });
    expect(parseColunaTechTitle('Vaga home office: Analista de Suporte ao Cliente Júnior na Mereo')).toEqual({ title: 'Analista de Suporte ao Cliente Júnior', company: 'Mereo', salary: '' });
    expect(parseColunaTechTitle('Como montar seu home office')).toBeNull();
  });

  it('normalizes a post with its direct application link', () => {
    expect(applyLinkFrom(COLUNA_POST.content.rendered)).toBe('https://simworx.gupy.io/job/abc?jobBoardSource=gupy_portal');
    expect(normalizeColunaTechPost(COLUNA_POST)).toMatchObject({
      id: 'colunatech:26487',
      source: 'colunatech',
      country: 'BR',
      title: 'Desenvolvedor Full Stack',
      company: 'SIMWORX',
      area: 'Tecnologia',
      track: 'dev',
      contract: 'CLT',
      salary: 'R$ 6.879,00',
      url: COLUNA_POST.link,
      applyUrl: 'https://simworx.gupy.io/job/abc?jobBoardSource=gupy_portal',
      postedAt: '2026-12-01T13:50:40.000Z'
    });
  });

  it('fetches the last 30 days of posts', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse([COLUNA_POST, { ...COLUNA_POST, id: 2, title: { rendered: 'Dicas de carreira' } }]));
    const { jobs } = await fetchColunaTechJobs({ fetchImpl, now: NOW });
    expect(jobs.map((j) => j.id)).toEqual(['colunatech:26487']);
    expect(fetchImpl.mock.calls[0][0]).toContain('after=2026-11-01T18%3A00%3A00');
  });
});

describe('Vagas Remotas', () => {
  it('finds the company in headings', () => {
    expect(companyFromHeading('Vagas Remotas na Contabilizei')).toBe('Contabilizei');
    expect(companyFromHeading('Como se Candidatar no Sicoob?')).toBe('Sicoob');
    expect(companyFromHeading('Como se Candidatar BairesDev?')).toBe('BairesDev');
    expect(companyFromHeading('Vagas Remotas')).toBe('');
    expect(companyFromApplyUrl('https://vemserbancorbras.gupy.io/')).toBe('Bancorbras');
    expect(companyFromApplyUrl('https://atracaodetalentos.totvs.app/vempratotvs')).toBe('Totvs');
    expect(companyFromApplyUrl('https://contabilizei.inhire.app/vagas')).toBe('Contabilizei');
  });

  it('splits a post into one job per vacancy, until the share section', () => {
    expect(splitVacancies(VR_POST.content.rendered).map(({ title, company, applyUrl }) => ({ title, company, applyUrl }))).toEqual([
      { title: 'Analista Fiscal Pleno', company: 'Contabilizei', applyUrl: 'https://contabilizei.inhire.app/vagas' },
      { title: 'Analista de Atendimento Júnior', company: 'Contabilizei', applyUrl: 'https://contabilizei.inhire.app/vagas' }
    ]);
    const jobs = normalizeVagasRemotasPost(VR_POST);
    expect(jobs[0]).toMatchObject({ id: 'vagasremotas:900:0', source: 'vagasremotas', country: 'BR', area: 'Financeiro e Contábil', contract: 'CLT', url: VR_POST.link });
    expect(jobs[0].description).toContain('• Ensino Superior completo.');
    expect(jobs[1]).toMatchObject({ area: 'Atendimento e Suporte', track: 'support' });
  });

  it('uses the link inside each vacancy when a post lists several companies', () => {
    expect(normalizeVagasRemotasPost(VR_MULTI).map(({ title, company, applyUrl }) => ({ title, company, applyUrl }))).toEqual([
      { title: 'Analista de Suporte Técnico Júnior – PCD', company: 'Totvs', applyUrl: 'https://atracaodetalentos.totvs.app/vempratotvs' },
      { title: 'Executivo de Contas B2B', company: 'Bancorbras', applyUrl: 'https://vemserbancorbras.gupy.io/' }
    ]);
  });

  it('keeps only the newest copy of a reposted vacancy', async () => {
    const repost = { ...VR_POST, id: 800, date_gmt: '2026-11-25T10:00:00', link: 'https://vagasremotas.net/analista-de-atendimento-e-remotas-13/' };
    const fetchImpl = vi.fn(async () => jsonResponse([VR_POST, repost]));
    const { jobs } = await fetchVagasRemotasJobs({ fetchImpl, now: NOW });
    expect(jobs.map((j) => j.id)).toEqual(['vagasremotas:900:0', 'vagasremotas:900:1']);
  });
});

describe('/api/jobs?region=br', () => {
  beforeEach(() => clearJobsCache());

  it('reads the region from the request URL', () => {
    expect(regionFromUrl('/api/jobs?region=br')).toBe('br');
    expect(regionFromUrl('/?region=br')).toBe('br');
    expect(regionFromUrl('/api/jobs')).toBe('all');
    expect(JOB_SOURCES.some((s) => s.id === 'querohome')).toBe(false);
    expect(BRAZIL_JOB_SOURCES.map((s) => s.id)).toEqual(['colunatech', 'vagasremotas', 'querohome']);
  });

  it('keeps one copy of a vacancy listed by two boards, with its own cache', async () => {
    const job = (source, id, company, title) => ({ id: `${source}:${id}`, source, country: 'BR', company, title });
    const sources = [
      { id: 'vagasremotas', name: 'VR', url: null, fetch: async () => ({ jobs: [job('vagasremotas', 1, 'Contabilizei', 'Analista Fiscal Pleno')], errors: [] }) },
      { id: 'querohome', name: 'QH', url: null, fetch: async () => ({ jobs: [job('querohome', 9, 'contabilizei', 'Analista  Fiscal Pleno'), job('querohome', 10, 'Nava', 'Dev PHP')], errors: [] }) }
    ];
    const payload = await getJobsPayload({ region: 'br', sources, now: NOW });
    expect(payload.region).toBe('br');
    expect(payload.jobs.map((j) => j.id)).toEqual(['vagasremotas:1', 'querohome:10']);
    const main = await getJobsPayload({ sources: [{ id: 'x', name: 'X', url: null, fetch: async () => ({ jobs: [{ id: 'x:1' }], errors: [] }) }], now: NOW });
    expect(main.jobs.map((j) => j.id)).toEqual(['x:1']); // not the Brazil cache
    expect((await getJobsPayload({ region: 'br', sources: [], now: NOW + 1000 })).cached).toBe(true);
  });

  it('serves the Brazil payload from the same handler', async () => {
    const sources = [{ id: 'colunatech', name: 'CT', url: null, fetch: async () => ({ jobs: [{ id: 'colunatech:1', country: 'BR', company: 'A', title: 'B' }], errors: [] }) }];
    const handler = createJobsHandler({ sources });
    const res = { headers: {}, setHeader(k, v) { this.headers[k] = v; }, end(body) { this.body = body; } };
    await handler({ method: 'GET', url: '/api/jobs?region=br' }, res);
    expect(res.statusCode).toBe(200);
    expect(JSON.parse(res.body)).toMatchObject({ region: 'br', jobs: [{ id: 'colunatech:1' }] });
  });
});
