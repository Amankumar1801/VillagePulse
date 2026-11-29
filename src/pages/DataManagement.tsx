import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Database, Home, Layers, CheckCircle2, AlertTriangle, RefreshCw,
  UploadCloud, FolderOpen, Plus, ShieldCheck, BarChart3, Search,
  Filter, Eye, Edit2, Trash2, Clock, Upload, Sparkles
} from 'lucide-react'
import {
  PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, LabelList, Tooltip
} from 'recharts'
import { useAuth } from '../contexts/AuthContext'
import { useSurveys, useDeleteSurvey } from '../lib/queries'
import { formatDate, cn } from '../lib/utils'
import { SAMPLE_VILLAGES } from '../lib/sampleData'

const QUALITY_DATA = [
  { name: 'Valid Data', value: 7206, pct: '96.3%', color: '#2D8A4E' },
  { name: 'Missing Values', value: 184, pct: '2.5%', color: '#E59A24' },
  { name: 'Inconsistent Data', value: 92, pct: '1.2%', color: '#EF4444' },
]

const SECTOR_RECORDS = [
  { name: 'Water', records: 1240, color: '#165B3A' },
  { name: 'Roads', records: 1198, color: '#3AA655' },
  { name: 'Healthcare', records: 1062, color: '#165B3A' },
  { name: 'Education', records: 1396, color: '#5AC04A' },
  { name: 'Sanitation', records: 1210, color: '#3AA655' },
  { name: 'Infrastructure', records: 1376, color: '#5AC04A' },
]

const INITIAL_SOURCES = [
  { id: 'census', label: 'Census & Govt. Data', active: true, last: 'Last: Mar 28, 2025' },
  { id: 'mis', label: 'Scheme / MIS Data', active: true, last: 'Last: Mar 27, 2025' },
  { id: 'survey', label: 'Field Survey', active: true, last: 'Last: Mar 30, 2025' },
  { id: 'gis', label: 'Remote Sensing (GIS)', active: false, last: '—' },
]

const ACTIVITY_LOGS = [
  { type: 'import', text: 'Data imported: Education (Bhagatpur)', time: 'Mar 30, 2025, 10:24 AM' },
  { type: 'update', text: 'Record updated: Water (Rampur)', time: 'Mar 29, 2025, 05:18 PM' },
  { type: 'valid', text: 'Validation completed: 1,240 records', time: 'Mar 28, 2025, 11:02 AM' },
  { type: 'warn', text: 'Data issues found: 92 (Deograh)', time: 'Mar 28, 2025, 09:47 AM' },
]

