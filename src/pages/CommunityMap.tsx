import { useState, useEffect, useMemo, Component, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  MapContainer, TileLayer, Marker, Popup, GeoJSON, ScaleControl, useMap, useMapEvents
} from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import {
  MapPin, Filter, RotateCcw, Layers, Maximize2, Minimize2, Crosshair,
  AlertTriangle, RefreshCw, CheckCircle2, Home, Droplets, Route, Plus,
  GraduationCap, Sprout, Building2, Calendar, Flag, ExternalLink, X,
  TrendingUp, Check, Info, Sparkles, SlidersHorizontal
} from 'lucide-react'
import { useIssues, useRealtimeIssues } from '../lib/queries'
import type { Issue } from '../lib/database.types'
import { STATUS_COLORS, PRIORITY_COLORS } from '../lib/rdi'
import { cn, formatDateTime } from '../lib/utils'
import { SAMPLE_ISSUES } from '../lib/sampleData'

const DEMO_CENTER: [number, number] = [26.9245, 75.8145]

// Simulated GeoJSON boundary for demo village visualization (explicitly labeled as simulated)
const SIMULATED_VILLAGE_GEOJSON: GeoJSON.FeatureCollection = {
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      properties: { name: 'Bhagatpur (Simulated Demo Boundary)' },
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [75.8045, 26.9295],
          [75.8125, 26.9328],
          [75.8225, 26.9302],
          [75.8255, 26.9235],
          [75.8215, 26.9172],
          [75.8120, 26.9162],
          [75.8050, 26.9208],
          [75.8045, 26.9295],
        ]],
      },
    },
  ],
}

const CATEGORY_CONFIG: Record<string, { label: string; color: string; icon: typeof Droplets; svgPath: string }> = {
  water: {
    label: 'Water',
    color: '#2E6FA7',
    icon: Droplets,
    svgPath: '<path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/>',
  },
  roads: {
    label: 'Roads',
    color: '#E08B35',
    icon: Route,
    svgPath: '<path d="M4 19L8 5M16 5l4 14M12 6v2M12 11v2M12 16v2"/>',
  },
  healthcare: {
    label: 'Healthcare',
    color: '#D9534F',
    icon: Plus,
    svgPath: '<path d="M12 5v14M5 12h14"/>',
  },
  education: {
    label: 'Education',
    color: '#3E8E41',
    icon: GraduationCap,
    svgPath: '<path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/>',
  },
  sanitation: {
    label: 'Sanitation',
    color: '#2D8A4E',
    icon: Sprout,
    svgPath: '<path d="M7 20h10M10 20c5.5-2.5.8-6.4 3-10M9.5 9.4c1.1.8 1.8 2.2 2.3 3.7-2 .4-3.5.4-4.8-.3-1.2-.6-2.3-1.9-3-4.2 2.8-.5 4.4 0 5.5.8z"/>',
  },
  infrastructure: {
    label: 'Infrastructure',
    color: '#6D4C9E',
    icon: Building2,
    svgPath: '<path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"/><path d="M10 6h4M10 10h4M10 14h4"/>',
  },
}

function createCategoryIcon(category: string, isSelected: boolean) {
  const cfg = CATEGORY_CONFIG[category] ?? CATEGORY_CONFIG.infrastructure
  const ring = isSelected
    ? 'box-shadow:0 0 0 4px #F2C14E, 0 4px 10px rgba(0,0,0,0.4);transform:scale(1.18);'
    : 'box-shadow:0 2px 8px rgba(0,0,0,0.32);'
  return L.divIcon({
    html: `<div class="${isSelected ? 'vp-marker-pulse' : ''}" style="background:${cfg.color};width:30px;height:30px;border-radius:50%;border:2.5px solid #ffffff;display:flex;align-items:center;justify-content:center;color:#ffffff;${ring}">
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${cfg.svgPath}</svg>
    </div>`,
    className: '',
    iconSize: [30, 30],
    iconAnchor: [15, 15],
  })
}

