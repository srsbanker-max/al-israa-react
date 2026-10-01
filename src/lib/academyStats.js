/** إحصائيات المقرأة — أرقام يحرّرها المشرف العام ونائبه */

export const STATS_EVENT = "israa-academy-stats-update";
export const STATS_STORE_KEY = "academy_stats";

/** num = رمز ISO الرقمي (لربط شكل الدولة في الخريطة)، dial = مفتاح الاتصال الدولي، lon/lat = موضع العلامة */
export const COUNTRY_CATALOG = [
  { code: "SA", ar: "السعودية", en: "Saudi Arabia", num: "682", dial: "966", lon: 44.5, lat: 24.0 },
  { code: "EG", ar: "مصر", en: "Egypt", num: "818", dial: "20", lon: 30.8, lat: 26.8 },
  { code: "AE", ar: "الإمارات", en: "UAE", num: "784", dial: "971", lon: 54.3, lat: 24.0 },
  { code: "JO", ar: "الأردن", en: "Jordan", num: "400", dial: "962", lon: 36.4, lat: 31.0 },
  { code: "KW", ar: "الكويت", en: "Kuwait", num: "414", dial: "965", lon: 47.7, lat: 29.3 },
  { code: "QA", ar: "قطر", en: "Qatar", num: "634", dial: "974", lon: 51.2, lat: 25.3 },
  { code: "BH", ar: "البحرين", en: "Bahrain", num: "048", dial: "973", lon: 50.55, lat: 26.05 },
  { code: "OM", ar: "عُمان", en: "Oman", num: "512", dial: "968", lon: 57.0, lat: 21.0 },
  { code: "YE", ar: "اليمن", en: "Yemen", num: "887", dial: "967", lon: 47.5, lat: 15.6 },
  { code: "IQ", ar: "العراق", en: "Iraq", num: "368", dial: "964", lon: 43.7, lat: 33.2 },
  { code: "SY", ar: "سوريا", en: "Syria", num: "760", dial: "963", lon: 38.5, lat: 35.0 },
  { code: "PS", ar: "فلسطين", en: "Palestine", num: "275", dial: "970", alt: "972", lon: 35.2, lat: 31.9 },
  { code: "LB", ar: "لبنان", en: "Lebanon", num: "422", dial: "961", lon: 35.9, lat: 33.9 },
  { code: "LY", ar: "ليبيا", en: "Libya", num: "434", dial: "218", lon: 17.2, lat: 26.3 },
  { code: "TN", ar: "تونس", en: "Tunisia", num: "788", dial: "216", lon: 9.5, lat: 34.0 },
  { code: "DZ", ar: "الجزائر", en: "Algeria", num: "012", dial: "213", lon: 2.6, lat: 28.0 },
  { code: "MA", ar: "المغرب", en: "Morocco", num: "504", dial: "212", lon: -6.5, lat: 31.8 },
  { code: "SD", ar: "السودان", en: "Sudan", num: "729", dial: "249", lon: 30.2, lat: 15.5 },
  { code: "MR", ar: "موريتانيا", en: "Mauritania", num: "478", dial: "222", lon: -10.3, lat: 20.3 },
  { code: "SO", ar: "الصومال", en: "Somalia", num: "706", dial: "252", lon: 46.2, lat: 6.1 },
  { code: "DJ", ar: "جيبوتي", en: "Djibouti", num: "262", dial: "253", lon: 42.6, lat: 11.8 },
  { code: "KM", ar: "جزر القمر", en: "Comoros", num: "174", dial: "269", lon: 43.3, lat: -11.7 },
  { code: "TR", ar: "تركيا", en: "Turkey", num: "792", dial: "90", lon: 35.2, lat: 39.0 },
  { code: "IR", ar: "إيران", en: "Iran", num: "364", dial: "98", lon: 53.7, lat: 32.4 },
  { code: "AF", ar: "أفغانستان", en: "Afghanistan", num: "004", dial: "93", lon: 66.0, lat: 33.9 },
  { code: "PK", ar: "باكستان", en: "Pakistan", num: "586", dial: "92", lon: 69.3, lat: 30.4 },
  { code: "IN", ar: "الهند", en: "India", num: "356", dial: "91", lon: 78.9, lat: 21.1 },
  { code: "BD", ar: "بنغلاديش", en: "Bangladesh", num: "050", dial: "880", lon: 90.3, lat: 23.7 },
  { code: "MY", ar: "ماليزيا", en: "Malaysia", num: "458", dial: "60", lon: 102.0, lat: 4.0 },
  { code: "ID", ar: "إندونيسيا", en: "Indonesia", num: "360", dial: "62", lon: 113.9, lat: -0.8 },
  { code: "GB", ar: "بريطانيا", en: "United Kingdom", num: "826", dial: "44", lon: -1.5, lat: 52.8 },
  { code: "FR", ar: "فرنسا", en: "France", num: "250", dial: "33", lon: 2.2, lat: 46.6 },
  { code: "DE", ar: "ألمانيا", en: "Germany", num: "276", dial: "49", lon: 10.4, lat: 51.2 },
  { code: "NL", ar: "هولندا", en: "Netherlands", num: "528", dial: "31", lon: 5.3, lat: 52.1 },
  { code: "BE", ar: "بلجيكا", en: "Belgium", num: "056", dial: "32", lon: 4.5, lat: 50.6 },
  { code: "SE", ar: "السويد", en: "Sweden", num: "752", dial: "46", lon: 15.0, lat: 62.0 },
  { code: "IT", ar: "إيطاليا", en: "Italy", num: "380", dial: "39", lon: 12.5, lat: 42.8 },
  { code: "ES", ar: "إسبانيا", en: "Spain", num: "724", dial: "34", lon: -3.7, lat: 40.2 },
  { code: "US", ar: "الولايات المتحدة", en: "United States", num: "840", dial: "1", lon: -98.0, lat: 39.5 },
  { code: "CA", ar: "كندا", en: "Canada", num: "124", dial: "", lon: -106.3, lat: 56.1 },
  { code: "BR", ar: "البرازيل", en: "Brazil", num: "076", dial: "55", lon: -51.9, lat: -14.2 },
  { code: "MX", ar: "المكسيك", en: "Mexico", num: "484", dial: "52", lon: -102.5, lat: 23.6 },
  { code: "AU", ar: "أستراليا", en: "Australia", num: "036", dial: "61", lon: 134.5, lat: -25.3 },
  { code: "NG", ar: "نيجيريا", en: "Nigeria", num: "566", dial: "234", lon: 8.7, lat: 9.6 },
  { code: "SN", ar: "السنغال", en: "Senegal", num: "686", dial: "221", lon: -14.5, lat: 14.5 },
  { code: "TD", ar: "تشاد", en: "Chad", num: "148", dial: "235", lon: 18.7, lat: 15.5 },
  { code: "ET", ar: "إثيوبيا", en: "Ethiopia", num: "231", dial: "251", lon: 39.6, lat: 8.6 },
  { code: "KE", ar: "كينيا", en: "Kenya", num: "404", dial: "254", lon: 37.9, lat: 0.0 },
  { code: "ZA", ar: "جنوب أفريقيا", en: "South Africa", num: "710", dial: "27", lon: 25.0, lat: -29.0 },
];

