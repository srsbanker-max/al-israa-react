import { useEffect, useState } from "react";
import Store from "../../lib/store.js";
import { persistHomeContent } from "../../lib/persist.js";
import { HOME_SECTIONS, DEFAULT_HOME_CONTENT, homeSectionLabel } from "../../lib/homeContent.js";
import { HOME_CONTENT_TAB_GROUPS } from "../../lib/siteMenuAdmin.js";
import { listKeyForTab, emptyItem, NO_LIST_TABS, PREVIEW_ANCHORS } from "./homeContentAdminHelpers.js";

function Field({ label, value, onChange, full, rows, type = "text", placeholder }) {
  const Tag = rows ? "textarea" : "input";
  const cls = "field" + (full ? " field--full" : "");
  return (
    <div className={cls}>
      <label>{label}</label>
      <Tag type={rows ? undefined : type} rows={rows} value={value || ""} placeholder={placeholder || ""} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

function ListTable({ cols, rows, onEdit, onRemove, emptyLabel }) {
  return (
    <div className="admin-table-wrap">
      <table className="admin-table">
        <thead><tr>{cols.map((c) => <th key={c.key}>{c.label}</th>)}<th></th></tr></thead>
        <tbody>
          {!rows.length ? (
            <tr><td colSpan={cols.length + 1} className="muted">{emptyLabel || "لا توجد بنود بعد."}</td></tr>
          ) : rows.map((row) => (
            <tr key={row.id}>
              {cols.map((c) => <td key={c.key}>{c.render ? c.render(row) : (row[c.key] || "").slice(0, 60)}</td>)}
              <td className="admin-table__actions">
                <button type="button" className="btn btn--ghost btn--xs" onClick={() => onEdit(row)}>تعديل</button>
                <button type="button" className="btn btn--ghost btn--xs" onClick={() => onRemove(row.id)}>حذف</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function HomeContentPanel({ toast, initialTab }) {
  const [tab, setTab] = useState(() => {
    if (initialTab && HOME_SECTIONS.some((s) => s.id === initialTab)) return initialTab;
    return "about";
  });
  const [content, setContent] = useState(() => Store.getHomeContent());
  const [itemForm, setItemForm] = useState(null);
  const [itemEditId, setItemEditId] = useState("");
  const [listMode, setListMode] = useState("perks");

  useEffect(() => {
    if (!initialTab) return;
    if (!HOME_SECTIONS.some((s) => s.id === initialTab)) return;
    setTab(initialTab);
    setListMode("perks");
    setItemForm(null);
    setItemEditId("");
  }, [initialTab]);

  const section = HOME_SECTIONS.find((s) => s.id === tab) || HOME_SECTIONS[0];
  const sec = content[tab] || {};

  function patchSection(id, patch) {
    setContent((c) => ({ ...c, [id]: { ...c[id], ...patch } }));
  }

  function saveAll(e) {
    e.preventDefault();
    persistHomeContent(content);
    toast("تم حفظ محتوى الصفحة الرئيسية على الموقع");
  }

  function resetSection() {
    if (!confirm("استعادة هذا القسم للنصوص الافتراضية؟")) return;
    setContent((c) => ({
      ...c,
      [tab]: JSON.parse(JSON.stringify(DEFAULT_HOME_CONTENT[tab])),
    }));
    toast("تمت استعادة «" + homeSectionLabel(tab) + "» — اضغط «حفظ» لتطبيقها على الموقع");
  }

  function listKey() { return listKeyForTab(tab, listMode); }

  function startAddItem(mode) {
    if (mode) setListMode(mode);
    setItemEditId("");
    setItemForm(emptyItem(tab, mode || listMode));
  }

  function startEditItem(row, mode) {
    if (mode) setListMode(mode);
    setItemEditId(row.id);
    const copy = { ...row };
    if (Array.isArray(copy.itemsAr)) copy._itemsArText = copy.itemsAr.join("\n");
    if (Array.isArray(copy.itemsEn)) copy._itemsEnText = copy.itemsEn.join("\n");
    setItemForm(copy);
  }

  function cancelItem() {
    setItemForm(null);
    setItemEditId("");
  }

  function saveItem(e) {
    e.preventDefault();
    if (!itemForm) return;
    const lk = listKey();
    const list = Array.isArray(sec[lk]) ? sec[lk].slice() : [];
    const entry = { ...itemForm };
    if (!entry.id) entry.id = "i" + Date.now();
    if (entry._itemsArText != null) {
      entry.itemsAr = String(entry._itemsArText).split("\n").map((s) => s.trim()).filter(Boolean);
      delete entry._itemsArText;
    }
    if (entry._itemsEnText != null) {
      entry.itemsEn = String(entry._itemsEnText).split("\n").map((s) => s.trim()).filter(Boolean);
      delete entry._itemsEnText;
    }
    const idx = list.findIndex((x) => x.id === entry.id);
    if (idx >= 0) list[idx] = entry;
    else list.push(entry);
    patchSection(tab, { [lk]: list });
    cancelItem();
    toast(itemEditId ? "تم تحديث البند" : "تمت إضافة البند");
  }

  function removeItem(id, lkOverride) {
    if (!confirm("حذف هذا البند؟")) return;
    const lk = lkOverride || listKey();
    patchSection(tab, { [lk]: (sec[lk] || []).filter((x) => x.id !== id) });
    toast("تم الحذف");
  }

  function renderItemForm() {
    if (!itemForm) return null;
    const set = (k) => (v) => setItemForm((f) => ({ ...f, [k]: v }));
    const lk = listKey();

    if (lk === "stats") {
      return (
        <form className="admin-form home-admin__item-form" onSubmit={saveItem}>
          <Field label="الرقم" type="number" value={itemForm.n} onChange={(v) => set("n")(Number(v) || 0)} />
          <Field label="التسمية (عربي)" value={itemForm.ar} onChange={set("ar")} />
          <Field label="Label (English)" value={itemForm.en} onChange={set("en")} />
          <div className="admin-form__actions">
            <button type="submit" className="btn btn--gold btn--sm">{itemEditId ? "حفظ" : "إضافة"}</button>
            <button type="button" className="btn btn--ghost btn--sm" onClick={cancelItem}>إلغاء</button>
          </div>
        </form>
      );
    }
    if (lk === "bullets") {
      return (
        <form className="admin-form home-admin__item-form" onSubmit={saveItem}>
          <Field label="العنوان المختصر (عربي)" value={itemForm.labelAr} onChange={set("labelAr")} />
          <Field label="Short label (English)" value={itemForm.labelEn} onChange={set("labelEn")} />
          <Field label="النص (عربي)" value={itemForm.textAr} onChange={set("textAr")} full rows={2} />
          <Field label="Text (English)" value={itemForm.textEn} onChange={set("textEn")} full rows={2} />
          <div className="admin-form__actions">
            <button type="submit" className="btn btn--gold btn--sm">{itemEditId ? "حفظ" : "إضافة"}</button>
            <button type="button" className="btn btn--ghost btn--sm" onClick={cancelItem}>إلغاء</button>
          </div>
        </form>
      );
    }
    if (lk === "cards") {
      return (
        <form className="admin-form home-admin__item-form" onSubmit={saveItem}>
          <Field label="العنوان (عربي)" value={itemForm.titleAr} onChange={set("titleAr")} />
          <Field label="Title (English)" value={itemForm.titleEn} onChange={set("titleEn")} />
          <Field label="النص (عربي)" value={itemForm.bodyAr} onChange={set("bodyAr")} full rows={3} />
          <Field label="Body (English)" value={itemForm.bodyEn} onChange={set("bodyEn")} full rows={3} />
          <div className="admin-form__actions">
            <button type="submit" className="btn btn--gold btn--sm">{itemEditId ? "حفظ" : "إضافة"}</button>
            <button type="button" className="btn btn--ghost btn--sm" onClick={cancelItem}>إلغاء</button>
          </div>
        </form>
      );
    }
    if (tab === "teachers") {
      return (
        <form className="admin-form home-admin__item-form" onSubmit={saveItem}>
          <Field label="حرف الأفاتار" value={itemForm.avatar} onChange={set("avatar")} placeholder="أ" />
          <Field label="الاسم (عربي)" value={itemForm.name} onChange={set("name")} />
          <Field label="Name (English)" value={itemForm.nameEn} onChange={set("nameEn")} />
          <Field label="الدور (عربي)" value={itemForm.role} onChange={set("role")} />
          <Field label="Role (English)" value={itemForm.roleEn} onChange={set("roleEn")} />
          <Field label="نبذة (عربي)" value={itemForm.bio} onChange={set("bio")} full rows={2} />
          <Field label="Bio (English)" value={itemForm.bioEn} onChange={set("bioEn")} full rows={2} />
          <div className="admin-form__actions">
            <button type="submit" className="btn btn--gold btn--sm">{itemEditId ? "حفظ" : "إضافة"}</button>
            <button type="button" className="btn btn--ghost btn--sm" onClick={cancelItem}>إلغاء</button>
          </div>
        </form>
      );
    }
    if (tab === "projects") {
      return (
        <form className="admin-form home-admin__item-form" onSubmit={saveItem}>
          <Field label="أيقونة (إيموجي)" value={itemForm.icon} onChange={set("icon")} />
          <Field label="العنوان (عربي)" value={itemForm.ar} onChange={set("ar")} />
          <Field label="Title (English)" value={itemForm.en} onChange={set("en")} />
          <Field label="الوصف (عربي)" value={itemForm.arT} onChange={set("arT")} full rows={2} />
          <Field label="Description (English)" value={itemForm.enT} onChange={set("enT")} full rows={2} />
          <Field label="الوسم (عربي)" value={itemForm.tag} onChange={set("tag")} />
          <Field label="Tag (English)" value={itemForm.tagEn} onChange={set("tagEn")} />
          <div className="admin-form__actions">
            <button type="submit" className="btn btn--gold btn--sm">{itemEditId ? "حفظ" : "إضافة"}</button>
            <button type="button" className="btn btn--ghost btn--sm" onClick={cancelItem}>إلغاء</button>
          </div>
        </form>
      );
    }
    if (tab === "faq") {
      return (
        <form className="admin-form home-admin__item-form" onSubmit={saveItem}>
          <Field label="السؤال (عربي)" value={itemForm.ar} onChange={set("ar")} full />
          <Field label="Question (English)" value={itemForm.en} onChange={set("en")} full />
          <Field label="الجواب (عربي)" value={itemForm.arA} onChange={set("arA")} full rows={3} />
          <Field label="Answer (English)" value={itemForm.enA} onChange={set("enA")} full rows={3} />
          <div className="admin-form__actions">
            <button type="submit" className="btn btn--gold btn--sm">{itemEditId ? "حفظ" : "إضافة"}</button>
            <button type="button" className="btn btn--ghost btn--sm" onClick={cancelItem}>إلغاء</button>
          </div>
        </form>
      );
    }
    if (tab === "summer") {
      return (
        <form className="admin-form home-admin__item-form" onSubmit={saveItem}>
          <Field label="أيقونة" value={itemForm.icon} onChange={set("icon")} />
          <Field label="العنوان (عربي)" value={itemForm.ar} onChange={set("ar")} />
          <Field label="Title (English)" value={itemForm.en} onChange={set("en")} />
          <Field label="الوصف (عربي)" value={itemForm.arT} onChange={set("arT")} full rows={2} />
          <Field label="Description (English)" value={itemForm.enT} onChange={set("enT")} full rows={2} />
          <Field label="المدة (عربي)" value={itemForm.dur} onChange={set("dur")} />
          <Field label="Duration (English)" value={itemForm.durEn} onChange={set("durEn")} />
          <Field label="المستوى (عربي)" value={itemForm.level} onChange={set("level")} />
          <Field label="Level (English)" value={itemForm.levelEn} onChange={set("levelEn")} />
          <div className="admin-form__actions">
            <button type="submit" className="btn btn--gold btn--sm">{itemEditId ? "حفظ" : "إضافة"}</button>
            <button type="button" className="btn btn--ghost btn--sm" onClick={cancelItem}>إلغاء</button>
          </div>
        </form>
      );
    }
    if (tab === "links") {
      return (
        <form className="admin-form home-admin__item-form" onSubmit={saveItem}>
          <Field label="أيقونة" value={itemForm.icon} onChange={set("icon")} />
          <Field label="العنوان (عربي)" value={itemForm.ar} onChange={set("ar")} />
          <Field label="Title (English)" value={itemForm.en} onChange={set("en")} />
          <Field label="الوصف (عربي)" value={itemForm.arT} onChange={set("arT")} full rows={2} />
          <Field label="Description (English)" value={itemForm.enT} onChange={set("enT")} full rows={2} />
          <Field label="الرابط (URL)" value={itemForm.url} onChange={set("url")} full />
          <div className="admin-form__actions">
            <button type="submit" className="btn btn--gold btn--sm">{itemEditId ? "حفظ" : "إضافة"}</button>
            <button type="button" className="btn btn--ghost btn--sm" onClick={cancelItem}>إلغاء</button>
          </div>
        </form>
      );
    }
    if (tab === "testimonials") {
      return (
        <form className="admin-form home-admin__item-form" onSubmit={saveItem}>
          <Field label="حرف الأفاتار" value={itemForm.a} onChange={set("a")} />
          <Field label="الاقتباس (عربي)" value={itemForm.ar} onChange={set("ar")} full rows={3} />
          <Field label="Quote (English)" value={itemForm.en} onChange={set("en")} full rows={3} />
          <Field label="الاسم (عربي)" value={itemForm.name} onChange={set("name")} />
          <Field label="Name (English)" value={itemForm.nameEn} onChange={set("nameEn")} />
          <Field label="الوصف (عربي)" value={itemForm.who} onChange={set("who")} />
          <Field label="Attribution (English)" value={itemForm.whoEn} onChange={set("whoEn")} />
          <div className="admin-form__actions">
            <button type="submit" className="btn btn--gold btn--sm">{itemEditId ? "حفظ" : "إضافة"}</button>
            <button type="button" className="btn btn--ghost btn--sm" onClick={cancelItem}>إلغاء</button>
          </div>
        </form>
      );
    }
    if (tab === "online") {
      return (
        <form className="admin-form home-admin__item-form" onSubmit={saveItem}>
          <Field label="العنوان (عربي)" value={itemForm.h} onChange={set("h")} />
          <Field label="Title (English)" value={itemForm.hEn} onChange={set("hEn")} />
          <Field label="النص (عربي)" value={itemForm.p} onChange={set("p")} full rows={2} />
          <Field label="Text (English)" value={itemForm.pEn} onChange={set("pEn")} full rows={2} />
          <div className="admin-form__actions">
            <button type="submit" className="btn btn--gold btn--sm">{itemEditId ? "حفظ" : "إضافة"}</button>
            <button type="button" className="btn btn--ghost btn--sm" onClick={cancelItem}>إلغاء</button>
          </div>
        </form>
      );
    }
    if (tab === "policies" || tab === "privacy" || tab === "huffaz") {
      return (
        <form className="admin-form home-admin__item-form" onSubmit={saveItem}>
          <Field label="عنوان البند (عربي)" value={itemForm.ar} onChange={set("ar")} full />
          <Field label="Title (English)" value={itemForm.en} onChange={set("en")} full />
          <Field label="المقدّمة (عربي)" value={itemForm.introAr} onChange={set("introAr")} full rows={2} />
          <Field label="Intro (English)" value={itemForm.introEn} onChange={set("introEn")} full rows={2} />
          <Field label="عنوان فرعي (عربي)" value={itemForm.subAr} onChange={set("subAr")} />
          <Field label="Subheading (English)" value={itemForm.subEn} onChange={set("subEn")} />
          <Field label="نقاط (عربي — سطر لكل نقطة)" value={itemForm._itemsArText ?? (itemForm.itemsAr || []).join("\n")} onChange={set("_itemsArText")} full rows={4} />
          <Field label="Bullets (English — one per line)" value={itemForm._itemsEnText ?? (itemForm.itemsEn || []).join("\n")} onChange={set("_itemsEnText")} full rows={4} />
          <Field label="ملاحظة (عربي)" value={itemForm.noteAr} onChange={set("noteAr")} full rows={2} />
          <Field label="Note (English)" value={itemForm.noteEn} onChange={set("noteEn")} full rows={2} />
          <div className="admin-form__actions">
            <button type="submit" className="btn btn--gold btn--sm">{itemEditId ? "حفظ" : "إضافة"}</button>
            <button type="button" className="btn btn--ghost btn--sm" onClick={cancelItem}>إلغاء</button>
          </div>
        </form>
      );
    }
    if (tab === "register" && listMode === "programs") {
      return (
        <form className="admin-form home-admin__item-form" onSubmit={saveItem}>
          <Field label="اسم البرنامج (عربي)" value={itemForm.ar} onChange={set("ar")} full />
          <Field label="Program (English)" value={itemForm.en} onChange={set("en")} full />
          <div className="admin-form__actions">
            <button type="submit" className="btn btn--gold btn--sm">{itemEditId ? "حفظ" : "إضافة"}</button>
            <button type="button" className="btn btn--ghost btn--sm" onClick={cancelItem}>إلغاء</button>
          </div>
        </form>
      );
    }
    if (tab === "chat") {
      return (
        <form className="admin-form home-admin__item-form" onSubmit={saveItem}>
          <Field label="السؤال السريع (عربي)" value={itemForm.ar} onChange={set("ar")} full />
          <Field label="Quick chip (English)" value={itemForm.en} onChange={set("en")} full />
          <div className="admin-form__actions">
            <button type="submit" className="btn btn--gold btn--sm">{itemEditId ? "حفظ" : "إضافة"}</button>
            <button type="button" className="btn btn--ghost btn--sm" onClick={cancelItem}>إلغاء</button>
          </div>
        </form>
      );
    }
    return (
      <form className="admin-form home-admin__item-form" onSubmit={saveItem}>
        <Field label="العنوان (عربي)" value={itemForm.ar} onChange={set("ar")} />
        <Field label="Title (English)" value={itemForm.en} onChange={set("en")} />
        <Field label="الوصف (عربي)" value={itemForm.arT} onChange={set("arT")} full rows={2} />
        <Field label="Description (English)" value={itemForm.enT} onChange={set("enT")} full rows={2} />
        <div className="admin-form__actions">
          <button type="submit" className="btn btn--gold btn--sm">{itemEditId ? "حفظ" : "إضافة"}</button>
          <button type="button" className="btn btn--ghost btn--sm" onClick={cancelItem}>إلغاء</button>
        </div>
      </form>
    );
  }

  function renderSectionFields() {
    const setSec = (patch) => patchSection(tab, patch);
    const set = (k) => (v) => setSec({ [k]: v });

    if (tab === "hero") {
      return (
        <>
          <Field label="العبارة العلوية (عربي)" value={sec.eyebrowAr} onChange={set("eyebrowAr")} full />
          <Field label="Top line (English)" value={sec.eyebrowEn} onChange={set("eyebrowEn")} full />
          <Field label="العنوان الرئيسي (عربي)" value={sec.titleAr} onChange={set("titleAr")} full />
          <Field label="Main title (English)" value={sec.titleEn} onChange={set("titleEn")} full />
          <Field label="الوصف (عربي)" value={sec.subtitleAr} onChange={set("subtitleAr")} full rows={3} />
          <Field label="Subtitle (English)" value={sec.subtitleEn} onChange={set("subtitleEn")} full rows={3} />
          <Field label="زر التسجيل (عربي)" value={sec.ctaPrimaryAr} onChange={set("ctaPrimaryAr")} />
          <Field label="Primary CTA (English)" value={sec.ctaPrimaryEn} onChange={set("ctaPrimaryEn")} />
          <Field label="زر البرامج (عربي)" value={sec.ctaSecondaryAr} onChange={set("ctaSecondaryAr")} />
          <Field label="Secondary CTA (English)" value={sec.ctaSecondaryEn} onChange={set("ctaSecondaryEn")} />
        </>
      );
    }
    if (tab === "about") {
      return (
        <>
          <Field label="العنوان الفرعي (عربي)" value={sec.eyebrowAr} onChange={set("eyebrowAr")} />
          <Field label="Eyebrow (English)" value={sec.eyebrowEn} onChange={set("eyebrowEn")} />
          <Field label="العنوان (عربي)" value={sec.titleAr} onChange={set("titleAr")} full />
          <Field label="Title (English)" value={sec.titleEn} onChange={set("titleEn")} full />
          <Field label="المقدّمة (عربي)" value={sec.leadAr} onChange={set("leadAr")} full rows={3} />
          <Field label="Lead (English)" value={sec.leadEn} onChange={set("leadEn")} full rows={3} />
          <Field label="رقم الشارة" type="number" value={sec.badgeNum} onChange={(v) => set("badgeNum")(Number(v) || 0)} />
          <Field label="نص الشارة (عربي)" value={sec.badgeAr} onChange={set("badgeAr")} />
          <Field label="Badge text (English)" value={sec.badgeEn} onChange={set("badgeEn")} />
          <Field label="زر «تعرّف علينا» (عربي)" value={sec.ctaAr} onChange={set("ctaAr")} />
          <Field label="CTA (English)" value={sec.ctaEn} onChange={set("ctaEn")} />
        </>
      );
    }
    if (tab === "word") {
      return (
        <>
          <Field label="عنوان الكلمة (عربي)" value={sec.titleAr} onChange={set("titleAr")} full placeholder="كلمة مدير المقرأة" />
          <Field label="Title (English)" value={sec.titleEn} onChange={set("titleEn")} full />
          <Field label="نص الكلمة (عربي)" value={sec.textAr} onChange={set("textAr")} full rows={5} placeholder="اكتب كلمة مدير المقرأة هنا..." />
          <Field label="Text (English)" value={sec.textEn} onChange={set("textEn")} full rows={5} />
        </>
      );
    }
    if (tab === "vision") {
      return (
        <>
          <Field label="عنوان القسم (عربي)" value={sec.titleAr} onChange={set("titleAr")} full />
          <Field label="Section title (English)" value={sec.titleEn} onChange={set("titleEn")} full />
        </>
      );
    }
    if (tab === "programs" || tab === "features") {
      return (
        <>
          <Field label="عنوان القسم (عربي)" value={sec.titleAr} onChange={set("titleAr")} full />
          <Field label="Section title (English)" value={sec.titleEn} onChange={set("titleEn")} full />
        </>
      );
    }
    if (tab === "teachers" || tab === "projects" || tab === "faq") {
      return (
        <>
          {(tab === "teachers" || tab === "projects" || tab === "faq") && (
            <>
              <Field label="العنوان الفرعي (عربي)" value={sec.eyebrowAr} onChange={set("eyebrowAr")} />
              <Field label="Eyebrow (English)" value={sec.eyebrowEn} onChange={set("eyebrowEn")} />
            </>
          )}
          <Field label="العنوان (عربي)" value={sec.titleAr} onChange={set("titleAr")} full />
          <Field label="Title (English)" value={sec.titleEn} onChange={set("titleEn")} full />
          {(tab === "teachers" || tab === "projects" || tab === "faq") && (
            <>
              <Field label="الوصف (عربي)" value={sec.leadAr} onChange={set("leadAr")} full rows={2} />
              <Field label="Lead (English)" value={sec.leadEn} onChange={set("leadEn")} full rows={2} />
            </>
          )}
        </>
      );
    }
    if (tab === "management") {
      return (
        <>
          <p className="muted home-admin__note">أعضاء فريق الإدارة (الأسماء والأدوار) يُضافون من لوحة «إدارة المقرأة».</p>
          <Field label="العنوان الفرعي (عربي)" value={sec.eyebrowAr} onChange={set("eyebrowAr")} />
          <Field label="Eyebrow (English)" value={sec.eyebrowEn} onChange={set("eyebrowEn")} />
          <Field label="العنوان (عربي)" value={sec.titleAr} onChange={set("titleAr")} full />
          <Field label="Title (English)" value={sec.titleEn} onChange={set("titleEn")} full />
          <Field label="الوصف (عربي)" value={sec.subtitleAr} onChange={set("subtitleAr")} full rows={2} />
          <Field label="Subtitle (English)" value={sec.subtitleEn} onChange={set("subtitleEn")} full rows={2} />
        </>
      );
    }
    if (tab === "intro") {
      return (
        <>
          <Field label="الشعار (عربي)" value={sec.taglineAr} onChange={set("taglineAr")} full />
          <Field label="عنوان البوابة (عربي)" value={sec.titleAr} onChange={set("titleAr")} full />
          <Field label="Gate title (English)" value={sec.titleEn} onChange={set("titleEn")} full />
          <Field label="العنوان الفرعي (إنجليزي)" value={sec.subEn} onChange={set("subEn")} full />
          <Field label="زر الدخول (عربي)" value={sec.btnAr} onChange={set("btnAr")} />
          <Field label="ملاحظة الزر (عربي)" value={sec.btnNoteAr} onChange={set("btnNoteAr")} />
          <Field label="تخطّي المقدمة (عربي)" value={sec.skipAr} onChange={set("skipAr")} />
        </>
      );
    }
    if (tab === "license") {
      return (
        <>
          <Field label="عنوان القسم (عربي)" value={sec.titleAr} onChange={set("titleAr")} full />
          <Field label="Section title (English)" value={sec.titleEn} onChange={set("titleEn")} full />
          <Field label="الوصف (عربي)" value={sec.subAr} onChange={set("subAr")} full />
          <Field label="Subtitle (English)" value={sec.subEn} onChange={set("subEn")} full />
          <Field label="تلميح التكبير (عربي)" value={sec.hintAr} onChange={set("hintAr")} />
          <Field label="Enlarge hint (English)" value={sec.hintEn} onChange={set("hintEn")} />
          <Field label="شارة التصريح (عربي)" value={sec.pillAr} onChange={set("pillAr")} />
          <Field label="Permit pill (English)" value={sec.pillEn} onChange={set("pillEn")} />
          <Field label="البسملة" value={sec.basmalaAr} onChange={set("basmalaAr")} full />
          <Field label="فقرة 1 (عربي)" value={sec.body1Ar} onChange={set("body1Ar")} full rows={2} />
          <Field label="Paragraph 1 (English)" value={sec.body1En} onChange={set("body1En")} full rows={2} />
          <Field label="فقرة 2 (عربي)" value={sec.body2Ar} onChange={set("body2Ar")} full rows={2} />
          <Field label="Paragraph 2 (English)" value={sec.body2En} onChange={set("body2En")} full rows={2} />
          <Field label="رقم التصريح (عربي)" value={sec.permitNumAr} onChange={set("permitNumAr")} />
          <Field label="Permit number (English)" value={sec.permitNumEn} onChange={set("permitNumEn")} />
          <Field label="الخاتمة (عربي)" value={sec.closingAr} onChange={set("closingAr")} full rows={2} />
          <Field label="Closing (English)" value={sec.closingEn} onChange={set("closingEn")} full rows={2} />
          <Field label="تاريخ الإصدار (عربي)" value={sec.issuedAr} onChange={set("issuedAr")} />
          <Field label="Issued (English)" value={sec.issuedEn} onChange={set("issuedEn")} />
          <Field label="تاريخ الانتهاء (عربي)" value={sec.expiresAr} onChange={set("expiresAr")} />
          <Field label="Expires (English)" value={sec.expiresEn} onChange={set("expiresEn")} />
          <p className="muted home-admin__note">اسم المقرأة في التصريح يُؤخذ من إعدادات «اسم المقرأة».</p>
        </>
      );
    }
    if (tab === "summer" || tab === "regulations" || tab === "links") {
      return (
        <>
          <Field label="العنوان الفرعي (عربي)" value={sec.eyebrowAr} onChange={set("eyebrowAr")} />
          <Field label="Eyebrow (English)" value={sec.eyebrowEn} onChange={set("eyebrowEn")} />
          <Field label="العنوان (عربي)" value={sec.titleAr} onChange={set("titleAr")} full />
          <Field label="Title (English)" value={sec.titleEn} onChange={set("titleEn")} full />
          <Field label="الوصف (عربي)" value={sec.leadAr} onChange={set("leadAr")} full rows={2} />
          <Field label="Lead (English)" value={sec.leadEn} onChange={set("leadEn")} full rows={2} />
          {tab === "summer" && (
            <>
              <Field label="زر التسجيل (عربي)" value={sec.btnAr} onChange={set("btnAr")} />
              <Field label="Button (English)" value={sec.btnEn} onChange={set("btnEn")} />
            </>
          )}
        </>
      );
    }
    if (tab === "online") {
      return (
        <>
          <Field label="العنوان الفرعي (عربي)" value={sec.eyebrowAr} onChange={set("eyebrowAr")} />
          <Field label="Eyebrow (English)" value={sec.eyebrowEn} onChange={set("eyebrowEn")} />
          <Field label="العنوان (عربي)" value={sec.titleAr} onChange={set("titleAr")} full />
          <Field label="Title (English)" value={sec.titleEn} onChange={set("titleEn")} full />
          <Field label="الوصف (عربي)" value={sec.leadAr} onChange={set("leadAr")} full rows={2} />
          <Field label="Lead (English)" value={sec.leadEn} onChange={set("leadEn")} full rows={2} />
          <Field label="شارة «مباشر» (عربي)" value={sec.liveBadgeAr} onChange={set("liveBadgeAr")} />
          <Field label="Live badge (English)" value={sec.liveBadgeEn} onChange={set("liveBadgeEn")} />
          <Field label="عنوان الحلقات (عربي)" value={sec.livesTitleAr} onChange={set("livesTitleAr")} />
          <Field label="Live sessions title (English)" value={sec.livesTitleEn} onChange={set("livesTitleEn")} />
          <p className="muted home-admin__note">الحلقات المباشرة تُدار من لوحة «الحلقات المباشرة» والإعدادات.</p>
        </>
      );
    }
    if (["schedule", "honor", "media", "blog", "library", "mushaf", "qiraat", "uthmani", "tarajim", "muhaffiz", "reflections", "memorizers", "isnad", "testimonials"].includes(tab)) {
      return (
        <>
          <Field label="العنوان الفرعي (عربي)" value={sec.eyebrowAr} onChange={set("eyebrowAr")} />
          <Field label="Eyebrow (English)" value={sec.eyebrowEn} onChange={set("eyebrowEn")} />
          <Field label="العنوان (عربي)" value={sec.titleAr} onChange={set("titleAr")} full />
          <Field label="Title (English)" value={sec.titleEn} onChange={set("titleEn")} full />
          {sec.leadAr != null && (
            <>
              <Field label="الوصف (عربي)" value={sec.leadAr} onChange={set("leadAr")} full rows={2} />
              <Field label="Lead (English)" value={sec.leadEn} onChange={set("leadEn")} full rows={2} />
            </>
          )}
          {tab === "schedule" && <p className="muted home-admin__note">مواعيد الجدول تُضاف من لوحة «الجدول».</p>}
          {tab === "honor" && <p className="muted home-admin__note">الشهادات تُضاف من لوحة «لوحة الشرف».</p>}
          {tab === "media" && <p className="muted home-admin__note">المحتوى الإعلامي من لوحة «المركز الإعلامي».</p>}
          {tab === "blog" && <p className="muted home-admin__note">المقالات من لوحة «المدوّنة».</p>}
          {tab === "library" && <p className="muted home-admin__note">موارد المكتبة من لوحة «المكتبة».</p>}
          {tab === "mushaf" && <p className="muted home-admin__note">المصحف المحفظ يعمل تلقائياً على الصفحة الرئيسية؛ هنا تعدّل العناوين فقط.</p>}
          {tab === "qiraat" && <p className="muted home-admin__note">مصحف القراءات العشر يعمل تلقائياً؛ هنا تعدّل العناوين فقط.</p>}
          {tab === "uthmani" && <p className="muted home-admin__note">المصحف العثماني بالقراءات يعمل تلقائياً؛ هنا تعدّل العناوين فقط.</p>}
          {tab === "tarajim" && <p className="muted home-admin__note">أصول وتراجم القراء تعمل تلقائياً؛ هنا تعدّل العناوين فقط.</p>}
          {tab === "muhaffiz" && <p className="muted home-admin__note">المحفّظ الذاتي يعمل تلقائياً تحت المصحف؛ هنا تعدّل العناوين فقط.</p>}
          {tab === "reflections" && <p className="muted home-admin__note">محتوى التأملات من لوحة «تأملات قرآنية».</p>}
          {tab === "memorizers" && <p className="muted home-admin__note">محتوى «نماذج من حفاظ المقرأة» من لوحة الإدارة بنفس الاسم.</p>}
          {tab === "isnad" && <p className="muted home-admin__note">محتوى «قراءات في السند المتصل» من لوحة الإدارة بنفس الاسم.</p>}
          {tab === "testimonials" && <p className="muted home-admin__note">تقييمات الزوار من النموذج العام تُدار من لوحة «التقييمات». هنا تعدّل العناوين والاقتباسات المميزة فقط.</p>}
        </>
      );
    }
    if (tab === "huffaz") {
      return (
        <>
          <Field label="العنوان الصغير (عربي)" value={sec.eyebrowAr} onChange={set("eyebrowAr")} />
          <Field label="Eyebrow (English)" value={sec.eyebrowEn} onChange={set("eyebrowEn")} />
          <Field label="العنوان (عربي)" value={sec.titleAr} onChange={set("titleAr")} full />
          <Field label="Title (English)" value={sec.titleEn} onChange={set("titleEn")} full />
          <Field label="المقدّمة (عربي)" value={sec.leadAr} onChange={set("leadAr")} full rows={2} />
          <Field label="Lead (English)" value={sec.leadEn} onChange={set("leadEn")} full rows={2} />
          <p className="muted home-admin__note">اكتب كل بند في سطر مستقل بصيغة «العنوان: الشرح» ليظهر العنوان بخط عريض.</p>
        </>
      );
    }
    if (tab === "policies" || tab === "privacy") {
      return (
        <>
          <Field label="عنوان الصفحة (عربي)" value={sec.titleAr} onChange={set("titleAr")} full />
          <Field label="Page title (English)" value={sec.titleEn} onChange={set("titleEn")} full />
          <Field label="المقدّمة (عربي)" value={sec.leadAr} onChange={set("leadAr")} full rows={2} />
          <Field label="Lead (English)" value={sec.leadEn} onChange={set("leadEn")} full rows={2} />
          <Field label="الشارة العلوية (عربي)" value={sec.pillAr} onChange={set("pillAr")} full />
          <Field label="Pill label (English)" value={sec.pillEn} onChange={set("pillEn")} full />
          {tab === "privacy" && <Field label="تاريخ آخر تحديث" value={sec.updatedAt} onChange={set("updatedAt")} placeholder="2026-07-09" />}
          <Field label="الخاتمة (عربي)" value={sec.closingAr} onChange={set("closingAr")} full />
          <Field label="Closing (English)" value={sec.closingEn} onChange={set("closingEn")} full />
          <Field label="حقوق النشر (عربي)" value={sec.closingSubAr} onChange={set("closingSubAr")} full />
          <Field label="Copyright (English)" value={sec.closingSubEn} onChange={set("closingSubEn")} full />
          {tab === "privacy" && (
            <>
              <Field label="عنوان التواصل (عربي)" value={sec.contactTitleAr} onChange={set("contactTitleAr")} full />
              <Field label="Contact title (English)" value={sec.contactTitleEn} onChange={set("contactTitleEn")} full />
              <Field label="نص التواصل (عربي)" value={sec.contactIntroAr} onChange={set("contactIntroAr")} full rows={2} />
              <Field label="Contact intro (English)" value={sec.contactIntroEn} onChange={set("contactIntroEn")} full rows={2} />
              <p className="muted home-admin__note">البريد والهاتف من «إعدادات المقرأة».</p>
            </>
          )}
        </>
      );
    }
    if (tab === "register") {
      return (
        <>
          <Field label="العنوان الفرعي (عربي)" value={sec.eyebrowAr} onChange={set("eyebrowAr")} />
          <Field label="Eyebrow (English)" value={sec.eyebrowEn} onChange={set("eyebrowEn")} />
          <Field label="العنوان (عربي)" value={sec.titleAr} onChange={set("titleAr")} full />
          <Field label="Title (English)" value={sec.titleEn} onChange={set("titleEn")} full />
          <Field label="الوصف (عربي)" value={sec.leadAr} onChange={set("leadAr")} full rows={2} />
          <Field label="Lead (English)" value={sec.leadEn} onChange={set("leadEn")} full rows={2} />
          <Field label="زر الإرسال (عربي)" value={sec.submitAr} onChange={set("submitAr")} />
          <Field label="Submit (English)" value={sec.submitEn} onChange={set("submitEn")} />
          <Field label="رسالة النجاح (عربي)" value={sec.successOpenAr} onChange={set("successOpenAr")} full rows={2} />
          <Field label="Success (English)" value={sec.successOpenEn} onChange={set("successOpenEn")} full rows={2} />
          <Field label="التسجيل مغلق (عربي)" value={sec.closedAr} onChange={set("closedAr")} full rows={2} />
          <Field label="Closed (English)" value={sec.closedEn} onChange={set("closedEn")} full rows={2} />
          <p className="muted home-admin__note">فتح/إغلاق التسجيل من «إعدادات المقرأة».</p>
        </>
      );
    }
    if (tab === "contact") {
      return (
        <>
          <Field label="العنوان الفرعي (عربي)" value={sec.eyebrowAr} onChange={set("eyebrowAr")} />
          <Field label="Eyebrow (English)" value={sec.eyebrowEn} onChange={set("eyebrowEn")} />
          <Field label="العنوان (عربي)" value={sec.titleAr} onChange={set("titleAr")} full />
          <Field label="Title (English)" value={sec.titleEn} onChange={set("titleEn")} full />
          <Field label="الوصف (عربي)" value={sec.leadAr} onChange={set("leadAr")} full rows={2} />
          <Field label="Lead (English)" value={sec.leadEn} onChange={set("leadEn")} full rows={2} />
          <Field label="الآية (عربي)" value={sec.verseAr} onChange={set("verseAr")} full rows={2} />
          <Field label="Verse (English)" value={sec.verseEn} onChange={set("verseEn")} full rows={2} />
          <Field label="مصدر الآية (عربي)" value={sec.verseSrcAr} onChange={set("verseSrcAr")} />
          <Field label="Verse source (English)" value={sec.verseSrcEn} onChange={set("verseSrcEn")} />
          <p className="muted home-admin__note">البريد والهاتف والموقع من «إعدادات المقرأة».</p>
        </>
      );
    }
    if (tab === "footer") {
      return (
        <>
          <Field label="وصف المقرأة (عربي)" value={sec.descAr} onChange={set("descAr")} full rows={3} />
          <Field label="Description (English)" value={sec.descEn} onChange={set("descEn")} full rows={3} />
        </>
      );
    }
    if (tab === "chat") {
      return (
        <>
          <Field label="عنوان المساعد (عربي)" value={sec.titleAr} onChange={set("titleAr")} full />
          <Field label="Title (English)" value={sec.titleEn} onChange={set("titleEn")} full />
          <Field label="رسالة الترحيب (عربي)" value={sec.greetingAr} onChange={set("greetingAr")} full rows={3} />
          <Field label="Greeting (English)" value={sec.greetingEn} onChange={set("greetingEn")} full rows={3} />
          <Field label="Placeholder (عربي)" value={sec.placeholderAr} onChange={set("placeholderAr")} />
          <Field label="Placeholder (English)" value={sec.placeholderEn} onChange={set("placeholderEn")} />
          <Field label="زر واتساب (عربي)" value={sec.waAr} onChange={set("waAr")} />
          <Field label="WhatsApp (English)" value={sec.waEn} onChange={set("waEn")} />
        </>
      );
    }
    return null;
  }

  function renderListSection() {
    if (NO_LIST_TABS.has(tab)) return null;

    if (tab === "register") {
      const perks = sec.perks || [];
      const programs = sec.programOptions || [];
      return (
        <>
          <div className="admin-card home-admin__list">
            <div className="home-admin__list-head">
              <h3>مزايا التسجيل ({perks.length})</h3>
              {!itemForm && listMode === "perks" && (
                <button type="button" className="btn btn--gold-outline btn--sm" onClick={() => startAddItem("perks")}>+ إضافة</button>
              )}
            </div>
            {listMode === "perks" && renderItemForm()}
            <ListTable cols={[{ key: "ar", label: "الميزة" }]} rows={perks} onEdit={(r) => startEditItem(r, "perks")} onRemove={(id) => removeItem(id, "perks")} />
          </div>
          <div className="admin-card home-admin__list">
            <div className="home-admin__list-head">
              <h3>خيارات البرامج ({programs.length})</h3>
              {!itemForm && listMode === "programs" && (
                <button type="button" className="btn btn--gold-outline btn--sm" onClick={() => startAddItem("programs")}>+ إضافة</button>
              )}
            </div>
            {listMode === "programs" && renderItemForm()}
            <ListTable cols={[{ key: "ar", label: "البرنامج" }]} rows={programs} onEdit={(r) => startEditItem(r, "programs")} onRemove={(id) => removeItem(id, "programOptions")} />
          </div>
        </>
      );
    }

    const lk = listKey();
    const list = sec[lk] || [];
    if (tab === "word") return null;

    let cols = [{ key: "ar", label: "العربية" }];
    if (lk === "stats") cols = [{ key: "n", label: "الرقم" }, { key: "ar", label: "التسمية" }];
    if (lk === "bullets") cols = [{ key: "labelAr", label: "العنوان" }, { key: "textAr", label: "النص" }];
    if (lk === "cards") cols = [{ key: "titleAr", label: "العنوان" }, { key: "bodyAr", label: "النص", render: (r) => (r.bodyAr || "").slice(0, 50) }];
    if (tab === "teachers") cols = [{ key: "name", label: "الاسم" }, { key: "role", label: "الدور" }];
    if (tab === "projects") cols = [{ key: "icon", label: "☆" }, { key: "ar", label: "المشروع" }];
    if (tab === "faq") cols = [{ key: "ar", label: "السؤال" }];
    if (tab === "programs" || tab === "features" || tab === "regulations") cols = [{ key: "ar", label: "العنوان" }, { key: "arT", label: "الوصف", render: (r) => (r.arT || r.ar || "").slice(0, 40) }];
    if (tab === "summer") cols = [{ key: "icon", label: "☆" }, { key: "ar", label: "الكورس" }];
    if (tab === "links") cols = [{ key: "ar", label: "الرابط" }, { key: "url", label: "URL", render: (r) => (r.url || "").slice(0, 30) }];
    if (tab === "testimonials") cols = [{ key: "name", label: "الاسم" }, { key: "ar", label: "الاقتباس", render: (r) => (r.ar || "").slice(0, 40) }];
    if (tab === "online") cols = [{ key: "h", label: "الميزة" }];
    if (tab === "policies" || tab === "privacy" || tab === "huffaz") cols = [{ key: "ar", label: "البند" }];
    if (tab === "chat") cols = [{ key: "ar", label: "السؤال السريع" }];

    return (
      <div className="admin-card home-admin__list">
        <div className="home-admin__list-head">
          <h3>البنود ({list.length})</h3>
          {!itemForm && (
            <button type="button" className="btn btn--gold-outline btn--sm" onClick={() => startAddItem()}>+ إضافة بند</button>
          )}
        </div>
        {renderItemForm()}
        <ListTable cols={cols} rows={list} onEdit={(r) => startEditItem(r)} onRemove={removeItem} />
      </div>
    );
  }

  return (
    <section className="admin-panel active">
      <div className="admin-card">
        <h2>محتوى أقسام الموقع</h2>
        <p className="muted">عدّل نصوص وبنود الموقع مرتّبة كما في القائمة: المقرأة، البرامج، المحتوى، واللوائح. المحتوى الديناميكي (الجدول، المكتبة، المدوّنة…) يُدار أيضاً من لوحاته الخاصة في الشريط الجانبي.</p>

        <div className="home-admin__groups">
          {HOME_CONTENT_TAB_GROUPS.map((g) => {
            const secs = g.tabs.map((id) => HOME_SECTIONS.find((s) => s.id === id)).filter(Boolean);
            if (!secs.length) return null;
            return (
              <div className="home-admin__group" key={g.ar}>
                <span className="home-admin__group-label">{g.ar}</span>
                <div className="media__tabs home-admin__tabs">
                  {secs.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      className={"media__tab" + (tab === s.id ? " active" : "")}
                      onClick={() => { setTab(s.id); setListMode("perks"); cancelItem(); }}
                    >
                      {s.ar}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        <p className="muted home-admin__hint">{section.hint}</p>

        <form className="admin-form" onSubmit={saveAll}>
          {renderSectionFields()}
          <div className="admin-form__actions">
            <button type="submit" className="btn btn--gold">حفظ كل التغييرات</button>
            <button type="button" className="btn btn--ghost btn--sm" onClick={resetSection}>استعادة هذا القسم</button>
            <LinkPreview tab={tab} />
          </div>
        </form>
      </div>

      {renderListSection()}
    </section>
  );
}

function LinkPreview({ tab }) {
  const href = PREVIEW_ANCHORS[tab];
  if (!href) return null;
  return (
    <a className="btn btn--ghost btn--sm" href={"/" + href} target="_blank" rel="noopener noreferrer">
      معاينة القسم ↗
    </a>
  );
}
