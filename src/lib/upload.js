import { API_BASE } from "./apiClient.js";

export const MAX_UPLOAD_MB = 22;
export const MAX_UPLOAD_BYTES = MAX_UPLOAD_MB * 1024 * 1024;

export function isPublicFileUrl(url) {
  const s = String(url || "").trim();
  return /^https?:\/\//i.test(s) || s.startsWith("/uploads/") || s.startsWith("data:") || s.startsWith("blob:");
}

/**
 * رفع ملف إلى /API/upload.php ليصبح متاحًا لكل الزوار.
 * @returns {Promise<{url:string, name:string, kind:string, size:number, type:string}>}
 */
export async function uploadFile(file, kind = "media") {
  if (!file) throw new Error("لم يُختر ملف");
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error("الملف أكبر من " + MAX_UPLOAD_MB + "MB — ارفعه على Google Drive أو يوتيوب والصق الرابط");
  }
  const fd = new FormData();
  fd.append("file", file);
  fd.append("kind", kind || "media");
  const res = await fetch(API_BASE + "/upload.php", { method: "POST", body: fd });
  const json = await res.json().catch(() => null);
  if (!json || !json.success || !json.data || !json.data.url) {
    throw new Error((json && json.error) || "تعذّر رفع الملف إلى الخادم");
  }
  return json.data;
}
