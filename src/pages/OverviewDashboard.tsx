import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { AnimatedNumber, RDIRing, PulseLineMotif, DashboardSkeleton } from '../components/motion/MotionPrimitives'
import {
  CheckCircle2, AlertTriangle, MapPin, Calendar, BarChart3, Check, ArrowRight,
  Droplets, Route, Plus, GraduationCap, Recycle, Building2, PlusCircle
} from 'lucide-react'
import {
  RadarChart, PolarGrid, PolarAngleAxis, Radar, ResponsiveContainer,
  PieChart, Pie, Cell, Tooltip, AreaChart, Area, XAxis, YAxis, CartesianGrid
} from 'recharts'
import { useAuth } from '../contexts/AuthContext'
import { useSurveys, useIssues, useRealtimeSurveys, useRealtimeIssues } from '../lib/queries'
import { computeRDI, SECTOR_META } from '../lib/rdi'
import type { Issue } from '../lib/database.types'
import { cn, formatDate } from '../lib/utils'

const SECTOR_ICONS: Record<string, { icon: typeof Droplets; bg: string; fg: string; bar: string }> = {
  water:          { icon: Droplets,      bg: '#E8F2FC', fg: '#2E6FA7', bar: '#E08B35' },
  roads:          { icon: Route,         bg: '#EAF5EA', fg: '#2D7A47', bar: '#5CB85C' },
  healthcare:     { icon: Plus,          bg: '#FDECEC', fg: '#D9534F', bar: '#F0AD4E' },
  education:      { icon: GraduationCap, bg: '#EEF7EA', fg: '#3E8E41', bar: '#8B5CF6' },
  sanitation:     { icon: Recycle,       bg: '#FDF3E7', fg: '#C88C45', bar: '#E5A84F' },
  infrastructure: { icon: Building2,     bg: '#F5EFE6', fg: '#8B6B4A', bar: '#5CB85C' },
}

const STATUS_DONUT_COLORS: Record<string, string> = {
  Resolved: '#2D8A4E',
  'In Progress': '#E59A24',
  Verified: '#8B5CF6',
  Assigned: '#F5B076',
  Submitted: '#38BDF8',
}

const ALL_STATUSES = ['Resolved', 'In Progress', 'Verified', 'Assigned', 'Submitted'] as const

