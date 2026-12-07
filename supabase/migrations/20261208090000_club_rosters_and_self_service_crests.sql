create table if not exists public.club_players (
  id uuid primary key default gen_random_uuid(),
  club_id uuid not null references public.clubs(id) on delete cascade,
  name text not null check (length(trim(name)) between 2 and 100),
  category text check (category is null or length(category) <= 40),
  is_active boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists club_players_roster on public.club_players (club_id, is_active, name);
alter table public.club_players enable row level security;

create policy club_players_public_read on public.club_players
  for select to anon, authenticated using (is_active);
create policy club_players_club_manage on public.club_players
  for all to authenticated
  using (public.is_organizer() or public.is_club_member(club_id))
  with check (public.is_organizer() or public.is_club_member(club_id));
grant select on public.club_players to anon;
grant select, insert, update, delete on public.club_players to authenticated;

create policy club_crests_member_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'club-crests' and public.is_club_member(((storage.foldername(name))[1])::uuid));
create policy club_crests_member_update on storage.objects
  for update to authenticated
  using (bucket_id = 'club-crests' and public.is_club_member(((storage.foldername(name))[1])::uuid))
  with check (bucket_id = 'club-crests' and public.is_club_member(((storage.foldername(name))[1])::uuid));
create policy club_crests_member_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'club-crests' and public.is_club_member(((storage.foldername(name))[1])::uuid));

create policy clubs_member_update on public.clubs
  for update to authenticated
  using (public.is_club_member(id))
  with check (public.is_club_member(id));

