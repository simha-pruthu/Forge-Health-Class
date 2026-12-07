-- NOT applied -- a migration file only. Tell the user; they apply it themselves.
--
-- Why: Vibe DJ (AI music suggestions) grounds its taste model in what the
-- person has liked/disliked before. There's nowhere on the existing schema to
-- store that, so this adds one small table, RLS-scoped to the signed-in user
-- exactly like every other per-user table here (workout_logs, meals, ...).

create table if not exists public.music_feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null,
  artist text not null,
  liked boolean not null,
  created_at timestamptz not null default now()
);

create index if not exists music_feedback_user_id_idx on public.music_feedback (user_id);

alter table public.music_feedback enable row level security;

create policy "music_feedback_select_own" on public.music_feedback
  for select using (user_id = auth.uid());

create policy "music_feedback_insert_own" on public.music_feedback
  for insert with check (user_id = auth.uid());

create policy "music_feedback_update_own" on public.music_feedback
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "music_feedback_delete_own" on public.music_feedback
  for delete using (user_id = auth.uid());
