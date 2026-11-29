import { describe, it, expect } from 'vitest';

async function load() {
  const dbMod = await import('../src/services/db.js');
  await dbMod.initDatabase();
  const proofs = await import('../src/services/studyProofs.js');
  return { dbMod, proofs };
}
const jpeg = (n = 1024) => new Uint8Array(n).fill(9).buffer;

describe('study proofs', () => {
  it('saves a proof with its photo and verdict and lists it by date', async () => {
    const { dbMod, proofs } = await load();
    const saved = await proofs.saveStudyProof({ pillar: 'dictionary', photo: jpeg(), aiVerdict: { verified: true, handwritten: true }, dateStr: '2026-11-29' });
    expect(saved.id).toBeDefined();
    expect(saved.size).toBe(1024);
    const list = await proofs.listProofsForDate('2026-11-29');
    expect(list).toHaveLength(1);
    expect(list[0].aiVerdict.verified).toBe(true);
    expect(proofs.proofToBlob(list[0]).size).toBe(1024);
    dbMod.db.close();
  });

  it('rejects unknown steps and missing photos', async () => {
    const { dbMod, proofs } = await load();
    await expect(proofs.saveStudyProof({ pillar: 'tcf', photo: jpeg() })).rejects.toThrow(/Etapa desconhecida/);
    await expect(proofs.saveStudyProof({ pillar: 'cartoon', photo: null })).rejects.toThrow(/Foto/);
    dbMod.db.close();
  });

  it('builds the study diary with proofs and emergency passes, newest first', async () => {
    const { dbMod, proofs } = await load();
    await proofs.saveStudyProof({ pillar: 'dictionary', photo: jpeg(), dateStr: '2026-11-27' });
    await proofs.saveStudyProof({ pillar: 'cartoon', photo: jpeg(), dateStr: '2026-11-27' });
    await proofs.activateEmergencyPass('Viagem a trabalho o dia inteiro', { today: '2026-11-28' });
    const diary = await proofs.listStudyDiary({ today: '2026-11-29' });
    expect(diary.map((d) => d.date)).toEqual(['2026-11-28', '2026-11-27']);
    expect(diary[0].emergencyPass.reason).toBe('Viagem a trabalho o dia inteiro');
    expect(diary[1].proofs.map((p) => p.pillar)).toEqual(['dictionary', 'cartoon']);
    dbMod.db.close();
  });
});

describe('emergency pass', () => {
  it('requires a reason, unlocks today and then waits 7 days', async () => {
    const { dbMod, proofs } = await load();
    await expect(proofs.activateEmergencyPass('cansado', { today: '2026-11-20' })).rejects.toThrow(/pelo menos/);
    const status = await proofs.activateEmergencyPass('Plantão no trabalho até tarde', { today: '2026-11-20' });
    expect(status).toMatchObject({ activeToday: true, available: false, lastUsed: '2026-11-20', nextAvailableDate: '2026-11-27' });
    await expect(proofs.activateEmergencyPass('Outro motivo bem explicado aqui', { today: '2026-11-24' })).rejects.toThrow(/2026-11-27/);
    expect((await proofs.getEmergencyPassStatus('2026-11-27')).available).toBe(true);
    dbMod.db.close();
  });

  it('keeps the pass when a pillar is marked later the same day', async () => {
    const { dbMod, proofs } = await load();
    await proofs.activateEmergencyPass('Consulta médica longa hoje cedo', { today: '2026-11-21' });
    await dbMod.setDailyPillarCompleted('dictionary', { dateStr: '2026-11-21' });
    await dbMod.markDailyProgressFinished({ dateStr: '2026-11-21' });
    const record = await dbMod.getDailyProgress('2026-11-21');
    expect(record.emergencyPass.reason).toBe('Consulta médica longa hoje cedo');
    expect(record.pillars.dictionary).toBe(true);
    dbMod.db.close();
  });
});
