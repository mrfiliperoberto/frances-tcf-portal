import { describe, it, expect, vi } from 'vitest';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { TARGET_COMPANIES, targetCareersUrl, FCIP_COMMUNITIES } from '../server/jobs/targetCompanies.js';
import { CANADIAN_COMPANIES } from '../server/jobs/companyList.js';
import { provinceFrom, normalizeWorkdayPosting, fetchWorkdayTargetJobs, postedAtFromWorkday } from '../server/jobs/workday.js';
import { fetchTargetJobs, monitoredTargets } from '../server/jobs/targets.js';
import { remoteLocations, parseWwrFeed, normalizeWorkingNomadsJob, normalizeRemoteOkJob } from '../server/jobs/remoteBoards.js';
import { jobBankFeedUrl } from '../server/jobs/jobbank.js';
import { matchTarget, isTargetAlertJob, pendingTargetAlerts, targetStats, summarizeAlertCompanies, followedTargetIds } from '../src/services/jobs/targets.js';
import { classifyWithTargets, newAlertsFromRefresh } from '../src/services/jobs/targetAlerts.js';
import { buildFeed } from '../src/features/jobs/JobAlertsTab.jsx';
import { TargetCompaniesView, sortTargets } from '../src/features/jobs/TargetCompaniesView.jsx';
import { JobPost } from '../src/features/jobs/JobPost.jsx';
import { DEFAULT_JOB_PROFILE } from '../src/services/jobsStore.js';

const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json' } });
const NOW = Date.parse('2026-12-01T12:00:00Z');
const td = TARGET_COMPANIES.find((t) => t.id === 'td');
const profile = { ...DEFAULT_JOB_PROFILE, tracks: ['support', 'dev'] };

describe('target company list', () => {
  it('has unique ids, valid monitors and a careers link for every company', () => {
    const ids = TARGET_COMPANIES.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
    const listed = new Set(CANADIAN_COMPANIES.map((c) => c.name));
    TARGET_COMPANIES.forEach((t) => {
      expect(t.provinces.length, t.name).toBeGreaterThan(0);
      if (t.monitor === 'company-list') expect(listed.has(t.name), t.name).toBe(true);
      else if (t.monitor) expect(['workday', 'smartrecruiters', 'greenhouse', 'lever', 'ashby']).toContain(t.monitor.ats);
      else expect(t.careersUrl, t.name).toMatch(/^https:\/\//);
      expect(targetCareersUrl(t), t.name).toMatch(/^https:\/\//);
    });
  });

  it('lists the six FCIP communities and reads only boards with an API', () => {
    expect(FCIP_COMMUNITIES).toHaveLength(6);
    expect(monitoredTargets().every((t) => typeof t.monitor === 'object' && t.monitor)).toBe(true);
    expect(targetCareersUrl(td)).toBe('https://td.wd3.myworkdayjobs.com/TD_Bank_Careers');
  });
});

describe('Workday adapter', () => {
  it('provinceFrom reads names, cities, slugs and exact-case codes (not Skåne or US states)', () => {
    expect(provinceFrom('Dieppe New Brunswick')).toBe('NB');
    expect(provinceFrom('NB Moncton')).toBe('NB');
    expect(provinceFrom('Toronto, ON, CAN')).toBe('ON');
    expect(provinceFrom('Brossard Qubec')).toBe('QC');
    expect(provinceFrom('Montreal, QC, ca')).toBe('QC');
    expect(provinceFrom('Remote, Canada')).toBe('CA');
    expect(provinceFrom('Malmö, Skåne County, se')).toBeNull();
    expect(provinceFrom('Monroe, New York')).toBeNull();
    expect(provinceFrom('London, United Kingdom')).toBeNull();
  });

  it('dates "Posted …" / "Publié …" labels', () => {
    expect(postedAtFromWorkday('Posted Today', NOW)).toBe('2026-12-01T12:00:00.000Z');
    expect(postedAtFromWorkday('Posted 6 Days Ago', NOW)).toBe('2026-11-25T12:00:00.000Z');
    expect(postedAtFromWorkday('Publié il y a 30+ jours', NOW)).toBe('2026-11-01T12:00:00.000Z');
    expect(postedAtFromWorkday('', NOW)).toBeNull();
  });

  it('normalizes Canadian bilingual postings and drops senior / foreign / off-track ones', () => {
    const raw = (title, locationsText, path = '/job/Dieppe-New-Brunswick/Rep_R_1') => ({ title, locationsText, externalPath: path, postedOn: 'Posted Today', bulletFields: ['R_1'] });
    const job = normalizeWorkdayPosting(raw('Bilingual Insurance Advisor', '3 Locations'), td, { now: NOW });
    expect(job).toMatchObject({
      id: 'workday:td:R_1',
      source: 'target',
      targetId: 'td',
      company: 'TD Bank',
      track: 'support',
      location: 'Dieppe New Brunswick, NB',
      province: 'NB',
      frenchHint: true,
      url: 'https://td.wd3.myworkdayjobs.com/en-US/TD_Bank_Careers/job/Dieppe-New-Brunswick/Rep_R_1'
    });
    expect(normalizeWorkdayPosting(raw('Bilingual Contact Center Rep II', 'Markham, Ontario'), td).location).toBe('Markham, Ontario');
    expect(normalizeWorkdayPosting(raw('Senior Manager, Bilingual Support', 'Toronto, Ontario'), td)).toBeNull();
    expect(normalizeWorkdayPosting(raw('Relationship Banker - Bilingual (Spanish)', 'Morristown, New Jersey', '/job/Morristown-New-Jersey/x'), td)).toBeNull();
    expect(normalizeWorkdayPosting(raw('Conseiller juridique', 'Toronto, ON'), td)).toBeNull();
  });

  it('posts each search to the board, retries once on HTTP 429 and dedupes', async () => {
    const posting = { title: 'Bilingual Customer Service Representative', locationsText: 'Moncton, New Brunswick', externalPath: '/job/Moncton/CSR_R_9', bulletFields: ['R_9'] };
    const responses = [json({}, 429), json({ jobPostings: [posting] }), json({ jobPostings: [posting] })];
    const fetchImpl = vi.fn(async () => responses.shift());
    const jobs = await fetchWorkdayTargetJobs(td, { fetchImpl, delayMs: 1 });
    expect(jobs).toHaveLength(1);
    expect(fetchImpl).toHaveBeenCalledTimes(3);
    const [url, init] = fetchImpl.mock.calls[0];
    expect(url).toBe('https://td.wd3.myworkdayjobs.com/wday/cxs/td/TD_Bank_Careers/jobs');
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body)).toMatchObject({ searchText: 'bilingual', limit: 20 });
    expect(init.headers['User-Agent']).toMatch(/Mozilla/);
  });

  it('fetchTargetJobs keeps going when one board fails', async () => {
    const targets = [
      td,
      { ...td, id: 'broken', name: 'Broken', monitor: { ats: 'workday', tenant: 'broken', wd: 'wd3', site: 'x' } }
    ];
    const fetchImpl = vi.fn(async (url) =>
      url.includes('broken') ? json({}, 500) : json({ jobPostings: [{ title: 'Bilingual Customer Service Agent', locationsText: 'Ottawa, ON', externalPath: '/job/Ottawa/a', bulletFields: ['A'] }] })
    );
    const { jobs, errors } = await fetchTargetJobs({ fetchImpl, targets, delayMs: 0 });
    expect(jobs.map((j) => j.id)).toEqual(['workday:td:A']);
    expect(errors).toEqual(['Broken: HTTP 500']);
  });
});

