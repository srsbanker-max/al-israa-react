/** أصول وتراجم القراء — نصوص أصلية من المشهور في غاية النهاية والنشر، لا من مواقع تجارية */

function art(id, kind, ar, en, parasAr, parasEn) {
  return { id, kind, ar, en, parasAr, parasEn };
}

export const TARAJIM = [
  art("qalun", "tarjama", "ترجمة قالون", "Biography of Qalun", [
    "هو عيسى بن مينا بن وردان المدني، مولى بني زهرة، الملقّب قالون. قالون بلغة الروم: جيّد، ولقّبه بذلك شيخه نافع لجودة قراءته. وُلد سنة عشرين ومائة، وتوفي سنة عشرين ومائتين على الصحيح.",
    "أخذ القراءة عرضًا عن نافع قارئ المدينة، واختصّ به كثيرًا حتى قيل إنه كان ربيبه. وقرأ أيضًا على عيسى بن وردان. وهو أحد راويَي نافع المشهورين في الأمصار إلى اليوم، وبخاصّة في ليبيا وبلاد المغرب.",
    "ذكره الذهبي في حفاظ القرآن، وابن الجزري في طبقات القرّاء. قال عن نفسه إنه قرأ على نافع غير مرّة وكتب قراءته، وقيل إنه جالسه بعد الفراغ نحو عشرين سنة.",
    "كان شديد الصمم حتى لا يكاد يسمع الحديث العام، فإذا قرأ عليه قارئ نظر إلى الشفتين فردّ اللحن. تتلمذ عليه ابناه إبراهيم وأحمد، وأحمد بن يزيد الحلواني، وأبو نشيط محمد بن هارون، وجماعة.",
    "في النشر لابن الجزري لقالون طريقان مشهوران: أبو نشيط والحلواني، وعنهما تتفرّع طرق الأداء المعتمدة في العشر الصغرى والكبرى.",
  ], [
    "Isa ibn Mina ibn Wardan al-Madani, known as Qalun — a Roman word meaning “good,” given by his teacher Nafi for the quality of his recitation. He was born in 120 AH and died in 220 AH.",
    "He read to Nafi, the reciter of Madinah, and also to Isa ibn Wardan. He remains one of Nafi’s two famous transmitters, especially in Libya and the Maghreb.",
    "Al-Dhahabi and Ibn al-Jazari counted him among the leading Qur’an reciters. He was severely deaf, yet corrected students by watching their lips.",
    "His well-known routes in al-Nashr are Abu Nashit and al-Hulwani.",
  ]),
  art("warsh", "tarjama", "ترجمة الامام ورش", "Biography of Warsh", [
    "هو عثمان بن سعيد المصري، الملقّب ورشًا. وُلد بمصر سنة عشر ومائة، ورحل إلى المدينة فقرأ على نافع ختمات عديدة، ثم عاد إلى مصر فأقرأ بها حتى توفي سنة سبع وتسعين ومائة.",
    "لقب «ورش» قيل لشدة بياضه، وقيل لشيء كان يأكله. وهو الراوي الثاني لنافع، وروايته هي المعتمدة في كثير من بلاد المغرب العربي وغرب أفريقيا.",
    "أخذ عنه الأزرق أبو يعقوب يوسف بن عمرو، والأصبهاني محمد بن عبد الرحيم، وعن هذين الطريقين تدور أصول ورش في الشاطبية والطيّبة.",
    "عُرف بطول النفس في المدود، وتحقيق البدل، وتغليظ اللامات في مواضعها، وترقيق الراءات على شروطها، وهي أصول تُدرَّس اليوم في حلقات الإقراء.",
  ], [
    "Uthman ibn Said of Egypt, known as Warsh, was born in 110 AH, read many khatmas to Nafi in Madinah, and taught in Egypt until 197 AH.",
    "He is Nafi’s second famous transmitter; his riwayah is standard across much of the Maghreb and West Africa.",
    "His two main routes are al-Azraq and al-Asbahani.",
  ]),
  art("khallad", "tarjama", "ترجمة الامام خلاد", "Biography of Khallad", [
    "هو خلاد بن خالد الشيباني الصيرفي الكوفي. أخذ القراءة عن سليم بن عيسى عن حمزة الزيات، وهو أحد راويَي حمزة المشهورين مع خلف.",
    "توفي سنة عشرين ومائتين. روى عنه الوجوه المعروفة في ترك السكت على «أل» و«شيء» في بعض طرقه، بخلاف خلف في مواضع، ويُحرَّر ذلك في كتب الخلاف.",
    "قراءته كوفية في الأصول: تحقيق الهمز، والمدّ المتصل، والسكت في مواضعه عند حمزة، والإمالة في ذوات الياء على مذهب حمزة.",
  ], [
    "Khallad ibn Khalid al-Shaybani of Kufa read to Sulaym from Hamzah al-Zayyat. He died in 220 AH and is Hamzah’s second famous transmitter, alongside Khalaf.",
  ]),
  art("duri", "tarjama", "ترجمة الامام الدوري", "Biography of al-Duri", [
    "هو حفص بن عمر بن عبد العزيز الدوري الأزدي، إمام القراءة في عصره، نُسب إلى الدور موضع ببغداد. توفي سنة ست وأربعين ومائتين.",
    "روى عن أبي عمرو بن العلاء البصري، وعن الكسائي، فهو راوٍ لأبي عمرو وراوٍ للكسائي. وبذلك يجتمع في ترجمته إقراء البصريين والكوفيين.",
    "طريق الدوري عن أبي عمرو أشهر ما يُقرأ به أبو عمرو في كثير من البلاد، وفيه إبدال الهمز الساكن، والإدغام الكبير في رواية السوسي أكثر ظهورًا، أما الدوري فعلى التوسط في المنفصل في الشاطبية.",
  ], [
    "Hafs ibn Umar al-Duri (d. 246 AH) transmitted from both Abu Amr ibn al-Ala and al-Kisa’i, so he appears in two of the ten readings.",
  ]),
  art("jafar", "tarjama", "ترجمة الامام ابي جعفر المدني", "Biography of Abu Ja‘far", [
    "هو يزيد بن القعقاع المخزومي المدني، أبو جعفر، أحد القرّاء العشرة. تابعي جليل، عرض على عبد الله بن عباس وأبي هريرة وابن عمر رضي الله عنهم، وهو شيخ نافع.",
    "توفي بالمدينة سنة ثلاثين ومائة على الأشهر. راوياه المشهوران: ابن وردان وابن جمّاز.",
    "من أصول قراءته الإسكان في ميم الجمع في بعض الوجوه، والسكت على حروف الهجاء في فواتح السور، والإبدال في الهمز الساكن، وهي مبيَّنة في الدرّة والطيّبة.",
  ], [
    "Yazid ibn al-Qa‘qa‘, Abu Ja‘far of Madinah, a successor who read to Ibn Abbas, Abu Hurayrah and Ibn Umar. He was Nafi’s teacher and died around 130 AH. His transmitters are Ibn Wardan and Ibn Jammaz.",
  ]),
  art("asbahani", "tarjama", "ترجمة الأصبهاني", "Biography of al-Asbahani", [
    "هو محمد بن عبد الرحيم الأصبهاني، أحد أشهر من روى قراءة ورش عن نافع من غير طريق الأزرق. رحل وطلب، وأقرأ في بغداد، وتوفي سنة ست وتسعين ومائتين.",
    "طريق الأصبهاني عن ورش يفارق الأزرق في البدل وذوات الياء والنقل في مواضع؛ فيُقرأ بقصر البدل وفتح ذوات الياء في المشهور عنه، بخلاف تطويل الأزرق.",
    "يُدرَّس هذا الطريق في الطيّبة ضمن أوجه ورش، ويُميَّز عن «ورش من الشاطبية» الذي هو طريق الأزرق.",
  ], [
    "Muhammad ibn Abd al-Rahim al-Asbahani (d. 296 AH) is Warsh’s well-known route besides al-Azraq, with shorter madd al-badal and fath of ya’-endings in the common performance.",
  ]),
  art("dhakwan", "tarjama", "ترجمة ابن ذكوان", "Biography of Ibn Dhakwan", [
    "هو عبد الله بن أحمد بن بشير بن ذكوان القرشي الفهري الدمشقي، راوي ابن عامر الشامي مع هشام. وُلد سنة ثلاث وسبعين ومائة، وتوفي سنة اثنتين وأربعين ومائتين.",
    "أخذ القراءة عن أيوب بن تميم عن يحيى بن الحارث الذماري عن ابن عامر. وأقرأ أهل الشام زمنًا.",
    "له عن الأخفش والصوري طريقان في الطيّبة، ومن خلافاته السكت وعدمه، والإمالة في مواضع، وهمز «بئر» و«بئس» ونحوها على ما في كتب الأصول.",
  ], [
    "Abdullah ibn Dhakwan of Damascus (173–242 AH) is Ibn Amir’s second transmitter with Hisham, through Ayyub ibn Tamim from Yahya al-Dhimari.",
  ]),
  art("nafi", "tarjama", "ترجمة الإمام نافع", "Biography of Imam Nafi", [
    "نافع بن عبد الرحمن بن أبي نعيم الليثي مولاهم المدني، إمام المدينة في القراءة. أقرأ أكثر من سبعين سنة، وأخذ عن سبعين من التابعين، منهم أبو جعفر وشيبة بن نصاح.",
    "توفي سنة تسع وستين ومائة. راوياه قالون وورش. وإليه تُنسب القراءة المدنية التي انتشرت في الحجاز ثم المغرب.",
  ], [
    "Nafi ibn Abd al-Rahman of Madinah (d. 169 AH) taught for decades and received from many successors including Abu Ja‘far. His transmitters are Qalun and Warsh.",
  ]),
  art("asim", "tarjama", "ترجمة الإمام عاصم", "Biography of Imam Asim", [
    "عاصم بن أبي النجود الكوفي، أحد القرّاء السبعة. أخذ عن أبي عبد الرحمن السلمي وزرّ بن حبيش عن علي وابن مسعود رضي الله عنهما. توفي سنة سبع وعشرين ومائة.",
    "راوياه حفص بن سليمان وشعبة أبو بكر بن عيّاش. ورواية حفص هي أكثر الروايات انتشارًا في المصاحف المطبوعة اليوم.",
  ], [
    "Asim ibn Abi al-Najud of Kufa (d. 127 AH) read to al-Sulami and Zirr. His transmitters are Hafs and Shu‘ba; Hafs is the most printed riwayah today.",
  ]),
  art("hafs", "tarjama", "ترجمة حفص عن عاصم", "Biography of Hafs", [
    "حفص بن سليمان بن المغيرة الأسدي الكوفي، ربيب عاصم وأعلم الناس بقراءته. وُلد سنة تسعين، وتوفي سنة ثمانين ومائة.",
    "كانت قراءته هي التي اختارها كثير من أهل المشرق، وعليها مصحف المدينة النبوية الذي تعتمد عليه أكثر الطبعات المعاصرة.",
  ], [
    "Hafs ibn Sulayman (90–180 AH) was Asim’s stepson and the most precise transmitter of his reading. The common Madinah printed mushaf follows his riwayah.",
  ]),

  art("usul-asbahani", "usul", "أصول ورش من الأصبهاني", "Usul of Warsh via al-Asbahani", [
    "طريق الأصبهاني عن ورش يُقرأ من الطيّبة. أشهر ما يميّزه عن الأزرق: قصر البدل، وفتح ذوات الياء في المعتمد عنه، مع بقاء النقل في الكلمة و«ردءًا» ونحوها على أصول ورش.",
    "ميم الجمع تُضمّ وتُوصل بواو إذا وقع بعدها متحرّك في أوجهٍ، ويُراعى الغنّة والإدغام على ما في النشر.",
    "لا يُطال مدّ اللين قبل الهمز كما يُطال عند الأزرق. ويُحرَّر السكت والنقل في «ال» و«شيء» حسب الطريق.",
  ], [
    "Al-Asbahani’s Warsh route (from al-Tayyibah) typically shortens madd al-badal and opens ya’-endings, unlike al-Azraq’s lengthening.",
  ]),
  art("usul-khalaf10", "usul", "اصول قراءة خلف العاشر", "Usul of Khalaf the Tenth", [
    "خلف بن هشام البزّار أحد القرّاء العشرة، وقراءته غير روايته عن حمزة. راوياه إسحاق الوراق وإدريس الحدّاد.",
    "من أصوله: تحقيق الهمز كحمزة في الجملة، والإمالة في ذوات الياء، وترك السكت في المشهور عن إسحاق، مع أوجه السكت عن إدريس في الطيّبة.",
    "له انفرادات عن حمزة في كلمات معدودة تُحفظ من كتب الخلاف، ويُقرأ بها من الدرّة والطيّبة لا من الشاطبية.",
  ], [
    "Khalaf al-Bazzar is the tenth reader, distinct from Khalaf-from-Hamzah. His transmitters are Ishaq and Idris. His usul resemble Hamzah with specific independencies listed in al-Durrah and al-Tayyibah.",
  ]),
  art("usul-jafar", "usul", "أصول قراءة أبي جعفر", "Usul of Abu Ja‘far", [
    "يُبدل أبو جعفر الهمز الساكن حرف مد من جنس حركة ما قبله، نحو «يؤمنون» و«بئر». ويُسكت على حروف الفواتح.",
    "ميم الجمع تُضمّ عند ابن وردان وابن جمّاز بخلفٍ يُحرَّر. ويُخفَّف الهمز في «جزءًا» ونحوها على أصوله.",
    "الإخفاء عند الغين والخاء مذهبٌ له في النون الساكنة والتنوين، بخلاف جمهور القرّاء.",
  ], [
    "Abu Ja‘far replaces silent hamzah with a madd letter, pauses on the disconnected letters of the fawatih, and conceals nun before ghayn and kha’ according to his school.",
  ]),
  art("usul-warsh", "usul", "أصول رواية ورش", "Usul of Warsh", [
    "من طريق الأزرق: مدّ البدل ثلاث مراتب، وتوسيط اللين قبل الهمز، والنقل في حركة الهمز إلى الساكن قبلها، وتغليظ اللام إذا وقعت بعد صاد أو طاء أو ظاء مفتوحة أو ساكنة.",
    "يُرقَّق الراء بشروطها، ويُمال ذوات الياء بين بين أو تُفتح حسب الوجه، ويُقرأ بصلة ميم الجمع عند بعض الطرق لا في المشهور عن الأزرق.",
    "الهمزتان من كلمة: تسهيل الثانية مع إبدالٍ في مواضع، ومن كلمتين أوجه التسهيل والإسقاط على ما في الشاطبية.",
  ], [
    "Via al-Azraq, Warsh lengthens madd al-badal, transfers the hamzah vowel to a preceding sukun, thickens certain lams, and thins ra’ under conditions taught in the Shatibiyyah.",
  ]),
  art("usul-qalun", "usul", "أصول رواية قالون", "Usul of Qalun", [
    "صلة ميم الجمع بواو إذا وقع بعدها متحرّك، مع وجه الإسكان. وقصر المنفصل أو توسيطه على الخلاف المشهور.",
    "الهمزتان من كلمة: تسهيل الثانية مع إدخال ألف بينهما في نحو «أأنذرتهم»، مع وجهٍ بلا إدخال في بعض الطرق.",
    "له الإسكان في «ياء» الإضافة في كلمات، والإسكان أو الصلة في هاء الكناية بشروطها، والإدغام الصغير في مواضعه.",
  ], [
    "Qalun connects mim al-jam‘ before a vowel (with a sukun option), shortens or middling-lengthens separate madd, and eases the second hamzah of a pair, often inserting an alif.",
  ]),
  art("usul-duri", "usul", "أصول رواية دوري أبي عمرو", "Usul of al-Duri from Abu Amr", [
    "يُقرأ لأبي عمرو من الدوري بتوسط المنفصل في الشاطبية، وإبدال الهمز الساكن واوًا أو ياءً أو ألفًا على حركة ما قبله في أحد الوجهين.",
    "الإدغام الكبير — إدغام المتحرّك في المثل أو التقارب — أشهر عند السوسي، وللدوري وجه الإدغام والإظهار.",
    "يُمال ما يُمال من ذوات الياء عند أبي عمرو، ويُسكَّن ياءات إضافية ويُفتح أخرى على ما في الأصول.",
  ], [
    "Al-Duri from Abu Amr typically uses middle separate madd in the Shatibiyyah, may replace silent hamzah, and has idgham kabir as an option beside al-Susi.",
  ]),
  art("usul-khallad", "usul", "أصول رواية خلاد", "Usul of Khallad", [
    "أصول حمزة جارية على خلاد: تحقيق الهمز وقفًا بالتسهيل والنقل والإبدال على مراتبه، والسكت على الساكن قبل الهمز في «أل» و«شيء» بخلف عن خلاد.",
    "الإمالة في ذوات الياء وفي بعض الكاف، والمدّ المتصل لازمٌ طويل، والمنفصل على مذهبه.",
    "يُوقف على التاء المربوطة بهاء، وعلى الرسم في هاء التأنيث بما يُحرَّر في باب الوقف.",
  ], [
    "Khallad follows Hamzah’s usul: hamzah-change in waqf, madd, imalah, and optional sakt on al- and shay’ according to the route.",
  ]),
  art("usul-dhakwan", "usul", "أصول ابن ذكوان", "Usul of Ibn Dhakwan", [
    "من أصول ابن عامر الجارية عليه: فتح ياءات، وهمز «بئر» و«الذئب» في روايته، وصل الميم أو إسكانها على خلافٍ قليل.",
    "له الإمالة في «جاء» و«شاء» ونحوهما في طريق الصوري أكثر منها في الأخفش، والسكت في الطيّبة في مواضع.",
    "يُمدّ المنفصل والمتصل على مراتب الشاميّين، وتُراعى ياءات الزوائد والإضافة من كتب الخلاف.",
  ], [
    "Ibn Dhakwan shares Ibn Amir’s school: specific hamzah realizations, imalah on ja’a and sha’a in some routes, and sakt options in al-Tayyibah.",
  ]),
];

export function tarajimById(id) {
  return TARAJIM.find((t) => t.id === id) || null;
}
