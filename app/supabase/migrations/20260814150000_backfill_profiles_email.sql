-- profiles.email was never populated: the signup trigger handle_new_user() only
-- copied id/full_name/avatar_url from auth.users (the email went to private.emails
-- for the is_email_registered check, but not to profiles.email). Result: every
-- profile has email = NULL. Fix the trigger going forward + backfill existing rows
-- from auth.users.

-- 1) Root cause — copy the email on new-user creation.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path to ''
as $$
begin
  insert into public.profiles (id, full_name, avatar_url, email)
  values (new.id, new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'avatar_url', new.email);

  insert into private.emails (address)
  values (new.email);

  insert into public.notifications (user_id)
  values (new.id);

  return new;
end;
$$;

-- 2) Backfill every existing profile whose email is missing, from auth.users.
--    auth emails are unique, so this can't collide with the profiles_email_key
--    unique constraint; profiles whose auth user has no email are left as-is.
update public.profiles p
set email = u.email
from auth.users u
where u.id = p.id
  and p.email is null
  and u.email is not null;

-- 3) Keep profiles.email (and private.emails) in sync when a user later changes
--    their email in Supabase auth — otherwise profiles.email goes stale.
create or replace function public.handle_user_email_update()
returns trigger
language plpgsql
security definer
set search_path to ''
as $$
begin
  update public.profiles set email = new.email where id = new.id;

  -- Move the registered address (used by is_email_registered) from old → new;
  -- if the old one wasn't tracked, register the new one.
  update private.emails set address = new.email where lower(address) = lower(old.email);
  if not found then
    insert into private.emails (address) values (new.email);
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_email_updated on auth.users;
create trigger on_auth_user_email_updated
  after update of email on auth.users
  for each row
  when (new.email is distinct from old.email)
  execute function public.handle_user_email_update();
