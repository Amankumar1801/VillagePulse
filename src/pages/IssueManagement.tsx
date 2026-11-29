import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { DashboardSkeleton, ToastBanner } from '../components/motion/MotionPrimitives'
import {
  Search, X, AlertCircle, Download, Sparkles, Lock, CheckCircle2, ShieldCheck,
  ClipboardList, AlertTriangle, RefreshCw, Send, MapPin, Calendar, User, Bot,
  Droplets, Route, Plus, GraduationCap, Sprout, Building2, FileText, Clock
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useIssues, useIssueTimeline, useUpdateIssueStatus, useRealtimeIssues } from '../lib/queries'
import type { Issue, IssueStatus } from '../lib/database.types'
import { STATUS_COLORS, PRIORITY_COLORS } from '../lib/rdi'
import { cn, formatDate, formatDateTime } from '../lib/utils'
import { SAMPLE_ISSUES } from '../lib/sampleData'

const ALL_STATUSES: IssueStatus[] = ['Submitted', 'Verified', 'Assigned', 'In Progress', 'Resolved']
const ALL_CATEGORIES = ['water', 'roads', 'healthcare', 'education', 'sanitation', 'infrastructure']

const CATEGORY_META: Record<string, { icon: typeof Droplets; color: string; label: string }> = {
  water:          { icon: Droplets,      color: '#2E6FA7', label: 'Water' },
  roads:          { icon: Route,         color: '#2D8A4E', label: 'Roads' },
  healthcare:     { icon: Plus,          color: '#D9534F', label: 'Healthcare' },
  education:      { icon: GraduationCap, color: '#C88C45', label: 'Education' },
  sanitation:     { icon: Sprout,        color: '#2D8A4E', label: 'Sanitation' },
  infrastructure: { icon: Building2,     color: '#8B5A2B', label: 'Infrastructure' },
}

