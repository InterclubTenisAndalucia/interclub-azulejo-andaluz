-- Interclub Tenis Andalucía
-- Initial production schema: clubs submit reports; the organization publishes approved results.

create table public.clubs (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (length(trim(name)) between 2 and 120),
  municipality text not null check (length(trim(municipality)) between 2 and 100),
  province text not null check (length(trim(province)) between 2 and 80),
  short_code text not null unique check (short_code ~ '^[A-Z0-9]{2,5}$'),
  crest_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.seasons (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (length(trim(name)) between 2 and 80),
  starts_on date,
  ends_on date,
  is_current boolean not null default false,
  created_at timestamptz not null default now(),
  check (starts_on is null or ends_on is null or starts_on <= ends_on)
);

create unique index seasons_only_one_current on public.seasons (is_current) where is_current;

create table public.organizers (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  created_at timestamptz not null default now()
);

create table public.club_members (
  user_id uuid not null references auth.users(id) on delete cascade,
  club_id uuid not null references public.clubs(id) on delete cascade,
  role text not null default 'captain' check (role in ('captain','delegate')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  primary key (user_id, club_id)
);

create table public.fixtures (
  id uuid primary key default gen_random_uuid(),
  season_id uuid not null references public.seasons(id) on delete restrict,
  round_number integer not null check (round_number > 0),
  scheduled_on date,
  home_club_id uuid not null references public.clubs(id) on delete restrict,
  away_club_id uuid not null references public.clubs(id) on delete restrict,
  status text not null default 'scheduled' check (status in ('scheduled','submitted','validated','cancelled')),
  accepted_report_id uuid,
  submitted_at timestamptz,
  validated_by uuid references auth.users(id) on delete set null,
  validated_at timestamptz,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  check (home_club_id <> away_club_id)
);

create index fixtures_season_round on public.fixtures (season_id, round_number, scheduled_on);
create index fixtures_home_club on public.fixtures (home_club_id);
create index fixtures_away_club on public.fixtures (away_club_id);

create table public.fixture_reports (
  id uuid primary key default gen_random_uuid(),
  fixture_id uuid not null references public.fixtures(id) on delete cascade,
  reporting_club_id uuid not null references public.clubs(id) on delete restrict,
  submitted_by uuid not null references auth.users(id) on delete restrict,
  status text not null default 'pending' check (status in ('pending','approved','rejected','superseded')),
  -- Three objects: individual_1, individual_2, doubles. Each has homePlayers,
  -- awayPlayers and sets: [{"home":6,"away":4}, ...].
  games jsonb not null check (jsonb_typeof(games) = 'array' and jsonb_array_length(games) = 3),
  submitted_at timestamptz not null default now(),
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  review_note text,
  unique (fixture_id, reporting_club_id)
);

alter table public.fixtures
  add constraint fixtures_accepted_report_fk
  foreign key (accepted_report_id) references public.fixture_reports(id) on delete set null;

create index fixture_reports_pending on public.fixture_reports (status, submitted_at);

create function public.is_organizer()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.organizers o where o.user_id = auth.uid()
  );
$$;

create function public.is_club_member(target_club_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.club_members m
    where m.user_id = auth.uid() and m.club_id = target_club_id and m.is_active
  );
$$;

revoke all on function public.is_organizer() from public;
revoke all on function public.is_club_member(uuid) from public;
grant execute on function public.is_organizer() to anon, authenticated;
grant execute on function public.is_club_member(uuid) to anon, authenticated;

alter table public.clubs enable row level security;
alter table public.seasons enable row level security;
alter table public.organizers enable row level security;
alter table public.club_members enable row level security;
alter table public.fixtures enable row level security;
alter table public.fixture_reports enable row level security;

create policy clubs_public_read on public.clubs
  for select to anon, authenticated using (true);
create policy clubs_organizer_manage on public.clubs
  for all to authenticated using (public.is_organizer()) with check (public.is_organizer());

create policy seasons_public_read on public.seasons
  for select to anon, authenticated using (true);
create policy seasons_organizer_manage on public.seasons
  for all to authenticated using (public.is_organizer()) with check (public.is_organizer());

create policy organizers_read_self_or_org on public.organizers
  for select to authenticated using (user_id = auth.uid() or public.is_organizer());
create policy organizers_manage on public.organizers
  for all to authenticated using (public.is_organizer()) with check (public.is_organizer());

create policy club_members_read_self_or_org on public.club_members
  for select to authenticated using (user_id = auth.uid() or public.is_organizer());
create policy club_members_organizer_manage on public.club_members
  for all to authenticated using (public.is_organizer()) with check (public.is_organizer());

create policy fixtures_public_schedule_or_results on public.fixtures
  for select to anon, authenticated
  using (status in ('scheduled','validated') or public.is_organizer()
    or (auth.uid() is not null and (public.is_club_member(home_club_id) or public.is_club_member(away_club_id))));
create policy fixtures_organizer_manage on public.fixtures
  for all to authenticated using (public.is_organizer()) with check (public.is_organizer());

create policy reports_private_to_participants on public.fixture_reports
  for select to authenticated
  using (
    public.is_organizer()
    or submitted_by = auth.uid()
    or (status = 'approved' and exists (
      select 1 from public.fixtures f
      where f.id = fixture_id and f.status = 'validated' and f.accepted_report_id = id
    ))
    or (public.is_club_member(reporting_club_id) and exists (
      select 1 from public.fixtures f
      where f.id = fixture_id and (f.home_club_id = reporting_club_id or f.away_club_id = reporting_club_id)
    ))
  );
-- The public site can read only the report selected on a validated fixture.
create policy reports_public_approved on public.fixture_reports
  for select to anon, authenticated
  using (status = 'approved' and exists (
    select 1 from public.fixtures f
    where f.id = fixture_id and f.status = 'validated' and f.accepted_report_id = id
  ));
create policy reports_club_submit on public.fixture_reports
  for insert to authenticated
  with check (
    submitted_by = auth.uid() and status = 'pending'
    and public.is_club_member(reporting_club_id)
    and exists (
      select 1 from public.fixtures f
      where f.id = fixture_id and f.status in ('scheduled','submitted')
        and (f.home_club_id = reporting_club_id or f.away_club_id = reporting_club_id)
    )
  );
create policy reports_club_resubmit_rejected on public.fixture_reports
  for update to authenticated
  using (submitted_by = auth.uid() and status = 'rejected' and public.is_club_member(reporting_club_id))
  with check (submitted_by = auth.uid() and status = 'pending' and public.is_club_member(reporting_club_id));
create policy reports_organizer_manage on public.fixture_reports
  for all to authenticated using (public.is_organizer()) with check (public.is_organizer());

-- Submission moves a fixture into the organization review queue.
create function public.flag_fixture_submission()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.fixtures
  set status = 'submitted', submitted_at = coalesce(submitted_at, now())
  where id = new.fixture_id and status = 'scheduled';
  return new;
end;
$$;

create trigger fixture_report_submitted
after insert on public.fixture_reports
for each row execute function public.flag_fixture_submission();

create function public.approve_fixture_report(report_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  r public.fixture_reports%rowtype;
  f public.fixtures%rowtype;
  game jsonb;
  set_score jsonb;
  expected_type text;
  expected_players integer;
  home_score integer;
  away_score integer;
  home_sets integer;
  away_sets integer;
  home_wins integer;
  away_wins integer;
  checked_games integer := 0;
begin
  if auth.uid() is null or not public.is_organizer() then
    raise exception 'Solo la organización puede validar resultados.' using errcode = '42501';
  end if;

  select * into r from public.fixture_reports where id = report_id for update;
  if not found then raise exception 'No se encuentra el acta indicada.'; end if;
  if r.status not in ('pending','rejected') then
    raise exception 'El acta no está pendiente de validación.';
  end if;

  select * into f from public.fixtures where id = r.fixture_id for update;
  if not found or f.status = 'cancelled' then
    raise exception 'La eliminatoria no está disponible.';
  end if;
  if r.reporting_club_id not in (f.home_club_id, f.away_club_id) then
    raise exception 'El club que envió el acta no participa en esta eliminatoria.';
  end if;
  if jsonb_typeof(r.games) is distinct from 'array' or jsonb_array_length(r.games) <> 3 then
    raise exception 'El acta debe incluir los tres partidos.';
  end if;

  for game in select value from jsonb_array_elements(r.games) loop
    checked_games := checked_games + 1;
    expected_type := case checked_games
      when 1 then 'individual_1'
      when 2 then 'individual_2'
      else 'doubles'
    end;
    if game->>'type' is distinct from expected_type then
      raise exception 'Los partidos deben ser Individual 1, Individual 2 y Dobles.';
    end if;
    expected_players := case when expected_type = 'doubles' then 2 else 1 end;
    if jsonb_typeof(game->'homePlayers') is distinct from 'array'
      or jsonb_typeof(game->'awayPlayers') is distinct from 'array'
      or jsonb_array_length(game->'homePlayers') <> expected_players
      or jsonb_array_length(game->'awayPlayers') <> expected_players
      or exists (select 1 from jsonb_array_elements_text(game->'homePlayers') as p(value) where length(trim(p.value)) < 2)
      or exists (select 1 from jsonb_array_elements_text(game->'awayPlayers') as p(value) where length(trim(p.value)) < 2) then
      raise exception 'Faltan nombres de jugadores o parejas.';
    end if;
    if jsonb_typeof(game->'sets') is distinct from 'array'
      or jsonb_array_length(game->'sets') not between 2 and 3 then
      raise exception 'Cada partido debe tener dos o tres sets.';
    end if;

    home_sets := 0;
    away_sets := 0;
    for set_score in select value from jsonb_array_elements(game->'sets') loop
      if coalesce(set_score->>'home','') !~ '^[0-7]$'
        or coalesce(set_score->>'away','') !~ '^[0-7]$' then
        raise exception 'Cada set debe tener un marcador válido.';
      end if;
      home_score := (set_score->>'home')::integer;
      away_score := (set_score->>'away')::integer;
      if home_score = 6 and away_score between 0 and 4 then
        home_sets := home_sets + 1;
      elsif away_score = 6 and home_score between 0 and 4 then
        away_sets := away_sets + 1;
      elsif home_score = 7 and away_score in (5,6) then
        home_sets := home_sets + 1;
      elsif away_score = 7 and home_score in (5,6) then
        away_sets := away_sets + 1;
      else
        raise exception 'El resultado contiene un set imposible o empatado.';
      end if;
    end loop;
    if greatest(home_sets,away_sets) <> 2
      or (jsonb_array_length(game->'sets') = 2 and (home_sets <> 2 or away_sets <> 0))
      or (jsonb_array_length(game->'sets') = 3 and abs(home_sets-away_sets) <> 1) then
      raise exception 'El partido no termina con un ganador al mejor de tres sets.';
    end if;
  end loop;

  if checked_games <> 3 then raise exception 'El acta debe incluir tres partidos.'; end if;

  update public.fixture_reports
  set status = 'approved', reviewed_by = auth.uid(), reviewed_at = now(), review_note = null
  where id = r.id;
  update public.fixture_reports
  set status = 'superseded', reviewed_by = auth.uid(), reviewed_at = now(), review_note = 'Se aprobó el acta enviada por el otro club.'
  where fixture_id = r.fixture_id and id <> r.id and status = 'pending';
  update public.fixtures
  set status = 'validated', accepted_report_id = r.id, validated_by = auth.uid(), validated_at = now()
  where id = r.fixture_id;

  return jsonb_build_object('fixture_id',r.fixture_id,'report_id',r.id,'status','validated');
end;
$$;

create function public.reject_fixture_report(report_id uuid, note text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  r public.fixture_reports%rowtype;
begin
  if auth.uid() is null or not public.is_organizer() then
    raise exception 'Solo la organización puede devolver un resultado.' using errcode = '42501';
  end if;
  select * into r from public.fixture_reports where id = report_id for update;
  if not found or r.status not in ('pending','rejected') then
    raise exception 'El acta no está pendiente de revisión.';
  end if;
  if length(trim(coalesce(note,''))) < 4 then
    raise exception 'Indica brevemente qué debe corregir el club.';
  end if;
  update public.fixture_reports
  set status = 'rejected', reviewed_by = auth.uid(), reviewed_at = now(), review_note = trim(note)
  where id = r.id;
  update public.fixtures set status = 'scheduled', accepted_report_id = null, validated_by = null, validated_at = null
  where id = r.fixture_id and status <> 'validated';
end;
$$;

revoke all on function public.approve_fixture_report(uuid) from public;
revoke all on function public.reject_fixture_report(uuid,text) from public;
grant execute on function public.approve_fixture_report(uuid) to authenticated;
grant execute on function public.reject_fixture_report(uuid,text) to authenticated;

grant select on public.clubs, public.seasons, public.fixtures, public.fixture_reports to anon;
grant select, insert, update, delete on public.clubs, public.seasons, public.organizers, public.club_members,
  public.fixtures, public.fixture_reports to authenticated;

-- Club logos are public assets. Only organization accounts may upload or replace them.
insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
values ('club-crests', 'club-crests', true, 2097152, array['image/png','image/jpeg','image/webp'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy club_crests_public_read on storage.objects
  for select to anon, authenticated using (bucket_id = 'club-crests');
create policy club_crests_organizer_insert on storage.objects
  for insert to authenticated with check (bucket_id = 'club-crests' and public.is_organizer());
create policy club_crests_organizer_update on storage.objects
  for update to authenticated using (bucket_id = 'club-crests' and public.is_organizer())
  with check (bucket_id = 'club-crests' and public.is_organizer());
create policy club_crests_organizer_delete on storage.objects
  for delete to authenticated using (bucket_id = 'club-crests' and public.is_organizer());