function createClusterIcon(count: number) {
  return L.divIcon({
    html: `<div style="background:#F2C14E;color:#163B2E;width:36px;height:36px;border-radius:50%;border:3px solid #ffffff;box-shadow:0 3px 10px rgba(0,0,0,0.3);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:13px;font-family:Manrope,sans-serif;">${count}</div>`,
    className: '',
    iconSize: [36, 36],
    iconAnchor: [18, 18],
  })
}

interface ClusterGroup {
  id: string
  center: [number, number]
  items: Issue[]
}

function hasValidCoords(issue: Issue): boolean {
  return (
    typeof issue.latitude === 'number' &&
    Number.isFinite(issue.latitude) &&
    typeof issue.longitude === 'number' &&
    Number.isFinite(issue.longitude)
  )
}

class MapErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean; message: string }> {
  constructor(props: { children: ReactNode }) {
    super(props)
    this.state = { hasError: false, message: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="h-full flex flex-col items-center justify-center p-6 text-center bg-[#EFF6EC] text-[#163B2E]">
          <AlertTriangle size={28} className="text-[#C88C45] mb-2" />
          <p className="font-manrope font-bold text-sm">Map failed to initialize</p>
          <p className="text-xs text-gray-600 mt-1">{this.state.message}</p>
        </div>
      )
    }
    return this.props.children
  }
}

function clusterIssues(items: Issue[], zoom: number): ClusterGroup[] {
  // At high zoom (>= 15), show individual markers unless coordinates are identical
  const cellSize = zoom >= 15 ? 0.0004 : zoom >= 14 ? 0.0025 : 0.007
  const buckets = new Map<string, Issue[]>()

  items.forEach(item => {
    if (!hasValidCoords(item)) return
    const gx = Math.floor(item.latitude! / cellSize)
    const gy = Math.floor(item.longitude! / cellSize)
    const key = `${gx}:${gy}`
    const arr = buckets.get(key) ?? []
    arr.push(item)
    buckets.set(key, arr)
  })

  const result: ClusterGroup[] = []
  buckets.forEach((group, key) => {
    const avgLat = group.reduce((s, i) => s + (i.latitude ?? 0), 0) / group.length
    const avgLng = group.reduce((s, i) => s + (i.longitude ?? 0), 0) / group.length
    result.push({ id: key, center: [avgLat, avgLng], items: group })
  })
  return result
}

function MapController({
  center,
  recenterSignal,
  onZoomChange,
}: {
  center: [number, number]
  recenterSignal: number
  onZoomChange: (z: number) => void
}) {
  const map = useMap()
  useMapEvents({
    zoomend: () => onZoomChange(map.getZoom()),
  })
  useEffect(() => {
    if (recenterSignal > 0) {
      map.setView(center, 14, { animate: true })
    }
  }, [recenterSignal, center, map])
  return null
}

