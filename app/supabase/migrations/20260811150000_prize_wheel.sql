-- Prize wheel ("Lykkehjul") — member-facing weekly spin-to-win.
-- Segments are admin-managed. Spins are server-authoritative: the weighted
-- pick, members-only check, and once-per-week gate all live in spin_wheel()
-- (SECURITY DEFINER) so the client cannot fake a win or spin twice.

create table if not exists public.wheel_segments (
  id uuid primary key default gen_random_uuid(),
  label text not null,
  is_win boolean not null default false,
  color text,
  weight integer not null default 1,
  sort_order integer not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.wheel_spins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  segment_id uuid references public.wheel_segments(id) on delete set null,
  segment_label text not null,
  email text not null default '',
  is_win boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists wheel_spins_user_created_idx
  on public.wheel_spins (user_id, created_at desc);

alter table public.wheel_segments enable row level security;
alter table public.wheel_spins enable row level security;

-- Anyone signed in can read segments to render the wheel.
drop policy if exists "wheel_segments_read" on public.wheel_segments;
create policy "wheel_segments_read" on public.wheel_segments
  for select using (true);

-- A member can read their own spins (to know if they've already spun this week).
drop policy if exists "wheel_spins_read_own" on public.wheel_spins;
create policy "wheel_spins_read_own" on public.wheel_spins
  for select using (auth.uid() = user_id);

-- No client insert/update/delete policy. Spins go through spin_wheel();
-- segment CRUD + winner listing happen via the admin service role (bypasses RLS).

-- Weighted, once-per-week, members-only spin. Returns the winning segment.
create or replace function public.spin_wheel()
returns table (segment_id uuid, label text, is_win boolean)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_is_member boolean;
  v_email text;
  v_week_start timestamptz := date_trunc('week', now());  -- Monday 00:00
  v_already integer;
  v_total_weight integer;
  v_roll integer;
  v_seg record;
begin
  if v_user is null then
    raise exception 'Not authenticated';
  end if;

  -- Email comes from auth.users (authoritative, same source draw_winner uses);
  -- profiles.email is not reliably populated.
  select p.is_member, u.email into v_is_member, v_email
  from public.profiles p
  join auth.users u on u.id = p.id
  where p.id = v_user;
  if coalesce(v_is_member, false) = false then
    raise exception 'Members only';
  end if;

  select count(*) into v_already
  from public.wheel_spins s
  where s.user_id = v_user and s.created_at >= v_week_start;
  if v_already > 0 then
    raise exception 'Already spun this week';
  end if;

  select coalesce(sum(w.weight), 0) into v_total_weight
  from public.wheel_segments w
  where w.active = true and w.weight > 0;
  if v_total_weight = 0 then
    raise exception 'No segments configured';
  end if;

  v_roll := floor(random() * v_total_weight);  -- 0 .. total_weight - 1

  for v_seg in
    select w.id, w.label, w.is_win, w.weight
    from public.wheel_segments w
    where w.active = true and w.weight > 0
    order by w.sort_order asc, w.created_at asc
  loop
    if v_roll < v_seg.weight then
      insert into public.wheel_spins (user_id, segment_id, segment_label, email, is_win)
      values (v_user, v_seg.id, v_seg.label, coalesce(v_email, ''), v_seg.is_win);
      segment_id := v_seg.id;
      label := v_seg.label;
      is_win := v_seg.is_win;
      return next;
      return;
    end if;
    v_roll := v_roll - v_seg.weight;
  end loop;
end;
$$;

grant execute on function public.spin_wheel() to authenticated;

-- Seed a starter wheel so it isn't empty. Odds are weight/sum-of-weights.
insert into public.wheel_segments (label, is_win, color, weight, sort_order) values
  ('Prøv igen', false, '#3A3A44', 40, 0),
  ('10% i PL Shoppen', true, '#F2C94C', 8, 1),
  ('Prøv igen', false, '#26212F', 40, 2),
  ('PL Showet trøje', true, '#8B1E2D', 2, 3),
  ('Prøv igen', false, '#3A3A44', 40, 4),
  ('Gratis måned', true, '#2D7D46', 5, 5)
on conflict do nothing;
