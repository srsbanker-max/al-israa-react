/** مصحف القراءات العشر — تلاوات من mp3quran، ونص عثماني من alquran.cloud */

import { SURAH_AR, mushafPageSrcs, ayahAudioSrc } from "./mushafPlayer.js";
import { AYAH_COUNTS, stripBasmala } from "./muhaffiz.js";
import {
  HAFS_PAGE_MOSHAF,
  HAFS_SHAPE_FALLBACK,
  buildShapes,
  buildUnits,
  cleanRows,
} from "./ayahTiming.js";
import { UNIT_GROUPS } from "./ayahUnitsMap.js";

export { SURAH_AR, mushafPageSrcs, stripBasmala };

const ALL = Array.from({ length: 114 }, (_, i) => i + 1);

/** الروايات المتوفّرة بتلاوة كاملة أو شبه كاملة من مصدر عام موثوق */
export const QIRAAT = [
  { id: "hafs", ar: "حفص عن عاصم", reciter: "محمود خليل الحصري", server: "https://server13.mp3quran.net/husr/", moshafId: 118, ayahFolder: "Husary_128kbps" },
  { id: "qalun", ar: "قالون عن نافع", reciter: "محمود خليل الحصري", server: "https://server13.mp3quran.net/husr/Rewayat-Qalon-A-n-Nafi/", moshafId: 270 },
  { id: "warsh", ar: "ورش عن نافع", reciter: "محمود خليل الحصري", server: "https://server13.mp3quran.net/husr/Rewayat-Warsh-A-n-Nafi/", moshafId: 120 },
  { id: "bazzi", ar: "البزي عن ابن كثير", reciter: "عكاشة كميني", server: "https://server16.mp3quran.net/okasha/Rewayat-Albizi-A-n-Ibn-Katheer/", moshafId: 296 },
  { id: "qunbul", ar: "قنبل عن ابن كثير", reciter: "أحمد ديبان", server: "https://server16.mp3quran.net/deban/Rewayat-Qunbol-A-n-Ibn-Katheer/", moshafId: 278 },
  { id: "duri-amr", ar: "الدوري عن أبي عمرو", reciter: "محمود خليل الحصري", server: "https://server13.mp3quran.net/husr/Rewayat-Aldori-A-n-Abi-Amr/", moshafId: 269 },
  { id: "susi", ar: "السوسي عن أبي عمرو", reciter: "عبدالرشيد صوفي", server: "https://server16.mp3quran.net/soufi/Rewayat-Assosi-A-n-Abi-Amr/", moshafId: 65 },
  { id: "hisham", ar: "هشام عن ابن عامر", reciter: "أحمد ديبان", server: "https://server16.mp3quran.net/deban/Rewayat-Hesham-A-n-Abi-A-mer/", moshafId: 312, surahs: [1, 2, 3, 4, 5, 6, 7, 8, 9, 13, 85, 90, 92, 93, 94, 95, 99, 100, 101, 103, 105, 107, 108, 110, 112, 113, 114] },
  { id: "dhakwan", ar: "ابن ذكوان عن ابن عامر", reciter: "مفتاح السلطني", server: "https://server14.mp3quran.net/muftah_sultany/Rewayat_Ibn-Thakwan-A-n-Ibn-Amer/", moshafId: 196 },
  { id: "shuba", ar: "شعبة عن عاصم", reciter: "علي بن عبد الرحمن الحذيفي", server: "https://server9.mp3quran.net/hthfi/Rewayat-Sho-bah-A-n-Asim/", moshafId: 305 },
  { id: "khalaf", ar: "خلف عن حمزة", reciter: "عبدالرشيد صوفي", server: "https://server16.mp3quran.net/soufi/Rewayat-Khalaf-A-n-Hamzah/", moshafId: 64 },
  { id: "duri-kisai", ar: "الدوري عن الكسائي", reciter: "محمد عبدالحكيم العبدالله", server: "https://server9.mp3quran.net/abdullah/Rewayat-AlDorai-A-n-Al-Kisa-ai/", moshafId: 117 },
  { id: "yaqub", ar: "يعقوب (رويس وروح)", reciter: "ياسر المزروعي", server: "https://server9.mp3quran.net/mzroyee/", moshafId: 95 },
  { id: "jammaz", ar: "ابن جماز عن أبي جعفر", reciter: "أحمد ديبان", server: "https://server16.mp3quran.net/deban/Rewayat-Ibn-Jammaz-A-n-Abi-Ja-far/", moshafId: 313, surahs: [1, 93, 100, 102, 103, 109, 110, 111, 112, 113, 114] },
];

