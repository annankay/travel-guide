-- Paste all of this into Supabase: SQL Editor > New query > Run.
-- It is safe to run more than once. It never deletes anything.

create table if not exists public.places (
  id text primary key check (id ~ '^[A-Za-z0-9-]{1,40}$'),
  name text not null check (name <> ''),
  kind text not null check (kind in ('activity', 'stay')),
  type text not null,
  area text not null,
  latitude double precision not null,
  longitude double precision not null,
  moods text not null default '',
  suits text not null,
  budget_level text not null check (budget_level in ('low', 'medium', 'high')),
  price_range text not null,
  opening_hours text not null default '',
  phone text not null default '',
  whatsapp text not null default '',
  photo text not null default '',
  photo_permission text not null default 'no' check (photo_permission in ('yes', 'no')),
  date_checked date not null,
  photo_credit text not null default '',
  source text not null default '',
  hidden boolean not null default false
);

-- The type of each search that found nothing. No personal details.
create table if not exists public.empty_searches (
  number bigint generated always as identity primary key,
  date date not null,
  missing text not null,
  "group" text not null,
  area text not null,
  "when" text not null,
  who text not null,
  budget text not null,
  moods text not null,
  distance text not null
);

-- Lock both tables. Only this website's secret key can use them.
alter table public.places enable row level security;
alter table public.empty_searches enable row level security;
revoke all on public.places, public.empty_searches from anon, authenticated;
revoke all on public.places, public.empty_searches from service_role;
grant select, insert, update on public.places to service_role;
grant select, insert on public.empty_searches to service_role;
