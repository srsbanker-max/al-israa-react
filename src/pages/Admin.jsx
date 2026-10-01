import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import Store from "../lib/store.js";
import Cloud, { cloudOn } from "../lib/cloud.js";
import { persistLocal, persistSettings, apiAdd, apiPatch, apiRemove, apiWipe, apiSetAll, apiSave } from "../lib/persist.js";
import { loadSchedule, loadManagement, loadSupervisors, loadProgress, loadTasks, loadExams, loadLiveSessions, loadHonors, loadBlog, loadMedia, loadLibrary, loadQuranReflections, loadMemorizerSamples, loadIsnadReadings, loadSubjects, loadSubjectGrades, loadMuhaffizScores, loadFees, loadRegistrations, loadMessages, loadCertificates, loadDeputies } from "../lib/data.js";
import { verifyAdminPassword, verifyAccountPassword } from "../lib/serverAuth.js";
import { supaOn, supabase } from "../lib/supabase.js";
import { signInAdmin, signOut as authSignOut } from "../lib/auth.js";
import { exportData, importData } from "../lib/backup.js";
import { getVisitorCount, refreshVisitorCount, resetLocalVisitorCount, setVisitorCountBase } from "../lib/visitors.js";
import { syncChatContext } from "../lib/chatbot.js";
import UsersAccountsPanel from "../components/admin/UsersAccountsPanel.jsx";
import LiveSessionsPanel from "../components/admin/LiveSessionsPanel.jsx";
import StudentsPanel from "../components/admin/StudentsPanel.jsx";
import CertificatesPanel from "../components/admin/CertificatesPanel.jsx";
import HonorPanel from "../components/admin/HonorPanel.jsx";
import BlogPanel from "../components/admin/BlogPanel.jsx";
import MediaPanel from "../components/admin/MediaPanel.jsx";
import LibraryPanel from "../components/admin/LibraryPanel.jsx";
import ContentLibraryPanel from "../components/admin/ContentLibraryPanel.jsx";
import SubjectCatalogPanel from "../components/admin/SubjectCatalogPanel.jsx";
import AdminReportsPanel from "../components/admin/AdminReportsPanel.jsx";
import FeesPanel from "../components/admin/FeesPanel.jsx";
import HomeContentPanel from "../components/admin/HomeContentPanel.jsx";
import AcademyStatsPanel from "../components/admin/AcademyStatsPanel.jsx";
import CirclesPanel from "../components/admin/CirclesPanel.jsx";
import ReviewsPanel from "../components/admin/ReviewsPanel.jsx";
import TeacherMetaFields from "../components/admin/TeacherMetaFields.jsx";
import PermissionsPanel from "../components/admin/PermissionsPanel.jsx";
import DeputiesPanel, { DeputySelfFile } from "../components/admin/DeputiesPanel.jsx";
import MessagesInboxPanel from "../components/MessagesInboxPanel.jsx";
import MessageBell from "../components/MessageBell.jsx";
import WeekNav from "../components/WeekNav.jsx";
import { defaultWeekStart, filterScheduleByWeek, dateOfDayInWeek, formatYmdShort, formatWeekLabel, normalizeWeekStart, studentSessions, fmtTime, TYPE_LABEL } from "../lib/calendar.js";
import { emptyTeacherMeta, metaFromSupervisor, metaToPatch, validateTeacherMeta, formatTeacherMetaLine, teacherProgramList, teacherMaxStudentsLabel } from "../lib/teacherMeta.js";
import { can, isPrimaryAdmin, isStaffRole, ADMIN_PANEL_PERMISSION } from "../lib/permissions.js";
import { SITE_MENU_ADMIN } from "../lib/siteMenuAdmin.js";
import { checkContactConflictMessage } from "../lib/uniqueContacts.js";
import { samePerson } from "../lib/contactNormalize.js";
import { isStudentPending, isStudentApproved, isStudentRejected, studentStatusLabel, studentStatusClass, isAccountActive, accountActiveLabel } from "../lib/accountStatus.js";
import { unreadCount } from "../lib/messageNotifs.js";
import {
  sessionUserId,
  tryAcquireSession,
  releaseLiveSession,
  useLiveSessionGuard,
  readStaffSession,
  writeStaffSession,
  sessionBusyMessage,
  sessionDuplicateMessage,
  sessionKickedMessage,
  sessionMeta,
} from "../lib/sessionGuard.js";
import ExportBar from "../components/ExportBar.jsx";
import ViewFileBtn, { NameWithView } from "../components/ViewFileBtn.jsx";
import {
  buildRegistrationsReport,
  buildScheduleReport,
  buildSupervisorsRosterReport,
  buildLiveSessionsReport,
  buildManagementReport,
} from "../lib/reports.js";

function primaryAdminMe() {
  return { role: "admin", id: "admin", name: "المشرف العام", email: "admin" };
}

function deputyToMe(d) {
  return {
    role: "deputy",
    id: d.id,
    name: d.name || "نائب المشرف",
    email: d.email || "",
    phone: d.phone || "",
    title: d.title || "",
    gender: d.gender || "male",
    username: d.username || "",
  };
}

async function syncSupervisorRemote(id, patch, full) {
  try {
    await apiPatch("supervisors", id, patch);
    return true;
  } catch (e) {
    if (full) {
      try {
        await apiSave("supervisors", { ...full, ...patch, id });
        return true;
      } catch (e2) {
        throw e2;
      }
    }
    throw e;
  }
}

async function syncTeacherProfile(userId, status) {
  if (!userId) return;
  try {
    await apiPatch("profiles", userId, { status });
  } catch (_) { /* ignore */ }
  if (!supaOn() || !supabase) return;
  try {
    await supabase.from("profiles").update({ status }).eq("id", userId);
  } catch (_) { /* ignore */ }
}

function fmtDate(iso) {
  try {
    const d = new Date(iso);
    return d.toLocaleDateString("ar-EG", { year: "numeric", month: "short", day: "numeric" }) +
      " · " + d.toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" });
  } catch (e) { return iso; }
}

const ADMIN_HASH_PANELS = new Set([
  "dashboard", "permissions", "deputies", "myfile", "requests", "teacherApprovals", "students",
  "accounts", "sessions", "messages", "fees", "certs", "reports", "homecontent", "stats", "reviews", "schedule", "circles", "management",
  "supervisors", "live", "honor", "blog", "media", "library", "reflections",
  "memorizers", "isnad", "subjects", "settings",
]);

