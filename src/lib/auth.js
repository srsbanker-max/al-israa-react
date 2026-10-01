/* ============================================================
   أكاديمية و مقرأة الإسراء العالمية — Supabase Auth helpers
   ============================================================ */
import { supabase, supaOn } from "./supabase.js";
import Store from "./store.js";
import { apiSave } from "./persist.js";
import { apiGet } from "./apiClient.js";
import { normalizeStudentStatus } from "./accountStatus.js";

/** تحويل صف profiles إلى شكل me في الواجهة */
export function profileToMe(p) {
  if (!p) return null;
  const role = p.role || "student";
  return {
    role,
    id: p.id,
    name: p.name || "",
    email: p.email || "",
    phone: p.phone || "",
    gender: p.gender || "",
    program: p.program || "",
    supervisor: p.supervisor || "",
    avatarUrl: p.avatar_url || p.avatarUrl || "",
    status: p.status || "",
    studentStatus: role === "student" ? normalizeStudentStatus(p.status) : undefined,
  };
}

/** جلب ملف المستخدم من جدول profiles (Supabase أو PHP API) */
export async function fetchProfile(userId) {
  if (!userId) return null;
  if (supaOn()) {
    try {
      const { data, error } = await supabase.from("profiles").select("*").eq("id", userId).maybeSingle();
      if (!error && data) return data;
    } catch (_) { /* fall through */ }
  }
  try {
    return await apiGet("profiles", userId);
  } catch (_) {
    return null;
  }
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
    // المعلّم والطالب الجديدان بانتظار موافقة المشرف العام.
    await supabase.from("profiles").update({
      name, gender, phone, program: program || "", role: r, email: email.trim(),
      status: r === "student" ? "pending" : "new",
    }).eq("id", uid);

    if (r === "student") {
      const reg = {
        id: uid,
        date: new Date().toISOString(),
        name, gender, email: email.trim(), phone: phone || "",
        program: program || "", notes: notes || "", status: "pending", supervisor: "",
        password,
      };
      await apiSave("registrations", reg);
      try {
        await apiSave("profiles", {
          id: uid, role: "student", name, gender, email: email.trim(), phone: phone || "",
          program: program || "", status: "pending",
        });
      } catch (_) { /* optional */ }
    } else {
      const entry = {
        id: "sup_" + uid.slice(0, 8),
        name,
        gender,
        phone: phone || "",
        email: email.trim(),
        role: "",
        status: "pending",
        requestedRole: "",
        userId: uid,
        password,
        createdAt: new Date().toISOString(),
      };
      await apiSave("supervisors", entry);
      try {
        await apiSave("profiles", {
          id: uid, role: "teacher", name, gender, email: email.trim(), phone: phone || "",
          status: "new",
        });
      } catch (_) { /* optional */ }
      // نسخة محلية حتى تظهر فورًا في موافقات لوحة الإدارة
      const exists = Store.getSupervisors().some((s) => s.id === entry.id || (s.userId && s.userId === uid));
      if (!exists) Store.addSupervisor(entry);
    }
  }

  const profile = uid ? await fetchProfile(uid) : null;
  const me = profileToMe(profile);
  if (me && r === "teacher") me.teacherStatus = "pending";
  if (me && r === "student") me.studentStatus = "pending";
  return { ok: true, user: data.user, profile, me, needsConfirm: !data.session };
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

/** دخول المدير أو نائب المشرف: role=admin أو role=deputy في profiles */
export async function signInAdmin(email, password) {
  const res = await signIn(email, password);
  if (!res.ok) return res;
  if (!res.me || (res.me.role !== "admin" && res.me.role !== "deputy")) {
    await signOut();
    return { ok: false, error: "not_admin" };
  }
  return res;
}
