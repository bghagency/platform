-- BGH Platform — Supabase schema
-- Run once in Supabase: SQL Editor → New query → paste everything → Run.
-- Re-running is safe: tables are kept, functions/policies are recreated.

-- ───────────────────────── Tables ─────────────────────────

create table if not exists public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  full_name   text not null default '',
  email       text,
  role        text not null default 'pending'
              check (role in ('admin','ceo','manager','smm','filmmaker','editor','pending')),
  active      boolean not null default true,
  created_at  timestamptz not null default now()
);
-- The job a person picked when signing up; the CEO (admin) accepts it, changes it, or refuses.
alter table public.profiles add column if not exists requested_role text
  check (requested_role in ('ceo','manager','smm','filmmaker','editor'));

create table if not exists public.clients (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  created_at  timestamptz not null default now()
);

-- ── Tool 1: Earnings ──
-- One row per finished video (or other paid task) a person declares.
create table if not exists public.work_items (
  id          uuid primary key default gen_random_uuid(),
  person_id   uuid not null references public.profiles(id) on delete cascade,
  client_id   uuid references public.clients(id) on delete set null,
  video_id    uuid,                                   -- optional link to a Management video
  title       text not null,
  price       numeric(12,2) not null check (price >= 0),
  done_on     date not null default current_date,
  approved    boolean not null default false,         -- admin locks it; owner can no longer change it
  created_by  uuid references public.profiles(id) on delete set null default auth.uid(),
  created_at  timestamptz not null default now()
);

-- Money paid to a person. Owed = sum(work_items.price) − sum(payments.amount). Nothing is deleted to settle.
create table if not exists public.payments (
  id          uuid primary key default gen_random_uuid(),
  person_id   uuid not null references public.profiles(id) on delete cascade,
  amount      numeric(12,2) not null check (amount > 0),
  paid_on     date not null default current_date,
  note        text not null default '',
  created_by  uuid references public.profiles(id) on delete set null default auth.uid(),
  created_at  timestamptz not null default now()
);

