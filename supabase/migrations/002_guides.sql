-- Photo guide sets and shots
-- Run in Supabase SQL Editor after 001_initial.sql

create table if not exists guide_sets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users not null,
  car_type text not null check (car_type in ('suv', 'sedan', 'hatch', 'pack')),
  name text not null,
  created_at timestamptz default now()
);

create table if not exists guide_shots (
  id uuid primary key default gen_random_uuid(),
  guide_set_id uuid references guide_sets(id) on delete cascade not null,
  label text not null,
  shot_order int not null default 0,
  created_at timestamptz default now()
);

alter table guide_sets enable row level security;
alter table guide_shots enable row level security;

create policy "own_guide_sets" on guide_sets
  for all using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "own_guide_shots" on guide_shots
  for all using (
    guide_set_id in (select id from guide_sets where user_id = auth.uid())
  )
  with check (
    guide_set_id in (select id from guide_sets where user_id = auth.uid())
  );
