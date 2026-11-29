/**
 * Submits the notebook photo that proves a study step and, when accepted, completes the step.
 *
 * - The steps follow STUDY_STEPS order: a step cannot be proven before the previous one.
 * - With a Gemini key the photo is checked (handwritten notes? today's topic?). No handwriting
 *   -> rejected, with the AI's explanation. If the AI call itself fails (offline, quota), the photo
 *   is accepted as "não verificada", so a technical problem never locks the user out.
 * - Without a key the photo is accepted unverified.
 */
import { getDailyProgress, setDailyPillarCompleted, EMPTY_PILLARS } from './db';
import { formatDateYYYYMMDD } from './sm2Algorithm';
import { saveStudyProof } from './studyProofs';
import { STUDY_STEPS, notifyStudyGateChanged } from './studyGate';
import { arrayBufferToBase64 } from './imageCompress';
import { getGeminiApiKey, verifyNotebookPhoto } from './geminiService';

export async function submitStudyProof({
  pillar,
  compressed, // { buffer, width, height, mimeType }
  topicHint = '',
  studyDay = null,
  dateStr = formatDateYYYYMMDD(new Date()),
  verify = verifyNotebookPhoto,
  hasKey = Boolean(getGeminiApiKey())
}) {
  const index = STUDY_STEPS.findIndex((s) => s.pillar === pillar);
  if (index === -1) throw new Error(`Etapa desconhecida: ${pillar}`);
  if (!compressed?.buffer?.byteLength) throw new Error('Envie a foto do caderno.');

  const progress = await getDailyProgress(dateStr);
  const pillars = { ...EMPTY_PILLARS, ...(progress?.pillars || {}) };
  const missing = STUDY_STEPS.slice(0, index).find((s) => !pillars[s.pillar]);
  if (missing) throw new Error(`Comprove primeiro: ${missing.label}.`);

  const step = STUDY_STEPS[index];
  let aiVerdict = null;
  if (hasKey) {
    try {
      const check = await verify({ base64Jpeg: arrayBufferToBase64(compressed.buffer), stepLabel: step.label, topicHint });
      aiVerdict = { ...check, verified: check.handwritten };
      if (!check.handwritten) return { status: 'rejected', aiVerdict };
    } catch (err) {
      aiVerdict = { verified: false, handwritten: null, mentionsTopic: null, feedback: 'Não foi possível verificar com a IA agora; foto aceita sem verificação.', error: err?.message || 'erro' };
    }
  }

  const proof = await saveStudyProof({
    pillar,
    photo: compressed.buffer,
    mimeType: compressed.mimeType || 'image/jpeg',
    width: compressed.width ?? null,
    height: compressed.height ?? null,
    aiVerdict,
    dateStr
  });
  const updated = await setDailyPillarCompleted(pillar, { dateStr, studyDay });
  notifyStudyGateChanged();
  return { status: 'accepted', aiVerdict, proof, progress: updated };
}
