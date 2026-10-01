# -*- coding: utf-8 -*-
"""Generate original Arabic hifz mind-map PDFs (one per surah) for
مقرأة الإسراء العالمية.

Usage:
    python build.py check            # cross-check sources + validate content
    python build.py review           # write review.txt (section starts / cue quotes)
    python build.py pdf [n ...]      # render PDFs into WORK/out (all or listed surahs)

Inputs (downloaded once into WORK):
    meta_alqurancloud.json  https://api.alquran.cloud/v1/meta         (Tanzil metadata)
    chapters_qurancom.json  https://api.quran.com/api/v4/chapters     (second source)
    quran_simple.json       https://api.alquran.cloud/v1/quran/quran-simple
"""
import html
import json
import math
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from canonical import SURAHS, TOTAL_AYAT  # noqa: E402
from content_a import CONTENT as CA  # noqa: E402
from content_b import CONTENT as CB  # noqa: E402
from content_c import CONTENT as CC  # noqa: E402

WORK = os.environ.get("QMM_WORK", os.path.join(os.environ.get("TEMP", "."), "qmm"))
OUT = os.path.join(WORK, "out")
CONTENT = {**CA, **CB, **CC}

HEADER = "مقرأة الإسراء العالمية — خريطة ذهنية للحفظ"
AR_DIGITS = str.maketrans("0123456789", "٠١٢٣٤٥٦٧٨٩")
MARKS = re.compile("[\u06d6-\u06dc\u06de\u06e9\ufeff]")
HARAKAT = re.compile("[\u064b-\u0652\u0670]")
BASMALA = "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ"
SCALES = [1.7, 1.5, 1.35, 1.2, 1.1, 1.0]
COLORS = ["#1f3a5f", "#1b7a78", "#a8802f", "#2f5d8a", "#136663", "#8a6a2a"]


def ar(x):
    return str(x).translate(AR_DIGITS)


# ---------------------------------------------------------------- data
def load_sources():
    with open(os.path.join(WORK, "meta_alqurancloud.json"), encoding="utf-8") as f:
        meta = json.load(f)["data"]
    with open(os.path.join(WORK, "chapters_qurancom.json"), encoding="utf-8") as f:
        qc = json.load(f)["chapters"]
    with open(os.path.join(WORK, "quran_simple.json"), encoding="utf-8") as f:
        qs = json.load(f)["data"]["surahs"]
    text = {}
    for s in qs:
        n = s["number"]
        ayat = []
        for i, a in enumerate(s["ayahs"]):
            t = MARKS.sub("", a["text"]).strip()
            if i == 0 and n not in (1, 9):
                w = t.split()
                if HARAKAT.sub("", " ".join(w[:4])) == HARAKAT.sub("", BASMALA):
                    t = " ".join(w[4:])
            ayat.append(re.sub(r"\s+", " ", t))
        text[n] = ayat
    return meta, qc, text


def juz_of(juz_starts, s, a):
    j = 1
    for i, (ss, aa) in enumerate(juz_starts, start=1):
        if (ss, aa) <= (s, a):
            j = i
    return j


def cross_check(meta, qc, text):
    """Return (errors, notes). Errors abort the build."""
    errors, notes = [], []
    tz = {s["number"]: s for s in meta["surahs"]["references"]}
    qcm = {c["id"]: c for c in qc}
    if len(SURAHS) != 114 or len(tz) != 114 or len(qcm) != 114:
        errors.append("surah count is not 114 in one of the sources")
    total = 0
    for n, name, count, typ in SURAHS:
        total += count
        if tz[n]["numberOfAyahs"] != count:
            errors.append(f"{n} {name}: canonical {count} != tanzil {tz[n]['numberOfAyahs']}")
        if qcm[n]["verses_count"] != count:
            errors.append(f"{n} {name}: canonical {count} != quran.com {qcm[n]['verses_count']}")
        if len(text[n]) != count:
            errors.append(f"{n} {name}: text has {len(text[n])} ayat, expected {count}")
        tz_typ = "D" if tz[n]["revelationType"] == "Medinan" else "M"
        if tz_typ != typ:
            errors.append(f"{n} {name}: type {typ} != tanzil {tz_typ}")
        qc_typ = "D" if qcm[n]["revelation_place"] == "madinah" else "M"
        if qc_typ != typ:
            notes.append(f"{n} {name}: quran.com lists {'مدنية' if qc_typ == 'D' else 'مكية'}; "
                         f"kept Madinah-mushaf/Tanzil classification")
        if qcm[n]["name_arabic"].replace("ٰ", "") not in (name, name.replace("آ", "ا")):
            notes.append(f"{n}: quran.com name '{qcm[n]['name_arabic']}' vs file name '{name}'")
    if total != TOTAL_AYAT:
        errors.append(f"total ayat {total} != {TOTAL_AYAT}")
    return errors, notes


