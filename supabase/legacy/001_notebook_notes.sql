-- Research Notebook cloud sync — run this once in the Supabase SQL editor
-- (Dashboard → SQL Editor → New query) for project ijvdvtdcyanoroeysaxt.
--
-- Notes stay local-first (localStorage): this table is what signed-in users
-- sync to/from across devices. Signed-out users are unaffected.

create table if not exists public.notebook_notes (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'Untitled note',
  content jsonb not null default '[]'::jsonb,
  tags text[] not null default '{}',
  folder text not null default 'General',
  pinned boolean not null default false,
  template_type text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists notebook_notes_user_id_idx on public.notebook_notes(user_id);

alter table public.notebook_notes enable row level security;

drop policy if exists "Users manage their own notes" on public.notebook_notes;
create policy "Users manage their own notes"
  on public.notebook_notes
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
