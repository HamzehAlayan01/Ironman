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

-- ============================================================ the reading room
create table if not exists public.read_settings (
  user_id      uuid primary key references auth.users (id) on delete cascade,
  podcast_goal smallint not null default 1 check (podcast_goal between 0 and 20),
  podcast_per  text not null default 'week' check (podcast_per in ('week', 'month')),
  year_books   smallint not null default 60 check (year_books between 0 and 500)
);

create table if not exists public.read_books (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade,
  title      text not null,
  author     text,
  pages      integer not null default 300 check (pages > 0),   -- minutes for audiobooks
  cover      text,
  isbn       text,
  kind       text not null default 'week' check (kind in ('week', 'long', 'audio')),
  status     text not null default 'queue' check (status in ('queue', 'reading', 'done', 'dropped')),
  current    integer not null default 0,
  started    date,
  target     date,
  finished   date,
  takeaway   text,
  change     text,
  sort       integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.read_sessions (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade,
  book_id    uuid not null references public.read_books (id) on delete cascade,
  date       date not null,
  pages      integer not null default 0,
  minutes    integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists read_sessions_user_date on public.read_sessions (user_id, date);

create table if not exists public.read_highlights (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  book_id     uuid references public.read_books (id) on delete set null,
  kind        text not null default 'highlight' check (kind in ('highlight', 'quote', 'note', 'thought')),
  text        text not null,
  page        integer,
  thought     text,
  to_42k      boolean not null default false,
  interval    smallint not null default 1,
  next_review date not null default current_date,
  created_at  timestamptz not null default now()
);

create table if not exists public.read_episodes (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade,
  show       text,
  title      text not null,
  cover      text,
  url        text,
  minutes    integer,
  status     text not null default 'queue' check (status in ('queue', 'done')),
  done_on    date,
  for_run    boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.read_episodes add column if not exists current integer not null default 0;
alter table public.read_episodes add column if not exists started date;
alter table public.read_episodes add column if not exists target  date;
alter table public.read_episodes add column if not exists today_on date;
alter table public.read_episodes add column if not exists today_min integer not null default 0;
alter table public.read_episodes add column if not exists pick_week date;  -- he picks the week's podcast himself (1 Jan 2027): the Saturday (or month 1st) it was picked for

-- Spotify link for the reading room: two playlists act as the podcast queue and the audiobook list.
-- Tokens are only read server-side; RLS keeps them to their owner.
create table if not exists public.spotify_links (
  user_id                 uuid primary key references auth.users (id) on delete cascade,
  access_token            text,
  refresh_token           text,
  expires_at              timestamptz,
  display_name            text,
  podcast_playlist        text,
  podcast_playlist_name   text,
  audiobook_playlist      text,   -- a playlist id, or 'library' for saved audiobooks
  audiobook_playlist_name text,
  synced_at               timestamptz,
  sync_note               text
);
alter table public.read_episodes add column if not exists spotify_id text;
alter table public.read_episodes add column if not exists position integer;
create unique index if not exists read_episodes_spotify on public.read_episodes (user_id, spotify_id);
-- the 2027 reading list (29 Dec): a plan item per book, linked to read_books once started
create table if not exists public.read_plan (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade,
  year       smallint not null default 2027,
  month      smallint not null default 0 check (month between 0 and 12),
  slot       text not null default 'short' check (slot in ('long', 'short', 'bonus')),
  title      text not null,
  author     text,
  pages      integer not null default 300 check (pages > 0),
  book_id    uuid references public.read_books (id) on delete set null,
  sort       integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists read_plan_user_year on public.read_plan (user_id, year);
-- milestones' real-life treats he has had (29 Dec)
alter table public.read_settings add column if not exists treats text[] not null default '{}';
-- every book read = one book at the Amman book fair in October; this counts the ones bought (29 Dec)
alter table public.read_settings add column if not exists fair_bought smallint not null default 0;

alter table public.read_books add column if not exists spotify_id text;
create unique index if not exists read_books_spotify on public.read_books (user_id, spotify_id);

-- Let the API reach these tables (needed when "Grant API access to new tables" is off).
-- Saturday check-in answers (calorie steps + the week's focus), 6 Dec
alter table public.settings add column if not exists reviews jsonb not null default '[]'::jsonb;
-- "the line." (31 Dec): days it slipped; every other day from 1 Jan 2027 counts as clean (src/lib/line.ts)
alter table public.settings add column if not exists slips date[] not null default '{}';
alter table public.settings add column if not exists sits jsonb not null default '{}'::jsonb;  -- "the sit.": meditation minutes per day (31 Dec)

-- ---------------------------------------------------------------- the cello room (14 Dec): the Greenberg path
create table if not exists public.cello_lectures (
  user_id    uuid not null references auth.users (id) on delete cascade default auth.uid(),
  lecture_id text not null,
  heard_on   date,
  source     text not null default 'hand' check (source in ('hand', 'spotify')),
  note       text,
  quiz_best  smallint,
  quiz_total smallint,
  quiz_on    date,
  pre_score  smallint,
  pre_total  smallint,
  pre_on     date,
  pre_picks  jsonb,
  primary key (user_id, lecture_id)
);
-- pre-quiz (guess before listening; first attempt only), added 14 Dec
alter table public.cello_lectures add column if not exists pre_score smallint;
alter table public.cello_lectures add column if not exists pre_total smallint;
alter table public.cello_lectures add column if not exists pre_on    date;
alter table public.cello_lectures add column if not exists pre_picks jsonb;
create table if not exists public.cello_cards (
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  card_id text not null,
  due     date not null,
  ivl     integer not null default 0,
  ease    real not null default 2.5,
  reps    integer not null default 0,
  lapses  integer not null default 0,
  first_on date not null default current_date,
  last_on date not null default current_date,
  primary key (user_id, card_id)
);
create table if not exists public.cello_mycards (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade default auth.uid(),
  lecture_id text,
  front      text not null,
  back       text not null,
  created_at timestamptz not null default now()
);
create table if not exists public.cello_stamps (
  id        uuid primary key default gen_random_uuid(),
  user_id   uuid not null references auth.users (id) on delete cascade default auth.uid(),
  piece_id  text,
  title     text not null,
  by        text,
  recording text,
  note      text,
  stars     smallint check (stars between 1 and 5),
  heard_on  date not null default current_date
);
create table if not exists public.cello_compares (
  id      uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  piece   text not null,
  a       text not null,
  b       text not null,
  c       text,
  pick    text,
  why     text,
  on_date date not null default current_date
);
create table if not exists public.cello_tellings (
  id       uuid primary key default gen_random_uuid(),
  user_id  uuid not null references auth.users (id) on delete cascade default auth.uid(),
  story_id text not null,
  path     text not null,
  seconds  smallint,
  on_date  date not null default current_date
);
create table if not exists public.cello_maps (
  id      uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  form_id text not null,
  piece   text not null,
  marks   jsonb not null default '[]'::jsonb,
  total   integer not null default 0,
  on_date date not null default current_date
);
create table if not exists public.cello_ear (
  id      uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  drill   text not null,
  level   smallint not null default 1,
  "right" smallint not null default 0,
  total   smallint not null default 0,
  on_date date not null default current_date
);

-- ============================================================ the 2027 room (22 Dec 2026)
create table if not exists public.y27_goals (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade,
  title      text not null check (char_length(title) between 1 and 120),
  area       text not null default 'body' check (area in ('body', 'work', 'money', 'mind', 'people', 'inner', 'travel')),
  why        text,
  due        date,
  status     text not null default 'active' check (status in ('active', 'done', 'dropped')),
  source     text,                       -- another room feeds progress: 42k.race, 42k.weight, read.books, cello.lectures, money.jar:<id>
  target     numeric,                    -- a manual counter: value / target
  value      numeric not null default 0,
  unit       text,
  sort       integer not null default 0,
  done_on    date,
  created_at timestamptz not null default now()
);
create table if not exists public.y27_milestones (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade,
  goal_id    uuid not null references public.y27_goals (id) on delete cascade,
  title      text not null check (char_length(title) between 1 and 120),
  due        date,
  done_on    date,
  sort       integer not null default 0,
  created_at timestamptz not null default now()
);
alter table public.y27_goals add column if not exists avoid text;  -- "if I don't": the future to avoid (Future Authoring, 22 Dec)
alter table public.y27_goals add column if not exists tier smallint check (tier between 1 and 3);  -- priority (31 Dec): 1 first · 2 steady · 3 when there's room; null = guessed
alter table public.y27_goals add column if not exists side boolean not null default false;  -- side quests (2 Jan 2027): no pace, no priority, no review score
create index if not exists y27_milestones_goal on public.y27_milestones (user_id, goal_id);
create table if not exists public.y27_reviews (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade,
  week       date not null,              -- the Saturday that starts the week (Sat → Fri, like 42k)
  answers    jsonb not null default '{}'::jsonb,
  scores     jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (user_id, week)
);

grant select, insert, update, delete on
  public.daily_logs, public.strength_logs, public.checkins, public.settings, public.reward_claims, public.photos, public.schedule,
  public.money_settings, public.money_lines, public.money_jars, public.money_moves,
  public.read_settings, public.read_books, public.read_sessions, public.read_highlights, public.read_episodes, public.read_plan,
  public.spotify_links,
  public.cello_lectures, public.cello_cards, public.cello_mycards, public.cello_stamps, public.cello_compares, public.cello_tellings, public.cello_maps, public.cello_ear,
  public.y27_goals, public.y27_milestones, public.y27_reviews
  to authenticated;
grant all on
  public.daily_logs, public.strength_logs, public.checkins, public.settings, public.reward_claims, public.photos, public.schedule,
  public.money_settings, public.money_lines, public.money_jars, public.money_moves,
  public.read_settings, public.read_books, public.read_sessions, public.read_highlights, public.read_episodes, public.read_plan,
  public.spotify_links,
  public.cello_lectures, public.cello_cards, public.cello_mycards, public.cello_stamps, public.cello_compares, public.cello_tellings, public.cello_maps, public.cello_ear,
  public.y27_goals, public.y27_milestones, public.y27_reviews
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
alter table public.read_settings   enable row level security;
alter table public.read_books      enable row level security;
alter table public.read_sessions   enable row level security;
alter table public.read_highlights enable row level security;
alter table public.read_episodes   enable row level security;
alter table public.read_plan       enable row level security;
alter table public.cello_lectures enable row level security;
alter table public.cello_cards enable row level security;
alter table public.cello_mycards enable row level security;
alter table public.cello_stamps enable row level security;
alter table public.cello_compares enable row level security;
alter table public.cello_tellings enable row level security;
alter table public.cello_maps enable row level security;
alter table public.cello_ear enable row level security;
alter table public.spotify_links   enable row level security;
alter table public.y27_goals      enable row level security;
alter table public.y27_milestones enable row level security;
alter table public.y27_reviews    enable row level security;

do $$
declare t text;
begin
  foreach t in array array['daily_logs', 'strength_logs', 'checkins', 'settings', 'reward_claims', 'photos', 'schedule',
                         'money_settings', 'money_lines', 'money_jars', 'money_moves',
                         'read_settings', 'read_books', 'read_sessions', 'read_highlights', 'read_episodes', 'read_plan',
                         'spotify_links',
                         'cello_lectures', 'cello_cards', 'cello_mycards', 'cello_stamps', 'cello_compares', 'cello_tellings',
                         'cello_maps', 'cello_ear', 'y27_goals', 'y27_milestones', 'y27_reviews'] loop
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
-- the cello room's 60-second story recordings live here too (14 Dec)
update storage.buckets set allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'audio/webm', 'audio/mp4', 'audio/ogg', 'audio/mpeg']
where id = 'r42k';

drop policy if exists "r42k own read" on storage.objects;
drop policy if exists "r42k own write" on storage.objects;
drop policy if exists "r42k own delete" on storage.objects;
create policy "r42k own read" on storage.objects for select to authenticated
  using (bucket_id = 'r42k' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "r42k own write" on storage.objects for insert to authenticated
  with check (bucket_id = 'r42k' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "r42k own delete" on storage.objects for delete to authenticated
  using (bucket_id = 'r42k' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- ── Secret Santa: removed 16 Dec 2026 (his ask). Drops its tables if they were created.
drop table if exists public.santa_sessions;
drop table if exists public.santa_tries;
drop table if exists public.santa;

-- ---------------------------------------------------------------- the life room (29 Dec): a moment a day + story workshop
create table if not exists public.life_entries (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references auth.users (id) on delete cascade default auth.uid(),
  date           date not null,
  title          text,
  body           text,
  time           text,
  place          text,
  people         text[] not null default '{}',
  people_private boolean not null default false,
  emotions       text[] not null default '{}',
  senses         text,
  tags           text[] not null default '{}',
  status         text not null default 'none' check (status in ('none', 'seed', 'progress', 'ready', 'told')),
  retell         text,
  coach          jsonb not null default '{}'::jsonb,
  beats          jsonb not null default '{}'::jsonb,
  story          text,
  spoken         text,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
-- every saved version of a story (restore = a new current text; nothing is ever overwritten without a copy)
create table if not exists public.life_versions (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade default auth.uid(),
  entry_id   uuid not null references public.life_entries (id) on delete cascade,
  label      text,
  story      text,
  spoken     text,
  beats      jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists life_versions_entry on public.life_versions (entry_id, created_at);
-- rehearsals: time, an optional recording in the private bucket, a kind self-review
create table if not exists public.life_tellings (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade default auth.uid(),
  entry_id   uuid not null references public.life_entries (id) on delete cascade,
  date       date not null default current_date,
  seconds    integer check (seconds between 0 and 7200),
  audio      text,
  review     jsonb not null default '{}'::jsonb,
  note       text,
  created_at timestamptz not null default now()
);
create index if not exists life_tellings_entry on public.life_tellings (entry_id, created_at);
-- the Saturday look-back: the moment he picked from the week + a line
create table if not exists public.life_weeks (
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  week    date not null,
  pick    uuid references public.life_entries (id) on delete set null,
  note    text,
  primary key (user_id, week)
);
grant select, insert, update, delete on public.life_entries, public.life_versions, public.life_tellings, public.life_weeks to authenticated;
grant all on public.life_entries, public.life_versions, public.life_tellings, public.life_weeks to service_role;
alter table public.life_entries  enable row level security;
alter table public.life_versions enable row level security;
alter table public.life_tellings enable row level security;
alter table public.life_weeks    enable row level security;
do $$
declare t text;
begin
  foreach t in array array['life_entries', 'life_versions', 'life_tellings', 'life_weeks'] loop
    execute format('drop policy if exists "own rows" on public.%I', t);
    execute format(
      'create policy "own rows" on public.%I for all to authenticated
         using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
  end loop;
end $$;

-- stories from any time (29 Dec): old memories that don't belong to the day they're written. One "day" row per date
-- still (partial unique index), as many memories as he likes.
alter table public.life_entries add column if not exists kind text not null default 'day';
alter table public.life_entries add column if not exists happened text;
do $$ begin
  alter table public.life_entries add constraint life_entries_kind check (kind in ('day', 'memory'));
exception when duplicate_object then null; end $$;
alter table public.life_entries drop constraint if exists life_entries_user_id_date_key;
create unique index if not exists life_entries_one_day on public.life_entries (user_id, date) where kind = 'day';

-- ---------------------------------------------------------------- the read room: a notebook per book (30 Dec)
create table if not exists public.read_notebooks (
  user_id    uuid not null references auth.users (id) on delete cascade default auth.uid(),
  book_id    uuid not null references public.read_books (id) on delete cascade,
  mode       text not null default 'ideas' check (mode in ('ideas', 'story', 'life')),
  fields     jsonb not null default '{}'::jsonb,
  rating     smallint check (rating between 0 and 5),
  updated_at timestamptz not null default now(),
  primary key (user_id, book_id)
);
-- lessons he means to use (Tal3at, his own product…), brought back for review until they're his
create table if not exists public.read_takeaways (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade default auth.uid(),
  book_id     uuid not null references public.read_books (id) on delete cascade,
  text        text not null,
  use_for     text,
  status      text not null default 'idea' check (status in ('idea', 'trying', 'habit', 'dropped')),
  interval    smallint not null default 1,
  next_review date not null default current_date,
  created_at  timestamptz not null default now()
);
create index if not exists read_takeaways_book on public.read_takeaways (book_id, created_at);
grant select, insert, update, delete on public.read_notebooks, public.read_takeaways to authenticated;
grant all on public.read_notebooks, public.read_takeaways to service_role;
alter table public.read_notebooks enable row level security;
alter table public.read_takeaways enable row level security;
do $$
declare t text;
begin
  foreach t in array array['read_notebooks', 'read_takeaways'] loop
    execute format('drop policy if exists "own rows" on public.%I', t);
    execute format(
      'create policy "own rows" on public.%I for all to authenticated
         using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
  end loop;
end $$;

-- ---------------------------------------------------------------- home to-do lists (31 Dec): weekly + daily
-- todos: his edits of the auto items (key = "42k.steps"…, period null = always, a date = only that day/week —
-- a week is its Saturday) and his own items (key null; period null = repeats, a date = just that one).
create table if not exists public.todos (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade default auth.uid(),
  scope      text not null check (scope in ('day', 'week')),
  key        text,
  period     date,
  title      text check (title is null or char_length(title) between 1 and 120),
  target     numeric,
  hidden     boolean not null default false,
  sort       integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists todos_user on public.todos (user_id, scope, key);
create table if not exists public.todo_ticks (
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  scope   text not null check (scope in ('day', 'week')),
  period  date not null,
  item    text not null,
  done    boolean not null,
  primary key (user_id, scope, period, item)
);
grant select, insert, update, delete on public.todos, public.todo_ticks to authenticated;
grant all on public.todos, public.todo_ticks to service_role;
alter table public.todos enable row level security;
alter table public.todo_ticks enable row level security;
do $$
declare t text;
begin
  foreach t in array array['todos', 'todo_ticks'] loop
    execute format('drop policy if exists "own rows" on public.%I', t);
    execute format(
      'create policy "own rows" on public.%I for all to authenticated
         using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
  end loop;
end $$;

-- ---------------------------------------------------------------- cello: one bar a day (1 Jan 2027)
-- Bach Suite No. 1, one bar a day: a row per bar learned; known = "I already knew it" (counts toward the suite, not the run).
create table if not exists public.cello_bars (
  user_id    uuid not null references auth.users (id) on delete cascade default auth.uid(),
  piece      text not null check (piece in ('prelude','allemande','courante','sarabande','menuet1','menuet2','gigue')),
  bar        smallint not null check (bar between 1 and 64),
  learned_on date not null default current_date,
  known      boolean not null default false,
  primary key (user_id, piece, bar)
);
grant select, insert, update, delete on public.cello_bars to authenticated;
grant all on public.cello_bars to service_role;
alter table public.cello_bars enable row level security;
drop policy if exists "own rows" on public.cello_bars;
create policy "own rows" on public.cello_bars for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- ── life room pictures (2 Jan 2027): a snapshot (or a few) per day, looked back on by week, month and year.
--    Files in the private bucket under <user id>/life/photos/<date>/… (a full image ≤ 1600 px + a small thumb).
create table if not exists public.life_photos (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade default auth.uid(),
  date       date not null,
  path       text not null,
  thumb      text,
  caption    text,
  cover      boolean not null default false,   -- the day's picture (else the first one)
  created_at timestamptz not null default now()
);
create index if not exists life_photos_day on public.life_photos (user_id, date);
grant select, insert, update, delete on public.life_photos to authenticated;
grant all on public.life_photos to service_role;
alter table public.life_photos enable row level security;
drop policy if exists "own rows" on public.life_photos;
create policy "own rows" on public.life_photos for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