export default function DataManagement() {
  const { user } = useAuth()
  const { data: dbSurveys = [], isLoading } = useSurveys()
  const deleteSurvey = useDeleteSurvey()

  const usingSample = dbSurveys.length === 0
  const surveys = usingSample ? SAMPLE_VILLAGES : dbSurveys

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
        : 'Please choose a CSV or XLSX file first, or use Add Survey.'
    )
    setTimeout(() => setImportStatus(''), 3500)
  }

  const filteredSurveys = surveys.filter(s =>
    !search ||
    s.village_name.toLowerCase().includes(search.toLowerCase()) ||
    (s.district || '').toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="p-5 sm:p-6 max-w-[1400px] mx-auto space-y-5 animate-fade-in">
      {usingSample && (
        <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-amber-50 border border-amber-200 w-fit">
          <Sparkles size={13} className="text-amber-600" />
          <span className="text-xs text-amber-800 font-medium">Illustrative Demo Data</span>
        </div>
      )}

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
              Import, validate, update and manage village development data.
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

      {/* ── TOP 5 SUMMARY CARDS ── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <div className="rounded-2xl p-4 bg-[#EFF6EC] border border-[#CFE2C8] flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white text-[#2D8A4E] flex items-center justify-center shrink-0">
            <Home size={19} />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-gray-500">Total Villages</p>
            <p className="font-manrope font-extrabold text-2xl text-[#163B2E]">{usingSample ? 12 : surveys.length}</p>
          </div>
        </div>

        <div className="rounded-2xl p-4 bg-[#FDF8EC] border border-[#F2E2BA] flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white text-[#C88C45] flex items-center justify-center shrink-0">
            <Layers size={19} />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-gray-500">Total Records</p>
            <p className="font-manrope font-extrabold text-2xl text-[#163B2E]">7,482</p>
          </div>
        </div>

        <div className="rounded-2xl p-4 bg-[#EEF8F0] border border-[#C6E5CD] flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white text-[#2D8A4E] flex items-center justify-center shrink-0">
            <CheckCircle2 size={19} />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-gray-500">Valid Records</p>
            <p className="font-manrope font-extrabold text-2xl text-[#163B2E]">
              7,206 <span className="text-xs font-semibold text-[#2D8A4E]">(96.3%)</span>
            </p>
          </div>
        </div>

        <div className="rounded-2xl p-4 bg-[#FDF4E7] border border-[#F5DCB8] flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white text-[#C88C45] flex items-center justify-center shrink-0">
            <AlertTriangle size={19} />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-gray-500">Data Issues</p>
            <p className="font-manrope font-extrabold text-2xl text-[#163B2E]">
              276 <span className="text-xs font-semibold text-[#C88C45]">(3.7%)</span>
            </p>
          </div>
        </div>

        <div className="rounded-2xl p-4 bg-[#EFF6FF] border border-[#CCE0FA] flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white text-[#2563EB] flex items-center justify-center shrink-0">
            <RefreshCw size={18} />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-gray-500">Last Sync</p>
            <p className="font-manrope font-bold text-xs text-[#163B2E] mt-0.5">Mar 30, 2025, 10:24 AM</p>
          </div>
        </div>
      </div>

      {/* ── ROW 2: IMPORT / UPDATE DATA + DATA SOURCES ── */}
      <div className="grid lg:grid-cols-12 gap-4">
        {/* Import / Update Data */}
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
                  {surveys.map(s => <option key={s.id} value={s.village_name}>{s.village_name}</option>)}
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

        {/* Data Sources */}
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
              <Plus size={12} /> Add Source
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
                  <span className="text-[11px] text-gray-400 w-28 text-right">{src.last}</span>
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
                  <Pie data={QUALITY_DATA} cx="50%" cy="50%" innerRadius={42} outerRadius={64} paddingAngle={2} dataKey="value">
                    {QUALITY_DATA.map((d, i) => <Cell key={i} fill={d.color} />)}
                  </Pie>
                  <Tooltip contentStyle={{ fontSize: 11, borderRadius: 8 }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="font-manrope font-extrabold text-lg text-[#163B2E]">96.3%</span>
                <span className="text-[10px] text-gray-500">Data Quality</span>
              </div>
            </div>

            <div className="col-span-7 space-y-3">
              {QUALITY_DATA.map(d => (
                <div key={d.name} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: d.color }} />
                    <span className="text-gray-600 font-medium">{d.name}</span>
                  </div>
                  <span className="font-bold text-[#163B2E]">
                    {d.value.toLocaleString()} <span className="text-gray-400 font-normal">({d.pct})</span>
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
              Data by Sector <span className="text-xs font-normal text-gray-500">(Records)</span>
            </h2>
          </div>
          <ResponsiveContainer width="100%" height={165}>
            <BarChart data={SECTOR_RECORDS} barSize={46} margin={{ top: 18, right: 8, left: -24, bottom: 0 }}>
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#4B5563' }} axisLine={false} tickLine={false} />
              <YAxis hide domain={[0, 1600]} />
              <Tooltip contentStyle={{ fontSize: 11, borderRadius: 8 }} />
              <Bar dataKey="records" radius={[6, 6, 0, 0]}>
                {SECTOR_RECORDS.map((b, i) => <Cell key={i} fill={b.color} />)}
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
                  {filteredSurveys.map((s, idx) => (
                    <tr key={s.id} className="border-b border-gray-50 last:border-0 hover:bg-[#FAF8F4]">
                      <td className="py-2.5 px-2.5 text-gray-400 font-semibold">{idx + 1}</td>
                      <td className="py-2.5 px-2.5 font-bold text-[#163B2E]">{s.village_name}</td>
                      <td className="py-2.5 px-2.5 text-gray-500">{s.district || 'Central'}</td>
                      <td className="py-2.5 px-2.5 font-extrabold text-[#163B2E]">
                        {s.rdi_score !== null ? s.rdi_score.toFixed(1) : '—'}
                      </td>
                      <td className="py-2.5 px-2.5">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-[#252925] w-8">{s.completeness ?? 0}%</span>
                          <div className="w-16 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                            <div className="h-full bg-[#3AA655] rounded-full" style={{ width: `${s.completeness ?? 0}%` }} />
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
                        {!usingSample && s.created_by === user?.id && (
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
                  ))}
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
            <span className="text-xs font-semibold text-[#163B2E]">View All →</span>
          </div>

          <div className="space-y-3">
            {ACTIVITY_LOGS.map(act => (
              <div key={act.text} className="flex items-center justify-between gap-2 text-xs py-1.5 border-b border-gray-50 last:border-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  {act.type === 'import' && <Upload size={14} className="text-[#2D8A4E] shrink-0" />}
                  {act.type === 'update' && <Edit2 size={14} className="text-[#2D8A4E] shrink-0" />}
                  {act.type === 'valid' && <CheckCircle2 size={14} className="text-[#2D8A4E] shrink-0" />}
                  {act.type === 'warn' && <AlertTriangle size={14} className="text-[#C88C45] shrink-0" />}
                  <span className="font-medium text-[#252925] truncate">{act.text}</span>
                </div>
                <span className="text-[11px] text-gray-400 whitespace-nowrap shrink-0">{act.time}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