function readAdminHash() {
  try {
    const raw = (window.location.hash || "").replace(/^#/, "");
    const [p, tab] = raw.split(":");
    if (p && ADMIN_HASH_PANELS.has(p)) {
      const filePanels = p === "students" || p === "supervisors" || p === "deputies";
      return {
        panel: p,
        homeTab: p === "homecontent" && tab ? tab : "",
        fileId: filePanels && tab ? tab : "",
      };
    }
  } catch (_) { /* ignore */ }
  return { panel: "dashboard", homeTab: "", fileId: "" };
}

function safeList(getter) {
  try {
    const v = getter();
    return Array.isArray(v) ? v : [];
  } catch (_) {
    return [];
  }
}

async function getRequests() {
  const rows = await loadRegistrations();
  return rows.slice().sort((a, b) => String(b.date).localeCompare(String(a.date)));
}

export default function Admin() {
  const [staffMe, setStaffMe] = useState(() => {
    if (supaOn()) return null;
    return readStaffSession();
  });
  const authed = !!staffMe;
  const [email, setEmail] = useState("");
  const [pwd, setPwd] = useState("");
  const [loginError, setLoginError] = useState("");
  const [dupTab, setDupTab] = useState(false);
  const [panel, setPanel] = useState(() => readAdminHash().panel);
  const [homeTab, setHomeTab] = useState(() => readAdminHash().homeTab);
  const [fileFocusId, setFileFocusId] = useState(() => readAdminHash().fileId || "");
  const [msgFocusId, setMsgFocusId] = useState("");
  const [unreadMsgs, setUnreadMsgs] = useState(0);
  const [openNavGroups, setOpenNavGroups] = useState(() => ({ academy: true, programs: true, content: true, policies: true }));
  const [theme, setTheme] = useState(() => Store.getTheme());
  const [permTick, setPermTick] = useState(0);

  const [toastMsg, setToastMsg] = useState("");
  const toastT = useRef(null);
  const toast = useCallback((msg) => {
    setToastMsg(msg);
    clearTimeout(toastT.current);
    toastT.current = setTimeout(() => setToastMsg(""), 2600);
  }, []);

  async function enterStaff(me) {
    const got = await tryAcquireSession(sessionUserId(me), sessionMeta(me));
    if (!got.ok) return got;
    writeStaffSession(me);
    setStaffMe(me);
    setDupTab(false);
    return { ok: true };
  }

  useLiveSessionGuard(staffMe ? sessionUserId(staffMe) : "", {
    enabled: !!staffMe && !dupTab,
    onBlocked: () => setDupTab(true),
    onExpired: (reason) => {
      releaseLiveSession(sessionUserId(staffMe));
      writeStaffSession(null);
      setStaffMe(null);
      if (reason === "idle") toast("انتهت الجلسة بسبب عدم الاستخدام لمدة 30 دقيقة. سجّل الدخول مجددًا.");
      else if (reason === "kicked") toast(sessionKickedMessage());
    },
  });

  const [requests, setRequests] = useState(() => safeList(() => Store.getRegistrations()));
  const [schedule, setSchedule] = useState(() => safeList(() => Store.getSchedule()));
  const [management, setManagement] = useState(() => safeList(() => Store.getManagement()));
  const [supervisors, setSupervisors] = useState(() => safeList(() => Store.getSupervisors()));
  const [progress, setProgress] = useState(() => safeList(() => Store.getProgress()));
  const [tasks, setTasks] = useState(() => safeList(() => Store.getTasks()));
  const [exams, setExams] = useState(() => safeList(() => Store.getExams()));
  const [live, setLive] = useState(() => safeList(() => Store.getLiveSessions()));
  const [honors, setHonors] = useState(() => safeList(() => Store.getHonors()));
  const [blog, setBlog] = useState(() => safeList(() => Store.getBlog()));
  const [media, setMedia] = useState(() => safeList(() => Store.getMedia()));
  const [library, setLibrary] = useState(() => safeList(() => Store.getLibrary()));
  const [reflections, setReflections] = useState(() => safeList(() => Store.getQuranReflections ? Store.getQuranReflections() : []));
  const [memorizers, setMemorizers] = useState(() => safeList(() => Store.getMemorizerSamples ? Store.getMemorizerSamples() : []));
  const [isnadReadings, setIsnadReadings] = useState(() => safeList(() => Store.getIsnadReadings ? Store.getIsnadReadings() : []));
  const [subjects, setSubjects] = useState(() => safeList(() => Store.getSubjects()));
  const [subjectGrades, setSubjectGrades] = useState(() => safeList(() => Store.getSubjectGrades()));
  const [muhaffizScores, setMuhaffizScores] = useState(() => safeList(() => Store.getMuhaffizScores ? Store.getMuhaffizScores() : []));
  const [certificates, setCertificates] = useState(() => safeList(() => Store.getCertificates()));
  const [fees, setFees] = useState(() => safeList(() => Store.getFees()));

  const reloadRequests = useCallback(async () => setRequests(await getRequests()), []);
  const reloadSchedule = useCallback(async () => {
    const arr = (await loadSchedule()).slice();
    const order = Store.DAYS;
    arr.sort((a, b) => (order.indexOf(a.day) - order.indexOf(b.day)) || a.time.localeCompare(b.time));
    setSchedule(arr);
  }, []);
  const reloadManagement = useCallback(async () => setManagement(await loadManagement()), []);
  const reloadSupervisors = useCallback(async () => setSupervisors(await loadSupervisors()), []);
  const reloadProgress = useCallback(async () => setProgress(await loadProgress()), []);
  const reloadTasks = useCallback(async () => setTasks(await loadTasks()), []);
  const reloadExams = useCallback(async () => setExams(await loadExams()), []);
  const reloadLive = useCallback(async () => setLive(await loadLiveSessions()), []);
  const reloadHonors = useCallback(async () => setHonors(await loadHonors()), []);
  const reloadBlog = useCallback(async () => setBlog(await loadBlog()), []);
  const reloadMedia = useCallback(async () => setMedia(await loadMedia()), []);
  const reloadLibrary = useCallback(async () => setLibrary(await loadLibrary()), []);
  const reloadReflections = useCallback(async () => setReflections(await loadQuranReflections()), []);
  const reloadMemorizers = useCallback(async () => setMemorizers(await loadMemorizerSamples()), []);
  const reloadIsnad = useCallback(async () => setIsnadReadings(await loadIsnadReadings()), []);
  const reloadSubjects = useCallback(async () => setSubjects(await loadSubjects()), []);
  const reloadSubjectGrades = useCallback(async () => setSubjectGrades(await loadSubjectGrades()), []);
  const reloadMuhaffizScores = useCallback(async () => setMuhaffizScores(await loadMuhaffizScores()), []);
  const reloadCertificates = useCallback(async () => {
    try { setCertificates(await loadCertificates()); }
    catch (_) { setCertificates(Store.getCertificates()); }
  }, []);
  const reloadFees = useCallback(async () => setFees(await loadFees()), []);

  useEffect(() => {
    if (!authed) return undefined;
    let cancelled = false;
    const first = [reloadRequests(), reloadSupervisors()];
    const rest = () => {
      if (cancelled) return;
      reloadSchedule();
      reloadManagement();
      reloadProgress();
      reloadTasks();
      reloadExams();
      reloadLive();
      reloadHonors();
      reloadBlog();
      reloadMedia();
      reloadLibrary();
      reloadReflections();
      reloadMemorizers();
      reloadIsnad();
      reloadSubjects();
      reloadSubjectGrades();
      reloadMuhaffizScores();
      reloadCertificates();
      reloadFees();
    };
    Promise.all(first).then(rest).catch(rest);
    return () => { cancelled = true; };
  }, [authed, reloadRequests, reloadSchedule, reloadManagement, reloadSupervisors, reloadProgress, reloadTasks, reloadExams, reloadLive, reloadHonors, reloadBlog, reloadMedia, reloadLibrary, reloadReflections, reloadMemorizers, reloadIsnad, reloadSubjects, reloadSubjectGrades, reloadMuhaffizScores, reloadCertificates, reloadFees]);

  useEffect(() => {
    if (!authed) return undefined;
    const onRegs = () => { reloadRequests(); };
    const onStore = (e) => {
      if (!e.key || e.key === Store.KEYS.registrations) onRegs();
    };
    window.addEventListener("israa-registrations-update", onRegs);
    window.addEventListener("focus", onRegs);
    window.addEventListener("storage", onStore);
    const t = setInterval(reloadRequests, 20000);
    return () => {
      window.removeEventListener("israa-registrations-update", onRegs);
      window.removeEventListener("focus", onRegs);
      window.removeEventListener("storage", onStore);
      clearInterval(t);
    };
  }, [authed, reloadRequests]);

  useEffect(() => {
    if (!authed) return undefined;
    const onUp = () => reloadMuhaffizScores();
    window.addEventListener("israa-muhaffiz-scores-update", onUp);
    window.addEventListener("focus", onUp);
    const t = setInterval(onUp, 20000);
    return () => {
      window.removeEventListener("israa-muhaffiz-scores-update", onUp);
      window.removeEventListener("focus", onUp);
      clearInterval(t);
    };
  }, [authed, reloadMuhaffizScores]);

  useEffect(() => { Store.applyTheme(theme); }, [theme]);
  const toggleTheme = () => setTheme((t) => {
    const next = t === "light" ? "dark" : "light";
    Store.setTheme(next);
    return next;
  });

  // Navigate between panels and record each step in the browser history
  // so the browser Back button returns to the previous panel/step.
  // Optional second arg opens a specific home-content section: go("homecontent", "about")
  const go = useCallback((p, tab) => {
    setPanel(p);
    const nextTab = p === "homecontent" && tab ? String(tab) : "";
    setHomeTab(nextTab);
    const filePanels = p === "students" || p === "supervisors" || p === "deputies";
    const nextFile = filePanels && tab ? String(tab) : "";
    if (filePanels) setFileFocusId(nextFile);
    const extra = nextTab || nextFile;
    const target = extra ? `#${p}:${extra}` : `#${p}`;
    const url = `${window.location.pathname}${window.location.search}${target}`;
    if (window.location.hash !== target) {
      window.history.pushState({ adminPanel: p, homeTab: nextTab, fileId: nextFile }, "", url);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const openStudentFile = useCallback((id) => {
    if (!id) return;
    go("students", id);
  }, [go]);

  const openTeacherFile = useCallback((idOrName) => {
    const q = String(idOrName || "").trim();
    if (!q) return;
    const list = Store.getSupervisors() || [];
    const hit = list.find((s) => s.id === q)
      || list.find((s) => String(s.name || "").trim() === q);
    if (hit) go("supervisors", hit.id);
  }, [go]);

  const openMessages = useCallback((studentId) => {
    setMsgFocusId(studentId || "");
    go("messages");
  }, [go]);

  // Restore the panel from the URL hash when the user presses Back/Forward.
  // Ignore home-page hashes (#about, #register, …) that may linger after SPA navigation.
  useEffect(() => {
    if (!authed) return undefined;
    const applyHash = () => {
      const raw = (window.location.hash || "").replace(/^#/, "");
      const p = raw.split(":")[0];
      if (p && ADMIN_HASH_PANELS.has(p)) {
        const next = readAdminHash();
        setPanel(next.panel);
        setHomeTab(next.homeTab);
        setFileFocusId(next.fileId || "");
        return;
      }
      setPanel("dashboard");
      setHomeTab("");
      setFileFocusId("");
    };
    applyHash();
    window.addEventListener("popstate", applyHash);
    return () => window.removeEventListener("popstate", applyHash);
  }, [authed]);

  useEffect(() => {
    const onUp = () => setPermTick((n) => n + 1);
    window.addEventListener("israa-permissions-update", onUp);
    return () => window.removeEventListener("israa-permissions-update", onUp);
  }, []);

  useEffect(() => {
    if (!supaOn()) return;
    import("../lib/auth.js").then(({ getSessionMe }) =>
      getSessionMe().then((m) => {
        if (m && isStaffRole(m.role)) {
          enterStaff(m);
        }
      })
    );
  }, []);

  // عدّاد رسائل غير مقروءة — يجب أن يبقى قبل أي return مبكر (قواعد Hooks)
  useEffect(() => {
    if (!authed || !staffMe) return;
    const refresh = async () => {
      const list = await loadMessages();
      const ids = (requests || []).map((r) => r.id);
      setUnreadMsgs(unreadCount(list || [], {
        viewerSide: "supervisor",
        viewerId: staffMe.id || "admin",
        studentIds: ids,
      }));
    };
    refresh();
    const onUp = () => refresh();
    window.addEventListener("israa-messages-update", onUp);
    const t = setInterval(refresh, 20000);
    return () => {
      window.removeEventListener("israa-messages-update", onUp);
      clearInterval(t);
    };
  }, [authed, staffMe, requests]);

  // تنظيف بقايا الصفحة الرئيسية عند الدخول للوحة (intro / modal / تمرير)
  useEffect(() => {
    document.title = (Store.getSettings()?.academyName || "أكاديمية و مقرأة الإسراء العالمية") + " | Admin";
    document.body.classList.remove("intro-active", "modal-open");
    document.body.style.removeProperty("overflow");
    document.body.style.removeProperty("height");
    window.scrollTo(0, 0);
  }, []);

  // طرد الجلسة إن سُحبت صلاحية دخول اللوحة
  useEffect(() => {
    if (!staffMe) return;
    if (!can(staffMe, "system.adminLogin")) {
      releaseLiveSession(sessionUserId(staffMe));
      writeStaffSession(null);
      setStaffMe(null);
    }
  }, [staffMe, permTick]);

  async function handleLogin(e) {
    e.preventDefault();
    setLoginError("");
    if (supaOn()) {
      if (!email.trim() || !pwd) { setLoginError("أدخل البريد وكلمة المرور."); return; }
      const res = await signInAdmin(email.trim(), pwd);
      if (res.ok && res.me) {
        const got = await enterStaff(res.me);
        if (!got.ok) {
          setLoginError(got.reason === "duplicate" ? sessionDuplicateMessage() : sessionBusyMessage());
          return;
        }
        setLoginError("");
      } else if (res.error === "not_admin") {
        setLoginError("هذا الحساب ليس مشرفًا أو نائب مشرف. اطلب من المشرف العام منحك الصلاحية.");
      } else {
        setLoginError("البريد أو كلمة المرور غير صحيحة.");
      }
      return;
    }

    const loginId = email.trim();
    if (!loginId || !pwd) { setLoginError("أدخل اسم المستخدم وكلمة المرور."); return; }
    // المشرف العام فقط: اسم المستخدم + كلمة المرور، والتحقق على الخادم
    const adminCheck = await verifyAdminPassword(loginId, pwd);
    if (adminCheck.offline) { setLoginError("تعذّر الاتصال بالخادم. تحقّق من الاتصال وحاول مرة أخرى."); return; }
    if (adminCheck.ok) {
      const me = primaryAdminMe();
      const got = await enterStaff(me);
      if (!got.ok) setLoginError(got.reason === "duplicate" ? sessionDuplicateMessage() : sessionBusyMessage());
      return;
    }
    {
      await loadDeputies().catch(() => null);
      const dep = Store.findDeputyByLogin(loginId);
      const depCheck = dep ? await verifyAccountPassword("deputies", [dep.id], pwd) : null;
      if (dep && depCheck && !depCheck.offline && depCheck.matchedId === String(dep.id)) {
        const me = deputyToMe(dep);
        if (!can(me, "system.adminLogin")) {
          setLoginError("حساب النائب لا يملك صلاحية دخول لوحة الإدارة حاليًا.");
          return;
        }
        const got = await enterStaff(me);
        if (!got.ok) setLoginError(got.reason === "duplicate" ? sessionDuplicateMessage() : sessionBusyMessage());
        return;
      }
    }
    setLoginError("بيانات الدخول غير صحيحة.");
  }

  async function logout() {
    if (supaOn()) await authSignOut();
    await releaseLiveSession(sessionUserId(staffMe));
    writeStaffSession(null);
    setEmail("");
    setPwd("");
    setStaffMe(null);
  }

  if (authed && dupTab) {
    return (
      <div className="admin-body">
        <div className="admin-login" style={{ display: "flex" }}>
          <div className="admin-login__card">
            <img src="/assets/logo.png" alt="" className="admin-login__logo" />
            <h1>الحساب مفتوح في نافذة أخرى</h1>
            <p>{sessionDuplicateMessage()}</p>
            <button type="button" className="btn btn--gold btn--block" style={{ marginTop: 16 }} onClick={() => window.location.reload()}>
              حاول مرة أخرى
            </button>
            <Link to="/" className="btn btn--ghost btn--block" style={{ marginTop: 12 }}>← العودة إلى الصفحة الرئيسية</Link>
          </div>
        </div>
      </div>
    );
  }

  if (!authed) {
    return (
      <div className="admin-body">
        <div className="admin-login" style={{ display: "flex" }}>
          <form className="admin-login__card" onSubmit={handleLogin}>
            <img src="/assets/logo.png" alt="" className="admin-login__logo" />
            <h1>لوحة الإدارة</h1>
            <p>أكاديمية و مقرأة الإسراء العالمية — مشرف عام أو نائب مشرف</p>
            <div className="field">
              <label htmlFor="adminEmail">اسم المستخدم</label>
              <input type="text" id="adminEmail" placeholder="أدخل اسم المستخدم" autoComplete="username"
                value={email} onChange={(e) => setEmail(e.target.value)} />
              <label htmlFor="pwd">كلمة المرور</label>
              <input type="password" id="pwd" placeholder="أدخل كلمة المرور" autoComplete="current-password"
                value={pwd} onChange={(e) => setPwd(e.target.value)} />
            </div>
            <button type="submit" className="btn btn--gold btn--block" style={{ marginTop: 16 }}>دخول</button>
            <div className="admin-login__error">{loginError}</div>
            <Link to="/" className="btn btn--ghost btn--block" style={{ marginTop: 12 }}>← العودة إلى الصفحة الرئيسية</Link>
          </form>
        </div>
        <div className={"toast" + (toastMsg ? " show" : "")}>{toastMsg}</div>
      </div>
    );
  }

  void permTick;
  const may = (permId) => can(staffMe, permId);
  const mayPanel = (p) => {
    if (p === "requests") return may("students.approve") || may("students.all");
    const need = ADMIN_PANEL_PERMISSION[p];
    return !need || may(need);
  };

  const newCount = requests.filter((r) => isStudentPending(r)).length;
  const pendingTeachersCount = supervisors.filter((s) => Store.isSupervisorPending(s)).length;
  const approvedSupervisors = supervisors.filter((s) => Store.isSupervisorApproved(s));
  const assignableSupervisors = approvedSupervisors.filter((s) => s.active !== false);
  const approvedStudents = requests.filter((r) => isStudentApproved(r));
  const pendingStudents = requests.filter((r) => isStudentPending(r));
  const fileStudents = requests.filter((r) => !isStudentRejected(r));
  const navItem = (p, ic, label, extra, tab) => {
    if (!mayPanel(p)) return null;
    const active = panel === p && (tab ? homeTab === tab : (p !== "homecontent" || !homeTab));
    return (
      <button className={active ? "active" : ""} onClick={() => go(p, tab)}>
        <span className="admin-nav__ic">{ic}</span> {label} {extra}
      </button>
    );
  };

  const siteItemActive = (it) => {
    if (panel !== it.panel) return false;
    if (it.tab) return homeTab === it.tab;
    return it.panel !== "homecontent";
  };

  const toggleNavGroup = (id) => {
    setOpenNavGroups((o) => ({ ...o, [id]: !o[id] }));
  };

  return (
    <div className="admin-body">
      <div className="admin-topbar">
        <div className="container admin-topbar__inner">
          <div className="admin-topbar__brand">
            <img src="/assets/logo.png" alt="" />
            <div className="admin-topbar__titles">
              <b>{staffMe.role === "deputy" ? "لوحة نائب المشرف" : "لوحة المشرف العام"}</b>
              <span className="admin-topbar__who">{staffMe.name}</span>
            </div>
          </div>
          <div className="admin-topbar__actions">
            <MessageBell
              viewerId={staffMe.id || "admin"}
              viewerSide="supervisor"
              students={approvedStudents}
              onOpen={openMessages}
            />
            <Link to="/" className="btn btn--gold btn--sm">🏠 الرئيسية</Link>
            <button className="theme-toggle" type="button" aria-label="الوضع الليلي / النهاري" onClick={toggleTheme}>
              {theme === "light" ? "☀️" : "🌙"}
            </button>
            <button className="btn btn--gold-outline btn--sm" onClick={logout}>خروج</button>
          </div>
        </div>
      </div>

      <div className="container admin-layout">
        <nav className="admin-nav">
          <div className="admin-nav__group">
            <span className="admin-nav__label">عام</span>
            {navItem("dashboard", "▦", "لوحة التحكم")}
            {navItem("permissions", "⚖", "الصلاحيات")}
            {isPrimaryAdmin(staffMe) && navItem("deputies", "👤", "ملف نائب المشرف")}
            {staffMe.role === "deputy" && navItem("myfile", "🪪", "ملفي الشخصي")}
            <Link to="/" className="admin-nav__link"><span className="admin-nav__ic">⌂</span> الصفحة الرئيسية</Link>
          </div>
          <div className="admin-nav__group">
            <span className="admin-nav__label">الأشخاص والتشغيل</span>
            {navItem("requests", "✉", "طلبات الطلاب", newCount > 0 ? <span className="badge">{newCount}</span> : null)}
            {navItem("teacherApprovals", "✔", "موافقات المعلّمين", pendingTeachersCount > 0 ? <span className="badge">{pendingTeachersCount}</span> : null)}
            {navItem("students", "🎓", "ملفات الطلاب")}
            {navItem("accounts", "🔑", "دليل الحسابات")}
            {navItem("messages", "💬", "الرسائل", unreadMsgs ? <span className="badge">{unreadMsgs}</span> : null)}
            {navItem("fees", "💰", "المستحقات المالية")}
            {navItem("certs", "📜", "الشهادات الصادرة")}
            {navItem("reports", "📋", "التقارير")}
          </div>

          {SITE_MENU_ADMIN.map((g) => {
            const visible = g.items.filter((it) => may(it.perm));
            if (!visible.length) return null;
            const open = openNavGroups[g.id] !== false;
            return (
              <div className="admin-nav__group" key={g.id}>
                <button
                  type="button"
                  className={"admin-nav__group-toggle" + (visible.some(siteItemActive) ? " has-active" : "")}
                  onClick={() => toggleNavGroup(g.id)}
                  aria-expanded={open}
                >
                  <span className="admin-nav__ic">{g.ic}</span>
                  <span>{g.ar}</span>
                  <span className="admin-nav__caret">{open ? "▾" : "◂"}</span>
                </button>
                {open && (
                  <div className="admin-nav__sub">
                    {visible.map((it) => (
                      <button
                        key={it.id}
                        type="button"
                        className={siteItemActive(it) ? "active" : ""}
                        onClick={() => go(it.panel, it.tab)}
                      >
                        {it.ar}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          <div className="admin-nav__group">
            <span className="admin-nav__label">محتوى إضافي</span>
            {navItem("homecontent", "🏠", "كل محتوى الموقع")}
            {navItem("live", "🔴", "الحلقات المباشرة")}
          </div>
          <div className="admin-nav__group">
            <span className="admin-nav__label">النظام</span>
            {navItem("sessions", "🟢", "الجلسات")}
            {navItem("settings", "⚙", "الإعدادات")}
            <button className="admin-nav__link" onClick={logout}><span className="admin-nav__ic">⏻</span> تسجيل الخروج</button>
          </div>
        </nav>

        <div>
          {panel === "dashboard" && (
            <DashboardPanel
              requests={requests}
              schedule={schedule}
              live={live}
              supervisors={approvedSupervisors}
              management={management}
              pendingTeachers={pendingTeachersCount}
              go={go}
              staffMe={staffMe}
              mayPanel={mayPanel}
              may={may}
            />
          )}
          {panel === "permissions" && mayPanel("permissions") && <PermissionsPanel toast={toast} />}
          {panel === "deputies" && isPrimaryAdmin(staffMe) && <DeputiesPanel toast={toast} go={go} focusId={panel === "deputies" ? fileFocusId : ""} />}
          {panel === "myfile" && staffMe.role === "deputy" && <DeputySelfFile staffMe={staffMe} toast={toast} />}
          {panel === "requests" && mayPanel("requests") && (
            <RequestsPanel
              requests={requests}
              supervisors={assignableSupervisors}
              schedule={schedule}
              reload={reloadRequests}
              toast={toast}
              canAssignTeacher={may("students.assignTeacher")}
              onOpenStudent={openStudentFile}
              onOpenTeacher={openTeacherFile}
            />
          )}
          {panel === "teacherApprovals" && mayPanel("teacherApprovals") && (
            <TeacherApprovalsPanel supervisors={supervisors} reload={reloadSupervisors} toast={toast} />
          )}
          {panel === "homecontent" && mayPanel("homecontent") && (
            <HomeContentPanel toast={toast} initialTab={homeTab || undefined} />
          )}
          {panel === "stats" && mayPanel("stats") && (
            <AcademyStatsPanel toast={toast} />
          )}
          {panel === "reviews" && mayPanel("reviews") && (
            <ReviewsPanel toast={toast} />
          )}
          {panel === "schedule" && mayPanel("schedule") && (
            <SchedulePanel schedule={schedule} reload={reloadSchedule} toast={toast} supervisors={assignableSupervisors} />
          )}
          {panel === "circles" && mayPanel("circles") && (
            <CirclesPanel toast={toast} supervisors={assignableSupervisors} />
          )}
          {panel === "management" && mayPanel("management") && (
            <ManagementPanel management={management} reload={reloadManagement} toast={toast} />
          )}
          {panel === "supervisors" && mayPanel("supervisors") && (
            <SupervisorsPanel
              supervisors={approvedSupervisors}
              students={approvedStudents}
              reload={reloadSupervisors}
              toast={toast}
              canChangePassword={may("users.changePassword")}
              focusId={panel === "supervisors" ? fileFocusId : ""}
              onOpenStudent={openStudentFile}
            />
          )}
          {panel === "live" && mayPanel("live") && (
            <LivePanel live={live} schedule={schedule} reload={reloadLive} toast={toast} />
          )}
          {panel === "honor" && mayPanel("honor") && (
            <HonorPanel honors={honors} reload={reloadHonors} toast={toast} />
          )}
          {panel === "blog" && mayPanel("blog") && (
            <BlogPanel posts={blog} reload={reloadBlog} toast={toast} defaultAuthor={staffMe.name || "إدارة المقرأة"} />
          )}
          {panel === "media" && mayPanel("media") && (
            <MediaPanel items={media} reload={reloadMedia} toast={toast} />
          )}
          {panel === "library" && mayPanel("library") && (
            <LibraryPanel items={library} reload={reloadLibrary} toast={toast} />
          )}
          {panel === "reflections" && mayPanel("reflections") && (
            <ContentLibraryPanel sectionKey="reflections" items={reflections} reload={reloadReflections} toast={toast} />
          )}
          {panel === "memorizers" && mayPanel("memorizers") && (
            <ContentLibraryPanel sectionKey="memorizers" items={memorizers} reload={reloadMemorizers} toast={toast} />
          )}
          {panel === "isnad" && mayPanel("isnad") && (
            <ContentLibraryPanel sectionKey="isnad" items={isnadReadings} reload={reloadIsnad} toast={toast} />
          )}
          {panel === "students" && mayPanel("students") && (
            <StudentsPanel
              students={fileStudents}
              pendingRequests={pendingStudents}
              onOpenRequests={() => go("requests")}
              progress={progress}
              tasks={tasks}
              exams={exams}
              subjects={subjects}
              subjectGrades={subjectGrades}
              muhaffizScores={muhaffizScores}
              supervisors={assignableSupervisors}
              reloadProgress={reloadProgress}
              reloadTasks={reloadTasks}
              reloadExams={reloadExams}
              reloadSubjectGrades={reloadSubjectGrades}
              reloadMuhaffizScores={reloadMuhaffizScores}
              reloadStudents={reloadRequests}
              toast={toast}
              showCohortChart={may("progress.editAssigned") || may("grades.all")}
              showGradesCohort={may("grades.all")}
              allowProfileEdit
              allowCreate={may("students.create")}
              canAssignTeacher={may("students.assignTeacher")}
              canEditGrades={may("grades.all")}
              canEditProgress={may("progress.editAssigned") || may("grades.all")}
              canIssueCert={may("certs.issue")}
              canChangePassword={may("users.changePassword")}
              panelTitle="ملفات الطلاب"
              panelSubtitle="اضغط العين بجانب الاسم لفتح ملف الطالب. عين المعلّم تفتح ملفه."
              focusId={panel === "students" ? fileFocusId : ""}
              onOpenTeacher={openTeacherFile}
            />
          )}
          {panel === "accounts" && mayPanel("accounts") && (
            <UsersAccountsPanel
              students={fileStudents}
              supervisors={supervisors}
              toast={toast}
              go={go}
              staffMe={staffMe}
              canChangePassword={may("users.changePassword")}
              reloadStudents={reloadRequests}
              reloadSupervisors={reloadSupervisors}
            />
          )}
          {panel === "messages" && mayPanel("messages") && (
            <MessagesInboxPanel
              students={approvedStudents}
              viewerId={staffMe.id || "admin"}
              viewerSide="supervisor"
              toast={toast}
              initialStudentId={msgFocusId}
              title="صندوق رسائل الطلاب"
              subtitle="اقرأ رسائل الطلاب واردّ عليها هنا مباشرة دون فتح ملف الطالب."
            />
          )}
          {panel === "fees" && mayPanel("fees") && (
            <FeesPanel students={approvedStudents} fees={fees} reload={reloadFees} toast={toast} onOpenStudent={openStudentFile} />
          )}
          {panel === "reports" && mayPanel("reports") && (
            <AdminReportsPanel
              requests={requests}
              progress={progress}
              tasks={tasks}
              exams={exams}
              subjects={subjects}
              subjectGrades={subjectGrades}
              schedule={schedule}
              live={live}
              supervisors={assignableSupervisors}
              certificates={certificates}
              toast={toast}
            />
          )}
          {panel === "certs" && mayPanel("certs") && (
            <CertificatesPanel toast={toast} onOpenStudent={openStudentFile} onOpenTeacher={openTeacherFile} />
          )}
          {panel === "sessions" && mayPanel("sessions") && (
              <LiveSessionsPanel
                students={fileStudents}
                supervisors={supervisors}
                staffMe={staffMe}
                toast={toast}
              />
          )}
          {panel === "settings" && mayPanel("settings") && (
            <>
              {mayPanel("sessions") && (
              <LiveSessionsPanel
                students={fileStudents}
                supervisors={supervisors}
                staffMe={staffMe}
                toast={toast}
              />
              )}
              <SettingsPanel
                toast={toast}
                reloadAll={() => { reloadSchedule(); reloadManagement(); }}
                canChangePassword={may("users.changePassword")}
                canManageSubjects={may("system.subjects")}
              />
            </>
          )}
        </div>
      </div>

      <div className={"toast" + (toastMsg ? " show" : "")}>{toastMsg}</div>
    </div>
  );
}

/* ===================== DASHBOARD ===================== */
function DashboardPanel({ requests, schedule, live = [], supervisors = [], management, pendingTeachers = 0, go, staffMe, mayPanel, may }) {
  const newCount = requests.filter((r) => isStudentPending(r)).length;
  const approvedCount = requests.filter((r) => isStudentApproved(r)).length;
  const siteGroups = SITE_MENU_ADMIN.map((g) => ({
    title: g.ar,
    cards: g.items
      .filter((it) => !may || may(it.perm))
      .map((it) => ({
        p: it.panel,
        tab: it.tab,
        ic: g.ic,
        t: it.ar,
        s: it.tab ? "تعديل نصوص وبنود هذا القسم" : "إدارة المحتوى من لوحته الخاصة",
      })),
  })).filter((g) => g.cards.length);

  const groups = [
    {
      title: "الأشخاص والتشغيل",
      cards: [
        { p: "accounts", ic: "🔑", t: "دليل الحسابات", s: "كل المستخدمين وكلمات المرور في جدول قابل للتعديل" },
        { p: "students", ic: "🎓", t: "ملفات الطلاب", s: "إنشاء وتعديل أي ملف طالب وتعيين المعلّم" },
        { p: "messages", ic: "💬", t: "الرسائل", s: "قراءة والرد على رسائل الطلاب دون فتح ملفاتهم" },
        { p: "requests", ic: "📥", t: "طلبات الطلاب", s: "معالجة طلبات التسجيل الجديدة" },
        { p: "teacherApprovals", ic: "✔", t: "موافقات المعلّمين", s: "اعتماد الحسابات وتعيين التخصص" },
        { p: "fees", ic: "💰", t: "المستحقات", s: "رسوم ومستحقات الطلاب" },
        { p: "certs", ic: "📜", t: "الشهادات", s: "الشهادات الصادرة" },
        { p: "reports", ic: "📋", t: "التقارير", s: "تقارير شاملة للطلاب والمعلّمين" },
      ],
    },
    ...siteGroups,
    {
      title: "محتوى إضافي والنظام",
      cards: [
        { p: "homecontent", ic: "🏠", t: "كل محتوى الموقع", s: "كل النصوص والأقسام الظاهرة للزوّار" },
        { p: "live", ic: "🔴", t: "الحلقات المباشرة", s: "إدارة اللقاءات والروابط" },
        { p: "permissions", ic: "⚖", t: "الصلاحيات", s: "مشرف / نائب / معلّم / طالب — مجموعة أو شخص" },
        { p: "deputies", ic: "👤", t: "ملف نائب المشرف", s: "تعريف وإعداد ملفات نواب المشرف العام" },
        { p: "myfile", ic: "🪪", t: "ملفي الشخصي", s: "عرض ملفك الكامل: الهوية والتواصل والمسؤوليات" },
        { p: "settings", ic: "⚙️", t: "الإعدادات", s: "الجلسات الشغّالة، الموقع، النسخ الاحتياطي والأمان" },
        { p: "sessions", ic: "🟢", t: "الجلسات", s: "من المتصل الآن — Online / Offline وKick out" },
      ],
    },
  ].map((g) => ({
    ...g,
    cards: g.cards.filter((c) => {
      if (c.p === "deputies") return isPrimaryAdmin(staffMe);
      if (c.p === "myfile") return staffMe?.role === "deputy";
      if (c.tab) return !may || may("content.home");
      return !mayPanel || mayPanel(c.p);
    }),
  })).filter((g) => g.cards.length);
  return (
    <section className="admin-panel active">
      <div className="dash-welcome">
        <div className="dash-welcome__text">
          <span className="dash-welcome__tag">{staffMe?.role === "deputy" ? "نائب المشرف العام" : "لوحة المشرف العام"}</span>
          <h2>مرحبًا {staffMe?.name || "بك"} في أكاديمية و مقرأة الإسراء العالمية</h2>
          <p>
            {staffMe?.role === "deputy"
              ? "تعمل بصلاحيات نائب المشرف حسب ما فعّله المشرف العام."
              : "عدّل أقسام الموقع بنفس ترتيب القائمة: المقرأة، البرامج، المحتوى، واللوائح — مع صلاحية كاملة للتشغيل والنظام."}
          </p>
        </div>
        <img src="/assets/logo.png" alt="" className="dash-welcome__logo" />
      </div>
      <div className="admin-stats">
        <div className="admin-stat" style={{ cursor: "pointer" }} onClick={() => go("students")}><b>{approvedCount}</b><span>الطلاب المعتمدون</span></div>
        <div className="admin-stat" style={{ cursor: "pointer" }} onClick={() => go("requests")}><b>{newCount}</b><span>طلبات طلاب بانتظار الموافقة</span></div>
        <div className="admin-stat" style={{ cursor: "pointer" }} onClick={() => go("supervisors")}><b>{supervisors.length}</b><span>المعلّمون</span></div>
        <div className="admin-stat" style={{ cursor: pendingTeachers ? "pointer" : undefined }} onClick={() => pendingTeachers && go("teacherApprovals")}>
          <b>{pendingTeachers}</b><span>موافقات معلّمين</span>
        </div>
        <div className="admin-stat" style={{ cursor: "pointer" }} onClick={() => go("schedule")}><b>{schedule.length}</b><span>حصص الجدول</span></div>
        <div className="admin-stat" style={{ cursor: "pointer" }} onClick={() => go("live")}><b>{live.length}</b><span>حلقات مباشرة</span></div>
        <div className="admin-stat"><b>{management.length}</b><span>أعضاء الإدارة</span></div>
      </div>
      {groups.map((g) => (
        <div key={g.title}>
          <h3 className="dash-subtitle">{g.title}</h3>
          <div className="dash-actions">
            {g.cards.map((c) => (
              <button className="dash-card" key={(c.tab ? c.tab + ":" : "") + c.p + c.t} onClick={() => go(c.p, c.tab)}>
                <span className="dash-card__ic">{c.ic}</span><b>{c.t}</b><span>{c.s}</span>
              </button>
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}

/* ===================== TEACHER APPROVALS ===================== */
function findSupervisorTarget(s, list) {
  const all = list || [];
  const twins = all.filter((o) => o && o.id !== s.id && samePerson(o, s, { allowName: true }));
  return twins.find((o) => Store.isSupervisorApproved(o)) || twins[0] || s;
}

function TeacherApprovalsPanel({ supervisors, reload, toast }) {
  const pending = (supervisors || []).filter((s) => {
    if (!Store.isSupervisorPending(s)) return false;
    return !(supervisors || []).some((o) =>
      o.id !== s.id && Store.isSupervisorApproved(o) && samePerson(o, s, { allowName: true })
    );
  });
  const GLABEL = { male: "ذكر", female: "أنثى" };
  const [drafts, setDrafts] = useState({});
  const [errors, setErrors] = useState({});
  const [busyId, setBusyId] = useState("");

  function draftOf(s) {
    return drafts[s.id] || metaFromSupervisor(s);
  }

  function setDraft(s, meta) {
    setDrafts((d) => ({ ...d, [s.id]: meta }));
    setErrors((e) => {
      if (!e[s.id]) return e;
      const next = { ...e };
      delete next[s.id];
      return next;
    });
  }

  function dropLocalTwins(keepId, person) {
    (supervisors || []).forEach((row) => {
      if (row.id !== keepId && samePerson(row, person, { allowName: true })) {
        Store.removeSupervisor(row.id);
      }
    });
  }

  async function approve(s) {
    const twin = findSupervisorTarget(s, supervisors);
    if (twin.id !== s.id && Store.isSupervisorApproved(twin)) {
      Store.removeSupervisor(s.id);
      try { await apiRemove("supervisors", s.id); } catch (_) { /* نسخة محلية فقط */ }
      dropLocalTwins(twin.id, s);
      await reload();
      toast("هذا المعلّم معتمد مسبقًا على الخادم — أُزيل الطلب المكرر");
      return;
    }

    const meta = draftOf(s);
    const err = validateTeacherMeta(meta, { requireAll: true });
    if (err) {
      setErrors((e) => ({ ...e, [s.id]: err }));
      toast(err + " — اختر الدور والتخصص والدرجة ثم اضغط الموافقة.");
      return;
    }
    const patch = { status: "approved", ...metaToPatch(meta) };
    const targetId = twin.id || s.id;
    setBusyId(s.id);
    Store.updateSupervisor(targetId, patch);
    if (targetId !== s.id) Store.removeSupervisor(s.id);
    dropLocalTwins(targetId, { ...s, ...twin });
    try {
      await syncSupervisorRemote(targetId, patch, { ...twin, ...s, ...patch, id: targetId });
      await syncTeacherProfile(s.userId || twin.userId, "done");
      setDrafts((d) => {
        const next = { ...d };
        delete next[s.id];
        return next;
      });
      setErrors((e) => {
        const next = { ...e };
        delete next[s.id];
        return next;
      });
      await reload();
      toast("تمت الموافقة وتعيين التخصص والدرجة. يمكن للمعلّم الدخول الآن.");
    } catch (e) {
      const msg = (e && e.message) ? String(e.message) : "تعذّر حفظ الموافقة على الخادم";
      setErrors((errMap) => ({ ...errMap, [s.id]: msg }));
      toast(msg);
    } finally {
      setBusyId("");
    }
  }

  async function reject(s) {
    if (!confirm("رفض طلب هذا المعلّم/ة؟")) return;
    const patch = { status: "rejected", role: "", specialty: "", rank: "", active: false };
    setBusyId(s.id);
    Store.updateSupervisor(s.id, patch);
    try {
      await syncSupervisorRemote(s.id, patch, { ...s, ...patch });
      await syncTeacherProfile(s.userId, "new");
      await reload();
      toast("تم رفض الطلب");
    } catch (e) {
      toast((e && e.message) ? String(e.message) : "تعذّر حفظ الرفض على الخادم");
    } finally {
      setBusyId("");
    }
  }

  async function remove(s) {
    if (!confirm("حذف طلب التسجيل نهائيًا؟")) return;
    Store.removeSupervisor(s.id);
    try {
      await apiRemove("supervisors", s.id);
    } catch (_) { /* قد تكون النسخة محلية فقط */ }
    await reload();
    toast("تم حذف الطلب");
  }

  return (
    <section className="admin-panel active">
      <div className="admin-stats">
        <div className="admin-stat"><b>{pending.length}</b><span>بانتظار الموافقة</span></div>
      </div>
      <div className="admin-card">
        <div className="admin-head-row">
          <div>
            <h2>موافقات المعلّمين</h2>
            <p className="muted">حدّد الدور والتخصص والدرجة والبرامج ثم وافق ليتمكّن المعلّم من الدخول.</p>
          </div>
        </div>
        {!pending.length ? (
          <p className="schedule__empty" style={{ padding: "1.5rem 0" }}>لا توجد طلبات معلّمين بانتظار الموافقة.</p>
        ) : (
          <div style={{ display: "grid", gap: 18 }}>
            {pending.map((s) => {
              const meta = draftOf(s);
              const cardErr = errors[s.id] || "";
              return (
                <div key={s.id} className="admin-card" style={{ margin: 0, boxShadow: "none", border: "1px solid var(--line, rgba(0,0,0,.08))" }}>
                  <div className="admin-head-row" style={{ marginBottom: 12 }}>
                    <div>
                      <h3 style={{ margin: 0, fontSize: "1.05rem" }}>{s.name}</h3>
                      <p className="muted" style={{ margin: "4px 0 0" }}>
                        {GLABEL[s.gender] || "—"}
                        {s.email ? ` · ${s.email}` : ""}
                        {s.phone ? ` · ${s.phone}` : ""}
                        {s.createdAt ? ` · ${fmtDate(s.createdAt)}` : ""}
                      </p>
                    </div>
                  </div>
                  <TeacherMetaFields
                    meta={meta}
                    onChange={(m) => setDraft(s, m)}
                    gender={s.gender || "male"}
                    idPrefix={"ap-" + s.id}
                    compact
                  />
                  {cardErr ? (
                    <p className="form-error" role="alert" style={{ margin: "10px 0 0", color: "#b42318", fontWeight: 700 }}>
                      {cardErr}
                    </p>
                  ) : null}
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 14 }}>
                    <button type="button" className="btn btn--gold btn--sm" disabled={busyId === s.id} onClick={() => approve(s)}>
                      {busyId === s.id ? "جاري الاعتماد…" : "موافقة واعتماد"}
                    </button>
                    <button type="button" className="btn btn--gold-outline btn--sm" disabled={busyId === s.id} onClick={() => reject(s)}>رفض</button>
                    <button type="button" className="btn btn--danger btn--sm" disabled={busyId === s.id} onClick={() => remove(s)}>حذف</button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

/* ===================== REQUESTS ===================== */
function RequestsPanel({ requests, supervisors, schedule = [], reload, toast, canAssignTeacher = true, onOpenStudent, onOpenTeacher }) {
  const pending = (requests || []).filter((r) => isStudentPending(r));
  const processed = (requests || []).filter((r) => !isStudentPending(r));
  const [draftTeacher, setDraftTeacher] = useState({});
  const supsFor = (gender) =>
    (supervisors || []).filter((s) => s.name && s.active !== false && (!gender || !s.gender || s.gender === gender));
  const GLABEL = { male: "ذكر", female: "أنثى" };

  function teacherOf(r) {
    const d = draftTeacher[r.id];
    return (d !== undefined ? d : (r.supervisor || "")).trim();
  }

  function sessionsFor(r, teacher) {
    return studentSessions(schedule, {
      program: r.program,
      supervisor: teacher,
      gender: r.gender,
    }).slice(0, 8);
  }

  async function syncStudentProfile(id, patch) {
    if (!id) return;
    try { await apiPatch("profiles", id, patch); } catch (_) { /* optional */ }
  }

  function setTeacherDraft(r, value) {
    if (!canAssignTeacher) { toast("ليست لديك صلاحية تعيين معلّم"); return; }
    setDraftTeacher((d) => ({ ...d, [r.id]: value }));
  }

  async function approve(r) {
    const teacher = teacherOf(r);
    if (!teacher) { toast("عيّن معلّمًا قبل الموافقة لربط الطالب بحلقاته"); return; }
    const patch = { status: "approved", supervisor: teacher };
    Store.updateRegistration(r.id, patch);
    let saved = null;
    try {
      saved = await apiPatch("registrations", r.id, patch);
    } catch (err) {
      toast((err && err.message) ? String(err.message) : "تعذّر حفظ الموافقة على الخادم");
      return;
    }
    await syncStudentProfile(r.id, { status: "approved", supervisor: teacher, program: r.program || "" });
    setDraftTeacher((d) => {
      const next = { ...d };
      delete next[r.id];
      return next;
    });
    reload();
    toast(saved && saved.studentNo
      ? `تمت الموافقة — رقم الطالب: ${saved.studentNo}`
      : "تمت الموافقة وربط الطالب بالمعلّم والجدول");
  }

  async function reject(r) {
    if (!confirm("رفض طلب هذا الطالب/ة؟ لن يتمكن من إكمال التسجيل.")) return;
    const patch = { status: "rejected", supervisor: "" };
    Store.updateRegistration(r.id, patch);
    try {
      await apiPatch("registrations", r.id, patch);
    } catch (err) {
      toast((err && err.message) ? String(err.message) : "تعذّر حفظ الرفض على الخادم");
      return;
    }
    await syncStudentProfile(r.id, { status: "rejected" });
    reload();
    toast("تم رفض الطلب");
  }

  function remove(r) {
    if (!confirm("حذف هذا الطلب نهائيًا؟")) return;
    persistLocal(
      () => Store.removeRegistration(r.id),
      () => apiRemove("registrations", r.id)
    );
    reload();
    toast("تم حذف الطلب");
  }

  function clearAll() {
    if (!confirm("سيتم حذف جميع الطلبات نهائيًا. متابعة؟")) return;
    persistLocal(
      () => Store.clearRegistrations(),
      () => apiWipe("registrations")
    );
    reload();
    toast("تم حذف جميع الطلبات");
  }

  const report = buildRegistrationsReport(requests);

  return (
    <section className="admin-panel active">
      <div className="admin-stats admin-stats--4">
        <div className="admin-stat">
          <span className="admin-stat__label">إجمالي الطلبات</span>
          <b className="admin-stat__num">{requests.length}</b>
        </div>
        <div className="admin-stat admin-stat--new">
          <span className="admin-stat__label">بانتظار الموافقة</span>
          <b className="admin-stat__num">{pending.length}</b>
        </div>
        <div className="admin-stat admin-stat--done">
          <span className="admin-stat__label">معتمدون</span>
          <b className="admin-stat__num">{processed.filter((r) => isStudentApproved(r)).length}</b>
        </div>
        <div className="admin-stat admin-stat--contacted">
          <span className="admin-stat__label">مرفوضون</span>
          <b className="admin-stat__num">{processed.filter((r) => !isStudentApproved(r)).length}</b>
        </div>
      </div>

      <div className="admin-card">
        <div className="admin-head-row">
          <div>
            <h2>موافقات الطلاب</h2>
            <p className="muted">عيّن معلّمًا ثم وافق ليُربط الطالب بحلقات معلّمه في الجدول ويظهر في لوحة المعلّم.</p>
          </div>
          <div className="admin-head-row__actions">
            <ExportBar
              title="تقرير طلبات التسجيل"
              filename={report.filename}
              headers={report.headers}
              rows={report.rows}
              stats={report.stats}
              toast={toast}
            />
            <button className="btn btn--danger btn--sm" onClick={clearAll}>حذف الكل</button>
          </div>
        </div>

        {!pending.length ? (
          <p className="schedule__empty" style={{ padding: "1.5rem 0" }}>لا توجد طلبات طلاب بانتظار الموافقة.</p>
        ) : (
          <div style={{ display: "grid", gap: 18 }}>
            {pending.map((r) => {
              const teacher = teacherOf(r);
              const sessions = sessionsFor(r, teacher);
              const options = supsFor(r.gender);
              return (
                <div key={r.id} className="admin-card" style={{ margin: 0, boxShadow: "none", border: "1px solid var(--line, rgba(0,0,0,.08))" }}>
                  <div className="admin-head-row" style={{ marginBottom: 12 }}>
                    <div>
                      <h3 style={{ margin: 0, fontSize: "1.05rem", display: "flex", alignItems: "center", gap: 8 }}>
                        {r.name}
                        {onOpenStudent && (
                          <ViewFileBtn title={`عرض ملف ${r.name}`} onClick={() => onOpenStudent(r.id)} />
                        )}
                      </h3>
                      <p className="muted" style={{ margin: "4px 0 0" }}>
                        {GLABEL[r.gender] || "—"}
                        {r.program ? ` · ${r.program}` : ""}
                        {r.email ? ` · ${r.email}` : ""}
                        {r.phone ? ` · ${r.phone}` : ""}
                        {r.date ? ` · ${fmtDate(r.date)}` : ""}
                      </p>
                      {r.notes ? <p className="muted" style={{ margin: "6px 0 0" }}>ملاحظات: {r.notes}</p> : null}
                    </div>
                  </div>
                  <div className="admin-form" style={{ marginBottom: 8 }}>
                    <div className="field">
                      <label>المعلّم المعيّن (مطلوب للموافقة)</label>
                      {canAssignTeacher ? (
                        <select
                          className="sup-select"
                          value={teacher}
                          onChange={(e) => setTeacherDraft(r, e.target.value)}
                        >
                          <option value="">— اختر معلّمًا —</option>
                          {options.map((s) => (
                            <option key={s.id || s.name} value={s.name}>
                              {formatTeacherMetaLine(s) ? `${s.name} — ${formatTeacherMetaLine(s)}` : s.name}
                            </option>
                          ))}
                          {teacher && !options.some((s) => s.name === teacher) && (
                            <option value={teacher}>{teacher}</option>
                          )}
                        </select>
                      ) : (
                        <span>{teacher || "—"}</span>
                      )}
                    </div>
                  </div>
                  {teacher ? (
                    <div style={{ margin: "8px 0 12px" }}>
                      <p className="muted" style={{ marginBottom: 6 }}>
                        {sessions.length
                          ? `حصص الجدول التي سيُربط بها الطالب مع ${teacher}:`
                          : `لا توجد حصص في الجدول حالياً لـ ${teacher} مع برنامج ${r.program || "الطالب"}. يمكنك الموافقة الآن ثم إضافة الحصص من جدول المواعيد.`}
                      </p>
                      {sessions.map((e) => (
                        <div key={e.id || e.title + e.day + e.time} className="muted" style={{ fontSize: ".9rem" }}>
                          {e.day} · {fmtTime(e.time)} · {e.title || TYPE_LABEL(e.type)} {e.program ? `· ${e.program}` : ""}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="muted" style={{ marginBottom: 12 }}>اختر معلّمًا لعرض الحصص المرتبطة به في الجدول.</p>
                  )}
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    <button type="button" className="btn btn--gold btn--sm" onClick={() => approve(r)}>موافقة وربط بالمعلّم</button>
                    <button type="button" className="btn btn--gold-outline btn--sm" onClick={() => reject(r)}>رفض</button>
                    <button type="button" className="btn btn--danger btn--sm" onClick={() => remove(r)}>حذف</button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="admin-card">
        <h2>الطلبات المعالجة</h2>
        <p className="muted">الطلاب المعتمدون يظهرون في ملفات الطلاب ولوحة معلّمهم.</p>
        <div className="admin-table-wrap">
          <table className="admin-table admin-table--requests">
            <thead>
              <tr>
                <th>التاريخ</th>
                <th>الاسم</th>
                <th>الجنس</th>
                <th>البرنامج</th>
                <th>المعلّم</th>
                <th>الحالة</th>
                <th aria-label="إجراءات" />
              </tr>
            </thead>
            <tbody>
              {!processed.length ? (
                <tr><td colSpan="7" className="schedule__empty">لا توجد طلبات معالجة بعد.</td></tr>
              ) : (
                processed.map((r) => (
                  <tr key={r.id}>
                    <td className="admin-td--nowrap">{fmtDate(r.date)}</td>
                    <td>
                      <NameWithView
                        name={r.name}
                        title={`عرض ملف ${r.name}`}
                        onView={onOpenStudent ? () => onOpenStudent(r.id) : undefined}
                      />
                    </td>
                    <td>{GLABEL[r.gender] || "—"}</td>
                    <td>{r.program || "—"}</td>
                    <td>
                      <NameWithView
                        name={r.supervisor || "—"}
                        title={r.supervisor ? `عرض ملف المعلّم ${r.supervisor}` : ""}
                        onView={r.supervisor && onOpenTeacher ? () => onOpenTeacher(r.supervisor) : undefined}
                      />
                    </td>
                    <td>
                      <span className={"status-pill " + studentStatusClass(r)}>
                        {studentStatusLabel(r)}
                      </span>
                    </td>
                    <td><button className="icon-btn" title="حذف" onClick={() => remove(r)}>✕</button></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

/* ===================== SCHEDULE ===================== */
function SchedulePanel({ schedule, reload, toast, supervisors = [] }) {
  const empty = () => ({
    day: Store.DAYS[0],
    time: "",
    type: "recite",
    program: "",
    title: "",
    teacher: "",
    gender: "",
    weekStart: defaultWeekStart(),
  });
  const [form, setForm] = useState(empty);
  const [editId, setEditId] = useState("");
  const [weekStart, setWeekStart] = useState(() => defaultWeekStart());
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const GLABEL = { male: "ذكور", female: "إناث" };

  const weekSchedule = useMemo(
    () => filterScheduleByWeek(schedule, weekStart)
      .slice()
      .sort((a, b) => (Store.DAYS.indexOf(a.day) - Store.DAYS.indexOf(b.day)) || String(a.time).localeCompare(String(b.time))),
    [schedule, weekStart]
  );

  function syncLiveApi(liveEntry) {
    const payload = Store.livePayloadForApi(liveEntry);
    if (!payload) return Promise.resolve(null);
    return apiSave("live", payload);
  }

  function submit(e) {
    e.preventDefault();
    const entry = {
      ...form,
      title: form.title.trim(),
      teacher: form.teacher.trim(),
      weekStart: form.weekStart || weekStart || defaultWeekStart(),
    };
    if (editId) {
      persistLocal(
        () => Store.updateSchedule(editId, entry),
        async () => {
          await apiPatch("schedule", editId, entry);
          const hit = Store.getSchedule().find((r) => r.id === editId);
          await syncLiveApi(hit ? Store.syncLiveFromSchedule(hit) : null);
        }
      );
      toast("تم تحديث الموعد لهذا الأسبوع");
      setEditId("");
    } else {
      persistLocal(
        () => Store.addSchedule(entry),
        async () => {
          await apiAdd("schedule", entry);
          const liveEntry = Store.getLiveSessions().find(
            (l) => l.scheduleId === entry.id || l.id === "live_" + entry.id
          );
          await syncLiveApi(liveEntry || Store.syncLiveFromSchedule(entry));
        }
      );
      toast("تمت إضافة الموعد لهذا الأسبوع");
    }
    setWeekStart(entry.weekStart);
    reload();
    setForm(empty());
  }
  function startEdit(row) {
    setEditId(row.id);
    const ws = normalizeWeekStart(row) || weekStart || defaultWeekStart();
    setWeekStart(ws);
    setForm({
      day: row.day || Store.DAYS[0],
      time: row.time || "",
      type: row.type || "recite",
      program: row.program || "",
      title: row.title || "",
      teacher: row.teacher || "",
      gender: row.gender || "",
      weekStart: ws,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function remove(id) {
    const liveId = "live_" + id;
    persistLocal(
      () => Store.removeSchedule(id),
      async () => {
        await apiRemove("schedule", id);
        await apiRemove("live", liveId);
      }
    );
    reload();
    toast("تم حذف الموعد");
    if (editId === id) { setEditId(""); setForm(empty()); }
  }
  function reset() {
    if (!confirm("حذف كل مواعيد الجدول؟")) return;
    const rows = schedule || [];
    const liveIds = rows.map((e) => "live_" + e.id);
    const scheduleIds = new Set(rows.map((e) => e.id));
    persistLocal(
      () => {
        Store.saveSchedule([]);
        Store.saveLiveSessions(Store.getLiveSessions().filter((l) => {
          if (l.scheduleId && scheduleIds.has(l.scheduleId)) return false;
          if (l.id && liveIds.indexOf(l.id) >= 0) return false;
          return true;
        }));
      },
      async () => {
        await apiWipe("schedule");
        await Promise.all(liveIds.map((lid) => apiRemove("live", lid).catch(() => null)));
      }
    );
    reload();
    toast("تم مسح الجدول");
  }

  return (
    <section className="admin-panel active">
      <div className="admin-card">
        <h2>{editId ? "تعديل موعد" : "إضافة موعد جديد"}</h2>
        <p className="muted">كل موعد يُربَط بأسبوع محدّد من سنة 2026 حتى لا تتداخل الجداول بين الأسابيع.</p>
        <form className="admin-form" onSubmit={submit}>
          <div className="field field--full">
            <label>أسبوع الموعد</label>
            <WeekNav
              value={form.weekStart || weekStart}
              onChange={(w) => {
                setWeekStart(w);
                setForm((f) => ({ ...f, weekStart: w }));
              }}
            />
          </div>
          <div className="field">
            <label htmlFor="sDay">اليوم</label>
            <select id="sDay" value={form.day} onChange={set("day")} required>
              {Store.DAYS.map((d) => {
                const ymd = dateOfDayInWeek(form.weekStart || weekStart, d);
                return <option key={d} value={d}>{d}{ymd ? ` · ${formatYmdShort(ymd)}` : ""}</option>;
              })}
            </select>
          </div>
          <div className="field">
            <label htmlFor="sTime">الوقت</label>
            <input type="time" id="sTime" value={form.time} onChange={set("time")} required />
          </div>
          <div className="field">
            <label htmlFor="sType">النوع</label>
            <select id="sType" value={form.type} onChange={set("type")} required>
              <option value="recite">تسميع</option>
              <option value="lesson">درس</option>
              <option value="memorize">حفظ</option>
              <option value="exam">اختبار</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="sProgram">البرنامج المرتبط</label>
            <select id="sProgram" value={form.program} onChange={set("program")}>
              <option value="">عام (لكل الطلاب)</option>
              {Store.PROGRAMS.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="sGender">مخصّص لـ</label>
            <select id="sGender" value={form.gender} onChange={set("gender")}>
              <option value="">الجميع</option>
              <option value="male">الذكور</option>
              <option value="female">الإناث</option>
            </select>
          </div>
          <div className="field field--full">
            <label htmlFor="sTitle">عنوان الحلقة / الدرس</label>
            <input type="text" id="sTitle" placeholder="مثال: تسميع حلقة الحفظ (أ)" value={form.title} onChange={set("title")} required />
          </div>
          <div className="field field--full">
            <label htmlFor="sTeacher">المعلّم</label>
            <select id="sTeacher" value={form.teacher} onChange={set("teacher")}>
              <option value="">— اختر أو اكتب لاحقًا —</option>
              {supervisors.map((s) => <option key={s.id || s.name} value={s.name}>{s.name}{s.role ? ` — ${s.role}` : ""}</option>)}
              {form.teacher && !supervisors.some((s) => s.name === form.teacher) && (
                <option value={form.teacher}>{form.teacher}</option>
              )}
            </select>
            <input type="text" style={{ marginTop: 8 }} placeholder="أو اكتب اسم المعلّم يدويًا" value={form.teacher} onChange={set("teacher")} />
          </div>
          <button type="submit" className="btn btn--gold btn--sm">{editId ? "حفظ التعديل" : "إضافة الموعد"}</button>
          {editId && (
            <button type="button" className="btn btn--gold-outline btn--sm" onClick={() => { setEditId(""); setForm(empty()); }}>إلغاء</button>
          )}
        </form>
      </div>
      <div className="admin-card">
        <div className="admin-head-row">
          <div>
            <h2>مواعيد الأسبوع</h2>
            <p className="muted">{formatWeekLabel(weekStart)} — المواعيد بلا أسبوع تظهر في كل الأسابيع (قديمة).</p>
          </div>
          <div className="admin-head-row__actions">
            {(() => {
              const report = buildScheduleReport(weekSchedule, []);
              return (
                <ExportBar
                  title="تقرير جدول المواعيد"
                  filename={report.filename}
                  headers={report.headers}
                  rows={report.rows}
                  stats={report.stats}
                  toast={toast}
                />
              );
            })()}
            <button className="btn btn--gold-outline btn--sm" onClick={reset}>مسح الجدول</button>
          </div>
        </div>
        <WeekNav value={weekStart} onChange={(w) => { setWeekStart(w); setForm((f) => ({ ...f, weekStart: w })); }} />
        <div className="admin-table-wrap" style={{ marginTop: 14 }}>
          <table className="admin-table">
            <thead><tr><th>اليوم / التاريخ</th><th>الوقت</th><th>العنوان</th><th>النوع</th><th>البرنامج</th><th>مخصّص لـ</th><th>المعلّم</th><th></th></tr></thead>
            <tbody>
              {!weekSchedule.length ? (
                <tr><td colSpan="8" className="schedule__empty">لا توجد مواعيد في هذا الأسبوع.</td></tr>
              ) : (
                weekSchedule.map((e) => {
                  const ymd = dateOfDayInWeek(normalizeWeekStart(e) || weekStart, e.day);
                  return (
                  <tr key={e.id}>
                    <td>{e.day}{ymd ? ` · ${formatYmdShort(ymd)}` : ""}{!normalizeWeekStart(e) ? " · أسبوعي" : ""}</td>
                    <td>{e.time}</td>
                    <td>{e.title}</td>
                    <td><span className={"sched-type sched-type--" + (["recite", "lesson", "exam", "memorize"].indexOf(e.type) >= 0 ? e.type : "recite")}>{(Store.TYPES && Store.TYPES[e.type]) || "تسميع"}</span></td>
                    <td>{e.program || "عام"}</td>
                    <td>{GLABEL[e.gender] || "الجميع"}</td>
                    <td>{e.teacher || "—"}</td>
                    <td style={{ whiteSpace: "nowrap" }}>
                      <button type="button" className="btn btn--gold-outline btn--sm" onClick={() => startEdit(e)}>تعديل</button>{" "}
                      <button className="icon-btn" title="حذف" onClick={() => remove(e.id)}>✕</button>
                    </td>
                  </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

/* ===================== MANAGEMENT ===================== */
function ManagementPanel({ management, reload, toast }) {
  const empty = { name: "", role: "", phone: "" };
  const [form, setForm] = useState(empty);
  const [editId, setEditId] = useState("");
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  function submit(e) {
    e.preventDefault();
    const entry = { name: form.name.trim(), role: form.role.trim(), phone: form.phone.trim() };
    if (editId) {
      persistLocal(
        () => Store.updateManagement(editId, entry),
        () => apiPatch("management", editId, entry)
      );
      toast("تم تحديث العضو");
      setEditId("");
    } else {
      persistLocal(
        () => Store.addManagement(entry),
        () => apiAdd("management", entry)
      );
      toast("تمت إضافة العضو");
    }
    reload();
    setForm(empty);
  }
  function startEdit(m) {
    setEditId(m.id);
    setForm({ name: m.name || "", role: m.role || "", phone: m.phone || "" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function remove(id) {
    persistLocal(
      () => Store.removeManagement(id),
      () => apiRemove("management", id)
    );
    reload();
    toast("تم حذف العضو");
    if (editId === id) { setEditId(""); setForm(empty); }
  }
  function reset() {
    if (!confirm("حذف كل أعضاء الإدارة؟")) return;
    persistLocal(
      () => Store.saveManagement([]),
      () => apiWipe("management")
    );
    reload();
    toast("تم مسح قائمة الإدارة");
  }

  return (
    <section className="admin-panel active">
      <div className="admin-card">
        <h2>{editId ? "تعديل عضو إدارة" : "إضافة عضو إدارة"}</h2>
        <p className="muted">يظهر هؤلاء في قسم «إدارة المقرأة» في الصفحة الرئيسية.</p>
        <form className="admin-form" onSubmit={submit}>
          <div className="field"><label htmlFor="mName">الاسم</label><input type="text" id="mName" placeholder="اسم العضو" value={form.name} onChange={set("name")} required /></div>
          <div className="field"><label htmlFor="mRole">المنصب</label><input type="text" id="mRole" placeholder="مثال: المدير العام" value={form.role} onChange={set("role")} required /></div>
          <div className="field"><label htmlFor="mPhone">هاتف (اختياري)</label><input type="text" id="mPhone" placeholder="+966 ..." value={form.phone} onChange={set("phone")} /></div>
          <button type="submit" className="btn btn--gold btn--sm">{editId ? "حفظ التعديل" : "إضافة العضو"}</button>
          {editId && <button type="button" className="btn btn--gold-outline btn--sm" onClick={() => { setEditId(""); setForm(empty); }}>إلغاء</button>}
        </form>
      </div>
      <div className="admin-card">
        <div className="admin-head-row">
          <div><h2>أعضاء الإدارة</h2><p className="muted">عدّل أي عضو أو احذفه من القائمة.</p></div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
            {(() => {
              const report = buildManagementReport(management);
              return (
                <ExportBar
                  title="تقرير أعضاء الإدارة"
                  filename={report.filename}
                  headers={report.headers}
                  rows={report.rows}
                  stats={report.stats}
                  toast={toast}
                />
              );
            })()}
            <button className="btn btn--gold-outline btn--sm" onClick={reset}>مسح القائمة</button>
          </div>
        </div>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr><th>الاسم</th><th>المنصب</th><th>الهاتف</th><th></th></tr></thead>
            <tbody>
              {!management.length ? (
                <tr><td colSpan="4" className="schedule__empty">لا يوجد أعضاء.</td></tr>
              ) : (
                management.map((m) => (
                  <tr key={m.id}>
                    <td><strong>{m.name}</strong></td>
                    <td>{m.role}</td>
                    <td>{m.phone || "—"}</td>
                    <td style={{ whiteSpace: "nowrap" }}>
                      <button type="button" className="btn btn--gold-outline btn--sm" onClick={() => startEdit(m)}>تعديل</button>{" "}
                      <button className="icon-btn" title="حذف" onClick={() => remove(m.id)}>✕</button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

/* ===================== TEACHERS (SUPERVISORS LIST) ===================== */
function SupervisorsPanel({ supervisors, students = [], reload, toast, canChangePassword = false, focusId = "", onOpenStudent }) {
  const emptyForm = { name: "", phone: "", email: "", gender: "male", password: "", ...emptyTeacherMeta() };
  const GLABEL = { male: "ذكر", female: "أنثى" };
  const [form, setForm] = useState(emptyForm);
  const [avV, setAvV] = useState(0);
  const [selId, setSelId] = useState("");
  const [editForm, setEditForm] = useState({ name: "", phone: "", email: "", gender: "male", password: "", ...emptyTeacherMeta() });
  const scrolledFor = useRef("");
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const selected = (supervisors || []).find((s) => s.id === selId) || null;

  function onGenderChange(e) {
    const gender = e.target.value;
    setForm((f) => {
      const roles = Store.getTeacherRoles(gender);
      return { ...f, gender, role: roles.includes(f.role) ? f.role : "" };
    });
  }

  function onAvatar(id, e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    if (file.size > 1.5 * 1024 * 1024) { toast("الصورة كبيرة، اختر صورة أصغر من 1.5MB"); return; }
    const reader = new FileReader();
    reader.onload = () => { Store.setAvatar(id, reader.result); setAvV((v) => v + 1); toast("تم حفظ الصورة"); };
    reader.readAsDataURL(file);
  }

  async function add(e) {
    e.preventDefault();
    const err = validateTeacherMeta(form, { requireAll: true });
    if (err) { toast(err); return; }
    if (!form.password || String(form.password).length < 6) {
      toast("أدخل كلمة مرور للمعلّم (6 أحرف على الأقل)");
      return;
    }
    const entry = {
      name: form.name.trim(),
      phone: form.phone.trim(),
      email: (form.email || "").trim(),
      gender: form.gender || "male",
      password: form.password,
      status: "approved",
      createdAt: new Date().toISOString(),
      ...metaToPatch(form),
    };
    if (!entry.name) return;
    const conflict = await checkContactConflictMessage(entry.email, entry.phone);
    if (conflict) { toast(conflict); return; }
    persistLocal(
      () => Store.addSupervisor(entry),
      () => apiAdd("supervisors", entry)
    );
    apiSave("supervisors", entry);
    reload();
    toast("تمت إضافة المعلّم");
    setForm(emptyForm);
  }

  function startEdit(m) {
    setSelId(m.id);
    setEditForm({
      name: m.name || "",
      phone: m.phone || "",
      email: m.email || "",
      gender: m.gender || "male",
      password: "",
      ...metaFromSupervisor(m),
    });
    setTimeout(() => {
      try { document.getElementById("teacher-file")?.scrollIntoView({ behavior: "smooth", block: "start" }); } catch (_) { /* ignore */ }
    }, 40);
  }

  useEffect(() => {
    if (!focusId) return;
    const hit = (supervisors || []).find((s) => s.id === focusId);
    if (!hit) return;
    if (scrolledFor.current === focusId) {
      setSelId(focusId);
      return;
    }
    scrolledFor.current = focusId;
    startEdit(hit);
  }, [focusId, supervisors]);

  function fact(label, value) {
    return (
      <div className="tch-facts__item">
        <span>{label}</span>
        <b>{value || "—"}</b>
      </div>
    );
  }

  async function saveEdit(m) {
    const err = validateTeacherMeta(editForm, { requireAll: true });
    if (err) { toast(err); return; }
    if (!editForm.name.trim()) { toast("الاسم مطلوب"); return; }
    if (canChangePassword && editForm.password && String(editForm.password).length < 6) {
      toast("كلمة المرور الجديدة قصيرة جدًا (6 أحرف على الأقل)");
      return;
    }
    const patch = {
      name: editForm.name.trim(),
      phone: editForm.phone.trim(),
      email: editForm.email.trim(),
      gender: editForm.gender || "male",
      ...metaToPatch(editForm),
    };
    if (canChangePassword && editForm.password) patch.password = editForm.password;
    const conflict = await checkContactConflictMessage(patch.email, patch.phone, { excludeId: m.id });
    if (conflict) { toast(conflict); return; }
    persistLocal(
      () => Store.updateSupervisor(m.id, patch),
      () => apiPatch("supervisors", m.id, patch)
    );
    try {
      await syncSupervisorRemote(m.id, patch, { ...m, ...patch });
    } catch (e) {
      toast((e && e.message) ? String(e.message) : "تعذّر حفظ التعديل على الخادم");
      return;
    }
    setSelId(m.id);
    setEditForm({
      name: patch.name,
      phone: patch.phone,
      email: patch.email,
      gender: patch.gender,
      password: "",
      ...metaFromSupervisor({ ...m, ...patch }),
    });
    reload();
    toast("تم تحديث بيانات المعلّم");
  }

  function remove(id) {
    persistLocal(
      () => Store.removeSupervisor(id),
      () => apiRemove("supervisors", id)
    );
    apiRemove("supervisors", id);
    if (selId === id) setSelId("");
    reload();
    toast("تم حذف المعلّم");
  }
  function toggleTeacherActive(m) {
    const next = m.active === false;
    persistLocal(
      () => Store.updateSupervisor(m.id, { active: next }),
      () => apiPatch("supervisors", m.id, { active: next })
    );
    reload();
    toast(next
      ? "تم تفعيل حساب المعلّم — يمكنه الدخول وتعيين الطلاب"
      : "تم تجميد حساب المعلّم — لن يتمكن من الدخول");
  }
  function reset() {
    if (!confirm("حذف كل المعلّمين؟")) return;
    persistLocal(
      () => Store.saveSupervisors([]),
      () => apiWipe("supervisors")
    );
    reload();
    toast("تم مسح قائمة المعلّمين");
  }

  return (
    <section className="admin-panel active">
      <div className="admin-card">
        <h2>إضافة معلّم</h2>
        <p className="muted">أضف معلّمًا معتمدًا مع التخصص والدرجة والبرامج. طلبات التسجيل الذاتي تظهر في «موافقات المعلّمين».</p>
        <form onSubmit={add}>
          <div className="admin-form">
            <div className="field"><label htmlFor="supName">اسم المعلّم/ة</label><input type="text" id="supName" placeholder="اسم المعلّم/ة" value={form.name} onChange={set("name")} required /></div>
            <div className="field"><label htmlFor="supGender">الجنس</label>
              <select id="supGender" value={form.gender} onChange={onGenderChange}>
                <option value="male">ذكر</option>
                <option value="female">أنثى</option>
              </select>
            </div>
            <div className="field"><label htmlFor="supPhone">هاتف / وسيلة تواصل (اختياري)</label><input type="text" id="supPhone" placeholder="+966 ..." value={form.phone} onChange={set("phone")} /></div>
            <div className="field"><label htmlFor="supEmail">البريد (اختياري)</label><input type="email" id="supEmail" placeholder="teacher@mail.com" value={form.email || ""} onChange={set("email")} /></div>
            <div className="field"><label htmlFor="supPass">كلمة المرور للدخول</label><input type="password" id="supPass" placeholder="6 أحرف على الأقل" value={form.password || ""} onChange={set("password")} required autoComplete="new-password" /></div>
          </div>
          <TeacherMetaFields
            meta={form}
            onChange={(m) => setForm((f) => ({ ...f, ...m }))}
            gender={form.gender}
            idPrefix="sup-new"
          />
          <button type="submit" className="btn btn--gold btn--sm" style={{ marginTop: 12 }}>إضافة المعلّم</button>
        </form>
      </div>
      <div className="admin-card">
        <div className="admin-head-row">
          <div><h2>قائمة المعلّمين</h2><p className="muted">اختر معلّمًا لفتح ملفه الكامل: البيانات، التخصص، البرامج، والطلاب المعيّنون.</p></div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "flex-end" }}>
            {(() => {
              const report = buildSupervisorsRosterReport(supervisors);
              return (
                <ExportBar
                  title="تقرير قائمة المعلّمين"
                  filename={report.filename}
                  headers={report.headers}
                  rows={report.rows}
                  stats={report.stats}
                  toast={toast}
                />
              );
            })()}
            <div className="field" style={{ minWidth: 240, margin: 0 }}>
              <label htmlFor="tchSel">المعلّم</label>
              <select
                id="tchSel"
                value={selId}
                onChange={(e) => {
                  const id = e.target.value;
                  const hit = (supervisors || []).find((s) => s.id === id);
                  if (hit) startEdit(hit);
                  else setSelId("");
                }}
              >
                <option value="">— اختر معلّمًا —</option>
                {(supervisors || []).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}{s.role ? ` — ${s.role}` : ""}
                    {s.active === false ? " (مجمّد)" : ""}
                  </option>
                ))}
              </select>
            </div>
            <button className="btn btn--gold-outline btn--sm" onClick={reset}>مسح القائمة</button>
          </div>
        </div>
        <div className="admin-table-wrap">
          <table className="admin-table admin-table--teachers" data-rev={avV}>
            <thead>
              <tr>
                <th>الصورة</th>
                <th>الاسم</th>
                <th>الدور</th>
                <th>التخصص</th>
                <th>الحالة</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {!supervisors.length ? (
                <tr><td colSpan="6" className="schedule__empty">لا يوجد معلّمون.</td></tr>
              ) : (
                supervisors.map((m) => {
                  const av = Store.getAvatar(m.id);
                  const programs = teacherProgramList(m);
                  const open = selId === m.id;
                  return (
                    <tr key={m.id} className={open ? "is-selected" : ""}>
                      <td>
                        <div className="avatar-cell">
                          {av ? <img className="avatar-cell__img" src={av} alt={m.name} /> : <span className="avatar-cell__img" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", background: "var(--panel)" }}>{(m.name || "؟").charAt(0)}</span>}
                        </div>
                      </td>
                      <td>
                        <NameWithView
                          name={m.name}
                          title={`عرض ملف ${m.name}`}
                          onView={() => startEdit(m)}
                          open={open}
                        />
                      </td>
                      <td className="tch-td-clip">{m.role || "—"}</td>
                      <td className="tch-td-clip">{m.specialty || "—"}</td>
                      <td>
                        <span className={"status-pill " + (m.active === false ? "status-new" : "status-done")}>
                          {m.active === false ? "مجمّد" : "مفعّل"}
                        </span>
                        {programs.length ? (
                          <div className="muted" style={{ fontSize: ".75rem", marginTop: 4 }}>{programs.length} برنامج</div>
                        ) : null}
                      </td>
                      <td style={{ whiteSpace: "nowrap" }}>
                        <ViewFileBtn title={open ? "الملف مفتوح" : `عرض ملف ${m.name}`} onClick={() => startEdit(m)} open={open} />
                        {" "}
                        <button className="icon-btn" title="حذف" onClick={() => remove(m.id)}>✕</button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {!selected ? (
        <div className="admin-card"><p className="schedule__empty">لا يوجد معلّم محدد. اختر معلّمًا من القائمة بالأعلى لعرض ملفه كاملًا.</p></div>
      ) : (
        <>
          <div className="admin-card" id="teacher-file">
            <div className="stu-head">
              <div className="stu-avatar">
                {Store.getAvatar(selected.id) ? <img src={Store.getAvatar(selected.id)} alt={selected.name} /> : <span>{(selected.name || "؟").trim().charAt(0)}</span>}
                <label className="stu-avatar__edit" title="تغيير الصورة">
                  📷<input type="file" accept="image/*" hidden onChange={(e) => onAvatar(selected.id, e)} />
                </label>
              </div>
              <div className="stu-head__info">
                <h2>
                  {selected.name}{" "}
                  <span className={"status-pill " + (isAccountActive(selected) ? "status-done" : "status-new")}>
                    {accountActiveLabel(selected)}
                  </span>
                </h2>
                <p className="muted">{formatTeacherMetaLine(selected) || "لم يُحدَّد الدور والتخصص بعد"}</p>
                <p className="muted">
                  {GLABEL[selected.gender] || "—"}
                  {selected.phone ? ` · ${selected.phone}` : ""}
                  {selected.email ? ` · ${selected.email}` : ""}
                </p>
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "flex-start" }}>
                <button
                  type="button"
                  className={"btn btn--sm " + (selected.active === false ? "btn--gold" : "btn--danger")}
                  onClick={() => toggleTeacherActive(selected)}
                >
                  {selected.active === false ? "تفعيل الحساب" : "تجميد الحساب"}
                </button>
              </div>
            </div>

            <h3 className="stu-file__h">بيانات الملف</h3>
            <div className="tch-facts">
              {fact("الدور / المهمة", selected.role)}
              {fact("التخصص", selected.specialty)}
              {fact("الدرجة", selected.rank)}
              {fact("الجنس", GLABEL[selected.gender])}
              {fact("الهاتف", selected.phone)}
              {fact("البريد الإلكتروني", selected.email)}
              {fact("حد الطلاب", teacherMaxStudentsLabel(selected) || "بدون حد")}
              {fact("تاريخ التسجيل", selected.createdAt ? fmtDate(selected.createdAt) : "")}
              {fact("حالة الاعتماد", selected.status === "pending" ? "بانتظار الموافقة" : selected.status === "rejected" ? "مرفوض" : "معتمد")}
              {fact("عدد الطلاب المعيّنين", String((students || []).filter((r) => String(r.supervisor || "").trim() === String(selected.name || "").trim()).length))}
            </div>

            <h3 className="stu-file__h">البرامج المسموح بتدريسها</h3>
            {teacherProgramList(selected).length ? (
              <div className="tch-chips">
                {teacherProgramList(selected).map((p) => <span key={p} className="tch-chip">{p}</span>)}
              </div>
            ) : (
              <p className="muted">لم تُحدَّد برامج بعد.</p>
            )}

            {selected.notes ? (
              <>
                <h3 className="stu-file__h">ملاحظات إدارية</h3>
                <p style={{ margin: 0, lineHeight: 1.9 }}>{selected.notes}</p>
              </>
            ) : null}

            <h3 className="stu-file__h">الطلاب المعيّنون</h3>
            {(() => {
              const mine = (students || []).filter((r) => String(r.supervisor || "").trim() === String(selected.name || "").trim());
              if (!mine.length) return <p className="muted">لا يوجد طلاب معيّنون لهذا المعلّم حتى الآن.</p>;
              return (
                <ul className="tch-students">
                  {mine.map((r) => (
                    <li key={r.id} className="name-with-view" style={{ justifyContent: "space-between" }}>
                      <span>
                        <strong>{r.name}</strong>
                        {r.program ? ` — ${r.program}` : ""}
                        {r.phone ? ` · ${r.phone}` : ""}
                      </span>
                      {onOpenStudent && (
                        <ViewFileBtn title={`عرض ملف ${r.name}`} onClick={() => onOpenStudent(r.id)} />
                      )}
                    </li>
                  ))}
                </ul>
              );
            })()}
          </div>

          <div className="admin-card">
            <h2>تعديل بيانات المعلّم</h2>
            <p className="muted">حدّث الاسم والتواصل والدور والتخصص والدرجة والبرامج.</p>
            <form className="admin-form" onSubmit={(e) => { e.preventDefault(); saveEdit(selected); }}>
              <div className="field"><label>الاسم</label><input type="text" value={editForm.name} onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))} required /></div>
              <div className="field"><label>الجنس</label>
                <select value={editForm.gender} onChange={(e) => {
                  const gender = e.target.value;
                  const roles = Store.getTeacherRoles(gender);
                  setEditForm((f) => ({ ...f, gender, role: roles.includes(f.role) ? f.role : "" }));
                }}>
                  <option value="male">ذكر</option>
                  <option value="female">أنثى</option>
                </select>
              </div>
              <div className="field"><label>الهاتف</label><input type="text" value={editForm.phone} onChange={(e) => setEditForm((f) => ({ ...f, phone: e.target.value }))} /></div>
              <div className="field"><label>البريد</label><input type="email" value={editForm.email} onChange={(e) => setEditForm((f) => ({ ...f, email: e.target.value }))} /></div>
              {canChangePassword && (
                <div className="field"><label>كلمة مرور جديدة (اختياري)</label><input type="password" value={editForm.password || ""} onChange={(e) => setEditForm((f) => ({ ...f, password: e.target.value }))} placeholder="اتركه فارغًا للإبقاء" autoComplete="new-password" /></div>
              )}
            </form>
            <TeacherMetaFields
              meta={editForm}
              onChange={(meta) => setEditForm((f) => ({ ...f, ...meta }))}
              gender={editForm.gender || "male"}
              idPrefix={"sup-edit-" + selected.id}
            />
            <div style={{ marginTop: 14 }}>
              <button type="button" className="btn btn--gold btn--sm" onClick={() => saveEdit(selected)}>حفظ بيانات المعلّم</button>
            </div>
          </div>
        </>
      )}
    </section>
  );
}

/* ===================== LIVE SESSIONS ===================== */
function LivePanel({ live, schedule, reload, toast }) {
  const empty = { title: "", topic: "", teacher: "", link: "", time: "", gender: "" };
  const [form, setForm] = useState(empty);
  const [editId, setEditId] = useState("");
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const GLABEL = { male: "ذكور", female: "إناث" };

  function submit(e) {
    e.preventDefault();
    const entry = {
      title: form.title.trim(), topic: form.topic.trim(),
      teacher: form.teacher.trim(), link: form.link.trim(), time: form.time.trim(),
      gender: form.gender,
    };
    if (!entry.title && !entry.topic && !entry.teacher) { toast("اكتب عنوان اللقاء على الأقل"); return; }
    if (editId) {
      persistLocal(
        () => Store.updateLiveSession(editId, entry),
        () => apiPatch("live", editId, entry)
      );
      reload();
      toast("تم تحديث الحلقة");
    } else {
      persistLocal(
        () => Store.addLiveSession(entry),
        () => apiAdd("live", entry)
      );
      reload();
      toast("تمت إضافة الحلقة");
    }
    setForm(empty);
    setEditId("");
  }
  function edit(s) {
    setEditId(s.id);
    setForm({ title: s.title || "", topic: s.topic || "", teacher: s.teacher || "", link: s.link || "", time: s.time || "", gender: s.gender || "" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function cancelEdit() { setForm(empty); setEditId(""); }
  function remove(id) {
    persistLocal(
      () => Store.removeLiveSession(id),
      () => apiRemove("live", id)
    );
    reload();
    toast("تم حذف الحلقة");
  }
  function clearAll() {
    if (!confirm("حذف جميع الحلقات المباشرة؟")) return;
    persistLocal(
      () => Store.saveLiveSessions([]),
      () => apiWipe("live")
    );
    reload();
    toast("تم حذف الحلقات");
  }
  function importFromSchedule() {
    if (!schedule.length) { toast("لا يوجد جدول للاستيراد منه"); return; }
    const prev = live || [];
    const imported = schedule.map((e) => {
      const liveId = "live_" + e.id;
      const existing = prev.find((l) => l.scheduleId === e.id || l.id === liveId);
      return {
        id: liveId,
        scheduleId: e.id,
        title: e.title || "",
        topic: (Store.TYPES && Store.TYPES[e.type]) || "",
        teacher: e.teacher || "",
        link: (existing && existing.link) || "",
        time: (e.day || "") + " · " + (e.time || ""),
        gender: e.gender || "",
      };
    });
    // أبقِ اللقاءات اليدوية (غير المرتبطة بالجدول)
    const orphans = prev.filter((l) => {
      if (!l) return false;
      if (l.scheduleId && schedule.some((s) => s.id === l.scheduleId)) return false;
      if (l.id && String(l.id).startsWith("live_") && schedule.some((s) => ("live_" + s.id) === l.id)) return false;
      return !imported.some((i) => i.id === l.id);
    });
    const next = imported.concat(orphans);
    const apiRows = next.map((row) => Store.livePayloadForApi(row));
    persistLocal(
      () => Store.saveLiveSessions(next),
      () => apiSetAll("live", apiRows)
    );
    reload();
    toast("تم استيراد " + imported.length + " لقاء من الجدول — كل موعد يظهر في المباشر في يومه");
  }

  return (
    <section className="admin-panel active">
      <div className="admin-card">
        <h2>{editId ? "تعديل حلقة مباشرة" : "إضافة حلقة مباشرة"}</h2>
        <p className="muted">تظهر هذه الحلقات في قسم «التعلّم عن بُعد». مواعيد الجدول تظهر تلقائيًا في المباشر في يومها؛ إن تزامن أكثر من لقاء في نفس الساعة تظهر عدة شاشات.</p>
        <form className="admin-form" onSubmit={submit}>
          <div className="field field--full"><label>عنوان اللقاء</label><input type="text" placeholder="مثال: حلقة تلاوة وتجويد" value={form.title} onChange={set("title")} /></div>
          <div className="field field--full"><label>موضوع اللقاء</label><input type="text" placeholder="مثال: أحكام النون الساكنة والتنوين" value={form.topic} onChange={set("topic")} /></div>
          <div className="field"><label>المعلّم المقدّم</label><input type="text" placeholder="اسم المعلّم" value={form.teacher} onChange={set("teacher")} /></div>
          <div className="field"><label>الوقت (اختياري)</label><input type="text" placeholder="مثال: السبت · 18:00" value={form.time} onChange={set("time")} /></div>
          <div className="field"><label>مخصّص لـ</label><select value={form.gender} onChange={set("gender")}><option value="">الجميع</option><option value="male">الذكور</option><option value="female">الإناث</option></select></div>
          <div className="field field--full"><label>رابط الانضمام (زووم / واتساب)</label><input type="text" placeholder="https://zoom.us/j/... أو https://wa.me/9665xxxxxxx أو رقم واتساب" value={form.link} onChange={set("link")} /></div>
          <button type="submit" className="btn btn--gold btn--sm">{editId ? "حفظ التعديل" : "إضافة الحلقة"}</button>
          {editId && <button type="button" className="btn btn--gold-outline btn--sm" onClick={cancelEdit}>إلغاء</button>}
        </form>
      </div>
      <div className="admin-card">
        <div className="admin-head-row">
          <div><h2>الحلقات المباشرة الحالية</h2><p className="muted">في الصفحة الرئيسية يظهر لليوم الحالي فقط ما كان وقته يبدأ باسم يوم (مثل: السبت · 18:00). اللقاءات بلا يوم تظهر دائمًا.</p></div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
            {(() => {
              const report = buildLiveSessionsReport(live);
              return (
                <ExportBar
                  title="تقرير الحلقات المباشرة"
                  filename={report.filename}
                  headers={report.headers}
                  rows={report.rows}
                  stats={report.stats}
                  toast={toast}
                />
              );
            })()}
            <button className="btn btn--gold-outline btn--sm" onClick={importFromSchedule}>استيراد من الجدول</button>
            {live.length > 0 && <button className="btn btn--danger btn--sm" onClick={clearAll}>حذف الكل</button>}
          </div>
        </div>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr><th>العنوان</th><th>الموضوع</th><th>المعلّم</th><th>الوقت</th><th>مخصّص لـ</th><th>الرابط</th><th></th></tr></thead>
            <tbody>
              {!live.length ? (
                <tr><td colSpan="7" className="schedule__empty">لا توجد حلقات مباشرة بعد — ستظهر بطاقة واحدة من الإعدادات حتى تضيف حلقات.</td></tr>
              ) : live.map((e) => (
                <tr key={e.id}>
                  <td><strong>{e.title || "—"}</strong></td>
                  <td>{e.topic || "—"}</td>
                  <td>{e.teacher || "—"}</td>
                  <td>{e.time || "—"}</td>
                  <td>{GLABEL[e.gender] || "الجميع"}</td>
                  <td>{e.link ? <a href={e.link} target="_blank" rel="noreferrer" style={{ color: "var(--gold-300)" }}>رابط ↗</a> : <span className="muted">—</span>}</td>
                  <td style={{ whiteSpace: "nowrap" }}>
                    <button className="icon-btn" title="تعديل" onClick={() => edit(e)}>✎</button>
                    <button className="icon-btn" title="حذف" onClick={() => remove(e.id)}>✕</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

/* ===================== SETTINGS ===================== */
function SettingsPanel({ toast, reloadAll, canChangePassword = false, canManageSubjects = false }) {
  const [s, setS] = useState(() => Store.getSettings());
  const [gStatus, setGStatus] = useState({ text: "", error: false });
  const [newPwd, setNewPwd] = useState("");
  const [newUser, setNewUser] = useState("");
  const [visitorCount, setVisitorCount] = useState(() => getVisitorCount());
  const set = (k) => (e) => setS((o) => ({ ...o, [k]: e.target.value }));

  function saveSettings(e) {
    e.preventDefault();
    persistSettings({
      academyName: s.academyName.trim(),
      tagline: (s.tagline || "").trim(),
      email: (s.email || "").trim(),
      phone: (s.phone || "").trim(),
      location: (s.location || "").trim(),
      whatsapp: (s.whatsapp || "").trim(),
      facebook: (s.facebook || "").trim(),
      youtube: (s.youtube || "").trim(),
      instagram: (s.instagram || "").trim(),
      twitter: (s.twitter || "").trim(),
      telegram: (s.telegram || "").trim(),
      liveLink: (s.liveLink || "").trim(),
      liveLabel: (s.liveLabel || "").trim(),
      liveNote: (s.liveNote || "").trim(),
      liveTitle: (s.liveTitle || "").trim(),
      liveTopic: (s.liveTopic || "").trim(),
      liveTeacher: (s.liveTeacher || "").trim(),
      defaultTheme: s.defaultTheme,
      registrationOpen: String(s.registrationOpen) === "true",
    });
    toast("تم حفظ الإعدادات بنجاح");
  }
  function saveCertTpl(e) {
    e.preventDefault();
    persistSettings({
      certAcademySub: (s.certAcademySub || "").trim(),
      certTitle: (s.certTitle || "").trim(),
      certLeadSuffix: (s.certLeadSuffix || "").trim(),
      certAchievementLabel: (s.certAchievementLabel || "").trim(),
      certGradeLabel: (s.certGradeLabel || "").trim(),
      certBodyText: (s.certBodyText || "").trim(),
      certSignLabel: (s.certSignLabel || "").trim(),
      certSealLabel: (s.certSealLabel || "").trim(),
    });
    toast("تم حفظ قالب الشهادة");
  }
  function saveGoogle(e) {
    e.preventDefault();
    persistSettings({ googleScriptUrl: (s.googleScriptUrl || "").trim(), googleToken: (s.googleToken || "").trim() });
    toast("تم حفظ إعدادات الربط");
  }
  async function testGoogle() {
    persistSettings({ googleScriptUrl: (s.googleScriptUrl || "").trim(), googleToken: (s.googleToken || "").trim() });
    if (!cloudOn()) { setGStatus({ text: "الرجاء إدخال رابط صحيح يبدأ بـ https://", error: true }); return; }
    setGStatus({ text: "جارٍ الاختبار…", error: false });
    try {
      const sched = await Cloud.fetchSchedule();
      const reg = await Cloud.fetchRegistrations();
      if (sched && sched.ok) {
        if (reg && reg.ok) setGStatus({ text: "✓ تم الاتصال بنجاح، والرمز السري صحيح.", error: false });
        else setGStatus({ text: "✓ تم الاتصال، لكن الرمز السري غير مطابق (لن تظهر الطلبات).", error: false });
      } else {
        setGStatus({ text: "تعذّر قراءة البيانات — تأكد من نشر التطبيق بصلاحية (أي شخص).", error: true });
      }
    } catch (err) {
      setGStatus({ text: "فشل الاتصال — تحقق من الرابط ومن نشر التطبيق.", error: true });
    }
  }
  function savePassword(e) {
    e.preventDefault();
    if (!canChangePassword) { toast("ليست لديك صلاحية تغيير كلمة المرور"); return; }
    const user = newUser.trim();
    const v = newPwd.trim();
    if (!user && !v) { toast("لم يتم تغيير بيانات الدخول"); return; }
    const patch = {};
    if (user) patch.adminUsername = user;
    if (v) patch.adminPasswordNew = v;
    persistSettings(patch);
    setNewUser("");
    setNewPwd("");
    toast("تم تحديث بيانات دخول المشرف العام");
  }
  function resetAll() {
    if (confirm("سيتم استعادة كل الإعدادات والجدول إلى الوضع الافتراضي (لن تُحذف الطلبات). متابعة؟")) {
      Store.resetSettings();
      Store.resetSchedule();
      setS(Store.getSettings());
      reloadAll();
      toast("تمت إعادة الضبط");
    }
  }
  async function saveVisitorBase(e) {
    e.preventDefault();
    const base = setVisitorCountBase(s.visitorCountBase);
    setS((o) => ({ ...o, visitorCountBase: base }));
    if (cloudOn()) {
      try {
        await Cloud.admin("visitor_set_base", { value: base });
        const n = await refreshVisitorCount();
        setVisitorCount(n);
        toast("تم حفظ رقم البداية وتحديث العداد");
        return;
      } catch { /* fallback */ }
    }
    setVisitorCount(getVisitorCount());
    toast("تم حفظ رقم البداية");
  }
  async function refreshVisitors() {
    const n = await refreshVisitorCount();
    setVisitorCount(n);
    toast("تم تحديث عدد الزوار");
  }
  async function resetVisitors() {
    if (!confirm("إعادة ضبط عدّاد الزوار؟")) return;
    if (cloudOn()) {
      try {
        await Cloud.admin("visitor_reset");
        const n = await refreshVisitorCount();
        setVisitorCount(n);
        toast("تم إعادة ضبط العداد");
        return;
      } catch { /* fallback */ }
    }
    setVisitorCount(resetLocalVisitorCount());
    toast("تم إعادة ضبط العداد المحلي");
  }
  async function saveChatbot(e) {
    e.preventDefault();
    if (!cloudOn()) {
      toast("فعّل الربط مع Google أولاً لتفعيل المساعد الذكي");
      return;
    }
    const key = String(s.openaiApiKey || "").trim();
    if (key) {
      try {
        await Cloud.admin("openai_set_key", { key });
      } catch {
        toast("تعذّر حفظ مفتاح OpenAI");
        return;
      }
    }
    persistSettings({
      chatbotEnabled: String(s.chatbotEnabled) !== "false",
      openaiModel: (s.openaiModel || "gpt-4o-mini").trim(),
      chatbotConfigured: key ? true : !!Store.getSettings().chatbotConfigured,
    });
    setS((o) => ({ ...o, openaiApiKey: "", chatbotConfigured: key ? true : o.chatbotConfigured }));
    toast(key ? "تم حفظ إعدادات المساعد الذكي" : "تم حفظ الإعدادات");
  }
  async function syncChatKnowledge() {
    if (!cloudOn()) { toast("فعّل الربط مع Google أولاً"); return; }
    toast("جارٍ مزامنة معلومات الموقع…");
    const ok = await syncChatContext();
    if (ok) {
      setS((o) => ({ ...o, chatbotContextSyncedAt: Store.getSettings().chatbotContextSyncedAt }));
      toast("تم تحديث معلومات المساعد من الموقع");
    } else toast("تعذّرت المزامنة — تحقق من الربط");
  }

  return (
    <section className="admin-panel active">
      <div className="admin-card">
        <h2>إعدادات المقرأة</h2>
        <p className="muted">تتحكم هذه الإعدادات في بيانات الموقع العام مثل الاسم ومعلومات التواصل. لتحرير كلمة المدير ونصوص الأقسام استخدم لوحة «الصفحة الرئيسية».</p>
        <form className="admin-form" onSubmit={saveSettings}>
          <div className="field field--full"><label>اسم المقرأة</label><input type="text" value={s.academyName} onChange={set("academyName")} /></div>
          <div className="field field--full"><label>الوصف المختصر</label><input type="text" value={s.tagline || ""} onChange={set("tagline")} /></div>
          <div className="field"><label>البريد الإلكتروني</label><input type="text" value={s.email || ""} onChange={set("email")} /></div>
          <div className="field"><label>رقم الهاتف</label><input type="text" value={s.phone || ""} onChange={set("phone")} /></div>
          <div className="field field--full"><label>الموقع / طريقة الحضور</label><input type="text" value={s.location || ""} onChange={set("location")} /></div>
          <div className="field"><label>رابط واتساب (يظهر في الموقع)</label><input type="text" placeholder="https://wa.me/972566006311 أو رقم" value={s.whatsapp || ""} onChange={set("whatsapp")} /></div>
          <div className="field"><label>رابط فيسبوك</label><input type="text" placeholder="https://facebook.com/..." value={s.facebook || ""} onChange={set("facebook")} /></div>
          <div className="field"><label>رابط إنستغرام</label><input type="text" placeholder="https://instagram.com/..." value={s.instagram || ""} onChange={set("instagram")} /></div>
          <div className="field"><label>رابط تيليغرام</label><input type="text" placeholder="https://t.me/..." value={s.telegram || ""} onChange={set("telegram")} /></div>
          <div className="field"><label>رابط يوتيوب</label><input type="text" value={s.youtube || ""} onChange={set("youtube")} /></div>
          <div className="field"><label>رابط تويتر (X)</label><input type="text" value={s.twitter || ""} onChange={set("twitter")} /></div>
          <div className="field field--full"><label>رابط الحلقة المباشرة (زووم / واتساب)</label><input type="text" placeholder="https://zoom.us/j/... أو https://wa.me/9665xxxxxxx أو رقم واتساب" value={s.liveLink || ""} onChange={set("liveLink")} /></div>
          <div className="field"><label>نص زر الانضمام</label><input type="text" placeholder="انضم للحلقة المباشرة" value={s.liveLabel || ""} onChange={set("liveLabel")} /></div>
          <div className="field"><label>ملاحظة أسفل الزر</label><input type="text" placeholder="اضغط للانضمام عبر زووم أو واتساب" value={s.liveNote || ""} onChange={set("liveNote")} /></div>
          <div className="field"><label>الحلقة المباشرة: عنوان اللقاء</label><input type="text" placeholder="مثال: حلقة تلاوة وتجويد" value={s.liveTitle || ""} onChange={set("liveTitle")} /></div>
          <div className="field"><label>الحلقة المباشرة: موضوع اللقاء</label><input type="text" placeholder="مثال: أحكام النون الساكنة" value={s.liveTopic || ""} onChange={set("liveTopic")} /></div>
          <div className="field"><label>الحلقة المباشرة: المعلّم</label><input type="text" placeholder="اسم المعلّم المقدّم" value={s.liveTeacher || ""} onChange={set("liveTeacher")} /></div>
          <div className="field"><label>الوضع الافتراضي للموقع</label>
            <select value={s.defaultTheme} onChange={set("defaultTheme")}><option value="dark">ليلي (داكن)</option><option value="light">نهاري (فاتح)</option></select>
          </div>
          <div className="field"><label>حالة التسجيل</label>
            <select value={String(s.registrationOpen)} onChange={set("registrationOpen")}><option value="true">مفتوح</option><option value="false">مغلق</option></select>
          </div>
          <button type="submit" className="btn btn--gold btn--sm">حفظ الإعدادات</button>
        </form>
      </div>

      <div className="admin-card">
        <h2>قالب الشهادة الرسمية</h2>
        <p className="muted">يتحكم هذا القالب في النصوص الثابتة للشهادة الرسمية. يمكنك تجاوز أي نص لكل شهادة على حدة عند الإصدار.</p>
        <form className="admin-form" onSubmit={saveCertTpl}>
          <div className="field field--full"><label>عنوان إضافي تحت الترويسة (اختياري)</label><input type="text" placeholder="مثال: شهادة إتمام حفظ" value={s.certTitle || ""} onChange={set("certTitle")} /></div>
          <div className="field field--full"><label>وصف المقرأة (يظهر بعد الاسم)</label><input type="text" placeholder="لتعليم وتحفيظ القرآن الكريم" value={s.certAcademySub || ""} onChange={set("certAcademySub")} /></div>
          <div className="field field--full"><label>عبارة التقديم</label><input type="text" placeholder="بتقديرٍ واعتزازٍ بأن الأخ/ت:" value={s.certLeadSuffix || ""} onChange={set("certLeadSuffix")} /></div>
          <div className="field"><label>عبارة الإنجاز</label><input type="text" placeholder="قد أتمَّ وسردَ الجزء:" value={s.certAchievementLabel || ""} onChange={set("certAchievementLabel")} /></div>
          <div className="field"><label>عبارة التقدير</label><input type="text" placeholder="بتقديرٍ:" value={s.certGradeLabel || ""} onChange={set("certGradeLabel")} /></div>
          <div className="field field--full"><label>متن الشهادة (كل سطر فقرة مستقلة)</label><textarea rows="4" placeholder="وذلك بعد اجتياز التسميع..." value={s.certBodyText || ""} onChange={set("certBodyText")} /></div>
          <div className="field"><label>عنوان التوقيع</label><input type="text" placeholder="المعلّم/ة:" value={s.certSignLabel || ""} onChange={set("certSignLabel")} /></div>
          <div className="field"><label>عنوان الختم</label><input type="text" placeholder="الختم:" value={s.certSealLabel || ""} onChange={set("certSealLabel")} /></div>
          <button type="submit" className="btn btn--gold btn--sm">حفظ قالب الشهادة</button>
        </form>
      </div>

      <div className="admin-card">
        <h2>عداد زوار الموقع</h2>
        <p className="muted">يظهر العداد في أعلى يمين الصفحة الرئيسية. يُحسب زيارة واحدة لكل جلسة متصفح. عند تفعيل «الربط مع Google» يُحفظ العدد مركزيًا لجميع الزوار.</p>
        <p style={{ marginBottom: 12 }}><strong>العدد الحالي:</strong> {visitorCount.toLocaleString("ar-EG")}</p>
        <form className="admin-form" onSubmit={saveVisitorBase}>
          <div className="field"><label>رقم البداية (اختياري — لدمج زيارات سابقة)</label>
            <input type="number" min="0" step="1" value={s.visitorCountBase ?? 0} onChange={set("visitorCountBase")} />
          </div>
          <button type="submit" className="btn btn--gold btn--sm">حفظ رقم البداية</button>
          <button type="button" className="btn btn--gold-outline btn--sm" onClick={refreshVisitors}>تحديث العدد</button>
          <button type="button" className="btn btn--danger btn--sm" onClick={resetVisitors}>إعادة ضبط العداد</button>
        </form>
      </div>

      <div className="admin-card">
        <h2>المساعد الذكي (ChatGPT)</h2>
        <p className="muted">يردّ المساعد على أسئلة الزوار <strong>فقط</strong> بما يتعلق بأكاديمية و مقرأة الإسراء ومحتوى الموقع. يحتاج ربط Google Apps Script ومفتاح OpenAI API.</p>
        <form className="admin-form" onSubmit={saveChatbot}>
          <div className="field"><label>تفعيل المساعد</label>
            <select value={String(s.chatbotEnabled !== false)} onChange={set("chatbotEnabled")}>
              <option value="true">مفعّل</option>
              <option value="false">معطّل</option>
            </select>
          </div>
          <div className="field"><label>نموذج ChatGPT</label>
            <select value={s.openaiModel || "gpt-4o-mini"} onChange={set("openaiModel")}>
              <option value="gpt-4o-mini">gpt-4o-mini (اقتصادي)</option>
              <option value="gpt-4o">gpt-4o (أدق)</option>
            </select>
          </div>
          <div className="field field--full"><label>مفتاح OpenAI API</label>
            <input type="password" placeholder={s.chatbotConfigured ? "•••••••• (محفوظ — اتركه فارغًا للإبقاء)" : "sk-..."} value={s.openaiApiKey || ""} onChange={set("openaiApiKey")} autoComplete="off" />
          </div>
          {s.chatbotContextSyncedAt && (
            <p className="muted" style={{ fontSize: ".82rem" }}>آخر مزامنة للمحتوى: {new Date(s.chatbotContextSyncedAt).toLocaleString("ar-EG")}</p>
          )}
          <button type="submit" className="btn btn--gold btn--sm">حفظ إعدادات المساعد</button>
          <button type="button" className="btn btn--gold-outline btn--sm" onClick={syncChatKnowledge}>مزامنة محتوى الموقع</button>
        </form>
        <p className="muted" style={{ marginTop: 10, fontSize: ".82rem" }}>بعد تحديث السكربت في Google، انشر نسخة جديدة. ثم احفظ المفتاح واضغط «مزامنة محتوى الموقع».</p>
      </div>

      <div className="admin-card">
        <h2>الربط مع Google</h2>
        <p className="muted">اربط الموقع بجدول Google لاستقبال الطلبات وعرض الجدول على كل الأجهزة. اتبع الخطوات في ملف google-setup-AR.txt.</p>
        <form className="admin-form" onSubmit={saveGoogle}>
          <div className="field field--full"><label>رابط تطبيق الويب (Web App URL)</label><input type="text" placeholder="https://script.google.com/macros/s/.../exec" value={s.googleScriptUrl || ""} onChange={set("googleScriptUrl")} /></div>
          <div className="field field--full"><label>رمز الاتصال (يطابق SECRET في السكربت)</label><input type="text" placeholder="israa2026" value={s.googleToken || ""} onChange={set("googleToken")} /></div>
          <button type="submit" className="btn btn--gold btn--sm">حفظ الربط</button>
          <button type="button" className="btn btn--gold-outline btn--sm" onClick={testGoogle}>اختبار الاتصال</button>
        </form>
        <div className="admin-login__error" style={{ color: gStatus.error ? "#ff8a8a" : "var(--gold-300)" }}>{gStatus.text}</div>
      </div>

      {canChangePassword && (
        <div className="admin-card">
          <h2>الأمان</h2>
          <p className="muted">تحديث بيانات دخول المشرف العام (لا تُعرض للزوّار في صفحة الدخول).</p>
          <form className="admin-form" onSubmit={savePassword}>
            <div className="field"><label>اسم مستخدم جديد</label><input type="text" placeholder="اتركه فارغًا لعدم التغيير" value={newUser} onChange={(e) => setNewUser(e.target.value)} autoComplete="off" /></div>
            <div className="field"><label>كلمة مرور جديدة</label><input type="password" placeholder="اتركه فارغًا لعدم التغيير" value={newPwd} onChange={(e) => setNewPwd(e.target.value)} autoComplete="new-password" /></div>
            <button type="submit" className="btn btn--gold-outline btn--sm">تحديث بيانات الدخول</button>
          </form>
        </div>
      )}

      {canManageSubjects && <SubjectCatalogPanel toast={toast} />}

      <div className="admin-card">
        <h2>النسخ الاحتياطي والاسترجاع</h2>
        <p className="muted">احفظ كل بيانات المقرأة في ملف على جهازك حتى لا تضيع عند حذف المتصفّح أو البرنامج، واسترجعها متى شئت أو انقلها لجهاز آخر.</p>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
          <button className="btn btn--gold btn--sm" onClick={() => { exportData(); toast("تم تنزيل النسخة الاحتياطية"); }}>⬇ تنزيل نسخة احتياطية</button>
          <label className="btn btn--gold-outline btn--sm" style={{ cursor: "pointer", margin: 0 }}>
            ⬆ استرجاع من ملف
            <input
              type="file"
              accept="application/json,.json"
              hidden
              onChange={(e) => {
                const f = e.target.files && e.target.files[0];
                if (!f) return;
                if (!confirm("سيتم استبدال البيانات الحالية بمحتوى الملف. متابعة؟")) { e.target.value = ""; return; }
                importData(f)
                  .then((n) => { toast("تم استرجاع " + n + " مجموعة بيانات"); setTimeout(() => window.location.reload(), 700); })
                  .catch(() => toast("تعذّر قراءة الملف — تأكد أنه نسخة صحيحة"));
                e.target.value = "";
              }}
            />
          </label>
        </div>
        <p className="muted" style={{ marginTop: 12, fontSize: ".82rem" }}>للحفظ الدائم والمزامنة بين كل الأجهزة تلقائيًا، فعّل «الربط مع Google» بالأعلى.</p>
      </div>

      <div className="admin-card">
        <h2>منطقة الخطر</h2>
        <p className="muted">استعادة جميع الإعدادات إلى الوضع الافتراضي.</p>
        <button className="btn btn--danger btn--sm" onClick={resetAll}>إعادة ضبط كل البيانات</button>
      </div>
    </section>
  );
}