-- ── Tool 2: Management ──
-- Status flow: to_film → ready_to_edit → editing → internal_review ⇄ editor_revision
--              → client_review (⇄ editor_revision) → ready_to_post → posted
create table if not exists public.videos (
  id            uuid primary key default gen_random_uuid(),
  title         text not null,
  client_id     uuid references public.clients(id) on delete set null,
  status        text not null default 'to_film'
                check (status in ('to_film','ready_to_edit','editing','internal_review','editor_revision','client_review','ready_to_post','posted')),
  smm_id        uuid references public.profiles(id) on delete set null,
  filmmaker_id  uuid references public.profiles(id) on delete set null,
  editor_id     uuid references public.profiles(id) on delete set null,
  raw_footage   text not null default '',   -- Drive / SwissTransfer link
  content_url   text not null default '',   -- f.io review link
  format        text not null default '',   -- Reel 9:16, YouTube 16:9…
  edit_style    text not null default '',
  brief         text not null default '',
  film_date     date,
  edit_deadline date,
  post_date     date,
  revisions     int  not null default 0,
  step_deadline date,                       -- deadline written by whoever handed the video to the current step
  created_by    uuid references public.profiles(id) on delete set null default auth.uid(),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

alter table public.videos add column if not exists step_deadline date;
alter table public.work_items drop constraint if exists work_items_video_fk;
alter table public.work_items add constraint work_items_video_fk foreign key (video_id) references public.videos(id) on delete set null;

-- History + comments of a video (status moves have from/to; comments have only a note)
create table if not exists public.video_events (
  id          bigint generated always as identity primary key,
  video_id    uuid not null references public.videos(id) on delete cascade,
  actor_id    uuid references public.profiles(id) on delete set null default auth.uid(),
  from_status text,
  to_status   text,
  note        text not null default '',
  created_at  timestamptz not null default now()
);

alter table public.video_events add column if not exists deadline date;

-- References attached to a video: a link (Drive, Instagram, YouTube…) or an uploaded file (Storage bucket "refs")
create table if not exists public.video_refs (
  id          uuid primary key default gen_random_uuid(),
  video_id    uuid not null references public.videos(id) on delete cascade,
  kind        text not null check (kind in ('link','file')),
  url         text not null default '',   -- for links
  path        text not null default '',   -- for files: path inside the "refs" bucket
  label       text not null default '',
  mime        text not null default '',   -- file type, e.g. video/mp4
  created_by  uuid references public.profiles(id) on delete set null default auth.uid(),
  created_at  timestamptz not null default now()
);
alter table public.video_refs add column if not exists mime text not null default '';
create index if not exists video_refs_video_idx on public.video_refs(video_id);

create index if not exists work_items_person_idx  on public.work_items(person_id);
create index if not exists payments_person_idx    on public.payments(person_id);
create index if not exists video_events_video_idx on public.video_events(video_id);
create index if not exists videos_status_idx      on public.videos(status);

-- ───────────────────────── Helpers & guards ─────────────────────────

create or replace function public.my_role() returns text
language sql stable security definer set search_path = public as $$
  select coalesce((select role from public.profiles where id = auth.uid() and active), 'none');
$$;

create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select public.my_role() in ('admin','ceo','manager','smm','filmmaker','editor');
$$;

-- New sign-up → profile. The very first account becomes admin; everyone else waits as "pending".
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, email, role, requested_role)
  values (new.id,
          coalesce(nullif(new.raw_user_meta_data->>'full_name', ''), split_part(new.email, '@', 1)),
          new.email,
          case when exists (select 1 from public.profiles) then 'pending' else 'admin' end,
          case when new.raw_user_meta_data->>'requested_role' in ('ceo','manager','smm','filmmaker','editor')
               then new.raw_user_meta_data->>'requested_role' end);
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Only an admin changes role/active; an admin cannot demote themself; email is read-only.
create or replace function public.guard_profile() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (new.role is distinct from old.role or new.active is distinct from old.active) and public.my_role() <> 'admin' then
    raise exception 'only admin can change roles';
  end if;
  if new.id = auth.uid() and old.role = 'admin' and (new.role <> 'admin' or not new.active) then
    raise exception 'you cannot remove your own admin access';
  end if;
  new.email := old.email;
  if public.my_role() <> 'admin' then new.requested_role := old.requested_role; end if;
  return new;
end $$;
drop trigger if exists profiles_guard on public.profiles;
create trigger profiles_guard before update on public.profiles
  for each row execute function public.guard_profile();

-- Owners cannot approve their own items, nor change approved ones.
create or replace function public.guard_work_item() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if public.my_role() <> 'admin' then
    if tg_op = 'INSERT' then new.approved := false;
    else
      if old.approved then raise exception 'approved items are locked'; end if;
      new.approved := false; new.person_id := old.person_id;
    end if;
  end if;
  return new;
end $$;
drop trigger if exists work_items_guard on public.work_items;
create trigger work_items_guard before insert or update on public.work_items
  for each row execute function public.guard_work_item();

-- Status changes only through move_video(), so every hand-off is in the history.
create or replace function public.guard_video() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status is distinct from old.status and coalesce(current_setting('bgh.moving', true), '0') <> '1' then
    raise exception 'use move_video() to change the status';
  end if;
  -- editors / filmmakers may only update the two links of a video they are on
  if public.my_role() not in ('admin','manager','smm','ceo') and coalesce(current_setting('bgh.moving', true), '0') <> '1' then
    new.step_deadline := old.step_deadline;
    new.title := old.title; new.client_id := old.client_id; new.brief := old.brief;
    new.smm_id := old.smm_id; new.filmmaker_id := old.filmmaker_id; new.editor_id := old.editor_id;
    new.format := old.format; new.edit_style := old.edit_style; new.created_by := old.created_by;
    new.film_date := old.film_date; new.edit_deadline := old.edit_deadline; new.post_date := old.post_date;
  end if;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists videos_guard on public.videos;
create trigger videos_guard before update on public.videos
  for each row execute function public.guard_video();