export default function OverviewDashboard() {
  const { profile, isOfficer } = useAuth()
  const firstName = profile?.full_name?.split(' ')[0] || 'User'
  const [selectedVillage, setSelectedVillage] = useState('')
  const [period, setPeriod] = useState('All Periods')

  const { data: surveys = [], isLoading: surveysLoading } = useSurveys()
  const { data: issues = [], isLoading: issuesLoading, refetch: refetchIssues } = useIssues()

  useRealtimeSurveys()
  useRealtimeIssues((_newIssue: Issue) => refetchIssues())

  const isLoading = surveysLoading || issuesLoading

  const activeSurvey = surveys.find(s => s.village_name === selectedVillage) ?? surveys[0] ?? null
  const rdiResult = activeSurvey ? computeRDI(activeSurvey.metrics) : null

  const currentRdi = rdiResult?.rdi ?? 0
  const completeness = rdiResult?.completeness ?? 0
  const totalIssues = issues.length
  const pendingIssues = issues.filter(i => i.status === 'Submitted' || i.status === 'Verified').length
  const resolvedIssues = issues.filter(i => i.status === 'Resolved').length

  const donutData = ALL_STATUSES.map(status => {
    const value = issues.filter(i => i.status === status).length
    const pct = totalIssues > 0 ? `${Math.round((value / totalIssues) * 100)}%` : '0%'
    return {
      name: status,
      value,
      pct,
      color: STATUS_DONUT_COLORS[status],
    }
  })

  const activeDonutSlices = totalIssues > 0 ? donutData.filter(d => d.value > 0) : [{ name: 'No Reports', value: 1, color: '#E5E7EB', pct: '0%' }]

  const radarData = SECTOR_META.map(m => ({
    subject: m.label,
    score: rdiResult?.sectorScores[m.key] ?? 0,
    fullMark: 100,
  }))

  const trendData = surveys.length > 0
    ? [...surveys].reverse().slice(-6).map(s => ({
        label: s.period_label || formatDate(s.survey_date),
        rdi: typeof s.rdi_score === 'number' ? s.rdi_score : computeRDI(s.metrics).rdi,
      }))
    : [{ label: 'Current', rdi: 0 }]

  // Dynamic summary insights from real data
  const scoredSectors = SECTOR_META
    .map(m => ({ label: m.label, score: rdiResult?.sectorScores[m.key] ?? null }))
    .filter((s): s is { label: string; score: number } => s.score !== null)
    .sort((a, b) => b.score - a.score)

  const strongest = scoredSectors[0] ?? null
  const weakest = scoredSectors.length > 0 ? scoredSectors[scoredSectors.length - 1] : null

  if (isLoading) {
    return <DashboardSkeleton />
  }

  return (
    <div className="p-5 sm:p-6 max-w-[1400px] mx-auto space-y-5 animate-fade-in">
      {/* ── GREETING & SELECTORS ── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-manrope font-extrabold text-2xl sm:text-[28px] text-[#163B2E] leading-tight">
            Good Morning, {firstName} 👋
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {activeSurvey
              ? <>Live development overview for <strong>{activeSurvey.village_name}</strong>.</>
              : 'Live development overview — metrics start at 0 until surveys and complaints are added.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-gray-200 shadow-sm text-xs font-semibold text-[#252925]">
            <MapPin size={14} className="text-[#163B2E]" />
            <select
              value={activeSurvey?.village_name ?? ''}
              onChange={e => setSelectedVillage(e.target.value)}
              className="bg-transparent focus:outline-none cursor-pointer"
            >
              {surveys.length === 0 ? (
                <option value="">No villages yet</option>
              ) : (
                Array.from(new Set(surveys.map(s => s.village_name))).map(name => (
                  <option key={name} value={name}>{name}</option>
                ))
              )}
            </select>
          </div>

          <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-gray-200 shadow-sm text-xs font-semibold text-[#252925]">
            <Calendar size={14} className="text-[#163B2E]" />
            <select
              value={period}
              onChange={e => setPeriod(e.target.value)}
              className="bg-transparent focus:outline-none cursor-pointer"
            >
              <option>All Periods</option>
            </select>
          </div>

          {isOfficer && (
            <Link
              to="/surveys/new"
              className="px-3.5 py-2 rounded-xl bg-[#163B2E] text-white text-xs font-bold flex items-center gap-1.5 hover:bg-[#102D24] transition-colors"
            >
              <PlusCircle size={14} /> Add Survey
            </Link>
          )}
        </div>
      </div>

      {/* ── TOP KPI ROW ── */}
      <div className="grid lg:grid-cols-12 gap-4">
        {/* RDI Hero Card */}
        <div className="lg:col-span-5 relative rounded-2xl overflow-hidden shadow-card min-h-[148px] flex flex-col justify-center p-6 text-white bg-[#102D24]">
          <img
            src="/images/landing-hero-bg.jpg"
            alt="Rural village"
            className="absolute inset-0 w-full h-full object-cover object-right"
          />
          <div
            className="absolute inset-0"
            style={{
              background: 'linear-gradient(95deg, rgba(16,45,36,0.94) 0%, rgba(16,45,36,0.82) 48%, rgba(16,45,36,0.22) 100%)',
            }}
          />
          <div className="relative z-10 flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-white/90">Rural Development Index (RDI)</p>
              <div className="flex items-baseline gap-1.5 mt-1">
                <AnimatedNumber
                  value={currentRdi}
                  decimals={1}
                  className="font-manrope font-extrabold text-5xl tracking-tight text-white"
                />
                <span className="text-lg text-white/75 font-medium">/ 100</span>
              </div>
              <p className="text-xs text-white/75 mt-2">
                {activeSurvey ? `${activeSurvey.village_name} • ${rdiResult?.recordedCount ?? 0}/6 sectors` : 'No survey recorded yet'}
              </p>
            </div>
            <RDIRing score={currentRdi} size={74} strokeWidth={6} dark />
          </div>
          <PulseLineMotif light className="relative z-10 mt-2 opacity-70" />
        </div>

        {/* Right 3 Metric Cards */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.08 }}
          className="lg:col-span-7 grid sm:grid-cols-3 gap-4"
        >
          <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-card hover:shadow-card-hover transition-shadow flex flex-col justify-between">
            <p className="text-xs font-semibold text-[#252925]">Data Completeness</p>
            <div className="flex items-center justify-between my-2">
              <span className="font-manrope font-extrabold text-4xl text-[#163B2E]">
                <AnimatedNumber value={completeness} />%
              </span>
              <div className="w-8 h-8 rounded-full bg-[#E6F4EA] flex items-center justify-center">
                <CheckCircle2 size={18} className="text-[#2D8A4E]" />
              </div>
            </div>
            <p className="text-xs text-gray-500">{rdiResult?.recordedCount ?? 0} of 6 sectors</p>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-card hover:shadow-card-hover transition-shadow flex flex-col justify-between">
            <p className="text-xs font-semibold text-[#252925]">Total Reports</p>
            <div className="flex items-center justify-between my-2">
              <AnimatedNumber value={totalIssues} className="font-manrope font-extrabold text-4xl text-[#163B2E]" />
              <div className="w-8 h-8 rounded-full bg-[#E6F4EA] flex items-center justify-center">
                <CheckCircle2 size={18} className="text-[#2D8A4E]" />
              </div>
            </div>
            <p className="text-xs text-[#2D8A4E] font-semibold">
              {resolvedIssues} <span className="text-gray-500 font-normal">resolved</span>
            </p>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-card hover:shadow-card-hover transition-shadow flex flex-col justify-between">
            <p className="text-xs font-semibold text-[#252925]">Pending Action</p>
            <div className="flex items-center justify-between my-2">
              <AnimatedNumber value={pendingIssues} className="font-manrope font-extrabold text-4xl text-[#C88C45]" />
              <div className="w-8 h-8 rounded-full bg-[#FDF3E7] flex items-center justify-center">
                <AlertTriangle size={18} className="text-[#C88C45]" />
              </div>
            </div>
            <p className="text-xs text-gray-500">Needs attention</p>
          </div>
        </motion.div>
      </div>

      {/* ── MIDDLE ANALYTICS ROW ── */}
      <div className="grid lg:grid-cols-3 gap-4">
        {/* Sector Performance */}
        <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-card">
          <h2 className="font-manrope font-bold text-base text-[#163B2E] mb-4">Sector Performance</h2>
          <div className="space-y-3">
            {SECTOR_META.map(m => {
              const score = rdiResult?.sectorScores[m.key] ?? null
              const cfg = SECTOR_ICONS[m.key]
              const Icon = cfg.icon
              return (
                <div key={m.key} className="flex items-center gap-3">
                  <div
                    className="w-7 h-7 rounded-full flex items-center justify-center shrink-0"
                    style={{ backgroundColor: cfg.bg, color: cfg.fg }}
                  >
                    <Icon size={14} />
                  </div>
                  <span className="text-xs font-semibold text-[#252925] w-24 shrink-0">{m.label}</span>
                  <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-700"
                      style={{ width: `${score ?? 0}%`, backgroundColor: cfg.bar }}
                    />
                  </div>
                  <span className="text-xs font-bold text-[#163B2E] w-7 text-right">
                    {score !== null ? score.toFixed(0) : '0'}
                  </span>
                </div>
              )
            })}
          </div>
        </div>

        {/* Development Profile Radar */}
        <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-card">
          <h2 className="font-manrope font-bold text-base text-[#163B2E] mb-2">Development Profile</h2>
          <ResponsiveContainer width="100%" height={230}>
            <RadarChart data={radarData}>
              <PolarGrid stroke="#D8E7D2" />
              <PolarAngleAxis dataKey="subject" tick={{ fontSize: 11, fill: '#4B5563', fontFamily: 'Inter' }} />
              <Radar name="Score" dataKey="score" stroke="#2D8A4E" fill="#52C478" fillOpacity={0.28} strokeWidth={2} />
              <Tooltip contentStyle={{ fontSize: 12, fontFamily: 'Inter', border: '1px solid #E5E7EB', borderRadius: 8 }} />
            </RadarChart>
          </ResponsiveContainer>
        </div>

        {/* Complaint Status Donut */}
        <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-card flex flex-col">
          <h2 className="font-manrope font-bold text-base text-[#163B2E] mb-2">Complaint Status</h2>
          <div className="flex-1 grid grid-cols-12 items-center gap-2">
            <div className="col-span-6 relative h-[190px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={activeDonutSlices}
                    cx="50%"
                    cy="50%"
                    innerRadius={48}
                    outerRadius={72}
                    paddingAngle={totalIssues > 0 ? 2 : 0}
                    dataKey="value"
                  >
                    {activeDonutSlices.map((entry, i) => (
                      <Cell key={i} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ fontSize: 12, fontFamily: 'Inter', border: '1px solid #E5E7EB', borderRadius: 8 }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="font-manrope font-extrabold text-2xl text-[#163B2E] leading-none">{totalIssues}</span>
                <span className="text-[11px] text-gray-500 mt-0.5">Reports</span>
              </div>
            </div>

            <div className="col-span-6 space-y-2.5">
              {donutData.map(d => (
                <div key={d.name} className="flex items-center justify-between text-xs gap-1.5">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: d.color }} />
                    <span className="text-gray-600 truncate">{d.name}</span>
                  </div>
                  <span className="font-semibold text-[#252925] shrink-0">
                    {d.value} <span className="text-gray-400 font-normal">({d.pct})</span>
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ── BOTTOM ROW ── */}
      <div className="grid lg:grid-cols-12 gap-4">
        {/* RDI Trend */}
        <div className="lg:col-span-4 bg-white rounded-2xl p-5 border border-gray-100 shadow-card">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-manrope font-bold text-base text-[#163B2E]">
              RDI Trend <span className="text-xs font-normal text-gray-500">({surveys.length} surveys)</span>
            </h2>
            <span className="px-2 py-0.5 rounded-md bg-[#163B2E] text-white text-xs font-bold">
              {currentRdi.toFixed(1)}
            </span>
          </div>
          <ResponsiveContainer width="100%" height={185}>
            <AreaChart data={trendData}>
              <defs>
                <linearGradient id="rdiTrendFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#2D8A4E" stopOpacity={0.22} />
                  <stop offset="95%" stopColor="#2D8A4E" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#6B7280' }} axisLine={false} tickLine={false} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#6B7280' }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ fontSize: 12, fontFamily: 'Inter', border: '1px solid #E5E7EB', borderRadius: 8 }} />
              <Area
                type="monotone"
                dataKey="rdi"
                stroke="#2D8A4E"
                strokeWidth={2.5}
                fill="url(#rdiTrendFill)"
                dot={{ r: 4, fill: '#FFFFFF', stroke: '#2D8A4E', strokeWidth: 2 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Recent Complaints Table */}
        <div className="lg:col-span-5 bg-white rounded-2xl p-5 border border-gray-100 shadow-card">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-manrope font-bold text-base text-[#163B2E]">Recent Complaints</h2>
            <Link to="/issues" className="text-xs font-semibold text-[#163B2E] hover:underline flex items-center gap-1">
              View All <ArrowRight size={12} />
            </Link>
          </div>
          {issues.length === 0 ? (
            <div className="py-10 text-center text-xs text-gray-400">
              No citizen complaints submitted yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-gray-100 text-gray-500">
                    <th className="text-left py-2 pr-2 font-semibold">ID</th>
                    <th className="text-left py-2 pr-2 font-semibold">Issue</th>
                    <th className="text-left py-2 pr-2 font-semibold">Category</th>
                    <th className="text-left py-2 pr-2 font-semibold">Status</th>
                    <th className="text-right py-2 font-semibold">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {issues.slice(0, 4).map(c => (
                    <tr key={c.id} className="border-b border-gray-50 last:border-0">
                      <td className="py-2.5 pr-2 font-mono font-semibold text-[#252925] whitespace-nowrap">{c.id}</td>
                      <td className="py-2.5 pr-2 text-[#252925] max-w-[160px] truncate">{c.title}</td>
                      <td className="py-2.5 pr-2 capitalize text-gray-600 whitespace-nowrap">{c.category}</td>
                      <td className="py-2.5 pr-2 whitespace-nowrap">
                        <span className={cn(
                          'px-2 py-0.5 rounded-full text-[11px] font-semibold',
                          c.status === 'Verified' ? 'bg-green-50 text-green-700 border border-green-200' :
                          c.status === 'In Progress' ? 'bg-amber-50 text-amber-700 border border-amber-200' :
                          c.status === 'Assigned' ? 'bg-orange-50 text-orange-700 border border-orange-200' :
                          c.status === 'Resolved' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                          'bg-gray-100 text-gray-700'
                        )}>
                          {c.status}
                        </span>
                      </td>
                      <td className="py-2.5 text-right text-gray-400 whitespace-nowrap">{formatDate(c.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Live Development Summary */}
        <div className="lg:col-span-3 rounded-2xl p-5 bg-[#EFF6EC] border border-[#CFE2C8] shadow-card flex flex-col justify-between space-y-3">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <div className="w-7 h-7 rounded-lg bg-[#2D8A4E] text-white flex items-center justify-center">
                <BarChart3 size={16} />
              </div>
              <h2 className="font-manrope font-bold text-sm text-[#163B2E]">Development Summary</h2>
            </div>

            {activeSurvey ? (
              <ul className="space-y-2 text-xs text-[#252925]">
                <li className="flex items-start gap-2">
                  <Check size={14} className="text-[#2D8A4E] shrink-0 mt-0.5" />
                  <span>
                    <strong>{activeSurvey.village_name}</strong> RDI is <strong>{currentRdi.toFixed(1)} / 100</strong> ({completeness}% complete).
                  </span>
                </li>
                {strongest && (
                  <li className="flex items-start gap-2">
                    <Check size={14} className="text-[#2D8A4E] shrink-0 mt-0.5" />
                    <span>
                      <strong>Strongest sector:</strong> {strongest.label} ({strongest.score.toFixed(0)}).
                    </span>
                  </li>
                )}
                {weakest && (
                  <li className="flex items-start gap-2">
                    <Check size={14} className="text-[#2D8A4E] shrink-0 mt-0.5" />
                    <span>
                      <strong>Lowest sector:</strong> {weakest.label} ({weakest.score.toFixed(0)}).
                    </span>
                  </li>
                )}
                <li className="flex items-start gap-2">
                  <Check size={14} className="text-[#2D8A4E] shrink-0 mt-0.5" />
                  <span>
                    <strong>Open reports:</strong> {pendingIssues} awaiting action out of {totalIssues} total.
                  </span>
                </li>
              </ul>
            ) : (
              <p className="text-xs text-gray-600 leading-relaxed">
                No village surveys recorded yet. Add a survey or submit citizen complaints to see live insights here.
              </p>
            )}
          </div>

          <Link
            to="/development"
            className="w-full py-2 rounded-xl bg-white border border-[#B9D4B0] text-[#163B2E] text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-[#D8E7D2] transition-colors"
          >
            View Details <ArrowRight size={13} />
          </Link>
        </div>
      </div>
    </div>
  )
}