export default function IssueManagement() {
  const { profile, user, isOfficer } = useAuth()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [villageFilter, setVillageFilter] = useState('all')
  const [selected, setSelected] = useState<Issue | null>(null)
  const [statusNote, setStatusNote] = useState('')
  const [updateError, setUpdateError] = useState('')
  const [toastMsg, setToastMsg] = useState<string | null>(null)
  const [page, setPage] = useState(1)

  const { data: dbIssues = [], isLoading, error } = useIssues()
  useRealtimeIssues()

  const usingSample = dbIssues.length === 0
  const issues = usingSample ? SAMPLE_ISSUES : dbIssues

  useEffect(() => {
    if (!selected && issues.length > 0) {
      setSelected(issues[0])
    }
  }, [issues, selected])

  const { data: timeline = [] } = useIssueTimeline(selected?.id || '')
  const updateStatus = useUpdateIssueStatus()

  const filtered = issues.filter(c => {
    const matchSearch =
      !search ||
      c.title.toLowerCase().includes(search.toLowerCase()) ||
      c.id.toLowerCase().includes(search.toLowerCase()) ||
      c.village.toLowerCase().includes(search.toLowerCase())
    const matchStatus = statusFilter === 'all' || c.status === statusFilter
    const matchCat = categoryFilter === 'all' || c.category === categoryFilter
    const matchVillage = villageFilter === 'all' || c.village === villageFilter
    return matchSearch && matchStatus && matchCat && matchVillage
  })

  const pageSize = 8
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const pageItems = filtered.slice((page - 1) * pageSize, page * pageSize)

  const handleStatusChange = async (newStatus: IssueStatus, customNote?: string) => {
    if (!selected || usingSample || !isOfficer) return
    setUpdateError('')
    const actor = `${profile?.full_name || user?.email || 'Officer'} (${profile?.role || 'District Planner'})`
    try {
      await updateStatus.mutateAsync({
        id: selected.id,
        status: newStatus,
        actorName: actor,
        note: customNote ?? (statusNote.trim() || undefined),
      })
      setSelected({
        ...selected,
        status: newStatus,
        resolution_note: newStatus === 'Resolved' ? (customNote || statusNote.trim() || selected.resolution_note) : selected.resolution_note,
      })
      setStatusNote('')
      setToastMsg(`Issue ${selected.id} updated to "${newStatus}"`)
      setTimeout(() => setToastMsg(null), 2800)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to update status.'
      setUpdateError(msg)
    }
  }

  const handleExportCSV = () => {
    const header = ['ID', 'Title', 'Category', 'Priority', 'Status', 'Village', 'Date']
    const rows = filtered.map(i => [i.id, i.title, i.category, i.priority, i.status, i.village, formatDate(i.created_at)])
    const csv = [header, ...rows].map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'villagepulse-issues.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  const counts = {
    total: usingSample ? 52 : issues.length,
    pending: usingSample ? 14 : issues.filter(i => i.status === 'Submitted' || i.status === 'Verified').length,
    inProgress: usingSample ? 11 : issues.filter(i => i.status === 'In Progress' || i.status === 'Assigned').length,
    resolved: usingSample ? 21 : issues.filter(i => i.status === 'Resolved').length,
    submitted: usingSample ? 6 : issues.filter(i => i.status === 'Submitted').length,
  }

  if (isLoading) {
    return <DashboardSkeleton />
  }

  return (
    <div className="p-5 sm:p-6 max-w-[1400px] mx-auto space-y-5 animate-fade-in">
      {usingSample && (
        <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-amber-50 border border-amber-200 w-fit">
          <Sparkles size={13} className="text-amber-600" />
          <span className="text-xs text-amber-800 font-medium">Illustrative Demo Data</span>
        </div>
      )}

      {/* ── HEADER ── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#E6F4EA] text-[#163B2E] flex items-center justify-center shrink-0 mt-0.5">
            <ClipboardList size={20} />
          </div>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="font-manrope font-extrabold text-2xl sm:text-[26px] text-[#163B2E] leading-tight">
                Issue Management
              </h1>
              <span className={cn(
                'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border',
                isOfficer
                  ? 'bg-[#E6F4EA] text-[#163B2E] border-[#B9D4B0]'
                  : 'bg-amber-50 text-amber-800 border-amber-200'
              )}>
                {isOfficer ? <ShieldCheck size={12} /> : <Lock size={12} />}
                {isOfficer ? `${profile?.role} Access` : 'Citizen View (Read-Only)'}
              </span>
            </div>
            <p className="text-sm text-gray-500">Review, verify and manage community reports</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-gray-200 shadow-sm text-xs font-semibold text-[#252925]">
            <MapPin size={14} className="text-[#163B2E]" />
            <select
              value={villageFilter}
              onChange={e => setVillageFilter(e.target.value)}
              className="bg-transparent focus:outline-none cursor-pointer"
            >
              <option value="all">All Villages</option>
              <option value="Bhagatpur">Bhagatpur Village</option>
            </select>
          </div>
          <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-gray-200 shadow-sm text-xs font-semibold text-[#252925]">
            <Calendar size={14} className="text-[#163B2E]" />
            <span>Jan 2025 – Mar 2025</span>
          </div>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
          <AlertCircle size={16} /> Error loading complaints from Supabase.
        </div>
      )}

      {/* ── MAIN 2-COLUMN WORKSPACE ── */}
      <div className="grid lg:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN (7/12): 5 KPI Tiles + Filters + Table */}
        <div className={cn('space-y-4', selected ? 'lg:col-span-7' : 'lg:col-span-12')}>
          {/* 5 KPI Tiles */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {[
              { label: 'Total Reports', value: counts.total, color: 'text-[#163B2E]', icon: FileText, bg: 'bg-[#E6F4EA]', fg: 'text-[#2D8A4E]' },
              { label: 'Pending', value: counts.pending, color: 'text-[#C88C45]', icon: AlertTriangle, bg: 'bg-[#FDF3E7]', fg: 'text-[#C88C45]' },
              { label: 'In Progress', value: counts.inProgress, color: 'text-[#2563EB]', icon: RefreshCw, bg: 'bg-[#EFF6FF]', fg: 'text-[#2563EB]' },
              { label: 'Resolved', value: counts.resolved, color: 'text-[#2D8A4E]', icon: CheckCircle2, bg: 'bg-[#E6F4EA]', fg: 'text-[#2D8A4E]' },
              { label: 'Submitted', value: counts.submitted, color: 'text-[#163B2E]', icon: Send, bg: 'bg-[#E6F4EA]', fg: 'text-[#2D8A4E]' },
            ].map(tile => {
              const Icon = tile.icon
              return (
                <div key={tile.label} className="bg-white rounded-2xl p-3.5 border border-gray-100 shadow-card">
                  <p className="text-[11px] font-semibold text-gray-500">{tile.label}</p>
                  <div className="flex items-center justify-between mt-1.5">
                    <span className={cn('font-manrope font-extrabold text-2xl', tile.color)}>{tile.value}</span>
                    <div className={cn('w-7 h-7 rounded-full flex items-center justify-center', tile.bg, tile.fg)}>
                      <Icon size={14} />
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Filters Row */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex-1 min-w-[180px] relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={search}
                onChange={e => { setSearch(e.target.value); setPage(1) }}
                placeholder="Search by ID, issue or location…"
                className="w-full pl-8 pr-3 py-2 rounded-xl border border-gray-200 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-[#163B2E]"
              />
            </div>

            <select
              value={categoryFilter}
              onChange={e => { setCategoryFilter(e.target.value); setPage(1) }}
              className="px-3 py-2 rounded-xl border border-gray-200 text-xs font-medium bg-white capitalize"
            >
              <option value="all">All Categories</option>
              {ALL_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>

            <select
              value={statusFilter}
              onChange={e => { setStatusFilter(e.target.value); setPage(1) }}
              className="px-3 py-2 rounded-xl border border-gray-200 text-xs font-medium bg-white"
            >
              <option value="all">All Status</option>
              {ALL_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
            </select>

            <button
              type="button"
              onClick={handleExportCSV}
              className="px-3.5 py-2 rounded-xl border border-[#B9D4B0] bg-[#EFF6EC] text-[#163B2E] text-xs font-bold flex items-center gap-1.5 hover:bg-[#D8E7D2] transition-colors"
            >
              <Download size={13} /> Export
            </button>
          </div>

          {/* Complaints Table */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-card overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-[#FAF8F4] border-b border-gray-100 text-gray-500">
                  <th className="text-left py-3 px-3.5 font-semibold">ID</th>
                  <th className="text-left py-3 px-3.5 font-semibold">Issue</th>
                  <th className="text-left py-3 px-3.5 font-semibold hidden sm:table-cell">Category</th>
                  <th className="text-left py-3 px-3.5 font-semibold hidden md:table-cell">Priority</th>
                  <th className="text-left py-3 px-3.5 font-semibold">Status</th>
                  <th className="text-right py-3 px-3.5 font-semibold hidden lg:table-cell">Date</th>
                </tr>
              </thead>
              <tbody>
                {pageItems.map(c => {
                  const cat = CATEGORY_META[c.category] ?? { icon: FileText, color: '#6B7280', label: c.category }
                  const CatIcon = cat.icon
                  const isActive = selected?.id === c.id
                  return (
                    <tr
                      key={c.id}
                      onClick={() => setSelected(c)}
                      className={cn(
                        'border-b border-gray-50 cursor-pointer transition-colors',
                        isActive ? 'bg-[#E6F4EA]/80' : 'hover:bg-[#FAF8F4]'
                      )}
                    >
                      <td className="py-3 px-3.5 font-mono font-bold text-[#163B2E] whitespace-nowrap">{c.id}</td>
                      <td className="py-3 px-3.5 font-medium text-[#252925] max-w-[190px] truncate">{c.title}</td>
                      <td className="py-3 px-3.5 hidden sm:table-cell whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 text-gray-600 capitalize">
                          <CatIcon size={13} style={{ color: cat.color }} />
                          {cat.label}
                        </span>
                      </td>
                      <td className="py-3 px-3.5 hidden md:table-cell">
                        <span className={cn('status-badge border text-[11px]', PRIORITY_COLORS[c.priority] || '')}>
                          {c.priority}
                        </span>
                      </td>
                      <td className="py-3 px-3.5 whitespace-nowrap">
                        <span className={cn('status-badge border text-[11px]', STATUS_COLORS[c.status] || '')}>
                          {c.status}
                        </span>
                      </td>
                      <td className="py-3 px-3.5 text-right text-gray-400 hidden lg:table-cell whitespace-nowrap">
                        {formatDate(c.created_at)}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
            {filtered.length === 0 && (
              <div className="py-10 text-center text-gray-400 text-xs">No complaints match your filters.</div>
            )}
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between text-xs text-gray-500 pt-1">
            <span>Showing {pageItems.length} of {filtered.length} reports</span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage(p => Math.max(1, p - 1))}
                className="w-7 h-7 rounded-lg bg-white border border-gray-200 flex items-center justify-center disabled:opacity-40"
              >
                ‹
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(n => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setPage(n)}
                  className={cn(
                    'w-7 h-7 rounded-lg text-xs font-bold',
                    page === n ? 'bg-[#163B2E] text-white' : 'bg-white border border-gray-200 text-gray-600'
                  )}
                >
                  {n}
                </button>
              ))}
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                className="w-7 h-7 rounded-lg bg-white border border-gray-200 flex items-center justify-center disabled:opacity-40"
              >
                ›
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN (5/12): ISSUE DETAILS INSPECTOR */}
        {selected && (
          <motion.div
            key={selected.id}
            initial={{ opacity: 0, x: 14 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.22 }}
            className="lg:col-span-5 bg-white rounded-2xl p-5 border border-gray-100 shadow-card space-y-4"
          >
            {/* Inspector Header */}
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h2 className="font-manrope font-bold text-base text-[#163B2E]">Issue Details</h2>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-[#163B2E] text-white font-mono text-[11px] font-bold">
                  {selected.id}
                </span>
                <button
                  onClick={() => setSelected(null)}
                  className="p-1 hover:bg-gray-100 rounded-lg text-gray-400"
                  aria-label="Close details"
                >
                  <X size={15} />
                </button>
              </div>
            </div>

            {/* Photo + Key Metadata */}
            <div className="grid grid-cols-12 gap-3.5 items-start">
              <div className="col-span-5">
                {selected.photo_url ? (
                  <img
                    src={selected.photo_url}
                    alt="Complaint evidence"
                    className="w-full h-24 object-cover rounded-xl border border-gray-100"
                  />
                ) : (
                  <div className="w-full h-24 rounded-xl bg-[#EFF6EC] border border-[#CFE2C8] flex flex-col items-center justify-center text-[#2D8A4E] text-[11px] font-medium p-2 text-center">
                    <MapPin size={18} className="mb-1" />
                    <span>{selected.village}</span>
                  </div>
                )}
              </div>
              <div className="col-span-7 space-y-1 text-xs">
                <h3 className="font-manrope font-bold text-sm text-[#163B2E] leading-snug">{selected.title}</h3>
                <p className="text-gray-500 capitalize">Category: <strong className="text-[#252925]">{selected.category}</strong></p>
                <p className="text-gray-500 flex items-center gap-1">
                  <MapPin size={11} /> {selected.ward || selected.village}, {selected.village}
                </p>
                <p className="text-gray-400 text-[11px] flex items-center gap-1">
                  <User size={11} /> {selected.reporter_name} • {formatDate(selected.created_at)}
                </p>
              </div>
            </div>

            {/* Priority / Status / Assigned Pills */}
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="p-2 rounded-xl bg-[#FAF8F4] border border-gray-100">
                <p className="text-[10px] text-gray-400 uppercase font-semibold">Priority</p>
                <span className={cn('status-badge border mt-1 inline-block text-[11px]', PRIORITY_COLORS[selected.priority] || '')}>
                  {selected.priority}
                </span>
              </div>
              <div className="p-2 rounded-xl bg-[#FAF8F4] border border-gray-100">
                <p className="text-[10px] text-gray-400 uppercase font-semibold">Status</p>
                <span className={cn('status-badge border mt-1 inline-block text-[11px]', STATUS_COLORS[selected.status] || '')}>
                  {selected.status}
                </span>
              </div>
              <div className="p-2 rounded-xl bg-[#FAF8F4] border border-gray-100">
                <p className="text-[10px] text-gray-400 uppercase font-semibold">Assigned To</p>
                <p className="text-[11px] font-semibold text-[#163B2E] mt-1 truncate">
                  {selected.assigned_to || 'District Office'}
                </p>
              </div>
            </div>

            {/* Description */}
            <div>
              <p className="text-xs font-bold text-[#163B2E] mb-1">Description</p>
              <p className="text-xs text-gray-600 leading-relaxed">
                {selected.description || 'No description provided.'}
              </p>
            </div>

            {/* AI Analysis Box */}
            <div className="p-3 rounded-xl bg-[#EFF6EC] border border-[#CFE2C8] flex items-start gap-2.5 text-xs">
              <div className="w-6 h-6 rounded-lg bg-[#2D8A4E] text-white flex items-center justify-center shrink-0 mt-0.5">
                <Bot size={14} />
              </div>
              <div>
                <p className="font-bold text-[#163B2E]">AI Analysis</p>
                <p className="text-gray-600 mt-0.5 leading-snug">
                  Category: <span className="capitalize">{selected.category}</span> • Priority: {selected.priority}.
                  Suggested action: Field verification and department dispatch to prevent service disruption.
                </p>
              </div>
            </div>

            {/* Bottom Split: Progress Timeline + Actions */}
            <div className="grid sm:grid-cols-12 gap-4 border-t border-gray-100 pt-3">
              <div className="sm:col-span-6 space-y-2.5">
                <p className="text-xs font-bold text-[#163B2E]">Progress Timeline</p>
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {timeline.length === 0 ? (
                    <div className="flex items-start gap-2 text-xs">
                      <CheckCircle2 size={14} className="text-[#2D8A4E] shrink-0 mt-0.5" />
                      <div>
                        <p className="font-semibold text-[#252925]">Report Submitted</p>
                        <p className="text-[11px] text-gray-400">{formatDateTime(selected.created_at)}</p>
                      </div>
                    </div>
                  ) : (
                    timeline.map(ev => (
                      <div key={ev.id} className="flex items-start gap-2 text-xs">
                        <Clock size={13} className="text-[#2D8A4E] shrink-0 mt-0.5" />
                        <div>
                          <p className="font-semibold text-[#252925]">{ev.action}</p>
                          {ev.note && <p className="text-[11px] text-gray-500">{ev.note}</p>}
                          <p className="text-[10px] text-gray-400">{ev.actor_name} • {formatDateTime(ev.created_at)}</p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="sm:col-span-6 space-y-2">
                <p className="text-xs font-bold text-[#163B2E]">Actions</p>
                {usingSample ? (
                  <p className="text-[11px] text-gray-500 bg-[#FAF8F4] p-2.5 rounded-xl border border-gray-100">
                    Demo record — live officer actions activate on real citizen submissions.
                  </p>
                ) : isOfficer ? (
                  <div className="space-y-2">
                    {updateError && (
                      <p className="text-[11px] text-red-600 bg-red-50 border border-red-200 rounded-lg p-1.5">{updateError}</p>
                    )}
                    <input
                      type="text"
                      value={statusNote}
                      onChange={e => setStatusNote(e.target.value)}
                      placeholder="Add officer note…"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-gray-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#163B2E]"
                    />
                    <select
                      value={selected.status}
                      disabled={updateStatus.isPending}
                      onChange={e => handleStatusChange(e.target.value as IssueStatus)}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-gray-200 text-xs font-semibold bg-white"
                    >
                      {ALL_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                    {selected.status !== 'Resolved' && (
                      <button
                        type="button"
                        disabled={updateStatus.isPending}
                        onClick={() => handleStatusChange('Resolved', statusNote.trim() || 'Approved and marked resolved by District Planner.')}
                        className="w-full py-2 rounded-xl bg-[#163B2E] text-white text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-[#102D24] disabled:opacity-60"
                      >
                        <CheckCircle2 size={13} /> Approve &amp; Resolve
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="flex items-start gap-2 p-2.5 rounded-xl bg-[#FAF8F4] border border-gray-200 text-[11px] text-gray-600">
                    <Lock size={13} className="text-amber-600 shrink-0 mt-0.5" />
                    <span>Read-only for citizens. Only a District Planner can update or resolve issues.</span>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </div>
      <ToastBanner message={toastMsg} onClose={() => setToastMsg(null)} />
    </div>
  )
}
