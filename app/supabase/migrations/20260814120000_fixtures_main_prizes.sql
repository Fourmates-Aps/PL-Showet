-- Admin-editable main season prizes for the Fixtures "Præmier" tab (the top-3
-- podium prizes that were previously hardcoded in the app). Public read; writes
-- via the service-role admin API only.
create table if not exists public.fixtures_main_prizes (
  id uuid primary key default gen_random_uuid(),
  rank integer not null,
  name text not null default '',
  price text,
  image text,
  link text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.fixtures_main_prizes enable row level security;

drop policy if exists "fixtures_main_prizes_read" on public.fixtures_main_prizes;
create policy "fixtures_main_prizes_read" on public.fixtures_main_prizes
  for select using (true);

-- Seed the three current hardcoded prizes (only if the table is empty), so the
-- app keeps showing the same podium until an admin changes them.
insert into public.fixtures_main_prizes (rank, name, price, image, link)
select v.rank, v.name, v.price, v.image, v.link
from (
  values
    (1, 'Cepter 55" 4K UHD Google TV', '5.499 kr.',
       'https://ik.imagekit.io/dhc3ewhwfu/prizes/pl-2025-26/prize1.png',
       'https://www.power.dk/tv-og-lyd/tv/cepter-55-4k-uhd-google-tv-cr55eu6002a/p-4119759/'),
    (2, 'Cepter Atilius X1 27" QHD gamingskærm', '2.499 kr.',
       'https://ik.imagekit.io/dhc3ewhwfu/prizes/pl-2025-26/prize2.png',
       'https://www.power.dk/cepter-atilius-x1-27-qhd-gamingskaerm/p-4110017/'),
    (3, 'Cepter Soundbar 3', '1.499 kr.',
       'https://ik.imagekit.io/dhc3ewhwfu/prizes/pl-2025-26/prize3.png',
       'https://www.power.dk/cepter-soundbar-3-21-soundbar-graa/p-3076355/')
) as v(rank, name, price, image, link)
where not exists (select 1 from public.fixtures_main_prizes);
