-- GDS-02 CristalMap — Supabase Schema
-- Esegui questo script nel SQL Editor del tuo progetto Supabase

-- ── Tables ───────────────────────────────────────────────────────────────────

create table if not exists palaces (
  id            uuid primary key,
  user_id       uuid not null references auth.users(id) on delete cascade,
  name          text not null,
  topic         text default '',
  environment   text default '',
  parent_palace_id uuid references palaces(id) on delete cascade,
  parent_node_id   text,
  created_at    timestamptz default now(),
  updated_at    timestamptz default now()
);

create table if not exists nodes (
  id                  uuid primary key,
  palace_id           uuid not null references palaces(id) on delete cascade,
  concept             text not null,
  definition          text default '',
  location            text default '',
  anchor              text default '',
  story               text default '',
  senses              jsonb default '[]',
  connections         jsonb default '[]',
  semantic_connections jsonb default '[]',
  strength            int default 0,
  last_tested         timestamptz,
  next_review         timestamptz,
  sessions            int default 0,
  graph_x             float,
  graph_y             float,
  card                jsonb,
  user_notes          text default '',
  created_at          timestamptz default now(),
  updated_at          timestamptz default now()
);

-- ── Row-Level Security ────────────────────────────────────────────────────────

alter table palaces enable row level security;
alter table nodes enable row level security;

-- Palaces: solo il proprietario può leggere/scrivere
create policy "palaces_owner" on palaces
  for all using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Nodes: accessibili se il palazzo appartiene all'utente
create policy "nodes_owner" on nodes
  for all using (
    palace_id in (select id from palaces where user_id = auth.uid())
  )
  with check (
    palace_id in (select id from palaces where user_id = auth.uid())
  );

-- ── Indexes ───────────────────────────────────────────────────────────────────

create index if not exists palaces_user_id_idx on palaces(user_id);
create index if not exists nodes_palace_id_idx on nodes(palace_id);
