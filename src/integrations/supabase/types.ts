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
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      admin_actions: {
        Row: {
          action: string
          admin_email: string
          admin_id: string
          created_at: string
          id: string
          target_email: string
          target_user_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          admin_email: string
          admin_id: string
          created_at?: string
          id?: string
          target_email: string
          target_user_id: string
        }
        Update: {
          action?: string
          admin_email?: string
          admin_id?: string
          created_at?: string
          id?: string
          target_email?: string
          target_user_id?: string
        }
        Relationships: []
      }
      creators: {
        Row: {
          created_at: string
          display_name: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name: string
          user_id: string
        }
        Update: {
          created_at?: string
          display_name?: string
          user_id?: string
        }
        Relationships: []
      }
      discord_config: {
        Row: {
          guild_id: string
          singleton: boolean
        }
        ComputedFields: never
        Insert: {
          guild_id: string
          singleton?: boolean
        }
        Update: {
          guild_id?: string
          singleton?: boolean
        }
        Relationships: []
      }
      discord_links: {
        Row: {
          checked_at: string | null
          discord_id: string
          guild_id: string
          member: boolean
          recheck_attempt_at: string | null
          tokens_cipher: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          checked_at?: string | null
          discord_id: string
          guild_id: string
          member?: boolean
          recheck_attempt_at?: string | null
          tokens_cipher: string
          updated_at?: string
          user_id: string
        }
        Update: {
          checked_at?: string | null
          discord_id?: string
          guild_id?: string
          member?: boolean
          recheck_attempt_at?: string | null
          tokens_cipher?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      discord_oauth_states: {
        Row: {
          browser_hash: string
          expires_at: string
          redirect_uri: string
          return_path: string
          state_hash: string
          user_id: string
          verifier_cipher: string
        }
        ComputedFields: never
        Insert: {
          browser_hash: string
          expires_at?: string
          redirect_uri: string
          return_path: string
          state_hash: string
          user_id: string
          verifier_cipher: string
        }
        Update: {
          browser_hash?: string
          expires_at?: string
          redirect_uri?: string
          return_path?: string
          state_hash?: string
          user_id?: string
          verifier_cipher?: string
        }
        Relationships: []
      }
      invite_codes: {
        Row: {
          code: string
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          user_id: string
        }
        Update: {
          code?: string
          created_at?: string
          user_id?: string
        }
        Relationships: []
      }
      invites: {
        Row: {
          created_at: string
          invited_id: string
          inviter_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          invited_id: string
          inviter_id: string
        }
        Update: {
          created_at?: string
          invited_id?: string
          inviter_id?: string
        }
        Relationships: []
      }
      membership_plans: {
        Row: {
          id: string
          license_limit: number | null
          name: string
          price_cents: number
          public_listing: boolean
          purchasable: boolean
          slot_limit: number
          slots_open_ended: boolean
          sort: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id: string
          license_limit?: number | null
          name: string
          price_cents: number
          public_listing?: boolean
          purchasable?: boolean
          slot_limit: number
          slots_open_ended?: boolean
          sort?: number
          updated_at?: string
        }
        Update: {
          id?: string
          license_limit?: number | null
          name?: string
          price_cents?: number
          public_listing?: boolean
          purchasable?: boolean
          slot_limit?: number
          slots_open_ended?: boolean
          sort?: number
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_path: string | null
          created_at: string
          display_name: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          avatar_path?: string | null
          created_at?: string
          display_name?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_path?: string | null
          created_at?: string
          display_name?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      script_downloads: {
        Row: {
          created_at: string
          script_id: string
          updated_at: string
          user_id: string
          version: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          script_id: string
          updated_at?: string
          user_id: string
          version: string
        }
        Update: {
          created_at?: string
          script_id?: string
          updated_at?: string
          user_id?: string
          version?: string
        }
        Relationships: [
          {
            foreignKeyName: "script_downloads_script_id_fkey"
            columns: ["script_id"]
            isOneToOne: false
            referencedRelation: "scripts"
            referencedColumns: ["id"]
          },
        ]
      }
      script_reports: {
        Row: {
          created_at: string
          id: string
          reason: string
          reporter_id: string
          resolved_at: string | null
          script_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          reason: string
          reporter_id: string
          resolved_at?: string | null
          script_id: string
          status?: string
        }
        Update: {
          created_at?: string
          id?: string
          reason?: string
          reporter_id?: string
          resolved_at?: string | null
          script_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "script_reports_script_id_fkey"
            columns: ["script_id"]
            isOneToOne: false
            referencedRelation: "scripts"
            referencedColumns: ["id"]
          },
        ]
      }
      script_versions: {
        Row: {
          changelog: string
          created_at: string
          file_name: string
          file_path: string
          file_size: number
          id: string
          review_note: string | null
          reviewed_at: string | null
          script_id: string
          status: string
          version: string
        }
        ComputedFields: never
        Insert: {
          changelog?: string
          created_at?: string
          file_name: string
          file_path: string
          file_size: number
          id?: string
          review_note?: string | null
          reviewed_at?: string | null
          script_id: string
          status?: string
          version: string
        }
        Update: {
          changelog?: string
          created_at?: string
          file_name?: string
          file_path?: string
          file_size?: number
          id?: string
          review_note?: string | null
          reviewed_at?: string | null
          script_id?: string
          status?: string
          version?: string
        }
        Relationships: [
          {
            foreignKeyName: "script_versions_script_id_fkey"
            columns: ["script_id"]
            isOneToOne: false
            referencedRelation: "scripts"
            referencedColumns: ["id"]
          },
        ]
      }
      scripts: {
        Row: {
          category: string
          created_at: string
          creator_id: string
          description: string
          download_count: number
          id: string
          install_guide: string
          published_at: string | null
          review_note: string | null
          slug: string
          status: string
          summary: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          creator_id: string
          description: string
          download_count?: number
          id?: string
          install_guide?: string
          published_at?: string | null
          review_note?: string | null
          slug: string
          status?: string
          summary: string
          title: string
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          creator_id?: string
          description?: string
          download_count?: number
          id?: string
          install_guide?: string
          published_at?: string | null
          review_note?: string | null
          slug?: string
          status?: string
          summary?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "scripts_creator_id_fkey"
            columns: ["creator_id"]
            isOneToOne: false
            referencedRelation: "creators"
            referencedColumns: ["user_id"]
          },
        ]
      }
      server_licenses: {
        Row: {
          issued_at: string
          server_id: string
          verifier: string
        }
        ComputedFields: never
        Insert: {
          issued_at?: string
          server_id: string
          verifier: string
        }
        Update: {
          issued_at?: string
          server_id?: string
          verifier?: string
        }
        Relationships: [
          {
            foreignKeyName: "server_licenses_server_id_fkey"
            columns: ["server_id"]
            isOneToOne: true
            referencedRelation: "servers"
            referencedColumns: ["id"]
          },
        ]
      }
      servers: {
        Row: {
          created_at: string
          description: string
          discord_url: string | null
          id: string
          language: string
          license_hint: string | null
          license_issued_at: string | null
          mode: string
          name: string
          owner_id: string
          plan_id: string
          region: string
          seats: number
          slug: string
          updated_at: string
          visibility: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string
          discord_url?: string | null
          id?: string
          language?: string
          license_hint?: string | null
          license_issued_at?: string | null
          mode: string
          name: string
          owner_id: string
          plan_id?: string
          region?: string
          seats: number
          slug: string
          updated_at?: string
          visibility?: string
        }
        Update: {
          created_at?: string
          description?: string
          discord_url?: string | null
          id?: string
          language?: string
          license_hint?: string | null
          license_issued_at?: string | null
          mode?: string
          name?: string
          owner_id?: string
          plan_id?: string
          region?: string
          seats?: number
          slug?: string
          updated_at?: string
          visibility?: string
        }
        Relationships: [
          {
            foreignKeyName: "servers_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "membership_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      tester_access: {
        Row: {
          created_at: string
          decided_at: string | null
          decided_by: string | null
          requested_at: string | null
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          requested_at?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          requested_at?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      tester_releases: {
        Row: {
          active: boolean
          bytes: number
          created_at: string
          published_by: string
          sha256: string
          signature: string
          version: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          bytes: number
          created_at?: string
          published_by: string
          sha256: string
          signature: string
          version: string
        }
        Update: {
          active?: boolean
          bytes?: number
          created_at?: string
          published_by?: string
          sha256?: string
          signature?: string
          version?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_invite_counts: {
        Args: { _ids: string[] }
        Returns: {
          account_id: string
          confirmed: number
          total: number
        }[]
      }
      admin_list_accounts: {
        Args: {
          _days: number
          _filter: string
          _limit: number
          _offset: number
          _search: string
        }
        Returns: {
          account_email: string
          account_id: string
          confirmed_at: string
          is_admin: boolean
          is_suspended: boolean
          last_seen_at: string
          registered_at: string
          script_count: number
          tester_status: string
          total_count: number
        }[]
      }
      admin_qualified_invites: {
        Args: { _ids: string[] }
        Returns: {
          account_id: string
          qualified: number
        }[]
      }
      admin_signup_stats: { Args: Record<PropertyKey, never>; Returns: Json }
      can_download_tester_build: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      discord_beta_approve: {
        Args: { _admin: string; _since: string; _user: string }
        Returns: boolean
      }
      discord_beta_candidates: {
        Args: { _after?: string; _user: string }
        Returns: {
          guild_id: string
          tokens_cipher: string
          user_id: string
        }[]
      }
      discord_configure: { Args: { _guild: string }; Returns: boolean }
      discord_invite_progress: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      discord_invite_recheck_claim: {
        Args: { _user: string }
        Returns: {
          guild_id: string
          tokens_cipher: string
          user_id: string
        }[]
      }
      discord_link_check: {
        Args: {
          _cipher: string
          _member: boolean
          _previous: string
          _user: string
        }
        Returns: boolean
      }
      discord_link_save: {
        Args: {
          _cipher: string
          _discord: string
          _guild: string
          _member: boolean
          _user: string
        }
        Returns: string
      }
      discord_oauth_cleanup: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      discord_oauth_take: {
        Args: { _browser: string; _state: string }
        Returns: Json
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      invite_progress: { Args: Record<PropertyKey, never>; Returns: Json }
      record_script_download: {
        Args: { _script_id: string; _user_id: string; _version: string }
        Returns: undefined
      }
      server_create: {
        Args: {
          _description: string
          _discord: string
          _hint: string
          _language: string
          _mode: string
          _name: string
          _owner: string
          _region: string
          _seats: number
          _slug: string
          _verifier: string
        }
        Returns: Json
      }
      server_license_rotate: {
        Args: {
          _hint: string
          _owner: string
          _server: string
          _verifier: string
        }
        Returns: boolean
      }
      sixm_admin_issue: { Args: { p_binding: string }; Returns: string }
      sixm_admin_redeem: {
        Args: { p_binding: string; p_ticket: string }
        Returns: boolean
      }
      sixm_friend_avatar: { Args: { p_name: string }; Returns: boolean }
      sixm_friends: {
        Args: { p_action: string; p_peer?: string; p_username?: string }
        Returns: Json
      }
      sixm_pair: {
        Args: { p_action: string; p_code: string; p_payload: string }
        Returns: Json
      }
      sixm_reconnect: {
        Args: {
          p_action: string
          p_payload: string
          p_round: number
          p_session: string
        }
        Returns: Json
      }
      sixm_turn_gate: { Args: Record<PropertyKey, never>; Returns: Json }
      sixm_windows_update: { Args: Record<PropertyKey, never>; Returns: Json }
      tester_active_release_path: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      tester_release_activate: {
        Args: {
          _admin: string
          _bytes: number
          _sha256: string
          _signature: string
          _version: string
        }
        Returns: string
      }
      tester_release_version: { Args: { _name: string }; Returns: string }
    }
    Enums: {
      app_role: "admin"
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
      app_role: ["admin"],
    },
  },
} as const
