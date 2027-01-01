-- ============================================================================
-- Undo 20270104_switch_to_spring_2027.sql. Only needed if the switch went wrong,
-- and only possible before the first match of round 1 (Tuesday 5 January 20:30,
-- Danish time). Same two steps: run it as it is (test), then change `true` to
-- `false` in the last line and run it again.
--
-- Friend-league trophies are recalculated from last spring's result with today's
-- members, so a few can differ from what they showed before the switch.
-- ============================================================================

create or replace function pg_temp.undo_fixtures_season_switch(_test boolean)
returns table (step text, result text)
language plpgsql
as $$
declare
  _autumn constant uuid := '122760da-de01-469e-bbda-10fb2804f154';
  _last_spring constant uuid := 'a36f24e7-290a-477a-b456-1faa887460d6'; -- "Forår '26"
  _spring public.fixtures_seasons;
begin
  begin
    select * into _spring from public.fixtures_seasons where name = 'Forår 2027';
    if not found then
      raise exception 'STOP: "Forår 2027" does not exist, so there is nothing to undo.';
    end if;
    if (select count(*) from public.fixtures_rounds where season_id = _spring.id) <> 1
       or exists (select 1 from public.fixtures_matches where season_id = _spring.id and starts_at <= now()) then
      raise exception 'STOP: the new season has already started, so this can no longer undo it.';
    end if;

    update public.fixtures_rounds set season_id = _autumn, number = 20 where season_id = _spring.id;
    delete from public.fixtures_seasons where id = _spring.id;
    update public.fixtures_seasons set name = '2026-27', active = true, ends_at = _spring.ends_at where id = _autumn;

    perform public.determine_defending_champion(_last_spring);

    delete from public.fixtures_main_prizes where name = 'Kommer snart';
    if not exists (select 1 from public.fixtures_main_prizes) then
      insert into public.fixtures_main_prizes (rank, name, price, image, link) values
        (1, 'Cepter 55" 4K QLED Google TV', '8.495 kr.', 'https://ik.imagekit.io/dhc3ewhwfu/content/1786786038880_iPu7pnFtXp', 'https://www.power.dk/cepter-55-4k-qled-google-tv-cr55xm6002a-144-hz/p-4106934/?q=Cepter%2055%2522'),
        (2, 'Chef Matteo Crosta 16" pizzaovn', '2.999 kr.', 'https://ik.imagekit.io/dhc3ewhwfu/content/1786786102777_yaANcYFf5e', 'https://www.power.dk/chef-matteo-crosta-16-pizzaovn-gasdrevet/p-2713284/?q=Chef%20matteo'),
        (3, 'FEEL Core Ultra True Wireless', '1.599 kr.', 'https://ik.imagekit.io/dhc3ewhwfu/content/1786786146506_MlKNKYeHl', 'https://www.power.dk/feel-core-ultra-true-wireless-sort/p-4152123/?q=Feel%20pro');
    end if;

    if _test then
      raise exception 'test run' using errcode = 'ZZ001';
    end if;
  exception
    when sqlstate 'ZZ001' then null;
  end;

  return query select 'RESULT'::text, case when _test then 'TEST ONLY: nothing was changed.' else 'DONE: "2026-27" is running again, with the new round as round 20.' end;
end
$$;

select * from pg_temp.undo_fixtures_season_switch(true);