-- Hand a video to the next step. Who may do which move is checked here.
drop function if exists public.move_video(uuid, text, text);
create or replace function public.move_video(p_video uuid, p_to text, p_note text default '', p_deadline date default null)
returns public.videos
language plpgsql security definer set search_path = public as $$
declare
  v public.videos; r text := public.my_role(); me uuid := auth.uid(); ok boolean := false; old_status text;
begin
  select * into v from public.videos where id = p_video for update;
  if not found then raise exception 'video not found'; end if;
  old_status := v.status;
  if p_to not in ('to_film','ready_to_edit','editing','internal_review','editor_revision','client_review','ready_to_post','posted') then
    raise exception 'bad status';
  end if;

  if r in ('admin','manager') then ok := true;
  elsif old_status = 'to_film'         and p_to = 'ready_to_edit'   and (me = v.filmmaker_id or r = 'smm') then ok := true;
  elsif old_status = 'ready_to_edit'   and p_to = 'editing'         and me = v.editor_id then ok := true;
  elsif old_status = 'editing'         and p_to = 'internal_review' and me = v.editor_id then ok := true;
  elsif old_status = 'editor_revision' and p_to = 'internal_review' and me = v.editor_id then ok := true;
  elsif old_status = 'internal_review' and p_to in ('client_review','editor_revision') and r = 'ceo' then ok := true;
  elsif old_status = 'client_review'   and p_to in ('ready_to_post','editor_revision') and r in ('smm','ceo') then ok := true;
  elsif old_status = 'ready_to_post'   and p_to = 'posted'          and r in ('smm','ceo') then ok := true;
  end if;
  if not ok then raise exception 'not allowed to move this video'; end if;

  perform set_config('bgh.moving', '1', true);
  update public.videos
     set status = p_to,
         step_deadline = p_deadline,
         revisions = revisions + case when p_to = 'editor_revision' then 1 else 0 end
   where id = p_video returning * into v;
  perform set_config('bgh.moving', '0', true);
  insert into public.video_events (video_id, actor_id, from_status, to_status, note, deadline)
  values (p_video, me, old_status, p_to, coalesce(p_note, ''), p_deadline);
  return v;
end $$;
grant execute on function public.move_video(uuid, text, text, date) to authenticated;

-- ───────────────────────── Row level security ─────────────────────────

alter table public.profiles     enable row level security;
alter table public.clients      enable row level security;
alter table public.work_items   enable row level security;
alter table public.payments     enable row level security;
alter table public.videos       enable row level security;
alter table public.video_events enable row level security;
alter table public.video_refs   enable row level security;

do $$ declare p record; begin
  for p in select policyname, tablename from pg_policies where schemaname = 'public'
    and tablename in ('profiles','clients','work_items','payments','videos','video_events','video_refs')
  loop execute format('drop policy %I on public.%I', p.policyname, p.tablename); end loop;
end $$;

create policy profiles_read   on public.profiles for select using (id = auth.uid() or public.is_staff());
create policy profiles_update on public.profiles for update using (id = auth.uid() or public.my_role() = 'admin');
create policy profiles_delete on public.profiles for delete using (public.my_role() = 'admin' and id <> auth.uid());

create policy clients_read  on public.clients for select using (public.is_staff());
create policy clients_write on public.clients for all
  using (public.my_role() in ('admin','manager','smm','ceo')) with check (public.my_role() in ('admin','manager','smm','ceo'));

-- earnings: owner + admin/ceo see; owner adds/edits own until approved; admin everything
create policy work_read   on public.work_items for select using (person_id = auth.uid() or public.my_role() in ('admin','ceo'));
create policy work_insert on public.work_items for insert with check ((person_id = auth.uid() and public.is_staff()) or public.my_role() = 'admin');
create policy work_update on public.work_items for update using ((person_id = auth.uid() and not approved) or public.my_role() = 'admin');
create policy work_delete on public.work_items for delete using ((person_id = auth.uid() and not approved) or public.my_role() = 'admin');

create policy pay_read  on public.payments for select using (person_id = auth.uid() or public.my_role() in ('admin','ceo'));
create policy pay_write on public.payments for all using (public.my_role() = 'admin') with check (public.my_role() = 'admin');

