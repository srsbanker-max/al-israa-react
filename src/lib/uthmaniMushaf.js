/** فهرس روايات المصحف العثماني — النص من alquran.cloud (رسم عثماني)، والتلاوة من mp3quran عند التوفّر */
import { QIRAAT } from "./qiraatMushaf.js";

export const UTHMANI_RIWAYAT = [
  ...QIRAAT,
  { id: "khallad", ar: "خلاد عن حمزة" },
  { id: "harith", ar: "أبو الحارث عن الكسائي" },
  { id: "wardan", ar: "ابن وردان عن أبي جعفر" },
  { id: "ruways", ar: "رويس عن يعقوب الحضرمي" },
  { id: "rawh", ar: "روح عن يعقوب الحضرمي" },
  { id: "ishaq", ar: "إسحاق الوراق عن خلف البزار" },
  { id: "idris", ar: "إدريس الحداد عن خلف البزار" },
];

export function uthmaniById(id) {
  return UTHMANI_RIWAYAT.find((r) => r.id === id) || UTHMANI_RIWAYAT[0];
}

export function hasAudio(r) {
  return Boolean(r?.server);
}
