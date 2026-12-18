-- Adei Abeba Academy: Supabase PostgreSQL Schema & Row-Level Security (RLS)
-- Run this in your Supabase SQL Editor when connecting a live database.

create extension if not exists "pgcrypto";

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  user_id_code text unique not null,
  email text unique not null,
  full_name text not null,
  full_name_am text not null,
  role text not null check (role in ('student', 'teacher', 'admin')),
  grade integer check (grade between 9 and 12),
  section text check (section in ('A', 'B')),
  subject_specialty text,
  academic_year text not null default '2019 E.C. (2026/27)',
  academic_year_am text not null default '2019 ዓ.ም',
  status text not null default 'active' check (status in ('active', 'inactive')),
  created_at timestamptz not null default now()
);

create table if not exists public.subjects (
  id text primary key,
  code text unique not null,
  name text not null,
  name_am text not null,
  department text not null,
  teacher_id uuid references public.profiles(id)
);

create table if not exists public.student_results (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  subject_id text not null references public.subjects(id) on delete cascade,
  semester integer not null check (semester in (1, 2)),
  quiz numeric(5,2) not null default 0 check (quiz between 0 and 10),
  assignment numeric(5,2) not null default 0 check (assignment between 0 and 15),
  mid_exam numeric(5,2) not null default 0 check (mid_exam between 0 and 25),
  final_exam numeric(5,2) not null default 0 check (final_exam between 0 and 50),
  remark text not null default '',
  remark_am text not null default '',
  updated_at timestamptz not null default now(),
  unique (student_id, subject_id, semester)
);

-- Enable Row-Level Security
alter table public.profiles enable row level security;
alter table public.subjects enable row level security;
alter table public.student_results enable row level security;

-- Helper function to inspect current user's role
create or replace function public.current_user_role()
returns text language sql stable security definer as $$
  select role from public.profiles where id = auth.uid();
$$;

-- Profiles Policies
create policy "Users can view own profile"
  on public.profiles for select
  using (id = auth.uid() or public.current_user_role() in ('teacher', 'admin'));

create policy "Admins manage all profiles"
  on public.profiles for all
  using (public.current_user_role() = 'admin');

-- Subjects Policies (readable by all authenticated users)
create policy "Authenticated users view subjects"
  on public.subjects for select
  using (auth.role() = 'authenticated');

-- Results Policies: Students ONLY view their own private results
create policy "Students read only own results"
  on public.student_results for select
  using (
    student_id = auth.uid()
    or public.current_user_role() in ('teacher', 'admin')
  );

create policy "Teachers and admins insert or update results"
  on public.student_results for all
  using (public.current_user_role() in ('teacher', 'admin'));
