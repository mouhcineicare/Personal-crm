-- Personal Workspace — initial schema
-- Run this in your Supabase project: SQL Editor → New Query → paste → Run

create table if not exists milestones (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users not null,
  title text not null,
  brand text not null check (brand in ('bombssquad', 'icare_wellbeing', 'mm_motorsport')),
  phase text,
  status text not null default 'not_started'
    check (status in ('not_started', 'in_progress', 'blocked', 'done')),
  priority text not null default 'mid'
    check (priority in ('high', 'mid', 'low')),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists contacts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users not null,
  name text not null,
  phone text,
  brand text check (brand in ('bombssquad', 'icare_wellbeing', 'mm_motorsport')),
  type text check (type in ('client', 'supplier', 'partner', 'lead')),
  last_contact date,
  notes text,
  created_at timestamptz default now()
);

create table if not exists notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users not null,
  brand text not null check (brand in ('bombssquad', 'icare_wellbeing', 'mm_motorsport')),
  content text default '',
  updated_at timestamptz default now(),
  unique(user_id, brand)
);

-- Row Level Security: each user sees only their own data
alter table milestones enable row level security;
alter table contacts enable row level security;
alter table notes enable row level security;

create policy "own_milestones" on milestones
  for all using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "own_contacts" on contacts
  for all using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "own_notes" on notes
  for all using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
