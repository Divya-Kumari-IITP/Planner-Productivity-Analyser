-- Planner & Productivity Analyser
create extension if not exists pgcrypto;

create table if not exists public.user_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  study_target_minutes integer not null default 480 check (study_target_minutes between 0 and 1440),
  sleep_target_minutes integer not null default 480 check (sleep_target_minutes between 0 and 1440),
  physical_target_minutes integer not null default 60 check (physical_target_minutes between 0 and 1440),
  mental_target_minutes integer not null default 60 check (mental_target_minutes between 0 and 1440),
  screen_limit_minutes integer not null default 180 check (screen_limit_minutes between 0 and 1440),
  planned_study_days integer not null default 6 check (planned_study_days between 1 and 7),
  focus_minutes integer not null default 25 check (focus_minutes between 1 and 180),
  break_minutes integer not null default 5 check (break_minutes between 1 and 60),
  locked_targets jsonb not null default '{"study":false,"sleep":false,"physical":false,"mental":false}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title varchar(120) not null check (length(trim(title)) > 0),
  subject varchar(60),
  deadline date not null,
  priority text not null default 'Medium' check (priority in ('High','Medium','Low')),
  status text not null default 'Pending' check (status in ('Pending','In Progress','Completed')),
  estimated_minutes integer check (estimated_minutes is null or estimated_minutes between 0 and 1440),
  notes text,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.daily_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  log_date date not null,
  study_minutes integer not null default 0 check (study_minutes between 0 and 1440),
  sleep_minutes integer not null default 0 check (sleep_minutes between 0 and 1440),
  physical_minutes integer not null default 0 check (physical_minutes between 0 and 1440),
  mental_minutes integer not null default 0 check (mental_minutes between 0 and 1440),
  screen_minutes integer not null default 0 check (screen_minutes between 0 and 1440),
  distraction_count integer not null default 0 check (distraction_count >= 0),
  notes text,
  updated_at timestamptz not null default now(),
  unique(user_id, log_date)
);

create table if not exists public.focus_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  session_date date not null,
  section text not null check (section in ('study','physical','mental')),
  task_id uuid references public.tasks(id) on delete set null,
  elapsed_minutes integer not null default 0 check (elapsed_minutes between 0 and 1440),
  planned_focus_minutes integer not null check (planned_focus_minutes between 1 and 180),
  break_minutes integer not null default 5 check (break_minutes between 1 and 60),
  completed boolean not null default false,
  distraction_count integer not null default 0 check (distraction_count >= 0),
  created_at timestamptz not null default now()
);

alter table public.user_settings enable row level security;
alter table public.tasks enable row level security;
alter table public.daily_logs enable row level security;
alter table public.focus_sessions enable row level security;

drop policy if exists "Users manage their own settings" on public.user_settings;
create policy "Users manage their own settings" on public.user_settings
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage their own tasks" on public.tasks;
create policy "Users manage their own tasks" on public.tasks
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage their own daily logs" on public.daily_logs;
create policy "Users manage their own daily logs" on public.daily_logs
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage their own focus sessions" on public.focus_sessions;
create policy "Users manage their own focus sessions" on public.focus_sessions
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

create index if not exists tasks_user_deadline_idx on public.tasks(user_id, deadline);
create index if not exists daily_logs_user_date_idx on public.daily_logs(user_id, log_date desc);
create index if not exists focus_sessions_user_date_idx on public.focus_sessions(user_id, session_date desc);
