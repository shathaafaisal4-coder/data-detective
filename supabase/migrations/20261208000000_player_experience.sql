-- ============================================================================
-- DATA DETECTIVE — player identity, progress, achievements, global leaderboard
-- Migration 20261208000000 · Postgres 15+ (Supabase)
--
-- Security model
--   * Row Level Security is enabled on every table, with NO policies for the
--     browser roles: anon / authenticated cannot read or write any table directly.
--   * All table privileges are revoked from anon / authenticated / public.
--   * The browser can only call the functions below. Writing functions are
--     SECURITY DEFINER, take the player id from the session (auth.uid()), never
--     from a parameter, validate everything, and use an empty search_path.
--   * Rank is never stored: it is computed on every read.
--
-- Scoring (approved 2026-12-08)
--   per case file (0..9): 100 points the first time it is completed
--                       + its best Investigation Score (0..100), best not last
--   maximum 2000. Badges give no points.
--   Ranking: points desc, completed case files desc, time the total was reached asc.
-- ============================================================================

-- ---------------------------------------------------------------- tables ----
create table public.players (
  id                uuid primary key references auth.users (id) on delete cascade,
  nickname          text not null,
  nickname_key      text not null,
  created_at        timestamptz not null default now(),
  last_active_at    timestamptz not null default now(),
  renamed_at        timestamptz,
  points            integer  not null default 0 check (points between 0 and 2000),
  cases_done        smallint not null default 0 check (cases_done between 0 and 10),
  points_reached_at timestamptz,
  last_complete_at  timestamptz,
  constraint players_nickname_len check (char_length(nickname) between 3 and 20),
  constraint players_nickname_key_unique unique (nickname_key)
);
comment on table public.players is 'One row per guest detective. points/cases_done are maintained only by record_case_complete().';

create index players_board_idx on public.players (points desc, cases_done desc, points_reached_at asc) where cases_done > 0;

create table public.case_progress (
  player_id           uuid     not null references public.players (id) on delete cascade,
  case_index          smallint not null check (case_index between 0 and 9),
  started_at          timestamptz not null default now(),
  last_started_at     timestamptz not null default now(),
  first_completed_at  timestamptz,
  last_completed_at   timestamptz,
  best_quality        smallint check (best_quality between 0 and 100),
  completions         integer  not null default 0 check (completions >= 0),
  last_complete_event uuid,
  primary key (player_id, case_index),
  constraint case_progress_completed_consistent check ((completions = 0) = (first_completed_at is null))
);
comment on table public.case_progress is 'One row per player per case file (0..9). Duplicate completions are impossible by the primary key.';

create table public.player_badges (
  player_id uuid not null references public.players (id) on delete cascade,
  badge_id  text not null check (badge_id in ('sharp','hunter','pattern','investigator','agent','specialist','master','eye','pat','det','fast','conn')),
  earned_at timestamptz not null default now(),
  primary key (player_id, badge_id)
);

-- ------------------------------------------------------- lock everything ----
alter table public.players       enable row level security;
alter table public.case_progress enable row level security;
alter table public.player_badges enable row level security;
-- no policies on purpose: the browser roles get no direct row access at all
revoke all on table public.players, public.case_progress, public.player_badges from public, anon, authenticated;

-- ------------------------------------------------------ nickname helpers ----
-- Must stay identical to js/player/rules.js (tested with shared vectors).
create or replace function public.dd_nick_clean(raw text) returns text
language sql immutable set search_path = '' as $$
  select btrim(regexp_replace(normalize(coalesce(raw, ''), NFKC), '\s+', ' ', 'g'))
$$;

create or replace function public.dd_nick_key(cleaned text) returns text
language sql immutable set search_path = '' as $$
  select regexp_replace(
           translate(
             regexp_replace(lower(cleaned), '[ً-ٰٟـ]', '', 'g'),
             E'آأإٱىیةک٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹',
             E'ااااييهك' || '01234567890123456789'),
           '[ _.-]', '_', 'g')
$$;

