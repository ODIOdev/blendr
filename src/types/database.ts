export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          email: string | null;
          full_name: string | null;
          phone: string | null;
          avatar_url: string | null;
          primary_role: Database['public']['Enums']['user_role'];
          timezone: string;
          locale: string;
          onboarding_completed: boolean;
          onboarding_path: Database['public']['Enums']['onboarding_path'] | null;
          onboarding_step: number;
          onboarding_draft: Json;
          preferred_language: string;
          city: string | null;
          state: string | null;
          search_radius_miles: number | null;
          service_interests: string[];
          notify_email: boolean;
          notify_sms: boolean;
          notify_push: boolean;
          notify_promotional: boolean;
          is_active: boolean;
          deleted_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          email?: string | null;
          full_name?: string | null;
          phone?: string | null;
          avatar_url?: string | null;
          primary_role?: Database['public']['Enums']['user_role'];
          timezone?: string;
          locale?: string;
          onboarding_completed?: boolean;
          onboarding_path?: Database['public']['Enums']['onboarding_path'] | null;
          onboarding_step?: number;
          onboarding_draft?: Json;
          preferred_language?: string;
          city?: string | null;
          state?: string | null;
          search_radius_miles?: number | null;
          service_interests?: string[];
          notify_email?: boolean;
          notify_sms?: boolean;
          notify_push?: boolean;
          notify_promotional?: boolean;
          is_active?: boolean;
          deleted_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          email?: string | null;
          full_name?: string | null;
          phone?: string | null;
          avatar_url?: string | null;
          primary_role?: Database['public']['Enums']['user_role'];
          timezone?: string;
          locale?: string;
          onboarding_completed?: boolean;
          onboarding_path?: Database['public']['Enums']['onboarding_path'] | null;
          onboarding_step?: number;
          onboarding_draft?: Json;
          preferred_language?: string;
          city?: string | null;
          state?: string | null;
          search_radius_miles?: number | null;
          service_interests?: string[];
          notify_email?: boolean;
          notify_sms?: boolean;
          notify_push?: boolean;
          notify_promotional?: boolean;
          is_active?: boolean;
          deleted_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      user_roles: {
        Row: {
          id: string;
          user_id: string;
          role: Database['public']['Enums']['user_role'];
          studio_id: string | null;
          granted_by: string | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          role?: Database['public']['Enums']['user_role'];
          studio_id?: string | null;
          granted_by?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          role?: Database['public']['Enums']['user_role'];
          studio_id?: string | null;
          granted_by?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      role_permissions: {
        Row: {
          id: string;
          role: Database['public']['Enums']['user_role'];
          permission_key: string;
          description: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          role?: Database['public']['Enums']['user_role'];
          permission_key?: string;
          description?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          role?: Database['public']['Enums']['user_role'];
          permission_key?: string;
          description?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      audit_logs: {
        Row: {
          id: string;
          actor_id: string | null;
          studio_id: string | null;
          action: string;
          entity_type: string;
          entity_id: string | null;
          ip_address: string | null;
          user_agent: string | null;
          metadata: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          actor_id?: string | null;
          studio_id?: string | null;
          action?: string;
          entity_type?: string;
          entity_id?: string | null;
          ip_address?: string | null;
          user_agent?: string | null;
          metadata?: Json;
          created_at?: string;
        };
        Update: {
          id?: string;
          actor_id?: string | null;
          studio_id?: string | null;
          action?: string;
          entity_type?: string;
          entity_id?: string | null;
          ip_address?: string | null;
          user_agent?: string | null;
          metadata?: Json;
          created_at?: string;
        };
        Relationships: [];
      };
      studios: {
        Row: {
          id: string;
          owner_id: string;
          name: string;
          slug: string;
          profession: Database['public']['Enums']['profession_type'];
          tagline: string | null;
          description: string | null;
          phone: string | null;
          email: string | null;
          website_url: string | null;
          timezone: string;
          currency: string;
          country: string;
          is_published: boolean;
          is_accepting_bookings: boolean;
          buffer_before_minutes: number;
          buffer_after_minutes: number;
          deposit_required: boolean;
          deposit_bps: number;
          cancellation_fee_bps: number;
          cancellation_window_hours: number;
          offers_mobile_service: boolean;
          social_links: Json;
          created_by: string | null;
          deleted_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          owner_id?: string;
          name?: string;
          slug?: string;
          profession?: Database['public']['Enums']['profession_type'];
          tagline?: string | null;
          description?: string | null;
          phone?: string | null;
          email?: string | null;
          website_url?: string | null;
          timezone?: string;
          currency?: string;
          country?: string;
          is_published?: boolean;
          is_accepting_bookings?: boolean;
          buffer_before_minutes?: number;
          buffer_after_minutes?: number;
          deposit_required?: boolean;
          deposit_bps?: number;
          cancellation_fee_bps?: number;
          cancellation_window_hours?: number;
          offers_mobile_service?: boolean;
          social_links?: Json;
          created_by?: string | null;
          deleted_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          owner_id?: string;
          name?: string;
          slug?: string;
          profession?: Database['public']['Enums']['profession_type'];
          tagline?: string | null;
          description?: string | null;
          phone?: string | null;
          email?: string | null;
          website_url?: string | null;
          timezone?: string;
          currency?: string;
          country?: string;
          is_published?: boolean;
          is_accepting_bookings?: boolean;
          buffer_before_minutes?: number;
          buffer_after_minutes?: number;
          deposit_required?: boolean;
          deposit_bps?: number;
          cancellation_fee_bps?: number;
          cancellation_window_hours?: number;
          offers_mobile_service?: boolean;
          social_links?: Json;
          created_by?: string | null;
          deleted_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      studio_members: {
        Row: {
          id: string;
          studio_id: string;
          user_id: string;
          role: Database['public']['Enums']['studio_member_role'];
          status: Database['public']['Enums']['studio_membership_status'];
          title: string | null;
          is_bookable: boolean;
          joined_at: string | null;
          created_by: string | null;
          deleted_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          studio_id?: string;
          user_id?: string;
          role?: Database['public']['Enums']['studio_member_role'];
          status?: Database['public']['Enums']['studio_membership_status'];
          title?: string | null;
          is_bookable?: boolean;
          joined_at?: string | null;
          created_by?: string | null;
          deleted_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          studio_id?: string;
          user_id?: string;
          role?: Database['public']['Enums']['studio_member_role'];
          status?: Database['public']['Enums']['studio_membership_status'];
          title?: string | null;
          is_bookable?: boolean;
          joined_at?: string | null;
          created_by?: string | null;
          deleted_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      studio_locations: {
        Row: {
          id: string;
          studio_id: string;
          name: string;
          address_line1: string;
          address_line2: string | null;
          city: string;
          state: string | null;
          postal_code: string | null;
          country: string;
          latitude: number | null;
          longitude: number | null;
          phone: string | null;
          is_primary: boolean;
          is_active: boolean;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          studio_id?: string;
          name?: string;
          address_line1?: string;
          address_line2?: string | null;
          city?: string;
          state?: string | null;
          postal_code?: string | null;
          country?: string;
          latitude?: number | null;
          longitude?: number | null;
          phone?: string | null;
          is_primary?: boolean;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          studio_id?: string;
          name?: string;
          address_line1?: string;
          address_line2?: string | null;
          city?: string;
          state?: string | null;
          postal_code?: string | null;
          country?: string;
          latitude?: number | null;
          longitude?: number | null;
          phone?: string | null;
          is_primary?: boolean;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Relationships: [];
      };
      studio_hours: {
        Row: {
          id: string;
          studio_id: string;
          location_id: string | null;
          day_of_week: number;
          opens_at: string;
          closes_at: string;
          is_closed: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          studio_id?: string;
          location_id?: string | null;
          day_of_week?: number;
          opens_at?: string;
          closes_at?: string;
          is_closed?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          studio_id?: string;
          location_id?: string | null;
          day_of_week?: number;
          opens_at?: string;
          closes_at?: string;
          is_closed?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      studio_settings: {
        Row: {
          id: string;
          studio_id: string;
          booking_lead_time_minutes: number;
          booking_horizon_days: number;
          auto_confirm_bookings: boolean;
          require_card_on_file: boolean;
          tip_suggestions_cents: number[];
          tips_to: "studio" | "staff";
          notify_email: boolean;
          notify_sms: boolean;
          branding: Json;
          feature_overrides: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          studio_id?: string;
          booking_lead_time_minutes?: number;
          booking_horizon_days?: number;
          auto_confirm_bookings?: boolean;
          require_card_on_file?: boolean;
          tip_suggestions_cents?: number[];
          tips_to?: "studio" | "staff";
          notify_email?: boolean;
          notify_sms?: boolean;
          branding?: Json;
          feature_overrides?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          studio_id?: string;
          booking_lead_time_minutes?: number;
          booking_horizon_days?: number;
          auto_confirm_bookings?: boolean;
          require_card_on_file?: boolean;
          tip_suggestions_cents?: number[];
          tips_to?: "studio" | "staff";
          notify_email?: boolean;
          notify_sms?: boolean;
          branding?: Json;
          feature_overrides?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      studio_images: {
        Row: {
          id: string;
          studio_id: string;
          storage_path: string;
          alt_text: string | null;
          sort_order: number;
          is_cover: boolean;
          created_by: string | null;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          studio_id?: string;
          storage_path?: string;
          alt_text?: string | null;
          sort_order?: number;
          is_cover?: boolean;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          studio_id?: string;
          storage_path?: string;
          alt_text?: string | null;
          sort_order?: number;
          is_cover?: boolean;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Relationships: [];
      };
      studio_categories: {
        Row: {
          id: string;
          slug: string;
          name: string;
          description: string | null;
          sort_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          slug?: string;
          name?: string;
          description?: string | null;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          slug?: string;
          name?: string;
          description?: string | null;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      studio_category_links: {
        Row: {
          studio_id: string;
          category_id: string;
          created_at: string;
        };
        Insert: {
          studio_id?: string;
          category_id?: string;
          created_at?: string;
        };
        Update: {
          studio_id?: string;
          category_id?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      staff_profiles: {
        Row: {
          id: string;
          studio_id: string;
          user_id: string;
          studio_member_id: string;
          display_name: string;
          bio: string | null;
          title: string | null;
          avatar_url: string | null;
          is_bookable: boolean;
          buffer_before_minutes: number | null;
          buffer_after_minutes: number | null;
          sort_order: number;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          studio_id?: string;
          user_id?: string;
          studio_member_id?: string;
          display_name?: string;
          bio?: string | null;
          title?: string | null;
          avatar_url?: string | null;
          is_bookable?: boolean;
          buffer_before_minutes?: number | null;
          buffer_after_minutes?: number | null;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          studio_id?: string;
          user_id?: string;
          studio_member_id?: string;
          display_name?: string;
          bio?: string | null;
          title?: string | null;
          avatar_url?: string | null;
          is_bookable?: boolean;
          buffer_before_minutes?: number | null;
          buffer_after_minutes?: number | null;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Relationships: [];
      };
      staff_services: {
        Row: {
          staff_profile_id: string;
          service_id: string;
          custom_price_cents: number | null;
          custom_duration_minutes: number | null;
          created_at: string;
        };
        Insert: {
          staff_profile_id?: string;
          service_id?: string;
          custom_price_cents?: number | null;
          custom_duration_minutes?: number | null;
          created_at?: string;
        };
        Update: {
          staff_profile_id?: string;
          service_id?: string;
          custom_price_cents?: number | null;
          custom_duration_minutes?: number | null;
          created_at?: string;
        };
        Relationships: [];
      };
      staff_locations: {
        Row: {
          staff_profile_id: string;
          location_id: string;
          created_at: string;
        };
        Insert: {
          staff_profile_id?: string;
          location_id?: string;
          created_at?: string;
        };
        Update: {
          staff_profile_id?: string;
          location_id?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      staff_availability: {
        Row: {
          id: string;
          staff_profile_id: string;
          location_id: string | null;
          day_of_week: number;
          start_time: string;
          end_time: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          staff_profile_id?: string;
          location_id?: string | null;
          day_of_week?: number;
          start_time?: string;
          end_time?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          staff_profile_id?: string;
          location_id?: string | null;
          day_of_week?: number;
          start_time?: string;
          end_time?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      staff_breaks: {
        Row: {
          id: string;
          staff_profile_id: string;
          day_of_week: number;
          start_time: string;
          end_time: string;
          label: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          staff_profile_id?: string;
          day_of_week?: number;
          start_time?: string;
          end_time?: string;
          label?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          staff_profile_id?: string;
          day_of_week?: number;
          start_time?: string;
          end_time?: string;
          label?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      blocked_time: {
        Row: {
          id: string;
          studio_id: string;
          staff_profile_id: string | null;
          location_id: string | null;
          starts_at: string;
          ends_at: string;
          reason: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          studio_id?: string;
          staff_profile_id?: string | null;
          location_id?: string | null;
          starts_at?: string;
          ends_at?: string;
          reason?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          studio_id?: string;
          staff_profile_id?: string | null;
          location_id?: string | null;
          starts_at?: string;
          ends_at?: string;
          reason?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      staff_invites: {
        Row: {
          id: string;
          studio_id: string;
          email: string;
          role: Database['public']['Enums']['studio_member_role'];
          token_hash: string;
          status: Database['public']['Enums']['invite_status'];
          invited_by: string | null;
          expires_at: string;
          accepted_at: string | null;
          accepted_user_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          studio_id?: string;
          email?: string;
          role?: Database['public']['Enums']['studio_member_role'];
          token_hash?: string;
          status?: Database['public']['Enums']['invite_status'];
          invited_by?: string | null;
          expires_at?: string;
          accepted_at?: string | null;
          accepted_user_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          studio_id?: string;
          email?: string;
          role?: Database['public']['Enums']['studio_member_role'];
          token_hash?: string;
          status?: Database['public']['Enums']['invite_status'];
          invited_by?: string | null;
          expires_at?: string;
          accepted_at?: string | null;
          accepted_user_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      service_categories: {
        Row: {
          id: string;
          studio_id: string;
          name: string;
          description: string | null;
          sort_order: number;
          is_active: boolean;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          studio_id?: string;
          name?: string;
          description?: string | null;
          sort_order?: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          studio_id?: string;
          name?: string;
          description?: string | null;
          sort_order?: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Relationships: [];
      };
      services: {
        Row: {
          id: string;
          studio_id: string;
          category_id: string | null;
          name: string;
          description: string | null;
          duration_minutes: number;
          price_cents: number;
          currency: string;
          buffer_before_minutes: number;
          buffer_after_minutes: number;
          deposit_cents: number;
          is_active: boolean;
          is_bookable_online: boolean;
          sort_order: number;
          created_by: string | null;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          studio_id?: string;
          category_id?: string | null;
          name?: string;
          description?: string | null;
          duration_minutes?: number;
          price_cents?: number;
          currency?: string;
          buffer_before_minutes?: number;
          buffer_after_minutes?: number;
          deposit_cents?: number;
          is_active?: boolean;
          is_bookable_online?: boolean;
          sort_order?: number;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          studio_id?: string;
          category_id?: string | null;
          name?: string;
          description?: string | null;
          duration_minutes?: number;
          price_cents?: number;
          currency?: string;
          buffer_before_minutes?: number;
          buffer_after_minutes?: number;
          deposit_cents?: number;
          is_active?: boolean;
          is_bookable_online?: boolean;
          sort_order?: number;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Relationships: [];
      };
      service_addons: {
        Row: {
          id: string;
          studio_id: string;
          service_id: string | null;
          name: string;
          description: string | null;
          duration_minutes: number;
          price_cents: number;
          currency: string;
          is_active: boolean;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          studio_id?: string;
          service_id?: string | null;
          name?: string;
          description?: string | null;
          duration_minutes?: number;
          price_cents?: number;
          currency?: string;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          studio_id?: string;
          service_id?: string | null;
          name?: string;
          description?: string | null;
          duration_minutes?: number;
          price_cents?: number;
          currency?: string;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Relationships: [];
      };
      service_variants: {
        Row: {
          id: string;
          service_id: string;
          name: string;
          duration_minutes: number | null;
          price_cents: number | null;
          is_active: boolean;
          sort_order: number;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          service_id?: string;
          name?: string;
          duration_minutes?: number | null;
          price_cents?: number | null;
          is_active?: boolean;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          service_id?: string;
          name?: string;
          duration_minutes?: number | null;
          price_cents?: number | null;
          is_active?: boolean;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Relationships: [];
      };
      service_images: {
        Row: {
          id: string;
          service_id: string;
          storage_path: string;
          alt_text: string | null;
          sort_order: number;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          service_id?: string;
          storage_path?: string;
          alt_text?: string | null;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          service_id?: string;
          storage_path?: string;
          alt_text?: string | null;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Relationships: [];
      };
      client_profiles: {
        Row: {
          id: string;
          user_id: string | null;
          full_name: string;
          email: string | null;
          phone: string | null;
          date_of_birth: string | null;
          notes_private: string | null;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          user_id?: string | null;
          full_name?: string;
          email?: string | null;
          phone?: string | null;
          date_of_birth?: string | null;
          notes_private?: string | null;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          user_id?: string | null;
          full_name?: string;
          email?: string | null;
          phone?: string | null;
          date_of_birth?: string | null;
          notes_private?: string | null;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Relationships: [];
      };
      client_notes: {
        Row: {
          id: string;
          studio_id: string;
          client_profile_id: string;
          author_id: string | null;
          body: string;
          is_pinned: boolean;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          studio_id?: string;
          client_profile_id?: string;
          author_id?: string | null;
          body?: string;
          is_pinned?: boolean;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          studio_id?: string;
          client_profile_id?: string;
          author_id?: string | null;
          body?: string;
          is_pinned?: boolean;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Relationships: [];
      };
      client_tags: {
        Row: {
          id: string;
          studio_id: string;
          name: string;
          color: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          studio_id?: string;
          name?: string;
          color?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          studio_id?: string;
          name?: string;
          color?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      studio_clients: {
        Row: {
          id: string;
          studio_id: string;
          client_profile_id: string;
          first_visit_at: string | null;
          last_visit_at: string | null;
          visit_count: number;
          lifetime_spend_cents: number;
          blocked: boolean;
          created_by: string | null;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          studio_id?: string;
          client_profile_id?: string;
          first_visit_at?: string | null;
          last_visit_at?: string | null;
          visit_count?: number;
          lifetime_spend_cents?: number;
          blocked?: boolean;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          studio_id?: string;
          client_profile_id?: string;
          first_visit_at?: string | null;
          last_visit_at?: string | null;
          visit_count?: number;
          lifetime_spend_cents?: number;
          blocked?: boolean;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Relationships: [];
      };
      studio_client_tags: {
        Row: {
          studio_client_id: string;
          tag_id: string;
          created_at: string;
        };
        Insert: {
          studio_client_id?: string;
          tag_id?: string;
          created_at?: string;
        };
        Update: {
          studio_client_id?: string;
          tag_id?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      favorites: {
        Row: {
          id: string;
          user_id: string;
          studio_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          studio_id?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          studio_id?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      appointments: {
        Row: {
          id: string;
          studio_id: string;
          location_id: string | null;
          client_profile_id: string;
          staff_profile_id: string;
          status: Database['public']['Enums']['appointment_status'];
          starts_at: string;
          ends_at: string;
          buffer_before_minutes: number;
          buffer_after_minutes: number;
          occupied_range: unknown;
          timezone: string;
          currency: string;
          subtotal_cents: number;
          discount_cents: number;
          deposit_cents: number;
          tip_cents: number;
          tax_cents: number;
          total_cents: number;
          amount_paid_cents: number;
          hold_expires_at: string | null;
          hold_status: Database['public']['Enums']['hold_status'] | null;
          notes_client: string | null;
          notes_internal: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          studio_id?: string;
          location_id?: string | null;
          client_profile_id?: string;
          staff_profile_id?: string;
          status?: Database['public']['Enums']['appointment_status'];
          starts_at?: string;
          ends_at?: string;
          buffer_before_minutes?: number;
          buffer_after_minutes?: number;
          occupied_range?: unknown;
          timezone?: string;
          currency?: string;
          subtotal_cents?: number;
          discount_cents?: number;
          deposit_cents?: number;
          tip_cents?: number;
          tax_cents?: number;
          total_cents?: number;
          amount_paid_cents?: number;
          hold_expires_at?: string | null;
          hold_status?: Database['public']['Enums']['hold_status'] | null;
          notes_client?: string | null;
          notes_internal?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          studio_id?: string;
          location_id?: string | null;
          client_profile_id?: string;
          staff_profile_id?: string;
          status?: Database['public']['Enums']['appointment_status'];
          starts_at?: string;
          ends_at?: string;
          buffer_before_minutes?: number;
          buffer_after_minutes?: number;
          occupied_range?: unknown;
          timezone?: string;
          currency?: string;
          subtotal_cents?: number;
          discount_cents?: number;
          deposit_cents?: number;
          tip_cents?: number;
          tax_cents?: number;
          total_cents?: number;
          amount_paid_cents?: number;
          hold_expires_at?: string | null;
          hold_status?: Database['public']['Enums']['hold_status'] | null;
          notes_client?: string | null;
          notes_internal?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Relationships: [];
      };
      appointment_services: {
        Row: {
          id: string;
          appointment_id: string;
          service_id: string | null;
          service_variant_id: string | null;
          service_name: string;
          duration_minutes: number;
          unit_price_cents: number;
          quantity: number;
          line_total_cents: number;
          currency: string;
          sort_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          appointment_id?: string;
          service_id?: string | null;
          service_variant_id?: string | null;
          service_name?: string;
          duration_minutes?: number;
          unit_price_cents?: number;
          quantity?: number;
          line_total_cents?: number;
          currency?: string;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          appointment_id?: string;
          service_id?: string | null;
          service_variant_id?: string | null;
          service_name?: string;
          duration_minutes?: number;
          unit_price_cents?: number;
          quantity?: number;
          line_total_cents?: number;
          currency?: string;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      appointment_service_addons: {
        Row: {
          id: string;
          appointment_service_id: string;
          service_addon_id: string | null;
          addon_name: string;
          duration_minutes: number;
          unit_price_cents: number;
          quantity: number;
          line_total_cents: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          appointment_service_id?: string;
          service_addon_id?: string | null;
          addon_name?: string;
          duration_minutes?: number;
          unit_price_cents?: number;
          quantity?: number;
          line_total_cents?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          appointment_service_id?: string;
          service_addon_id?: string | null;
          addon_name?: string;
          duration_minutes?: number;
          unit_price_cents?: number;
          quantity?: number;
          line_total_cents?: number;
          created_at?: string;
        };
        Relationships: [];
      };
      appointment_status_history: {
        Row: {
          id: string;
          appointment_id: string;
          from_status: Database['public']['Enums']['appointment_status'] | null;
          to_status: Database['public']['Enums']['appointment_status'];
          changed_by: string | null;
          reason: string | null;
          metadata: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          appointment_id?: string;
          from_status?: Database['public']['Enums']['appointment_status'] | null;
          to_status?: Database['public']['Enums']['appointment_status'];
          changed_by?: string | null;
          reason?: string | null;
          metadata?: Json;
          created_at?: string;
        };
        Update: {
          id?: string;
          appointment_id?: string;
          from_status?: Database['public']['Enums']['appointment_status'] | null;
          to_status?: Database['public']['Enums']['appointment_status'];
          changed_by?: string | null;
          reason?: string | null;
          metadata?: Json;
          created_at?: string;
        };
        Relationships: [];
      };
      appointment_reschedule_requests: {
        Row: {
          id: string;
          appointment_id: string;
          requested_by: string | null;
          proposed_starts_at: string;
          proposed_ends_at: string;
          proposed_staff_profile_id: string | null;
          status: string;
          resolution_note: string | null;
          resolved_by: string | null;
          resolved_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          appointment_id?: string;
          requested_by?: string | null;
          proposed_starts_at?: string;
          proposed_ends_at?: string;
          proposed_staff_profile_id?: string | null;
          status?: string;
          resolution_note?: string | null;
          resolved_by?: string | null;
          resolved_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          appointment_id?: string;
          requested_by?: string | null;
          proposed_starts_at?: string;
          proposed_ends_at?: string;
          proposed_staff_profile_id?: string | null;
          status?: string;
          resolution_note?: string | null;
          resolved_by?: string | null;
          resolved_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      appointment_cancellations: {
        Row: {
          id: string;
          appointment_id: string;
          cancelled_by: string | null;
          cancelled_by_role: Database['public']['Enums']['user_role'] | null;
          reason: string | null;
          fee_cents: number;
          fee_waived: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          appointment_id?: string;
          cancelled_by?: string | null;
          cancelled_by_role?: Database['public']['Enums']['user_role'] | null;
          reason?: string | null;
          fee_cents?: number;
          fee_waived?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          appointment_id?: string;
          cancelled_by?: string | null;
          cancelled_by_role?: Database['public']['Enums']['user_role'] | null;
          reason?: string | null;
          fee_cents?: number;
          fee_waived?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      waitlist_entries: {
        Row: {
          id: string;
          studio_id: string;
          client_profile_id: string;
          service_id: string | null;
          staff_profile_id: string | null;
          preferred_starts_at: string | null;
          preferred_ends_at: string | null;
          notes: string | null;
          status: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          studio_id?: string;
          client_profile_id?: string;
          service_id?: string | null;
          staff_profile_id?: string | null;
          preferred_starts_at?: string | null;
          preferred_ends_at?: string | null;
          notes?: string | null;
          status?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          studio_id?: string;
          client_profile_id?: string;
          service_id?: string | null;
          staff_profile_id?: string | null;
          preferred_starts_at?: string | null;
          preferred_ends_at?: string | null;
          notes?: string | null;
          status?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      recurring_booking_rules: {
        Row: {
          id: string;
          studio_id: string;
          client_profile_id: string;
          staff_profile_id: string;
          service_id: string;
          rrule: string;
          starts_on: string;
          ends_on: string | null;
          timezone: string;
          is_active: boolean;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          studio_id?: string;
          client_profile_id?: string;
          staff_profile_id?: string;
          service_id?: string;
          rrule?: string;
          starts_on?: string;
          ends_on?: string | null;
          timezone?: string;
          is_active?: boolean;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          studio_id?: string;
          client_profile_id?: string;
          staff_profile_id?: string;
          service_id?: string;
          rrule?: string;
          starts_on?: string;
          ends_on?: string | null;
          timezone?: string;
          is_active?: boolean;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      payment_customers: {
        Row: {
          id: string;
          profile_id: string | null;
          client_profile_id: string | null;
          stripe_customer_id: string;
          email: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          profile_id?: string | null;
          client_profile_id?: string | null;
          stripe_customer_id?: string;
          email?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          profile_id?: string | null;
          client_profile_id?: string | null;
          stripe_customer_id?: string;
          email?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      connected_accounts: {
        Row: {
          id: string;
          studio_id: string;
          stripe_account_id: string;
          status: Database['public']['Enums']['connect_account_status'];
          charges_enabled: boolean;
          payouts_enabled: boolean;
          details_submitted: boolean;
          default_currency: string;
          metadata: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          studio_id?: string;
          stripe_account_id?: string;
          status?: Database['public']['Enums']['connect_account_status'];
          charges_enabled?: boolean;
          payouts_enabled?: boolean;
          details_submitted?: boolean;
          default_currency?: string;
          metadata?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          studio_id?: string;
          stripe_account_id?: string;
          status?: Database['public']['Enums']['connect_account_status'];
          charges_enabled?: boolean;
          payouts_enabled?: boolean;
          details_submitted?: boolean;
          default_currency?: string;
          metadata?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      payment_intents: {
        Row: {
          id: string;
          studio_id: string;
          appointment_id: string | null;
          payment_customer_id: string | null;
          connected_account_id: string | null;
          stripe_payment_intent_id: string | null;
          stripe_checkout_session_id: string | null;
          kind: string;
          amount_cents: number;
          application_fee_cents: number;
          currency: string;
          status: Database['public']['Enums']['payment_status'];
          metadata: Json;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          studio_id?: string;
          appointment_id?: string | null;
          payment_customer_id?: string | null;
          connected_account_id?: string | null;
          stripe_payment_intent_id?: string | null;
          stripe_checkout_session_id?: string | null;
          kind?: string;
          amount_cents?: number;
          application_fee_cents?: number;
          currency?: string;
          status?: Database['public']['Enums']['payment_status'];
          metadata?: Json;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          studio_id?: string;
          appointment_id?: string | null;
          payment_customer_id?: string | null;
          connected_account_id?: string | null;
          stripe_payment_intent_id?: string | null;
          stripe_checkout_session_id?: string | null;
          kind?: string;
          amount_cents?: number;
          application_fee_cents?: number;
          currency?: string;
          status?: Database['public']['Enums']['payment_status'];
          metadata?: Json;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      transactions: {
        Row: {
          id: string;
          studio_id: string;
          payment_intent_id: string | null;
          appointment_id: string | null;
          stripe_charge_id: string | null;
          stripe_balance_transaction_id: string | null;
          amount_cents: number;
          application_fee_cents: number;
          net_cents: number;
          currency: string;
          status: Database['public']['Enums']['payment_status'];
          processed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          studio_id?: string;
          payment_intent_id?: string | null;
          appointment_id?: string | null;
          stripe_charge_id?: string | null;
          stripe_balance_transaction_id?: string | null;
          amount_cents?: number;
          application_fee_cents?: number;
          net_cents?: number;
          currency?: string;
          status?: Database['public']['Enums']['payment_status'];
          processed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          studio_id?: string;
          payment_intent_id?: string | null;
          appointment_id?: string | null;
          stripe_charge_id?: string | null;
          stripe_balance_transaction_id?: string | null;
          amount_cents?: number;
          application_fee_cents?: number;
          net_cents?: number;
          currency?: string;
          status?: Database['public']['Enums']['payment_status'];
          processed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      tips: {
        Row: {
          id: string;
          studio_id: string;
          appointment_id: string;
          staff_profile_id: string | null;
          payment_intent_id: string | null;
          amount_cents: number;
          application_fee_cents: number;
          currency: string;
          status: Database['public']['Enums']['payment_status'];
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          studio_id?: string;
          appointment_id?: string;
          staff_profile_id?: string | null;
          payment_intent_id?: string | null;
          amount_cents?: number;
          application_fee_cents?: number;
          currency?: string;
          status?: Database['public']['Enums']['payment_status'];
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          studio_id?: string;
          appointment_id?: string;
          staff_profile_id?: string | null;
          payment_intent_id?: string | null;
          amount_cents?: number;
          application_fee_cents?: number;
          currency?: string;
          status?: Database['public']['Enums']['payment_status'];
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      refunds: {
        Row: {
          id: string;
          studio_id: string;
          payment_intent_id: string;
          transaction_id: string | null;
          stripe_refund_id: string | null;
          amount_cents: number;
          currency: string;
          reason: string | null;
          status: Database['public']['Enums']['payment_status'];
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          studio_id?: string;
          payment_intent_id?: string;
          transaction_id?: string | null;
          stripe_refund_id?: string | null;
          amount_cents?: number;
          currency?: string;
          reason?: string | null;
          status?: Database['public']['Enums']['payment_status'];
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          studio_id?: string;
          payment_intent_id?: string;
          transaction_id?: string | null;
          stripe_refund_id?: string | null;
          amount_cents?: number;
          currency?: string;
          reason?: string | null;
          status?: Database['public']['Enums']['payment_status'];
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      payouts: {
        Row: {
          id: string;
          studio_id: string;
          connected_account_id: string;
          stripe_payout_id: string | null;
          amount_cents: number;
          currency: string;
          status: Database['public']['Enums']['payout_status'];
          arrival_date: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          studio_id?: string;
          connected_account_id?: string;
          stripe_payout_id?: string | null;
          amount_cents?: number;
          currency?: string;
          status?: Database['public']['Enums']['payout_status'];
          arrival_date?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          studio_id?: string;
          connected_account_id?: string;
          stripe_payout_id?: string | null;
          amount_cents?: number;
          currency?: string;
          status?: Database['public']['Enums']['payout_status'];
          arrival_date?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      invoices: {
        Row: {
          id: string;
          studio_id: string;
          client_profile_id: string;
          appointment_id: string | null;
          invoice_number: string;
          amount_due_cents: number;
          amount_paid_cents: number;
          currency: string;
          status: string;
          due_at: string | null;
          paid_at: string | null;
          line_items: Json;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          studio_id?: string;
          client_profile_id?: string;
          appointment_id?: string | null;
          invoice_number?: string;
          amount_due_cents?: number;
          amount_paid_cents?: number;
          currency?: string;
          status?: string;
          due_at?: string | null;
          paid_at?: string | null;
          line_items?: Json;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          studio_id?: string;
          client_profile_id?: string;
          appointment_id?: string | null;
          invoice_number?: string;
          amount_due_cents?: number;
          amount_paid_cents?: number;
          currency?: string;
          status?: string;
          due_at?: string | null;
          paid_at?: string | null;
          line_items?: Json;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      platform_fees: {
        Row: {
          id: string;
          name: string;
          application_fee_bps: number;
          tip_application_fee_bps: number;
          is_default: boolean;
          effective_from: string;
          effective_to: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name?: string;
          application_fee_bps?: number;
          tip_application_fee_bps?: number;
          is_default?: boolean;
          effective_from?: string;
          effective_to?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          application_fee_bps?: number;
          tip_application_fee_bps?: number;
          is_default?: boolean;
          effective_from?: string;
          effective_to?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      conversations: {
        Row: {
          id: string;
          studio_id: string;
          subject: string | null;
          appointment_id: string | null;
          created_by: string | null;
          last_message_at: string | null;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          studio_id?: string;
          subject?: string | null;
          appointment_id?: string | null;
          created_by?: string | null;
          last_message_at?: string | null;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          studio_id?: string;
          subject?: string | null;
          appointment_id?: string | null;
          created_by?: string | null;
          last_message_at?: string | null;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Relationships: [];
      };
      conversation_members: {
        Row: {
          id: string;
          conversation_id: string;
          profile_id: string;
          last_read_at: string | null;
          joined_at: string;
        };
        Insert: {
          id?: string;
          conversation_id?: string;
          profile_id?: string;
          last_read_at?: string | null;
          joined_at?: string;
        };
        Update: {
          id?: string;
          conversation_id?: string;
          profile_id?: string;
          last_read_at?: string | null;
          joined_at?: string;
        };
        Relationships: [];
      };
      messages: {
        Row: {
          id: string;
          conversation_id: string;
          sender_id: string | null;
          body: string;
          message_type: Database['public']['Enums']['message_type'];
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          conversation_id?: string;
          sender_id?: string | null;
          body?: string;
          message_type?: Database['public']['Enums']['message_type'];
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          conversation_id?: string;
          sender_id?: string | null;
          body?: string;
          message_type?: Database['public']['Enums']['message_type'];
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Relationships: [];
      };
      message_attachments: {
        Row: {
          id: string;
          message_id: string;
          storage_path: string;
          file_name: string | null;
          content_type: string | null;
          byte_size: number | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          message_id?: string;
          storage_path?: string;
          file_name?: string | null;
          content_type?: string | null;
          byte_size?: number | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          message_id?: string;
          storage_path?: string;
          file_name?: string | null;
          content_type?: string | null;
          byte_size?: number | null;
          created_at?: string;
        };
        Relationships: [];
      };
      notifications: {
        Row: {
          id: string;
          recipient_id: string;
          studio_id: string | null;
          channel: Database['public']['Enums']['notification_channel'];
          title: string;
          body: string;
          href: string | null;
          payload: Json;
          read_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          recipient_id?: string;
          studio_id?: string | null;
          channel?: Database['public']['Enums']['notification_channel'];
          title?: string;
          body?: string;
          href?: string | null;
          payload?: Json;
          read_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          recipient_id?: string;
          studio_id?: string | null;
          channel?: Database['public']['Enums']['notification_channel'];
          title?: string;
          body?: string;
          href?: string | null;
          payload?: Json;
          read_at?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      notification_preferences: {
        Row: {
          id: string;
          profile_id: string;
          channel: Database['public']['Enums']['notification_channel'];
          category: string;
          enabled: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          profile_id?: string;
          channel?: Database['public']['Enums']['notification_channel'];
          category?: string;
          enabled?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          profile_id?: string;
          channel?: Database['public']['Enums']['notification_channel'];
          category?: string;
          enabled?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      email_logs: {
        Row: {
          id: string;
          studio_id: string | null;
          profile_id: string | null;
          to_email: string;
          subject: string;
          provider_message_id: string | null;
          status: string;
          metadata: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          studio_id?: string | null;
          profile_id?: string | null;
          to_email?: string;
          subject?: string;
          provider_message_id?: string | null;
          status?: string;
          metadata?: Json;
          created_at?: string;
        };
        Update: {
          id?: string;
          studio_id?: string | null;
          profile_id?: string | null;
          to_email?: string;
          subject?: string;
          provider_message_id?: string | null;
          status?: string;
          metadata?: Json;
          created_at?: string;
        };
        Relationships: [];
      };
      sms_logs: {
        Row: {
          id: string;
          studio_id: string | null;
          profile_id: string | null;
          to_phone: string;
          body: string;
          provider_message_id: string | null;
          status: string;
          metadata: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          studio_id?: string | null;
          profile_id?: string | null;
          to_phone?: string;
          body?: string;
          provider_message_id?: string | null;
          status?: string;
          metadata?: Json;
          created_at?: string;
        };
        Update: {
          id?: string;
          studio_id?: string | null;
          profile_id?: string | null;
          to_phone?: string;
          body?: string;
          provider_message_id?: string | null;
          status?: string;
          metadata?: Json;
          created_at?: string;
        };
        Relationships: [];
      };
      reviews: {
        Row: {
          id: string;
          studio_id: string;
          appointment_id: string | null;
          client_profile_id: string;
          staff_profile_id: string | null;
          rating: number;
          title: string | null;
          body: string | null;
          status: Database['public']['Enums']['review_status'];
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          studio_id?: string;
          appointment_id?: string | null;
          client_profile_id?: string;
          staff_profile_id?: string | null;
          rating?: number;
          title?: string | null;
          body?: string | null;
          status?: Database['public']['Enums']['review_status'];
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          studio_id?: string;
          appointment_id?: string | null;
          client_profile_id?: string;
          staff_profile_id?: string | null;
          rating?: number;
          title?: string | null;
          body?: string | null;
          status?: Database['public']['Enums']['review_status'];
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Relationships: [];
      };
      review_responses: {
        Row: {
          id: string;
          review_id: string;
          responder_id: string | null;
          body: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          review_id?: string;
          responder_id?: string | null;
          body?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          review_id?: string;
          responder_id?: string | null;
          body?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      review_reports: {
        Row: {
          id: string;
          review_id: string;
          reporter_id: string | null;
          reason: string;
          status: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          review_id?: string;
          reporter_id?: string | null;
          reason?: string;
          status?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          review_id?: string;
          reporter_id?: string | null;
          reason?: string;
          status?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      discount_codes: {
        Row: {
          id: string;
          studio_id: string;
          code: string;
          description: string | null;
          percent_off_bps: number | null;
          amount_off_cents: number | null;
          max_redemptions: number | null;
          redemption_count: number;
          starts_at: string | null;
          ends_at: string | null;
          is_active: boolean;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          studio_id?: string;
          code?: string;
          description?: string | null;
          percent_off_bps?: number | null;
          amount_off_cents?: number | null;
          max_redemptions?: number | null;
          redemption_count?: number;
          starts_at?: string | null;
          ends_at?: string | null;
          is_active?: boolean;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          studio_id?: string;
          code?: string;
          description?: string | null;
          percent_off_bps?: number | null;
          amount_off_cents?: number | null;
          max_redemptions?: number | null;
          redemption_count?: number;
          starts_at?: string | null;
          ends_at?: string | null;
          is_active?: boolean;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      promotions: {
        Row: {
          id: string;
          studio_id: string;
          name: string;
          description: string | null;
          starts_at: string;
          ends_at: string | null;
          rules: Json;
          is_active: boolean;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          studio_id?: string;
          name?: string;
          description?: string | null;
          starts_at?: string;
          ends_at?: string | null;
          rules?: Json;
          is_active?: boolean;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          studio_id?: string;
          name?: string;
          description?: string | null;
          starts_at?: string;
          ends_at?: string | null;
          rules?: Json;
          is_active?: boolean;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      gift_cards: {
        Row: {
          id: string;
          studio_id: string;
          code: string;
          initial_balance_cents: number;
          balance_cents: number;
          currency: string;
          purchaser_client_id: string | null;
          recipient_email: string | null;
          expires_at: string | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          studio_id?: string;
          code?: string;
          initial_balance_cents?: number;
          balance_cents?: number;
          currency?: string;
          purchaser_client_id?: string | null;
          recipient_email?: string | null;
          expires_at?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          studio_id?: string;
          code?: string;
          initial_balance_cents?: number;
          balance_cents?: number;
          currency?: string;
          purchaser_client_id?: string | null;
          recipient_email?: string | null;
          expires_at?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      loyalty_accounts: {
        Row: {
          id: string;
          studio_id: string;
          client_profile_id: string;
          points_balance: number;
          lifetime_points: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          studio_id?: string;
          client_profile_id?: string;
          points_balance?: number;
          lifetime_points?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          studio_id?: string;
          client_profile_id?: string;
          points_balance?: number;
          lifetime_points?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      loyalty_transactions: {
        Row: {
          id: string;
          loyalty_account_id: string;
          appointment_id: string | null;
          points_delta: number;
          reason: string;
          created_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          loyalty_account_id?: string;
          appointment_id?: string | null;
          points_delta?: number;
          reason?: string;
          created_by?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          loyalty_account_id?: string;
          appointment_id?: string | null;
          points_delta?: number;
          reason?: string;
          created_by?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      subscription_plans: {
        Row: {
          id: string;
          code: string;
          name: string;
          description: string | null;
          price_cents: number;
          currency: string;
          interval: string;
          stripe_price_id: string | null;
          features: Json;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          code?: string;
          name?: string;
          description?: string | null;
          price_cents?: number;
          currency?: string;
          interval?: string;
          stripe_price_id?: string | null;
          features?: Json;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          code?: string;
          name?: string;
          description?: string | null;
          price_cents?: number;
          currency?: string;
          interval?: string;
          stripe_price_id?: string | null;
          features?: Json;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      studio_subscriptions: {
        Row: {
          id: string;
          studio_id: string;
          plan_id: string;
          stripe_subscription_id: string | null;
          status: Database['public']['Enums']['subscription_status'];
          current_period_start: string | null;
          current_period_end: string | null;
          cancel_at_period_end: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          studio_id?: string;
          plan_id?: string;
          stripe_subscription_id?: string | null;
          status?: Database['public']['Enums']['subscription_status'];
          current_period_start?: string | null;
          current_period_end?: string | null;
          cancel_at_period_end?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          studio_id?: string;
          plan_id?: string;
          stripe_subscription_id?: string | null;
          status?: Database['public']['Enums']['subscription_status'];
          current_period_start?: string | null;
          current_period_end?: string | null;
          cancel_at_period_end?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      subscription_usage: {
        Row: {
          id: string;
          studio_subscription_id: string;
          metric_key: string;
          quantity: number;
          period_start: string;
          period_end: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          studio_subscription_id?: string;
          metric_key?: string;
          quantity?: number;
          period_start?: string;
          period_end?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          studio_subscription_id?: string;
          metric_key?: string;
          quantity?: number;
          period_start?: string;
          period_end?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      media_assets: {
        Row: {
          id: string;
          studio_id: string | null;
          owner_id: string | null;
          bucket: string;
          storage_path: string;
          file_name: string | null;
          content_type: string | null;
          byte_size: number | null;
          checksum: string | null;
          metadata: Json;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          studio_id?: string | null;
          owner_id?: string | null;
          bucket?: string;
          storage_path?: string;
          file_name?: string | null;
          content_type?: string | null;
          byte_size?: number | null;
          checksum?: string | null;
          metadata?: Json;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          studio_id?: string | null;
          owner_id?: string | null;
          bucket?: string;
          storage_path?: string;
          file_name?: string | null;
          content_type?: string | null;
          byte_size?: number | null;
          checksum?: string | null;
          metadata?: Json;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Relationships: [];
      };
      portfolio_items: {
        Row: {
          id: string;
          studio_id: string;
          staff_profile_id: string | null;
          media_asset_id: string;
          title: string | null;
          description: string | null;
          sort_order: number;
          is_public: boolean;
          created_by: string | null;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          studio_id?: string;
          staff_profile_id?: string | null;
          media_asset_id?: string;
          title?: string | null;
          description?: string | null;
          sort_order?: number;
          is_public?: boolean;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          studio_id?: string;
          staff_profile_id?: string | null;
          media_asset_id?: string;
          title?: string | null;
          description?: string | null;
          sort_order?: number;
          is_public?: boolean;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Relationships: [];
      };
      webhook_events: {
        Row: {
          id: string;
          provider: string;
          event_id: string;
          event_type: string;
          payload: Json;
          processed_at: string | null;
          error: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          provider?: string;
          event_id?: string;
          event_type?: string;
          payload?: Json;
          processed_at?: string | null;
          error?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          provider?: string;
          event_id?: string;
          event_type?: string;
          payload?: Json;
          processed_at?: string | null;
          error?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      idempotency_keys: {
        Row: {
          id: string;
          key: string;
          scope: string;
          request_hash: string | null;
          response: Json | null;
          locked_at: string | null;
          expires_at: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          key?: string;
          scope?: string;
          request_hash?: string | null;
          response?: Json | null;
          locked_at?: string | null;
          expires_at?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          key?: string;
          scope?: string;
          request_hash?: string | null;
          response?: Json | null;
          locked_at?: string | null;
          expires_at?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      feature_flags: {
        Row: {
          id: string;
          key: string;
          description: string | null;
          enabled: boolean;
          rollout_percentage: number;
          rules: Json;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          key?: string;
          description?: string | null;
          enabled?: boolean;
          rollout_percentage?: number;
          rules?: Json;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          key?: string;
          description?: string | null;
          enabled?: boolean;
          rollout_percentage?: number;
          rules?: Json;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };

      platform_settings: {
        Row: {
          id: number;
          application_fee_bps: number;
          tip_application_fee_bps: number;
          feature_flags: Json;
          updated_at: string;
          updated_by: string | null;
        };
        Insert: {
          id?: number;
          application_fee_bps?: number;
          tip_application_fee_bps?: number;
          feature_flags?: Json;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          id?: number;
          application_fee_bps?: number;
          tip_application_fee_bps?: number;
          feature_flags?: Json;
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [];
      };
      stripe_connect_accounts: {
        Row: {
          id: string;
          studio_id: string;
          stripe_account_id: string;
          status: Database["public"]["Enums"]["connect_account_status"];
          charges_enabled: boolean;
          payouts_enabled: boolean;
          details_submitted: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          studio_id: string;
          stripe_account_id: string;
          status?: Database["public"]["Enums"]["connect_account_status"];
          charges_enabled?: boolean;
          payouts_enabled?: boolean;
          details_submitted?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          studio_id?: string;
          stripe_account_id?: string;
          status?: Database["public"]["Enums"]["connect_account_status"];
          charges_enabled?: boolean;
          payouts_enabled?: boolean;
          details_submitted?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      payments: {
        Row: {
          id: string;
          studio_id: string;
          appointment_id: string | null;
          client_id: string | null;
          amount_cents: number;
          application_fee_cents: number;
          currency: string;
          status: Database["public"]["Enums"]["payment_status"];
          stripe_checkout_session_id: string | null;
          stripe_payment_intent_id: string | null;
          stripe_charge_id: string | null;
          metadata: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          studio_id: string;
          appointment_id?: string | null;
          client_id?: string | null;
          amount_cents: number;
          application_fee_cents?: number;
          currency?: string;
          status?: Database["public"]["Enums"]["payment_status"];
          stripe_checkout_session_id?: string | null;
          stripe_payment_intent_id?: string | null;
          stripe_charge_id?: string | null;
          metadata?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          studio_id?: string;
          appointment_id?: string | null;
          client_id?: string | null;
          amount_cents?: number;
          application_fee_cents?: number;
          currency?: string;
          status?: Database["public"]["Enums"]["payment_status"];
          stripe_checkout_session_id?: string | null;
          stripe_payment_intent_id?: string | null;
          stripe_charge_id?: string | null;
          metadata?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      clients: {
        Row: {
          id: string;
          studio_id: string;
          profile_id: string | null;
          full_name: string;
          email: string | null;
          phone: string | null;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          studio_id: string;
          profile_id?: string | null;
          full_name: string;
          email?: string | null;
          phone?: string | null;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          studio_id?: string;
          profile_id?: string | null;
          full_name?: string;
          email?: string | null;
          phone?: string | null;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      is_platform_admin: {
        Args: { p_user_id?: string };
        Returns: boolean;
      };
      is_studio_member: {
        Args: { p_studio_id: string; p_user_id?: string };
        Returns: boolean;
      };
      has_studio_role: {
        Args: {
          p_studio_id: string;
          p_roles: Database["public"]["Enums"]["studio_member_role"][];
          p_user_id?: string;
        };
        Returns: boolean;
      };
      owns_client_profile: {
        Args: { p_client_profile_id: string };
        Returns: boolean;
      };
      check_appointment_availability: {
        Args: {
          p_staff_profile_id: string;
          p_starts_at: string;
          p_ends_at: string;
          p_buffer_before_minutes?: number;
          p_buffer_after_minutes?: number;
          p_exclude_appointment_id?: string;
        };
        Returns: boolean;
      };
      calculate_appointment_totals: {
        Args: { p_appointment_id: string };
        Returns: {
          subtotal_cents: number;
          discount_cents: number;
          tip_cents: number;
          tax_cents: number;
          total_cents: number;
          deposit_cents: number;
        }[];
      };
      apply_appointment_totals: {
        Args: { p_appointment_id: string };
        Returns: Database["public"]["Tables"]["appointments"]["Row"];
      };
      reserve_appointment_time: {
        Args: Record<string, unknown>;
        Returns: Database["public"]["Tables"]["appointments"]["Row"];
      };
      mark_expired_booking_holds: {
        Args: { p_limit?: number };
        Returns: number;
      };
      calculate_staff_availability: {
        Args: {
          p_staff_profile_id: string;
          p_day: string;
          p_slot_minutes?: number;
        };
        Returns: {
          slot_start: string;
          slot_end: string;
          is_available: boolean;
        }[];
      };
      calculate_studio_revenue_summary: {
        Args: { p_studio_id: string; p_from: string; p_to: string };
        Returns: {
          gross_cents: number;
          refunds_cents: number;
          tips_cents: number;
          application_fees_cents: number;
          net_cents: number;
          appointment_count: number;
          completed_count: number;
        }[];
      };
      hash_invite_token: {
        Args: { p_token: string };
        Returns: string;
      };
      lookup_staff_invite: {
        Args: { p_token: string };
        Returns: {
          id: string;
          studio_id: string;
          email: string;
          role: Database["public"]["Enums"]["studio_member_role"];
          status: Database["public"]["Enums"]["invite_status"];
          expires_at: string;
          studio_name: string;
        }[];
      };
      release_booking_hold: {
        Args: {
          p_appointment_id: string;
          p_released_by?: string | null;
          p_reason?: string | null;
        };
        Returns: Database["public"]["Tables"]["appointments"]["Row"];
      };
      confirm_appointment_payment: {
        Args: {
          p_appointment_id: string;
          p_changed_by?: string | null;
          p_reason?: string | null;
        };
        Returns: Database["public"]["Tables"]["appointments"]["Row"];
      };
    };
    Enums: {
      user_role: "client" | "business_owner" | "studio_admin" | "staff" | "platform_admin";
      studio_member_role: "owner" | "admin" | "staff" | "receptionist";
      onboarding_path: "client" | "business" | "staff";
      studio_membership_status: "invited" | "active" | "suspended" | "removed";
      appointment_status: "pending" | "awaiting_deposit" | "confirmed" | "checked_in" | "in_progress" | "completed" | "cancelled_by_client" | "cancelled_by_business" | "no_show" | "refunded";
      payment_status: "pending" | "requires_action" | "processing" | "succeeded" | "partially_refunded" | "refunded" | "failed" | "cancelled";
      connect_account_status: "not_started" | "pending" | "restricted" | "enabled" | "rejected";
      profession_type: "barber" | "hair_braider" | "hair_stylist" | "nail_technician" | "lash_artist" | "makeup_artist" | "esthetician" | "pet_groomer" | "tattoo_artist" | "waxing_specialist" | "massage_therapist" | "other";
      hold_status: "active" | "converted" | "expired" | "released";
      notification_channel: "in_app" | "email" | "sms" | "push";
      review_status: "published" | "hidden" | "flagged" | "removed";
      subscription_status: "trialing" | "active" | "past_due" | "cancelled" | "incomplete";
      payout_status: "pending" | "in_transit" | "paid" | "failed" | "cancelled";
      invite_status: "pending" | "accepted" | "expired" | "revoked";
      message_type: "text" | "image" | "system" | "attachment";
    };
    CompositeTypes: Record<string, never>;
  };
};

export type Tables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Row"];
export type TablesInsert<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Insert"];
export type TablesUpdate<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Update"];
export type Enums<T extends keyof Database["public"]["Enums"]> =
  Database["public"]["Enums"][T];
