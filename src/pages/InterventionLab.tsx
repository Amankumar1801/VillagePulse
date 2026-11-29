import { useState, useEffect, useMemo } from 'react'
import { AnimatedNumber, RDIRing, ToastBanner } from '../components/motion/MotionPrimitives'
import {
  RotateCcw, Info, FlaskConical, Save, Target, Check, Lightbulb,
  Droplets, Route, Plus, GraduationCap, Sprout, Building2, Sparkles
} from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, LabelList
} from 'recharts'
import { useAllVillages } from '../lib/queries'
import { SECTOR_META, computeRDI } from '../lib/rdi'
import { SAMPLE_VILLAGES, PROTOTYPE_WEIGHTS } from '../lib/sampleData'

const SECTOR_ICONS: Record<string, { icon: typeof Droplets; bg: string; color: string }> = {
  water:          { icon: Droplets,      bg: '#E8F2FC', color: '#2E6FA7' },
  roads:          { icon: Route,         bg: '#FEF3E7', color: '#E08B35' },
  healthcare:     { icon: Plus,          bg: '#FDECEC', color: '#D9534F' },
  education:      { icon: GraduationCap, bg: '#EEF7EA', color: '#3E8E41' },
  sanitation:     { icon: Sprout,        bg: '#E6F4EA', color: '#2D8A4E' },
  infrastructure: { icon: Building2,     bg: '#F5EFE6', color: '#8B5A2B' },
}

