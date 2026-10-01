-- ============================================================
-- بداية نظيفة للبيانات الحقيقية (لا توجد بيانات وهمية)
-- شغّل هذا الملف مرة واحدة في Supabase SQL Editor إذا سبق تشغيل
-- ملف البيانات التجريبية القديم. لا يحذف حساب المشرف أو النواب.
-- ============================================================

truncate table
  public.messages,
  public.tasks,
  public.exams,
  public.progress,
  public.certificates,
  public.honors,
  public.live_sessions,
  public.schedule,
  public.registrations,
  public.supervisors,
  public.management,
  public.blog;

insert into public.app_settings (id, data) values (1, '{}'::jsonb)
on conflict (id) do nothing;

-- بعد التنفيذ تبدأ الجداول فارغة وتُملأ من لوحة الإدارة ببيانات حقيقية.
