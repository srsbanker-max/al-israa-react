import { useEffect, useState } from "react";
import { resolveLibraryHref, isExternalLibraryUrl, isLibraryDriveUrl, isLibraryPdfLink } from "../lib/library.js";
import { getPdfObjectUrl } from "../lib/pdfStorage.js";

export default function ContentLibraryCardBtn({ item, en }) {
  const [href, setHref] = useState(() => resolveLibraryHref(item));
  const [loading, setLoading] = useState(!!item.pdfRef);
  const label = en ? (item.ctaEn || item.cta || "Open") : (item.cta || "افتح");

  useEffect(() => {
    const publicUrl = String(item.url || "").trim();
    const hasPublic = /^https?:\/\//i.test(publicUrl) || publicUrl.startsWith("/uploads/");
    if (!item.pdfRef || hasPublic) {
      setHref(resolveLibraryHref(item));
      setLoading(false);
      return;
    }
    let blobUrl = "";
    let alive = true;
    setLoading(true);
    getPdfObjectUrl(item.pdfRef).then((u) => {
      blobUrl = u;
      if (alive) { setHref(u); setLoading(false); }
    }).catch(() => {
      if (alive) { setHref(resolveLibraryHref(item)); setLoading(false); }
    });
    return () => {
      alive = false;
      if (blobUrl) URL.revokeObjectURL(blobUrl);
    };
  }, [item.pdfRef, item.url]);

  if (loading) {
    return <span className="btn btn--gold-outline btn--sm library-card__btn muted">{en ? "Loading…" : "جارٍ التحميل…"}</span>;
  }

  const fromPdf = Boolean(item.pdfRef);
  const fromDrive = isLibraryDriveUrl(item.url);
  const external = fromPdf || fromDrive || isExternalLibraryUrl(href);
  const isPdf = fromPdf || isLibraryPdfLink(item.url || href);
  const useDownload = isPdf && !fromDrive && (item.pdfName || /\.pdf(\?|$)/i.test(item.url || ""));

  return (
    <a
      href={href}
      target={external ? "_blank" : undefined}
      rel={external ? "noopener noreferrer" : undefined}
      className="btn btn--gold-outline btn--sm library-card__btn"
      {...(useDownload ? { download: item.pdfName || true } : {})}
    >
      {label} ↗
    </a>
  );
}
