-- Adds public.profiles.public_name.
--
-- The column is present in the generated Supabase types
-- (packages/auth/supabase/database.types.ts) and in the zod schemas, and the
-- expo-app reads it on leaderboards, profile headers and avatars — but it is
-- missing from every migration, so a migrations-built database renders those
-- screens with blank names.
--
-- ASSUMPTION: production's exact definition is unavailable until DB access is
-- restored. This reconstructs it as "<first name> <last initial>." (e.g.
-- "Morten K."): utils/getInitials.ts splits on spaces and takes the first and
-- last initials, and a public leaderboard should not publish full legal names.
-- Reconcile against production before this is deployed anywhere real.

create or replace function public.compute_public_name(full_name text)
returns text
language plpgsql
immutable
as $$
declare
  parts text[];
begin
  parts := string_to_array(btrim(regexp_replace(coalesce(full_name, ''), '\s+', ' ', 'g')), ' ');

  if parts is null or coalesce(parts[1], '') = '' then
    return 'Anonym';
  end if;

  if array_length(parts, 1) = 1 then
    return parts[1];
  end if;

  return parts[1] || ' ' || upper(left(parts[array_length(parts, 1)], 1)) || '.';
end;
$$;

comment on function public.compute_public_name(text) is
  'Derives a public display name from a full name: "Morten Kaltoft" -> "Morten K.".';

alter table public.profiles
  add column if not exists public_name text;

-- Keeps public_name in sync with full_name. handle_new_user() inserts profiles
-- with only (id, full_name, avatar_url), so without this every new signup would
-- violate the NOT NULL below. An explicitly supplied public_name is preserved.
create or replace function public.set_public_name()
returns trigger
language plpgsql
as $$
begin
  if new.public_name is null or btrim(new.public_name) = '' then
    new.public_name := public.compute_public_name(new.full_name);
  elsif tg_op = 'UPDATE'
    and new.full_name is distinct from old.full_name
    and new.public_name is not distinct from old.public_name
  then
    new.public_name := public.compute_public_name(new.full_name);
  end if;

  return new;
end;
$$;

drop trigger if exists trg_set_public_name on public.profiles;

create trigger trg_set_public_name
  before insert or update of full_name, public_name on public.profiles
  for each row execute function public.set_public_name();

create or replace function public.backfill_public_names()
returns void
language sql
as $$
  update public.profiles
  set public_name = public.compute_public_name(full_name)
  where public_name is distinct from public.compute_public_name(full_name);
$$;

-- Backfill existing rows, then enforce the NOT NULL the types declare.
update public.profiles
set public_name = public.compute_public_name(full_name)
where public_name is null;

alter table public.profiles
  alter column public_name set not null;

grant execute on function public.compute_public_name(text) to anon, authenticated, service_role;
grant execute on function public.backfill_public_names() to service_role;
