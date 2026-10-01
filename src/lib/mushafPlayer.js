/** بيانات مشغّل المصحف المحفظ — صفحات المصحف وتلاوات معروفة */

export const MUSHAF_PAGES = 604;

export const SURAH_AR = [
  "الفاتحة", "البقرة", "آل عمران", "النساء", "المائدة", "الأنعام", "الأعراف", "الأنفال", "التوبة", "يونس",
  "هود", "يوسف", "الرعد", "إبراهيم", "الحجر", "النحل", "الإسراء", "الكهف", "مريم", "طه",
  "الأنبياء", "الحج", "المؤمنون", "النور", "الفرقان", "الشعراء", "النمل", "القصص", "العنكبوت", "الروم",
  "لقمان", "السجدة", "الأحزاب", "سبأ", "فاطر", "يس", "الصافات", "ص", "الزمر", "غافر",
  "فصلت", "الشورى", "الزخرف", "الدخان", "الجاثية", "الأحقاف", "محمد", "الفتح", "الحجرات", "ق",
  "الذاريات", "الطور", "النجم", "القمر", "الرحمن", "الواقعة", "الحديد", "المجادلة", "الحشر", "الممتحنة",
  "الصف", "الجمعة", "المنافقون", "التغابن", "الطلاق", "التحريم", "الملك", "القلم", "الحاقة", "المعارج",
  "نوح", "الجن", "المزمل", "المدثر", "القيامة", "الإنسان", "المرسلات", "النبأ", "النازعات", "عبس",
  "التكوير", "الانفطار", "المطففين", "الانشقاق", "البروج", "الطارق", "الأعلى", "الغاشية", "الفجر", "البلد",
  "الشمس", "الليل", "الضحى", "الشرح", "التين", "العلق", "القدر", "البينة", "الزلزلة", "العاديات",
  "القارعة", "التكاثر", "العصر", "الهمزة", "الفيل", "قريش", "الماعون", "الكوثر", "الكافرون", "النصر",
  "المسد", "الإخلاص", "الفلق", "الناس",
];

/** روايات لها تلاوات آيةً بآية من مصادر عامة */
export const RIWAYAT = [
  { id: "hafs", ar: "حفص عن عاصم" },
];

export const RECITERS = [
  { id: "alafasy", ar: "مشاري راشد العفاسي", riwayah: "hafs", folder: "Alafasy_128kbps" },
  { id: "minshawi", ar: "محمد صديق المنشاوي", riwayah: "hafs", folder: "Minshawy_Murattal_128kbps" },
  { id: "husary", ar: "محمود خليل الحصري", riwayah: "hafs", folder: "Husary_128kbps" },
  { id: "hudhaify", ar: "علي بن عبد الرحمن الحذيفي", riwayah: "hafs", folder: "Hudhaify_128kbps" },
  { id: "basfar", ar: "عبد الله بصفر", riwayah: "hafs", folder: "Abdullah_Basfar_192kbps" },
  { id: "ayyoub", ar: "محمد أيوب", riwayah: "hafs", folder: "Muhammad_Ayyoub_128kbps" },
  { id: "ghamadi", ar: "سعد الغامدي", riwayah: "hafs", folder: "Ghamadi_40kbps" },
  { id: "basit", ar: "عبد الباسط عبد الصمد", riwayah: "hafs", folder: "Abdul_Basit_Murattal_192kbps" },
  { id: "shatri", ar: "أبو بكر الشاطري", riwayah: "hafs", folder: "Abu_Bakr_Ash-Shaatree_128kbps" },
  { id: "maher", ar: "ماهر المعيقلي", riwayah: "hafs", folder: "MaherAlMuaiqly128kbps" },
];

export function mushafPageSrcs(page) {
  const n = Math.min(MUSHAF_PAGES, Math.max(1, Number(page) || 1));
  const pad = String(n).padStart(3, "0");
  return [
    `https://www.mp3quran.net/api/quran_pages_svg/${pad}.svg`,
    `https://mp3quran.net/api/quran_pages_svg/${pad}.svg`,
  ];
}

export function mushafPageSrc(page) {
  return mushafPageSrcs(page)[0];
}

/* everyayah.com resets connections on some networks, so its files are played from the
   quranicaudio mirror first, then the islamic.network CDN (by global ayah number). */