const CATALOG_BY_CODE = Object.fromEntries(COUNTRY_CATALOG.map((c) => [c.code, c]));
const DIALS = COUNTRY_CATALOG
  .flatMap((c) => [c.dial, c.alt].filter(Boolean).map((dial) => ({ code: c.code, dial })))
  .sort((a, b) => b.dial.length - a.dial.length);

export function countryByCode(code) {
  return CATALOG_BY_CODE[String(code || "").toUpperCase()] || null;
}

/** أول أرقام الهاتف الدولي (دون + أو 00) → رمز الدولة */
export function countryFromDial(digits) {
  const d = String(digits || "");
  return DIALS.find((c) => d.startsWith(c.dial))?.code || "";
}

/** counts التلقائية: { prefixes: { "9665": 3, "?": 1 }, total } من API/country_stats.php */
export function countriesFromPrefixes(prefixes) {
  const counts = {};
  let unknown = 0;
  Object.entries(prefixes || {}).forEach(([p, n]) => {
    const code = countryFromDial(p);
    if (code) counts[code] = (counts[code] || 0) + num(n);
    else unknown += num(n);
  });
  const countries = Object.entries(counts).map(([code, value]) => ({ ...countryByCode(code), value }));
  return { countries, unknown };
}

const PEOPLE = [
  { id: "students", ar: "اجمالي عدد الطلاب", en: "Total students", icon: "users" },
  { id: "men", ar: "اجمالي عدد الرجال", en: "Total men", icon: "man" },
  { id: "women", ar: "اجمالي عدد النساء", en: "Total women", icon: "woman" },
  { id: "children", ar: "اجمالي عدد الأطفال", en: "Total children", icon: "child" },
];

const OPS = [
  { id: "faces", ar: "عدد الأوجه المسمعة", en: "Recited faces (awjuh)", icon: "book" },
  { id: "circles", ar: "عدد الحلقات", en: "Study circles", icon: "clock" },
  { id: "khatims", ar: "عدد الخاتمين", en: "Those who completed the Quran", icon: "check" },
  { id: "weekly", ar: "عدد المسمعين أسبوعياً", en: "Weekly reciters", icon: "mic" },
  { id: "huffaz", ar: "عدد الحفاظ", en: "Memorizers", icon: "star" },
  { id: "teachers", ar: "عدد المعلّمين", en: "Teachers", icon: "teach" },
];

