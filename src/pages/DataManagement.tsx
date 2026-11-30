import { useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  Database, Home, Layers, CheckCircle2, AlertTriangle, RefreshCw,
  UploadCloud, FolderOpen, Plus, ShieldCheck, BarChart3, Search,
  Filter, Eye, Edit2, Trash2, Clock, Upload
} from 'lucide-react'
import {
  PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, LabelList, Tooltip
} from 'recharts'
import { useAuth } from '../contexts/AuthContext'
import { useSurveys, useIssues, useDeleteSurvey } from '../lib/queries'
import { SECTOR_META, computeRDI } from '../lib/rdi'
import { formatDate, formatDateTime, cn } from '../lib/utils'

const INITIAL_SOURCES = [
  { id: 'census', label: 'Census & Govt. Data', active: true, last: 'Configured' },
  { id: 'mis', label: 'Scheme / MIS Data', active: true, last: 'Configured' },
  { id: 'survey', label: 'Field Survey (Supabase)', active: true, last: 'Live' },
  { id: 'gis', label: 'Remote Sensing (GIS)', active: false, last: '—' },
]

export default function DataManagement() {
  const { user } = useAuth()
  const { data: surveys = [], isLoading } = useSurveys()
  const { data: issues = [] } = useIssues()
  const deleteSurvey = useDeleteSurvey()

  const [dataType, setDataType] = useState('Sector Indicators')
  const [importVillage, setImportVillage] = useState('')
  const [selectedFile, setSelectedFile] = useState<string>('')
  const [importStatus, setImportStatus] = useState('')
  const [sources, setSources] = useState(INITIAL_SOURCES)
  const [search, setSearch] = useState('')

  const toggleSource = (id: string) => {
    setSources(prev => prev.map(s => s.id === id ? { ...s, active: !s.active } : s))
  }

  const handleImport = () => {
    setImportStatus(
      selectedFile
        ? `✓ Queued "${selectedFile}" (${dataType}) for validation.`
        : 'Please choose a CSV or XLSX file first, or use Add Village Survey.'
    )
    setTimeout(() => setImportStatus(''), 3500)
  }

  const filteredSurveys = surveys.filter(s =>
    !search ||
    (s.village_name || '').toLowerCase().includes(search.toLowerCase()) ||
    (s.district || '').toLowerCase().includes(search.toLowerCase())
  )

  // Live aggregated metrics starting at 0
  const totalVillages = new Set(surveys.map(s => s.village_name)).size
  const totalRecords = surveys.length + issues.length
  const completeSurveys = surveys.filter(s => computeRDI(s.metrics).isComplete).length
  const incompleteSurveys = surveys.filter(s => !computeRDI(s.metrics).isComplete).length
  const validRecords = completeSurveys + issues.length
  const validPct = totalRecords > 0 ? Math.round((validRecords / totalRecords) * 1000) / 10 : 0
  const issuePct = totalRecords > 0 ? Math.round((incompleteSurveys / totalRecords) * 1000) / 10 : 0

  const qualityData = [
    { name: 'Complete Records', value: validRecords, pct: `${validPct}%`, color: '#2D8A4E' },
    { name: 'Incomplete Surveys', value: incompleteSurveys, pct: `${issuePct}%`, color: '#E59A24' },
  ]
  const activeQualitySlices = totalRecords > 0
    ? qualityData.filter(d => d.value > 0)
    : [{ name: 'No Data', value: 1, pct: '0%', color: '#E5E7EB' }]

  const sectorRecords = useMemo(() => {
    const colors = ['#165B3A', '#3AA655', '#165B3A', '#5AC04A', '#3AA655', '#5AC04A']
    return SECTOR_META.map((m, idx) => {
      const surveyHits = surveys.filter(s => s.metrics && s.metrics[m.key]).length
      const issueHits = issues.filter(i => i.category === m.key).length
      return {
        name: m.label,
        records: surveyHits + issueHits,
        color: colors[idx % colors.length],
      }
    })
  }, [surveys, issues])

  const activityLogs = useMemo(() => {
    const list: { type: 'import' | 'valid' | 'warn'; text: string; time: string; ts: number }[] = []
    surveys.slice(0, 3).forEach(s => {
      list.push({
        type: computeRDI(s.metrics).isComplete ? 'valid' : 'warn',
        text: `Survey recorded: ${s.village_name}`,
        time: formatDateTime(s.created_at || s.survey_date),
        ts: new Date(s.created_at || s.survey_date).getTime() || 0,
      })
    })
    issues.slice(0, 3).forEach(i => {
      list.push({
        type: 'import',
        text: `Report ${i.id}: ${i.title}`,
        time: formatDateTime(i.created_at),
        ts: new Date(i.created_at).getTime() || 0,
      })
    })
    return list.sort((a, b) => b.ts - a.ts).slice(0, 4)
  }, [surveys, issues])

  const lastSyncLabel = activityLogs[0]?.time ?? 'No records yet'

  return (
    <div className="p-5 sm:p-6 max-w-[1400px] mx-auto space-y-5 animate-fade-in">
      {/* ── HEADER ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#E6F4EA] text-[#163B2E] flex items-center justify-center shrink-0 mt-0.5">
            <Database size={20} />
          </div>
          <div>
            <h1 className="font-manrope font-extrabold text-2xl sm:text-[26px] text-[#163B2E] leading-tight">
              Data Management
            </h1>
            <p className="text-sm text-gray-500">
              Import, validate, update and manage live village development data.
            </p>
          </div>
        </div>

        <Link
          to="/surveys/new"
          className="px-4 py-2 rounded-xl bg-[#163B2E] text-white text-xs font-bold flex items-center gap-1.5 self-start sm:self-auto hover:bg-[#102D24] transition-colors shadow-sm"
        >
          <Plus size={14} /> Add Village Survey
        </Link>
      </div>

      {/* ── TOP 5 SUMMARY CARDS (Starts at 0) ── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <div className="rounded-2xl p-4 bg-[#EFF6EC] border border-[#CFE2C8] flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white text-[#2D8A4E] flex items-center justify-center shrink-0">
            <Home size={19} />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-gray-500">Total Villages</p>
            <p className="font-manrope font-extrabold text-2xl text-[#163B2E]">{totalVillages}</p>
          </div>
        </div>

        <div className="rounded-2xl p-4 bg-[#FDF8EC] border border-[#F2E2BA] flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white text-[#C88C45] flex items-center justify-center shrink-0">
            <Layers size={19} />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-gray-500">Total Records</p>
            <p className="font-manrope font-extrabold text-2xl text-[#163B2E]">{totalRecords}</p>
          </div>
        </div>

        <div className="rounded-2xl p-4 bg-[#EEF8F0] border border-[#C6E5CD] flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white text-[#2D8A4E] flex items-center justify-center shrink-0">
            <CheckCircle2 size={19} />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-gray-500">Valid Records</p>
            <p className="font-manrope font-extrabold text-2xl text-[#163B2E]">
              {validRecords} <span className="text-xs font-semibold text-[#2D8A4E]">({validPct}%)</span>
            </p>
          </div>
        </div>

        <div className="rounded-2xl p-4 bg-[#FDF4E7] border border-[#F5DCB8] flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white text-[#C88C45] flex items-center justify-center shrink-0">
            <AlertTriangle size={19} />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-gray-500">Incomplete Surveys</p>
            <p className="font-manrope font-extrabold text-2xl text-[#163B2E]">
              {incompleteSurveys} <span className="text-xs font-semibold text-[#C88C45]">({issuePct}%)</span>
            </p>
          </div>
        </div>

        <div className="rounded-2xl p-4 bg-[#EFF6FF] border border-[#CCE0FA] flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white text-[#2563EB] flex items-center justify-center shrink-0">
            <RefreshCw size={18} />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-gray-500">Last Activity</p>
            <p className="font-manrope font-bold text-xs text-[#163B2E] mt-0.5 truncate">{lastSyncLabel}</p>
          </div>
        </div>
      </div>

      {/* ── ROW 2: IMPORT / UPDATE DATA + DATA SOURCES ── */}
      <div className="grid lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 bg-white rounded-2xl p-5 border border-gray-100 shadow-card space-y-3">
          <div className="flex items-center gap-2">
            <Upload size={16} className="text-[#2D8A4E]" />
            <h2 className="font-manrope font-bold text-base text-[#163B2E]">Import / Update Data</h2>
          </div>

          <div className="grid sm:grid-cols-12 gap-4 items-stretch">
            <label className="sm:col-span-7 rounded-2xl border-2 border-dashed border-[#B9D4B0] bg-[#EFF6EC]/60 p-5 flex flex-col items-center justify-center text-center cursor-pointer hover:bg-[#EFF6EC] transition-colors">
              <input
                type="file"
                accept=".csv,.xlsx,.xls"
                onChange={e => setSelectedFile(e.target.files?.[0]?.name || '')}
                className="hidden"
              />
              <UploadCloud size={30} className="text-[#2D8A4E] mb-2" />
              <p className="text-xs font-semibold text-[#252925]">
                {selectedFile || 'Drag & drop file here or'}
              </p>
              <span className="mt-2 px-3.5 py-1.5 rounded-lg bg-white border border-gray-200 text-xs font-bold text-[#163B2E] inline-flex items-center gap-1.5 shadow-sm">
                <FolderOpen size={13} /> Choose File
              </span>
              <p className="text-[11px] text-gray-500 mt-2">Supported formats: CSV, XLSX | Max size: 10 MB</p>
            </label>

            <div className="sm:col-span-5 flex flex-col justify-between space-y-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-gray-500 mb-1">Data Type</label>
                <select
                  value={dataType}
                  onChange={e => setDataType(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-white text-xs font-medium text-[#252925]"
                >
                  <option>Sector Indicators</option>
                  <option>Village Profile</option>
                  <option>Citizen Reports</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-gray-500 mb-1">Village</label>
                <select
                  value={importVillage}
                  onChange={e => setImportVillage(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-white text-xs font-medium text-[#252925]"
                >
                  <option value="">Select Village</option>
                  {Array.from(new Set(surveys.map(s => s.village_name))).map(name => (
                    <option key={name} value={name}>{name}</option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                onClick={handleImport}
                className="w-full py-2.5 rounded-xl bg-[#163B2E] text-white text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-[#102D24] transition-colors"
              >
                <Upload size={13} /> Import Data
              </button>
            </div>
          </div>
          {importStatus && <p className="text-xs font-semibold text-[#2D8A4E]">{importStatus}</p>}
        </div>

        <div className="lg:col-span-5 bg-white rounded-2xl p-5 border border-gray-100 shadow-card space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Layers size={16} className="text-[#2D8A4E]" />
              <h2 className="font-manrope font-bold text-base text-[#163B2E]">Data Sources</h2>
            </div>
            <Link
              to="/surveys/new"
              className="px-2.5 py-1 rounded-lg bg-[#EFF6EC] border border-[#CFE2C8] text-[#163B2E] text-[11px] font-bold flex items-center gap-1 hover:bg-[#D8E7D2]"
            >
              <Plus size={12} /> Add Survey
            </Link>
          </div>

          <div className="space-y-2.5">
            {sources.map(src => (
              <div key={src.id} className="flex items-center justify-between gap-2 text-xs py-1.5 border-b border-gray-50 last:border-0">
                <label className="flex items-center gap-2.5 cursor-pointer font-semibold text-[#252925]">
                  <input
                    type="checkbox"
                    checked={src.active}
                    onChange={() => toggleSource(src.id)}
                    className="w-4 h-4 rounded accent-[#2D8A4E]"
                  />
                  <span>{src.label}</span>
                </label>
                <div className="flex items-center gap-2.5 shrink-0">
                  <span className={cn(
                    'px-2 py-0.5 rounded-full text-[10px] font-bold',
                    src.active ? 'bg-[#E6F4EA] text-[#2D8A4E]' : 'bg-gray-100 text-gray-500'
                  )}>
                    {src.active ? 'Active' : 'Inactive'}
                  </span>
                  <span className="text-[11px] text-gray-400 w-24 text-right">{src.last}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── ROW 3: DATA QUALITY OVERVIEW + DATA BY SECTOR ── */}
      <div className="grid lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 bg-white rounded-2xl p-5 border border-gray-100 shadow-card">
          <div className="flex items-center gap-2 mb-2">
            <ShieldCheck size={16} className="text-[#2D8A4E]" />
            <h2 className="font-manrope font-bold text-base text-[#163B2E]">Data Quality Overview</h2>
          </div>
          <div className="grid grid-cols-12 items-center gap-2">
            <div className="col-span-5 relative h-[155px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={activeQualitySlices} cx="50%" cy="50%" innerRadius={42} outerRadius={64} paddingAngle={totalRecords > 0 ? 2 : 0} dataKey="value">
                    {activeQualitySlices.map((d, i) => <Cell key={i} fill={d.color} />)}
                  </Pie>
                  <Tooltip contentStyle={{ fontSize: 11, borderRadius: 8 }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="font-manrope font-extrabold text-lg text-[#163B2E]">{validPct}%</span>
                <span className="text-[10px] text-gray-500">Complete</span>
              </div>
            </div>

            <div className="col-span-7 space-y-3">
              {qualityData.map(d => (
                <div key={d.name} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: d.color }} />
                    <span className="text-gray-600 font-medium">{d.name}</span>
                  </div>
                  <span className="font-bold text-[#163B2E]">
                    {d.value} <span className="text-gray-400 font-normal">({d.pct})</span>
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white rounded-2xl p-5 border border-gray-100 shadow-card">
          <div className="flex items-center gap-2 mb-2">
            <BarChart3 size={16} className="text-[#2D8A4E]" />
            <h2 className="font-manrope font-bold text-base text-[#163B2E]">
              Data by Sector <span className="text-xs font-normal text-gray-500">(Live Records)</span>
            </h2>
          </div>
          <ResponsiveContainer width="100%" height={165}>
            <BarChart data={sectorRecords} barSize={46} margin={{ top: 18, right: 8, left: -24, bottom: 0 }}>
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#4B5563' }} axisLine={false} tickLine={false} />
              <YAxis hide allowDecimals={false} />
              <Tooltip contentStyle={{ fontSize: 11, borderRadius: 8 }} />
              <Bar dataKey="records" radius={[6, 6, 0, 0]}>
                {sectorRecords.map((b, i) => <Cell key={i} fill={b.color} />)}
                <LabelList dataKey="records" position="top" style={{ fontSize: 11, fontWeight: 700, fill: '#163B2E' }} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* ── ROW 4: VILLAGE DATA TABLE + RECENT DATA ACTIVITY ── */}
      <div className="grid lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-7 bg-white rounded-2xl p-5 border border-gray-100 shadow-card space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Home size={16} className="text-[#2D8A4E]" />
              <h2 className="font-manrope font-bold text-base text-[#163B2E]">Village Data</h2>
            </div>
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Search village…"
                  className="pl-7 pr-3 py-1.5 rounded-xl border border-gray-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#163B2E]"
                />
              </div>
              <span className="px-3 py-1.5 rounded-xl bg-[#EFF6EC] border border-[#CFE2C8] text-[#163B2E] text-xs font-semibold flex items-center gap-1">
                <Filter size={12} /> Filter
              </span>
            </div>
          </div>

          {isLoading ? (
            <div className="py-8 text-center text-xs text-gray-400">Loading surveys…</div>
          ) : filteredSurveys.length === 0 ? (
            <div className="py-8 text-center text-xs text-gray-400">
              No village surveys recorded yet. Click <strong>Add Village Survey</strong> to add your first record.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-[#FAF8F4] border-b border-gray-100 text-gray-500">
                    <th className="text-left py-2.5 px-2.5 font-semibold">#</th>
                    <th className="text-left py-2.5 px-2.5 font-semibold">Village</th>
                    <th className="text-left py-2.5 px-2.5 font-semibold">Block</th>
                    <th className="text-left py-2.5 px-2.5 font-semibold">RDI</th>
                    <th className="text-left py-2.5 px-2.5 font-semibold">Data Completeness</th>
                    <th className="text-left py-2.5 px-2.5 font-semibold">Last Updated</th>
                    <th className="text-right py-2.5 px-2.5 font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredSurveys.map((s, idx) => {
                    const computed = computeRDI(s.metrics)
                    const rawRdi = s.rdi_score != null ? Number(s.rdi_score) : NaN
                    const rdiVal = Number.isFinite(rawRdi) ? rawRdi : computed.rdi
                    const rawComp = s.completeness != null ? Number(s.completeness) : NaN
                    const compVal = Number.isFinite(rawComp) ? rawComp : computed.completeness
                    return (
                      <tr key={s.id} className="border-b border-gray-50 last:border-0 hover:bg-[#FAF8F4]">
                        <td className="py-2.5 px-2.5 text-gray-400 font-semibold">{idx + 1}</td>
                        <td className="py-2.5 px-2.5 font-bold text-[#163B2E]">{s.village_name || '—'}</td>
                        <td className="py-2.5 px-2.5 text-gray-500">{s.district || '—'}</td>
                        <td className="py-2.5 px-2.5 font-extrabold text-[#163B2E]">
                          {rdiVal.toFixed(1)}
                        </td>
                        <td className="py-2.5 px-2.5">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-[#252925] w-8">{compVal}%</span>
                            <div className="w-16 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                              <div className="h-full bg-[#3AA655] rounded-full" style={{ width: `${compVal}%` }} />
                            </div>
                          </div>
                        </td>
                        <td className="py-2.5 px-2.5 text-gray-500 whitespace-nowrap">{formatDate(s.survey_date)}</td>
                        <td className="py-2.5 px-2.5 text-right whitespace-nowrap">
                          <Link to="/development" className="inline-flex p-1 text-gray-500 hover:text-[#163B2E]" title="View">
                            <Eye size={13} />
                          </Link>
                          <Link to="/surveys/new" className="inline-flex p-1 text-gray-500 hover:text-[#163B2E]" title="New survey">
                            <Edit2 size={13} />
                          </Link>
                          {s.created_by === user?.id && (
                            <button
                              type="button"
                              onClick={() => deleteSurvey.mutate(s.id)}
                              className="inline-flex p-1 text-gray-400 hover:text-red-600"
                              title="Delete"
                            >
                              <Trash2 size={13} />
                            </button>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Recent Data Activity */}
        <div className="lg:col-span-5 bg-white rounded-2xl p-5 border border-gray-100 shadow-card space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock size={16} className="text-[#2D8A4E]" />
              <h2 className="font-manrope font-bold text-base text-[#163B2E]">Recent Data Activity</h2>
            </div>
          </div>

          {activityLogs.length === 0 ? (
            <div className="py-8 text-center text-xs text-gray-400">
              No activity recorded yet.
            </div>
          ) : (
            <div className="space-y-3">
              {activityLogs.map((act, idx) => (
                <div key={`${act.text}-${idx}`} className="flex items-center justify-between gap-2 text-xs py-1.5 border-b border-gray-50 last:border-0">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {act.type === 'import' && <Upload size={14} className="text-[#2D8A4E] shrink-0" />}
                    {act.type === 'valid' && <CheckCircle2 size={14} className="text-[#2D8A4E] shrink-0" />}
                    {act.type === 'warn' && <AlertTriangle size={14} className="text-[#C88C45] shrink-0" />}
                    <span className="font-medium text-[#252925] truncate">{act.text}</span>
                  </div>
                  <span className="text-[11px] text-gray-400 whitespace-nowrap shrink-0">{act.time}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
