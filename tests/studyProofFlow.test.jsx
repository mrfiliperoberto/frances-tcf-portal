import { describe, it, expect, vi, afterEach } from 'vitest';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { fitWithin, arrayBufferToBase64 } from '../src/services/imageCompress.js';
import { normalizeNotebookCheck, GeminiResponseError } from '../src/services/geminiValidation.js';

const DAY = '2026-11-29';
const photo = () => ({ buffer: new Uint8Array(2048).fill(7).buffer, width: 960, height: 1280, mimeType: 'image/jpeg' });

async function load() {
  const dbMod = await import('../src/services/db.js');
  await dbMod.initDatabase();
  const flow = await import('../src/services/studyProofFlow.js');
  const gate = await import('../src/services/studyGate.js');
  return { dbMod, flow, gate };
}

afterEach(() => vi.unstubAllGlobals());

describe('photo helpers', () => {
  it('fitWithin scales down to the max side and never upscales', () => {
    expect(fitWithin(4000, 3000, 1280)).toEqual({ width: 1280, height: 960 });
    expect(fitWithin(800, 600, 1280)).toEqual({ width: 800, height: 600 });
  });

  it('arrayBufferToBase64 encodes bytes', () => {
    expect(arrayBufferToBase64(new TextEncoder().encode('caderno').buffer)).toBe(btoa('caderno'));
  });
});

describe('normalizeNotebookCheck', () => {
  it('coerces booleans and fills feedback', () => {
    expect(normalizeNotebookCheck({ handwritten: 'true', mentionsTopic: false, feedback: ' Ótimas anotações! ' })).toEqual({
      handwritten: true,
      mentionsTopic: false,
      feedback: 'Ótimas anotações!'
    });
    expect(normalizeNotebookCheck({ handwritten: false }).feedback).toMatch(/Não encontrei/);
    expect(() => normalizeNotebookCheck({ foo: 1 })).toThrow(GeminiResponseError);
  });
});

describe('verifyNotebookPhoto', () => {
  it('sends the JPEG inline with the step and topic and parses the verdict', async () => {
    const svc = await import('../src/services/geminiService.js');
    svc.setGeminiApiKey('test-key-not-real');
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ candidates: [{ content: { parts: [{ text: '{"handwritten":true,"mentionsTopic":true,"feedback":"Vi a palavra bonjour."}' }] } }] })
    });
    vi.stubGlobal('fetch', fetchMock);
    const verdict = await svc.verifyNotebookPhoto({ base64Jpeg: 'AAAA', stepLabel: 'Dicionário Diário', topicHint: 'bonjour' });
    expect(verdict).toEqual({ handwritten: true, mentionsTopic: true, feedback: 'Vi a palavra bonjour.' });
    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(body.contents[0].parts[0].inlineData).toEqual({ mimeType: 'image/jpeg', data: 'AAAA' });
    expect(body.systemInstruction.parts[0].text).toContain('bonjour');
    expect(body.systemInstruction.parts[0].text).toContain('Dicionário Diário');
  });
});

describe('submitStudyProof', () => {
  it('enforces the order of the steps', async () => {
    const { dbMod, flow } = await load();
    await expect(flow.submitStudyProof({ pillar: 'cartoon', compressed: photo(), dateStr: DAY, hasKey: false })).rejects.toThrow(/Dicionário Diário/);
    dbMod.db.close();
  });

  it('without a key: accepts unverified, saves the photo, completes the step and notifies the gate', async () => {
    const { dbMod, flow, gate } = await load();
    const listener = vi.fn();
    const unsubscribe = gate.subscribeStudyGate(listener);
    const result = await flow.submitStudyProof({ pillar: 'dictionary', compressed: photo(), dateStr: DAY, hasKey: false });
    unsubscribe();
    expect(result.status).toBe('accepted');
    expect(result.aiVerdict).toBeNull();
    expect(result.progress.pillars.dictionary).toBe(true);
    expect(listener).toHaveBeenCalled();
    const proofs = await dbMod.db.studyProofs.toArray();
    expect(proofs).toHaveLength(1);
    expect(proofs[0].photo.byteLength).toBe(2048);
    dbMod.db.close();
  });

  it('with a key: rejects a photo without handwriting and does not complete the step', async () => {
    const { dbMod, flow } = await load();
    const verify = vi.fn().mockResolvedValue({ handwritten: false, mentionsTopic: false, feedback: 'É uma foto de tela.' });
    const result = await flow.submitStudyProof({ pillar: 'dictionary', compressed: photo(), dateStr: DAY, hasKey: true, verify, topicHint: 'bonjour' });
    expect(result).toMatchObject({ status: 'rejected', aiVerdict: { feedback: 'É uma foto de tela.' } });
    expect(verify.mock.calls[0][0]).toMatchObject({ stepLabel: 'Dicionário Diário', topicHint: 'bonjour' });
    expect(await dbMod.db.studyProofs.count()).toBe(0);
    expect((await dbMod.getDailyProgress(DAY))?.pillars?.dictionary ?? false).toBe(false);
    dbMod.db.close();
  });

  it('with a key: accepts and marks verified when the AI finds handwritten notes', async () => {
    const { dbMod, flow } = await load();
    const verify = vi.fn().mockResolvedValue({ handwritten: true, mentionsTopic: true, feedback: 'Ok' });
    const result = await flow.submitStudyProof({ pillar: 'dictionary', compressed: photo(), dateStr: DAY, hasKey: true, verify });
    expect(result.status).toBe('accepted');
    expect(result.aiVerdict.verified).toBe(true);
    expect((await dbMod.db.studyProofs.toArray())[0].aiVerdict.verified).toBe(true);
    dbMod.db.close();
  });

  it('if the AI call fails, accepts the photo as unverified (never locks the user out)', async () => {
    const { dbMod, flow } = await load();
    const verify = vi.fn().mockRejectedValue(new Error('HTTP 429 quota'));
    const result = await flow.submitStudyProof({ pillar: 'dictionary', compressed: photo(), dateStr: DAY, hasKey: true, verify });
    expect(result.status).toBe('accepted');
    expect(result.aiVerdict).toMatchObject({ verified: false, error: 'HTTP 429 quota' });
    dbMod.db.close();
  });
});