const EVERYAYAH_MIRROR = "https://mirrors.quranicaudio.com/everyayah/";
const EVERYAYAH = "https://everyayah.com/data/";
const MIRROR_MISSING = new Set(["MaherAlMuaiqly128kbps"]);
const ISLAMIC_NETWORK = {
  Alafasy_128kbps: "ar.alafasy",
  Minshawy_Murattal_128kbps: "ar.minshawi",
  Husary_128kbps: "ar.husary",
  Hudhaify_128kbps: "ar.hudhaify",
  Muhammad_Ayyoub_128kbps: "ar.muhammadayyoub",
  "Abu_Bakr_Ash-Shaatree_128kbps": "ar.shaatree",
  MaherAlMuaiqly128kbps: "ar.mahermuaiqly",
};
const AYAHS_PER_SURAH = [
  7, 286, 200, 176, 120, 165, 206, 75, 129, 109, 123, 111, 43, 52, 99, 128, 111, 110, 98, 135,
  112, 78, 118, 64, 77, 227, 93, 88, 69, 60, 34, 30, 73, 54, 45, 83, 182, 88, 75, 85,
  54, 53, 89, 59, 37, 35, 38, 29, 18, 45, 60, 49, 62, 55, 78, 96, 29, 22, 24, 13,
  14, 11, 11, 18, 12, 12, 30, 52, 52, 44, 28, 28, 20, 56, 40, 31, 50, 40, 46, 42,
  29, 19, 36, 25, 22, 17, 19, 26, 30, 20, 15, 21, 11, 8, 8, 19, 5, 8, 8, 11,
  11, 8, 3, 9, 5, 4, 7, 3, 6, 3, 5, 4, 5, 6,
];

function globalAyahNumber(surah, ayah) {
  let n = 0;
  for (let i = 0; i < Number(surah) - 1; i++) n += AYAHS_PER_SURAH[i];
  return n + Number(ayah);
}

/** مصادر مقطع الآية بالترتيب؛ يُجرَّب التالي إن فشل السابق */
export function ayahAudioSrcs(folder, surah, ayah) {
  const file = `${String(surah).padStart(3, "0")}${String(ayah).padStart(3, "0")}.mp3`;
  const out = [];
  if (!MIRROR_MISSING.has(folder)) out.push(`${EVERYAYAH_MIRROR}${folder}/${file}`);
  if (ISLAMIC_NETWORK[folder]) {
    out.push(`https://cdn.islamic.network/quran/audio/128/${ISLAMIC_NETWORK[folder]}/${globalAyahNumber(surah, ayah)}.mp3`);
  }
  out.push(`${EVERYAYAH}${folder}/${file}`);
  return out;
}

export function ayahAudioSrc(folder, surah, ayah) {
  return ayahAudioSrcs(folder, surah, ayah)[0];
}

/** تشغيل مقطع آية على عنصر audio مع تجربة المصادر البديلة عند الفشل */
export function playAyahClip(el, folder, surah, ayah) {
  const list = ayahAudioSrcs(folder, surah, ayah);
  let i = 0;
  return new Promise((resolve, reject) => {
    const tryAt = () => {
      el.onerror = () => {
        i += 1;
        if (i < list.length) tryAt();
        else reject(el.error || new Error("audio"));
      };
      el.src = list[i];
      el.play().then(resolve).catch((err) => {
        if (err && err.name === "NotAllowedError") reject(err);
      });
    };
    tryAt();
  });
}

/** المصدر التالي لمقطع آية فشل تحميله، أو "" إن لم يبقَ بديل */
export function nextAyahAudioSrc(failedSrc) {
  const m = String(failedSrc || "").match(/\/([^/]+)\/(\d{3})(\d{3})\.mp3$/);
  const g = String(failedSrc || "").match(/islamic\.network\/quran\/audio\/\d+\/([^/]+)\/\d+\.mp3$/);
  let folder = m && !g ? m[1] : "";
  let surah = m ? Number(m[2]) : 0;
  let ayah = m ? Number(m[3]) : 0;
  if (g) {
    folder = Object.keys(ISLAMIC_NETWORK).find((k) => ISLAMIC_NETWORK[k] === g[1]) || "";
    const n = Number(String(failedSrc).match(/\/(\d+)\.mp3$/)[1]);
    let left = n;
    surah = 1;
    while (surah <= 114 && left > AYAHS_PER_SURAH[surah - 1]) { left -= AYAHS_PER_SURAH[surah - 1]; surah += 1; }
    ayah = left;
  }
  if (!folder || !surah || !ayah) return "";
  const list = ayahAudioSrcs(folder, surah, ayah);
  const i = list.indexOf(String(failedSrc));
  return i >= 0 && i + 1 < list.length ? list[i + 1] : "";
}

export function recitersFor(riwayah) {
  return RECITERS.filter((r) => r.riwayah === riwayah);
}
