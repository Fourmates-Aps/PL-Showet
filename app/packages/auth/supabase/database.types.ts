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
    PostgrestVersion: "12.2.3 (519615d)"
  }
  public: {
    Tables: {
      club_backgrounds: {
        Row: {
          club: string
          image: string | null
          updated_at: string
        }
        Insert: {
          club: string
          image?: string | null
          updated_at?: string
        }
        Update: {
          club?: string
          image?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      clubs: {
        Row: {
          active: boolean
          background_from: string
          background_opacity: number | null
          background_to: string
          code: string
          created_at: string
          foreground: string
          league: string | null
          long_name: string
          name: string
          sort_order: number
          submission: string | null
          updated_at: string
        }
        Insert: {
          active?: boolean
          background_from: string
          background_opacity?: number | null
          background_to: string
          code: string
          created_at?: string
          foreground: string
          league?: string | null
          long_name: string
          name: string
          sort_order?: number
          submission?: string | null
          updated_at?: string
        }
        Update: {
          active?: boolean
          background_from?: string
          background_opacity?: number | null
          background_to?: string
          code?: string
          created_at?: string
          foreground?: string
          league?: string | null
          long_name?: string
          name?: string
          sort_order?: number
          submission?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      collections: {
        Row: {
          blurhash: string | null
          created_at: string
          description: string | null
          featured: boolean
          id: string
          image: string | null
          message: string | null
          name: string | null
          sort_order: number
        }
        Insert: {
          blurhash?: string | null
          created_at?: string
          description?: string | null
          featured?: boolean
          id: string
          image?: string | null
          message?: string | null
          name?: string | null
          sort_order?: number
        }
        Update: {
          blurhash?: string | null
          created_at?: string
          description?: string | null
          featured?: boolean
          id?: string
          image?: string | null
          message?: string | null
          name?: string | null
          sort_order?: number
        }
        Relationships: []
      }
      config: {
        Row: {
          environment: Database["public"]["Enums"]["Environment"]
          isContactSupportEnabled: boolean
          isInAppPurchasesEnabled: boolean
          isNotificationsEnabled: boolean
          minimumRecommendedVersion: string | null
          minimumRequiredVersion: string | null
          shouldDisplayFixtures: boolean
          shouldDisplayFixturesStatOverview: boolean
          shouldDisplayHighlights: boolean
          shouldDisplayProfileSubmissions: boolean
        }
        Insert: {
          environment: Database["public"]["Enums"]["Environment"]
          isContactSupportEnabled?: boolean
          isInAppPurchasesEnabled?: boolean
          isNotificationsEnabled?: boolean
          minimumRecommendedVersion?: string | null
          minimumRequiredVersion?: string | null
          shouldDisplayFixtures?: boolean
          shouldDisplayFixturesStatOverview?: boolean
          shouldDisplayHighlights?: boolean
          shouldDisplayProfileSubmissions?: boolean
        }
        Update: {
          environment?: Database["public"]["Enums"]["Environment"]
          isContactSupportEnabled?: boolean
          isInAppPurchasesEnabled?: boolean
          isNotificationsEnabled?: boolean
          minimumRecommendedVersion?: string | null
          minimumRequiredVersion?: string | null
          shouldDisplayFixtures?: boolean
          shouldDisplayFixturesStatOverview?: boolean
          shouldDisplayHighlights?: boolean
          shouldDisplayProfileSubmissions?: boolean
        }
        Relationships: []
      }
      content: {
        Row: {
          blurhash: string | null
          collection: string | null
          content_type: Database["public"]["Enums"]["ContentType"]
          created_at: string
          description: string | null
          duration: number
          episode: number | null
          featured: boolean
          hidden: boolean
          id: number
          image: string | null
          orientation: Database["public"]["Enums"]["Orientation"]
          playback_id: string
          premium: boolean
          published: boolean
          season: number | null
          audio_bytes: number | null
          preview_asset_id: string | null
          preview_playback_id: string | null
          preview_seconds: number
          public_revoked_at: string | null
          signed_playback_id: string | null
          tag: string | null
          title: string
          type: Database["public"]["Enums"]["DisplayType"]
          video_playback_id: string | null
          video_premium: boolean
          video_signed_playback_id: string | null
        }
        Insert: {
          blurhash?: string | null
          collection?: string | null
          content_type?: Database["public"]["Enums"]["ContentType"]
          created_at?: string
          description?: string | null
          duration: number
          episode?: number | null
          featured?: boolean
          hidden?: boolean
          id?: number
          image?: string | null
          orientation?: Database["public"]["Enums"]["Orientation"]
          playback_id: string
          premium?: boolean
          published?: boolean
          season?: number | null
          audio_bytes?: number | null
          preview_asset_id?: string | null
          preview_playback_id?: string | null
          preview_seconds?: number
          public_revoked_at?: string | null
          signed_playback_id?: string | null
          tag?: string | null
          title: string
          type: Database["public"]["Enums"]["DisplayType"]
          video_playback_id?: string | null
          video_premium?: boolean
          video_signed_playback_id?: string | null
        }
        Update: {
          blurhash?: string | null
          collection?: string | null
          content_type?: Database["public"]["Enums"]["ContentType"]
          created_at?: string
          description?: string | null
          duration?: number
          episode?: number | null
          featured?: boolean
          hidden?: boolean
          id?: number
          image?: string | null
          orientation?: Database["public"]["Enums"]["Orientation"]
          playback_id?: string
          premium?: boolean
          published?: boolean
          season?: number | null
          audio_bytes?: number | null
          preview_asset_id?: string | null
          preview_playback_id?: string | null
          preview_seconds?: number
          public_revoked_at?: string | null
          signed_playback_id?: string | null
          tag?: string | null
          title?: string
          type?: Database["public"]["Enums"]["DisplayType"]
          video_playback_id?: string | null
          video_premium?: boolean
          video_signed_playback_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "content_collection_fkey"
            columns: ["collection"]
            isOneToOne: false
            referencedRelation: "collections"
            referencedColumns: ["id"]
          },
        ]
      }
      discount_codes: {
        Row: {
          active: boolean
          code: string | null
          created_at: string
          headline: string
          href: string | null
          id: string
          image: string | null
          image_mode: string
          name: string
          sort_order: number
        }
        Insert: {
          active?: boolean
          code?: string | null
          created_at?: string
          headline: string
          href?: string | null
          id?: string
          image?: string | null
          image_mode?: string
          name: string
          sort_order?: number
        }
        Update: {
          active?: boolean
          code?: string | null
          created_at?: string
          headline?: string
          href?: string | null
          id?: string
          image?: string | null
          image_mode?: string
          name?: string
          sort_order?: number
        }
        Relationships: []
      }
      draw_results: {
        Row: {
          audit_log: Json
          executed_at: string
          id: string
          prize_id: string
          random_seed: string | null
          winner_email: string | null
          winner_name: string | null
          winner_user_id: string | null
        }
        Insert: {
          audit_log?: Json
          executed_at?: string
          id?: string
          prize_id: string
          random_seed?: string | null
          winner_email?: string | null
          winner_name?: string | null
          winner_user_id?: string | null
        }
        Update: {
          audit_log?: Json
          executed_at?: string
          id?: string
          prize_id?: string
          random_seed?: string | null
          winner_email?: string | null
          winner_name?: string | null
          winner_user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "draw_results_prize_id_fkey"
            columns: ["prize_id"]
            isOneToOne: true
            referencedRelation: "prizes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "draw_results_winner_user_id_fkey"
            columns: ["winner_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      draws: {
        Row: {
          created_at: string
          email: string
          id: number
          type: Database["public"]["Enums"]["DrawType"]
          user_id: string
        }
        Insert: {
          created_at?: string
          email?: string
          id?: number
          type?: Database["public"]["Enums"]["DrawType"]
          user_id: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: number
          type?: Database["public"]["Enums"]["DrawType"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "draws_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      feedback: {
        Row: {
          allow_contact: boolean
          created_at: string
          did_contact: boolean
          id: number
          message: string
          user_id: string | null
        }
        Insert: {
          allow_contact?: boolean
          created_at?: string
          did_contact?: boolean
          id?: number
          message: string
          user_id?: string | null
        }
        Update: {
          allow_contact?: boolean
          created_at?: string
          did_contact?: boolean
          id?: number
          message?: string
          user_id?: string | null
        }
        Relationships: []
      }
      fixtures_leagues: {
        Row: {
          created_at: string
          defending_champion_pl: string | null
          host: string | null
          id: string
          name: string
          password: string
        }
        Insert: {
          created_at?: string
          defending_champion_pl?: string | null
          host?: string | null
          id?: string
          name: string
          password: string
        }
        Update: {
          created_at?: string
          defending_champion_pl?: string | null
          host?: string | null
          id?: string
          name?: string
          password?: string
        }
        Relationships: [
          {
            foreignKeyName: "fixtures_leagues_defending_champion_pl_fkey"
            columns: ["defending_champion_pl"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      fixtures_matches: {
        Row: {
          away: string
          away_score: number
          home: string
          home_score: number
          id: string
          motw: boolean
          round_id: string
          round_number: number
          score_locked: boolean
          season_id: string
          sportmonks_id: number
          starts_at: string
          state: number
        }
        Insert: {
          away?: string
          away_score?: number
          home?: string
          home_score?: number
          id?: string
          motw?: boolean
          round_id: string
          round_number?: number
          score_locked?: boolean
          season_id?: string
          sportmonks_id: number
          starts_at: string
          state?: number
        }
        Update: {
          away?: string
          away_score?: number
          home?: string
          home_score?: number
          id?: string
          motw?: boolean
          round_id?: string
          round_number?: number
          score_locked?: boolean
          season_id?: string
          sportmonks_id?: number
          starts_at?: string
          state?: number
        }
        Relationships: [
          {
            foreignKeyName: "fixtures_matches_round_id_fkey"
            columns: ["round_id"]
            isOneToOne: false
            referencedRelation: "admin_stats_fixtures_rounds"
            referencedColumns: ["round_id"]
          },
          {
            foreignKeyName: "fixtures_matches_round_id_fkey"
            columns: ["round_id"]
            isOneToOne: false
            referencedRelation: "fixtures_rounds"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fixtures_matches_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "fixtures_seasons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fixtures_matches_season_round_fkey"
            columns: ["season_id", "round_number"]
            isOneToOne: false
            referencedRelation: "admin_stats_fixtures_rounds"
            referencedColumns: ["season_id", "round_number"]
          },
          {
            foreignKeyName: "fixtures_matches_season_round_fkey"
            columns: ["season_id", "round_number"]
            isOneToOne: false
            referencedRelation: "fixtures_rounds"
            referencedColumns: ["season_id", "number"]
          },
        ]
      }
      fixtures_prizes: {
        Row: {
          image: string | null
          link: string | null
          name: string
          price: string | null
          round_number: number
          season_id: string
        }
        Insert: {
          image?: string | null
          link?: string | null
          name: string
          price?: string | null
          round_number: number
          season_id: string
        }
        Update: {
          image?: string | null
          link?: string | null
          name?: string
          price?: string | null
          round_number?: number
          season_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fixtures_prizes_season_round_fkey"
            columns: ["season_id", "round_number"]
            isOneToOne: true
            referencedRelation: "admin_stats_fixtures_rounds"
            referencedColumns: ["season_id", "round_number"]
          },
          {
            foreignKeyName: "fixtures_prizes_season_round_fkey"
            columns: ["season_id", "round_number"]
            isOneToOne: true
            referencedRelation: "fixtures_rounds"
            referencedColumns: ["season_id", "number"]
          },
        ]
      }
      fixtures_player_votes: {
        Row: {
          created_at: string
          player_id: string
          round_id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          player_id: string
          round_id: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          player_id?: string
          round_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fixtures_player_votes_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "fixtures_round_players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fixtures_player_votes_round_id_fkey"
            columns: ["round_id"]
            isOneToOne: false
            referencedRelation: "fixtures_rounds"
            referencedColumns: ["id"]
          },
        ]
      }
      fixtures_round_players: {
        Row: {
          club: string
          created_at: string
          id: string
          image_url: string | null
          jersey_number: number | null
          match_id: string
          name: string
          position: string | null
          round_id: string
          sportmonks_player_id: number
        }
        Insert: {
          club: string
          created_at?: string
          id?: string
          image_url?: string | null
          jersey_number?: number | null
          match_id: string
          name: string
          position?: string | null
          round_id: string
          sportmonks_player_id: number
        }
        Update: {
          club?: string
          created_at?: string
          id?: string
          image_url?: string | null
          jersey_number?: number | null
          match_id?: string
          name?: string
          position?: string | null
          round_id?: string
          sportmonks_player_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "fixtures_round_players_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "fixtures_matches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fixtures_round_players_round_id_fkey"
            columns: ["round_id"]
            isOneToOne: false
            referencedRelation: "fixtures_rounds"
            referencedColumns: ["id"]
          },
        ]
      }
      fixtures_rounds: {
        Row: {
          active: boolean
          ends_at: string
          id: string
          number: number
          player_vote_closes_at: string | null
          player_vote_open: boolean
          published: boolean
          season_id: string
          starts_at: string
        }
        Insert: {
          active?: boolean
          ends_at: string
          id?: string
          number?: number
          player_vote_closes_at?: string | null
          player_vote_open?: boolean
          published?: boolean
          season_id?: string
          starts_at?: string
        }
        Update: {
          active?: boolean
          ends_at?: string
          id?: string
          number?: number
          player_vote_closes_at?: string | null
          player_vote_open?: boolean
          published?: boolean
          season_id?: string
          starts_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "fixtures_rounds_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "fixtures_seasons"
            referencedColumns: ["id"]
          },
        ]
      }
      fixtures_seasons: {
        Row: {
          active: boolean
          created_at: string
          ends_at: string
          id: string
          name: string
          published: boolean
          sportmonks_id: number
          starts_at: string
          tournament_id: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          ends_at: string
          id?: string
          name: string
          published?: boolean
          sportmonks_id: number
          starts_at: string
          tournament_id: string
        }
        Update: {
          active?: boolean
          created_at?: string
          ends_at?: string
          id?: string
          name?: string
          published?: boolean
          sportmonks_id?: number
          starts_at?: string
          tournament_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fixtures_seasons_tournament_id_fkey"
            columns: ["tournament_id"]
            isOneToOne: false
            referencedRelation: "fixtures_tournaments"
            referencedColumns: ["id"]
          },
        ]
      }
      fixtures_stats: {
        Row: {
          overall_rank: number
          points: number
          rank: number
          round_number: number
          season_id: string
          total_points: number
          user_id: string
        }
        Insert: {
          overall_rank: number
          points?: number
          rank?: number
          round_number?: number
          season_id: string
          total_points: number
          user_id: string
        }
        Update: {
          overall_rank?: number
          points?: number
          rank?: number
          round_number?: number
          season_id?: string
          total_points?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fixtures_stats_season_round_fkey"
            columns: ["season_id", "round_number"]
            isOneToOne: false
            referencedRelation: "admin_stats_fixtures_rounds"
            referencedColumns: ["season_id", "round_number"]
          },
          {
            foreignKeyName: "fixtures_stats_season_round_fkey"
            columns: ["season_id", "round_number"]
            isOneToOne: false
            referencedRelation: "fixtures_rounds"
            referencedColumns: ["season_id", "number"]
          },
          {
            foreignKeyName: "fixtures_stats_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      fixtures_submissions: {
        Row: {
          away_score: number
          home_score: number
          match_id: string
          points: number
          updated_at: string
          user_id: string
        }
        Insert: {
          away_score?: number
          home_score?: number
          match_id: string
          points?: number
          updated_at?: string
          user_id?: string
        }
        Update: {
          away_score?: number
          home_score?: number
          match_id?: string
          points?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fixtures_submissions_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "fixtures_matches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fixtures_submissions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      fixtures_tournaments: {
        Row: {
          active: boolean
          created_at: string
          defending_champion: string | null
          id: string
          max_matches_per_round: number
          min_matches_per_round: number
          name: string
          round_interval: number | null
          sportmonks_id: number
        }
        Insert: {
          active?: boolean
          created_at?: string
          defending_champion?: string | null
          id?: string
          max_matches_per_round?: number
          min_matches_per_round?: number
          name: string
          round_interval?: number | null
          sportmonks_id: number
        }
        Update: {
          active?: boolean
          created_at?: string
          defending_champion?: string | null
          id?: string
          max_matches_per_round?: number
          min_matches_per_round?: number
          name?: string
          round_interval?: number | null
          sportmonks_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "fixtures_tournaments_defending_champion_fkey"
            columns: ["defending_champion"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      follows: {
        Row: {
          created_at: string | null
          follower_id: string
          following_id: string
        }
        Insert: {
          created_at?: string | null
          follower_id?: string
          following_id: string
        }
        Update: {
          created_at?: string | null
          follower_id?: string
          following_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "follows_follower_id_fkey"
            columns: ["follower_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "follows_following_id_fkey"
            columns: ["following_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      legacy_subscriptions: {
        Row: {
          amount: number
          customer_id: string
          first_period_start_date: string | null
          next_period_start_date: string | null
          payment_id: string
          payment_method: string
          renewals: number
          renewing: boolean
          start_date: string | null
          state: string | null
          subscription_id: string
          user_id: string
        }
        Insert: {
          amount?: number
          customer_id: string
          first_period_start_date?: string | null
          next_period_start_date?: string | null
          payment_id: string
          payment_method: string
          renewals?: number
          renewing?: boolean
          start_date?: string | null
          state?: string | null
          subscription_id: string
          user_id?: string
        }
        Update: {
          amount?: number
          customer_id?: string
          first_period_start_date?: string | null
          next_period_start_date?: string | null
          payment_id?: string
          payment_method?: string
          renewals?: number
          renewing?: boolean
          start_date?: string | null
          state?: string | null
          subscription_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "legacy_subscriptions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          expo_push_tokens: string[] | null
          fixtures_before_match_start: boolean
          fixtures_correct_result: boolean
          fixtures_deadline: boolean
          fixtures_new_round: boolean
          fixtures_round_summary: boolean
          new_episode: boolean
          prize_draw_result: boolean
          prize_draw_soon: boolean
          promotional: boolean
          user_id: string
        }
        Insert: {
          expo_push_tokens?: string[] | null
          fixtures_before_match_start?: boolean
          fixtures_correct_result?: boolean
          fixtures_deadline?: boolean
          fixtures_new_round?: boolean
          fixtures_round_summary?: boolean
          new_episode?: boolean
          prize_draw_result?: boolean
          prize_draw_soon?: boolean
          promotional?: boolean
          user_id?: string
        }
        Update: {
          expo_push_tokens?: string[] | null
          fixtures_before_match_start?: boolean
          fixtures_correct_result?: boolean
          fixtures_deadline?: boolean
          fixtures_new_round?: boolean
          fixtures_round_summary?: boolean
          new_episode?: boolean
          prize_draw_result?: boolean
          prize_draw_soon?: boolean
          promotional?: boolean
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_user_id_fkey1"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications_logs: {
        Row: {
          created_at: string
          errors: number
          id: number
          payload: Json | null
          sent: number
          type: string
        }
        Insert: {
          created_at?: string
          errors?: number
          id?: number
          payload?: Json | null
          sent?: number
          type: string
        }
        Update: {
          created_at?: string
          errors?: number
          id?: number
          payload?: Json | null
          sent?: number
          type?: string
        }
        Relationships: []
      }
      prizes: {
        Row: {
          created_at: string
          description: string
          draw_soon_notified_at: string | null
          draw_time: string
          id: string
          image: string | null
          result_notified_at: string | null
          status: Database["public"]["Enums"]["PrizeStatus"]
          title: string
        }
        Insert: {
          created_at?: string
          description?: string
          draw_soon_notified_at?: string | null
          draw_time: string
          id?: string
          image?: string | null
          result_notified_at?: string | null
          status?: Database["public"]["Enums"]["PrizeStatus"]
          title: string
        }
        Update: {
          created_at?: string
          description?: string
          draw_soon_notified_at?: string | null
          draw_time?: string
          id?: string
          image?: string | null
          result_notified_at?: string | null
          status?: Database["public"]["Enums"]["PrizeStatus"]
          title?: string
        }
        Relationships: []
      }
      member_feed_keys: {
        Row: {
          created_at: string
          key: string
          last_used_at: string | null
          rotated_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          key: string
          last_used_at?: string | null
          rotated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          key?: string
          last_used_at?: string | null
          rotated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "member_feed_keys_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          birth_year: number | null
          created_at: string | null
          email: string | null
          fan_of: string | null
          fan_since: number | null
          followers: number
          following: number
          full_name: string | null
          id: string
          is_legacy_member: boolean
          is_member: boolean
          legacy_uid: string | null
          migrated: boolean
          public_name: string
          updated_at: string | null
          username: string | null
        }
        Insert: {
          avatar_url?: string | null
          birth_year?: number | null
          created_at?: string | null
          email?: string | null
          fan_of?: string | null
          fan_since?: number | null
          followers?: number
          following?: number
          full_name?: string | null
          id: string
          is_legacy_member?: boolean
          is_member?: boolean
          legacy_uid?: string | null
          migrated?: boolean
          public_name?: string
          updated_at?: string | null
          username?: string | null
        }
        Update: {
          avatar_url?: string | null
          birth_year?: number | null
          created_at?: string | null
          email?: string | null
          fan_of?: string | null
          fan_since?: number | null
          followers?: number
          following?: number
          full_name?: string | null
          id?: string
          is_legacy_member?: boolean
          is_member?: boolean
          legacy_uid?: string | null
          migrated?: boolean
          public_name?: string
          updated_at?: string | null
          username?: string | null
        }
        Relationships: []
      }
      promotions: {
        Row: {
          created_at: string
          description: string
          href: string
          id: number
          image: string
          show_to_members: boolean
          show_to_non_members: boolean
          title: string
        }
        Insert: {
          created_at?: string
          description: string
          href: string
          id?: number
          image: string
          show_to_members?: boolean
          show_to_non_members?: boolean
          title: string
        }
        Update: {
          created_at?: string
          description?: string
          href?: string
          id?: number
          image?: string
          show_to_members?: boolean
          show_to_non_members?: boolean
          title?: string
        }
        Relationships: []
      }
      subscriptions: {
        Row: {
          auto_resume_date: string | null
          billing_issues_detected_at: string | null
          cancel_at_period_end: boolean | null
          created_at: string | null
          current_period_end: string | null
          current_period_start: string | null
          current_product_id: string | null
          current_store: string | null
          first_seen: string | null
          grace_period_expires_date: string | null
          is_sandbox: boolean | null
          management_url: string | null
          original_app_user_id: string | null
          ownership_type: string | null
          revenuecat_user_id: string
          status: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          auto_resume_date?: string | null
          billing_issues_detected_at?: string | null
          cancel_at_period_end?: boolean | null
          created_at?: string | null
          current_period_end?: string | null
          current_period_start?: string | null
          current_product_id?: string | null
          current_store?: string | null
          first_seen?: string | null
          grace_period_expires_date?: string | null
          is_sandbox?: boolean | null
          management_url?: string | null
          original_app_user_id?: string | null
          ownership_type?: string | null
          revenuecat_user_id: string
          status?: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          auto_resume_date?: string | null
          billing_issues_detected_at?: string | null
          cancel_at_period_end?: boolean | null
          created_at?: string | null
          current_period_end?: string | null
          current_period_start?: string | null
          current_product_id?: string | null
          current_store?: string | null
          first_seen?: string | null
          grace_period_expires_date?: string | null
          is_sandbox?: boolean | null
          management_url?: string | null
          original_app_user_id?: string | null
          ownership_type?: string | null
          revenuecat_user_id?: string
          status?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      support: {
        Row: {
          created_at: string
          id: string
          message: string
          type: Database["public"]["Enums"]["SupportType"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          message: string
          type: Database["public"]["Enums"]["SupportType"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          message?: string
          type?: Database["public"]["Enums"]["SupportType"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      admin_stats_fixtures_rounds: {
        Row: {
          round_id: string | null
          round_number: number | null
          season_id: string | null
          submissions: number | null
        }
        Relationships: [
          {
            foreignKeyName: "fixtures_rounds_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "fixtures_seasons"
            referencedColumns: ["id"]
          },
        ]
      }
      admin_stats_profiles_fan_of: {
        Row: {
          club: Database["public"]["Enums"]["Club"] | null
          total_profiles: number | null
        }
        Relationships: []
      }
      fixtures_lifetime_stats: {
        Row: {
          correct_outcomes: number | null
          correct_results: number | null
          points: number | null
          submissions: number | null
          user_id: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fixtures_submissions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      active_member_count: { Args: never; Returns: number }
      backfill_public_names: { Args: never; Returns: undefined }
      compute_public_name: { Args: { full_name: string }; Returns: string }
      count_total_unique_players: { Args: never; Returns: number }
      determine_defending_champion: {
        Args: { _season_id: string }
        Returns: undefined
      }
      execute_due_draws: { Args: never; Returns: number }
      get_league_current_round: {
        Args: { _league_id: string }
        Returns: {
          created_at: string
          id: string
          members: Json
          name: string
        }[]
      }
      get_league_round: {
        Args: { _league_id: string; _round_number: number; _season_id: string }
        Returns: {
          created_at: string
          defending_champion: string
          id: string
          members: Json
          name: string
        }[]
      }
      get_leagues_with_members: {
        Args: { _round_number: number; _season_id: string }
        Returns: {
          created_at: string
          defending_champion: string
          host: string
          id: string
          members: Json
          name: string
          password: string
        }[]
      }
      get_player_vote_winners: {
        Args: Record<PropertyKey, never>
        Returns: {
          club: string
          image_url: string | null
          jersey_number: number | null
          name: string
          player_id: string
          round_id: string
          round_number: number
          votes: number
        }[]
      }
      get_round_player_vote_stats: {
        Args: { _round_id: string }
        Returns: {
          club: string
          image_url: string | null
          is_my_pick: boolean
          jersey_number: number | null
          name: string
          player_id: string
          position: string | null
          sportmonks_player_id: number
          votes: number
        }[]
      }
      get_user_ids_for_before_match_start: {
        Args: never
        Returns: {
          expo_push_tokens: string[]
          user_id: string
        }[]
      }
      get_user_ids_for_correct_result_by_match: {
        Args: { _away_score: number; _home_score: number; _match_id: string }
        Returns: {
          expo_push_tokens: string[]
          user_id: string
        }[]
      }
      get_user_ids_for_custom_notification: {
        Args: { club?: string; type?: string }
        Returns: {
          expo_push_tokens: string[]
          user_id: string
        }[]
      }
      get_prize_draw_recipients: {
        Args: { _result: boolean }
        Returns: {
          expo_push_tokens: string[]
          user_id: string
        }[]
      }
      get_user_ids_for_deadline_by_round: {
        Args: { _round_number: number; _season_id: string }
        Returns: {
          expo_push_tokens: string[]
          has_submission: boolean
          is_member: boolean
          user_id: string
        }[]
      }
      get_user_ids_for_new_round: {
        Args: never
        Returns: {
          expo_push_tokens: string[]
          user_id: string
        }[]
      }
      get_user_ids_for_round_summary:
        | {
            Args: { _round_number: number; _season_id: string }
            Returns: {
              expo_push_tokens: string[]
              user_id: string
            }[]
          }
        | {
            Args: { _round_number: number; _season_id: string }
            Returns: {
              expo_push_tokens: string[]
              user_id: string
            }[]
          }
      is_email_registered: { Args: { email: string }; Returns: boolean }
      join_league: {
        Args: { id: string; password: string }
        Returns: undefined
      }
      leave_league: { Args: { _league_id: string }; Returns: undefined }
      process_match_after_update: {
        Args: { _match_id: string }
        Returns: undefined
      }
      recalculate_follow_counts: { Args: never; Returns: undefined }
      refresh_fixtures_leaderboards: { Args: never; Returns: undefined }
      refresh_leaderboards: { Args: never; Returns: undefined }
      update_expo_push_token: {
        Args: {
          _method: Database["public"]["Enums"]["push_token_method"]
          _token: string
          _user_id: string
        }
        Returns: string[]
      }
      update_fixtures_round_stats: {
        Args: { _round_number: number; _season_id: string }
        Returns: undefined
      }
      update_fixtures_stats_for_round_by_match_id: {
        Args: { _match_id: string }
        Returns: undefined
      }
      update_fixtures_stats_latest_round: { Args: never; Returns: undefined }
      update_submission_points: {
        Args: { _match_id: string }
        Returns: undefined
      }
      upload_avatar: {
        Args: { extension: string; image: string; mime_type: string }
        Returns: string
      }
    }
    Enums: {
      Club:
        | "ARS"
        | "AVL"
        | "BOU"
        | "BRE"
        | "BHA"
        | "BUR"
        | "CHE"
        | "CRY"
        | "EVE"
        | "FUL"
        | "IPS"
        | "LEE"
        | "LEI"
        | "LIV"
        | "LUT"
        | "MCI"
        | "MUN"
        | "NEW"
        | "NFO"
        | "SHU"
        | "SOU"
        | "STO"
        | "SUN"
        | "TOT"
        | "WAT"
        | "WHU"
        | "WOL"
        | "COV"
        | "HUL"
      ContentType: "Audio" | "Video"
      DisplayType: "Episode" | "Highlight"
      DrawType: "Weekly" | "Monthly"
      Environment: "Development" | "Staging" | "Production"
      Orientation: "Landscape" | "Portrait"
      PrizeStatus: "scheduled" | "drawing" | "completed" | "cancelled"
      push_token_method: "add" | "remove"
      SupportType: "general" | "technical"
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

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
      Club: [
        "ARS",
        "AVL",
        "BOU",
        "BRE",
        "BHA",
        "BUR",
        "CHE",
        "CRY",
        "EVE",
        "FUL",
        "IPS",
        "LEE",
        "LEI",
        "LIV",
        "LUT",
        "MCI",
        "MUN",
        "NEW",
        "NFO",
        "SHU",
        "SOU",
        "STO",
        "SUN",
        "TOT",
        "WAT",
        "WHU",
        "WOL",
        "COV",
        "HUL",
      ],
      ContentType: ["Audio", "Video"],
      DisplayType: ["Episode", "Highlight"],
      DrawType: ["Weekly", "Monthly"],
      Environment: ["Development", "Staging", "Production"],
      Orientation: ["Landscape", "Portrait"],
      PrizeStatus: ["scheduled", "drawing", "completed", "cancelled"],
      push_token_method: ["add", "remove"],
      SupportType: ["general", "technical"],
    },
  },
} as const
