import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { supabase } from './supabase'
import type { Database, Survey, Issue, IssueStatus, IssueCategory, IssuePriority, IssueTimeline } from './database.types'

type SurveyInsert = Database['public']['Tables']['surveys']['Insert']
type IssueInsert = Database['public']['Tables']['issues']['Insert']

// ─── Surveys ──────────────────────────────────────────────────────────────────

export function useSurveys(village?: string) {
  return useQuery({
    queryKey: ['surveys', village ?? 'all'],
    queryFn: async () => {
      let q = supabase
        .from('surveys')
        .select('*')
        .order('survey_date', { ascending: false })
        .order('created_at', { ascending: false })
      if (village) q = q.eq('village_name', village)
      const { data, error } = await q
      if (error) throw new Error(error.message || 'Database insert failed')
      return (data ?? []) as Survey[]
    },
  })
}

export function useLatestSurvey(village: string) {
  return useQuery({
    queryKey: ['survey-latest', village],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('surveys')
        .select('*')
        .eq('village_name', village)
        .order('survey_date', { ascending: false })
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle()
      if (error) throw new Error(error.message || 'Database insert failed')
      return data as Survey | null
    },
    enabled: !!village,
  })
}

export function useAllVillages() {
  return useQuery({
    queryKey: ['villages-list'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('surveys')
        .select('*')
        .order('survey_date', { ascending: false })
        .order('created_at', { ascending: false })
      if (error) throw new Error(error.message || 'Database insert failed')
      const seen = new Set<string>()
      return ((data ?? []) as Survey[]).filter(r => {
        if (seen.has(r.village_name)) return false
        seen.add(r.village_name)
        return true
      })
    },
  })
}

export function useCreateSurvey() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (survey: SurveyInsert) => {
      const insertData: Record<string, unknown> = { ...survey }
      for (let attempt = 0; attempt < 8; attempt++) {
        const { data, error } = await supabase
          .from('surveys')
          .insert(insertData as SurveyInsert)
          .select()
          .single()
        if (!error) return data as Survey

        if (error.message?.toLowerCase().includes('null value in column "id"')) {
          insertData.id = crypto.randomUUID()
          continue
        }
        const match = error.message?.match(/Could not find the '([^']+)' column/)
        if (match && match[1] in insertData) {
          delete insertData[match[1]]
          continue
        }
        throw new Error(error.message || 'Failed to save survey')
      }
      throw new Error('Failed to save survey')
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['surveys'] })
      qc.invalidateQueries({ queryKey: ['survey-latest'] })
      qc.invalidateQueries({ queryKey: ['villages-list'] })
    },
  })
}

export function useDeleteSurvey() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('surveys').delete().eq('id', id)
      if (error) throw new Error(error.message || 'Database insert failed')
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['surveys'] })
      qc.invalidateQueries({ queryKey: ['survey-latest'] })
      qc.invalidateQueries({ queryKey: ['villages-list'] })
    },
  })
}

// ─── Issues ───────────────────────────────────────────────────────────────────

export function useIssues(filters?: { village?: string; category?: string; status?: string }) {
  return useQuery({
    queryKey: ['issues', filters ?? {}],
    queryFn: async () => {
      let q = supabase.from('issues').select('*').order('created_at', { ascending: false })
      if (filters?.village && filters.village !== 'all') q = q.eq('village', filters.village)
      if (filters?.category && filters.category !== 'all') q = q.eq('category', filters.category as IssueCategory)
      if (filters?.status && filters.status !== 'all') q = q.eq('status', filters.status as IssueStatus)
      const { data, error } = await q
      if (error) throw new Error(error.message || 'Database insert failed')
      return (data ?? []) as Issue[]
    },
  })
}

export function useIssueById(issueId: string) {
  return useQuery({
    queryKey: ['issue', issueId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('issues')
        .select('*')
        .eq('id', issueId.trim().toUpperCase())
        .maybeSingle()
      if (error) throw new Error(error.message || 'Database insert failed')
      return data as Issue | null
    },
    enabled: !!issueId.trim(),
  })
}