export function qiraatById(id) {
  return QIRAAT.find((q) => q.id === id) || QIRAAT[0];
}

export function surahsFor(q) {
  return q?.surahs || ALL;
}

export function hasSurah(q, surah) {
  return surahsFor(q).includes(Number(surah));
}

export function surahAudioSrc(server, surah) {
  return `${server}${String(surah).padStart(3, "0")}.mp3`;
}

export function timingUrl(moshafId, surah) {
  return `https://www.mp3quran.net/api/v3/ayat_timing?surah=${surah}&read=${moshafId}`;
}

export function ayahClipSrc(folder, surah, ayah) {
  return ayahAudioSrc(folder, surah, ayah);
}

export async function loadSurahUthmani(surah) {
  const res = await fetch(`https://api.alquran.cloud/v1/surah/${surah}/quran-uthmani`);
  if (!res.ok) throw new Error("surah");
  const json = await res.json();
  const ayahs = Array.isArray(json?.data?.ayahs) ? json.data.ayahs : [];
  return ayahs.map((a) => ({
    ayah: a.numberInSurah || 1,
    text: stripBasmala(a.text, surah, a.numberInSurah),
    page: Number(a.page) || 1,
  }));
}

export async function loadPageUthmani(page) {
  const res = await fetch(`https://api.alquran.cloud/v1/page/${page}/quran-uthmani`);
  if (!res.ok) throw new Error("page");
  const json = await res.json();
  const ayahs = Array.isArray(json?.data?.ayahs) ? json.data.ayahs : [];
  return ayahs.map((a) => ({
    surah: a.surah?.number || 1,
    ayah: a.numberInSurah || 1,
    text: stripBasmala(a.text, a.surah?.number, a.numberInSurah),
    page: Number(a.page) || page,
  }));
}

const rowsCache = new Map();

function loadRows(moshafId, surah) {
  if (!moshafId) return Promise.resolve([]);
  const key = `${moshafId}:${surah}`;
  if (!rowsCache.has(key)) {
    const p = fetch(timingUrl(moshafId, surah))
      .then((res) => (res.ok ? res.json() : []))
      .then(cleanRows)
      .catch(() => {
        rowsCache.delete(key);
        return [];
      });
    rowsCache.set(key, p);
  }
  return rowsCache.get(key);
}

/**
 * مزامنة سورة لرواية: units = مقاطع التلاوة مقابل آيات حفص (فارغة إن لم يُنشر توقيت)،
 * shapes = مضلّعات التظليل على صفحة حفص.
 */
export async function loadRecitationSync(moshafId, surah) {
  const s = Number(surah);
  const count = AYAH_COUNTS[s - 1] || 0;
  const [own, hafs] = await Promise.all([
    moshafId && moshafId !== HAFS_PAGE_MOSHAF ? loadRows(moshafId, s) : Promise.resolve(null),
    loadRows(HAFS_PAGE_MOSHAF, s),
  ]);
  const rows = own || hafs;
  const units = buildUnits(rows, count, UNIT_GROUPS[moshafId]?.[s]);
  let shapes = buildShapes(count, hafs, rows);
  if (shapes.length < count) shapes = buildShapes(count, hafs, rows, await loadRows(HAFS_SHAPE_FALLBACK, s));
  return { units, shapes };
}
