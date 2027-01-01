/**
 * @asnawiyyah/data
 * Wadah terpusat untuk data statis (Manaqib, Maulid Diba'i, Qasidah Burdah, Tahlil & Yasin).
 * Di Fase 1 ini baru disiapkan sebagai kerangka export; file sumber saat ini masih berada
 * di root (data-manaqib.js, data-maulid-dibai.js, data-qasidah-burdah.js, data-tahlil-yasin.js).
 */
export const DATA_SOURCES = [
  'manaqib',
  'maulid-dibai',
  'qasidah-burdah',
  'tahlil-yasin',
] as const;

export type DataSourceKey = (typeof DATA_SOURCES)[number];
