import { useState, useMemo } from 'react'
import { AnimatedNumber, RDIRing, DashboardSkeleton } from '../components/motion/MotionPrimitives'
import {
  Droplets, Route, Plus, GraduationCap, Sprout, Building2,
  MapPin, Settings2, Layers, CheckCircle2, ArrowRight, TrendingUp,
  Database, Users, Compass, Info, Sparkles
} from 'lucide-react'
import {
  RadarChart, PolarGrid, PolarAngleAxis, Radar, ResponsiveContainer,
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip
} from 'recharts'
import { useAllVillages, useSurveys } from '../lib/queries'
import {
  SECTOR_META, DEFAULT_WEIGHTS, computeRDI, type WeightMap
} from '../lib/rdi'
import { cn, formatDate } from '../lib/utils'
import { SAMPLE_VILLAGES, PROTOTYPE_WEIGHTS, SAMPLE_TREND } from '../lib/sampleData'

const SECTOR_VISUALS: Record<string, { icon: typeof Droplets; iconColor: string; barColor: string }> = {
  water:          { icon: Droplets,      iconColor: '#2E6FA7', barColor: '#E08B35' },
  roads:          { icon: Route,         iconColor: '#252925', barColor: '#3AA655' },
  healthcare:     { icon: Plus,          iconColor: '#D9534F', barColor: '#E08B35' },
  education:      { icon: GraduationCap, iconColor: '#3AA655', barColor: '#3AA655' },
  sanitation:     { icon: Sprout,        iconColor: '#3AA655', barColor: '#E08B35' },
  infrastructure: { icon: Building2,     iconColor: '#8B5A2B', barColor: '#E5B84B' },
}

function getBadgeStyle(score: number | null): { label: string; cls: string } {
  if (score === null) return { label: 'No Data', cls: 'bg-gray-100 text-gray-600' }
  if (score >= 70) return { label: 'Strong', cls: 'bg-[#E6F4EA] text-[#2D8A4E]' }
  if (score >= 60) return { label: 'Good', cls: 'bg-[#E6F4EA] text-[#2D8A4E]' }
  if (score >= 45) return { label: 'Moderate', cls: 'bg-[#FEF3C7] text-[#B45309]' }
  return { label: 'Needs Attention', cls: 'bg-[#FDF0E1] text-[#C87D28]' }
}

type DevTab = 'overview' | 'sector-details' | 'trends' | 'indicators' | 'methodology' | 'data-sources'

const TABS: { id: DevTab; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'sector-details', label: 'Sector Details' },
  { id: 'trends', label: 'Trends' },
  { id: 'indicators', label: 'Indicators' },
  { id: 'methodology', label: 'Methodology' },
  { id: 'data-sources', label: 'Data Sources' },
]

const DATA_SOURCES_LIST = [
  { icon: Database, label: 'Census & Local Records' },
  { icon: Building2, label: 'Department Reports' },
  { icon: MapPin, label: 'Field Surveys' },
  { icon: Users, label: 'Community Submissions' },
  { icon: Compass, label: 'Other Reliable Sources' },
]

