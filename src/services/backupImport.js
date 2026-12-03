/**
 * Restores a backup made with "Exportar JSON" (services/dbBackup.js) into this device.
 *
 * Records are merged by key: the backup's copy replaces the local one with the same key, and
 * nothing local is deleted. Imported records count as changes, so the progress sync sends them
 * to the other devices. App content tables (videos, cartoons) are skipped: they come from the app.
 */
import { db, ensureDbOpen } from './db';
import { binaryJsonReviver } from './dbBackup';

export const SKIPPED_STORES = Object.freeze(['cartoonEpisodes', 'videoLessons']);

/** Parses the backup text. Throws an Error with a Portuguese message when it is not a backup. */
export function parseBackup(text) {
  let data;
  try {
    data = JSON.parse(text, binaryJsonReviver);
  } catch {
    throw new Error('O arquivo não é um JSON válido.');
  }
  if (!data || typeof data !== 'object' || !data.stores || typeof data.stores !== 'object') {
    throw new Error('O arquivo não parece um backup deste app (falta a lista de dados).');
  }
  return data;
}

/** Imports a parsed backup. Returns { [storeName]: count } of the records written. */
export async function importBackup(data) {
  await ensureDbOpen();
  const counts = {};
  for (const [storeName, store] of Object.entries(data.stores)) {
    if (SKIPPED_STORES.includes(storeName)) continue;
    const table = db.tables.find((t) => t.name === storeName);
    if (!table || !Array.isArray(store?.records)) continue;
    const values = store.records.map((entry) => entry?.value).filter((value) => value && typeof value === 'object');
    const keyPath = table.schema.primKey.keyPath;
    const withKeys = values.filter((value) => typeof keyPath !== 'string' || (value[keyPath] !== undefined && value[keyPath] !== null));
    if (withKeys.length === 0) continue;
    await table.bulkPut(withKeys);
    counts[storeName] = withKeys.length;
  }
  return counts;
}

/** Reads a File chosen by the user and imports it. */
export async function importBackupFile(file) {
  const text = await file.text();
  return importBackup(parseBackup(text));
}