REF = re.compile(r"@(\d+)")


def validate_content():
    errors = []
    counts = {n: c for n, _, c, _ in SURAHS}
    if sorted(CONTENT) != list(range(1, 115)):
        errors.append(f"content missing surahs: {sorted(set(range(1, 115)) - set(CONTENT))}")
    for n, secs in CONTENT.items():
        expect = 1
        for a, b, title, cues in secs:
            if a != expect:
                errors.append(f"{n}: section {a}-{b} does not start at {expect} (gap/overlap)")
            if b < a:
                errors.append(f"{n}: bad range {a}-{b}")
            expect = b + 1
            if not title.strip():
                errors.append(f"{n}: empty title {a}-{b}")
            for cue in cues:
                for m in REF.findall(cue):
                    if not a <= int(m) <= b:
                        errors.append(f"{n}: cue @{m} outside its section {a}-{b} ({title})")
        if expect - 1 != counts[n]:
            errors.append(f"{n}: sections end at {expect - 1}, surah has {counts[n]}")
    return errors


# ---------------------------------------------------------------- model
def words(t, k, tail=False):
    w = t.split()
    if len(w) <= k + 1:
        return t
    return ("… " + " ".join(w[-k:])) if tail else (" ".join(w[:k]) + " …")


def build_model(n, meta, text):
    name, count, typ = next((nm, c, t) for num, nm, c, t in SURAHS if num == n)
    juz_starts = [(r["surah"], r["ayah"]) for r in meta["juzs"]["references"]]
    sajdas = [r["ayah"] for r in meta["sajdas"]["references"] if r["surah"] == n]
    ayat = text[n]
    fine = count <= 50
    secs = []
    for idx, (a, b, title, cues) in enumerate(CONTENT[n]):
        items = []
        per_ayah = fine and (b - a + 1) <= 6
        refs_used = set()
        for cue in cues:
            m = REF.search(cue)
            if m:
                v = int(m.group(1))
                refs_used.add(v)
                label = REF.sub("", cue).strip()
                if per_ayah:
                    if label:
                        items.append({"kind": "note", "text": f"{label} (الآية {v})"})
                    continue
                items.append({"kind": "quote", "label": label, "ayah": v, "q": words(ayat[v - 1], 4)})
            else:
                items.append({"kind": "note", "text": cue})
        if per_ayah:
            items.append({"kind": "ayat", "list": [(v, words(ayat[v - 1], 3)) for v in range(a, b + 1)]})
        else:
            if a not in refs_used:
                items.insert(0, {"kind": "quote", "label": "مطلع المقطع", "ayah": a, "q": words(ayat[a - 1], 4)})
            if b > a and b not in refs_used:
                items.append({"kind": "quote", "label": "خاتمة المقطع", "ayah": b, "q": words(ayat[b - 1], 3, tail=True)})
        for sv in sajdas:
            if a <= sv <= b:
                items.append({"kind": "sajda", "ayah": sv})
        secs.append({"a": a, "b": b, "title": title, "items": items, "color": COLORS[idx % len(COLORS)], "idx": idx + 1})
    return {
        "n": n, "name": name, "count": count, "typ": typ,
        "juz_from": juz_of(juz_starts, n, 1), "juz_to": juz_of(juz_starts, n, count),
        "sajdas": sajdas, "sections": secs,
    }


