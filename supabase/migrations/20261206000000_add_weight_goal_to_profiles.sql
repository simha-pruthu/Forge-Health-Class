-- Additive migration -- NOT applied by Claude. Please review and run this
-- yourself (SQL editor, or `supabase db push` once the CLI is linked).
--
-- Why: the live `profiles` table's `goal` column is a short text label for the
-- Phase 3 onboarding goal (e.g. "Build muscle"). The app also has a Profile
-- page numeric weight goal (current -> target, in kg, same feature the old
-- static app had) with nowhere to live on the existing schema. These two
-- columns store that, nullable so profiles without a weight goal are
-- unaffected.

alter table public.profiles
  add column if not exists goal_current_kg numeric,
  add column if not exists goal_target_kg numeric;
