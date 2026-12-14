// Gerado a partir de supabase/migrations no formato de `supabase gen types typescript`.
// Para regenerar: pnpm db:types (ver package.json). Não edite à mão.

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      admins: {
        Row: {
          user_id: string
          created_at: string
        }
        Insert: {
          user_id: string
          created_at?: string
        }
        Update: {
          user_id?: string
          created_at?: string
        }
        Relationships: []
      }
      entries: {
        Row: {
          id: string
          event_id: string
          player_id: string
          rebuys: number
          position: number | null
          eliminated_by: string | null
          eliminated_at: string | null
          final_chips: number | null
          prize_cents: number
          points: number
          created_at: string
        }
        Insert: {
          id?: string
          event_id: string
          player_id: string
          rebuys?: number
          position?: number | null
          eliminated_by?: string | null
          eliminated_at?: string | null
          final_chips?: number | null
          prize_cents?: number
          points?: number
          created_at?: string
        }
        Update: {
          id?: string
          event_id?: string
          player_id?: string
          rebuys?: number
          position?: number | null
          eliminated_by?: string | null
          eliminated_at?: string | null
          final_chips?: number | null
          prize_cents?: number
          points?: number
          created_at?: string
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
      event_levels: {
        Row: {
          event_id: string
          idx: number
          small_blind: number
          big_blind: number
          minutes: number
          is_break: boolean
          rebuy_open: boolean
          color_up_label: string | null
        }
        Insert: {
          event_id: string
          idx: number
          small_blind: number
          big_blind: number
          minutes: number
          is_break?: boolean
          rebuy_open?: boolean
          color_up_label?: string | null
        }
        Update: {
          event_id?: string
          idx?: number
          small_blind?: number
          big_blind?: number
          minutes?: number
          is_break?: boolean
          rebuy_open?: boolean
          color_up_label?: string | null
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
          id: string
          season_id: string
          date: string
          location: string | null
          status: Database["public"]["Enums"]["event_status"]
          end_mode: Database["public"]["Enums"]["end_mode"]
          ended_by: Database["public"]["Enums"]["end_mode"] | null
          buy_in_cents: number
          rebuy_price_cents: number
          kits: number
          reserved_rebuys: number
          chips_per_color: number
          rebuy_until_level: number
          level_minutes: number
          started_at: string | null
          paused_at: string | null
          total_paused_ms: number
          created_at: string
        }
        Insert: {
          id?: string
          season_id: string
          date: string
          location?: string | null
          status?: Database["public"]["Enums"]["event_status"]
          end_mode?: Database["public"]["Enums"]["end_mode"]
          ended_by?: Database["public"]["Enums"]["end_mode"] | null
          buy_in_cents?: number
          rebuy_price_cents?: number
          kits?: number
          reserved_rebuys?: number
          chips_per_color: number
          rebuy_until_level?: number
          level_minutes?: number
          started_at?: string | null
          paused_at?: string | null
          total_paused_ms?: number
          created_at?: string
        }
        Update: {
          id?: string
          season_id?: string
          date?: string
          location?: string | null
          status?: Database["public"]["Enums"]["event_status"]
          end_mode?: Database["public"]["Enums"]["end_mode"]
          ended_by?: Database["public"]["Enums"]["end_mode"] | null
          buy_in_cents?: number
          rebuy_price_cents?: number
          kits?: number
          reserved_rebuys?: number
          chips_per_color?: number
          rebuy_until_level?: number
          level_minutes?: number
          started_at?: string | null
          paused_at?: string | null
          total_paused_ms?: number
          created_at?: string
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
          id: string
          name: string
          nickname: string | null
          avatar_url: string | null
          created_at: string
        }
        Insert: {
          id?: string
          name: string
          nickname?: string | null
          avatar_url?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          name?: string
          nickname?: string | null
          avatar_url?: string | null
          created_at?: string
        }
        Relationships: []
      }
      season_payouts: {
        Row: {
          season_id: string
          player_id: string
          position: number
          amount_cents: number
        }
        Insert: {
          season_id: string
          player_id: string
          position: number
          amount_cents: number
        }
        Update: {
          season_id?: string
          player_id?: string
          position?: number
          amount_cents?: number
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
          id: string
          name: string
          starts_on: string
          ends_on: string | null
          status: Database["public"]["Enums"]["season_status"]
          fund_pct: number
          created_at: string
        }
        Insert: {
          id?: string
          name: string
          starts_on: string
          ends_on?: string | null
          status?: Database["public"]["Enums"]["season_status"]
          fund_pct?: number
          created_at?: string
        }
        Update: {
          id?: string
          name?: string
          starts_on?: string
          ends_on?: string | null
          status?: Database["public"]["Enums"]["season_status"]
          fund_pct?: number
          created_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      is_admin: { Args: never; Returns: boolean }
    }
    Enums: {
      end_mode: "knockout" | "agreement"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      end_mode: ["knockout", "agreement"],
      event_status: ["scheduled", "running", "finished"],
      season_status: ["active", "finished"],
    },
  },
} as const