# ---------------------------------------------------------------- html
CSS = r"""
@page { size: 297mm 210mm; margin: 0; }
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { direction: rtl; font-family: "Segoe UI", Tahoma, Arial, sans-serif; color: #1c2733; background: #fff; }
.page { width: 297mm; height: 210mm; padding: 7mm 9mm 6mm; display: flex; flex-direction: column; overflow: hidden; position: relative; page-break-after: always; break-after: page; }
.page:last-child { page-break-after: auto; break-after: auto; }
.top { display: flex; align-items: center; justify-content: space-between; border-bottom: 2px solid #1f3a5f; padding-bottom: 2mm; }
.brand { font-size: 11pt; font-weight: 700; color: #1f3a5f; }
.brand small { display: block; font-size: 8pt; font-weight: 400; color: #1b7a78; }
.ttl { font-size: 17pt; font-weight: 700; color: #1f3a5f; }
.pg { font-size: 9.5pt; color: #fff; background: #1b7a78; border-radius: 10px; padding: 1mm 3.5mm; }
.info { display: flex; flex-wrap: wrap; gap: 2mm; margin: 2mm 0 1mm; }
.info span { font-size: 9pt; border: 1px solid #c9b27a; background: #fbf7ec; color: #3b3322; border-radius: 8px; padding: .6mm 2.6mm; }
.info b { color: #1f3a5f; }
.map { flex: 1; min-height: 0; position: relative; display: grid; grid-template-columns: 1fr 56mm 1fr; column-gap: 12mm; padding: 2mm 0; }
.map svg { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; z-index: 0; overflow: visible; }
.col { display: flex; flex-direction: column; justify-content: space-evenly; gap: 2.2mm; min-height: 0; overflow: hidden; z-index: 1; padding: 1mm 0; }
.hubwrap { display: flex; align-items: center; justify-content: center; z-index: 1; }
.hub { width: 54mm; height: 54mm; border-radius: 50%; background: radial-gradient(circle at 50% 35%, #2f5d8a, #1f3a5f 70%); border: 2.5mm solid #e9dcb8; box-shadow: 0 0 0 .6mm #a8802f; color: #fff; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; }
.hub .s { font-size: 10pt; color: #e9dcb8; }
.hub .nm { font-size: 24pt; font-weight: 700; line-height: 1.25; }
.hub .no { font-size: 9pt; color: #e9dcb8; margin-top: .5mm; }
.hub .rng { font-size: 8pt; margin-top: 1mm; background: rgba(255,255,255,.14); border-radius: 6px; padding: .4mm 2mm; }
.br { flex: none; border: 1.3px solid var(--c); border-radius: 9px; background: #fff; overflow: hidden; }
.bh { display: flex; align-items: center; gap: 2mm; background: color-mix(in srgb, var(--c) 12%, white); padding: 1mm 2mm; }
.num { flex: none; width: calc(var(--k) * 5.6mm); height: calc(var(--k) * 5.6mm); border-radius: 50%; background: var(--c); color: #fff; font-size: calc(var(--k) * 9pt); font-weight: 700; display: flex; align-items: center; justify-content: center; }
.bt { flex: 1; font-size: calc(var(--k) * 10.5pt); font-weight: 700; color: var(--c); line-height: 1.3; }
.rg { flex: none; font-size: calc(var(--k) * 8.5pt); font-weight: 700; color: #fff; background: var(--c); border-radius: 6px; padding: .3mm 2mm; }
ul.sub { list-style: none; margin: 1.2mm 4mm 1.4mm 2mm; border-right: 1.3px solid color-mix(in srgb, var(--c) 55%, white); padding-right: 3mm; }
ul.sub li { position: relative; font-size: calc(var(--k) * 8.8pt); line-height: 1.45; padding: .15mm 0; }
ul.sub li::before { content: ""; position: absolute; right: -3mm; top: .72em; width: 2.2mm; border-top: 1.3px solid color-mix(in srgb, var(--c) 55%, white); }
.lbl { font-weight: 700; color: #33475b; }
.q { font-family: "Traditional Arabic", "Arabic Typesetting", serif; font-size: calc(var(--k) * 13.5pt); color: #0f2a44; line-height: 1.1; }
.an { font-size: calc(var(--k) * 8pt); color: #7a6a45; }
.sj { color: #8a6a2a; font-weight: 700; }
li.ay { display: flex; flex-wrap: wrap; gap: .4mm 3mm; }
li.ay span.it { white-space: nowrap; }
.foot { display: flex; justify-content: space-between; align-items: center; border-top: 1px solid #d6dde5; padding-top: 1.4mm; font-size: 8pt; color: #4b5b6b; gap: 4mm; }
.foot .m { color: #1b7a78; }
"""

