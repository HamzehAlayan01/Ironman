-- Road to 42K — run this once in Supabase → SQL Editor → New query → Run.
-- Every table is private to the signed-in user (row level security).

create table if not exists public.daily_logs (
  user_id      uuid not null references auth.users (id) on delete cascade,
  date         date not null,
  weight       numeric(5, 1),
  steps        integer,
  acv          boolean,
  creatine     boolean,
  magnesium    boolean,
  electrolytes boolean,
  protein      integer,
  kcal         integer,
  net_carbs    integer,
  window_kept  boolean,
  sleep_h      numeric(3, 1),
  lift_done    boolean,
  run_km       numeric(5, 2),
  run_seconds  integer,
  energy       smallint check (energy between 1 and 5),
  meal_prep    boolean,
  notes        text,
  updated_at   timestamptz not null default now(),
  primary key (user_id, date)
);

create table if not exists public.strength_logs (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade,
  date       date not null,
  lift       text not null,
  kg         numeric(6, 2) not null default 0,
  reps       integer not null check (reps > 0),
  created_at timestamptz not null default now()
);
create index if not exists strength_logs_user_date on public.strength_logs (user_id, date);

create table if not exists public.checkins (
  user_id    uuid not null references auth.users (id) on delete cascade,
  date       date not null,
  waist_cm   numeric(5, 1),
  body_fat   numeric(4, 1),
  notes      text,
  primary key (user_id, date)
);

create table if not exists public.settings (
  user_id          uuid primary key references auth.users (id) on delete cascade,
  start_weight     numeric(5, 1) not null default 95.5,
  goal_weight      numeric(5, 1) not null default 85,
  goal_pace_s      integer not null default 450,
  telegram_chat_id text,
  jar_long_run     numeric(6, 2) not null default 5,
  jar_meal_prep    numeric(6, 2) not null default 3,
  jar_double_miss  numeric(6, 2) not null default 2,
  jar_paid         numeric(8, 2) not null default 0
);

-- added later (re-run this whole file — it's safe)
alter table public.settings add column if not exists jar_mode text not null default 'xp';
alter table public.settings add column if not exists why_text text;
alter table public.settings add column if not exists identity text;
alter table public.settings add column if not exists bundle text;
alter table public.settings add column if not exists letter_written boolean not null default false;
-- Google Calendar planner (Apps Script in his Google account ↔ /api/calendar/plan)
alter table public.settings add column if not exists calendar_key text unique;
alter table public.settings add column if not exists calendar_script_url text;
alter table public.settings add column if not exists work_start text not null default '09:00';
alter table public.settings add column if not exists commute_min integer not null default 45;
alter table public.settings add column if not exists calendar_synced_at timestamptz;
alter table public.settings add column if not exists calendar_warnings text;
alter table public.settings add column if not exists calendar_script_version integer;
alter table public.settings add column if not exists calendar_keywords jsonb; -- title words → work/lecture/commute/lift/run
alter table public.daily_logs add column if not exists omega3 boolean;
alter table public.daily_logs add column if not exists zinc boolean;

create table if not exists public.reward_claims (
  user_id    uuid not null references auth.users (id) on delete cascade,
  reward_id  text not null,
  claimed_at timestamptz not null default now(),
  primary key (user_id, reward_id)
);

-- photos: check-in progress pictures and the vision board (files live in the private "r42k" bucket)
create table if not exists public.photos (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade,
  kind       text not null check (kind in ('checkin', 'vision')),
  date       date not null default current_date,
  pose       text,
  board      text,
  caption    text,
  path       text not null,
  created_at timestamptz not null default now()
);
create index if not exists photos_user_kind on public.photos (user_id, kind, date);

-- where the planner put each session this week (rewritten on every plan)
create table if not exists public.schedule (
  user_id   uuid not null references auth.users (id) on delete cascade,
  date      date not null,
  kind      text not null,
  title     text not null,
  starts_at timestamptz not null,
  ends_at   timestamptz not null,
  primary key (user_id, date, kind)
);

-- ============================================================ the money room
-- budget lines (what a month looks like), jars (goals + the emergency fund) and moves (what happened)
create table if not exists public.money_settings (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  payday     smallint not null default 27 check (payday between 1 and 28),
  weekly     numeric(8, 2) not null default 50,
  week_start smallint not null default 0 check (week_start between 0 and 6)
);

create table if not exists public.money_lines (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade,
  name       text not null,
  grp        text not null default 'other',
  amount     numeric(10, 2) not null default 0,
  every      smallint not null default 1 check (every between 1 and 12),
  sort       integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.money_jars (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade,
  name       text not null,
  kind       text not null default 'goal' check (kind in ('goal', 'emergency')),
  target     numeric(10, 2) not null default 0,
  due        date,
  reward     text,
  note       text,
  sort       integer not null default 0,
  done_at    date,
  created_at timestamptz not null default now()
);

create table if not exists public.money_moves (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade,
  date       date not null,
  kind       text not null check (kind in ('casual', 'income', 'save', 'spend_jar', 'bill')),
  amount     numeric(10, 2) not null check (amount > 0),
  jar_id     uuid references public.money_jars (id) on delete cascade,
  line_id    uuid references public.money_lines (id) on delete set null,
  note       text,
  created_at timestamptz not null default now()
);
create index if not exists money_moves_user_date on public.money_moves (user_id, date);
alter table public.money_jars add column if not exists priority boolean not null default false;

-- Let the API reach these tables (needed when "Grant API access to new tables" is off).
grant select, insert, update, delete on
  public.daily_logs, public.strength_logs, public.checkins, public.settings, public.reward_claims, public.photos, public.schedule,
  public.money_settings, public.money_lines, public.money_jars, public.money_moves
  to authenticated;
grant all on
  public.daily_logs, public.strength_logs, public.checkins, public.settings, public.reward_claims, public.photos, public.schedule,
  public.money_settings, public.money_lines, public.money_jars, public.money_moves
  to service_role;

alter table public.daily_logs    enable row level security;
alter table public.strength_logs enable row level security;
alter table public.checkins      enable row level security;
alter table public.settings      enable row level security;
alter table public.reward_claims enable row level security;
alter table public.photos        enable row level security;
alter table public.schedule      enable row level security;
alter table public.money_settings enable row level security;
alter table public.money_lines    enable row level security;
alter table public.money_jars     enable row level security;
alter table public.money_moves    enable row level security;

do $$
declare t text;
begin
  foreach t in array array['daily_logs', 'strength_logs', 'checkins', 'settings', 'reward_claims', 'photos', 'schedule',
                         'money_settings', 'money_lines', 'money_jars', 'money_moves'] loop
    execute format('drop policy if exists "own rows" on public.%I', t);
    execute format(
      'create policy "own rows" on public.%I for all to authenticated
         using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
  end loop;
end $$;

-- private storage bucket: each user can only touch files under their own folder (<user id>/...)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('r42k', 'r42k', false, 10485760, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

drop policy if exists "r42k own read" on storage.objects;
drop policy if exists "r42k own write" on storage.objects;
drop policy if exists "r42k own delete" on storage.objects;
create policy "r42k own read" on storage.objects for select to authenticated
  using (bucket_id = 'r42k' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "r42k own write" on storage.objects for insert to authenticated
  with check (bucket_id = 'r42k' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "r42k own delete" on storage.objects for delete to authenticated
  using (bucket_id = 'r42k' and (storage.foldername(name))[1] = (select auth.uid())::text);
