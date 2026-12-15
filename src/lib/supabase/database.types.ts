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
      admins: {
        Row: {
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          user_id?: string
        }
        Relationships: []
      }
      entries: {
        Row: {
          created_at: string
          eliminated_at: string | null
          eliminated_by: string | null
          event_id: string
          final_chips: number | null
          id: string
          player_id: string
          points: number
          position: number | null
          prize_cents: number
          rebuys: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          eliminated_at?: string | null
          eliminated_by?: string | null
          event_id: string
          final_chips?: number | null
          id?: string
          player_id: string
          points?: number
          position?: number | null
          prize_cents?: number
          rebuys?: number
        }
        Update: {
          created_at?: string
          eliminated_at?: string | null
          eliminated_by?: string | null
          event_id?: string
          final_chips?: number | null
          id?: string
          player_id?: string
          points?: number
          position?: number | null
          prize_cents?: number
          rebuys?: number
        }
        Relationships: [
          {
            foreignKeyName: "entries_eliminated_by_fkey"
            columns: ["eliminated_by"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "entries_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "entries_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      event_actions: {
        Row: {
          created_at: string
          entry_id: string
          event_id: string
          id: number
          kind: Database["public"]["Enums"]["event_action_kind"]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          entry_id: string
          event_id: string
          id?: never
          kind: Database["public"]["Enums"]["event_action_kind"]
        }
        Update: {
          created_at?: string
          entry_id?: string
          event_id?: string
          id?: never
          kind?: Database["public"]["Enums"]["event_action_kind"]
        }
        Relationships: [
          {
            foreignKeyName: "event_actions_entry_id_fkey"
            columns: ["entry_id"]
            isOneToOne: false
            referencedRelation: "entries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_actions_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      event_levels: {
        Row: {
          big_blind: number
          color_up_label: string | null
          event_id: string
          idx: number
          is_break: boolean
          minutes: number
          rebuy_open: boolean
          small_blind: number
        }
        ComputedFields: never
        Insert: {
          big_blind: number
          color_up_label?: string | null
          event_id: string
          idx: number
          is_break?: boolean
          minutes: number
          rebuy_open?: boolean
          small_blind: number
        }
        Update: {
          big_blind?: number
          color_up_label?: string | null
          event_id?: string
          idx?: number
          is_break?: boolean
          minutes?: number
          rebuy_open?: boolean
          small_blind?: number
        }
        Relationships: [
          {
            foreignKeyName: "event_levels_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      events: {
        Row: {
          buy_in_cents: number
          chips_per_color: number
          created_at: string
          date: string
          end_mode: Database["public"]["Enums"]["end_mode"]
          ended_by: Database["public"]["Enums"]["end_mode"] | null
          id: string
          kits: number
          level_minutes: number
          location: string | null
          paused_at: string | null
          rebuy_price_cents: number
          rebuy_until_level: number
          reserved_rebuys: number
          season_id: string
          started_at: string | null
          status: Database["public"]["Enums"]["event_status"]
          total_paused_ms: number
        }
        ComputedFields: never
        Insert: {
          buy_in_cents?: number
          chips_per_color: number
          created_at?: string
          date: string
          end_mode?: Database["public"]["Enums"]["end_mode"]
          ended_by?: Database["public"]["Enums"]["end_mode"] | null
          id?: string
          kits?: number
          level_minutes?: number
          location?: string | null
          paused_at?: string | null
          rebuy_price_cents?: number
          rebuy_until_level?: number
          reserved_rebuys?: number
          season_id: string
          started_at?: string | null
          status?: Database["public"]["Enums"]["event_status"]
          total_paused_ms?: number
        }
        Update: {
          buy_in_cents?: number
          chips_per_color?: number
          created_at?: string
          date?: string
          end_mode?: Database["public"]["Enums"]["end_mode"]
          ended_by?: Database["public"]["Enums"]["end_mode"] | null
          id?: string
          kits?: number
          level_minutes?: number
          location?: string | null
          paused_at?: string | null
          rebuy_price_cents?: number
          rebuy_until_level?: number
          reserved_rebuys?: number
          season_id?: string
          started_at?: string | null
          status?: Database["public"]["Enums"]["event_status"]
          total_paused_ms?: number
        }
        Relationships: [
          {
            foreignKeyName: "events_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "seasons"
            referencedColumns: ["id"]
          },
        ]
      }
      players: {
        Row: {
          avatar_url: string | null
          created_at: string
          id: string
          name: string
          nickname: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          id?: string
          name: string
          nickname?: string | null
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          id?: string
          name?: string
          nickname?: string | null
        }
        Relationships: []
      }
      season_payouts: {
        Row: {
          amount_cents: number
          player_id: string
          position: number
          season_id: string
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          player_id: string
          position: number
          season_id: string
        }
        Update: {
          amount_cents?: number
          player_id?: string
          position?: number
          season_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "season_payouts_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "season_payouts_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "seasons"
            referencedColumns: ["id"]
          },
        ]
      }
      seasons: {
        Row: {
          created_at: string
          ends_on: string | null
          fund_pct: number
          id: string
          name: string
          rebuy_penalty: number
          starts_on: string
          status: Database["public"]["Enums"]["season_status"]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          ends_on?: string | null
          fund_pct?: number
          id?: string
          name: string
          rebuy_penalty?: number
          starts_on: string
          status?: Database["public"]["Enums"]["season_status"]
        }
        Update: {
          created_at?: string
          ends_on?: string | null
          fund_pct?: number
          id?: string
          name?: string
          rebuy_penalty?: number
          starts_on?: string
          status?: Database["public"]["Enums"]["season_status"]
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      _lock_open_event: { Args: { p_event_id: string }; Returns: string }
      add_rebuy: {
        Args: { p_entry_id: string; p_max_total_rebuys: number }
        Returns: undefined
      }
      close_season: {
        Args: { p_payouts: Json; p_season_id: string }
        Returns: undefined
      }
      eliminate_entry: {
        Args: {
          p_eliminated_by: string
          p_entry_id: string
          p_position: number
        }
        Returns: undefined
      }
      finalize_event: {
        Args: {
          p_ended_by: Database["public"]["Enums"]["end_mode"]
          p_event_id: string
          p_results: Json
        }
        Returns: undefined
      }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      server_now: { Args: Record<PropertyKey, never>; Returns: string }
      undo_last_action: {
        Args: { p_event_id: string }
        Returns: Database["public"]["Enums"]["event_action_kind"]
      }
    }
    Enums: {
      end_mode: "knockout" | "agreement"
      event_action_kind: "rebuy" | "elimination"
      event_status: "scheduled" | "running" | "finished"
      season_status: "active" | "finished"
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
    Enums: {
      end_mode: ["knockout", "agreement"],
      event_action_kind: ["rebuy", "elimination"],
      event_status: ["scheduled", "running", "finished"],
      season_status: ["active", "finished"],
    },
  },
} as const
