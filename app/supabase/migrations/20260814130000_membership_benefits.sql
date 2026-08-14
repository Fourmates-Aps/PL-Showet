-- Admin-editable membership benefits ("Bliv medlem og få eksklusive fordele")
-- shown as image cards on the front page, the Bliv medlem (priser) page and the
-- Om PL Showet page. Public read; writes go through the service-role admin API.
create table if not exists public.membership_benefits (
  id uuid primary key default gen_random_uuid(),
  position integer not null default 0,
  text text not null default '',
  image text,
  fit text not null default 'cover',
  scale numeric,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.membership_benefits enable row level security;

drop policy if exists "membership_benefits_read" on public.membership_benefits;
create policy "membership_benefits_read" on public.membership_benefits
  for select using (true);

-- Seed the six current hardcoded benefits (only if the table is empty), so the
-- surfaces keep showing the same cards until an admin changes them.
insert into public.membership_benefits (position, text, image, fit)
select v.position, v.text, v.image, v.fit
from (
  values
    (1, 'Adgang til alt eksklusivt indhold – både på lyd & video.', '/images/app/pls-hosts.png', 'cover'),
    (2, 'Deltagelse i lodtrækninger om fodboldtrøjer – hver uge!', '/images/app/win-shirts.png', 'cover'),
    (3, 'Få adgang til alle fordelene i vores gættespil Fixtures.', '/images/app/fixtures.png', 'cover'),
    (4, 'Spar op til 10% på fodboldrejser til England.', '/images/app/plane-sunset.jpg', 'cover'),
    (5, 'Spar 10% på mystery boxes & vintage fodboldtrøjer.', '/images/app/mystery-box.png', 'cover'),
    (6, 'Skarpe barpriser til vores events!', '/images/app/wine.jpg', 'cover')
) as v(position, text, image, fit)
where not exists (select 1 from public.membership_benefits);
