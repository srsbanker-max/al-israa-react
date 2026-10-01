/** المحفّظ الآلي — نص عثماني من مصدر عام، ومطابقة التسميع بعد تجريد التشكيل */

import { SURAH_AR } from "./mushafPlayer.js";

export const AYAH_COUNTS = [
  7, 286, 200, 176, 120, 165, 206, 75, 129, 109, 123, 111, 43, 52, 99, 128, 111, 110, 98, 135,
  112, 78, 118, 64, 77, 227, 93, 88, 69, 60, 34, 30, 73, 54, 45, 83, 182, 88, 75, 85,
  54, 53, 89, 59, 37, 35, 38, 29, 18, 45, 60, 49, 62, 55, 78, 96, 29, 22, 24, 13,
  14, 11, 11, 18, 12, 12, 30, 52, 52, 44, 28, 28, 20, 56, 40, 31, 50, 40, 46, 42,
  29, 19, 36, 25, 22, 17, 19, 26, 30, 20, 15, 21, 11, 8, 8, 19, 5, 8, 8, 11,
  11, 8, 3, 9, 5, 4, 7, 3, 6, 3, 5, 4, 5, 6,
];

export { SURAH_AR };

const HARAKAT = /[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;

export function tokenizeAyah(text) {
  return String(text || "")
    .replace(/\u06D6|\u06D7|\u06D8|\u06D9|\u06DA|\u06DB|\u06DC|\u06DF|\u06E0|\u06E1|\u06E2|\u06E3|\u06E4|\u06E7|\u06E8|\u06EA|\u06EB|\u06EC|\u06ED/g, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

export function normalizeAr(s) {
  return String(s || "")
    .replace(HARAKAT, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/[^ء-ي]/g, "");
}

function levenshtein(a, b) {
  if (a === b) return 0;
  const m = a.length;
  const n = b.length;
  if (!m) return n;
  if (!n) return m;
  const row = new Array(n + 1);
  for (let j = 0; j <= n; j++) row[j] = j;
  for (let i = 1; i <= m; i++) {
    let prev = i - 1;
    row[0] = i;
    for (let j = 1; j <= n; j++) {
      const tmp = row[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + cost);
      prev = tmp;
    }
  }
  return row[n];
}

export function wordsMatch(spoken, expected, level = "medium") {
  const a = normalizeAr(spoken);
  const b = normalizeAr(expected);
  if (!a || !b) return false;
  if (a === b) return true;
  if (level === "hard") return false;
  if (a.length >= 3 && b.length >= 3 && (a.includes(b) || b.includes(a)) && Math.abs(a.length - b.length) <= (level === "easy" ? 3 : 2)) return true;
  const maxLen = Math.max(a.length, b.length);
  const allowed = level === "easy"
    ? (maxLen <= 3 ? 1 : 2)
    : (maxLen <= 6 ? 1 : 2);
  return levenshtein(a, b) <= allowed;
}

export function consumeSpoken(spokenText, expectedWords, fromIndex, level = "medium") {
  const tokens = tokenizeAyah(spokenText).map(normalizeAr).filter((t) => t.length >= (level === "easy" ? 1 : 2));
  let cursor = fromIndex;
  let gained = 0;
  let mistakes = 0;
  for (const tok of tokens) {
    if (cursor >= expectedWords.length) break;
    if (wordsMatch(tok, expectedWords[cursor], level)) {
      cursor += 1;
      gained += 1;
      continue;
    }
    if (level !== "hard" && cursor + 1 < expectedWords.length && wordsMatch(tok, expectedWords[cursor + 1], level)) {
      mistakes += 1;
      cursor += 2;
      gained += 1;
      continue;
    }
    if (tok.length >= 2) mistakes += 1;
  }
  return { cursor, gained, mistakes };
}

const ARABIC_MARKS = /[\u064B-\u065F\u0670\u06D6-\u06ED]/g;
const BASMALA_LETTERS = "\u0628\u0633\u0645 \u0671\u0644\u0644\u0647 \u0671\u0644\u0631\u062D\u0645\u0646 \u0671\u0644\u0631\u062D\u064A\u0645";

/** alquran.cloud يضمّ البسملة لنصّ الآية 1 في غير الفاتحة والتوبة، والتلاوة تبدأ بعدها */
export function stripBasmala(text, surah, ayah) {
  const t = String(text || "").replace(/^\uFEFF/, "");
  if (Number(surah) === 1 || Number(surah) === 9 || Number(ayah) !== 1) return t;
  const words = t.trim().split(/\s+/);
  const head = words.slice(0, 4).join(" ").replace(ARABIC_MARKS, "").replace(/\u0627/g, "\u0671");
  return head === BASMALA_LETTERS ? words.slice(4).join(" ") : t;
}

export async function loadSurahAyahs(surah) {
  const n = Math.min(114, Math.max(1, Number(surah) || 1));
  const res = await fetch(`https://api.alquran.cloud/v1/surah/${n}/quran-uthmani`);
  if (!res.ok) throw new Error("surah");
  const json = await res.json();
  const ayahs = Array.isArray(json?.data?.ayahs) ? json.data.ayahs : [];
  return ayahs.map((a) => {
    const text = stripBasmala(a.text, n, a.numberInSurah);
    return {
      surah: n,
      ayah: a.numberInSurah || 1,
      text,
      words: tokenizeAyah(text),
    };
  });
}

export function speechSupported() {
  return typeof window !== "undefined" && Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
}

export function createSpeech() {
  const Ctor = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Ctor) return null;
  const rec = new Ctor();
  rec.lang = "ar-SA";
  rec.continuous = true;
  rec.interimResults = true;
  rec.maxAlternatives = 3;
  return rec;
}