export function useCreateIssue() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (payload: {
      village: string
      district?: string
      category: IssueCategory
      title: string
      description: string
      ward: string
      priority: IssuePriority
      reporter_name: string
      reporter_phone?: string
      photo_url?: string
      latitude?: number | null
      longitude?: number | null
      created_by?: string | null
    }) => {
      const year = new Date().getFullYear()
      const rand = Math.floor(1000 + Math.random() * 9000)
      const generatedId = `VP-${year}-${rand}`

      const insertData: Record<string, unknown> = {
        id: generatedId,
        village: payload.village,
        category: payload.category,
        title: payload.title,
        description: payload.description,
        ward: payload.ward,
        priority: payload.priority,
        status: 'Submitted',
        reporter_name: payload.reporter_name || 'Citizen',
      }
      if (payload.district) insertData.district = payload.district
      if (payload.reporter_phone) insertData.reporter_phone = payload.reporter_phone
      if (payload.photo_url) insertData.photo_url = payload.photo_url
      if (payload.latitude != null) insertData.latitude = payload.latitude
      if (payload.longitude != null) insertData.longitude = payload.longitude
      if (payload.created_by) insertData.created_by = payload.created_by

      // Resilient insert: handle missing optional columns or UUID id column on older tables
      let created: Issue | null = null
      for (let attempt = 0; attempt < 8; attempt++) {
        const { data, error } = await supabase
          .from('issues')
          .insert(insertData as IssueInsert)
          .select()
          .single()
        if (!error) {
          created = data as Issue
          break
        }
        if (error.message?.toLowerCase().includes('invalid input syntax for type uuid')) {
          insertData.id = crypto.randomUUID()
          continue
        }
        const match = error.message?.match(/Could not find the '([^']+)' column/)
        if (match && match[1] in insertData) {
          delete insertData[match[1]]
          continue
        }
        throw new Error(error.message || 'Database insert failed')
      }
      if (!created) throw new Error('Database insert failed')

      // Attempt to add initial timeline entry (succeeds if authenticated)
      await supabase.from('issue_timeline').insert({
        issue_id: created.id,
        action: 'Complaint Submitted',
        note: `Reported in ${created.village}${created.ward ? `, ${created.ward}` : ''}`,
        actor_name: created.reporter_name,
      })

      return created
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['issues'] })
    },
  })
}

export function useIssueTimeline(issueId: string) {
  return useQuery({
    queryKey: ['issue-timeline', issueId],
    retry: false,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('issue_timeline')
        .select('*')
        .eq('issue_id', issueId)
        .order('created_at', { ascending: true })
      if (error) {
        // Gracefully return empty timeline if issue_timeline table is not yet created
        return [] as IssueTimeline[]
      }
      return (data ?? []) as IssueTimeline[]
    },
    enabled: !!issueId,
  })
}

export function useUpdateIssueStatus() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({
      id,
      status,
      actorName,
      note,
      assignedTo,
    }: {
      id: string
      status: IssueStatus
      actorName: string
      note?: string
      assignedTo?: string
    }) => {
      const updatePayload: Database['public']['Tables']['issues']['Update'] = { status }
      if (assignedTo !== undefined) updatePayload.assigned_to = assignedTo
      if (status === 'Resolved' && note) updatePayload.resolution_note = note

      const { error } = await supabase.from('issues').update(updatePayload).eq('id', id)
      if (error) {
        if (error.message?.includes("resolution_note") || error.message?.includes("assigned_to")) {
          const { error: retryErr } = await supabase.from('issues').update({ status }).eq('id', id)
          if (retryErr) throw new Error(retryErr.message || 'Failed to update status')
        } else {
          throw new Error(error.message || 'Failed to update status')
        }
      }

      const { error: tlErr } = await supabase.from('issue_timeline').insert({
        issue_id: id,
        action: `Status updated to ${status}`,
        note: note || (assignedTo ? `Assigned to ${assignedTo}` : ''),
        actor_name: actorName,
      })
      if (tlErr) console.warn('Timeline insert warning:', tlErr.message)
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ['issues'] })
      qc.invalidateQueries({ queryKey: ['issue', vars.id] })
      qc.invalidateQueries({ queryKey: ['issue-timeline', vars.id] })
    },
  })
}

// ─── Storage Upload (issue-photos bucket) ─────────────────────────────────────

export async function uploadIssuePhoto(file: File): Promise<string> {
  const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg'
  const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
  const filePath = `complaints/${fileName}`

  const { error: uploadError } = await supabase.storage
    .from('issue-photos')
    .upload(filePath, file, { cacheControl: '3600', upsert: false })

  if (uploadError) {
    throw new Error(uploadError.message || 'Photo upload failed')
  }

  const { data } = supabase.storage.from('issue-photos').getPublicUrl(filePath)
  return data.publicUrl
}

// ─── Realtime subscriptions ───────────────────────────────────────────────────

export function useRealtimeIssues(onEvent?: (issue: Issue) => void) {
  const qc = useQueryClient()
  useEffect(() => {
    const channel = supabase
      .channel('issues-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'issues' }, payload => {
        qc.invalidateQueries({ queryKey: ['issues'] })
        if (payload.eventType === 'INSERT' && onEvent) {
          onEvent(payload.new as Issue)
        }
      })
      .subscribe()
    return () => {
      supabase.removeChannel(channel)
    }
  }, [qc])
}

export function useRealtimeSurveys(onEvent?: () => void) {
  const qc = useQueryClient()
  useEffect(() => {
    const channel = supabase
      .channel('surveys-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'surveys' }, () => {
        qc.invalidateQueries({ queryKey: ['surveys'] })
        qc.invalidateQueries({ queryKey: ['survey-latest'] })
        qc.invalidateQueries({ queryKey: ['villages-list'] })
        if (onEvent) onEvent()
      })
      .subscribe()
    return () => {
      supabase.removeChannel(channel)
    }
  }, [qc])
}
