-- Member discount codes ("rabatkoder") shown on the in-app Rabatkoder page.
-- Admin (service role) manages them; the app reads the active ones.
create table if not exists public.discount_codes (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  headline text not null,
  code text,
  image text,
  image_mode text not null default 'cover',
  href text,
  sort_order integer not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.discount_codes enable row level security;

-- Readable by anyone signed in; the app only reveals codes to members.
drop policy if exists "discount_codes_read" on public.discount_codes;
create policy "discount_codes_read" on public.discount_codes
  for select using (true);

-- No insert/update/delete policy: only the service role (admin API) writes.

-- Seed the current partner deals so nothing is lost and they become editable.
insert into public.discount_codes (name, headline, code, image, image_mode, sort_order)
values
  ('DIN HJEMMEBANE', 'Spar 10% på alt hos Din Hjemmebane.', 'PLSHOWET', '/images/app/sponsors/dinhjemmebane.png', 'contain', 0),
  ('PL SHOPPEN', 'Spar 20% i PL Shoppen.', 'Itcantgoonitcan', '/images/app/win-shirts.png', 'cover', 1),
  ('OLD IRISH PUB', 'PS. Du får første øl/vand gratis på Old Irish Pub hver lørdag inden kl 13!', null, '/images/app/sponsors/Shop-designs.png', 'contain', 2)
on conflict do nothing;
