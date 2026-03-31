-- ============================================
-- DualAssist — Migration 001: Notes & Canvas
-- Run this in: Supabase Dashboard → SQL Editor
-- ============================================

-- ============================================
-- 7. NOTES
-- ============================================
create table public.notes (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null default 'Untitled Note',
  content text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.notes enable row level security;

create policy "Users can read own notes"
  on public.notes for select
  using (auth.uid() = user_id);

create policy "Users can insert own notes"
  on public.notes for insert
  with check (auth.uid() = user_id);

create policy "Users can update own notes"
  on public.notes for update
  using (auth.uid() = user_id);

create policy "Users can delete own notes"
  on public.notes for delete
  using (auth.uid() = user_id);

-- ============================================
-- 8. CANVASES
-- ============================================
create table public.canvases (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null default 'Untitled Canvas',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.canvases enable row level security;

create policy "Users can read own canvases"
  on public.canvases for select
  using (auth.uid() = user_id);

create policy "Users can insert own canvases"
  on public.canvases for insert
  with check (auth.uid() = user_id);

create policy "Users can update own canvases"
  on public.canvases for update
  using (auth.uid() = user_id);

create policy "Users can delete own canvases"
  on public.canvases for delete
  using (auth.uid() = user_id);

-- ============================================
-- 9. CANVAS NODES
-- ============================================
create table public.canvas_nodes (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  canvas_id uuid not null references public.canvases(id) on delete cascade,
  type text not null default 'branch' check (type in ('master', 'branch')),
  title text not null default '',
  content text not null default '',
  position_x float not null default 0,
  position_y float not null default 0,
  created_at timestamptz not null default now()
);

alter table public.canvas_nodes enable row level security;

create policy "Users can read own canvas nodes"
  on public.canvas_nodes for select
  using (
    exists (
      select 1 from public.canvases
      where canvases.id = canvas_nodes.canvas_id
        and canvases.user_id = auth.uid()
    )
  );

create policy "Users can insert own canvas nodes"
  on public.canvas_nodes for insert
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.canvases
      where canvases.id = canvas_id
        and canvases.user_id = auth.uid()
    )
  );

create policy "Users can update own canvas nodes"
  on public.canvas_nodes for update
  using (
    exists (
      select 1 from public.canvases
      where canvases.id = canvas_nodes.canvas_id
        and canvases.user_id = auth.uid()
    )
  );

create policy "Users can delete own canvas nodes"
  on public.canvas_nodes for delete
  using (
    exists (
      select 1 from public.canvases
      where canvases.id = canvas_nodes.canvas_id
        and canvases.user_id = auth.uid()
    )
  );

-- ============================================
-- 10. CANVAS EDGES
-- ============================================
create table public.canvas_edges (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  canvas_id uuid not null references public.canvases(id) on delete cascade,
  source_node_id uuid not null references public.canvas_nodes(id) on delete cascade,
  target_node_id uuid not null references public.canvas_nodes(id) on delete cascade,
  label text,
  created_at timestamptz not null default now()
);

alter table public.canvas_edges enable row level security;

create policy "Users can read own canvas edges"
  on public.canvas_edges for select
  using (
    exists (
      select 1 from public.canvases
      where canvases.id = canvas_edges.canvas_id
        and canvases.user_id = auth.uid()
    )
  );

create policy "Users can insert own canvas edges"
  on public.canvas_edges for insert
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.canvases
      where canvases.id = canvas_id
        and canvases.user_id = auth.uid()
    )
  );

create policy "Users can update own canvas edges"
  on public.canvas_edges for update
  using (
    exists (
      select 1 from public.canvases
      where canvases.id = canvas_edges.canvas_id
        and canvases.user_id = auth.uid()
    )
  );

create policy "Users can delete own canvas edges"
  on public.canvas_edges for delete
  using (
    exists (
      select 1 from public.canvases
      where canvases.id = canvas_edges.canvas_id
        and canvases.user_id = auth.uid()
    )
  );

-- ============================================
-- INDEXES for performance
-- ============================================
create index idx_notes_user_id on public.notes(user_id);
create index idx_notes_updated_at on public.notes(updated_at desc);
create index idx_canvases_user_id on public.canvases(user_id);
create index idx_canvas_nodes_canvas_id on public.canvas_nodes(canvas_id);
create index idx_canvas_edges_canvas_id on public.canvas_edges(canvas_id);
create index idx_canvas_edges_source on public.canvas_edges(source_node_id);
create index idx_canvas_edges_target on public.canvas_edges(target_node_id);