JS = r"""
(function(){
  document.querySelectorAll('.map').forEach(function(map){
    var svg = map.querySelector('svg'), mr = map.getBoundingClientRect();
    var hub = map.querySelector('.hub').getBoundingClientRect();
    var cx = hub.left + hub.width/2 - mr.left, cy = hub.top + hub.height/2 - mr.top;
    var ra = hub.width/2, rb = hub.height/2, out = '';
    map.querySelectorAll('.br').forEach(function(br){
      var r = br.getBoundingClientRect(), right = br.parentNode.dataset.side === 'r';
      var x2 = (right ? r.left : r.right) - mr.left, y2 = r.top - mr.top + Math.min(14, r.height/2);
      var dx = x2 - cx, dy = y2 - cy, t = 1/Math.sqrt((dx*dx)/(ra*ra) + (dy*dy)/(rb*rb));
      var x1 = cx + dx*t, y1 = cy + dy*t, mx = (x1 + x2)/2;
      var c = getComputedStyle(br).getPropertyValue('--c');
      out += '<path d="M'+x1+' '+y1+' C'+mx+' '+y1+' '+mx+' '+y2+' '+x2+' '+y2+'" fill="none" stroke="'+c+'" stroke-width="2.4" stroke-linecap="round"/>';
      out += '<circle cx="'+x2+'" cy="'+y2+'" r="2.6" fill="'+c+'"/>';
    });
    svg.innerHTML = out;
  });
  window.__overflow = Array.prototype.map.call(document.querySelectorAll('.page'), function(p){
    var bad = p.scrollHeight > p.clientHeight + 1;
    p.querySelectorAll('.col').forEach(function(c){ if (c.scrollHeight > c.clientHeight + 1) bad = true; });
    p.querySelectorAll('.br').forEach(function(b){ if (b.scrollWidth > b.clientWidth + 1 || b.scrollHeight > b.clientHeight + 1) bad = true; });
    return bad;
  });
})();
"""

TIP = "طريقة الحفظ: اقرأ المقطع نظرًا ثلاثًا ← سمِّع مطلعه وخاتمته من الخريطة ← اربط خاتمته بمطلع المقطع التالي ← سمِّع السورة بتتبّع الفروع بالترتيب"


def esc(s):
    return html.escape(s, quote=False)


def item_html(it):
    k = it["kind"]
    if k == "quote":
        lbl = f'<span class="lbl">{esc(ar(it["label"]))}: </span>' if it["label"] else ""
        return f'<li>{lbl}<span class="q">﴿{esc(it["q"])}﴾</span> <span class="an">({ar(it["ayah"])})</span></li>'
    if k == "note":
        return f'<li>{esc(ar(it["text"]))}</li>'
    if k == "sajda":
        return f'<li class="sj">۩ موضع سجدة تلاوة: الآية {ar(it["ayah"])}</li>'
    if k == "ayat":
        parts = "".join(f'<span class="it"><span class="an">{ar(v)}</span> <span class="q">{esc(q)}</span></span>' for v, q in it["list"])
        return f'<li class="ay">{parts}</li>'
    raise ValueError(k)


def rng(a, b):
    return f"الآية {ar(a)}" if a == b else f"الآيات {ar(a)} – {ar(b)}"


def branch_html(s):
    items = "".join(item_html(i) for i in s["items"])
    return (f'<div class="br" style="--c:{s["color"]}"><div class="bh"><span class="num">{ar(s["idx"])}</span>'
            f'<span class="bt">{esc(s["title"])}</span><span class="rg">{rng(s["a"], s["b"])}</span></div>'
            f'<ul class="sub">{items}</ul></div>')


def page_html(m, chunk, pno, ptot, scale):
    typ = "مدنية" if m["typ"] == "D" else "مكية"
    juz = f"الجزء {ar(m['juz_from'])}" if m["juz_from"] == m["juz_to"] else f"من الجزء {ar(m['juz_from'])} إلى الجزء {ar(m['juz_to'])}"
    sj = "، ".join(ar(x) for x in m["sajdas"])
    sj_html = f'<span><b>سجدة التلاوة:</b> الآية {sj}</span>' if m["sajdas"] else ""
    k = len(chunk)
    right, left = chunk[: math.ceil(k / 2)], chunk[math.ceil(k / 2):]
    a, b = chunk[0]["a"], chunk[-1]["b"]
    cover = "السورة كاملة" if (a == 1 and b == m["count"]) else rng(a, b)
    return f"""
<section class="page" style="--k:{scale}">
  <div class="top">
    <div class="brand">{HEADER}<small>رواية حفص عن عاصم — ترقيم مصحف المدينة النبوية</small></div>
    <div class="ttl">سورة {esc(m['name'])}</div>
    <div class="pg">صفحة {ar(pno)} من {ar(ptot)}</div>
  </div>
  <div class="info">
    <span><b>رقم السورة:</b> {ar(m['n'])}</span><span><b>نوعها:</b> {typ}</span>
    <span><b>عدد آياتها:</b> {ar(m['count'])}</span><span><b>موضعها:</b> {juz}</span>{sj_html}
    <span><b>مقاطع الخريطة:</b> {ar(len(m['sections']))}</span>
  </div>
  <div class="map"><svg xmlns="http://www.w3.org/2000/svg"></svg>
    <div class="col" data-side="r">{''.join(branch_html(s) for s in right)}</div>
    <div class="hubwrap"><div class="hub"><div class="s">سورة</div><div class="nm">{esc(m['name'])}</div>
      <div class="no">رقمها {ar(m['n'])} · آياتها {ar(m['count'])}</div><div class="rng">{cover}</div></div></div>
    <div class="col" data-side="l">{''.join(branch_html(s) for s in left)}</div>
  </div>
  <div class="foot"><span class="m">{TIP}</span><span>ابدأ بالفرع ١ ثم تابع الأرقام</span></div>
</section>"""


