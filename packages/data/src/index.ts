/**
 * @asnawiyyah/data
 * Wadah terpusat untuk data statis (Manaqib, Maulid Diba'i, Qasidah Burdah, Tahlil & Yasin).
 */
export const DATA_SOURCES = [
  'manaqib',
  'maulid-dibai',
  'qasidah-burdah',
  'tahlil-yasin',
] as const;

export type DataSourceKey = (typeof DATA_SOURCES)[number];

export { dataManaqib } from './manaqib';
export { maulidDibai } from './maulid-dibai';
export { qasidahBurdah } from './qasidah-burdah';
export { dataTahlil } from './tahlil-yasin';
