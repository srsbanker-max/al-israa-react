-- ============================================================
--  أكاديمية و مقرأة الإسراء العالمية — Supabase schema (Postgres)
--  انسخ هذا الملف كاملًا والصقه في: Supabase -> SQL Editor -> Run
--  ينشئ الجداول + الأمان (RLS) + مخازن الصور (buckets).
-- ============================================================

-- ---------- جدول الملفات الشخصية (مرتبط بـ Auth) ----------
create table if not exists public.profiles (
  id            uuid primary key references auth.users(id) on delete cascade,
  role          text not null default 'student' check (role in ('admin','deputy','teacher','student')),
  name          text default '',
  gender        text default '',
  email         text default '',
  phone         text default '',
  program       text default '',
  supervisor    text default '',          -- اسم المشرف المسند (للعرض)
  avatar_url    text default '',
  status        text default 'new',        -- new | contacted | done
  notes         text default '',
  created_at    timestamptz default now()
);

-- إنشاء صف ملف شخصي تلقائيًّا عند تسجيل مستخدم جديد
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, name, role, gender, phone, program)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data->>'name', ''),
    coalesce(new.raw_user_meta_data->>'role', 'student'),
    coalesce(new.raw_user_meta_data->>'gender', ''),
    coalesce(new.raw_user_meta_data->>'phone', ''),
    coalesce(new.raw_user_meta_data->>'program', '')
  )
  on conflict (id) do nothing;
  return new;
end; $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- دالة مساعدة: هل المستخدم الحالي مشرف عام؟
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin');
$$;

-- مشرف عام أو نائب مشرف (صلاحيات تشغيل اللوحة)
create or replace function public.is_staff()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('admin','deputy'));
$$;

-- ---------- جداول البيانات (تطابق أشكال الواجهة الحالية) ----------
create table if not exists public.registrations (
  id text primary key,
  date timestamptz default now(),
  name text default '', gender text default '', email text default '', phone text default '',
  program text default '', study_level text default '', notes text default '', status text default 'new', supervisor text default ''
);

create table if not exists public.supervisors (
  id text primary key,
  name text default '',
  gender text default '',
  phone text default '',
  email text default '',
  role text default '',
  specialty text default '',
  rank text default '',
  programs text default '',                -- برامج مفصولة بـ |
  max_students numeric,
  notes text default '',
  active boolean default true,
  status text default 'approved',          -- pending | approved | rejected
  requested_role text default '',
  user_id text default '',
  created_at timestamptz default now()
);

create table if not exists public.management (
  id text primary key, name text default '', role text default '', phone text default ''
);

create table if not exists public.schedule (
  id text primary key, day text default '', "time" text default '', type text default 'recite',
  title text default '', teacher text default '', program text default '', gender text default ''
);

create table if not exists public.live_sessions (
  id text primary key, title text default '', topic text default '', teacher text default '',
  link text default '', "time" text default '', gender text default ''
);

create table if not exists public.progress (
  id text primary key, student_id text default '', date timestamptz default now(),
  title text default '', juz numeric default 0, note text default '', supervisor text default '',
  score numeric default null
);

create table if not exists public.tasks (
  id text primary key, student_id text default '', title text default '', due text default '',
  done boolean default false, note text default '', submission text default '', submitted_at text default '',
  score numeric default null
);

create table if not exists public.exams (
  id text primary key, student_id text default '', title text default '', date text default '',
  score numeric default 0, max numeric default 100, note text default ''
);

create table if not exists public.messages (
  id text primary key, student_id text default '', from_who text default 'student',
  text text default '', date timestamptz default now()
);

create table if not exists public.honors (
  id text primary key, name text default '', gender text default '', title text default '',
  program text default '', teacher text default '', date text default '', body text default '', image text default ''
);

create table if not exists public.blog (
  id text primary key, cat text default '', title text default '', author text default '',
  date text default '', image text default '', body text default ''
);

create table if not exists public.certificates (
  id text primary key, student_id text default '', data jsonb default '{}'::jsonb, issued_at timestamptz default now()
);

create table if not exists public.app_settings (
  id int primary key default 1, data jsonb default '{}'::jsonb
);

-- ---------- تفعيل RLS على كل الجداول ----------
alter table public.profiles      enable row level security;
alter table public.registrations enable row level security;
alter table public.supervisors   enable row level security;
alter table public.management    enable row level security;
alter table public.schedule      enable row level security;
alter table public.live_sessions enable row level security;
alter table public.progress      enable row level security;
alter table public.tasks         enable row level security;
alter table public.exams         enable row level security;
alter table public.messages      enable row level security;
alter table public.honors        enable row level security;
alter table public.blog          enable row level security;
alter table public.certificates  enable row level security;
alter table public.app_settings  enable row level security;

-- ============================================================
--  سياسات الأمان (الإنتاج)
--  - محتوى عام: قراءة للجميع، كتابة للمدير.
--  - بيانات الطلاب: الطالب يرى ما يخصّه، والمدير الكل.
-- ============================================================

-- محتوى عام (قراءة للجميع)
do $$ declare t text;
begin
  foreach t in array array['supervisors','management','schedule','live_sessions','honors','blog','app_settings']
  loop
    execute format('drop policy if exists "public_read" on public.%I;', t);
    execute format('create policy "public_read" on public.%I for select using (true);', t);
    execute format('drop policy if exists "admin_write" on public.%I;', t);
    execute format('create policy "admin_write" on public.%I for all using (public.is_staff()) with check (public.is_staff());', t);
  end loop;
