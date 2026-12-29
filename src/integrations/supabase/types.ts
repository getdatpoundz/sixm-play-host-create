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
      beta_draw_entries: {
        Row: {
          draw_id: string
          tickets: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          draw_id: string
          tickets: number
          user_id: string
        }
        Update: {
          draw_id?: string
          tickets?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "beta_draw_entries_draw_id_fkey"
            columns: ["draw_id"]
            isOneToOne: false
            referencedRelation: "beta_draws"
            referencedColumns: ["id"]
          },
        ]
      }
      beta_draw_winners: {
        Row: {
          created_at: string
          draw_id: string
          position: number
          ticket_number: number
          tickets: number
          tickets_in_round: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          draw_id: string
          position: number
          ticket_number: number
          tickets: number
          tickets_in_round: number
          user_id: string
        }
        Update: {
          created_at?: string
          draw_id?: string
          position?: number
          ticket_number?: number
          tickets?: number
          tickets_in_round?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "beta_draw_winners_draw_id_fkey"
            columns: ["draw_id"]
            isOneToOne: false
            referencedRelation: "beta_draws"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "beta_draw_winners_draw_id_user_id_fkey"
            columns: ["draw_id", "user_id"]
            isOneToOne: false
            referencedRelation: "beta_draw_entries"
            referencedColumns: ["draw_id", "user_id"]
          },
        ]
      }
      beta_draws: {
        Row: {
          admin_email: string
          admin_id: string
          created_at: string
          entrants: number
          id: string
          tickets: number
          winners: number
        }
        ComputedFields: never
        Insert: {
          admin_email: string
          admin_id: string
          created_at?: string
          entrants: number
          id: string
          tickets: number
          winners: number
        }
        Update: {
          admin_email?: string
          admin_id?: string
          created_at?: string
          entrants?: number
          id?: string
          tickets?: number
          winners?: number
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
          discord_name: string | null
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
          discord_name?: string | null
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
          discord_name?: string | null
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
      feature_access: {
        Row: {
          feature: string
          is_public: boolean
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          feature: string
          is_public?: boolean
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          feature?: string
          is_public?: boolean
          updated_at?: string
          updated_by?: string | null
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
      partner_inquiries: {
        Row: {
          community: string
          created_at: string
          email: string
          id: string
          kind: string
          link: string | null
          message: string
          name: string
          status: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          community: string
          created_at?: string
          email: string
          id?: string
          kind: string
          link?: string | null
          message: string
          name: string
          status?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          community?: string
          created_at?: string
          email?: string
          id?: string
          kind?: string
          link?: string | null
          message?: string
          name?: string
          status?: string
          updated_at?: string
          updated_by?: string | null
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
          is_official: boolean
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
          is_official?: boolean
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
          is_official?: boolean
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
      server_activity: {
        Row: {
          actor_id: string | null
          created_at: string
          detail: string
          id: number
          kind: string
          server_id: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          created_at?: string
          detail?: string
          id?: never
          kind: string
          server_id: string
        }
        Update: {
          actor_id?: string | null
          created_at?: string
          detail?: string
          id?: never
          kind?: string
          server_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "server_activity_server_id_fkey"
            columns: ["server_id"]
            isOneToOne: false
            referencedRelation: "servers"
            referencedColumns: ["id"]
          },
        ]
      }
      server_agent_sessions: {
        Row: {
          agent_version: string
          capabilities: string[]
          created_at: string
          expires_at: string
          protocol: number
          revoked_at: string | null
          server_id: string
          token_digest: string
          window_count: number
          window_start: string
        }
        ComputedFields: never
        Insert: {
          agent_version: string
          capabilities?: string[]
          created_at?: string
          expires_at: string
          protocol: number
          revoked_at?: string | null
          server_id: string
          token_digest: string
          window_count?: number
          window_start?: string
        }
        Update: {
          agent_version?: string
          capabilities?: string[]
          created_at?: string
          expires_at?: string
          protocol?: number
          revoked_at?: string | null
          server_id?: string
          token_digest?: string
          window_count?: number
          window_start?: string
        }
        Relationships: [
          {
            foreignKeyName: "server_agent_sessions_server_id_fkey"
            columns: ["server_id"]
            isOneToOne: true
            referencedRelation: "servers"
            referencedColumns: ["id"]
          },
        ]
      }
      server_commands: {
        Row: {
          acked_at: string | null
          created_at: string
          delivered_at: string | null
          deliveries: number
          detail: string
          expires_at: string
          id: string
          kind: string
          payload: NonNullable<Json>
          requested_by: string
          result: string | null
          server_id: string
        }
        ComputedFields: never
        Insert: {
          acked_at?: string | null
          created_at?: string
          delivered_at?: string | null
          deliveries?: number
          detail?: string
          expires_at: string
          id?: string
          kind: string
          payload?: NonNullable<Json>
          requested_by: string
          result?: string | null
          server_id: string
        }
        Update: {
          acked_at?: string | null
          created_at?: string
          delivered_at?: string | null
          deliveries?: number
          detail?: string
          expires_at?: string
          id?: string
          kind?: string
          payload?: NonNullable<Json>
          requested_by?: string
          result?: string | null
          server_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "server_commands_server_id_fkey"
            columns: ["server_id"]
            isOneToOne: false
            referencedRelation: "servers"
            referencedColumns: ["id"]
          },
        ]
      }
      server_favourites: {
        Row: {
          account_id: string
          created_at: string
          server_id: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          created_at?: string
          server_id: string
        }
        Update: {
          account_id?: string
          created_at?: string
          server_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "server_favourites_server_id_fkey"
            columns: ["server_id"]
            isOneToOne: false
            referencedRelation: "servers"
            referencedColumns: ["id"]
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
      server_metric_samples: {
        Row: {
          active_players: number
          capacity: number
          reserved_seats: number
          sampled_at: string
          server_id: string
          tick_rate: number | null
        }
        ComputedFields: never
        Insert: {
          active_players: number
          capacity: number
          reserved_seats: number
          sampled_at: string
          server_id: string
          tick_rate?: number | null
        }
        Update: {
          active_players?: number
          capacity?: number
          reserved_seats?: number
          sampled_at?: string
          server_id?: string
          tick_rate?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "server_metric_samples_server_id_fkey"
            columns: ["server_id"]
            isOneToOne: false
            referencedRelation: "servers"
            referencedColumns: ["id"]
          },
        ]
      }
      server_player_tickets: {
        Row: {
          account_id: string
          created_at: string
          expires_at: string
          server_id: string
          ticket_hash: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          created_at?: string
          expires_at: string
          server_id: string
          ticket_hash: string
        }
        Update: {
          account_id?: string
          created_at?: string
          expires_at?: string
          server_id?: string
          ticket_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "server_player_tickets_server_id_fkey"
            columns: ["server_id"]
            isOneToOne: false
            referencedRelation: "servers"
            referencedColumns: ["id"]
          },
        ]
      }
      server_players: {
        Row: {
          account_id: string
          online: boolean
          ping: number | null
          roster_id: number | null
          seen_at: string | null
          server_id: string
          verified_at: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          online?: boolean
          ping?: number | null
          roster_id?: number | null
          seen_at?: string | null
          server_id: string
          verified_at?: string
        }
        Update: {
          account_id?: string
          online?: boolean
          ping?: number | null
          roster_id?: number | null
          seen_at?: string | null
          server_id?: string
          verified_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "server_players_server_id_fkey"
            columns: ["server_id"]
            isOneToOne: false
            referencedRelation: "servers"
            referencedColumns: ["id"]
          },
        ]
      }
      server_staff: {
        Row: {
          accepted_at: string | null
          account_id: string
          created_at: string
          invited_by: string
          permissions: string[]
          server_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          account_id: string
          created_at?: string
          invited_by: string
          permissions: string[]
          server_id: string
          status?: string
        }
        Update: {
          accepted_at?: string | null
          account_id?: string
          created_at?: string
          invited_by?: string
          permissions?: string[]
          server_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "server_staff_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "server_staff_server_id_fkey"
            columns: ["server_id"]
            isOneToOne: false
            referencedRelation: "servers"
            referencedColumns: ["id"]
          },
        ]
      }
      server_staff_attempts: {
        Row: {
          account_id: string
          hits: number
          window_start: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          hits?: number
          window_start: string
        }
        Update: {
          account_id?: string
          hits?: number
          window_start?: string
        }
        Relationships: []
      }
      server_status: {
        Row: {
          active_players: number
          address: string | null
          capacity: number
          heartbeat_at: string
          name: string
          reserved_seats: number
          rooms: NonNullable<Json>
          server_id: string
          tick_rate: number | null
        }
        ComputedFields: never
        Insert: {
          active_players?: number
          address?: string | null
          capacity?: number
          heartbeat_at: string
          name?: string
          reserved_seats?: number
          rooms?: NonNullable<Json>
          server_id: string
          tick_rate?: number | null
        }
        Update: {
          active_players?: number
          address?: string | null
          capacity?: number
          heartbeat_at?: string
          name?: string
          reserved_seats?: number
          rooms?: NonNullable<Json>
          server_id?: string
          tick_rate?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "server_status_server_id_fkey"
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
      admin_activity: {
        Args: { _category: string; _limit: number; _offset: number }
        Returns: {
          at: string
          category: string
          detail: string
          id: string
          kind: string
          who: string
        }[]
      }
      admin_beta_tickets: {
        Args: { _ids: string[] }
        Returns: {
          account_id: string
          tickets: number
        }[]
      }
      admin_discord_status: {
        Args: { _ids: string[] }
        Returns: {
          account_id: string
          checked_at: string
          discord_name: string
          member: boolean
        }[]
      }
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
      admin_live_visits: { Args: Record<PropertyKey, never>; Returns: Json }
      admin_qualified_invites: {
        Args: { _ids: string[] }
        Returns: {
          account_id: string
          qualified: number
        }[]
      }
      admin_signup_stats: { Args: Record<PropertyKey, never>; Returns: Json }
      beta_account: { Args: Record<PropertyKey, never>; Returns: Json }
      beta_approve: {
        Args: { _admin: string; _user: string }
        Returns: boolean
      }
      beta_bonus_set: {
        Args: { _admin: string; _enabled: boolean }
        Returns: boolean
      }
      beta_draw_overview: { Args: { _admin: string }; Returns: Json }
      beta_draw_recheck_claim: {
        Args: { _admin: string; _limit: number }
        Returns: {
          guild_id: string
          tokens_cipher: string
          user_id: string
        }[]
      }
      beta_draw_run: {
        Args: { _admin: string; _request: string; _winners: number }
        Returns: Json
      }
      beta_onboarding_save: {
        Args: { _done: boolean; _skipped: boolean; _step: number }
        Returns: boolean
      }
      beta_signup_rules_start: { Args: { _admin: string }; Returns: string }
      beta_tickets: { Args: Record<PropertyKey, never>; Returns: Json }
      can_download_tester_build: {
        Args: Record<PropertyKey, never>
        Returns: boolean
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
      discord_role_claim: {
        Args: { _limit: number; _user?: string }
        Returns: {
          desired: boolean
          discord_id: string
        }[]
      }
      discord_role_seen: {
        Args: { _present: boolean; _user: string }
        Returns: undefined
      }
      discord_role_settle: {
        Args: {
          _desired: boolean
          _discord: string
          _error: string
          _retry_seconds: number
        }
        Returns: boolean
      }
      discord_role_state: { Args: { _user: string }; Returns: string }
      discord_sync_claim: {
        Args: { _limit: number }
        Returns: {
          guild_id: string
          tokens_cipher: string
          user_id: string
        }[]
      }
      feature_access_set: {
        Args: {
          _admin: string
          _email: string
          _feature: string
          _public: boolean
        }
        Returns: string
      }
      feature_allowed: { Args: { _feature: string }; Returns: boolean }
      feature_allowed_for: {
        Args: { _account: string; _feature: string }
        Returns: boolean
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
      script_official_set: {
        Args: { _actor: string; _official: boolean; _script: string }
        Returns: boolean
      }
      server_access: {
        Args: { _account: string; _server: string }
        Returns: string[]
      }
      server_agent_ack: {
        Args: {
          _command: string
          _detail: string
          _result: string
          _token_digest: string
        }
        Returns: Json
      }
      server_agent_heartbeat: {
        Args: {
          _active: number
          _address: string
          _capacity: number
          _name: string
          _players: Json
          _reserved: number
          _rooms: Json
          _tick: number
          _token_digest: string
        }
        Returns: Json
      }
      server_agent_register: {
        Args: {
          _capabilities: string[]
          _protocol: number
          _token_digest: string
          _verifier: string
          _version: string
        }
        Returns: Json
      }
      server_agent_session: { Args: { _token_digest: string }; Returns: string }
      server_agent_verify_player: {
        Args: { _ticket_digest: string; _token_digest: string }
        Returns: Json
      }
      server_command_queue: {
        Args: { _actor: string; _kind: string; _payload: Json; _server: string }
        Returns: Json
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
      server_directory: { Args: { p_slug?: string }; Returns: Json }
      server_license_rotate: {
        Args: {
          _hint: string
          _owner: string
          _server: string
          _verifier: string
        }
        Returns: boolean
      }
      server_log: {
        Args: {
          _actor: string
          _detail: string
          _kind: string
          _server: string
        }
        Returns: undefined
      }
      server_metrics: {
        Args: { _actor: string; _server: string }
        Returns: Json
      }
      server_mode_max: { Args: { _mode: string }; Returns: number }
      server_online: { Args: { _server: string }; Returns: boolean }
      server_staff_action: {
        Args: {
          _action: string
          _actor: string
          _permissions: string[]
          _server: string
          _target: string
          _username: string
        }
        Returns: Json
      }
      site_visit_ping: {
        Args: {
          _country: string
          _device: string
          _id: string
          _leave: boolean
          _path: string
        }
        Returns: undefined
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
      sixm_rp_link: {
        Args: { p_action: string; p_payload: string; p_room: string }
        Returns: Json
      }
      sixm_server_ticket: { Args: { p_server: string }; Returns: string }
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
      welcome_email_claim: { Args: { _user: string }; Returns: string }
      welcome_email_done: { Args: { _user: string }; Returns: undefined }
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