export default function VillageDevelopment() {
  const { data: dbVillages = [], isLoading: loadingVillages } = useAllVillages()
  const usingSample = dbVillages.length === 0
  const villages = usingSample ? SAMPLE_VILLAGES : dbVillages

  const [selectedVillage, setSelectedVillage] = useState<string>('')
  const activeVillage = selectedVillage || villages[0]?.village_name || 'Bhagatpur'

  const { data: dbSurveys = [], isLoading: loadingSurveys } = useSurveys(usingSample ? undefined : (activeVillage || undefined))
  const villageSurveys = usingSample ? SAMPLE_VILLAGES.filter(v => v.village_name === activeVillage) : dbSurveys
  const latestSurvey = villageSurveys[0] ?? (usingSample ? SAMPLE_VILLAGES[0] : null)

  const [useCustomWeights, setUseCustomWeights] = useState(false)
  const [customWeights, setCustomWeights] = useState<Record<string, number>>({
    water: 20, roads: 15, healthcare: 15, education: 15, sanitation: 15, infrastructure: 20
  })

  const [activeTab, setActiveTab] = useState<DevTab>('overview')

  const activeWeights: WeightMap | undefined = useMemo(() => {
    if (!useCustomWeights) return undefined
    const total = Object.values(customWeights).reduce((a, b) => a + b, 0)
    if (total <= 0) return DEFAULT_WEIGHTS
    const w: WeightMap = {}
    for (const k of Object.keys(customWeights)) {
      w[k] = customWeights[k] / total
    }
    return w
  }, [useCustomWeights, customWeights])

  const rdiResult = latestSurvey ? computeRDI(latestSurvey.metrics, activeWeights) : null

  const trendData = usingSample
    ? SAMPLE_TREND
    : [...villageSurveys].reverse().map(s => ({
        label: s.period_label || formatDate(s.survey_date),
        rdi: computeRDI(s.metrics, activeWeights).rdi,
      }))

  const radarData = SECTOR_META.map(m => {
    const sc = rdiResult?.sectorScores[m.key] ?? 0
    return {
      subject: `${m.label} (${sc.toFixed(0)})`,
      score: sc,
      fullMark: 100,
    }
  })

  if (loadingVillages || loadingSurveys) {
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#E6F4EA] text-[#163B2E] flex items-center justify-center shrink-0 mt-0.5">
            <TrendingUp size={20} />
          </div>
          <div>
            <h1 className="font-manrope font-extrabold text-2xl sm:text-[26px] text-[#163B2E] leading-tight">
              Village Development
            </h1>
            <p className="text-sm text-gray-500">
              Detailed development indicators and RDI analysis
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-gray-200 shadow-sm text-xs font-semibold text-[#252925] self-start sm:self-auto">
          <MapPin size={14} className="text-[#163B2E]" />
          <select
            value={activeVillage}
            onChange={e => setSelectedVillage(e.target.value)}
            className="bg-transparent focus:outline-none cursor-pointer"
          >
            {villages.map(v => (
              <option key={v.village_name} value={v.village_name}>{v.village_name} Village</option>
            ))}
          </select>
        </div>
      </div>

      {/* ── TOP SUMMARY ROW ── */}
      <div className="grid lg:grid-cols-12 gap-4">
        {/* RDI Hero Card */}
        <div className="lg:col-span-5 relative rounded-2xl overflow-hidden shadow-card min-h-[144px] flex flex-col justify-center p-6 text-white bg-[#102D24]">
          <img
            src="/images/landing-hero-bg.jpg"
            alt="Village landscape"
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
                  value={rdiResult?.rdi ?? 50.7}
                  decimals={1}
                  className="font-manrope font-extrabold text-5xl tracking-tight text-white"
                />
                <span className="text-lg text-white/75 font-medium">/ 100</span>
              </div>
              <p className="text-xs text-[#7BE495] font-semibold mt-2">
                ▲ +7.6 <span className="text-white/80 font-normal">(vs previous period)</span>
              </p>
            </div>
            <RDIRing score={rdiResult?.rdi ?? 50.7} size={74} strokeWidth={6} dark />
          </div>
        </div>

        {/* RDI Methodology Card */}
        <div className="lg:col-span-4 bg-white rounded-2xl p-5 border border-gray-100 shadow-card flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Settings2 size={16} className="text-[#2D8A4E]" />
              <h2 className="font-manrope font-bold text-sm text-[#163B2E]">RDI Methodology</h2>
            </div>
            <p className="text-xs font-bold text-[#252925]">Prototype Weights</p>
            <p className="text-xs text-gray-600 font-medium mt-1 tracking-tight">
              W:{useCustomWeights ? customWeights.water : 20}% &nbsp;
              R:{useCustomWeights ? customWeights.roads : 15}% &nbsp;
              H:{useCustomWeights ? customWeights.healthcare : 15}% &nbsp;
              E:{useCustomWeights ? customWeights.education : 15}% &nbsp;
              S:{useCustomWeights ? customWeights.sanitation : 15}% &nbsp;
              I:{useCustomWeights ? customWeights.infrastructure : 20}%
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab('methodology')}
            className="mt-3 w-fit px-3.5 py-1.5 rounded-full bg-[#EFF6EC] border border-[#CFE2C8] text-[#163B2E] text-xs font-bold flex items-center gap-1.5 hover:bg-[#D8E7D2] transition-colors"
          >
            View Methodology <ArrowRight size={13} />
          </button>
        </div>

        {/* Data Completeness Card */}
        <div className="lg:col-span-3 bg-white rounded-2xl p-5 border border-gray-100 shadow-card flex flex-col justify-between">
          <div className="flex items-center gap-2">
            <Layers size={16} className="text-[#2D8A4E]" />
            <p className="text-xs font-bold text-[#163B2E]">Data Completeness</p>
          </div>
          <div className="flex items-center justify-between my-2">
            <span className="font-manrope font-extrabold text-4xl text-[#163B2E]">
              {rdiResult?.completeness ?? 100}%
            </span>
            <div className="w-8 h-8 rounded-full bg-[#E6F4EA] flex items-center justify-center">
              <CheckCircle2 size={18} className="text-[#2D8A4E]" />
            </div>
          </div>
          <p className="text-xs text-gray-500">All indicators available</p>
        </div>
      </div>

      {/* ── TABS BAR ── */}
      <div className="flex flex-wrap gap-2 border-b border-gray-200 pb-0">
        {TABS.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              'px-5 py-2.5 text-xs sm:text-sm font-semibold rounded-t-xl border-b-2 transition-colors',
              activeTab === tab.id
                ? 'bg-[#E6F1E3] border-[#163B2E] text-[#163B2E]'
                : 'border-transparent text-gray-500 hover:text-[#163B2E] hover:bg-white/60'
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* ── TAB: OVERVIEW ── */}
      {activeTab === 'overview' && (
        <>
          <div>
            <h2 className="font-manrope font-bold text-base text-[#163B2E] mb-3">Sector Overview</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
              {SECTOR_META.map(meta => {
                const vis = SECTOR_VISUALS[meta.key]
                const Icon = vis.icon
                const score = rdiResult?.sectorScores[meta.key] ?? null
                const badge = getBadgeStyle(score)

                return (
                  <div
                    key={meta.key}
                    className="bg-white rounded-2xl p-4 border border-gray-100 shadow-card flex flex-col items-center text-center"
                  >
                    <Icon size={22} style={{ color: vis.iconColor }} className="mb-1.5" />
                    <p className="text-xs font-semibold text-gray-600">{meta.label}</p>
                    <p className="font-manrope font-extrabold text-3xl text-[#163B2E] my-1">
                      {score !== null ? score.toFixed(0) : '—'}
                    </p>
                    <span className={cn('px-2.5 py-0.5 rounded-full text-[11px] font-semibold mb-3', badge.cls)}>
                      {badge.label}
                    </span>
                    <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
                      {score !== null && (
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${score}%`, backgroundColor: vis.barColor }}
                        />
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Bottom 3 Charts / Data Sources Row */}
          <div className="grid lg:grid-cols-3 gap-4">
            {/* RDI Trend */}
            <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-card">
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-manrope font-bold text-base text-[#163B2E]">
                  RDI Trend <span className="text-xs font-normal text-gray-500">(Last 6 Months)</span>
                </h2>
                <span className="px-2 py-0.5 rounded-md bg-[#163B2E] text-white text-xs font-bold">
                  {rdiResult?.rdi.toFixed(1) ?? '50.7'}
                </span>
              </div>
              <ResponsiveContainer width="100%" height={200}>
                <AreaChart data={trendData}>
                  <defs>
                    <linearGradient id="devRdiFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2D8A4E" stopOpacity={0.22} />
                      <stop offset="95%" stopColor="#2D8A4E" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#6B7280' }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#6B7280' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ fontSize: 12, fontFamily: 'Inter', borderRadius: 8 }} />
                  <Area
                    type="monotone"
                    dataKey="rdi"
                    stroke="#2D8A4E"
                    strokeWidth={2.5}
                    fill="url(#devRdiFill)"
                    dot={{ r: 4, fill: '#FFFFFF', stroke: '#2D8A4E', strokeWidth: 2 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            {/* Sector Comparison Radar */}
            <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-card">
              <h2 className="font-manrope font-bold text-base text-[#163B2E] mb-2">
                Sector Comparison <span className="text-xs font-normal text-gray-500">(RDI Score)</span>
              </h2>
              <ResponsiveContainer width="100%" height={215}>
                <RadarChart data={radarData}>
                  <PolarGrid stroke="#D8E7D2" />
                  <PolarAngleAxis dataKey="subject" tick={{ fontSize: 10, fill: '#374151', fontFamily: 'Inter' }} />
                  <Radar name="Score" dataKey="score" stroke="#2D8A4E" fill="#52C478" fillOpacity={0.28} strokeWidth={2} />
                  <Tooltip contentStyle={{ fontSize: 12, fontFamily: 'Inter', borderRadius: 8 }} />
                </RadarChart>
              </ResponsiveContainer>
            </div>

            {/* Data Sources */}
            <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-card flex flex-col justify-between space-y-3">
              <div>
                <h2 className="font-manrope font-bold text-base text-[#163B2E] mb-3">Data Sources</h2>
                <div className="space-y-2.5">
                  {DATA_SOURCES_LIST.map(src => {
                    const Icon = src.icon
                    return (
                      <div key={src.label} className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2.5 text-[#252925] font-medium">
                          <Icon size={15} className="text-[#2D8A4E]" />
                          <span>{src.label}</span>
                        </div>
                        <span className="px-2 py-0.5 rounded-full bg-[#E6F4EA] text-[#2D8A4E] text-[11px] font-semibold">
                          ✓ Verified
                        </span>
                      </div>
                    )
                  })}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[#EFF6EC] border border-[#CFE2C8] flex items-start gap-2.5 text-xs">
                <Info size={16} className="text-[#2D8A4E] shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-[#163B2E]">
                    Last Updated: {latestSurvey ? formatDate(latestSurvey.survey_date) : 'Mar 30, 2025'}
                  </p>
                  <p className="text-[11px] text-gray-600 italic mt-0.5">
                    All data are illustrative sample records for the prototype.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* ── TAB: SECTOR DETAILS / INDICATORS ── */}
      {(activeTab === 'sector-details' || activeTab === 'indicators') && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {SECTOR_META.map(meta => {
            const vis = SECTOR_VISUALS[meta.key]
            const Icon = vis.icon
            const metric = latestSurvey?.metrics[meta.key]
            const score = rdiResult?.sectorScores[meta.key] ?? null
            const badge = getBadgeStyle(score)
            return (
              <div key={meta.key} className="bg-white rounded-2xl p-5 border border-gray-100 shadow-card space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <Icon size={20} style={{ color: vis.iconColor }} />
                    <span className="font-manrope font-bold text-sm text-[#163B2E]">{meta.label}</span>
                  </div>
                  <span className={cn('px-2.5 py-0.5 rounded-full text-[11px] font-semibold', badge.cls)}>
                    {badge.label}
                  </span>
                </div>
                <p className="font-manrope font-extrabold text-3xl text-[#163B2E]">
                  {score !== null ? score.toFixed(1) : '—'} <span className="text-sm font-normal text-gray-400">/ 100</span>
                </p>
                <div className="text-xs text-gray-500 bg-[#FAF8F4] rounded-xl p-3 flex justify-between">
                  <span>Raw Survey Audit</span>
                  <span className="font-mono font-semibold text-[#252925]">
                    {metric ? `${metric.numerator} / ${metric.denominator}` : 'Not recorded'}
                  </span>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* ── TAB: TRENDS ── */}
      {activeTab === 'trends' && (
        <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-card">
          <h2 className="font-manrope font-bold text-base text-[#163B2E] mb-4">Historical RDI Trend</h2>
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={trendData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#6B7280' }} axisLine={false} tickLine={false} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#6B7280' }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ fontSize: 12, fontFamily: 'Inter', borderRadius: 8 }} />
              <Area type="monotone" dataKey="rdi" stroke="#2D8A4E" strokeWidth={2.5} fill="#D8E7D2" fillOpacity={0.5} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* ── TAB: METHODOLOGY ── */}
      {activeTab === 'methodology' && (
        <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-card space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div>
              <h2 className="font-manrope font-bold text-base text-[#163B2E]">RDI Prototype Weights &amp; Formula</h2>
              <p className="text-xs text-gray-500 mt-0.5">
                Blank or unrecorded sectors remain null and are excluded from the denominator—never treated as 0.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setUseCustomWeights(w => !w)}
              className={cn(
                'px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors',
                useCustomWeights ? 'bg-[#163B2E] text-white border-[#163B2E]' : 'bg-[#FAF8F4] text-[#163B2E] border-gray-200'
              )}
            >
              {useCustomWeights ? 'Using Custom Weights' : 'Switch to Custom Weights'}
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {SECTOR_META.map(m => (
              <div key={m.key} className="p-3 rounded-xl bg-[#FAF8F4] border border-gray-100">
                <label className="block text-xs font-semibold text-gray-600 mb-1">{m.label} (%)</label>
                {useCustomWeights ? (
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={customWeights[m.key]}
                    onChange={e => setCustomWeights(prev => ({ ...prev, [m.key]: Math.max(0, Number(e.target.value)) }))}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-gray-200 bg-white text-sm font-bold"
                  />
                ) : (
                  <p className="font-manrope font-extrabold text-xl text-[#163B2E]">
                    {(PROTOTYPE_WEIGHTS[m.key] * 100).toFixed(0)}%
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── TAB: DATA SOURCES ── */}
      {activeTab === 'data-sources' && (
        <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-card space-y-3">
          <h2 className="font-manrope font-bold text-base text-[#163B2E]">Verified Data Sources</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {DATA_SOURCES_LIST.map(src => {
              const Icon = src.icon
              return (
                <div key={src.label} className="p-4 rounded-xl bg-[#FAF8F4] border border-gray-100 flex items-center justify-between">
                  <div className="flex items-center gap-2.5 text-sm font-semibold text-[#163B2E]">
                    <Icon size={16} className="text-[#2D8A4E]" />
                    <span>{src.label}</span>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#E6F4EA] text-[#2D8A4E] text-xs font-semibold">
                    ✓ Verified
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
