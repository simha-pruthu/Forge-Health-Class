export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      ai_usage: {
        Row: {
          count: number
          day: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          count?: number
          day?: string
          user_id?: string
        }
        Update: {
          count?: number
          day?: string
          user_id?: string
        }
        Relationships: []
      }
      cardio_logs: {
        Row: {
          activity: string
          avg_hr: number | null
          created_at: string
          date: string
          distance_km: number | null
          id: string
          minutes: number
          notes: string | null
          source: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          activity: string
          avg_hr?: number | null
          created_at?: string
          date: string
          distance_km?: number | null
          id?: string
          minutes: number
          notes?: string | null
          source?: string | null
          user_id?: string
        }
        Update: {
          activity?: string
          avg_hr?: number | null
          created_at?: string
          date?: string
          distance_km?: number | null
          id?: string
          minutes?: number
          notes?: string | null
          source?: string | null
          user_id?: string
        }
        Relationships: []
      }
      chat_messages: {
        Row: {
          content: string | null
          created_at: string
          id: string
          role: string
          tool_calls: Json | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content?: string | null
          created_at?: string
          id?: string
          role: string
          tool_calls?: Json | null
          user_id?: string
        }
        Update: {
          content?: string | null
          created_at?: string
          id?: string
          role?: string
          tool_calls?: Json | null
          user_id?: string
        }
        Relationships: []
      }
      checkins: {
        Row: {
          created_at: string
          date: string
          id: string
          notes: string | null
          photo_path: string | null
          user_id: string
          weight_kg: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          date: string
          id?: string
          notes?: string | null
          photo_path?: string | null
          user_id?: string
          weight_kg?: number | null
        }
        Update: {
          created_at?: string
          date?: string
          id?: string
          notes?: string | null
          photo_path?: string | null
          user_id?: string
          weight_kg?: number | null
        }
        Relationships: []
      }
      connections: {
        Row: {
          created_at: string
          days_imported: number | null
          id: string
          last_synced_at: string | null
          mode: string
          provider: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          days_imported?: number | null
          id?: string
          last_synced_at?: string | null
          mode?: string
          provider: string
          status?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          days_imported?: number | null
          id?: string
          last_synced_at?: string | null
          mode?: string
          provider?: string
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      daily_metrics: {
        Row: {
          created_at: string
          date: string
          id: string
          kind: string
          samples: number
          source: string
          user_id: string
          value: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          date: string
          id?: string
          kind: string
          samples?: number
          source: string
          user_id?: string
          value: number
        }
        Update: {
          created_at?: string
          date?: string
          id?: string
          kind?: string
          samples?: number
          source?: string
          user_id?: string
          value?: number
        }
        Relationships: []
      }
      meals: {
        Row: {
          ai_estimated: boolean
          calories: number | null
          carbs_g: number | null
          created_at: string
          date: string
          fat_g: number | null
          id: string
          meal_type: string | null
          name: string
          photo_path: string | null
          protein_g: number | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          ai_estimated?: boolean
          calories?: number | null
          carbs_g?: number | null
          created_at?: string
          date: string
          fat_g?: number | null
          id?: string
          meal_type?: string | null
          name: string
          photo_path?: string | null
          protein_g?: number | null
          user_id?: string
        }
        Update: {
          ai_estimated?: boolean
          calories?: number | null
          carbs_g?: number | null
          created_at?: string
          date?: string
          fat_g?: number | null
          id?: string
          meal_type?: string | null
          name?: string
          photo_path?: string | null
          protein_g?: number | null
          user_id?: string
        }
        Relationships: []
      }
      plans: {
        Row: {
          active: boolean
          created_at: string
          created_by: string
          id: string
          name: string
          overrides: NonNullable<Json>
          phases: NonNullable<Json>
          rationale: string | null
          sessions: NonNullable<Json>
          start_date: string
          template: string | null
          user_id: string
          weeks: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          created_by?: string
          id?: string
          name?: string
          overrides?: NonNullable<Json>
          phases?: NonNullable<Json>
          rationale?: string | null
          sessions?: NonNullable<Json>
          start_date?: string
          template?: string | null
          user_id?: string
          weeks?: number
        }
        Update: {
          active?: boolean
          created_at?: string
          created_by?: string
          id?: string
          name?: string
          overrides?: NonNullable<Json>
          phases?: NonNullable<Json>
          rationale?: string | null
          sessions?: NonNullable<Json>
          start_date?: string
          template?: string | null
          user_id?: string
          weeks?: number
        }
        Relationships: []
      }
      pr_logs: {
        Row: {
          created_at: string
          date: string
          exercise: string
          id: string
          load_kg: number
          reps: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          date: string
          exercise: string
          id?: string
          load_kg: number
          reps: number
          user_id?: string
        }
        Update: {
          created_at?: string
          date?: string
          exercise?: string
          id?: string
          load_kg?: number
          reps?: number
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          days_per_week: number | null
          display_name: string | null
          equipment: string[] | null
          experience: string | null
          goal: string | null
          goal_current_kg: number | null
          goal_target_kg: number | null
          id: string
          injuries: string | null
          onboarding_completed: boolean
          session_minutes: number | null
          units_distance: string
          units_weight: string
          updated_at: string
          water_goal_ml: number | null
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          days_per_week?: number | null
          display_name?: string | null
          equipment?: string[] | null
          experience?: string | null
          goal?: string | null
          goal_current_kg?: number | null
          goal_target_kg?: number | null
          id: string
          injuries?: string | null
          onboarding_completed?: boolean
          session_minutes?: number | null
          units_distance?: string
          units_weight?: string
          updated_at?: string
          water_goal_ml?: number | null
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          days_per_week?: number | null
          display_name?: string | null
          equipment?: string[] | null
          experience?: string | null
          goal?: string | null
          goal_current_kg?: number | null
          goal_target_kg?: number | null
          id?: string
          injuries?: string | null
          onboarding_completed?: boolean
          session_minutes?: number | null
          units_distance?: string
          units_weight?: string
          updated_at?: string
          water_goal_ml?: number | null
        }
        Relationships: []
      }
      water_logs: {
        Row: {
          created_at: string
          date: string
          id: string
          ml: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          date: string
          id?: string
          ml: number
          user_id?: string
        }
        Update: {
          created_at?: string
          date?: string
          id?: string
          ml?: number
          user_id?: string
        }
        Relationships: []
      }
      workout_logs: {
        Row: {
          created_at: string
          date: string
          exercise: string
          id: string
          load_kg: number | null
          minutes: number | null
          notes: string | null
          reps: number | null
          sets: number | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          date: string
          exercise: string
          id?: string
          load_kg?: number | null
          minutes?: number | null
          notes?: string | null
          reps?: number | null
          sets?: number | null
          user_id?: string
        }
        Update: {
          created_at?: string
          date?: string
          exercise?: string
          id?: string
          load_kg?: number | null
          minutes?: number | null
          notes?: string | null
          reps?: number | null
          sets?: number | null
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
