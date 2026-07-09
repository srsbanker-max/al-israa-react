/* تصنيفات وبيانات المركز الإعلامي الافتراضية */
export const MEDIA_CATS = [
  { id: "all", ar: "الكل", en: "All" },
  { id: "podcast", ar: "بودكاست", en: "Podcast" },
  { id: "audio", ar: "محاضرات صوتية", en: "Audio lectures" },
  { id: "video", ar: "فيديوهات", en: "Videos" },
  { id: "story", ar: "قصص النجاح", en: "Success stories" },
  { id: "khatm", ar: "مجلس ختم", en: "Khatm gathering" },
];

export const MEDIA_CAT_IDS = MEDIA_CATS.filter((c) => c.id !== "all").map((c) => c.id);

export function mediaCatLabel(id, en = false) {
  const c = MEDIA_CATS.find((x) => x.id === id);
  if (!c) return id || "";
  return en ? c.en : c.ar;
}

export const MEDIA_DEFAULT_ICONS = {
  podcast: "🎙️",
  audio: "🔊",
  video: "🎬",
  story: "🌟",
  khatm: "📿",
};

export function youtubeEmbedUrl(url) {
  if (!url) return "";
  const s = String(url).trim();
  const m = s.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([\w-]+)/);
  return m ? "https://www.youtube.com/embed/" + m[1] : "";
}

export function isDirectVideoUrl(url) {
  return /\.(mp4|webm|ogg)(\?|$)/i.test(String(url || "").trim());
}