-- management: all staff read; planners create/edit fields; anyone assigned can update links on their video
create policy videos_read   on public.videos for select using (public.is_staff());
create policy videos_insert on public.videos for insert
  with check (public.my_role() in ('admin','manager','smm','ceo') and status in ('to_film','ready_to_edit'));
create policy videos_update on public.videos for update
  using (public.my_role() in ('admin','manager','smm','ceo') or auth.uid() in (editor_id, filmmaker_id));
create policy videos_delete on public.videos for delete using (public.my_role() in ('admin','manager'));

create policy events_read   on public.video_events for select using (public.is_staff());
create policy events_insert on public.video_events for insert
  with check (public.is_staff() and actor_id = auth.uid() and to_status is null);

-- references: every staff member sees and adds; the author or admin/manager removes
create policy refs_read   on public.video_refs for select using (public.is_staff());
create policy refs_insert on public.video_refs for insert with check (public.is_staff() and created_by = auth.uid());
create policy refs_delete on public.video_refs for delete using (created_by = auth.uid() or public.my_role() in ('admin','manager'));

-- ───────────────────────── File storage for references ─────────────────────────
-- Private bucket, 50 MB per file (the Supabase free plan limit). Files open through short-lived signed links.
insert into storage.buckets (id, name, public, file_size_limit)
values ('refs', 'refs', false, 52428800)
on conflict (id) do update set public = false, file_size_limit = 52428800;

drop policy if exists "bgh refs read"   on storage.objects;
drop policy if exists "bgh refs upload" on storage.objects;
drop policy if exists "bgh refs delete" on storage.objects;
create policy "bgh refs read"   on storage.objects for select using (bucket_id = 'refs' and public.is_staff());
create policy "bgh refs upload" on storage.objects for insert with check (bucket_id = 'refs' and public.is_staff());
create policy "bgh refs delete" on storage.objects for delete using (bucket_id = 'refs' and (owner = auth.uid() or public.my_role() in ('admin','manager')));

-- ───────────────────────── Realtime ─────────────────────────
do $$ declare t text; begin
  foreach t in array array['videos','video_events','video_refs','work_items','payments','profiles','clients'] loop
    begin execute format('alter publication supabase_realtime add table public.%I', t); exception when others then null; end;
  end loop;
end $$;

-- ───────────────────────── Table rights ─────────────────────────
-- Newer Supabase projects do not grant table rights by default. Signed-in users get them here;
-- the row level security policies above still decide which rows each person can see or change.
grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
grant execute on function public.my_role(), public.is_staff() to authenticated;

-- ───────────────────────── Editor progress (added 2026-12-10) ─────────────────────────
-- The editor records when he started and how far he has got. Editors may change these fields on their own videos.
alter table public.videos add column if not exists edit_started_on date;
alter table public.videos add column if not exists edit_progress int not null default 0;
alter table public.videos add column if not exists progress_note text not null default '';
alter table public.videos add column if not exists progress_at timestamptz;
alter table public.videos drop constraint if exists videos_progress_range;
alter table public.videos add constraint videos_progress_range check (edit_progress between 0 and 100);

-- ───────────────────────── Notifications (added 2026-12-10) ─────────────────────────
-- One row per person to tell. Rows are written only by the triggers below, never by the website.
create table if not exists public.notifications (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references public.profiles(id) on delete cascade,
  video_id    uuid references public.videos(id) on delete cascade,
  kind        text not null check (kind in ('handoff','new','posted')),
  from_status text,
  to_status   text,
  actor_id    uuid references public.profiles(id) on delete set null,
  note        text not null default '',
  deadline    date,
  read        boolean not null default false,
  created_at  timestamptz not null default now()
);
create index if not exists notifications_user_idx on public.notifications(user_id, created_at desc);

