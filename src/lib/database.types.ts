// Auto-generated Supabase database types for VillagePulse
// Regenerate with: npx supabase gen types typescript --project-id cexlcadjsfpfkvoljezj

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          full_name: string
          role: 'District Planner' | 'Block Officer' | 'Panchayat Secretary' | 'Field Surveyor' | 'Citizen'
          organization: string
          block: string
          avatar_url: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          full_name?: string
          role?: 'District Planner' | 'Block Officer' | 'Panchayat Secretary' | 'Field Surveyor' | 'Citizen'
          organization?: string
          block?: string
          avatar_url?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          full_name?: string
          role?: 'District Planner' | 'Block Officer' | 'Panchayat Secretary' | 'Field Surveyor' | 'Citizen'
          organization?: string
          block?: string
          avatar_url?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      surveys: {
        Row: {
          id: string
          village_name: string
          district: string
          period_label: string
          survey_date: string
          notes: string | null
          metrics: SurveyMetrics
          rdi_score: number | null
          completeness: number | null
          is_complete: boolean
          created_by: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          village_name: string
          district?: string
          period_label?: string
          survey_date?: string
          notes?: string | null
          metrics?: SurveyMetrics
          rdi_score?: number | null
          completeness?: number | null
          is_complete?: boolean
          created_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          village_name?: string
          district?: string
          period_label?: string
          survey_date?: string
          notes?: string | null
          metrics?: SurveyMetrics
          rdi_score?: number | null
          completeness?: number | null
          is_complete?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      issues: {
        Row: {
          id: string
          village: string
          district: string
          category: IssueCategory
          title: string
          description: string
          ward: string
          priority: IssuePriority
          status: IssueStatus
          reporter_name: string
          reporter_phone: string | null
          photo_url: string | null
          latitude: number | null
          longitude: number | null
          assigned_to: string | null
          resolution_note: string | null
          created_by: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          village: string
          district?: string
          category: IssueCategory
          title: string
          description?: string
          ward?: string
          priority?: IssuePriority
          status?: IssueStatus
          reporter_name?: string
          reporter_phone?: string | null
          photo_url?: string | null
          latitude?: number | null
          longitude?: number | null
          assigned_to?: string | null
          resolution_note?: string | null
          created_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          category?: IssueCategory
          title?: string
          description?: string
          ward?: string
          priority?: IssuePriority
          status?: IssueStatus
          reporter_name?: string
          reporter_phone?: string | null
          photo_url?: string | null
          latitude?: number | null
          longitude?: number | null
          assigned_to?: string | null
          resolution_note?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      issue_timeline: {
        Row: {
          id: string
          issue_id: string
          action: string
          note: string | null
          actor_name: string
          created_at: string
        }
        Insert: {
          id?: string
          issue_id: string
          action: string
          note?: string | null
          actor_name?: string
          created_at?: string
        }
        Update: Record<string, never>
        Relationships: []
      }
    }
    Views: Record<string, never>
    Functions: Record<string, never>
    Enums: Record<string, never>
  }
}

// Domain types
export type IssueCategory = 'water' | 'roads' | 'healthcare' | 'education' | 'sanitation' | 'infrastructure'
export type IssuePriority = 'High' | 'Medium' | 'Low'
export type IssueStatus = 'Submitted' | 'Verified' | 'Assigned' | 'In Progress' | 'Resolved'
export type UserRole = 'District Planner' | 'Block Officer' | 'Panchayat Secretary' | 'Field Surveyor' | 'Citizen'

// Sector metrics stored per survey
export interface SectorMetric {
  numerator: number
  denominator: number
  score: number       // Computed: (numerator / denominator) × 100
  label?: string      // Human-readable denominator label
}

export interface SurveyMetrics {
  water?: SectorMetric
  roads?: SectorMetric
  healthcare?: SectorMetric
  sanitation?: SectorMetric
  education?: SectorMetric
  infrastructure?: SectorMetric
}

export type Profile = Database['public']['Tables']['profiles']['Row']
export type Survey = Database['public']['Tables']['surveys']['Row']
export type Issue = Database['public']['Tables']['issues']['Row']
export type IssueTimeline = Database['public']['Tables']['issue_timeline']['Row']
