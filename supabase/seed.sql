-- ============================================================
--  مقرأة الإسراء العالمية — بيانات وهمية (Demo seed)
--  شغّله بعد schema.sql من: Supabase -> SQL Editor -> Run
--  آمن لإعادة التشغيل (on conflict do nothing).
-- ============================================================

-- ---------- المشرفون / المعلّمون ----------
insert into public.supervisors (id, name, gender, phone) values
  ('sup_ahmad','الشيخ أحمد الإسراء','male','0501111111'),
  ('sup_sara','الأستاذة سارة النور','female','0502222222'),
  ('sup_mahmoud','الشيخ محمود القدسي','male','0503333333')
on conflict (id) do nothing;

-- ---------- فريق الإدارة ----------
insert into public.management (id, name, role, phone) values
  ('m_1','الشيخ أحمد الإسراء','المدير العام','0501111111'),
  ('m_2','الشيخ محمود القدسي','المشرف التعليمي','0503333333'),
  ('m_3','الأستاذة سارة النور','مديرة القسم النسائي','0502222222'),
  ('m_4','أ. عبدالرحمن طه','مسؤول التسجيل والتواصل','0504444444')
on conflict (id) do nothing;

-- ---------- الطلاب (طلبات التسجيل) ----------
insert into public.registrations (id, date, name, gender, email, phone, program, notes, status, supervisor) values
  ('r_yusuf',   now()-interval '40 days','يوسف الحربي','male','yusuf@mail.com','0551000001','حفظ القرآن الكريم','يرغب بإنهاء الحفظ خلال سنتين.','contacted','الشيخ أحمد الإسراء'),
  ('r_maryam',  now()-interval '32 days','مريم العتيبي','female','maryam@mail.com','0551000002','تصحيح التلاوة','مبتدئة.','contacted','الأستاذة سارة النور'),
  ('r_abdullah',now()-interval '120 days','عبدالله القحطاني','male','abdullah@mail.com','0551000003','الإجازة بالسند','أتمّ الحفظ ويريد الإجازة.','done','الشيخ محمود القدسي'),
  ('r_fatima',  now()-interval '18 days','فاطمة الزهراني','female','fatima@mail.com','0551000004','برنامج الأطفال','ابنتها عمرها 8 سنوات.','contacted','الأستاذة سارة النور'),
  ('r_khaled',  now()-interval '7 days','خالد الدوسري','male','khaled@mail.com','0551000005','القراءات العشر','طالب متقدّم.','new','الشيخ محمود القدسي'),
  ('r_noura',   now()-interval '3 days','نورة السبيعي','female','noura@mail.com','0551000006','دورات النساء','','new','')
on conflict (id) do nothing;

-- ---------- الجدول الأسبوعي ----------
insert into public.schedule (id, day, "time", type, title, teacher, program, gender) values
  ('sc_1','السبت','16:00','recite','حلقة الحفظ (أ)','الشيخ أحمد الإسراء','حفظ القرآن الكريم','male'),
  ('sc_2','السبت','18:00','lesson','درس التجويد','الأستاذة سارة النور','تصحيح التلاوة',''),
  ('sc_3','الأحد','17:00','recite','حلقة الأطفال','الأستاذة سارة النور','برنامج الأطفال',''),
  ('sc_4','الإثنين','19:00','lesson','درس القراءات العشر','الشيخ محمود القدسي','القراءات العشر','male'),
  ('sc_5','الثلاثاء','16:30','recite','حلقة الحفظ (ب)','الشيخ أحمد الإسراء','حفظ القرآن الكريم','male'),
  ('sc_6','الأربعاء','20:00','memorize','مجلس مراجعة الإجازة','الشيخ محمود القدسي','الإجازة بالسند','male'),
  ('sc_7','الخميس','17:30','recite','حلقة النساء','الأستاذة سارة النور','دورات النساء','female'),
  ('sc_8','الخميس','19:30','exam','اختبار شهري — الحفظ','الشيخ أحمد الإسراء','حفظ القرآن الكريم','male')
on conflict (id) do nothing;

-- ---------- الحلقات المباشرة ----------
insert into public.live_sessions (id, title, topic, teacher, link, "time", gender) values
  ('live_1','حلقة الحفظ (أ)','تسميع الجزء التاسع','الشيخ أحمد الإسراء','https://zoom.us/j/1112223334','السبت · 16:00','male'),
  ('live_2','درس التجويد','أحكام النون الساكنة والتنوين','الأستاذة سارة النور','https://wa.me/966502222222','السبت · 18:00','female'),
  ('live_3','درس القراءات العشر','الفروش — سورة البقرة','الشيخ محمود القدسي','','الإثنين · 19:00','male')
on conflict (id) do nothing;

-- ---------- الإنجازات ----------
insert into public.progress (id, student_id, date, title, juz, note, supervisor) values
  ('pg_1','r_yusuf',   now()-interval '35 days','تسميع الجزء 1',1,'إتقان ممتاز.','الشيخ أحمد الإسراء'),
  ('pg_2','r_yusuf',   now()-interval '21 days','تسميع الأجزاء 2-3',2,'أخطاء يسيرة في المتشابهات.','الشيخ أحمد الإسراء'),
  ('pg_3','r_yusuf',   now()-interval '7 days','تسميع الأجزاء 4-6',3,'تحسّن واضح.','الشيخ أحمد الإسراء'),
  ('pg_4','r_maryam',  now()-interval '20 days','تصحيح سورة الفاتحة وقصار السور',0.5,'تحتاج لتثبيت المخارج.','الأستاذة سارة النور'),
  ('pg_5','r_abdullah',now()-interval '90 days','ختمة كاملة بالإتقان',30,'جاهز للإجازة.','الشيخ محمود القدسي'),
  ('pg_6','r_fatima',  now()-interval '10 days','حفظ جزء عمّ (نصفه)',0.5,'متحمّسة ومتفاعلة.','الأستاذة سارة النور')
