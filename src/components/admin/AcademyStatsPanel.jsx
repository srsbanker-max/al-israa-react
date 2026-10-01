import { useEffect, useState } from "react";
import Store from "../../lib/store.js";
import { persistAcademyStats } from "../../lib/persist.js";
import { jsonStoreGet } from "../../lib/jsonStore.js";
import {
  AUTO_STAT_HINTS,
  COUNTRY_CATALOG,
  loadAutoCountries,
  loadAutoStats,
  mergeAcademyStats,
  STATS_STORE_KEY,
} from "../../lib/academyStats.js";
import { API_BASE } from "../../lib/apiClient.js";

export default function AcademyStatsPanel({ toast }) {
  const [stats, setStats] = useState(() => mergeAcademyStats(Store.getAcademyStats()));
  const [addCode, setAddCode] = useState("");
  const [auto, setAuto] = useState(null);
  const [autoStats, setAutoStats] = useState(null);

  useEffect(() => {
    loadAutoCountries(API_BASE).then(setAuto).catch(() => {});
    loadAutoStats(API_BASE).then(setAutoStats).catch(() => {});
  }, []);

  function StatRows({ group }) {
    return (
      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead><tr><th>البند</th><th>طريقة الحساب</th><th>الرقم المعروض</th></tr></thead>
          <tbody>
            {stats[group].map((r) => {
              const isAuto = r.mode !== "manual";
              const autoVal = autoStats && autoStats[r.id] != null ? autoStats[r.id] : null;
              return (
                <tr key={r.id}>
                  <td>
                    {r.ar}
                    {isAuto && <div className="muted" style={{ fontSize: ".78rem" }}>{AUTO_STAT_HINTS[r.id]}</div>}
                  </td>
                  <td>
                    <select value={isAuto ? "auto" : "manual"} onChange={(e) => setRow(group, r.id, "mode", e.target.value)}>
                      <option value="auto">تلقائي من قاعدة البيانات</option>
                      <option value="manual">يدوي</option>
                    </select>
                  </td>
                  <td>
                    {isAuto
                      ? <b>{autoVal == null ? "…" : autoVal}</b>
                      : <input type="number" min="0" value={r.value} onChange={(e) => setRow(group, r.id, "value", e.target.value)} />}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  }

  useEffect(() => {
    jsonStoreGet(STATS_STORE_KEY).then((raw) => {
      if (raw == null) return;
      setStats(mergeAcademyStats(raw));
    }).catch(() => {});
  }, []);

  function patch(partial) {
    setStats((s) => ({ ...s, ...partial }));
  }

  function setRow(group, id, field, value) {
    setStats((s) => ({
      ...s,
      [group]: (s[group] || []).map((r) => (r.id === id ? { ...r, [field]: value } : r)),
    }));
  }

  function setCountry(code, field, value) {
    setStats((s) => ({
      ...s,
      countries: (s.countries || []).map((c) => (c.code === code ? { ...c, [field]: value } : c)),
    }));
  }

  function addCountry() {
    const code = String(addCode || "").toUpperCase();
    const cat = COUNTRY_CATALOG.find((c) => c.code === code);
    if (!cat) return;
    if ((stats.countries || []).some((c) => c.code === code)) {
      toast("هذه الدولة موجودة مسبقًا");
      return;
    }
    setStats((s) => ({ ...s, countries: [...(s.countries || []), { ...cat, value: 0 }] }));
    setAddCode("");
  }

  function removeCountry(code) {
    setStats((s) => ({ ...s, countries: (s.countries || []).filter((c) => c.code !== code) }));
  }

  function save(e) {
    e.preventDefault();
    persistAcademyStats(stats);
    toast("تم حفظ الإحصائيات على الموقع");
  }

  const used = new Set((stats.countries || []).map((c) => c.code));
  const unused = COUNTRY_CATALOG.filter((c) => !used.has(c.code));

  return (
    <section className="admin-panel active">
      <form className="admin-card" onSubmit={save}>
        <h2>إحصائيات المقرأة</h2>
        <p className="muted">يعدّلها المشرف العام ونائب المشرف. تظهر للزوّار في قسم الإحصائيات ضمن عن المقرأة، مع الخريطة والدول.</p>

        <div className="form-grid">
          <div className="field"><label>العنوان الفرعي (عربي)</label><input value={stats.eyebrowAr || ""} onChange={(e) => patch({ eyebrowAr: e.target.value })} /></div>
          <div className="field"><label>Eyebrow (EN)</label><input value={stats.eyebrowEn || ""} onChange={(e) => patch({ eyebrowEn: e.target.value })} /></div>
          <div className="field field--full"><label>العنوان</label><input value={stats.titleAr || ""} onChange={(e) => patch({ titleAr: e.target.value })} /></div>
          <div className="field field--full"><label>Title (EN)</label><input value={stats.titleEn || ""} onChange={(e) => patch({ titleEn: e.target.value })} /></div>
          <div className="field field--full"><label>الوصف</label><textarea rows={2} value={stats.leadAr || ""} onChange={(e) => patch({ leadAr: e.target.value })} /></div>
          <div className="field field--full"><label>عنوان الخريطة</label><input value={stats.mapTitleAr || ""} onChange={(e) => patch({ mapTitleAr: e.target.value })} /></div>
        </div>

        <p className="muted" style={{ marginTop: 14 }}>
          البنود «التلقائية» تُحسب مباشرةً من الطلاب والإنجاز والمعلّمين والحلقات وتتحدّث وحدها. اختر «يدوي» لأي بند تريد كتابة رقمه بنفسك.
        </p>
        <h3 className="astats-admin__h">الطلاب والفئات</h3>
        {StatRows({ group: "people" })}

        <h3 className="astats-admin__h">التسميع والحفظ والحلقات</h3>
        {StatRows({ group: "ops" })}

        <h3 className="astats-admin__h">الدول على الخريطة</h3>
        <div className="field" style={{ maxWidth: 520 }}>
          <label>مصدر أرقام الدول</label>
          <select
            value={stats.countriesSource || "auto"}
            onChange={(e) => setStats((s) => ({ ...s, countriesSource: e.target.value }))}
          >
            <option value="auto">تلقائي — من رمز الدولة في أرقام هواتف التسجيلات</option>
            <option value="manual">يدوي — الأرقام في الجدول أدناه</option>
          </select>
          {auto && (
            <p className="muted" style={{ margin: "6px 0 0", fontSize: ".85rem" }}>
              التلقائي حاليًا: {auto.countries.length ? auto.countries.map((c) => `${c.ar} ${c.value}`).join("، ") : "لا توجد أرقام دولية بعد"}
              {auto.unknown ? ` — ${auto.unknown} رقم محلي أو غير معروف الدولة` : ""}
            </p>
          )}
        </div>
        <div className="admin-table-wrap" style={{ opacity: (stats.countriesSource || "auto") === "manual" ? 1 : 0.55 }}>
          <table className="admin-table">
            <thead><tr><th>الدولة</th><th>العدد</th><th></th></tr></thead>
            <tbody>
              {stats.countries.map((c) => (
                <tr key={c.code}>
                  <td>{c.ar}</td>
                  <td><input type="number" min="0" value={c.value} onChange={(e) => setCountry(c.code, "value", e.target.value)} /></td>
                  <td><button type="button" className="btn btn--ghost btn--xs" onClick={() => removeCountry(c.code)}>حذف</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="form-grid" style={{ marginTop: 10 }}>
          <div className="field">
            <label>إضافة دولة</label>
            <select value={addCode} onChange={(e) => setAddCode(e.target.value)}>
              <option value="">— اختر —</option>
              {unused.map((c) => <option key={c.code} value={c.code}>{c.ar}</option>)}
            </select>
          </div>
          <div className="field" style={{ alignSelf: "end" }}>
            <button type="button" className="btn btn--gold-outline" onClick={addCountry}>إضافة</button>
          </div>
        </div>

        <div className="admin-actions" style={{ marginTop: 18 }}>
          <button type="submit" className="btn btn--gold">حفظ الإحصائيات</button>
        </div>
      </form>
    </section>
  );
}
