-- Player profiles and public portrait storage for Interclub Tenis Andalucía
-- Run once in Supabase SQL Editor; safe to re-run.

alter table public.club_players
  add column if not exists bio text,
  add column if not exists photo_url text,
  add column if not exists is_federated boolean;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'club_players_bio_max_500'
      and conrelid = 'public.club_players'::regclass
  ) then
    alter table public.club_players
      add constraint club_players_bio_max_500
      check (bio is null or char_length(bio) <= 500);
  end if;
end $$;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('player-photos', 'player-photos', true, 2097152, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update
set public = true,
    file_size_limit = 2097152,
    allowed_mime_types = array['image/jpeg','image/png','image/webp'];

drop policy if exists player_photos_public_read on storage.objects;
create policy player_photos_public_read
  on storage.objects for select to anon, authenticated
  using (bucket_id = 'player-photos');

drop policy if exists player_photos_member_insert on storage.objects;
create policy player_photos_member_insert
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'player-photos'
    and public.is_club_member(((storage.foldername(name))[1])::uuid)
  );

drop policy if exists player_photos_member_update on storage.objects;
create policy player_photos_member_update
  on storage.objects for update to authenticated
  using (
    bucket_id = 'player-photos'
    and public.is_club_member(((storage.foldername(name))[1])::uuid)
  )
  with check (
    bucket_id = 'player-photos'
    and public.is_club_member(((storage.foldername(name))[1])::uuid)
  );

drop policy if exists player_photos_member_delete on storage.objects;
create policy player_photos_member_delete
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'player-photos'
    and public.is_club_member(((storage.foldername(name))[1])::uuid)
  );

-- Birth dates are private club data; they are not selected by the public website.
create table if not exists public.club_player_private (
  player_id uuid primary key references public.club_players(id) on delete cascade,
  birth_date date
);
alter table public.club_player_private enable row level security;
revoke all on table public.club_player_private from anon, public;
grant select, insert, update, delete on table public.club_player_private to authenticated;

drop policy if exists club_player_private_member_select on public.club_player_private;
create policy club_player_private_member_select
  on public.club_player_private for select to authenticated
  using (exists (select 1 from public.club_players p where p.id = player_id and public.is_club_member(p.club_id)));

drop policy if exists club_player_private_member_insert on public.club_player_private;
create policy club_player_private_member_insert
  on public.club_player_private for insert to authenticated
  with check (exists (select 1 from public.club_players p where p.id = player_id and public.is_club_member(p.club_id)));

drop policy if exists club_player_private_member_update on public.club_player_private;
create policy club_player_private_member_update
  on public.club_player_private for update to authenticated
  using (exists (select 1 from public.club_players p where p.id = player_id and public.is_club_member(p.club_id)))
  with check (exists (select 1 from public.club_players p where p.id = player_id and public.is_club_member(p.club_id)));

drop policy if exists club_player_private_member_delete on public.club_player_private;
create policy club_player_private_member_delete
  on public.club_player_private for delete to authenticated
  using (exists (select 1 from public.club_players p where p.id = player_id and public.is_club_member(p.club_id)));