describe('remote boards and Job Bank provinces', () => {
  it('remoteLocations keeps worldwide, Canada and Brazil; drops US/Europe-only', () => {
    expect(remoteLocations('Anywhere in the World')).toEqual([]);
    expect(remoteLocations('Canada Only')).toEqual(['Canada']);
    expect(remoteLocations('North America Only')).toEqual(['Canada', 'United States']);
    expect(remoteLocations('Europe, Latin America, Canada')).toEqual(['LATAM', 'Canada']);
    expect(remoteLocations('USA Only')).toBeNull();
    expect(remoteLocations('UK Only')).toBeNull();
    expect(remoteLocations('')).toBeNull();
  });

  it('parses the We Work Remotely RSS and keeps titles that fit a track', () => {
    const item = (title, region) => `<item><title>${title}</title><region>${region}</region><link>https://weworkremotely.com/remote-jobs/${encodeURIComponent(title)}</link><pubDate>Mon, 30 Nov 2026 10:00:00 +0000</pubDate><description>&lt;p&gt;Help customers&lt;/p&gt;</description></item>`;
    const xml = `<rss><channel>${item('Acme: Customer Support Specialist', 'Canada Only')}${item('Acme: Senior Support Engineer', 'Anywhere in the World')}${item('Acme: Support Agent', 'USA Only')}</channel></rss>`;
    const jobs = parseWwrFeed(xml, 'support');
    expect(jobs).toHaveLength(1);
    expect(jobs[0]).toMatchObject({ source: 'wwr', title: 'Customer Support Specialist', company: 'Acme', locations: ['Canada'], track: 'support', description: 'Help customers' });
  });

  it('normalizes Working Nomads and Remote OK postings open to Canada', () => {
    expect(normalizeWorkingNomadsJob({ url: 'https://www.workingnomads.com/jobs/a', title: 'Customer Support Representative', category_name: 'Customer Success', location: 'USA, Canada' })).toMatchObject({ track: 'support', locations: ['Canada', 'United States'] });
    expect(normalizeWorkingNomadsJob({ url: 'https://www.workingnomads.com/jobs/b', title: 'Senior Back-end Developer', category_name: 'Development', location: 'Global' })).toBeNull();
    expect(normalizeRemoteOkJob({ id: 1, url: 'https://remoteok.com/remote-jobs/1', position: 'Bilingual French Support Representative', company: 'Sutherland', location: 'Canada Only' })).toMatchObject({ id: 'remoteok:1', track: 'support', locations: ['Canada'] });
    expect(normalizeRemoteOkJob({ id: 2, url: 'https://remoteok.com/remote-jobs/2', position: 'Support Engineer', location: 'US Only' })).toBeNull();
  });

  it('builds Job Bank feed URLs with an optional province', () => {
    expect(jobBankFeedUrl({ q: 'bilingual', prov: 'NB' })).toMatch(/searchstring=bilingual&fprov=NB&sort=D$/);
    expect(jobBankFeedUrl({ q: 'web developer' })).toMatch(/searchstring=web%20developer&sort=D$/);
  });
});

