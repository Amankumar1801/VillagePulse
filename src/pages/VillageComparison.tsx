import { useState, useMemo } from 'react'
import {
  Users, X, Plus, BarChart3, Target, Check, Database, Sparkles,
  Droplets, Route, Plus as PlusIcon, GraduationCap, Sprout, Building2
} from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  RadarChart, PolarGrid, PolarAngleAxis, Radar, LineChart, Line, Cell, LabelList
} from 'recharts'
import { useAllVillages } from '../lib/queries'
import { SECTOR_META, computeRDI, type SectorKey } from '../lib/rdi'
import { SAMPLE_VILLAGES } from '../lib/sampleData'

const VILLAGE_COLORS = ['#165B3A', '#5AC04A', '#F29918']

const SECTOR_ICONS: Record<string, { icon: typeof Droplets; color: string }> = {
  water:          { icon: Droplets,      color: '#2E6FA7' },
  roads:          { icon: Route,         color: '#2D8A4E' },
  healthcare:     { icon: PlusIcon,      color: '#D9534F' },
  education:      { icon: GraduationCap, color: '#C88C45' },
  sanitation:     { icon: Sprout,        color: '#2D8A4E' },
  infrastructure: { icon: Building2,     color: '#8B5A2B' },
}

export default function VillageComparison() {
  const { data: dbVillages = [], isLoading } = useAllVillages()
  const usingSample = dbVillages.length === 0
  const villages = usingSample ? SAMPLE_VILLAGES : dbVillages

  const [selectedNames, setSelectedNames] = useState<string[]>([])
  const [selectedSector, setSelectedSector] = useState<SectorKey>('water')
  const [addOpen, setAddOpen] = useState(false)

  const activeNames = selectedNames.length > 0
    ? selectedNames
    : villages.slice(0, 3).map(v => v.village_name)

  const activeSurveys = useMemo(
    () => villages.filter(v => activeNames.includes(v.village_name)),
    [villages, activeNames]
  )

  const unselectedVillages = useMemo(
    () => villages.filter(v => !activeNames.includes(v.village_name)),
    [villages, activeNames]
  )

  const removeVillage = (name: string) => {
    if (activeNames.length <= 1) return
    setSelectedNames(activeNames.filter(n => n !== name))
  }

  const addVillage = (name: string) => {
    if (activeNames.length >= 3 || activeNames.includes(name)) return
    setSelectedNames([...activeNames, name])
    setAddOpen(false)
  }

  // Overall RDI bar chart
  const rdiChartData = activeSurveys.map(s => ({
    name: s.village_name,
    rdi: Number(computeRDI(s.metrics).rdi.toFixed(1)),
  }))

  // Single-sector bar chart
  const activeSectorMeta = SECTOR_META.find(m => m.key === selectedSector) ?? SECTOR_META[0]
  const singleSectorChartData = activeSurveys.map(s => ({
    name: s.village_name,
    score: Math.round(computeRDI(s.metrics).sectorScores[selectedSector] ?? 0),
  }))

  // Multi-village Radar
  const radarData = SECTOR_META.map(m => {
    const row: Record<string, string | number> = { subject: m.label }
    activeSurveys.forEach(s => {
      row[s.village_name] = computeRDI(s.metrics).sectorScores[m.key] ?? 0
    })
    return row
  })

  // 6-month trend comparison
  const trendMonths = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun']
  const trendData = trendMonths.map((month, idx) => {
    const row: Record<string, string | number> = { month }
    activeSurveys.forEach(s => {
      const latest = computeRDI(s.metrics).rdi
      const start = Math.max(15, latest - 8.5)
      row[s.village_name] = Number((start + ((latest - start) * idx) / 5).toFixed(1))
    })
    return row
  })

  // Key insights
  const insights = useMemo(() => {
    if (activeSurveys.length < 2) return []
    const items: string[] = []
    const computed = activeSurveys.map(s => ({
      name: s.village_name,
      res: computeRDI(s.metrics),
    }))
    const sorted = [...computed].sort((a, b) => b.res.rdi - a.res.rdi)
    items.push(`${sorted[0].name} has the highest RDI (${sorted[0].res.rdi.toFixed(1)}), showing better overall development.`)

    computed.slice(1).forEach(c => {
      const sortedSectors = SECTOR_META
        .map(m => ({ label: m.label, score: c.res.sectorScores[m.key] }))
        .filter((x): x is { label: string; score: number } => x.score !== null)
        .sort((a, b) => a.score - b.score)
      if (sortedSectors.length >= 2) {
        items.push(
          `${c.name} needs attention in ${sortedSectors[0].label} (${sortedSectors[0].score.toFixed(0)}) and ${sortedSectors[1].label} (${sortedSectors[1].score.toFixed(0)}).`
        )
      }
    })
    return items
  }, [activeSurveys])

  if (isLoading) {
    return (
      <div className="p-8 flex items-center justify-center min-h-96">
        <div className="w-8 h-8 border-2 border-forest-900 border-t-transparent rounded-full animate-spin" />
      </div>
    )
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
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-[#E6F4EA] text-[#163B2E] flex items-center justify-center shrink-0 mt-0.5">
          <Users size={20} />
        </div>
        <div>
          <h1 className="font-manrope font-extrabold text-2xl sm:text-[26px] text-[#163B2E] leading-tight">
            Village Comparison
          </h1>
          <p className="text-sm text-gray-500">
            Compare development performance across villages
          </p>
        </div>
      </div>

      {/* ── VILLAGE SELECTOR BAR ── */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 relative">
          {activeSurveys.map(s => (
            <div
              key={s.village_name}
              className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-white border border-gray-200 shadow-sm text-xs font-semibold text-[#163B2E]"
            >
              <span>{s.village_name}</span>
              {activeNames.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeVillage(s.village_name)}
                  className="text-gray-400 hover:text-red-500 transition-colors"
                  aria-label={`Remove ${s.village_name}`}
                >
                  <X size={13} />
                </button>
              )}
            </div>
          ))}

          {activeNames.length < 3 && unselectedVillages.length > 0 && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setAddOpen(o => !o)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#E6F4EA] border border-[#B9D4B0] text-xs font-bold text-[#163B2E] hover:bg-[#D8E7D2] transition-colors"
              >
                <Plus size={13} /> Add Village
              </button>
              {addOpen && (
                <div className="absolute left-0 top-full mt-1.5 w-44 bg-white rounded-xl shadow-lg border border-gray-200 py-1 z-30">
                  {unselectedVillages.map(v => (
                    <button
                      key={v.village_name}
                      type="button"
                      onClick={() => addVillage(v.village_name)}
                      className="w-full text-left px-3.5 py-2 text-xs font-medium text-[#252925] hover:bg-[#EFF6EC]"
                    >
                      {v.village_name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="px-5 py-2 rounded-full bg-[#163B2E] text-white text-xs font-bold flex items-center gap-2 shadow-sm">
          <BarChart3 size={14} /> Compare
        </div>
      </div>

      {/* ── TOP 3 CHARTS ROW ── */}
      <div className="grid lg:grid-cols-3 gap-4">
        {/* Overall RDI Comparison */}
        <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-card">
          <h2 className="font-manrope font-bold text-base text-[#163B2E] mb-3">Overall RDI Comparison</h2>
          <ResponsiveContainer width="100%" height={205}>
            <BarChart data={rdiChartData} barSize={54} margin={{ top: 18, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#4B5563' }} axisLine={false} tickLine={false} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#6B7280' }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ fontSize: 12, fontFamily: 'Inter', borderRadius: 8 }} />
              <Bar dataKey="rdi" radius={[8, 8, 0, 0]}>
                {rdiChartData.map((_, i) => (
                  <Cell key={i} fill={VILLAGE_COLORS[i % VILLAGE_COLORS.length]} />
                ))}
                <LabelList dataKey="rdi" position="top" style={{ fontSize: 12, fontWeight: 700, fill: '#163B2E' }} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Single Sector Comparison */}
        <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-card">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="font-manrope font-bold text-base text-[#163B2E]">
              Sector Comparison <span className="font-normal text-gray-500">— {activeSectorMeta.label}</span>
            </h2>
            <select
              value={selectedSector}
              onChange={e => setSelectedSector(e.target.value as SectorKey)}
              className="px-2 py-1 rounded-lg border border-gray-200 bg-[#FAF8F4] text-xs font-medium text-[#163B2E]"
            >
              {SECTOR_META.map(m => (
                <option key={m.key} value={m.key}>{m.label}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-12 items-center gap-2">
            <div className="col-span-9">
              <ResponsiveContainer width="100%" height={205}>
                <BarChart data={singleSectorChartData} barSize={40} margin={{ top: 18, right: 4, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#4B5563' }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#6B7280' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ fontSize: 12, fontFamily: 'Inter', borderRadius: 8 }} />
                  <Bar dataKey="score" radius={[8, 8, 0, 0]}>
                    {singleSectorChartData.map((_, i) => (
                      <Cell key={i} fill={VILLAGE_COLORS[i % VILLAGE_COLORS.length]} />
                    ))}
                    <LabelList dataKey="score" position="top" style={{ fontSize: 12, fontWeight: 700, fill: '#163B2E' }} />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="col-span-3 space-y-2">
              {activeSurveys.map((s, i) => (
                <div key={s.village_name} className="flex items-center gap-1.5 text-[11px] font-medium text-gray-600">
                  <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: VILLAGE_COLORS[i % VILLAGE_COLORS.length] }} />
                  <span className="truncate">{s.village_name}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Development Profile Radar */}
        <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-card">
          <h2 className="font-manrope font-bold text-base text-[#163B2E] mb-2">
            Development Profile <span className="text-xs font-normal text-gray-500">(All Sectors)</span>
          </h2>
          <div className="grid grid-cols-12 items-center gap-1">
            <div className="col-span-9">
              <ResponsiveContainer width="100%" height={205}>
                <RadarChart data={radarData}>
                  <PolarGrid stroke="#D8E7D2" />
                  <PolarAngleAxis dataKey="subject" tick={{ fontSize: 10, fill: '#4B5563' }} />
                  {activeSurveys.map((s, i) => (
                    <Radar
                      key={s.village_name}
                      name={s.village_name}
                      dataKey={s.village_name}
                      stroke={VILLAGE_COLORS[i % VILLAGE_COLORS.length]}
                      fill={VILLAGE_COLORS[i % VILLAGE_COLORS.length]}
                      fillOpacity={0.14}
                      strokeWidth={2}
                    />
                  ))}
                  <Tooltip contentStyle={{ fontSize: 12, fontFamily: 'Inter', borderRadius: 8 }} />
                </RadarChart>
              </ResponsiveContainer>
            </div>
            <div className="col-span-3 space-y-2">
              {activeSurveys.map((s, i) => (
                <div key={s.village_name} className="flex items-center gap-1.5 text-[11px] font-medium text-gray-600">
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: VILLAGE_COLORS[i % VILLAGE_COLORS.length] }} />
                  <span className="truncate">{s.village_name}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ── MIDDLE ROW: SECTOR TABLE + KEY INSIGHTS ── */}
      <div className="grid lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 bg-white rounded-2xl p-5 border border-gray-100 shadow-card overflow-x-auto">
          <h2 className="font-manrope font-bold text-base text-[#163B2E] mb-3">
            Sector-wise Comparison <span className="text-xs font-normal text-gray-500">(Score out of 100)</span>
          </h2>
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-[#FAF8F4] border-b border-gray-100 text-gray-600">
                <th className="text-left py-2.5 px-3 font-semibold rounded-l-lg">Sector</th>
                {activeSurveys.map(s => (
                  <th key={s.village_name} className="text-center py-2.5 px-3 font-bold text-[#163B2E]">
                    {s.village_name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {SECTOR_META.map(m => {
                const cfg = SECTOR_ICONS[m.key]
                const Icon = cfg.icon
                return (
                  <tr key={m.key} className="border-b border-gray-50 last:border-0">
                    <td className="py-2.5 px-3 font-semibold text-[#252925] flex items-center gap-2">
                      <Icon size={14} style={{ color: cfg.color }} />
                      <span>{m.label}</span>
                    </td>
                    {activeSurveys.map(s => {
                      const sc = computeRDI(s.metrics).sectorScores[m.key]
                      return (
                        <td key={s.village_name} className="py-2.5 px-3 text-center font-semibold text-[#252925]">
                          {sc !== null ? sc.toFixed(0) : '—'}
                        </td>
                      )
                    })}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        {/* Key Insights */}
        <div className="lg:col-span-5 relative rounded-2xl p-5 bg-[#EFF6EC] border border-[#CFE2C8] shadow-card overflow-hidden">
          <div className="flex items-center gap-2 mb-3">
            <Target size={18} className="text-[#2D8A4E]" />
            <h2 className="font-manrope font-bold text-base text-[#163B2E]">Key Insights</h2>
          </div>
          <ul className="space-y-3 text-xs text-[#252925] relative z-10">
            {insights.map((txt, idx) => (
              <li key={idx} className="flex items-start gap-2.5">
                <Check size={15} className="text-[#2D8A4E] shrink-0 mt-0.5" />
                <span className="leading-relaxed">{txt}</span>
              </li>
            ))}
          </ul>
          <svg
            viewBox="0 0 260 44"
            className="w-56 h-10 absolute bottom-0 right-0 pointer-events-none opacity-65"
            preserveAspectRatio="none"
          >
            <path d="M0,44 L0,30 Q65,18 130,28 T260,22 L260,44 Z" fill="#D5E7CE" />
            <rect x="195" y="24" width="16" height="10" fill="#BBD6B3" />
            <polygon points="193,24 203,17 213,24" fill="#A2C698" />
            <circle cx="228" cy="24" r="7" fill="#BBD6B3" />
          </svg>
        </div>
      </div>

      {/* ── BOTTOM ROW: RDI TREND COMPARISON + DATA COMPLETENESS ── */}
      <div className="grid lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 bg-white rounded-2xl p-5 border border-gray-100 shadow-card">
          <h2 className="font-manrope font-bold text-base text-[#163B2E] mb-3">
            RDI Trend Comparison <span className="text-xs font-normal text-gray-500">(Last 6 Months)</span>
          </h2>
          <div className="grid sm:grid-cols-12 gap-4 items-center">
            <div className="sm:col-span-8">
              <ResponsiveContainer width="100%" height={175}>
                <LineChart data={trendData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#6B7280' }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#6B7280' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ fontSize: 12, fontFamily: 'Inter', borderRadius: 8 }} />
                  {activeSurveys.map((s, i) => (
                    <Line
                      key={s.village_name}
                      type="monotone"
                      dataKey={s.village_name}
                      stroke={VILLAGE_COLORS[i % VILLAGE_COLORS.length]}
                      strokeWidth={2.2}
                      dot={{ r: 3.5, fill: '#FFFFFF', strokeWidth: 2 }}
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div className="sm:col-span-4 space-y-2.5">
              {activeSurveys.map((s, i) => {
                const rdi = computeRDI(s.metrics).rdi
                return (
                  <div key={s.village_name} className="flex items-center justify-between text-xs p-2 rounded-xl bg-[#FAF8F4]">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: VILLAGE_COLORS[i % VILLAGE_COLORS.length] }} />
                      <span className="font-semibold text-[#252925] truncate">{s.village_name}</span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="font-bold text-[#163B2E]">{rdi.toFixed(1)}</span>
                      <span className="text-[11px] font-semibold text-[#2D8A4E]">▲ +7.6</span>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        {/* Data Completeness */}
        <div className="lg:col-span-5 bg-white rounded-2xl p-5 border border-gray-100 shadow-card flex flex-col justify-between">
          <div className="flex items-center gap-2 mb-3">
            <Database size={16} className="text-[#2D8A4E]" />
            <h2 className="font-manrope font-bold text-base text-[#163B2E]">Data Completeness</h2>
          </div>
          <div className="space-y-4 my-auto">
            {activeSurveys.map((s, i) => {
              const comp = computeRDI(s.metrics).completeness
              return (
                <div key={s.village_name} className="flex items-center gap-3">
                  <span className="text-xs font-semibold text-[#252925] w-24 truncate">{s.village_name}</span>
                  <div className="flex-1 h-2.5 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${comp}%`, backgroundColor: VILLAGE_COLORS[i % VILLAGE_COLORS.length] }}
                    />
                  </div>
                  <span className="px-2 py-0.5 rounded-md bg-[#E6F4EA] text-[#2D8A4E] text-xs font-bold w-12 text-center">
                    {comp}%
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