/** استخراج معرّف ملف Google Drive من أي صيغة رابط */
export function extractGoogleDriveId(url) {
  const s = String(url || "").trim();
  if (!s) return "";
  let m = s.match(/drive\.google\.com\/file\/d\/([^/?#&]+)/);
  if (m) return m[1];
  m = s.match(/[?&]id=([^&/#]+)/);
  if (m && /drive\.google\.com|docs\.google\.com/i.test(s)) return m[1];
  return "";
}

export function isGoogleDriveUrl(url) {
  return !!extractGoogleDriveId(url);
}

export function googleDrivePreviewUrl(id) {
  return id ? "https://drive.google.com/file/d/" + id + "/preview" : "";
}

export function googleDriveStreamUrl(id) {
  return id ? "https://drive.google.com/uc?export=download&id=" + id : "";
}

/** روابط تشغيل متعددة — نجرّبها بالترتيب للملفات العامة */
export function googleDriveStreamCandidates(id) {
  if (!id) return [];
  return [
    "https://drive.google.com/uc?export=download&id=" + id,
    "https://drive.google.com/uc?export=open&id=" + id,
    "https://docs.google.com/uc?export=open&id=" + id,
  ];
}

export function googleDriveViewUrl(id) {
  return id ? "https://drive.google.com/file/d/" + id + "/view" : "";
}

/** أول رابط صوتي متاح من حقول المحتوى */
export function mediaAudioCandidates(item) {
  if (!item) return [];
  const out = [];
  const seen = new Set();
  for (const raw of [item.audio, item.link]) {
    const s = String(raw || "").trim();
    if (!s || seen.has(s)) continue;
    seen.add(s);
    out.push(s);
  }
  return out;
}

/** تحويل روابط شائعة (مثل Google Drive) إلى رابط تشغيل مباشر */
export function normalizeAudioUrl(url) {
  const s = String(url || "").trim();
  if (!s) return "";
  const driveId = extractGoogleDriveId(s);
  if (driveId) return googleDriveStreamUrl(driveId);
  return s;
}

/** تحليل مصدر الصوت: drive | idb | direct | none */
export function resolveAudioSource(item) {
  if (item?.audioRef) return { kind: "idb", ref: item.audioRef };

  for (const url of mediaAudioCandidates(item)) {
    const driveId = extractGoogleDriveId(url);
    if (driveId) {
      return {
        kind: "drive",
        driveId,
        previewUrl: googleDrivePreviewUrl(driveId),
        streamUrl: googleDriveStreamUrl(driveId),
        viewUrl: googleDriveViewUrl(driveId),
      };
    }
    if (/^https?:\/\//i.test(url) || url.startsWith("data:") || url.startsWith("blob:")) {
      return { kind: "direct", src: normalizeAudioUrl(url) };
    }
  }
  return { kind: "none" };
}

export function hasPlayableAudio(item) {
  if (!item) return false;
  if (item.audioRef) return true;
  return mediaAudioCandidates(item).length > 0;
}

export const DEFAULT_MEDIA = [
  { id: "med1", cat: "podcast", icon: "🎙️", ar: "حلقة: كيف تبدأ رحلة الحفظ؟", en: "Episode: How to start your memorization journey?", arT: "نصائح عملية من معلّمينا لبدايةٍ ثابتةٍ في حفظ كتاب الله.", enT: "Practical tips from our teachers for a steady start in memorizing the Quran.", audio: "", video: "", link: "" },
  { id: "med2", cat: "podcast", icon: "🎧", ar: "بودكاست: أسرار الإتقان", en: "Podcast: Secrets of mastery", arT: "حديثٌ عن المراجعة وتثبيت المحفوظ وعلاج النسيان.", enT: "A talk on revision, retention, and overcoming forgetfulness.", audio: "", video: "", link: "" },
  { id: "med3", cat: "audio", icon: "🔊", ar: "محاضرة: أحكام النون الساكنة", en: "Lecture: Rules of noon sakinah", arT: "شرحٌ صوتيٌّ مفصّلٌ لأحكام الإظهار والإدغام والإقلاب والإخفاء.", enT: "A detailed audio explanation of idhar, idgham, iqlab, and ikhfa.", audio: "", video: "", link: "" },
  { id: "med4", cat: "audio", icon: "📻", ar: "محاضرة: آداب تلاوة القرآن", en: "Lecture: Etiquette of Quran recitation", arT: "محاضرةٌ صوتيةٌ عن آداب الاستماع والتلاوة وخشوع القلب.", enT: "An audio lecture on the etiquette of listening, reciting, and humility of heart.", audio: "", video: "", link: "" },
  { id: "med5", cat: "video", icon: "🎬", ar: "جولة في حلقاتنا المباشرة", en: "A tour inside our live circles", arT: "شاهد أجواء التسميع والدروس التفاعلية عبر الإنترنت.", enT: "See the atmosphere of recitation and interactive online lessons.", audio: "", video: "", link: "" },
  { id: "med6", cat: "video", icon: "📹", ar: "درس تجويد مصوّر", en: "Illustrated tajweed lesson", arT: "شرحٌ مرئيٌّ مبسّطٌ لأحكام التجويد ومخارج الحروف.", enT: "A simple visual explanation of tajweed rules and articulation.", audio: "", video: "", link: "" },
  { id: "med7", cat: "story", icon: "🌟", ar: "قصة طالب: من الصفر إلى الإجازة", en: "A student's story: from zero to ijazah", arT: "رحلةٌ ملهمةٌ لطالبٍ أتمّ حفظ القرآن ونال الإجازة بالسند.", enT: "An inspiring journey of a student who completed the Quran and earned an ijazah.", audio: "", video: "", link: "" },
  { id: "med8", cat: "story", icon: "💫", ar: "قصة أمٍّ حفظت مع أبنائها", en: "A mother who memorized with her children", arT: "كيف تحوّل البيت إلى حلقةٍ قرآنيةٍ صغيرة.", enT: "How a home turned into a small Quran circle.", audio: "", video: "", link: "" },
  { id: "med9", cat: "khatm", icon: "📿", ar: "مجلس ختمٍ جماعي", en: "Group khatm gathering", arT: "لحظاتٌ روحانيةٌ من ختماتنا الجماعية ودعاء الختم.", enT: "Spiritual moments from our group completions and the closing supplication.", audio: "", video: "", link: "" },
  { id: "med10", cat: "khatm", icon: "🕌", ar: "حفل تكريم الحفظة", en: "Honoring ceremony for memorizers", arT: "تكريمٌ سنويٌّ للطلاب المتمّين تشجيعًا وتثبيتًا.", enT: "An annual ceremony honoring graduating students.", audio: "", video: "", link: "" },
];
