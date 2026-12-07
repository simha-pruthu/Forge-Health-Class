/**
 * Placeholder until `supabase gen types typescript --linked` is run against the
 * live project (see PLAN.md "Already done outside the code"). Replace this file
 * wholesale with the generated output -- its top-level shape is the same, so
 * every `Database["public"]["Tables"][...]` reference elsewhere keeps working.
 */
export type Database = {
  public: {
    Tables: Record<string, never>
    Views: Record<string, never>
    Functions: Record<string, never>
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
  }
}
