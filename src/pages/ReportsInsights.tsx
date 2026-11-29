import { useState } from 'react'
import {
  FileText, BarChart3, ClipboardCheck, Scale, FlaskConical,
  Clock, Download, Eye, Printer, FileSpreadsheet, Sparkles,
  TrendingUp, GraduationCap, Droplets, ArrowRight
} from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Cell, LabelList, Tooltip } from 'recharts'
import { useSurveys, useIssues } from '../lib/queries'
import { SECTOR_META, computeRDI } from '../lib/rdi'
import { cn, formatDate } from '../lib/utils'
import { SAMPLE_VILLAGES, SAMPLE_ISSUES } from '../lib/sampleData'

type ReportTypeId = 'development' | 'sector' | 'complaint' | 'comparison' | 'intervention'

const REPORT_TYPES: {
  id: ReportTypeId
  title: string
  desc: string
  icon: typeof FileText
  coverTitle: string
  villageLabel: string
  dateLabel: string
}[] = [
  {
    id: 'development',
    title: 'Village Development Report',
    desc: 'Complete RDI & sector analysis',
    icon: FileText,
    coverTitle: 'Village Development Report',
    villageLabel: 'Bhagatpur',
    dateLabel: 'Mar 30, 2025',
  },
  {
    id: 'sector',
    title: 'Sector Analysis',
    desc: 'In-depth analysis of all six sectors',
    icon: BarChart3,
    coverTitle: 'Sector Analysis — Education',
    villageLabel: 'Bhagatpur',
    dateLabel: 'Mar 29, 2025',
  },
  {
    id: 'complaint',
    title: 'Complaint Summary',
    desc: 'Community reports and resolution status',
    icon: ClipboardCheck,
    coverTitle: 'Complaint Summary (Mar 2025)',
    villageLabel: 'Bhagatpur',
    dateLabel: 'Mar 28, 2025',
  },
  {
    id: 'comparison',
    title: 'Village Comparison Report',
    desc: 'Compare RDI and sector performance',
    icon: Scale,
    coverTitle: 'Village Comparison Report',
    villageLabel: 'Multiple',
    dateLabel: 'Mar 27, 2025',
  },
  {
    id: 'intervention',
    title: 'Intervention Scenario Report',
    desc: 'Impact analysis of hypothetical interventions',
    icon: FlaskConical,
    coverTitle: 'Intervention Scenario Report',
    villageLabel: 'Bhagatpur',
    dateLabel: 'Mar 25, 2025',
  },
]