export default function CommunityMap() {
  const navigate = useNavigate()
  const { data: dbIssues = [], isLoading, error } = useIssues()
  useRealtimeIssues()

  const usingSample = dbIssues.length === 0
  const allIssues = usingSample ? SAMPLE_ISSUES : dbIssues

  // Filters
  const [villageFilter, setVillageFilter] = useState('all')
  const [selectedCategories, setSelectedCategories] = useState<string[]>([])
  const [statusFilter, setStatusFilter] = useState('all')
  const [priorityFilter, setPriorityFilter] = useState('all')
  const [dateRange, setDateRange] = useState<'all' | '7d' | '30d' | '90d'>('all')
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false)

  // Map state
  const [baseLayer, setBaseLayer] = useState<'map' | 'satellite'>('map')
  const [showReportsLayer, setShowReportsLayer] = useState(true)
  const [showBoundaryLayer, setShowBoundaryLayer] = useState(true)
  const [layersOpen, setLayersOpen] = useState(false)
  const [fullscreen, setFullscreen] = useState(false)
  const [zoom, setZoom] = useState(14)
  const [recenterSignal, setRecenterSignal] = useState(0)
  const [selected, setSelected] = useState<Issue | null>(null)
  const [mapReady, setMapReady] = useState(false)

  useEffect(() => {
    setMapReady(true)
  }, [])

  const villagesList = useMemo(() => {
    const set = new Set<string>()
    allIssues.forEach(i => { if (i.village) set.add(i.village) })
    return Array.from(set)
  }, [allIssues])

  const filtered = useMemo(() => {
    const now = Date.now()
    return allIssues.filter(c => {
      if (villageFilter !== 'all' && c.village !== villageFilter) return false
      if (selectedCategories.length > 0 && !selectedCategories.includes(c.category)) return false
      if (statusFilter !== 'all' && c.status !== statusFilter) return false
      if (priorityFilter !== 'all' && c.priority !== priorityFilter) return false
      if (dateRange !== 'all') {
        const days = dateRange === '7d' ? 7 : dateRange === '30d' ? 30 : 90
        const created = new Date(c.created_at).getTime()
        if (now - created > days * 86400000) return false
      }
      return true
    })
  }, [allIssues, villageFilter, selectedCategories, statusFilter, priorityFilter, dateRange])

  const mappableIssues = useMemo(
    () => filtered.filter(hasValidCoords),
    [filtered]
  )

  const clusters = useMemo(
    () => (showReportsLayer ? clusterIssues(mappableIssues, zoom) : []),
    [mappableIssues, zoom, showReportsLayer]
  )

  useEffect(() => {
    if (!selected && filtered.length > 0) {
      setSelected(filtered[0])
    } else if (selected && !filtered.some(i => i.id === selected.id)) {
      setSelected(filtered[0] ?? null)
    }
  }, [filtered, selected])

  const mapCenter = useMemo<[number, number]>(() => {
    if (mappableIssues.length > 0) {
      return [mappableIssues[0].latitude!, mappableIssues[0].longitude!]
    }
    return DEMO_CENTER
  }, [mappableIssues])

  const resetFilters = () => {
    setVillageFilter('all')
    setSelectedCategories([])
    setStatusFilter('all')
    setPriorityFilter('all')
    setDateRange('all')
  }

  const toggleCategory = (cat: string) => {
    setSelectedCategories(prev =>
      prev.includes(cat) ? prev.filter(c => c !== cat) : [...prev, cat]
    )
  }

  // Dynamic KPI counts from filtered dataset
  const kpis = useMemo(() => {
    const total = filtered.length
    const open = filtered.filter(i => i.status === 'Submitted' || i.status === 'Verified').length
    const inProgress = filtered.filter(i => i.status === 'Assigned' || i.status === 'In Progress').length
    const resolved = filtered.filter(i => i.status === 'Resolved').length
    const villagesCovered = new Set(filtered.map(i => i.village).filter(Boolean)).size
    return { total, open, inProgress, resolved, villagesCovered }
  }, [filtered])

  // Dynamic Map Insights derived strictly from filtered data
  const insights = useMemo(() => {
    if (filtered.length === 0) {
      return ['No complaints match the current filter selection.']
    }
    const catCounts: Record<string, number> = {}
    const villageCounts: Record<string, number> = {}
    filtered.forEach(i => {
      catCounts[i.category] = (catCounts[i.category] || 0) + 1
      if (i.village) villageCounts[i.village] = (villageCounts[i.village] || 0) + 1
    })
    const topCat = Object.entries(catCounts).sort((a, b) => b[1] - a[1])[0]
    const topVillage = Object.entries(villageCounts).sort((a, b) => b[1] - a[1])[0]
    const openCount = filtered.filter(i => i.status !== 'Resolved').length

    const list: string[] = []
    if (topCat) {
      const label = CATEGORY_CONFIG[topCat[0]]?.label ?? topCat[0]
      list.push(`Most reported category: ${label} (${topCat[1]} of ${filtered.length} report${filtered.length === 1 ? '' : 's'}).`)
    }
    if (topVillage) {
      list.push(`Highest report concentration: ${topVillage[0]} (${topVillage[1]} report${topVillage[1] === 1 ? '' : 's'}, ${openCount} open).`)
    }
    list.push(
      usingSample
        ? 'Showing simulated demo coordinates for Bhagatpur; live reports with GPS coordinates appear automatically.'
        : `${mappableIssues.length} of ${filtered.length} filtered complaint(s) include stored GPS coordinates.`
    )
    return list
  }, [filtered, mappableIssues.length, usingSample])

  const tileUrl =
    baseLayer === 'satellite'
      ? 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
      : (import.meta.env.VITE_MAP_TILE_URL || 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png')

  const tileAttribution =
    baseLayer === 'satellite'
      ? '&copy; Esri, Maxar, Earthstar Geographics'
      : '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'

  return (
    <div className={cn('p-5 sm:p-6 max-w-[1440px] mx-auto space-y-4 animate-fade-in', fullscreen && 'fixed inset-0 z-50 bg-[#F5F1E8] overflow-y-auto max-w-none')}>
      {/* ── HEADER ── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#E6F4EA] text-[#163B2E] flex items-center justify-center shrink-0 mt-0.5">
            <MapPin size={20} />
          </div>
          <div>
            <h1 className="font-manrope font-extrabold text-2xl sm:text-[26px] text-[#163B2E] leading-tight">
              Community Map
            </h1>
            <p className="text-sm text-gray-500">
              Explore village resources, issues and development status on an interactive map.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {usingSample && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-50 border border-amber-200 text-xs text-amber-800 font-medium">
              <Sparkles size={12} className="text-amber-600" /> Simulated Demo Coordinates
            </span>
          )}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#EFF6EC] border border-[#CFE2C8] text-xs font-semibold text-[#163B2E]">
            <span>Powered by OpenStreetMap (Free &amp; Open Source)</span>
            <Info size={13} className="text-[#2D8A4E]" />
          </div>
          <button
            type="button"
            onClick={() => setMobileFiltersOpen(v => !v)}
            className="lg:hidden px-3 py-1.5 rounded-xl bg-white border border-gray-200 text-xs font-semibold text-[#163B2E] flex items-center gap-1.5"
          >
            <SlidersHorizontal size={13} /> Filters
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
          <AlertTriangle size={15} /> Failed to load complaints from Supabase.
        </div>
      )}

      {/* ── TOP 5 SUMMARY CARDS (Derived dynamically from filtered data) ── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <div className="rounded-2xl p-3.5 bg-[#EFF6EC] border border-[#CFE2C8] flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-white text-[#2D8A4E] flex items-center justify-center shrink-0">
            <MapPin size={17} />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-gray-500">Total Reports</p>
            <p className="font-manrope font-extrabold text-2xl text-[#163B2E]">{kpis.total}</p>
          </div>
        </div>

        <div className="rounded-2xl p-3.5 bg-[#FDF4E7] border border-[#F5DCB8] flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-white text-[#C88C45] flex items-center justify-center shrink-0">
            <AlertTriangle size={17} />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-gray-500">Open Reports</p>
            <p className="font-manrope font-extrabold text-2xl text-[#163B2E]">{kpis.open}</p>
          </div>
        </div>

        <div className="rounded-2xl p-3.5 bg-[#EFF6FF] border border-[#CCE0FA] flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-white text-[#2563EB] flex items-center justify-center shrink-0">
            <RefreshCw size={17} />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-gray-500">In Progress</p>
            <p className="font-manrope font-extrabold text-2xl text-[#163B2E]">{kpis.inProgress}</p>
          </div>
        </div>

        <div className="rounded-2xl p-3.5 bg-[#EEF8F0] border border-[#C6E5CD] flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-white text-[#2D8A4E] flex items-center justify-center shrink-0">
            <CheckCircle2 size={17} />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-gray-500">Resolved</p>
            <p className="font-manrope font-extrabold text-2xl text-[#163B2E]">{kpis.resolved}</p>
          </div>
        </div>

        <div className="rounded-2xl p-3.5 bg-[#EFF6EC] border border-[#CFE2C8] flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-white text-[#2D8A4E] flex items-center justify-center shrink-0">
            <Home size={17} />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-gray-500">Villages Covered</p>
            <p className="font-manrope font-extrabold text-2xl text-[#163B2E]">{kpis.villagesCovered}</p>
          </div>
        </div>
      </div>

      {/* ── MAIN 3-COLUMN MAP WORKSPACE ── */}
      <div className="grid lg:grid-cols-12 gap-4 items-stretch">
        {/* LEFT FILTER PANEL (3/12) */}
        <div className={cn('lg:col-span-3 bg-white rounded-2xl p-4 border border-gray-100 shadow-card space-y-4', !mobileFiltersOpen && 'hidden lg:block')}>
          <div className="flex items-center justify-between border-b border-gray-100 pb-2.5">
            <div className="flex items-center gap-2">
              <Filter size={15} className="text-[#2D8A4E]" />
              <h2 className="font-manrope font-bold text-sm text-[#163B2E]">Map Filters</h2>
            </div>
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs font-semibold text-[#2D8A4E] hover:underline flex items-center gap-1"
            >
              <RotateCcw size={12} /> Reset
            </button>
          </div>

          {/* Village */}
          <div>
            <label className="block text-xs font-bold text-[#163B2E] mb-1">Select Village</label>
            <select
              value={villageFilter}
              onChange={e => setVillageFilter(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-white text-xs font-medium text-[#252925]"
            >
              <option value="all">All Villages</option>
              {villagesList.map(v => <option key={v} value={v}>{v}</option>)}
            </select>
          </div>

          {/* Issue Category Checkboxes */}
          <div>
            <p className="text-xs font-bold text-[#163B2E] mb-2">Issue Category</p>
            <div className="space-y-1.5 text-xs">
              <label className="flex items-center justify-between cursor-pointer py-0.5">
                <span className="flex items-center gap-2 font-semibold text-[#163B2E]">
                  <input
                    type="checkbox"
                    checked={selectedCategories.length === 0}
                    onChange={() => setSelectedCategories([])}
                    className="w-4 h-4 rounded accent-[#2D8A4E]"
                  />
                  All Categories ({allIssues.length})
                </span>
              </label>

              {Object.entries(CATEGORY_CONFIG).map(([key, cfg]) => {
                const Icon = cfg.icon
                const count = allIssues.filter(i => i.category === key).length
                const checked = selectedCategories.includes(key)
                return (
                  <label key={key} className="flex items-center gap-2 cursor-pointer py-0.5 text-gray-600 hover:text-[#163B2E]">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleCategory(key)}
                      className="w-4 h-4 rounded accent-[#2D8A4E]"
                    />
                    <Icon size={13} style={{ color: cfg.color }} className="shrink-0" />
                    <span className="flex-1">{cfg.label} ({count})</span>
                  </label>
                )
              })}
            </div>
          </div>

          {/* Status */}
          <div>
            <label className="block text-xs font-bold text-[#163B2E] mb-1">Status</label>
            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-white text-xs font-medium text-[#252925]"
            >
              <option value="all">All Status</option>
              {['Submitted', 'Verified', 'Assigned', 'In Progress', 'Resolved'].map(s => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          {/* Priority */}
          <div>
            <label className="block text-xs font-bold text-[#163B2E] mb-1">Priority</label>
            <select
              value={priorityFilter}
              onChange={e => setPriorityFilter(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-white text-xs font-medium text-[#252925]"
            >
              <option value="all">All Priority</option>
              {['High', 'Medium', 'Low'].map(p => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>

          {/* Date Range */}
          <div>
            <label className="block text-xs font-bold text-[#163B2E] mb-1">Date Range</label>
            <div className="relative">
              <Calendar size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <select
                value={dateRange}
                onChange={e => setDateRange(e.target.value as typeof dateRange)}
                className="w-full pl-8 pr-3 py-2 rounded-xl border border-gray-200 bg-white text-xs font-medium text-[#252925]"
              >
                <option value="all">All Time</option>
                <option value="7d">Last 7 days</option>
                <option value="30d">Last 30 days</option>
                <option value="90d">Last 3 months</option>
              </select>
            </div>
          </div>
        </div>

        {/* CENTER INTERACTIVE LEAFLET MAP (6/12) */}
        <div className="lg:col-span-6 flex flex-col gap-4">
          <div className="relative rounded-2xl overflow-hidden border border-gray-200 shadow-card h-[440px] lg:h-[510px] bg-[#EFECE4]">
            {/* Top-Right Map / Satellite Switcher */}
            <div className="absolute top-3 right-3 z-[400] flex bg-white rounded-xl p-1 shadow-md border border-gray-200 text-xs font-bold">
              <button
                type="button"
                onClick={() => setBaseLayer('map')}
                className={cn('px-3 py-1 rounded-lg transition-colors', baseLayer === 'map' ? 'bg-[#163B2E] text-white' : 'text-gray-600')}
              >
                Map
              </button>
              <button
                type="button"
                onClick={() => setBaseLayer('satellite')}
                className={cn('px-3 py-1 rounded-lg transition-colors', baseLayer === 'satellite' ? 'bg-[#163B2E] text-white' : 'text-gray-600')}
              >
                Satellite
              </button>
            </div>

            {/* Top-Left Custom Map Action Buttons (Recenter, Layers, Fullscreen) */}
            <div className="absolute top-24 left-2.5 z-[400] flex flex-col gap-1.5">
              <button
                type="button"
                onClick={() => setRecenterSignal(s => s + 1)}
                className="w-8 h-8 rounded-lg bg-white border border-gray-200 shadow-sm flex items-center justify-center text-[#163B2E] hover:bg-[#EFF6EC]"
                title="Recenter on village"
              >
                <Crosshair size={15} />
              </button>
              <button
                type="button"
                onClick={() => setLayersOpen(o => !o)}
                className={cn(
                  'w-8 h-8 rounded-lg border shadow-sm flex items-center justify-center transition-colors',
                  layersOpen ? 'bg-[#163B2E] text-white border-[#163B2E]' : 'bg-white text-[#163B2E] border-gray-200 hover:bg-[#EFF6EC]'
                )}
                title="Map layers"
              >
                <Layers size={15} />
              </button>
              <button
                type="button"
                onClick={() => setFullscreen(f => !f)}
                className="w-8 h-8 rounded-lg bg-white border border-gray-200 shadow-sm flex items-center justify-center text-[#163B2E] hover:bg-[#EFF6EC]"
                title={fullscreen ? 'Exit fullscreen' : 'Fullscreen map'}
              >
                {fullscreen ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
              </button>
            </div>

            {/* Layer Selector Popover */}
            {layersOpen && (
              <div className="absolute top-24 left-12 z-[400] w-60 bg-white rounded-xl shadow-lg border border-gray-200 p-3 space-y-2 text-xs">
                <p className="font-manrope font-bold text-[#163B2E]">Map Layers</p>
                <label className="flex items-center gap-2 cursor-pointer text-[#252925]">
                  <input
                    type="checkbox"
                    checked={showReportsLayer}
                    onChange={e => setShowReportsLayer(e.target.checked)}
                    className="w-4 h-4 accent-[#2D8A4E]"
                  />
                  <span>Complaint Reports ({mappableIssues.length})</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer text-[#252925]">
                  <input
                    type="checkbox"
                    checked={showBoundaryLayer}
                    onChange={e => setShowBoundaryLayer(e.target.checked)}
                    className="w-4 h-4 accent-[#2D8A4E]"
                  />
                  <span>Village Boundary (Simulated GeoJSON)</span>
                </label>
              </div>
            )}

            {isLoading || !mapReady ? (
              <div className="h-full flex items-center justify-center">
                <div className="w-8 h-8 border-2 border-[#163B2E] border-t-transparent rounded-full animate-spin" />
              </div>
            ) : (
              <MapErrorBoundary>
                <MapContainer center={mapCenter} zoom={14} style={{ height: '100%', width: '100%' }}>
                <TileLayer url={tileUrl} attribution={tileAttribution} />
                <ScaleControl position="bottomleft" metric imperial={false} />
                <MapController center={mapCenter} recenterSignal={recenterSignal} onZoomChange={setZoom} />

                {showBoundaryLayer && (
                  <GeoJSON
                    data={SIMULATED_VILLAGE_GEOJSON}
                    style={{
                      color: '#2D8A4E',
                      weight: 2.5,
                      fillColor: '#52C478',
                      fillOpacity: 0.12,
                      dashArray: '6 4',
                    }}
                  />
                )}

                {clusters.map(group => {
                  if (group.items.length === 1) {
                    const issue = group.items[0]
                    return (
                      <Marker
                        key={issue.id}
                        position={[issue.latitude!, issue.longitude!]}
                        icon={createCategoryIcon(issue.category, selected?.id === issue.id)}
                        eventHandlers={{ click: () => setSelected(issue) }}
                      >
                        <Popup>
                          <div className="font-inter text-xs space-y-1">
                            <p className="font-mono text-gray-400">{issue.id}</p>
                            <p className="font-bold text-[#163B2E]">{issue.title}</p>
                            <p className="capitalize text-gray-500">{issue.category} • {issue.status}</p>
                          </div>
                        </Popup>
                      </Marker>
                    )
                  }

                  return (
                    <Marker
                      key={group.id}
                      position={group.center}
                      icon={createClusterIcon(group.items.length)}
                      eventHandlers={{
                        click: () => setSelected(group.items[0]),
                      }}
                    >
                      <Popup>
                        <div className="font-inter text-xs space-y-1">
                          <p className="font-bold text-[#163B2E]">{group.items.length} Clustered Reports</p>
                          {group.items.slice(0, 3).map(it => (
                            <button
                              key={it.id}
                              type="button"
                              onClick={() => setSelected(it)}
                              className="block text-left text-[#2D8A4E] hover:underline"
                            >
                              • {it.id}: {it.title}
                            </button>
                          ))}
                        </div>
                      </Popup>
                    </Marker>
                  )
                })}
              </MapContainer>
              </MapErrorBoundary>
            )}
          </div>
        </div>

        {/* RIGHT COMPLAINT DETAILS PANEL (3/12) */}
        <div className="lg:col-span-3 bg-white rounded-2xl p-4 border border-gray-100 shadow-card flex flex-col justify-between space-y-3">
          {selected ? (
            <>
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-gray-100 pb-2.5">
                  <div className="flex items-center gap-2">
                    <Home size={15} className="text-[#2D8A4E]" />
                    <h2 className="font-manrope font-bold text-sm text-[#163B2E]">Issue Details</h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelected(null)}
                    className="p-1 rounded-lg text-gray-400 hover:bg-gray-100"
                    aria-label="Clear selection"
                  >
                    <X size={14} />
                  </button>
                </div>

                {selected.photo_url ? (
                  <img
                    src={selected.photo_url}
                    alt={selected.title}
                    className="w-full h-36 object-cover rounded-xl border border-gray-100"
                  />
                ) : (
                  <div className="w-full h-28 rounded-xl bg-[#EFF6EC] border border-[#CFE2C8] flex flex-col items-center justify-center text-[#2D8A4E] text-xs p-3 text-center">
                    <MapPin size={22} className="mb-1" />
                    <span className="font-semibold">{selected.village}</span>
                    <span className="text-[11px] text-gray-500">
                      {hasValidCoords(selected) ? `${selected.latitude!.toFixed(4)}, ${selected.longitude!.toFixed(4)}` : 'No GPS coordinates'}
                    </span>
                  </div>
                )}

                <div>
                  <p className="font-mono text-[11px] text-gray-400">{selected.id}</p>
                  <h3 className="font-manrope font-bold text-base text-[#163B2E] leading-snug mt-0.5">
                    {selected.title}
                  </h3>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold capitalize text-gray-600">
                    {CATEGORY_CONFIG[selected.category]?.label ?? selected.category}
                  </span>
                  <span className={cn('status-badge border text-[11px]', STATUS_COLORS[selected.status] || '')}>
                    {selected.status}
                  </span>
                </div>

                <div className="space-y-1.5 text-xs text-gray-600 pt-1">
                  <p className="flex items-center gap-2">
                    <MapPin size={13} className="text-gray-400 shrink-0" />
                    <span>{selected.village}{selected.ward ? `, ${selected.ward}` : ''}</span>
                  </p>
                  <p className="flex items-center gap-2">
                    <Calendar size={13} className="text-gray-400 shrink-0" />
                    <span>{formatDateTime(selected.created_at)}</span>
                  </p>
                  <p className="flex items-start gap-2">
                    <Info size={13} className="text-gray-400 shrink-0 mt-0.5" />
                    <span className="leading-relaxed">{selected.description || 'No description provided.'}</span>
                  </p>
                </div>

                <div className="flex items-center gap-2 pt-1 text-xs">
                  <Flag size={13} className="text-red-500" />
                  <span className="font-semibold text-gray-500">Priority:</span>
                  <span className={cn('status-badge border text-[11px]', PRIORITY_COLORS[selected.priority] || '')}>
                    {selected.priority}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => navigate('/issues')}
                className="w-full py-2.5 rounded-xl bg-[#163B2E] text-white text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-[#102D24] transition-colors"
              >
                View Full Report <ExternalLink size={13} />
              </button>
            </>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center py-12 text-gray-400 text-xs">
              <MapPin size={24} className="mb-2 text-gray-300" />
              <p>Select a marker on the map to inspect complaint details.</p>
            </div>
          )}
        </div>
      </div>

      {/* ── BOTTOM ROW: LEGEND + MAP INSIGHTS ── */}
      <div className="grid lg:grid-cols-12 gap-4">
        <div className="lg:col-span-6 bg-white rounded-2xl p-4 border border-gray-100 shadow-card">
          <p className="font-manrope font-bold text-sm text-[#163B2E] mb-3">
            Legend <span className="text-xs font-normal text-gray-500">(Issue Categories)</span>
          </p>
          <div className="grid grid-cols-4 sm:grid-cols-7 gap-2 text-center">
            {Object.entries(CATEGORY_CONFIG).map(([key, cfg]) => {
              const Icon = cfg.icon
              return (
                <div key={key} className="flex flex-col items-center gap-1">
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center text-white shadow-sm"
                    style={{ backgroundColor: cfg.color }}
                  >
                    <Icon size={14} />
                  </div>
                  <span className="text-[11px] font-medium text-gray-600">{cfg.label}</span>
                </div>
              )
            })}
            <div className="flex flex-col items-center gap-1">
              <div className="w-8 h-8 rounded-full bg-[#F2C14E] text-[#163B2E] font-extrabold text-xs flex items-center justify-center shadow-sm">
                8
              </div>
              <span className="text-[11px] font-medium text-gray-600">Cluster</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 rounded-2xl p-4 bg-[#EFF6EC] border border-[#CFE2C8] shadow-card space-y-2">
          <div className="flex items-center gap-2">
            <TrendingUp size={16} className="text-[#2D8A4E]" />
            <h2 className="font-manrope font-bold text-sm text-[#163B2E]">Map Insights</h2>
          </div>
          <ul className="space-y-1.5 text-xs text-[#252925]">
            {insights.map((txt, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <Check size={14} className="text-[#2D8A4E] shrink-0 mt-0.5" />
                <span>{txt}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}
