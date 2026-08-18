-- Venneliga (friend league) admin controls.
--
-- Adds the two capabilities the league screens need but the database never had:
-- a host deleting their league, and a host removing a member. Both live in
-- SECURITY DEFINER functions because private.fixtures_leagues_members is not
-- exposed to PostgREST and is granted to service_role only — clients can never
-- touch membership directly, by design. Authorisation is enforced here, not in
-- the UI, so hiding a button is never the thing standing between a user and
-- someone else's league.
--
-- Also repairs leave_league (see below).

-- ── Host deletes the whole league ───────────────────────────────────────────
-- private.fixtures_leagues_members has ON DELETE CASCADE against
-- fixtures_leagues.id, so member rows disappear with the league.
create or replace function public.delete_league(_league_id uuid)
returns void
language plpgsql
security definer
set search_path to 'public', 'private'
as $$
begin
  if not exists (
    select 1 from public.fixtures_leagues
    where id = _league_id and host = auth.uid()
  ) then
    raise exception 'Only the league host can delete this league';
  end if;

  delete from public.fixtures_leagues where id = _league_id;
end;
$$;

-- ── Host removes another member ─────────────────────────────────────────────
create or replace function public.remove_league_member(_league_id uuid, _user_id uuid)
returns void
language plpgsql
security definer
set search_path to 'public', 'private'
as $$
begin
  if not exists (
    select 1 from public.fixtures_leagues
    where id = _league_id and host = auth.uid()
  ) then
    raise exception 'Only the league host can remove members';
  end if;

  -- The host leaving is a different operation with different consequences
  -- (handover, or deleting the league when they are the last one standing).
  -- leave_league and delete_league own that; refuse it here rather than
  -- half-doing it.
  if _user_id = auth.uid() then
    raise exception 'The host cannot remove themselves — leave or delete the league instead';
  end if;

  if not exists (
    select 1 from private.fixtures_leagues_members
    where league_id = _league_id and user_id = _user_id
  ) then
    raise exception 'That user is not a member of this league';
  end if;

  delete from private.fixtures_leagues_members
  where league_id = _league_id and user_id = _user_id;
end;
$$;

-- ── Repair leave_league ─────────────────────────────────────────────────────
-- Unchanged from the original except the final UPDATE, which referenced
-- `league_id` — neither a parameter (it is `_league_id`) nor a column of
-- fixtures_leagues. That branch only runs when the HOST leaves a league that
-- still has members, so it raised "column league_id does not exist" every time
-- a host tried to leave a shared league.
create or replace function public.leave_league(_league_id uuid)
returns void
language plpgsql
security definer
set search_path to 'public', 'private'
as $$
declare
    current_host uuid;
    new_host uuid;
    remaining_members int;
begin
    if not exists (
        select 1
        from private.fixtures_leagues_members
        where league_id = _league_id
          and user_id = auth.uid()
    ) then
        raise exception 'You are not a member of this league';
    end if;

    select host into current_host
    from public.fixtures_leagues
    where id = _league_id;

    delete from private.fixtures_leagues_members
    where league_id = _league_id
      and user_id = auth.uid();

    select count(*) into remaining_members
    from private.fixtures_leagues_members
    where league_id = _league_id;

    if remaining_members = 0 then
        delete from public.fixtures_leagues
        where id = _league_id;
    elsif current_host = auth.uid() then
        select user_id into new_host
        from private.fixtures_leagues_members
        where league_id = _league_id
        order by random()
        limit 1;

        update public.fixtures_leagues
        set host = new_host
        where id = _league_id;
    end if;
end;
$$;

grant execute on function public.delete_league(uuid) to authenticated, service_role;
grant execute on function public.remove_league_member(uuid, uuid) to authenticated, service_role;
grant execute on function public.leave_league(uuid) to anon, authenticated, service_role;

comment on function public.delete_league(uuid) is
  'Host-only: delete a friend league. Membership rows cascade.';
comment on function public.remove_league_member(uuid, uuid) is
  'Host-only: remove another member from a friend league. The host cannot remove themselves.';
