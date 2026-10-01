/* ============================================================
   أكاديمية و مقرأة الإسراء العالمية — مولّد الشهادات (تصميم فاخر فاتح)
   يفتح الشهادة في نافذة جديدة جاهزة للطباعة أو الحفظ PDF.
   تُعبّأ البيانات تلقائيًا من ملف الطالب ويمكن لمدير المقرأة
   تعديلها يدويًا قبل الإصدار.
   ============================================================ */

const esc = (s) =>
  String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// تاريخ هجري افتراضي (يمكن تجاوزه يدويًا)
function defaultHijri() {
  try {
    const parts = new Intl.DateTimeFormat("ar-SA-u-ca-islamic-nu-latn", {
      day: "numeric", month: "numeric", year: "numeric",
    }).formatToParts(new Date());
    const get = (t) => (parts.find((p) => p.type === t) || {}).value || "";
    return { d: get("day"), m: get("month"), y: get("year") };
  } catch (e) {
    return { d: "", m: "", y: "" };
  }
}
function defaultGreg() {
  const n = new Date();
  return { d: String(n.getDate()), m: String(n.getMonth() + 1), y: String(n.getFullYear()) };
}

export function issueCertificate(opts = {}) {
  const {
    name = "",
    studentNo = "",
    region = "",
    juzText = "",
    grade = "ممتاز",
    supervisor = "",
    academyName = "أكاديمية و مقرأة الإسراء العالمية",
    academySub = "لتعليم وتحفيظ القرآن الكريم",
    hijri,
    greg,
    program = "",
    // النصوص القابلة للتعديل (قالب الشهادة)
    title = "",
    leadSuffix = "بتقديرٍ واعتزازٍ بأن الأخ/ت:",
    achievementLabel = "قد أتمَّ وسردَ الجزء:",
    gradeLabel = "بتقديرٍ:",
    bodyText = "وذلك بعد اجتياز التسميع والإتقان المقرّر في المقرأة.\nوإننا إذ نمنحه/ها هذه الشهادة، فإننا نوصيه/ها بتقوى الله تعالى، وتعاهد القرآن الكريم حفظًا ومراجعةً وعملًا.",
    signLabel = "المعلّم/ة:",
    sealLabel = "الختم:",
  } = opts;

  const header = window.location.origin + "/assets/cert-header.png";
  const h = hijri || defaultHijri();
  const g = greg || defaultGreg();
  // نص الجزء: إن لم يُدخل يدويًا نستعمل البرنامج كبديل
  const juz = juzText || program || "";
  const titleHtml = title.trim()
    ? `<div class="title">${esc(title)}</div><div class="title-rule"></div>`
    : "";
  const bodyParas = String(bodyText || "")
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => `<div>${esc(line)}</div>`)
    .join("");

  const html = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="UTF-8" />