function num(v) {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? Math.round(n) : 0;
}

function mergeRows(defs, saved) {
  const map = {};
  (Array.isArray(saved) ? saved : []).forEach((r) => {
    if (r && r.id) map[r.id] = r;
  });
  return defs.map((d) => ({
    ...d,
    ar: map[d.id]?.ar || d.ar,
    en: map[d.id]?.en || d.en,
    value: num(map[d.id]?.value),
    mode: map[d.id]?.mode === "manual" ? "manual" : "auto",
  }));
}

/** طريقة الحساب التلقائي لكل بند (تظهر للمشرف في لوحة الإحصائيات) */
export const AUTO_STAT_HINTS = {
  students: "الطلاب المقبولون",
  men: "الطلاب المقبولون الذكور البالغون",
  women: "الطالبات المقبولات البالغات",
  children: "الطلاب المقبولون من فئة «طفل» (أقل من 15 سنة)",
  faces: "مجموع الأجزاء المسجّلة في الإنجاز × 20 وجهًا",
  circles: "عدد حلقات «أوقات المقرأة» (أو حلقات الجدول إن لم تُضف)",
  khatims: "طلاب بلغ مجموع إنجازهم 30 جزءًا",
  weekly: "طلاب سُجّل لهم تسميع أو حفظ ذاتي خلال آخر 7 أيام",
  huffaz: "طلاب لديهم إنجاز حفظ مسجّل",
  teachers: "المعلّمون المعتمدون المفعّلون",
};

export async function loadAutoStats(apiBase) {
  const res = await fetch(`${apiBase}/academy_stats.php`, { headers: { Accept: "application/json" } });
  const json = await res.json();
  if (!json?.success || !json.data) throw new Error(json?.error || "academy_stats");
  return json.data;
}

/** يستبدل قيم البنود التلقائية بالأرقام المحسوبة من قاعدة البيانات */
export function applyAutoStats(stats, auto) {
  if (!auto) return stats;
  const fill = (rows) => rows.map((r) => (r.mode !== "manual" && auto[r.id] != null ? { ...r, value: num(auto[r.id]) } : r));
  return { ...stats, people: fill(stats.people || []), ops: fill(stats.ops || []) };
}

export function defaultAcademyStats() {
  return {
    eyebrowAr: "عن المقرأة",
    eyebrowEn: "About",
    titleAr: "إحصائيات",
    titleEn: "Statistics",
    leadAr: "أرقام المقرأة في الطلاب والتسميع والحفظ حول العالم.",
    leadEn: "Academy figures for students, recitation, and memorization worldwide.",
    mapTitleAr: "أكثر الدول تسجيلاً بالموقع",
    mapTitleEn: "Top countries registered on the site",
    people: PEOPLE.map((p) => ({ ...p, value: 0 })),
    ops: OPS.map((p) => ({ ...p, value: 0 })),
    countries: COUNTRY_CATALOG.slice(0, 8).map((c) => ({ ...c, value: 0 })),
  };
}

export function mergeAcademyStats(raw) {
  const d = defaultAcademyStats();
  const s = raw && typeof raw === "object" ? raw : {};
  const countries = Array.isArray(s.countries) && s.countries.length
    ? s.countries.map((c) => ({
      code: String(c.code || "").toUpperCase(),
      ar: c.ar || c.code || "",
      en: c.en || c.ar || c.code || "",
      value: num(c.value),
    })).filter((c) => c.code)
    : d.countries;
  const hasManual = countries.some((c) => c.value > 0);
  return {
    ...d,
    ...s,
    people: mergeRows(PEOPLE, s.people),
    ops: mergeRows(OPS, s.ops),
    countries,
    countriesSource: s.countriesSource === "manual" || (!s.countriesSource && hasManual) ? "manual" : "auto",
  };
}

/** الدول المعروضة: يدوية من الإدارة، أو تلقائية من أرقام هواتف التسجيلات */
export function shownCountries(stats, auto) {
  if (stats?.countriesSource !== "manual" && auto?.countries?.length) return auto.countries;
  return stats?.countries || [];
}

export async function loadAutoCountries(apiBase) {
  const res = await fetch(`${apiBase}/country_stats.php`, { headers: { Accept: "application/json" } });
  const json = await res.json();
  if (!json?.success) throw new Error(json?.error || "country_stats");
  return { ...countriesFromPrefixes(json.data?.prefixes), total: num(json.data?.total) };
}

export function topCountries(list, n = 6) {
  const rows = [...(list || [])].sort((a, b) => num(b.value) - num(a.value));
  const ranked = rows.filter((c) => num(c.value) > 0);
  return (ranked.length ? ranked : rows).slice(0, n);
}

export function notifyAcademyStats() {
  try { window.dispatchEvent(new Event(STATS_EVENT)); } catch (_) { /* ignore */ }
}