-- Who has to act when a video reaches a status: the assigned person, or everyone with that job.
create or replace function public.notify_holders(v public.videos, p_kind text, p_from text, p_note text, p_deadline date)
returns void language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  insert into public.notifications (user_id, video_id, kind, from_status, to_status, actor_id, note, deadline)
  select distinct r.id, v.id, p_kind, p_from, v.status, me, coalesce(p_note, ''), p_deadline
  from public.profiles r
  where r.active and r.role <> 'pending' and r.id is distinct from me and (
       (v.status = 'to_film' and (r.id = v.filmmaker_id or (v.filmmaker_id is null and r.role = 'filmmaker')))
    or (v.status in ('ready_to_edit','editing','editor_revision') and (r.id = v.editor_id or (v.editor_id is null and r.role = 'editor')))
    or (v.status = 'internal_review' and r.role in ('ceo','manager'))
    or (v.status in ('client_review','ready_to_post') and (r.id = v.smm_id or (v.smm_id is null and r.role = 'smm')))
    or (v.status = 'posted' and r.id in (v.editor_id, v.smm_id)));
end $$;

create or replace function public.on_video_event() returns trigger
language plpgsql security definer set search_path = public as $$
declare v public.videos;
begin
  if new.to_status is null then return new; end if;
  select * into v from public.videos where id = new.video_id;
  if found and not (new.from_status = 'ready_to_edit' and new.to_status = 'editing') then
    perform public.notify_holders(v, case when new.to_status = 'posted' then 'posted' else 'handoff' end, new.from_status, new.note, new.deadline);
  end if;
  -- the editor's start date is filled the first time the video enters editing
  if new.to_status = 'editing' and v.edit_started_on is null then
    perform set_config('bgh.moving', '1', true);
    update public.videos set edit_started_on = current_date where id = v.id;
    perform set_config('bgh.moving', '0', true);
  end if;
  return new;
end $$;
drop trigger if exists video_events_notify on public.video_events;
create trigger video_events_notify after insert on public.video_events
  for each row execute function public.on_video_event();

create or replace function public.on_video_created() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform public.notify_holders(new, 'new', null, '', null);
  return new;
end $$;
drop trigger if exists videos_notify_new on public.videos;
create trigger videos_notify_new after insert on public.videos
  for each row execute function public.on_video_created();

alter table public.notifications enable row level security;
drop policy if exists notif_read   on public.notifications;
drop policy if exists notif_update on public.notifications;
drop policy if exists notif_delete on public.notifications;
create policy notif_read   on public.notifications for select using (user_id = auth.uid());
create policy notif_update on public.notifications for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy notif_delete on public.notifications for delete using (user_id = auth.uid());
grant select, update, delete on public.notifications to authenticated;
do $$ begin
  begin execute 'alter publication supabase_realtime add table public.notifications'; exception when others then null; end;
end $$;

-- ───────────────────────── Final-cut review, Frame.io style (added 2026-12-10) ─────────────────────────
-- The original file stays on Google Drive (or any direct link). The website plays it and keeps comments pinned to a time.
create table if not exists public.cuts (
  id          uuid primary key default gen_random_uuid(),
  video_id    uuid not null references public.videos(id) on delete cascade,
  version     int  not null default 1,
  url         text not null,                 -- Drive share link, or a direct video link
  fps         numeric(6,3) not null default 25 check (fps > 0 and fps <= 120),
  note        text not null default '',
  created_by  uuid references public.profiles(id) on delete set null default auth.uid(),
  created_at  timestamptz not null default now()
);
create index if not exists cuts_video_idx on public.cuts(video_id);

create table if not exists public.cut_comments (
  id          uuid primary key default gen_random_uuid(),
  cut_id      uuid not null references public.cuts(id) on delete cascade,
  video_id    uuid not null references public.videos(id) on delete cascade,
  at_sec      numeric(10,3) not null check (at_sec >= 0),
  body        text not null check (length(body) between 1 and 4000),
  resolved    boolean not null default false,
  created_by  uuid references public.profiles(id) on delete set null default auth.uid(),
  created_at  timestamptz not null default now()
);
create index if not exists cut_comments_cut_idx on public.cut_comments(cut_id);