def paginate(secs, per_page):
    n = len(secs)
    pages = math.ceil(n / per_page)
    base, extra = divmod(n, pages)
    out, i = [], 0
    for p in range(pages):
        k = base + (1 if p < extra else 0)
        out.append(secs[i:i + k])
        i += k
    return out


def doc_html(m, per_page, scale=1.0):
    chunks = paginate(m["sections"], per_page)
    body = "".join(page_html(m, c, i + 1, len(chunks), scale) for i, c in enumerate(chunks))
    return (f'<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>سورة {esc(m["name"])}</title>'
            f'<style>{CSS}</style></head><body>{body}<script>{JS}</script></body></html>'), len(chunks)


# ---------------------------------------------------------------- commands
def cmd_check():
    meta, qc, text = load_sources()
    errors, notes = cross_check(meta, qc, text)
    errors += validate_content()
    for x in notes:
        print("NOTE:", x)
    for x in errors:
        print("ERROR:", x)
    print(f"check done: {len(errors)} errors, {len(notes)} notes")
    return 1 if errors else 0


def cmd_review():
    meta, qc, text = load_sources()
    lines = []
    for n in range(1, 115):
        lines.append(f"=== {n} {SURAHS[n - 1][1]} ({SURAHS[n - 1][2]})")
        for a, b, title, cues in CONTENT[n]:
            st = HARAKAT.sub("", words(text[n][a - 1], 5))
            labeled = []
            for c in cues:
                m = REF.search(c)
                lab = REF.sub("", c).strip()
                if m and lab:
                    v = int(m.group(1))
                    labeled.append(f"[{lab} {v}: {HARAKAT.sub('', words(text[n][v - 1], 5))}]")
            lines.append(f"{a}-{b} {title} || {st} " + " ".join(labeled))
    with open(os.path.join(WORK, "review.txt"), "w", encoding="utf-8") as f:
        f.write("\n".join(lines))
    print("review written", len(lines))


def cmd_pdf(only):
    from playwright.sync_api import sync_playwright
    meta, qc, text = load_sources()
    errors, _ = cross_check(meta, qc, text)
    errors += validate_content()
    if errors:
        print("\n".join(errors))
        return 1
    os.makedirs(OUT, exist_ok=True)
    manifest_path = os.path.join(WORK, "manifest.json")
    manifest = {}
    if os.path.exists(manifest_path):
        with open(manifest_path, encoding="utf-8") as f:
            manifest = json.load(f)
    targets = only or list(range(1, 115))
    with sync_playwright() as p:
        browser = p.chromium.launch(channel="msedge")
        page = browser.new_page(viewport={"width": 1123, "height": 794})
        page.emulate_media(media="print")
        for n in targets:
            m = build_model(n, meta, text)
            nsec = len(m["sections"])
            chosen = None
            for per in range(min(nsec, 8), 0, -1):
                for scale in SCALES:
                    doc, npages = doc_html(m, per, scale)
                    page.set_content(doc, wait_until="load")
                    page.wait_for_timeout(60)
                    ov = page.evaluate("window.__overflow")
                    if not any(ov):
                        chosen = (per, npages, scale)
                        break
                if chosen:
                    break
            if not chosen:
                print(f"FAIL {n}: overflow even at 1 branch per page")
                return 1
            path = os.path.join(OUT, f"{m['name']}.pdf")
            page.pdf(path=path, width="297mm", height="210mm", print_background=True, prefer_css_page_size=True)
            manifest[str(n)] = {
                "file": f"{m['name']}.pdf", "name": m["name"], "count": m["count"], "typ": m["typ"],
                "juz_from": m["juz_from"], "juz_to": m["juz_to"], "pages": chosen[1], "per_page": chosen[0],
                "scale": chosen[2], "sajdas": m["sajdas"],
                "sections": [[s["a"], s["b"], s["title"]] for s in m["sections"]],
            }
            print(f"{n:3d} {m['name']}: {nsec} sections -> {chosen[1]} page(s)", flush=True)
        browser.close()
    with open(manifest_path, "w", encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=1)
    return 0


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else "check"
    if cmd == "check":
        sys.exit(cmd_check())
    if cmd == "review":
        cmd_review()
    elif cmd == "pdf":
        sys.exit(cmd_pdf([int(x) for x in sys.argv[2:]]))
