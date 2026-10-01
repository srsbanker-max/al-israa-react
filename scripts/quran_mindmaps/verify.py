# -*- coding: utf-8 -*-
"""Verify the generated mind-map PDFs before they are copied anywhere.

    python verify.py            # full verification, exit code 1 on any failure
    python verify.py spot N...  # print extracted section titles/ranges of listed surahs
"""
import json
import os
import re
import sys

import fitz

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build  # noqa: E402
from canonical import SURAHS  # noqa: E402

AR = "٠١٢٣٤٥٦٧٨٩"
RANGE_RE = re.compile(rf"([{AR}]+)\s*–\s*([{AR}]+)\s*الآيات")


def rev(s):
    return s[::-1]


def norm(s, extracted=False):
    """Compare titles independent of harakat, punctuation and the الله ligature,
    which PDF text extraction reorders (e.g. 'الله' comes back as 'هللا')."""
    s = build.HARAKAT.sub("", s).replace("ـ", "")
    if extracted:
        s = s.replace("هللا", "الله").replace("هلل", "لله")
    return re.sub(r"[^\u0621-\u064a]", "", s)


def pdf_text(path):
    with fitz.open(path) as d:
        return [p.get_text() for p in d], [f[3] for p in d for f in p.get_fonts()]


def qurancom_juz_spans():
    with open(os.path.join(build.WORK, "juzs_qurancom.json"), encoding="utf-8") as f:
        juzs = {j["juz_number"]: j["verse_mapping"] for j in json.load(f)["juzs"]}
    spans = {}
    for jn in sorted(juzs):
        for s, rng in juzs[jn].items():
            a, b = (int(x) for x in rng.split("-"))
            spans.setdefault(int(s), []).append((jn, a, b))
    return spans


def verify():
    fails = []
    meta, qc, text = build.load_sources()
    errs, _ = build.cross_check(meta, qc, text)
    fails += errs + build.validate_content()
    with open(os.path.join(build.WORK, "manifest.json"), encoding="utf-8") as f:
        manifest = json.load(f)
    spans = qurancom_juz_spans()

    expected = {f"{name}.pdf" for _, name, _, _ in SURAHS}
    present = {f for f in os.listdir(build.OUT) if f.lower().endswith(".pdf")}
    if len(expected) != 114:
        fails.append("file names collide")
    for extra in sorted(present - expected):
        fails.append(f"unexpected file {extra}")
    for miss in sorted(expected - present):
        fails.append(f"missing file {miss}")

    total_pages = 0
    for n, name, count, typ in SURAHS:
        m = manifest.get(str(n))
        path = os.path.join(build.OUT, f"{name}.pdf")
        if not m or not os.path.exists(path):
            fails.append(f"{n} {name}: no manifest entry or file")
            continue
        if (m["name"], m["count"], m["typ"]) != (name, count, typ):
            fails.append(f"{n} {name}: manifest identity mismatch {m['name'], m['count'], m['typ']}")
        secs = m["sections"]
        if secs[0][0] != 1 or secs[-1][1] != count or any(secs[i][1] + 1 != secs[i + 1][0] for i in range(len(secs) - 1)):
            fails.append(f"{n} {name}: section ranges do not partition 1..{count}")
        qj = spans.get(n, [])
        if not qj or (min(j for j, _, _ in qj), max(j for j, _, _ in qj)) != (m["juz_from"], m["juz_to"]):
            fails.append(f"{n} {name}: juz {m['juz_from']}-{m['juz_to']} != quran.com {qj}")
        if os.path.getsize(path) < 20_000:
            fails.append(f"{n} {name}: suspiciously small PDF")
        try:
            pages, fonts = pdf_text(path)
        except Exception as e:  # noqa: BLE001
            fails.append(f"{n} {name}: cannot open PDF ({e})")
            continue
        total_pages += len(pages)
        if len(pages) != m["pages"]:
            fails.append(f"{n} {name}: {len(pages)} pages, manifest says {m['pages']}")
        joined = "\n".join(pages)
        if "\ufffd" in joined or not re.search("[\u0621-\u064a]{3}", joined):
            fails.append(f"{n} {name}: text looks broken/mojibake")
        if not any("Traditional" in f or "TradArab" in f or "trado" in f.lower() for f in fonts):
            fails.append(f"{n} {name}: Traditional Arabic font not embedded ({set(fonts)})")
        for i, t in enumerate(pages, start=1):
            if build.HEADER not in t:
                fails.append(f"{n} {name} p{i}: header missing")
            if f"سورة {name}" not in t:
                fails.append(f"{n} {name} p{i}: title missing")
            pg_line = next((ln for ln in t.splitlines() if "صفحة" in ln and "من" in ln), "")
            toks = set(pg_line.split())
            if not {rev(build.ar(i)), rev(build.ar(len(pages)))} <= toks:
                fails.append(f"{n} {name} p{i}: page x of y missing ({pg_line!r})")
        first = pages[0]
        if ("مدنية" if typ == "D" else "مكية") not in first:
            fails.append(f"{n} {name}: makki/madani label missing")
        if rev(build.ar(count)) not in first:
            fails.append(f"{n} {name}: ayat count missing on page 1")
        found = {(int(rev(a2).translate(str.maketrans(AR, "0123456789"))),
                  int(rev(b2).translate(str.maketrans(AR, "0123456789"))))
                 for b2, a2 in RANGE_RE.findall(joined)}
        flat = norm(joined, extracted=True)
        for a, b, title in secs:
            if a != b and (a, b) not in found:
                fails.append(f"{n} {name}: range {a}-{b} not found in PDF text")
            if norm(title) not in flat:
                fails.append(f"{n} {name}: title '{title}' not found in PDF text")
    print(f"files: {len(present & expected)} / 114, pages: {total_pages}")
    for f_ in fails:
        print("FAIL:", f_)
    print("VERIFY", "PASSED" if not fails else f"FAILED ({len(fails)})")
    return 0 if not fails else 1


def spot(nums):
    with open(os.path.join(build.WORK, "manifest.json"), encoding="utf-8") as f:
        manifest = json.load(f)
    for n in nums:
        m = manifest[str(n)]
        pages, _ = pdf_text(os.path.join(build.OUT, m["file"]))
        flat = norm("\n".join(pages), extracted=True)
        print(f"=== {n} {m['name']} | {m['count']} ayat | {'مدنية' if m['typ'] == 'D' else 'مكية'} | juz {m['juz_from']}-{m['juz_to']} | {len(pages)} page(s)")
        for a, b, title in m["sections"]:
            print(f"   {a:>3}-{b:<3} {title}   [in PDF: {'yes' if norm(title) in flat else 'NO'}]")


if __name__ == "__main__":
    if len(sys.argv) > 1 and sys.argv[1] == "spot":
        spot([int(x) for x in sys.argv[2:]])
    else:
        sys.exit(verify())