end $$;

-- profiles: المستخدم يقرأ/يعدّل ملفه، والمدير الكل
drop policy if exists "profiles_self_read" on public.profiles;
create policy "profiles_self_read" on public.profiles for select
  using (auth.uid() = id or public.is_staff());
drop policy if exists "profiles_self_update" on public.profiles;
create policy "profiles_self_update" on public.profiles for update
  using (auth.uid() = id or public.is_staff()) with check (auth.uid() = id or public.is_staff());
drop policy if exists "profiles_admin_all" on public.profiles;
create policy "profiles_admin_all" on public.profiles for all
  using (public.is_admin()) with check (public.is_admin());

-- registrations: إدخال للجميع (طلب تسجيل)، قراءة/تعديل للمشرف/النائب
drop policy if exists "reg_insert_any" on public.registrations;
create policy "reg_insert_any" on public.registrations for insert with check (true);
drop policy if exists "reg_admin_all" on public.registrations;
create policy "reg_admin_all" on public.registrations for all
  using (public.is_staff()) with check (public.is_staff());

-- بيانات الطالب: المشرف/النائب يديران الكل، والطالب يقرأ ما يخصّه
do $$ declare t text;
begin
  foreach t in array array['progress','tasks','exams','messages']
  loop
    execute format('drop policy if exists "admin_all" on public.%I;', t);
    execute format('create policy "admin_all" on public.%I for all using (public.is_staff()) with check (public.is_staff());', t);
    execute format('drop policy if exists "student_read_own" on public.%I;', t);
    execute format($f$create policy "student_read_own" on public.%I for select using (student_id = (select email from public.profiles where id = auth.uid()) or student_id = auth.uid()::text);$f$, t);
  end loop;
end $$;

-- certificates: المشرف/النائب يديران، الطالب يقرأ ما يخصّه
drop policy if exists "cert_admin_all" on public.certificates;
create policy "cert_admin_all" on public.certificates for all
  using (public.is_staff()) with check (public.is_staff());
drop policy if exists "cert_student_read" on public.certificates;
create policy "cert_student_read" on public.certificates for select
  using (student_id = auth.uid()::text or student_id = (select email from public.profiles where id = auth.uid()));

-- ============================================================
--  *** للتجربة فقط (مرحلة البيانات الوهمية) ***
--  لإظهار كل الشاشات فورًا قبل ربط تسجيل الدخول، أزِل التعليق عن
--  الكتلة التالية لمنح قراءة عامة مؤقتة للجداول الخاصة. واحذفها قبل
--  النشر على الدومين (الأمان الحقيقي في السياسات أعلاه).
-- ------------------------------------------------------------
-- do $$ declare t text;
-- begin
--   foreach t in array array['registrations','progress','tasks','exams','messages','certificates']
--   loop
--     execute format('drop policy if exists "dev_public_read" on public.%I;', t);
--     execute format('create policy "dev_public_read" on public.%I for select using (true);', t);
--   end loop;
-- end $$;

-- ---------- مخازن الصور (Storage buckets) ----------
insert into storage.buckets (id, name, public)
values ('avatars','avatars',true), ('certificates','certificates',true),
       ('honors','honors',true), ('blog','blog',true)
on conflict (id) do nothing;

-- قراءة عامة للصور، ورفع/تعديل للمستخدمين المسجّلين
drop policy if exists "imgs_public_read" on storage.objects;
create policy "imgs_public_read" on storage.objects for select
  using (bucket_id in ('avatars','certificates','honors','blog'));
drop policy if exists "imgs_auth_write" on storage.objects;
create policy "imgs_auth_write" on storage.objects for insert
  with check (bucket_id in ('avatars','certificates','honors','blog') and auth.role() = 'authenticated');
drop policy if exists "imgs_auth_update" on storage.objects;
create policy "imgs_auth_update" on storage.objects for update
  using (bucket_id in ('avatars','certificates','honors','blog') and auth.role() = 'authenticated');
drop policy if exists "imgs_auth_delete" on storage.objects;
create policy "imgs_auth_delete" on storage.objects for delete
  using (bucket_id in ('avatars','certificates','honors','blog') and auth.role() = 'authenticated');

-- ---------- ترقية جدول المعلّمين (للقواعد الموجودة مسبقًا) ----------
alter table public.supervisors add column if not exists email text default '';
alter table public.supervisors add column if not exists role text default '';
alter table public.supervisors add column if not exists specialty text default '';
alter table public.supervisors add column if not exists rank text default '';
alter table public.supervisors add column if not exists programs text default '';
alter table public.supervisors add column if not exists max_students numeric;
alter table public.supervisors add column if not exists notes text default '';
alter table public.supervisors add column if not exists active boolean default true;
alter table public.supervisors add column if not exists status text default 'approved';
alter table public.supervisors add column if not exists requested_role text default '';
alter table public.supervisors add column if not exists user_id text default '';
alter table public.supervisors add column if not exists created_at timestamptz default now();
update public.supervisors set status = 'approved' where status is null or status = '';