describe('target alerts on the device', () => {
  const posting = (id, extra = {}) => ({
    id,
    source: 'target',
    track: 'support',
    title: 'Bilingual Customer Service Representative',
    company: 'TD Bank',
    targetId: 'td',
    url: 'https://example.com/' + id,
    location: 'Moncton, NB',
    province: 'NB',
    locations: ['Canada'],
    frenchHint: true,
    description: '',
    remote: false,
    status: 'new',
    firstSeenAt: '2026-12-01T10:00:00.000Z',
    ...extra
  });

  it('matches targets by server tag or by company name / alias', () => {
    expect(matchTarget({ targetId: 'medavie' }).name).toBe('Medavie');
    expect(matchTarget({ company: 'Medavie Blue Cross' }).id).toBe('medavie');
    expect(matchTarget({ company: 'wealthsimple' }).id).toBe('wealthsimple');
    expect(matchTarget({ company: 'Acme' })).toBeNull();
  });

  it('alerts only for followed targets, profile tracks, outside Québec and after the last look', () => {
    const classified = classifyWithTargets(
      [
        posting('a'),
        posting('b', { location: 'Brossard, Québec', province: 'QC' }),
        posting('c', { title: 'Senior Manager, Customer Service' }),
        posting('d', { company: 'Medavie', targetId: 'medavie', firstSeenAt: '2026-11-20T10:00:00.000Z' }),
        posting('e', { company: 'Acme', targetId: undefined })
      ],
      profile
    );
    expect(classified.find((j) => j.id === 'a').immigration.status).toBe('francophone-mobility');
    expect(pendingTargetAlerts(classified, profile).map((j) => j.id)).toEqual(['a', 'd']);
    expect(pendingTargetAlerts(classified, { ...profile, targetsSeenAt: '2026-11-25T00:00:00.000Z' }).map((j) => j.id)).toEqual(['a']);
    expect(pendingTargetAlerts(classified, { ...profile, followedTargets: ['medavie'] }).map((j) => j.id)).toEqual(['d']);
    expect(isTargetAlertJob(classified[0], { ...profile, tracks: ['marketing'] })).toBe(false);
    expect(newAlertsFromRefresh(classified, profile, ['d', 'e']).map((j) => j.id)).toEqual(['d']);
    expect(summarizeAlertCompanies(pendingTargetAlerts(classified, profile))).toBe('TD Bank (1), Medavie (1)');
    expect(followedTargetIds({ followedTargets: null }).size).toBe(TARGET_COMPANIES.length);
  });

  it('targetStats counts postings per company and buildFeed filters by target or company', () => {
    const classified = classifyWithTargets([posting('a'), posting('b', { location: 'Montréal, QC', province: 'QC' }), posting('x', { company: 'Acme', targetId: undefined, title: 'Customer Support Agent', locations: [], remote: true })], profile);
    const stats = targetStats(classified, profile);
    expect(stats.get('td')).toMatchObject({ total: 2, outsideQuebec: 1, alerts: 1 });
    expect(sortTargets(TARGET_COMPANIES, stats)[0].id).toBe('td');
    expect(buildFeed(classified, profile, { onlyTargets: true }).map((j) => j.id)).toEqual(['a']);
    expect(buildFeed(classified, profile, { company: 'TD Bank' }).map((j) => j.id).sort()).toEqual(['a', 'b']);
  });

  it('renders the target view with status, follow buttons and the province guide', () => {
    const classified = classifyWithTargets([posting('a')], profile);
    const html = renderToString(
      <TargetCompaniesView classified={classified} profile={profile} newTargetIds={new Set(['td'])} onToggleFollow={() => {}} onToggleNotify={() => {}} onShowCompany={() => {}} now={new Date(NOW)} />
    );
    expect(html).toContain('Empresas-alvo para a Mobilidade Francófona');
    expect(html).toContain('Contratando: 1 vaga(s) da sua área fora do Québec');
    expect(html).toContain('Nova vaga');
    expect(html).toContain('Seguindo');
    expect(html).toContain('Sem API pública');
    expect(html).toContain('Sudbury (ON)');
    expect(html).toContain('NCLC 5');
  });

  it('marks target postings in the feed', () => {
    const [job] = classifyWithTargets([posting('a')], profile);
    expect(renderToString(<JobPost job={job} isTarget onStatusChange={() => {}} />)).toContain('Empresa-alvo');
    expect(renderToString(<JobPost job={job} onStatusChange={() => {}} />)).not.toContain('Empresa-alvo');
  });
});