describe('UI', () => {
  it('StudyProofModal asks for the notebook photo and shows the topic', async () => {
    const { StudyProofModal } = await import('../src/features/dashboard/StudyProofModal.jsx');
    const pillar = { id: 'dictionary', badge: 'Pilar 1', title: 'A Palavra do Dia', topicTitle: 'bonjour — bom dia', notebookSubject: 'Matéria 1' };
    const html = renderToString(<StudyProofModal isOpen pillar={pillar} />);
    expect(html).toContain('Tirar foto / escolher foto do caderno');
    expect(html).toContain('bonjour — bom dia');
    expect(html).toContain('capture="environment"');
    expect(html).toContain('Enviar comprovação');
    expect(renderToString(<StudyProofModal isOpen={false} pillar={pillar} />)).toBe('');
  });

  it('StudyDiary lists days with proofs (verified or not) and emergency passes', async () => {
    const { StudyDiary } = await import('../src/features/dashboard/StudyDiary.jsx');
    const entries = [
      { date: '2026-11-29', emergencyPass: null, proofs: [{ id: 1, pillar: 'dictionary', photo: new Uint8Array(4).buffer, aiVerdict: { verified: true } }, { id: 2, pillar: 'cartoon', photo: new Uint8Array(4).buffer, aiVerdict: null }] },
      { date: '2026-11-28', emergencyPass: { reason: 'Viagem a trabalho o dia todo' }, proofs: [] }
    ];
    const html = renderToString(<StudyDiary initialEntries={entries} />);
    expect(html).toContain('Diário de estudos');
    expect(html).toContain('verificada pela IA');
    expect(html).toContain('não verificada');
    expect(html).toContain('Viagem a trabalho o dia todo');
  });

  it('the dashboard uses the photo proof (no more "Sim, já anotei")', async () => {
    const { readFileSync } = await import('node:fs');
    const { fileURLToPath } = await import('node:url');
    const src = readFileSync(fileURLToPath(new URL('../src/features/dashboard/DailyDashboard.jsx', import.meta.url)), 'utf-8');
    expect(src).toContain('<StudyProofModal');
    expect(src).toContain('<StudyDiary');
    expect(src).not.toContain('Sim, já anotei');
  });
});

describe('EmergencyPassCard (SSR)', () => {
  it('offers the pass when available, shows the next date when used, and hides after the 4 steps', async () => {
    const { EmergencyPassCard } = await import('../src/features/dashboard/EmergencyPassCard.jsx');
    const available = { available: true, activeToday: false, lastUsed: null, nextAvailableDate: '2026-11-29' };
    expect(renderToString(<EmergencyPassCard initialStatus={available} />)).toContain('Hoje não consigo seguir a trilha');
    const used = { available: false, activeToday: false, lastUsed: '2026-11-25', nextAvailableDate: '2026-12-02' };
    const usedHtml = renderToString(<EmergencyPassCard initialStatus={used} />);
    expect(usedHtml).toContain('próximo fica disponível em');
    expect(usedHtml).toContain('02/12');
    const active = { available: false, activeToday: true, lastUsed: '2026-11-29', nextAvailableDate: '2026-12-06' };
    expect(renderToString(<EmergencyPassCard initialStatus={active} />)).toContain('Passe de emergência ativo hoje');
    expect(renderToString(<EmergencyPassCard initialStatus={available} allStepsDone />)).toBe('');
  });
});
