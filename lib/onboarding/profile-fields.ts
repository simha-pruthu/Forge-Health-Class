import type { SupabaseClient } from "@supabase/supabase-js"

import type { Database } from "@/lib/supabase/types"

import { defaultOnboardingAnswers, type OnboardingAnswers } from "./types"

type Supabase = SupabaseClient<Database>

export interface OnboardingProfile {
  displayName: string | null
  avatarUrl: string | null
  onboardingCompleted: boolean
  answers: OnboardingAnswers
}

export async function getOnboardingProfile(supabase: Supabase, userId: string): Promise<OnboardingProfile> {
  const { data } = await supabase
    .from("profiles")
    .select("display_name, avatar_url, onboarding_completed, goal, experience, days_per_week, session_minutes, equipment, injuries")
    .eq("id", userId)
    .maybeSingle()

  return {
    displayName: data?.display_name ?? null,
    avatarUrl: data?.avatar_url ?? null,
    onboardingCompleted: data?.onboarding_completed ?? false,
    answers: data
      ? {
          goal: data.goal ?? defaultOnboardingAnswers.goal,
          experience: data.experience ?? defaultOnboardingAnswers.experience,
          daysPerWeek: data.days_per_week ?? defaultOnboardingAnswers.daysPerWeek,
          sessionMinutes: data.session_minutes ?? defaultOnboardingAnswers.sessionMinutes,
          equipment: data.equipment ?? defaultOnboardingAnswers.equipment,
          injuries: data.injuries ?? "",
        }
      : defaultOnboardingAnswers,
  }
}

export async function saveOnboardingAnswers(supabase: Supabase, userId: string, answers: OnboardingAnswers) {
  await supabase
    .from("profiles")
    .update({
      goal: answers.goal,
      experience: answers.experience,
      days_per_week: answers.daysPerWeek,
      session_minutes: answers.sessionMinutes,
      equipment: answers.equipment,
      injuries: answers.injuries || null,
    })
    .eq("id", userId)
}

export async function setDisplayNameAndAvatar(
  supabase: Supabase,
  userId: string,
  displayName: string | null,
  avatarUrl: string | null
) {
  await supabase
    .from("profiles")
    .update({ display_name: displayName, avatar_url: avatarUrl })
    .eq("id", userId)
}

export async function completeOnboarding(supabase: Supabase, userId: string) {
  await supabase.from("profiles").update({ onboarding_completed: true }).eq("id", userId)
}

export async function restartOnboarding(supabase: Supabase, userId: string) {
  await supabase.from("profiles").update({ onboarding_completed: false }).eq("id", userId)
}