on conflict (id) do nothing;

-- ---------- الواجبات ----------
insert into public.tasks (id, student_id, title, due, done, note, submission, submitted_at) values
  ('tk_1','r_yusuf','مراجعة الأجزاء 1-3',   to_char(now()::date + 2,'YYYY-MM-DD'),false,'قبل حلقة السبت.','',''),
  ('tk_2','r_yusuf','تسجيل تلاوة الجزء 4',  to_char(now()::date - 1,'YYYY-MM-DD'),false,'','أرسلت التسجيل عبر التطبيق، راجعت أحكام المدود.',(now()-interval '1 day')::text),
  ('tk_3','r_yusuf','حفظ صفحة جديدة',        to_char(now()::date - 5,'YYYY-MM-DD'),true,'تم بحمد الله.','أتممت الحفظ والمراجعة.',(now()-interval '5 days')::text),
  ('tk_4','r_maryam','تطبيق مخارج حروف الحلق',to_char(now()::date + 3,'YYYY-MM-DD'),false,'','',''),
  ('tk_5','r_abdullah','إعداد سند الرواية',  to_char(now()::date + 1,'YYYY-MM-DD'),false,'للمراجعة النهائية.','جهّزت السند ووثّقت السلسلة.',now()::text),
  ('tk_6','r_fatima','حفظ سورة الناس والفلق', to_char(now()::date + 2,'YYYY-MM-DD'),false,'','','')
on conflict (id) do nothing;

-- ---------- الاختبارات ----------
insert into public.exams (id, student_id, title, date, score, max, note) values
  ('ex_1','r_yusuf','اختبار الأجزاء 1-3', to_char(now()::date - 6,'YYYY-MM-DD'),92,100,'ممتاز.'),
  ('ex_2','r_yusuf','اختبار التجويد',      to_char(now()::date - 20,'YYYY-MM-DD'),85,100,'جيد جدًا.'),
  ('ex_3','r_abdullah','اختبار الإجازة التمهيدي',to_char(now()::date - 15,'YYYY-MM-DD'),98,100,'متقن.'),
  ('ex_4','r_maryam','اختبار المستوى',    to_char(now()::date - 10,'YYYY-MM-DD'),70,100,'بداية موفّقة.')
on conflict (id) do nothing;

-- ---------- الرسائل ----------
insert into public.messages (id, student_id, from_who, text, date) values
  ('ms_1','r_yusuf','student','السلام عليكم شيخ، هل أبدأ بمراجعة الجزء الرابع قبل الحلقة؟', now()-interval '2 days'),
  ('ms_2','r_yusuf','supervisor','وعليكم السلام، نعم راجع 1-3 جيدًا وابدأ الرابع، وأحسنت في تسميعك الأخير.', now()-interval '2 days' + interval '90 minutes'),
  ('ms_3','r_yusuf','student','جزاك الله خيرًا، سأرسل التسجيل اليوم.', now()-interval '1 day'),
  ('ms_4','r_maryam','student','أستاذة، أجد صعوبة في حرف الضاد.', now()-interval '3 days')
on conflict (id) do nothing;

-- ---------- المدوّنة ----------
insert into public.blog (id, cat, title, author, date, image, body) values
  ('bl_1','مقالات','آداب تلاوة القرآن الكريم','الشيخ أحمد الإسراء', to_char(now()::date - 4,'YYYY-MM-DD'),'','من آداب التلاوة: الطهارة، والإخلاص، والتدبّر، والترتيل، والاستعاذة قبل البدء.'),
  ('bl_2','نصائح','كيف تثبّت حفظك؟','الأستاذة سارة النور', to_char(now()::date - 12,'YYYY-MM-DD'),'','المراجعة اليومية المنتظمة هي سرّ التثبيت، مع ربط الآيات بمعانيها.')
on conflict (id) do nothing;

-- ---------- لوحة الشرف ----------
insert into public.honors (id, name, gender, title, program, teacher, date, body, image) values
  ('hn_1','عبدالله القحطاني','male','','الإجازة بالسند','الشيخ محمود القدسي','1447هـ','تقديرًا لإتمامه حفظ القرآن الكريم كاملًا بالإتقان ونيله الإجازة بالسند المتصل.',''),
  ('hn_2','مريم العتيبي','female','','تصحيح التلاوة','الأستاذة سارة النور','1447هـ','تقديرًا لتميّزها واجتهادها في تصحيح التلاوة وإتقان المخارج.','')
on conflict (id) do nothing;

-- ---------- صف الإعدادات الافتراضي ----------
insert into public.app_settings (id, data) values (1, '{}'::jsonb)
on conflict (id) do nothing;

-- ============================================================
--  إنشاء حساب المدير (بعد التسجيل في الموقع أو من Supabase Auth):
--  update public.profiles set role = 'admin' where email = 'بريدك@mail.com';
-- ============================================================