-- Version number is set by the database (1, 2, 3… per video).
create or replace function public.cut_version() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.version := coalesce((select max(version) from public.cuts where video_id = new.video_id), 0) + 1;
  return new;
end $$;
drop trigger if exists cuts_version on public.cuts;
create trigger cuts_version before insert on public.cuts for each row execute function public.cut_version();

-- Only the resolved flag can change on a comment, except for its author.
create or replace function public.guard_cut_comment() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if old.created_by is distinct from auth.uid() then new.body := old.body; new.at_sec := old.at_sec; end if;
  new.cut_id := old.cut_id; new.video_id := old.video_id; new.created_by := old.created_by;
  return new;
end $$;
drop trigger if exists cut_comments_guard on public.cut_comments;
create trigger cut_comments_guard before update on public.cut_comments for each row execute function public.guard_cut_comment();

alter table public.notifications add column if not exists cut_id uuid references public.cuts(id) on delete cascade;
alter table public.notifications add column if not exists at_sec numeric(10,3);
alter table public.notifications drop constraint if exists notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check check (kind in ('handoff','new','posted','cut','comment'));

-- New version → the reviewers (CEO / manager, and the SMM of the video). New comment → the editor of the video.
create or replace function public.on_cut_created() returns trigger
language plpgsql security definer set search_path = public as $$
declare v public.videos;
begin
  select * into v from public.videos where id = new.video_id;
  insert into public.notifications (user_id, video_id, cut_id, kind, actor_id, note)
  select distinct r.id, v.id, new.id, 'cut', auth.uid(), new.note from public.profiles r
  where r.active and r.id is distinct from auth.uid() and (r.role in ('ceo','manager') or r.id = v.smm_id);
  return new;
end $$;
drop trigger if exists cuts_notify on public.cuts;
create trigger cuts_notify after insert on public.cuts for each row execute function public.on_cut_created();

create or replace function public.on_cut_comment() returns trigger
language plpgsql security definer set search_path = public as $$
declare v public.videos;
begin
  select * into v from public.videos where id = new.video_id;
  if v.editor_id is not null and v.editor_id is distinct from auth.uid() then
    insert into public.notifications (user_id, video_id, cut_id, kind, actor_id, note, at_sec)
    values (v.editor_id, v.id, new.cut_id, 'comment', auth.uid(), new.body, new.at_sec);
  end if;
  return new;
end $$;
drop trigger if exists cut_comments_notify on public.cut_comments;
create trigger cut_comments_notify after insert on public.cut_comments for each row execute function public.on_cut_comment();

alter table public.cuts         enable row level security;
alter table public.cut_comments enable row level security;
drop policy if exists cuts_read on public.cuts; drop policy if exists cuts_insert on public.cuts; drop policy if exists cuts_delete on public.cuts;
drop policy if exists cc_read on public.cut_comments; drop policy if exists cc_insert on public.cut_comments;
drop policy if exists cc_update on public.cut_comments; drop policy if exists cc_delete on public.cut_comments;
create policy cuts_read   on public.cuts for select using (public.is_staff());
create policy cuts_insert on public.cuts for insert with check (public.is_staff() and created_by = auth.uid()
  and (public.my_role() in ('admin','manager','smm','ceo') or exists (select 1 from public.videos v where v.id = video_id and v.editor_id = auth.uid())));
create policy cuts_delete on public.cuts for delete using (created_by = auth.uid() or public.my_role() in ('admin','manager'));
create policy cc_read   on public.cut_comments for select using (public.is_staff());
create policy cc_insert on public.cut_comments for insert with check (public.is_staff() and created_by = auth.uid());
create policy cc_update on public.cut_comments for update using (public.is_staff());
create policy cc_delete on public.cut_comments for delete using (created_by = auth.uid() or public.my_role() in ('admin','manager'));
grant select, insert, update, delete on public.cuts, public.cut_comments to authenticated;
do $$ declare t text; begin
  foreach t in array array['cuts','cut_comments'] loop
    begin execute format('alter publication supabase_realtime add table public.%I', t); exception when others then null; end;
  end loop;
end $$;
