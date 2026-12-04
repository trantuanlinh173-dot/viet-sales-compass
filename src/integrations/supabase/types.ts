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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      app_settings: {
        Row: {
          description: string | null
          key: string
          updated_at: string
          updated_by: string | null
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          description?: string | null
          key: string
          updated_at?: string
          updated_by?: string | null
          value: NonNullable<Json>
        }
        Update: {
          description?: string | null
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "app_settings_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          id: string
          new_data: Json | null
          old_data: Json | null
          reason: string | null
          record_id: string | null
          table_name: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          id?: string
          new_data?: Json | null
          old_data?: Json | null
          reason?: string | null
          record_id?: string | null
          table_name: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          id?: string
          new_data?: Json | null
          old_data?: Json | null
          reason?: string | null
          record_id?: string | null
          table_name?: string
        }
        Relationships: []
      }
      daily_activities: {
        Row: {
          correction_reason: string | null
          created_at: string
          created_by: string | null
          employee_id: string
          id: string
          metric_id: string
          report_date: string
          updated_at: string
          updated_by: string | null
          value: number
        }
        ComputedFields: never
        Insert: {
          correction_reason?: string | null
          created_at?: string
          created_by?: string | null
          employee_id: string
          id?: string
          metric_id: string
          report_date: string
          updated_at?: string
          updated_by?: string | null
          value: number
        }
        Update: {
          correction_reason?: string | null
          created_at?: string
          created_by?: string | null
          employee_id?: string
          id?: string
          metric_id?: string
          report_date?: string
          updated_at?: string
          updated_by?: string | null
          value?: number
        }
        Relationships: [
          {
            foreignKeyName: "daily_activities_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daily_activities_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daily_activities_metric_id_fkey"
            columns: ["metric_id"]
            isOneToOne: false
            referencedRelation: "metrics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daily_activities_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      daily_sales: {
        Row: {
          correction_reason: string | null
          created_at: string
          created_by: string | null
          employee_id: string
          id: string
          metric_id: string
          report_date: string
          updated_at: string
          updated_by: string | null
          value: number
        }
        ComputedFields: never
        Insert: {
          correction_reason?: string | null
          created_at?: string
          created_by?: string | null
          employee_id: string
          id?: string
          metric_id: string
          report_date: string
          updated_at?: string
          updated_by?: string | null
          value: number
        }
        Update: {
          correction_reason?: string | null
          created_at?: string
          created_by?: string | null
          employee_id?: string
          id?: string
          metric_id?: string
          report_date?: string
          updated_at?: string
          updated_by?: string | null
          value?: number
        }
        Relationships: [
          {
            foreignKeyName: "daily_sales_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daily_sales_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daily_sales_metric_id_fkey"
            columns: ["metric_id"]
            isOneToOne: false
            referencedRelation: "metrics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daily_sales_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      daily_submissions: {
        Row: {
          correction_reason: string | null
          created_at: string
          employee_id: string
          id: string
          report_date: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: Database["public"]["Enums"]["submission_status"]
          submitted_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          correction_reason?: string | null
          created_at?: string
          employee_id: string
          id?: string
          report_date: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["submission_status"]
          submitted_at?: string | null
          updated_at?: string
        }
        Update: {
          correction_reason?: string | null
          created_at?: string
          employee_id?: string
          id?: string
          report_date?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["submission_status"]
          submitted_at?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "daily_submissions_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daily_submissions_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      departments: {
        Row: {
          code: string
          created_at: string
          id: string
          is_active: boolean
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      kpi_template_assignments: {
        Row: {
          assignment_scope: string
          created_at: string
          created_by: string | null
          department_id: string | null
          effective_from: string
          effective_to: string | null
          employee_id: string | null
          id: string
          job_title: string | null
          priority: number
          template_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assignment_scope: string
          created_at?: string
          created_by?: string | null
          department_id?: string | null
          effective_from?: string
          effective_to?: string | null
          employee_id?: string | null
          id?: string
          job_title?: string | null
          priority?: number
          template_id: string
          updated_at?: string
        }
        Update: {
          assignment_scope?: string
          created_at?: string
          created_by?: string | null
          department_id?: string | null
          effective_from?: string
          effective_to?: string | null
          employee_id?: string | null
          id?: string
          job_title?: string | null
          priority?: number
          template_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "kpi_template_assignments_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kpi_template_assignments_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kpi_template_assignments_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kpi_template_assignments_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "kpi_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      kpi_template_items: {
        Row: {
          achievement_cap_percent: number | null
          created_at: string
          id: string
          metric_id: string
          template_id: string
          updated_at: string
          weight_percent: number
        }
        ComputedFields: never
        Insert: {
          achievement_cap_percent?: number | null
          created_at?: string
          id?: string
          metric_id: string
          template_id: string
          updated_at?: string
          weight_percent: number
        }
        Update: {
          achievement_cap_percent?: number | null
          created_at?: string
          id?: string
          metric_id?: string
          template_id?: string
          updated_at?: string
          weight_percent?: number
        }
        Relationships: [
          {
            foreignKeyName: "kpi_template_items_metric_id_fkey"
            columns: ["metric_id"]
            isOneToOne: false
            referencedRelation: "metrics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kpi_template_items_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "kpi_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      kpi_templates: {
        Row: {
          code: string
          created_at: string
          created_by: string | null
          description: string | null
          effective_from: string
          effective_to: string | null
          id: string
          name: string
          negative_actual_policy: string
          status: Database["public"]["Enums"]["kpi_template_status"]
          updated_at: string
          zero_target_policy: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          effective_from?: string
          effective_to?: string | null
          id?: string
          name: string
          negative_actual_policy?: string
          status?: Database["public"]["Enums"]["kpi_template_status"]
          updated_at?: string
          zero_target_policy?: string
        }
        Update: {
          code?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          effective_from?: string
          effective_to?: string | null
          id?: string
          name?: string
          negative_actual_policy?: string
          status?: Database["public"]["Enums"]["kpi_template_status"]
          updated_at?: string
          zero_target_policy?: string
        }
        Relationships: [
          {
            foreignKeyName: "kpi_templates_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      kpi_weight_overrides: {
        Row: {
          achievement_cap_percent: number | null
          created_at: string
          created_by: string | null
          employee_id: string
          id: string
          metric_id: string
          period_month: string
          reason: string | null
          updated_at: string
          updated_by: string | null
          weight_percent: number
        }
        ComputedFields: never
        Insert: {
          achievement_cap_percent?: number | null
          created_at?: string
          created_by?: string | null
          employee_id: string
          id?: string
          metric_id: string
          period_month: string
          reason?: string | null
          updated_at?: string
          updated_by?: string | null
          weight_percent: number
        }
        Update: {
          achievement_cap_percent?: number | null
          created_at?: string
          created_by?: string | null
          employee_id?: string
          id?: string
          metric_id?: string
          period_month?: string
          reason?: string | null
          updated_at?: string
          updated_by?: string | null
          weight_percent?: number
        }
        Relationships: [
          {
            foreignKeyName: "kpi_weight_overrides_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kpi_weight_overrides_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kpi_weight_overrides_metric_id_fkey"
            columns: ["metric_id"]
            isOneToOne: false
            referencedRelation: "metrics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kpi_weight_overrides_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      metrics: {
        Row: {
          aggregation_method: Database["public"]["Enums"]["metric_aggregation"]
          allow_negative: boolean
          business_code: string
          category: Database["public"]["Enums"]["metric_category"]
          created_at: string
          created_by: string | null
          display_order: number
          effective_from: string
          effective_to: string | null
          id: string
          input_mode: Database["public"]["Enums"]["metric_input_mode"]
          integer_only: boolean
          is_active: boolean
          is_required: boolean
          metric_key: string
          name: string
          scope_type: string
          scope_value: string | null
          unit: string
          updated_at: string
          value_type: Database["public"]["Enums"]["metric_value_type"]
          version: number
        }
        ComputedFields: never
        Insert: {
          aggregation_method?: Database["public"]["Enums"]["metric_aggregation"]
          allow_negative?: boolean
          business_code: string
          category: Database["public"]["Enums"]["metric_category"]
          created_at?: string
          created_by?: string | null
          display_order?: number
          effective_from?: string
          effective_to?: string | null
          id?: string
          input_mode?: Database["public"]["Enums"]["metric_input_mode"]
          integer_only?: boolean
          is_active?: boolean
          is_required?: boolean
          metric_key: string
          name: string
          scope_type?: string
          scope_value?: string | null
          unit: string
          updated_at?: string
          value_type: Database["public"]["Enums"]["metric_value_type"]
          version?: number
        }
        Update: {
          aggregation_method?: Database["public"]["Enums"]["metric_aggregation"]
          allow_negative?: boolean
          business_code?: string
          category?: Database["public"]["Enums"]["metric_category"]
          created_at?: string
          created_by?: string | null
          display_order?: number
          effective_from?: string
          effective_to?: string | null
          id?: string
          input_mode?: Database["public"]["Enums"]["metric_input_mode"]
          integer_only?: boolean
          is_active?: boolean
          is_required?: boolean
          metric_key?: string
          name?: string
          scope_type?: string
          scope_value?: string | null
          unit?: string
          updated_at?: string
          value_type?: Database["public"]["Enums"]["metric_value_type"]
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "metrics_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      opening_balances: {
        Row: {
          created_at: string
          created_by: string | null
          employee_id: string
          id: string
          metric_id: string
          opening_value: number
          period_start: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          employee_id: string
          id?: string
          metric_id: string
          opening_value: number
          period_start: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          employee_id?: string
          id?: string
          metric_id?: string
          opening_value?: number
          period_start?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "opening_balances_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opening_balances_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opening_balances_metric_id_fkey"
            columns: ["metric_id"]
            isOneToOne: false
            referencedRelation: "metrics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opening_balances_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      pipeline_snapshots: {
        Row: {
          created_at: string
          created_by: string | null
          deal_count: number
          employee_id: string
          expected_close_month: string
          id: string
          is_closed_lost: boolean
          is_closed_won: boolean
          probability_percent: number
          product_id: string
          snapshot_date: string
          stage_id: string
          total_value_vnd: number
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          deal_count?: number
          employee_id: string
          expected_close_month: string
          id?: string
          is_closed_lost?: boolean
          is_closed_won?: boolean
          probability_percent: number
          product_id: string
          snapshot_date: string
          stage_id: string
          total_value_vnd?: number
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          deal_count?: number
          employee_id?: string
          expected_close_month?: string
          id?: string
          is_closed_lost?: boolean
          is_closed_won?: boolean
          probability_percent?: number
          product_id?: string
          snapshot_date?: string
          stage_id?: string
          total_value_vnd?: number
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pipeline_snapshots_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pipeline_snapshots_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pipeline_snapshots_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pipeline_snapshots_stage_id_fkey"
            columns: ["stage_id"]
            isOneToOne: false
            referencedRelation: "pipeline_stages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pipeline_snapshots_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      pipeline_stages: {
        Row: {
          code: string
          created_at: string
          display_order: number
          id: string
          is_active: boolean
          is_closed_lost: boolean
          is_closed_won: boolean
          name: string
          probability_percent: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          display_order?: number
          id?: string
          is_active?: boolean
          is_closed_lost?: boolean
          is_closed_won?: boolean
          name: string
          probability_percent: number
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          display_order?: number
          id?: string
          is_active?: boolean
          is_closed_lost?: boolean
          is_closed_won?: boolean
          name?: string
          probability_percent?: number
          updated_at?: string
        }
        Relationships: []
      }
      products: {
        Row: {
          code: string
          created_at: string
          display_order: number
          id: string
          is_active: boolean
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          display_order?: number
          id?: string
          is_active?: boolean
          name: string
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          display_order?: number
          id?: string
          is_active?: boolean
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_color: number
          created_at: string
          deactivated_at: string | null
          department_id: string | null
          employee_code: string
          full_name: string
          id: string
          initials: string
          is_active: boolean
          job_title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_color?: number
          created_at?: string
          deactivated_at?: string | null
          department_id?: string | null
          employee_code: string
          full_name: string
          id: string
          initials: string
          is_active?: boolean
          job_title?: string
          updated_at?: string
        }
        Update: {
          avatar_color?: number
          created_at?: string
          deactivated_at?: string | null
          department_id?: string | null
          employee_code?: string
          full_name?: string
          id?: string
          initials?: string
          is_active?: boolean
          job_title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
        ]
      }
      reporting_periods: {
        Row: {
          created_at: string
          id: string
          last_reason: string | null
          locked_at: string | null
          locked_by: string | null
          period_month: string
          status: Database["public"]["Enums"]["period_status"]
          unlocked_at: string | null
          unlocked_by: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          last_reason?: string | null
          locked_at?: string | null
          locked_by?: string | null
          period_month: string
          status?: Database["public"]["Enums"]["period_status"]
          unlocked_at?: string | null
          unlocked_by?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          last_reason?: string | null
          locked_at?: string | null
          locked_by?: string | null
          period_month?: string
          status?: Database["public"]["Enums"]["period_status"]
          unlocked_at?: string | null
          unlocked_by?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "reporting_periods_locked_by_fkey"
            columns: ["locked_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reporting_periods_unlocked_by_fkey"
            columns: ["unlocked_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      targets: {
        Row: {
          campaign_name: string | null
          created_at: string
          created_by: string | null
          employee_id: string
          id: string
          metric_id: string
          period_end: string
          period_start: string
          period_type: Database["public"]["Enums"]["target_period_type"]
          target_value: number
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          campaign_name?: string | null
          created_at?: string
          created_by?: string | null
          employee_id: string
          id?: string
          metric_id: string
          period_end: string
          period_start: string
          period_type?: Database["public"]["Enums"]["target_period_type"]
          target_value: number
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          campaign_name?: string | null
          created_at?: string
          created_by?: string | null
          employee_id?: string
          id?: string
          metric_id?: string
          period_end?: string
          period_start?: string
          period_type?: Database["public"]["Enums"]["target_period_type"]
          target_value?: number
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "targets_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "targets_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "targets_metric_id_fkey"
            columns: ["metric_id"]
            isOneToOne: false
            referencedRelation: "metrics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "targets_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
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
      activate_kpi_template: {
        Args: { _template_id: string }
        Returns: undefined
      }
      admin_save_employee: {
        Args: {
          _employee_id: string
          _profile: Json
          _roles: Database["public"]["Enums"]["app_role"][]
        }
        Returns: string
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_active_user: { Args: { _user_id: string }; Returns: boolean }
      is_period_locked: { Args: { _date: string }; Returns: boolean }
      manager_can_read_profile: {
        Args: { _profile_id: string }
        Returns: boolean
      }
      save_pipeline_snapshot: {
        Args: { _employee_id: string; _items: Json; _snapshot_date: string }
        Returns: number
      }
    }
    Enums: {
      app_role: "admin" | "manager" | "employee"
      kpi_template_status: "draft" | "active" | "archived"
      metric_aggregation:
        | "sum"
        | "balance_delta"
        | "latest_in_period"
        | "average"
      metric_category: "sales_result" | "activity"
      metric_input_mode:
        | "daily_increment"
        | "closing_balance"
        | "period_to_date"
      metric_value_type: "currency_vnd" | "integer" | "decimal"
      period_status: "open" | "locked"
      submission_status: "draft" | "submitted" | "returned"
      target_period_type:
        | "daily"
        | "weekly"
        | "monthly"
        | "quarterly"
        | "yearly"
        | "campaign"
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
      app_role: ["admin", "manager", "employee"],
      kpi_template_status: ["draft", "active", "archived"],
      metric_aggregation: [
        "sum",
        "balance_delta",
        "latest_in_period",
        "average",
      ],
      metric_category: ["sales_result", "activity"],
      metric_input_mode: [
        "daily_increment",
        "closing_balance",
        "period_to_date",
      ],
      metric_value_type: ["currency_vnd", "integer", "decimal"],
      period_status: ["open", "locked"],
      submission_status: ["draft", "submitted", "returned"],
      target_period_type: [
        "daily",
        "weekly",
        "monthly",
        "quarterly",
        "yearly",
        "campaign",
      ],
    },
  },
} as const