-- returns null when valid, else the reason code (same codes and order as rules.js)
create or replace function public.dd_nick_problem(cleaned text) returns text
language plpgsql immutable set search_path = '' as $$
declare
  k text;
  reserved text[] := array['admin','administrator','moderator','support','system','official','staff',
    'datadetective','shatha','shathafaisal','shathaalhujaili','alhujaili','shathafaisalalhujaili',
    U&'\0634\0630\064A', U&'\0634\0630\0627', U&'\0627\0644\062D\062C\064A\0644\064A',
    U&'\0634\0630\064A\0627\0644\062D\062C\064A\0644\064A', U&'\0634\0630\064A\0641\064A\0635\0644',
    U&'\0627\062F\0645\0646', U&'\0645\0634\0631\0641', U&'\0627\0644\0627\062F\0627\0631\0647',
    U&'\0627\0644\062F\0639\0645', U&'\0627\0644\062F\0639\0645\0627\0644\0641\0646\064A',
    U&'\0645\062D\0642\0642\0627\0644\0628\064A\0627\0646\0627\062A', U&'\0645\0633\0624\0648\0644'];
begin
  if cleaned is null or cleaned = '' then return 'empty'; end if;
  if char_length(cleaned) > 20 then return 'long'; end if;
  if cleaned !~ '^[A-Za-zء-غف-يٱ-ۓ0-9٠-٩۰-۹ً-ٰٟـ _.-]+$' then return 'chars'; end if;
  if cleaned !~ '[A-Za-zء-غف-يٱ-ۓ]' then return 'letter'; end if;
  if cleaned ~ '^[ _.-]' or cleaned ~ '[ _.-]$' or cleaned ~ '[ _.-]{2}' then return 'sep'; end if;
  k := public.dd_nick_key(cleaned);
  if char_length(cleaned) < 3 or char_length(k) < 3 then return 'short'; end if;
  if regexp_replace(k, '[_0-9]', '', 'g') = any (reserved) then return 'reserved'; end if;
  return null;
end $$;

-- ------------------------------------------------------- level helpers ------
-- prerequisites of a case file, identical to the game's isL() chain
create or replace function public.dd_prereq(c smallint) returns smallint[]
language sql immutable set search_path = '' as $$
  select case when c = 0 then '{}'::smallint[]
              when c = 1 then '{0}'::smallint[]
              when c = 2 then '{1}'::smallint[]
              when c = 3 then '{0,1,2}'::smallint[]
              else array[(c - 1)::smallint] end
$$;

-- with the unlock chain enforced on the server, levels follow from cases_done
create or replace function public.dd_levels_done(cases_done smallint) returns smallint
language sql immutable set search_path = '' as $$
  select case when cases_done >= 3 then (cases_done - 2)::smallint else 0::smallint end
$$;
create or replace function public.dd_highest_level(cases_done smallint) returns smallint
language sql immutable set search_path = '' as $$
  select case when cases_done = 0 then null when cases_done <= 3 then 1::smallint else (cases_done - 2)::smallint end
$$;
create or replace function public.dd_current_level(cases_done smallint) returns smallint
language sql immutable set search_path = '' as $$
  select case when cases_done < 3 then 1::smallint when cases_done >= 10 then 8::smallint else (cases_done - 1)::smallint end
$$;

-- internal: the caller's id, or an error
create or replace function public.dd_me() returns uuid
language plpgsql stable set search_path = '' as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'dd:not_signed_in' using errcode = '28000'; end if;
  return uid;
end $$;

-- internal: caller must have a player row
create or replace function public.dd_player() returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare uid uuid := public.dd_me();
begin
  if not exists (select 1 from public.players where id = uid) then
    raise exception 'dd:not_registered' using errcode = 'P0001';
  end if;
  return uid;
end $$;

-- ===================================================== public functions =====

