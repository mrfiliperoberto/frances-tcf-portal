/** Browser-side photo compression for study proofs (notebook photos). */

export const PROOF_MAX_SIDE = 1280;
export const PROOF_JPEG_QUALITY = 0.72;
export const MAX_INPUT_BYTES = 25 * 1024 * 1024;

/** Width/height scaled to fit inside `maxSide` (never upscales). */
export function fitWithin(width, height, maxSide = PROOF_MAX_SIDE) {
  const w = Math.max(1, Math.round(Number(width) || 1));
  const h = Math.max(1, Math.round(Number(height) || 1));
  const scale = Math.min(1, maxSide / Math.max(w, h));
  return { width: Math.round(w * scale), height: Math.round(h * scale) };
}

/** ArrayBuffer -> base64 (no data: prefix), chunked to avoid call-stack limits. */
export function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

/**
 * Compresses an image File into a JPEG.
 * Returns { buffer: ArrayBuffer, width, height, mimeType: 'image/jpeg' }.
 */
export async function compressImageFile(file, { maxSide = PROOF_MAX_SIDE, quality = PROOF_JPEG_QUALITY } = {}) {
  if (!file || !String(file.type || '').startsWith('image/')) throw new Error('Escolha um arquivo de imagem (foto do caderno).');
  if (file.size > MAX_INPUT_BYTES) throw new Error('A foto é grande demais (máximo 25 MB).');

  const bitmap = await createImageBitmap(file);
  const { width, height } = fitWithin(bitmap.width, bitmap.height, maxSide);
  const canvas = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(width, height) : Object.assign(document.createElement('canvas'), { width, height });
  const ctx = canvas.getContext('2d');
  ctx.drawImage(bitmap, 0, 0, width, height);
  if (typeof bitmap.close === 'function') bitmap.close();

  const blob = canvas.convertToBlob
    ? await canvas.convertToBlob({ type: 'image/jpeg', quality })
    : await new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Falha ao comprimir a foto.'))), 'image/jpeg', quality));
  return { buffer: await blob.arrayBuffer(), width, height, mimeType: 'image/jpeg' };
}
