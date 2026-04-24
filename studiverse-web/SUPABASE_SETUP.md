# Supabase Setup

## 1) Create environment file

Copy `.env.example` to `.env` and fill values:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

## 2) Create tables in Supabase SQL Editor

```sql
create extension if not exists pgcrypto;

create table if not exists public.notes_uploads (
  id uuid primary key default gen_random_uuid(),
  session_id text not null,
  file_name text not null,
  file_size integer not null,
  file_content text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.code_runs (
  id uuid primary key default gen_random_uuid(),
  session_id text not null,
  language text not null,
  code text not null,
  stdin text not null default '',
  output text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.code_snippets (
  id uuid primary key default gen_random_uuid(),
  session_id text not null,
  title text not null,
  language text not null,
  code text not null,
  created_at timestamptz not null default now()
);

create index if not exists notes_uploads_session_idx on public.notes_uploads(session_id, created_at desc);
create index if not exists code_runs_session_idx on public.code_runs(session_id, created_at desc);
create index if not exists code_snippets_session_idx on public.code_snippets(session_id, created_at desc);
```

## 3) Add basic RLS policies

```sql
alter table public.notes_uploads enable row level security;
alter table public.code_runs enable row level security;
alter table public.code_snippets enable row level security;

create policy "anon can read notes"
  on public.notes_uploads for select
  to anon
  using (true);

create policy "anon can insert notes"
  on public.notes_uploads for insert
  to anon
  with check (true);

create policy "anon can delete notes"
  on public.notes_uploads for delete
  to anon
  using (true);

create policy "anon can read code runs"
  on public.code_runs for select
  to anon
  using (true);

create policy "anon can insert code runs"
  on public.code_runs for insert
  to anon
  with check (true);

create policy "anon can read snippets"
  on public.code_snippets for select
  to anon
  using (true);

create policy "anon can insert snippets"
  on public.code_snippets for insert
  to anon
  with check (true);

create policy "anon can delete snippets"
  on public.code_snippets for delete
  to anon
  using (true);
```

Note: this app currently uses an anonymous local `session_id` in browser storage. For production, replace this with authenticated users and stricter RLS checks.
