/* ============================================================
   مقرأة الإسراء العالمية — Supabase Auth helpers
   ============================================================ */
import { supabase, supaOn } from "./supabase.js";
import Db from "./db.js";

/** تحويل صف profiles إلى شكل me في الواجهة */
export function profileToMe(p) {
  if (!p) return null;
  return {
    role: p.role || "student",
    id: p.id,
    name: p.name || "",
    email: p.email || "",
    phone: p.phone || "",
    gender: p.gender || "",
    program: p.program || "",
    supervisor: p.supervisor || "",
    avatarUrl: p.avatar_url || "",
    status: p.status || "",
  };
}

/** جلب ملف المستخدم من جدول profiles */
export async function fetchProfile(userId) {
  if (!supaOn() || !userId) return null;
  try {
    const { data, error } = await supabase.from("profiles").select("*").eq("id", userId).maybeSingle();
    if (error) throw error;
    return data;
  } catch (e) { return null; }
}

/** تسجيل الدخول ببريد + كلمة مرور */
export async function signIn(email, password) {
  if (!supaOn()) return { ok: false, error: "disabled" };
  const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
  if (error) return { ok: false, error: error.message };
  const profile = await fetchProfile(data.user.id);
  return { ok: true, user: data.user, profile, me: profileToMe(profile) };
}

/** إنشاء حساب جديد */
export async function signUp({ email, password, name, gender, phone, program, role, notes }) {
  if (!supaOn()) return { ok: false, error: "disabled" };
  const r = role === "teacher" ? "teacher" : "student";
  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
    password,
    options: {
      data: { name, gender, phone, program: program || "", role: r },
    },
  });
  if (error) return { ok: false, error: error.message };

  const uid = data.user && data.user.id;
  if (uid) {
    // تحديث الملف الشخصي ببيانات إضافية
    await supabase.from("profiles").update({
      name, gender, phone, program: program || "", role: r, email: email.trim(), status: r === "student" ? "new" : "contacted",
    }).eq("id", uid);

    if (r === "student") {
      await Db.upsert("registrations", {
        id: uid,
        date: new Date().toISOString(),
        name, gender, email: email.trim(), phone: phone || "",
        program: program || "", notes: notes || "", status: "new", supervisor: "",
      });
    } else {
      await Db.upsert("supervisors", {
        id: "sup_" + uid.slice(0, 8),
        name, gender, phone: phone || "",
      });
    }
  }

  const profile = uid ? await fetchProfile(uid) : null;
  return { ok: true, user: data.user, profile, me: profileToMe(profile), needsConfirm: !data.session };
}

/** تسجيل الخروج */
export async function signOut() {
  if (!supaOn()) return;
  await supabase.auth.signOut();
}

/** الجلسة الحالية + الملف */
export async function getSessionMe() {
  if (!supaOn()) return null;
  const { data: { session } } = await supabase.auth.getSession();
  if (!session || !session.user) return null;
  const profile = await fetchProfile(session.user.id);
  return profileToMe(profile) || { role: "student", id: session.user.id, email: session.user.email || "" };
}

/** استعادة كلمة المرور */
export async function resetPassword(email) {
  if (!supaOn()) return { ok: false, error: "disabled" };
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
    redirectTo: window.location.origin + "/",
  });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

/** الاستماع لتغيّرات الجلسة */
export function onAuthChange(cb) {
  if (!supaOn()) return () => {};
  const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
    if (!session) { cb(null); return; }
    const profile = await fetchProfile(session.user.id);
    cb(profileToMe(profile) || { role: "student", id: session.user.id, email: session.user.email || "" });
  });
  return () => subscription.unsubscribe();
}

/** دخول المدير: يجب أن يكون role=admin في profiles */
export async function signInAdmin(email, password) {
  const res = await signIn(email, password);
  if (!res.ok) return res;
  if (!res.me || res.me.role !== "admin") {
    await signOut();
    return { ok: false, error: "not_admin" };
  }
  return res;
}
