/* ============================================================
   أكاديمية و مقرأة الإسراء العالمية — Supabase client
   - يقرأ المفاتيح من متغيّرات البيئة (آمنة للنشر في الواجهة).
   - إن لم تُضبط، يعمل الموقع بالوضع المحلي (localStorage) تلقائيًّا.
   ============================================================ */
import { createClient } from "@supabase/supabase-js";

const url = (import.meta.env.VITE_SUPABASE_URL || "").trim();
const anonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || "").trim();

export const supabase = url && anonKey
  ? createClient(url, anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

// هل قاعدة البيانات السحابية مفعّلة؟ (وإلا نرجع للتخزين المحلي)
export const supaOn = () => !!supabase;

export default supabase;