function downloadCSV(filename: string, rows: string[][]) {
  const csv = rows.map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export default function ReportsInsights() {
  const { data: dbSurveys = [] } = useSurveys()
  const { data: dbIssues = [] } = useIssues()

  const usingSample = dbSurveys.length === 0
  const surveys = usingSample ? SAMPLE_VILLAGES : dbSurveys
  const issues = dbIssues.length === 0 ? SAMPLE_ISSUES : dbIssues

  const [selectedType, setSelectedType] = useState<ReportTypeId>('development')
  const activeReport = REPORT_TYPES.find(r => r.id === selectedType) ?? REPORT_TYPES[0]

  const primarySurvey = surveys[0]
  const rdiResult = primarySurvey ? computeRDI(primarySurvey.metrics) : null

  const sectorBars = SECTOR_META.map(m => ({
    name: m.label,
    score: Math.round(rdiResult?.sectorScores[m.key] ?? 0),
    color: (rdiResult?.sectorScores[m.key] ?? 0) >= 50 ? '#3AA655' : '#165B3A',
  }))

  const exportSurveysCSV = () => {
    const header = ['Village', 'District', 'Period', 'Date', 'RDI Score', 'Completeness %', 'Complete']
    const rows = surveys.map(s => [
      s.village_name,
      s.district,
      s.period_label,
      s.survey_date,
      String(s.rdi_score ?? ''),
      String(s.completeness ?? ''),
      s.is_complete ? 'Yes' : 'No',
    ])
    downloadCSV('villagepulse-development-report.csv', [header, ...rows])
  }

  const exportIssuesCSV = () => {
    const header = ['Tracking ID', 'Village', 'Category', 'Title', 'Priority', 'Status', 'Reporter', 'Created At']
    const rows = issues.map(i => [
      i.id,
      i.village,
      i.category,
      i.title,
      i.priority,
      i.status,
      i.reporter_name,
      formatDate(i.created_at),
    ])
    downloadCSV('villagepulse-complaints-report.csv', [header, ...rows])
  }

  const handleExportCSV = (type: ReportTypeId = selectedType) => {
    if (type === 'complaint') exportIssuesCSV()
    else exportSurveysCSV()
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
          <FileText size={20} />
        </div>
        <div>
          <h1 className="font-manrope font-extrabold text-2xl sm:text-[26px] text-[#163B2E] leading-tight">
            Reports &amp; Insights
          </h1>
          <p className="text-sm text-gray-500">
            Generate, view and export development reports and analytical insights.
          </p>
        </div>
      </div>

      {/* ── TOP 5 REPORT TYPE CARDS ── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {REPORT_TYPES.map(rt => {
          const Icon = rt.icon
          const active = selectedType === rt.id
          return (
            <button
              key={rt.id}
              type="button"
              onClick={() => setSelectedType(rt.id)}
              className={cn(
                'text-left p-4 rounded-2xl border transition-all flex flex-col gap-1.5',
                active
                  ? 'bg-[#EFF6EC] border-[#2D8A4E] shadow-sm'
                  : 'bg-white border-gray-100 shadow-card hover:border-[#B9D4B0]'
              )}
            >
              <div className="flex items-center gap-2">
                <Icon size={18} className="text-[#2D8A4E] shrink-0" />
                <span className="font-manrope font-bold text-xs text-[#163B2E] leading-snug">{rt.title}</span>
              </div>
              <p className="text-[11px] text-gray-500 leading-snug">{rt.desc}</p>
            </button>
          )
        })}
      </div>

      {/* ── MIDDLE 2-COLUMN WORKSPACE ── */}
      <div className="grid lg:grid-cols-12 gap-5 items-start">
        {/* LEFT (6/12): Recent Reports */}
        <div className="lg:col-span-6 bg-white rounded-2xl p-5 border border-gray-100 shadow-card">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Clock size={16} className="text-[#2D8A4E]" />
              <h2 className="font-manrope font-bold text-base text-[#163B2E]">Recent Reports</h2>
            </div>
            <button
              type="button"
              onClick={() => handleExportCSV()}
              className="text-xs font-semibold text-[#163B2E] hover:underline flex items-center gap-1"
            >
              View All <ArrowRight size={12} />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-[#FAF8F4] border-b border-gray-100 text-gray-500">
                  <th className="text-left py-2.5 px-3 font-semibold">Report Name</th>
                  <th className="text-left py-2.5 px-2 font-semibold">Village</th>
                  <th className="text-left py-2.5 px-2 font-semibold">Generated On</th>
                  <th className="text-right py-2.5 px-3 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {REPORT_TYPES.map(rt => {
                  const isActive = selectedType === rt.id
                  return (
                    <tr
                      key={rt.id}
                      onClick={() => setSelectedType(rt.id)}
                      className={cn(
                        'border-b border-gray-50 last:border-0 cursor-pointer transition-colors',
                        isActive ? 'bg-[#EFF6EC]/70' : 'hover:bg-[#FAF8F4]'
                      )}
                    >
                      <td className="py-3 px-3 font-semibold text-[#163B2E] flex items-center gap-2">
                        <FileText size={14} className="text-[#2D8A4E] shrink-0" />
                        <span className="truncate max-w-[190px]">{rt.coverTitle}</span>
                      </td>
                      <td className="py-3 px-2 text-gray-600">{rt.villageLabel}</td>
                      <td className="py-3 px-2 text-gray-500 whitespace-nowrap">{rt.dateLabel}</td>
                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={e => { e.stopPropagation(); handleExportCSV(rt.id) }}
                          className="inline-flex p-1.5 rounded-lg bg-[#EFF6EC] text-[#2D8A4E] hover:bg-[#D8E7D2] mr-1.5"
                          title="Download CSV"
                        >
                          <Download size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={e => { e.stopPropagation(); setSelectedType(rt.id) }}
                          className="inline-flex p-1.5 rounded-lg bg-[#FAF8F4] text-[#163B2E] hover:bg-gray-200"
                          title="Preview"
                        >
                          <Eye size={13} />
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* RIGHT (6/12): Report Preview */}
        <div className="lg:col-span-6 bg-white rounded-2xl p-5 border border-gray-100 shadow-card space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-3">
            <div className="flex items-center gap-2">
              <FileText size={16} className="text-[#2D8A4E]" />
              <h2 className="font-manrope font-bold text-base text-[#163B2E]">Report Preview</h2>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-3 py-1.5 rounded-xl bg-white border border-gray-200 text-xs font-semibold text-[#252925] flex items-center gap-1.5 hover:bg-gray-50"
              >
                <Printer size={13} className="text-red-600" /> Export PDF
              </button>
              <button
                type="button"
                onClick={() => handleExportCSV()}
                className="px-3 py-1.5 rounded-xl bg-white border border-gray-200 text-xs font-semibold text-[#252925] flex items-center gap-1.5 hover:bg-gray-50"
              >
                <FileSpreadsheet size={13} className="text-[#2D8A4E]" /> Export CSV
              </button>
            </div>
          </div>

          {/* Cover + Metadata */}
          <div className="grid sm:grid-cols-12 gap-4 items-stretch">
            {/* Mini Report Cover Card */}
            <div className="sm:col-span-5 relative rounded-xl overflow-hidden min-h-[165px] p-4 flex flex-col justify-between text-white bg-[#102D24]">
              <img
                src="/images/landing-hero-bg.jpg"
                alt="Report cover"
                className="absolute inset-0 w-full h-full object-cover"
              />
              <div
                className="absolute inset-0"
                style={{ background: 'linear-gradient(180deg, rgba(16,45,36,0.88) 0%, rgba(16,45,36,0.55) 60%, rgba(16,45,36,0.8) 100%)' }}
              />
              <div className="relative z-10">
                <p className="font-manrope font-bold text-xs">
                  Village<span className="text-[#F2C14E]">Pulse</span>
                </p>
                <p className="font-manrope font-extrabold text-sm leading-snug mt-2">
                  {activeReport.title}
                </p>
                <p className="text-[11px] text-white/80 mt-1">{primarySurvey?.village_name ?? 'Bhagatpur'} Village</p>
              </div>
              <span className="relative z-10 w-fit px-2 py-0.5 rounded bg-[#E0A94F] text-[#102D24] text-[10px] font-bold">
                Q1 2025
              </span>
            </div>

            {/* Summary Stats */}
            <div className="sm:col-span-7 space-y-3">
              <div>
                <h3 className="font-manrope font-extrabold text-base text-[#163B2E]">{activeReport.title}</h3>
                <p className="text-xs text-gray-500">{primarySurvey?.village_name ?? 'Bhagatpur'} Village | Q1 2025 (Jan – Mar)</p>
              </div>

              <div className="grid grid-cols-2 gap-2.5 items-center">
                <div className="p-3 rounded-xl bg-[#EFF6EC] border border-[#CFE2C8]">
                  <p className="text-[10px] font-semibold text-gray-500">Overall RDI</p>
                  <p className="font-manrope font-extrabold text-2xl text-[#163B2E]">
                    {rdiResult?.rdi.toFixed(1) ?? '50.7'} <span className="text-xs font-normal text-gray-500">/ 100</span>
                  </p>
                  <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-[#FEF3C7] text-[#B45309] text-[10px] font-bold">
                    Moderate
                  </span>
                </div>

                <div className="space-y-1.5 text-[11px]">
                  <div className="flex justify-between">
                    <span className="text-gray-500">Data Completeness</span>
                    <span className="font-bold text-[#2D8A4E]">{rdiResult?.completeness ?? 100}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Total Reports</span>
                    <span className="font-bold text-[#163B2E]">{issues.length}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Period</span>
                    <span className="font-semibold text-[#252925]">Jan – Mar 2025</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Sector Performance Bar Chart */}
          <div className="pt-2 border-t border-gray-100">
            <p className="text-xs font-bold text-[#163B2E] mb-2">Sector Performance</p>
            <ResponsiveContainer width="100%" height={135}>
              <BarChart data={sectorBars} barSize={32} margin={{ top: 16, right: 6, left: -24, bottom: 0 }}>
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#4B5563' }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} hide />
                <Tooltip contentStyle={{ fontSize: 11, fontFamily: 'Inter', borderRadius: 8 }} />
                <Bar dataKey="score" radius={[6, 6, 0, 0]}>
                  {sectorBars.map((b, i) => (
                    <Cell key={i} fill={b.color} />
                  ))}
                  <LabelList dataKey="score" position="top" style={{ fontSize: 11, fontWeight: 700, fill: '#163B2E' }} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* ── BOTTOM KEY INSIGHTS STRIP ── */}
      <div className="rounded-2xl p-4 bg-[#EFF6EC] border border-[#CFE2C8] shadow-card grid lg:grid-cols-12 gap-4 items-center">
        <div className="lg:col-span-2 flex items-center gap-2">
          <Sparkles size={18} className="text-[#2D8A4E]" />
          <span className="font-manrope font-bold text-sm text-[#163B2E]">Key Insights</span>
        </div>
        <div className="lg:col-span-10 grid sm:grid-cols-3 gap-4 text-xs text-[#252925]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-[#2D8A4E] shrink-0">
              <TrendingUp size={15} />
            </div>
            <span>RDI increased by <strong>7.6 points (+14.9%)</strong> in the last 6 months.</span>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-[#2D8A4E] shrink-0">
              <GraduationCap size={15} />
            </div>
            <span><strong>Education</strong> is the strongest sector with a score of <strong>73</strong>.</span>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-[#2D8A4E] shrink-0">
              <Droplets size={15} />
            </div>
            <span><strong>Water (32)</strong> and <strong>Sanitation (39)</strong> need focused intervention.</span>
          </div>
        </div>
      </div>
    </div>
  )
}