export default function InterventionLab() {
  const { data: dbVillages = [], isLoading } = useAllVillages()
  const usingSample = dbVillages.length === 0
  const villages = usingSample ? SAMPLE_VILLAGES : dbVillages

  const [selectedVillage, setSelectedVillage] = useState('')
  const activeVillageName = selectedVillage || villages[0]?.village_name || 'Bhagatpur'
  const activeSurvey = villages.find(v => v.village_name === activeVillageName) ?? villages[0] ?? null

  const baselineResult = useMemo(
    () => (activeSurvey ? computeRDI(activeSurvey.metrics, PROTOTYPE_WEIGHTS) : null),
    [activeSurvey]
  )

  const [scenarioScores, setScenarioScores] = useState<Record<string, number>>({
    water: 70, roads: 65, healthcare: 41, education: 73, sanitation: 39, infrastructure: 58,
  })
  const [savedToast, setSavedToast] = useState<string | null>(null)

  useEffect(() => {
    if (!baselineResult) return
    const next: Record<string, number> = {}
    SECTOR_META.forEach(m => {
      next[m.key] = Math.round(baselineResult.sectorScores[m.key] ?? 0)
    })
    // Default illustrative Water scenario (+38 -> 70) on Bhagatpur demo so user sees immediate delta
    if (usingSample && activeVillageName === 'Bhagatpur') {
      next.water = 70
    }
    setScenarioScores(next)
  }, [activeVillageName, baselineResult, usingSample])

  const reset = () => {
    if (!baselineResult) return
    const next: Record<string, number> = {}
    SECTOR_META.forEach(m => {
      next[m.key] = Math.round(baselineResult.sectorScores[m.key] ?? 0)
    })
    setScenarioScores(next)
  }

  const handleSaveScenario = () => {
    setSavedToast(`Scenario snapshot saved for ${activeSurvey?.village_name || 'village'} (${projectedRDI.toFixed(1)} RDI)`)
    setTimeout(() => setSavedToast(null), 2800)
  }

  // Weighted RDI calculation using PROTOTYPE_WEIGHTS
  const projectedRDI = useMemo(() => {
    let sum = 0
    let wSum = 0
    SECTOR_META.forEach(m => {
      const w = PROTOTYPE_WEIGHTS[m.key] ?? 1 / 6
      sum += (scenarioScores[m.key] ?? 0) * w
      wSum += w
    })
    return wSum > 0 ? Math.round((sum / wSum) * 10) / 10 : 0
  }, [scenarioScores])

  if (isLoading) {
    return (
      <div className="p-8 flex items-center justify-center min-h-96">
        <div className="w-8 h-8 border-2 border-forest-900 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (!activeSurvey || !baselineResult) return null

  const baselineRDI = Number(baselineResult.rdi.toFixed(1))
  const diff = Number((projectedRDI - baselineRDI).toFixed(1))
  const pctChange = baselineRDI > 0 ? ((diff / baselineRDI) * 100).toFixed(1) : '0.0'

  const rdiComparisonData = [
    { name: 'Baseline', rdi: baselineRDI },
    { name: 'Scenario', rdi: projectedRDI },
  ]

  const sectorImpactData = SECTOR_META.map(m => ({
    sector: m.label,
    baseline: Math.round(baselineResult.sectorScores[m.key] ?? 0),
    scenario: scenarioScores[m.key] ?? 0,
  }))

  // Compute largest gain & insights
  const sectorDeltas = SECTOR_META.map(m => ({
    label: m.label,
    base: Math.round(baselineResult.sectorScores[m.key] ?? 0),
    curr: scenarioScores[m.key] ?? 0,
    delta: (scenarioScores[m.key] ?? 0) - Math.round(baselineResult.sectorScores[m.key] ?? 0),
  })).sort((a, b) => b.delta - a.delta)

  const topGain = sectorDeltas[0]

  return (
    <div className="p-5 sm:p-6 max-w-[1400px] mx-auto space-y-5 animate-fade-in">
      {usingSample && (
        <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-amber-50 border border-amber-200 w-fit">
          <Sparkles size={13} className="text-amber-600" />
          <span className="text-xs text-amber-800 font-medium">Illustrative Demo Data</span>
        </div>
      )}

      {/* ── HEADER + DISCLAIMER PILL ── */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#E6F4EA] text-[#163B2E] flex items-center justify-center shrink-0 mt-0.5">
            <FlaskConical size={20} />
          </div>
          <div>
            <h1 className="font-manrope font-extrabold text-2xl sm:text-[26px] text-[#163B2E] leading-tight">
              Intervention Lab
            </h1>
            <p className="text-sm text-gray-500">
              Explore how hypothetical improvements can affect the RDI.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={activeVillageName}
            onChange={e => setSelectedVillage(e.target.value)}
            className="px-3 py-2 rounded-xl border border-gray-200 bg-white text-xs font-semibold text-[#163B2E] shadow-sm"
          >
            {villages.map(v => <option key={v.village_name} value={v.village_name}>{v.village_name} Village</option>)}
          </select>

          <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-[#EFF6EC] border border-[#CFE2C8] text-xs text-[#163B2E] italic font-medium">
            <Info size={14} className="text-[#2D8A4E] shrink-0" />
            <span>Mathematical scenario analysis, not predictive impact forecast.</span>
          </div>
        </div>
      </div>

      {/* ── TOP WORKSPACE ── */}
      <div className="grid lg:grid-cols-12 gap-4">
        {/* LEFT (5/12): Adjust Sector Scores */}
        <div className="lg:col-span-5 bg-white rounded-2xl p-5 border border-gray-100 shadow-card flex flex-col justify-between space-y-5">
          <div>
            <h2 className="font-manrope font-bold text-base text-[#163B2E] mb-4">Adjust Sector Scores</h2>
            <div className="space-y-4">
              {SECTOR_META.map(m => {
                const cfg = SECTOR_ICONS[m.key]
                const Icon = cfg.icon
                const base = Math.round(baselineResult.sectorScores[m.key] ?? 0)
                const current = scenarioScores[m.key] ?? 0
                const changed = current !== base
                return (
                  <div
                    key={m.key}
                    className={`flex items-center gap-3 px-2.5 py-1.5 rounded-xl transition-colors ${changed ? 'bg-[#EFF6EC]' : ''}`}
                  >
                    <div
                      className="w-7 h-7 rounded-full flex items-center justify-center shrink-0"
                      style={{ backgroundColor: cfg.bg, color: cfg.color }}
                    >
                      <Icon size={14} />
                    </div>
                    <span className="text-xs font-semibold text-[#252925] w-24 shrink-0">{m.label}</span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={current}
                      onChange={e => setScenarioScores(prev => ({ ...prev, [m.key]: Number(e.target.value) }))}
                      className="flex-1 h-2 rounded-lg cursor-pointer accent-[#2D8A4E]"
                    />
                    <span className="w-10 py-1 text-center rounded-lg bg-[#FAF8F4] border border-gray-200 text-xs font-bold text-[#163B2E]">
                      {current}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="space-y-2 pt-2">
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={reset}
                className="py-2.5 px-3 rounded-xl bg-white border border-gray-200 text-xs font-bold text-[#163B2E] flex items-center justify-center gap-1.5 hover:bg-[#FAF8F4] transition-colors"
              >
                <RotateCcw size={13} /> Reset to Baseline
              </button>
              <button
                type="button"
                onClick={handleSaveScenario}
                className="py-2.5 px-3 rounded-xl bg-[#163B2E] text-white text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-[#102D24] transition-colors shadow-sm"
              >
                <Save size={13} /> Save Scenario
              </button>
            </div>
            <ToastBanner message={savedToast} onClose={() => setSavedToast(null)} />
          </div>
        </div>

        {/* RIGHT (7/12): Baseline/Scenario Cards + RDI Comparison + Impact Summary */}
        <div className="lg:col-span-7 space-y-4">
          {/* Top 2 RDI Cards */}
          <div className="grid sm:grid-cols-2 gap-4">
            <div
              className="rounded-2xl p-5 border border-[#DCE8CE] shadow-card relative overflow-hidden flex items-center justify-between gap-3"
              style={{ background: 'linear-gradient(135deg, #FBF8EA 0%, #E3F0D5 100%)' }}
            >
              <div>
                <p className="text-xs font-bold text-[#163B2E]">Baseline RDI</p>
                <AnimatedNumber value={baselineRDI} decimals={1} className="font-manrope font-extrabold text-4xl text-[#163B2E] mt-1 block" />
                <p className="text-[11px] text-gray-500 mt-1">{activeSurvey.village_name} locked survey</p>
              </div>
              <RDIRing score={baselineRDI} size={64} strokeWidth={5} dark={false} />
            </div>

            <div
              className="rounded-2xl p-5 text-white shadow-card relative overflow-hidden flex items-center justify-between gap-3"
              style={{ background: 'linear-gradient(135deg, #215E40 0%, #102D24 100%)' }}
            >
              <div>
                <p className="text-xs font-semibold text-white/85">Scenario RDI</p>
                <AnimatedNumber value={projectedRDI} decimals={1} className="font-manrope font-extrabold text-4xl text-white mt-1 block" />
                <p className="text-xs font-semibold mt-1" style={{ color: diff >= 0 ? '#7BE495' : '#FCA5A5' }}>
                  {diff >= 0 ? '▲ +' : '▼ '}{diff.toFixed(1)} ({diff >= 0 ? '+' : ''}{pctChange}%)
                </p>
              </div>
              <RDIRing score={projectedRDI} size={64} strokeWidth={5} dark />
            </div>
          </div>

          {/* Middle 2 Cards */}
          <div className="grid sm:grid-cols-12 gap-4">
            {/* RDI Comparison Bar */}
            <div className="sm:col-span-6 bg-white rounded-2xl p-5 border border-gray-100 shadow-card">
              <h3 className="font-manrope font-bold text-sm text-[#163B2E] mb-2">RDI Comparison</h3>
              <ResponsiveContainer width="100%" height={175}>
                <BarChart data={rdiComparisonData} barSize={58} margin={{ top: 18, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#4B5563' }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#6B7280' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ fontSize: 12, fontFamily: 'Inter', borderRadius: 8 }} />
                  <Bar dataKey="rdi" radius={[8, 8, 0, 0]}>
                    <Cell fill="#165B3A" />
                    <Cell fill="#5AC04A" />
                    <LabelList dataKey="rdi" position="top" style={{ fontSize: 12, fontWeight: 700, fill: '#163B2E' }} />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Impact Summary */}
            <div className="sm:col-span-6 relative rounded-2xl p-5 bg-[#EFF6EC] border border-[#CFE2C8] shadow-card overflow-hidden">
              <div className="flex items-center gap-2 mb-3">
                <Target size={17} className="text-[#2D8A4E]" />
                <h3 className="font-manrope font-bold text-sm text-[#163B2E]">Impact Summary</h3>
              </div>
              <ul className="space-y-2.5 text-xs text-[#252925] relative z-10">
                <li className="flex items-start gap-2">
                  <Check size={14} className="text-[#2D8A4E] shrink-0 mt-0.5" />
                  <span>
                    RDI {diff >= 0 ? 'increases' : 'changes'} by <strong>{diff >= 0 ? '+' : ''}{diff.toFixed(1)} points</strong> ({pctChange}% change)
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <Check size={14} className="text-[#2D8A4E] shrink-0 mt-0.5" />
                  <span>
                    <strong>Largest gain:</strong> {topGain.label} ({topGain.delta >= 0 ? '+' : ''}{topGain.delta} points)
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <Check size={14} className="text-[#2D8A4E] shrink-0 mt-0.5" />
                  <span>
                    <strong>Overall impact:</strong> {diff >= 5 ? 'Significant improvement in development' : diff > 0 ? 'Moderate improvement in development' : 'Baseline unchanged'}
                  </span>
                </li>
              </ul>
              <svg viewBox="0 0 220 40" className="w-44 h-9 absolute bottom-0 right-0 pointer-events-none opacity-60" preserveAspectRatio="none">
                <path d="M0,40 L0,28 Q55,16 110,26 T220,20 L220,40 Z" fill="#D5E7CE" />
                <rect x="165" y="22" width="14" height="9" fill="#BBD6B3" />
                <polygon points="163,22 172,16 181,22" fill="#A2C698" />
              </svg>
            </div>
          </div>
        </div>
      </div>

      {/* ── BOTTOM ROW: SECTOR-WISE IMPACT + KEY INSIGHTS ── */}
      <div className="grid lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 bg-white rounded-2xl p-5 border border-gray-100 shadow-card">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-manrope font-bold text-base text-[#163B2E]">Sector-wise Impact</h2>
            <div className="flex items-center gap-4 text-xs text-gray-600">
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-2.5 rounded-sm bg-[#165B3A] inline-block" /> Baseline
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-2.5 rounded-sm bg-[#5AC04A] inline-block" /> Scenario
              </span>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={sectorImpactData} margin={{ top: 18, right: 8, left: -18, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" vertical={false} />
              <XAxis dataKey="sector" tick={{ fontSize: 11, fill: '#4B5563' }} axisLine={false} tickLine={false} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#6B7280' }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ fontSize: 12, fontFamily: 'Inter', borderRadius: 8 }} />
              <Bar dataKey="baseline" name="Baseline" fill="#165B3A" radius={[4, 4, 0, 0]}>
                <LabelList dataKey="baseline" position="top" style={{ fontSize: 10, fontWeight: 700, fill: '#163B2E' }} />
              </Bar>
              <Bar dataKey="scenario" name="Scenario" fill="#5AC04A" radius={[4, 4, 0, 0]}>
                <LabelList dataKey="scenario" position="top" style={{ fontSize: 10, fontWeight: 700, fill: '#2D8A4E' }} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Key Insights */}
        <div className="lg:col-span-5 rounded-2xl p-5 bg-[#EFF6EC] border border-[#CFE2C8] shadow-card space-y-3">
          <div className="flex items-center gap-2">
            <Lightbulb size={17} className="text-[#2D8A4E]" />
            <h2 className="font-manrope font-bold text-base text-[#163B2E]">Key Insights</h2>
          </div>
          <ul className="space-y-3 text-xs text-[#252925]">
            <li className="flex items-start gap-2.5">
              <Check size={14} className="text-[#2D8A4E] shrink-0 mt-0.5" />
              <span>
                {topGain.delta > 0
                  ? `Improving ${topGain.label} from ${topGain.base} → ${topGain.curr} contributes the largest lift to the RDI.`
                  : `Adjust any sector slider on the left to simulate targeted investments.`}
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <Check size={14} className="text-[#2D8A4E] shrink-0 mt-0.5" />
              <span>
                Water and Infrastructure each carry a <strong>20%</strong> prototype weight, giving them the highest leverage per point gained.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <Check size={14} className="text-[#2D8A4E] shrink-0 mt-0.5" />
              <span>
                For higher impact (&gt;60 RDI), combine gains in Sanitation and Healthcare alongside Water.
              </span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  )
}
