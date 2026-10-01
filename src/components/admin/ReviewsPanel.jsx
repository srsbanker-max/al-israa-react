import { useEffect, useState } from "react";
import Store from "../../lib/store.js";
import { persistReviews } from "../../lib/persist.js";
import { jsonStoreGet } from "../../lib/jsonStore.js";
import { API_BASE } from "../../lib/apiClient.js";
import {
  REVIEWS_STORE_KEY,
  ratingMeta,
  starGlyphs,
  reviewsSummary,
} from "../../lib/reviews.js";

export default function ReviewsPanel({ toast }) {
  const [list, setList] = useState(() => Store.getReviews());

  useEffect(() => {
    jsonStoreGet(REVIEWS_STORE_KEY).then((raw) => {
      if (raw == null) return;
      Store.saveReviews(raw, true);
      setList(Store.getReviews());
    }).catch(() => {});
    fetch(API_BASE + "/reviews.php").then((r) => r.json()).then((json) => {
      if (!json || !json.success) return;
      Store.saveReviews(json.data, true);
      setList(Store.getReviews());
    }).catch(() => {});
  }, []);

  function save(next) {
    const saved = persistReviews(next);
    setList(saved);
  }

  function toggleHidden(id) {
    save(list.map((r) => (r.id === id ? { ...r, hidden: !r.hidden } : r)));
    toast("تم تحديث ظهور التقييم");
  }

  function remove(id) {
    if (!window.confirm("حذف هذا التقييم نهائيًا؟")) return;
    save(list.filter((r) => r.id !== id));
    toast("حُذف التقييم");
  }

  const summary = reviewsSummary(list.filter((r) => !r.hidden));

  return (
    <section className="admin-panel active">
      <div className="admin-card">
        <h2>تقييمات الزوار</h2>
        <p className="muted">تظهر التقييمات غير المخفية على الصفحة الرئيسية مع متوسط النجوم. إخفاء التقييم يُزيله من العرض العام دون حذفه.</p>
        <div className="admin-stats">
          <div className="admin-stat"><span>المنشور</span><b>{summary.count}</b></div>
          <div className="admin-stat"><span>المتوسط</span><b>{summary.count ? summary.avg.toFixed(1) : "—"}</b></div>
          <div className="admin-stat"><span>المخفي</span><b>{list.filter((r) => r.hidden).length}</b></div>
        </div>
        {!list.length ? (
          <p className="muted">لا توجد تقييمات بعد.</p>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>الاسم</th>
                  <th>الصفة</th>
                  <th>التقييم</th>
                  <th>الرأي</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {list.map((r) => {
                  const meta = ratingMeta(r.stars);
                  return (
                    <tr key={r.id} style={r.hidden ? { opacity: 0.55 } : undefined}>
                      <td>{r.name}</td>
                      <td>{r.role || "—"}</td>
                      <td>{starGlyphs(r.stars)} {meta.ar}</td>
                      <td>{(r.text || "").slice(0, 90)}</td>
                      <td>
                        <button type="button" className="btn btn--ghost btn--xs" onClick={() => toggleHidden(r.id)}>
                          {r.hidden ? "إظهار" : "إخفاء"}
                        </button>
                        <button type="button" className="btn btn--ghost btn--xs" onClick={() => remove(r.id)}>حذف</button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