<title>شهادة - ${esc(name)}</title>
<link href="https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Aref+Ruqaa:wght@400;700&family=Tajawal:wght@400;500;700;900&display=swap" rel="stylesheet" />
<style>
  *{margin:0;padding:0;box-sizing:border-box}
  body{font-family:'Tajawal',sans-serif;background:#e9e4d8;display:flex;align-items:center;justify-content:center;min-height:100vh;padding:24px}
  .cert{position:relative;width:1040px;max-width:100%;aspect-ratio:1.6/1;
    background:
      radial-gradient(1200px 600px at 50% -20%,rgba(201,166,72,.10),transparent 60%),
      linear-gradient(180deg,#fffdf8,#faf5ea);
    color:#3a3526;overflow:hidden;
    box-shadow:0 30px 90px rgba(0,0,0,.25);
    padding:54px 70px 44px}
  /* ===== الإطار الزخرفي الهندسي ===== */
  .frame{position:absolute;inset:14px;border:2px solid #b8902f;pointer-events:none}
  .frame::before{content:"";position:absolute;inset:6px;border:1px solid #c9a648}
  .frame::after{content:"";position:absolute;inset:11px;border:1px solid #ddc488}
  /* حبيبات ذهبية على الحواف */
  .edge{position:absolute;pointer-events:none}
  .edge--t{top:21px;left:84px;right:84px;height:7px;background:repeating-linear-gradient(90deg,#b8902f 0 7px,transparent 7px 22px)}
  .edge--b{bottom:21px;left:84px;right:84px;height:7px;background:repeating-linear-gradient(90deg,#b8902f 0 7px,transparent 7px 22px)}
  .edge--l{left:21px;top:84px;bottom:84px;width:7px;background:repeating-linear-gradient(0deg,#b8902f 0 7px,transparent 7px 22px)}
  .edge--r{right:21px;top:84px;bottom:84px;width:7px;background:repeating-linear-gradient(0deg,#b8902f 0 7px,transparent 7px 22px)}
  /* ميداليات الزوايا الهندسية (نجمة ثمانية) */
  .corner{position:absolute;width:92px;height:92px;pointer-events:none}
  .corner svg{width:100%;height:100%;display:block}
  .corner.tl{top:6px;right:6px}
  .corner.tr{top:6px;left:6px}
  .corner.bl{bottom:6px;right:6px}
  .corner.br{bottom:6px;left:6px}

  .header-img{display:block;width:100%;max-width:760px;margin:0 auto;object-fit:contain}
  .head{position:relative;display:flex;align-items:center;justify-content:center;gap:18px;text-align:center;margin-top:6px}
  .head__center{display:flex;flex-direction:column;align-items:center;gap:4px}
  .head__center img{width:78px;height:78px;object-fit:contain}
  .acad{font-family:'Aref Ruqaa','Amiri',serif;font-size:1.35rem;color:#0f5c3f;font-weight:700}
  .acad-sub{font-size:.92rem;color:#7a6a3a;font-weight:500}
  .seal{position:absolute;top:0;width:96px;height:96px;object-fit:contain;opacity:.95}
  .seal.right{right:6px}
  .seal.left{left:6px}

  .title{font-family:'Aref Ruqaa','Amiri',serif;text-align:center;font-size:3.4rem;font-weight:700;
    color:#9a7324;margin:6px 0 2px;text-shadow:0 1px 0 rgba(154,115,36,.18)}
  .title-rule{width:200px;height:2px;margin:0 auto 14px;background:linear-gradient(90deg,transparent,#c9a648,transparent)}

  .body{text-align:center;font-size:1.06rem;line-height:2.05;color:#3a3526;max-width:840px;margin:0 auto}
  .lead{font-size:1.06rem}
  .acad-inline{color:#0f5c3f;font-weight:700}
  .row-name{display:flex;align-items:flex-end;justify-content:center;gap:30px;margin:10px 0 4px;flex-wrap:wrap}
  .fill{color:#b22f2f;font-family:'Aref Ruqaa','Amiri',serif;font-weight:700;
    border-bottom:1.5px dotted #aa9a6a;padding:0 14px 4px}
  .name{font-size:1.85rem}
  .region{font-size:1.45rem}
  .label-min{color:#6a5d38;font-size:.9rem}
  .line2{margin-top:6px}
  .fill-in{color:#b22f2f;font-family:'Aref Ruqaa','Amiri',serif;font-weight:700;
    border-bottom:1.5px dotted #aa9a6a;padding:0 8px 2px;display:inline-block;min-width:60px}
  .grade{color:#b22f2f;font-weight:800}
  .date-line{margin-top:10px;color:#4a4330;font-size:1.02rem}
  .d{color:#b22f2f;font-weight:700;border-bottom:1.5px dotted #aa9a6a;padding:0 8px;display:inline-block;min-width:34px;text-align:center}

  .foot{position:absolute;left:60px;right:60px;bottom:46px;display:flex;justify-content:space-between;align-items:flex-end}
  .sign{text-align:center;color:#4a4330}
  .sign .k{font-weight:700;color:#6a5d38;margin-bottom:14px}
  .sign .v{color:#b22f2f;font-family:'Aref Ruqaa','Amiri',serif;font-weight:700;border-bottom:1px solid #aa9a6a;padding-bottom:7px;min-width:200px;display:inline-block;line-height:1.4}
  .seal-wrap{position:relative;text-align:center}
  .seal-wrap .k{font-weight:700;color:#6a5d38;margin-bottom:14px}
  .seal-wrap .v{border-bottom:1px solid #aa9a6a;padding-bottom:7px;min-width:200px;display:inline-block;line-height:1.4}
  .stu-no{text-align:center;color:#6a5d38;font-size:.92rem;font-weight:700;align-self:flex-end;padding-bottom:6px}
  .stu-no b{display:inline-block;margin-inline-start:6px;color:#0f5c3f;font-family:'Tajawal',sans-serif;font-size:1.05rem;
    letter-spacing:1px;border:1.5px solid #c9a648;border-radius:8px;padding:2px 12px;background:rgba(201,166,72,.08)}
  .red-seal{position:absolute;left:50%;bottom:-10px;transform:translateX(-50%) rotate(-9deg);
    width:118px;height:118px;opacity:.85;mix-blend-mode:multiply;pointer-events:none;object-fit:contain}
  /* تحويل شعار المقرأة إلى ختم أحمر */
  .seal-logo{filter:brightness(0) saturate(100%) invert(18%) sepia(90%) saturate(5400%) hue-rotate(353deg) brightness(92%) contrast(108%)}

  @media print{
    body{background:#fff;padding:0}
    .cert{box-shadow:none;-webkit-print-color-adjust:exact;print-color-adjust:exact}
    .noprint{display:none}
    @page{size:A4 landscape;margin:0}
  }
  .noprint{position:fixed;top:16px;left:16px;display:flex;gap:10px;z-index:10}
  .noprint button{background:#c9a648;color:#2a2410;border:0;padding:10px 18px;border-radius:10px;font-family:'Tajawal';font-weight:700;cursor:pointer}
</style>
</head>
<body>
  <div class="noprint">
    <button onclick="window.print()">طباعة / حفظ PDF</button>
    <button onclick="window.close()">إغلاق</button>
  </div>

  <div class="cert">
    <div class="frame"></div>
    <span class="edge edge--t"></span><span class="edge edge--b"></span><span class="edge edge--l"></span><span class="edge edge--r"></span>
    ${corner("tl")}${corner("tr")}${corner("bl")}${corner("br")}

    <img class="header-img" src="${header}" alt="أكاديمية و مقرأة الإسراء العالمية - شهادة" />
    ${titleHtml}

    <div class="body">
      <div class="lead">تشهد <span class="acad-inline">${esc(academyName)} ${esc(academySub)}</span> ${esc(leadSuffix)}</div>

      <div class="row-name">
        <span class="fill name">${esc(name) || "&nbsp;"}</span>
        <span class="fill region">${esc(region) || "&nbsp;"}</span>
      </div>

      <div class="line2">${esc(achievementLabel)} <span class="fill-in">${esc(juz) || "&nbsp;"}</span> ${esc(gradeLabel)} <span class="fill-in grade">${esc(grade) || "&nbsp;"}</span></div>
      ${bodyParas}

      <div class="date-line">حُررت بتاريخ: <span class="d">${esc(h.d)}</span>/<span class="d">${esc(h.m)}</span>/<span class="d">${esc(h.y)}</span>هـ
        الموافق <span class="d">${esc(g.d)}</span>/<span class="d">${esc(g.m)}</span>/<span class="d">${esc(g.y)}</span>م</div>
    </div>

    <div class="foot">
      <div class="sign">
        <div class="k">${esc(signLabel)}</div>
        <div class="v">${esc(supervisor) || "&nbsp;"}</div>
      </div>
      ${String(studentNo).trim() ? `<div class="stu-no">رقم الطالب:<b>${esc(studentNo)}</b></div>` : ""}
      <div class="seal-wrap">
        <div class="k">${esc(sealLabel)}</div>
        <div class="v">&nbsp;</div>
        ${redSeal()}
      </div>
    </div>
  </div>
</body>
</html>`;

  const w = window.open("", "_blank");
  if (!w) {
    alert("الرجاء السماح بالنوافذ المنبثقة لإصدار الشهادة.");
    return;
  }
  w.document.open();
  w.document.write(html);
  w.document.close();
}

function corner(pos) {
  return `<div class="corner ${pos}"><svg viewBox="0 0 92 92" fill="none">
    <g stroke="#b8902f" stroke-width="1.6" stroke-linejoin="round">
      <polygon points="20,20 72,20 72,72 20,72"/>
      <polygon points="46,8 84,46 46,84 8,46"/>
      <polygon points="46,28 64,46 46,64 28,46" stroke="#c9a648"/>
    </g>
    <g stroke="#ddc488" stroke-width="1">
      <polygon points="46,16 76,46 46,76 16,46"/>
    </g>
    <circle cx="46" cy="46" r="4" fill="#b8902f"/>
  </svg></div>`;
}

/* الختم الأحمر الدائري — بديل احتياطي إن لم يوجد شعار المقرأة */
function redSeal() {
  const R = "#c0282d";
  let dots = "";
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2;
    const x = 60 + Math.cos(a) * 41;
    const y = 60 + Math.sin(a) * 41;
    dots += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1.1" fill="${R}"/>`;
  }
  return `<svg class="red-seal" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" aria-label="ختم المقرأة">
    <defs>
      <path id="sealTop" d="M 60 60 m -46 0 a 46 46 0 1 1 92 0" />
      <path id="sealBot" d="M 18 60 a 42 42 0 0 0 84 0" />
    </defs>
    <g fill="none" stroke="${R}">
      <circle cx="60" cy="60" r="56" stroke-width="3"/>
      <circle cx="60" cy="60" r="50" stroke-width="1.4"/>
    </g>
    ${dots}
    <g fill="${R}" font-family="'Aref Ruqaa','Amiri',serif" font-weight="700">
      <text font-size="10.5" letter-spacing="0.5" text-anchor="middle">
        <textPath href="#sealTop" startOffset="50%">أكاديمية و مقرأة الإسراء العالمية</textPath>
      </text>
      <text font-size="8" letter-spacing="0.5" text-anchor="middle">
        <textPath href="#sealBot" startOffset="50%">لتعليم وتحفيظ القرآن الكريم</textPath>
      </text>
    </g>
    <g transform="translate(60,62)" fill="${R}" stroke="${R}">
      <path d="M0 -20 C 8 -20 13 -13 13 -6 L -13 -6 C -13 -13 -8 -20 0 -20 Z" stroke-width="0"/>
      <line x1="0" y1="-26" x2="0" y2="-20" stroke-width="2"/>
      <circle cx="0" cy="-27" r="2" stroke-width="0"/>
      <rect x="-17" y="-6" width="34" height="3.4" stroke-width="0"/>
      <path d="M-15 -2 C -8 -6 -2 -6 0 -3 C 2 -6 8 -6 15 -2 L 15 11 C 8 7 2 7 0 10 C -2 7 -8 7 -15 11 Z" fill="none" stroke-width="1.8"/>
      <line x1="0" y1="-3" x2="0" y2="10" stroke-width="1.4"/>
      <rect x="-19" y="11" width="38" height="3.2" stroke-width="0"/>
    </g>
  </svg>`;
}