-- Is a nickname valid and free? Also offers free alternatives.
create or replace function public.check_nickname(p_nickname text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v text := public.dd_nick_clean(p_nickname);
  prob text := public.dd_nick_problem(v);
  k text; base text; cand text; sugg text[] := '{}'; i int := 0;
  suffixes text[] := array['_7','_data','.2','_x','_01','_99','.3','_42'];
begin
  if prob is not null then return jsonb_build_object('ok', false, 'reason', prob); end if;
  k := public.dd_nick_key(v);
  if not exists (select 1 from public.players where nickname_key = k and id is distinct from auth.uid()) then
    return jsonb_build_object('ok', true, 'nickname', v);
  end if;
  base := left(v, 16);
  foreach cand in array suffixes loop
    cand := base || cand;
    if public.dd_nick_problem(cand) is null
       and not exists (select 1 from public.players where nickname_key = public.dd_nick_key(cand)) then
      sugg := sugg || cand; i := i + 1;
    end if;
    exit when i >= 3;
  end loop;
  return jsonb_build_object('ok', false, 'reason', 'taken', 'suggestions', to_jsonb(sugg));
end $$;

-- Create the caller's detective file.
create or replace function public.register_player(p_nickname text)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare uid uuid := public.dd_me(); v text := public.dd_nick_clean(p_nickname); prob text;
begin
  prob := public.dd_nick_problem(v);
  if prob is not null then raise exception 'dd:nickname_%', prob using errcode = 'P0001'; end if;
  if exists (select 1 from public.players where id = uid) then
    raise exception 'dd:already_registered' using errcode = 'P0001';
  end if;
  begin
    insert into public.players (id, nickname, nickname_key) values (uid, v, public.dd_nick_key(v));
  exception when unique_violation then
    raise exception 'dd:nickname_taken' using errcode = 'P0001';
  end;
  return public.get_my_profile();
end $$;

-- Change nickname (at most once every 24 hours).
create or replace function public.rename_player(p_nickname text)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare uid uuid := public.dd_player(); v text := public.dd_nick_clean(p_nickname); prob text; last timestamptz;
begin
  prob := public.dd_nick_problem(v);
  if prob is not null then raise exception 'dd:nickname_%', prob using errcode = 'P0001'; end if;
  select renamed_at into last from public.players where id = uid for update;
  if last is not null and last > now() - interval '24 hours' then
    raise exception 'dd:rename_too_soon' using errcode = 'P0001';
  end if;
  begin
    update public.players set nickname = v, nickname_key = public.dd_nick_key(v), renamed_at = now(), last_active_at = now()
     where id = uid;
  exception when unique_violation then
    raise exception 'dd:nickname_taken' using errcode = 'P0001';
  end;
  return public.get_my_profile();
end $$;

-- A case file was opened (only for activity / current level; never gives points).
create or replace function public.record_case_start(p_case integer)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare uid uuid := public.dd_player(); c smallint;
begin
  if p_case is null or p_case < 0 or p_case > 9 then raise exception 'dd:bad_case' using errcode = '22023'; end if;
  c := p_case::smallint;
  if exists (select 1 from unnest(public.dd_prereq(c)) p
             where not exists (select 1 from public.case_progress cp where cp.player_id = uid and cp.case_index = p and cp.completions > 0)) then
    return jsonb_build_object('ok', false, 'reason', 'locked');
  end if;
  insert into public.case_progress as cp (player_id, case_index) values (uid, c)
  on conflict (player_id, case_index) do update set last_started_at = now();
  update public.players set last_active_at = now() where id = uid;
  return jsonb_build_object('ok', true);
end $$;

-- A case file was solved. p_quality = Investigation Score 0..100 (null if none).
-- p_event = client event id; resending the same event changes nothing (idempotent).
create or replace function public.record_case_complete(p_case integer, p_quality integer, p_event uuid)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  uid uuid := public.dd_player(); c smallint; pl public.players%rowtype; cpr public.case_progress%rowtype;
  had boolean; is_first boolean; new_points integer; new_done smallint; best_now smallint;
begin
  if p_case is null or p_case < 0 or p_case > 9 then raise exception 'dd:bad_case' using errcode = '22023'; end if;
  if p_quality is not null and (p_quality < 0 or p_quality > 100) then raise exception 'dd:bad_quality' using errcode = '22023'; end if;
  if p_event is null then raise exception 'dd:bad_event' using errcode = '22023'; end if;
  c := p_case::smallint;
  select * into pl from public.players where id = uid for update;   -- serialises this player's writes

  -- same event delivered twice → report the current state, change nothing
  select * into cpr from public.case_progress where player_id = uid and case_index = c;
  had := found;
  if had and cpr.last_complete_event = p_event then
    return jsonb_build_object('ok', true, 'duplicate', true, 'points', pl.points, 'cases_done', pl.cases_done, 'best_quality', cpr.best_quality, 'first', false, 'gained', 0);
  end if;

  -- the game's unlock order, checked against what the server has recorded
  if exists (select 1 from unnest(public.dd_prereq(c)) p
             where not exists (select 1 from public.case_progress cp where cp.player_id = uid and cp.case_index = p and cp.completions > 0)) then
    return jsonb_build_object('ok', false, 'reason', 'locked');
  end if;

  -- at most one completion every 20 seconds per player
  if pl.last_complete_at is not null and pl.last_complete_at > now() - interval '20 seconds' then
    return jsonb_build_object('ok', false, 'reason', 'rate_limited', 'retry_after', 20);
  end if;

  is_first := not had or cpr.completions = 0;
  insert into public.case_progress as cp (player_id, case_index, first_completed_at, last_completed_at, best_quality, completions, last_complete_event)
  values (uid, c, now(), now(), p_quality::smallint, 1, p_event)
  on conflict (player_id, case_index) do update set
    first_completed_at  = coalesce(cp.first_completed_at, now()),
    last_completed_at   = now(),
    best_quality        = greatest(cp.best_quality, excluded.best_quality),   -- greatest() ignores nulls
    completions         = cp.completions + 1,
    last_complete_event = p_event;

  select coalesce(sum(100 + coalesce(best_quality, 0)), 0)::integer, count(*)::smallint
    into new_points, new_done
    from public.case_progress where player_id = uid and completions > 0;

  update public.players set
    points            = new_points,
    cases_done        = new_done,
    points_reached_at = case when new_points <> pl.points or new_done <> pl.cases_done then now() else pl.points_reached_at end,
    last_complete_at  = now(),
    last_active_at    = now()
  where id = uid;

  select best_quality into best_now from public.case_progress where player_id = uid and case_index = c;
  return jsonb_build_object('ok', true, 'duplicate', false, 'first', is_first, 'points', new_points, 'cases_done', new_done,
                            'best_quality', best_now, 'gained', new_points - pl.points);
end $$;

-- Record badges the game awarded. Each badge needs its related case completed on the server.
-- Returns the ids that are now on the server; ids whose requirement is not met yet are ignored.
create or replace function public.record_badges(p_badges text[])
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare uid uuid := public.dd_player(); b text; ok boolean; n smallint;
  done smallint[];
begin
  if p_badges is null or cardinality(p_badges) > 12 then raise exception 'dd:bad_badges' using errcode = '22023'; end if;
  select coalesce(array_agg(case_index), '{}') into done from public.case_progress where player_id = uid and completions > 0;
  n := cardinality(done);
  foreach b in array p_badges loop
    ok := case b
      when 'eye' then 0 = any (done)          when 'conn' then 0 = any (done)
      when 'pat' then 0 = any (done) or 1 = any (done)
      when 'sharp' then 3 = any (done)        when 'hunter' then 4 = any (done)
      when 'pattern' then 5 = any (done)      when 'investigator' then 6 = any (done)
      when 'agent' then 7 = any (done)        when 'specialist' then 8 = any (done)
      when 'master' then 9 = any (done)
      when 'det' then n >= 2                  when 'fast' then n >= 1
      else false end;
    if ok then
      insert into public.player_badges (player_id, badge_id) values (uid, b) on conflict do nothing;
    end if;
  end loop;
  return jsonb_build_object('ok', true, 'badges',
    (select coalesce(jsonb_agg(badge_id order by earned_at), '[]') from public.player_badges where player_id = uid));
end $$;

-- ------------------------------------------------------------- reads -------
-- Global leaderboard. Rank is computed over ALL eligible players before the
-- search filter, so a searched player shows their true global rank.
create or replace function public.get_leaderboard(p_limit integer default 25, p_offset integer default 0, p_search text default null)
returns table (rank bigint, nickname text, points integer, cases_done smallint, levels_done smallint,
               highest_level smallint, badges integer, is_me boolean, total bigint)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
declare lim int := least(greatest(coalesce(p_limit, 25), 1), 50); off int := greatest(coalesce(p_offset, 0), 0);
        q text := nullif(public.dd_nick_key(public.dd_nick_clean(left(coalesce(p_search, ''), 40))), '');
begin
  return query
  with ranked as (
    select p.id, p.nickname, p.nickname_key, p.points, p.cases_done,
           rank() over (order by p.points desc, p.cases_done desc, p.points_reached_at asc) as rk
      from public.players p where p.cases_done > 0
  ), filtered as (
    select * from ranked r
     where q is null or strpos(r.nickname_key, q) > 0
  )
  select f.rk, f.nickname, f.points, f.cases_done, public.dd_levels_done(f.cases_done), public.dd_highest_level(f.cases_done),
         (select count(*)::int from public.player_badges b where b.player_id = f.id),
         coalesce(f.id = auth.uid(), false), count(*) over ()
    from filtered f
   order by f.rk, f.nickname_key
   limit lim offset off;
end $$;

-- The caller's own leaderboard position (null rank when not eligible yet).
create or replace function public.get_my_standing()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare uid uuid := public.dd_player(); r jsonb;
begin
  with ranked as (
    select p.id, rank() over (order by p.points desc, p.cases_done desc, p.points_reached_at asc) as rk
      from public.players p where p.cases_done > 0)
  select jsonb_build_object('rank', (select rk from ranked where id = uid), 'total', (select count(*) from ranked)) into r;
  return r;
end $$;

-- The caller's full profile (private view: own data only).
create or replace function public.get_my_profile()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare uid uuid := public.dd_player(); p public.players%rowtype; st jsonb;
begin
  select * into p from public.players where id = uid;
  st := public.get_my_standing();
  return jsonb_build_object(
    'nickname', p.nickname, 'points', p.points, 'max_points', 2000, 'cases_done', p.cases_done,
    'levels_done', public.dd_levels_done(p.cases_done), 'highest_level', public.dd_highest_level(p.cases_done),
    'current_level', public.dd_current_level(p.cases_done),
    'rank', st->'rank', 'total', st->'total',
    'created_at', p.created_at, 'last_active_at', p.last_active_at, 'renamed_at', p.renamed_at,
    'cases', (select coalesce(jsonb_agg(jsonb_build_object('case', case_index, 'completed', completions > 0,
                     'best_quality', best_quality, 'completions', completions, 'first_completed_at', first_completed_at) order by case_index), '[]')
                from public.case_progress where player_id = uid),
    'badges', (select coalesce(jsonb_agg(badge_id order by earned_at), '[]') from public.player_badges where player_id = uid));
end $$;

-- Public profile by nickname: only public figures, no ids, activity as a date only.
create or replace function public.get_public_profile(p_nickname text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare k text := public.dd_nick_key(public.dd_nick_clean(left(coalesce(p_nickname, ''), 40))); p public.players%rowtype; rk bigint; tot bigint;
begin
  select * into p from public.players where nickname_key = k;
  if not found then return null; end if;
  with ranked as (
    select id, rank() over (order by points desc, cases_done desc, points_reached_at asc) as r
      from public.players where cases_done > 0)
  select (select r from ranked where id = p.id), (select count(*) from ranked) into rk, tot;
  return jsonb_build_object(
    'nickname', p.nickname, 'points', p.points, 'max_points', 2000, 'cases_done', p.cases_done,
    'levels_done', public.dd_levels_done(p.cases_done), 'highest_level', public.dd_highest_level(p.cases_done),
    'current_level', public.dd_current_level(p.cases_done), 'rank', rk, 'total', tot,
    'last_active', to_char(p.last_active_at at time zone 'UTC', 'YYYY-MM-DD'),
    'is_me', coalesce(p.id = auth.uid(), false),
    'cases', (select coalesce(jsonb_agg(jsonb_build_object('case', case_index, 'best_quality', best_quality) order by case_index), '[]')
                from public.case_progress where player_id = p.id and completions > 0),
    'badges', (select coalesce(jsonb_agg(badge_id order by earned_at), '[]') from public.player_badges where player_id = p.id));
end $$;

-- Delete the caller's nickname, progress and badges (cascade). The anonymous login
-- itself holds no personal data; the project owner can remove leftover anonymous
-- users from Authentication → Users.
create or replace function public.delete_my_data()
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare uid uuid := public.dd_me();
begin
  delete from public.players where id = uid;   -- cascades to case_progress and player_badges
  return jsonb_build_object('ok', true);
end $$;

-- ---------------------------------------------------------- privileges -----
revoke all on all functions in schema public from public, anon, authenticated;
-- helpers stay internal (only callable by the functions above, which run as owner)
grant execute on function public.check_nickname(text)                     to anon, authenticated;
grant execute on function public.get_leaderboard(integer, integer, text)  to anon, authenticated;
grant execute on function public.get_public_profile(text)                 to anon, authenticated;
grant execute on function public.register_player(text)                    to authenticated;
grant execute on function public.rename_player(text)                      to authenticated;
grant execute on function public.record_case_start(integer)               to authenticated;
grant execute on function public.record_case_complete(integer, integer, uuid) to authenticated;
grant execute on function public.record_badges(text[])                    to authenticated;
grant execute on function public.get_my_standing()                        to authenticated;
grant execute on function public.get_my_profile()                         to authenticated;
grant execute on function public.delete_my_data()                         to authenticated;
