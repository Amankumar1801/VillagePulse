import { useState, useEffect, useMemo, useRef, Component, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  MapContainer, TileLayer, Marker, Popup, Tooltip, Circle, ScaleControl, useMap, useMapEvents
} from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import {
  MapPin, Filter, RotateCcw, Layers, Maximize2, Minimize2, Crosshair,
  AlertTriangle, RefreshCw, CheckCircle2, Home, Calendar, Flag, ExternalLink, X,
  TrendingUp, Check, Info, SlidersHorizontal
} from 'lucide-react'
import { useIssues, useRealtimeIssues, useAllVillages } from '../lib/queries'
import type { Issue } from '../lib/database.types'
import { STATUS_COLORS, PRIORITY_COLORS } from '../lib/rdi'
import { cn, formatDateTime } from '../lib/utils'
import {
  CATEGORY_CONFIG,
  hasValidCoords,
  filterMapIssues,
  clusterIssues,
  computeMapInsights,
  geocodeVillageLocation,
  haversineKm,
  getDeterministicVillageOffset,
  type ClusterGroup,
  type DateRangeFilter,
  type GeocodedPlace,
  type PlottedIssue,
} from '../lib/mapUtils'

const INDIA_CENTER: [number, number] = [22.9734, 78.6569]

const PRIORITY_DOT_COLOR: Record<string, string> = {
  High: '#EF4444',
  Medium: '#F59E0B',
  Low: '#64748B',
}

function createCategoryIcon(category: string, isSelected: boolean, priority: string) {
  const cfg = CATEGORY_CONFIG[category] ?? CATEGORY_CONFIG.infrastructure
  const priColor = PRIORITY_DOT_COLOR[priority] ?? '#64748B'
  const strokeColor = isSelected ? '#F2C14E' : '#ffffff'
  const strokeWidth = isSelected ? '2.6' : '2'
  const scaleStyle = isSelected ? 'transform:scale(1.16);' : ''
  const pulseBadge = isSelected
    ? `<span class="vp-marker-pulse" style="position:absolute;top:1px;left:3px;width:28px;height:28px;border-radius:50%;pointer-events:none;"></span>`
    : ''

  return L.divIcon({
    html: `<div class="vp-map-pin" style="position:relative;width:34px;height:42px;${scaleStyle}">
      ${pulseBadge}
      <svg width="34" height="42" viewBox="0 0 34 42" fill="none" xmlns="http://www.w3.org/2000/svg" style="display:block;filter:drop-shadow(0 3px 5px rgba(0,0,0,0.32));">
        <path d="M17 2C9.82 2 4 7.82 4 15c0 9.45 13 24 13 24s13-14.55 13-24c0-7.18-5.82-13-13-13z" fill="${cfg.color}" stroke="${strokeColor}" stroke-width="${strokeWidth}"/>
      </svg>
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" style="position:absolute;top:8px;left:10px;pointer-events:none;">
        ${cfg.svgPath}
      </svg>
      <span title="${priority} Priority" style="position:absolute;top:1px;right:2px;width:10px;height:10px;border-radius:50%;background:${priColor};border:1.8px solid #ffffff;box-shadow:0 1px 2px rgba(0,0,0,0.3);"></span>
    </div>`,
    className: '',
    iconSize: [34, 42],
    iconAnchor: [17, 42],
    popupAnchor: [0, -38],
    tooltipAnchor: [0, -36],
  })
}

function createClusterIcon(count: number, categoryCount: number) {
  const ring = categoryCount > 1
    ? 'box-shadow:0 0 0 2px #163B2E, 0 3px 10px rgba(0,0,0,0.32);'
    : 'box-shadow:0 3px 10px rgba(0,0,0,0.3);'
  return L.divIcon({
    html: `<div class="vp-cluster-badge" style="background:#F2C14E;color:#163B2E;width:38px;height:38px;border-radius:50%;border:3px solid #ffffff;${ring}display:flex;align-items:center;justify-content:center;font-weight:800;font-size:13px;font-family:Manrope,sans-serif;">${count}</div>`,
    className: '',
    iconSize: [38, 38],
    iconAnchor: [19, 19],
  })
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

function focusMapOnIssues(
  map: L.Map,
  issues: Issue[],
  villageGeo: GeocodedPlace | null,
  isSpecificVillage: boolean
) {
  map.stop()

  if (isSpecificVillage && villageGeo) {
    const nearbyIssues = issues.filter(
      i => hasValidCoords(i) && haversineKm(villageGeo.lat, villageGeo.lng, i.latitude!, i.longitude!) <= 150
    )
    if (nearbyIssues.length === 1) {
      map.flyTo([nearbyIssues[0].latitude!, nearbyIssues[0].longitude!], 15, { duration: 0.65 })
      return
    }
    if (nearbyIssues.length > 1) {
      const bounds = L.latLngBounds(nearbyIssues.map(i => [i.latitude!, i.longitude!] as [number, number]))
      if (bounds.getNorthEast().equals(bounds.getSouthWest())) {
        map.flyTo(bounds.getCenter(), 15, { duration: 0.65 })
      } else {
        map.flyToBounds(bounds, { padding: [52, 52], maxZoom: 16, duration: 0.65 })
      }
      return
    }
    if (villageGeo.bounds) {
      map.flyToBounds(villageGeo.bounds, { padding: [40, 40], maxZoom: 14, duration: 0.65 })
    } else {
      map.flyTo([villageGeo.lat, villageGeo.lng], 13, { duration: 0.65 })
    }
    return
  }

  if (issues.length === 0) {
    if (!isSpecificVillage) {
      map.flyTo(INDIA_CENTER, 5, { duration: 0.65 })
    }
    return
  }
  if (issues.length === 1) {
    map.flyTo([issues[0].latitude!, issues[0].longitude!], 15, { duration: 0.65 })
    return
  }
  const bounds = L.latLngBounds(issues.map(i => [i.latitude!, i.longitude!] as [number, number]))
  if (bounds.getNorthEast().equals(bounds.getSouthWest())) {
    map.flyTo(bounds.getCenter(), 15, { duration: 0.65 })
  } else {
    map.flyToBounds(bounds, { padding: [52, 52], maxZoom: 16, duration: 0.65 })
  }
}

function MapController({
  mappableIssues,
  villageGeo,
  isSpecificVillage,
  isVillageGeoPending,
  filterKey,
  recenterSignal,
  fullscreen,
  clusterZoomRequest,
  containerRef,
  onZoomChange,
}: {
  mappableIssues: Issue[]
  villageGeo: GeocodedPlace | null
  isSpecificVillage: boolean
  isVillageGeoPending: boolean
  filterKey: string
  recenterSignal: number
  fullscreen: boolean
  clusterZoomRequest: { id: number; items: Issue[] } | null
  containerRef: React.RefObject<HTMLDivElement | null>
  onZoomChange: (z: number) => void
}) {
  const map = useMap()
  const lastFocusSignatureRef = useRef<string | null>(null)
  const hasInitialDataFocusRef = useRef(false)

  useMapEvents({
    zoomend: () => onZoomChange(map.getZoom()),
  })

  const geoSignature = villageGeo ? `${villageGeo.lat.toFixed(4)},${villageGeo.lng.toFixed(4)}` : 'none'
  const focusSignature = `${filterKey}#${geoSignature}`

  // Auto-focus when filters change, village geocode resolves, or initial mappable data arrives
  useEffect(() => {
    if (isVillageGeoPending) return

    const signatureChanged =
      lastFocusSignatureRef.current !== null && lastFocusSignatureRef.current !== focusSignature
    const initialDataArrived = !hasInitialDataFocusRef.current && mappableIssues.length > 0

    if (signatureChanged || initialDataArrived) {
      focusMapOnIssues(map, mappableIssues, villageGeo, isSpecificVillage)
      if (mappableIssues.length > 0) {
        hasInitialDataFocusRef.current = true
      }
      lastFocusSignatureRef.current = focusSignature
    } else if (lastFocusSignatureRef.current === null) {
      lastFocusSignatureRef.current = focusSignature
    }
  }, [focusSignature, isVillageGeoPending, mappableIssues, villageGeo, isSpecificVillage, map])

  // Manual recenter button
  useEffect(() => {
    if (recenterSignal > 0) {
      focusMapOnIssues(map, mappableIssues, villageGeo, isSpecificVillage)
    }
  }, [recenterSignal, mappableIssues, villageGeo, isSpecificVillage, map])

  // Zoom into clicked cluster
  useEffect(() => {
    if (!clusterZoomRequest || clusterZoomRequest.items.length === 0) return
    const pts = clusterZoomRequest.items
      .filter(hasValidCoords)
      .map(i => [i.latitude!, i.longitude!] as [number, number])
    if (pts.length === 0) return
    const bounds = L.latLngBounds(pts)
    if (bounds.getNorthEast().equals(bounds.getSouthWest())) {
      map.flyTo(bounds.getCenter(), Math.min(18, Math.max(16, map.getZoom() + 2)), { duration: 0.5 })
    } else {
      map.flyToBounds(bounds, { padding: [60, 60], maxZoom: 17, duration: 0.5 })
    }
  }, [clusterZoomRequest, map])

  // Keep Leaflet container size synced on fullscreen toggle or container resize
  useEffect(() => {
    const timer = window.setTimeout(() => map.invalidateSize({ animate: false }), 120)
    return () => window.clearTimeout(timer)
  }, [fullscreen, map])

  useEffect(() => {
    const el = containerRef.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(() => {
      map.invalidateSize({ animate: false })
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [containerRef, map])

  return null
}

export default function CommunityMap() {
  const navigate = useNavigate()
  const { data: allIssues = [], isLoading, error } = useIssues()
  const { data: allVillages = [] } = useAllVillages()
  useRealtimeIssues()

  // Filters
  const [villageFilter, setVillageFilter] = useState('all')
  const [selectedCategories, setSelectedCategories] = useState<string[]>([])
  const [statusFilter, setStatusFilter] = useState('all')
  const [priorityFilter, setPriorityFilter] = useState('all')
  const [dateRange, setDateRange] = useState<DateRangeFilter>('all')
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false)

  // Map state
  const [baseLayer, setBaseLayer] = useState<'map' | 'satellite'>('map')
  const [showReportsLayer, setShowReportsLayer] = useState(true)
  const [showBoundaryLayer, setShowBoundaryLayer] = useState(true)
  const [layersOpen, setLayersOpen] = useState(false)
  const [fullscreen, setFullscreen] = useState(false)
  const [zoom, setZoom] = useState(5)
  const [recenterSignal, setRecenterSignal] = useState(0)
  const [clusterZoomRequest, setClusterZoomRequest] = useState<{ id: number; items: Issue[] } | null>(null)
  const [selected, setSelected] = useState<Issue | null>(null)
  const [mapReady, setMapReady] = useState(false)
  const mapContainerRef = useRef<HTMLDivElement | null>(null)
  const hasAutoSelectedRef = useRef(false)

  useEffect(() => {
    setMapReady(true)
  }, [])

  // Merge registered villages (from surveys) and villages mentioned in issues, with their registered districts
  const villageDistrictMap = useMemo(() => {
    const map: Record<string, string> = {}
    allVillages.forEach(v => {
      const name = v.village_name?.trim()
      if (name && v.district) map[name] = v.district.trim()
    })
    allIssues.forEach(i => {
      const name = i.village?.trim()
      if (name && i.district && !map[name]) map[name] = i.district.trim()
    })
    return map
  }, [allVillages, allIssues])

  const villagesList = useMemo(() => {
    const byLower = new Map<string, string>()
    allVillages.forEach(v => {
      const name = v.village_name?.trim()
      if (name && !byLower.has(name.toLowerCase())) byLower.set(name.toLowerCase(), name)
    })
    allIssues.forEach(i => {
      const name = i.village?.trim()
      if (name && !byLower.has(name.toLowerCase())) byLower.set(name.toLowerCase(), name)
    })
    return Array.from(byLower.values()).sort((a, b) => a.localeCompare(b))
  }, [allVillages, allIssues])

  const [villageGeoMap, setVillageGeoMap] = useState<Record<string, GeocodedPlace | null>>({})
  const geoFetchedRef = useRef<Set<string>>(new Set())

  // Geocode selected village immediately, then any other villages with GPS-less issues (throttled for Nominatim)
  useEffect(() => {
    let cancelled = false
    const orderedTargets: string[] = []
    const seen = new Set<string>()
    const addTarget = (name: string) => {
      const trimmed = name.trim()
      if (!trimmed || seen.has(trimmed) || geoFetchedRef.current.has(trimmed)) return
      seen.add(trimmed)
      orderedTargets.push(trimmed)
    }

    if (villageFilter !== 'all') addTarget(villageFilter)
    allIssues.forEach(i => {
      if (i.village && !hasValidCoords(i)) addTarget(i.village)
    })

    if (orderedTargets.length === 0) return

    ;(async () => {
      for (const v of orderedTargets) {
        if (cancelled) break
        if (geoFetchedRef.current.has(v)) continue
        geoFetchedRef.current.add(v)
        const district = villageDistrictMap[v]
        const res = await geocodeVillageLocation(v, district)
        if (!res) {
          geoFetchedRef.current.delete(v)
        }
        if (!cancelled) {
          setVillageGeoMap(prev => ({ ...prev, [v]: res }))
        }
      }
    })()

    return () => {
      cancelled = true
    }
  }, [villageFilter, allIssues, villageDistrictMap])

  const isVillageGeoPending =
    villageFilter !== 'all' && !(villageFilter.trim() in villageGeoMap)

  const villageGeo = useMemo(
    () => (villageFilter === 'all' ? null : (villageGeoMap[villageFilter.trim()] ?? null)),
    [villageFilter, villageGeoMap]
  )

  const filtered = useMemo(
    () =>
      filterMapIssues(allIssues, {
        village: villageFilter,
        categories: selectedCategories,
        status: statusFilter,
        priority: priorityFilter,
        dateRange,
      }),
    [allIssues, villageFilter, selectedCategories, statusFilter, priorityFilter, dateRange]
  )

  const mappableIssues = useMemo<PlottedIssue[]>(() => {
    const out: PlottedIssue[] = []
    filtered.forEach(issue => {
      if (hasValidCoords(issue)) {
        out.push({ ...issue, isApproximateLocation: false })
        return
      }
      const key = issue.village?.trim() ?? ''
      const geo = key ? villageGeoMap[key] : null
      if (geo) {
        const [dLat, dLng] = getDeterministicVillageOffset(issue.id)
        out.push({
          ...issue,
          latitude: geo.lat + dLat,
          longitude: geo.lng + dLng,
          isApproximateLocation: true,
        })
      }
    })
    return out
  }, [filtered, villageGeoMap])

  const clusters = useMemo<ClusterGroup[]>(
    () => (showReportsLayer ? clusterIssues(mappableIssues, zoom) : []),
    [mappableIssues, zoom, showReportsLayer]
  )

  const filterKey = useMemo(
    () => `${villageFilter}|${[...selectedCategories].sort().join(',')}|${statusFilter}|${priorityFilter}|${dateRange}`,
    [villageFilter, selectedCategories, statusFilter, priorityFilter, dateRange]
  )

  const lastSelectedFilterKeyRef = useRef<string>(filterKey)

  // Auto-select first matching issue on initial load or whenever filters change; allow X button to close cleanly
  useEffect(() => {
    const filterChanged = lastSelectedFilterKeyRef.current !== filterKey
    if (filterChanged) {
      lastSelectedFilterKeyRef.current = filterKey
      setSelected(filtered[0] ?? null)
      hasAutoSelectedRef.current = filtered.length > 0
      return
    }
    if (!hasAutoSelectedRef.current && filtered.length > 0) {
      setSelected(filtered[0])
      hasAutoSelectedRef.current = true
      return
    }
    if (selected && !filtered.some(i => i.id === selected.id)) {
      setSelected(filtered[0] ?? null)
    }
  }, [filtered, selected, filterKey])

  const initialMapCenter = useMemo<[number, number]>(() => {
    if (villageGeo) return [villageGeo.lat, villageGeo.lng]
    if (mappableIssues.length > 0) {
      return [mappableIssues[0].latitude!, mappableIssues[0].longitude!]
    }
    return INDIA_CENTER
  }, [villageGeo, mappableIssues])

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

  // Dynamic Map Insights derived strictly from filtered data + village geocode check
  const insights = useMemo(() => {
    const exactGpsCount = filtered.filter(hasValidCoords).length
    const base = computeMapInsights(filtered, exactGpsCount)
    const approxCount = mappableIssues.filter(i => i.isApproximateLocation).length
    const list = [...base]
    if (approxCount > 0) {
      list.push(
        `${approxCount} report(s) without exact GPS are placed at their geocoded village center.`
      )
    }
    if (villageFilter !== 'all' && villageGeo) {
      const farCount = mappableIssues.filter(
        i => !i.isApproximateLocation && haversineKm(villageGeo.lat, villageGeo.lng, i.latitude!, i.longitude!) > 150
      ).length
      if (farCount > 0) {
        list.push(
          `${farCount} report(s) have device/IP GPS >150 km from ${villageFilter}${villageDistrictMap[villageFilter] ? ` (${villageDistrictMap[villageFilter]})` : ''}; map focused on registered village location.`
        )
      }
    }
    return list
  }, [filtered, mappableIssues, villageFilter, villageGeo, villageDistrictMap])

  const tileUrl =
    baseLayer === 'satellite'
      ? 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
      : (import.meta.env.VITE_MAP_TILE_URL || 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png')

  const tileAttribution =
    baseLayer === 'satellite'
      ? '&copy; Esri, Maxar, Earthstar Geographics'
      : '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'

  const hasActiveFilters =
    villageFilter !== 'all' ||
    selectedCategories.length > 0 ||
    statusFilter !== 'all' ||
    priorityFilter !== 'all' ||
    dateRange !== 'all'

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
              aria-label="Select Village"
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
              aria-label="Status"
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
              aria-label="Priority"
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
                aria-label="Date Range"
                value={dateRange}
                onChange={e => setDateRange(e.target.value as DateRangeFilter)}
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
          <div
            ref={mapContainerRef}
            className="relative rounded-2xl overflow-hidden border border-gray-200 shadow-card h-[440px] lg:h-[510px] bg-[#EFECE4]"
          >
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
                title="Fit filtered issues"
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
                  <span>Selected Village Area</span>
                </label>
              </div>
            )}

            {/* Empty / No-GPS Overlay when no mappable markers match */}
            {!isLoading && mapReady && mappableIssues.length === 0 && (
              <div className="pointer-events-none absolute inset-0 z-[390] flex items-center justify-center p-4">
                <div className="pointer-events-auto max-w-xs rounded-2xl bg-white/95 backdrop-blur-sm border border-gray-200 shadow-md px-4 py-3 text-center space-y-1.5">
                  <MapPin size={20} className="mx-auto text-[#C88C45]" />
                  <p className="font-manrope font-bold text-xs text-[#163B2E]">
                    {filtered.length === 0
                      ? 'No matching reports found'
                      : `${filtered.length} report(s) without GPS coordinates`}
                  </p>
                  <p className="text-[11px] text-gray-500">
                    {filtered.length === 0
                      ? 'Try adjusting or resetting your active filters.'
                      : 'Reports without stored latitude/longitude are excluded from map pins.'}
                  </p>
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2D8A4E] hover:underline pt-0.5"
                    >
                      <RotateCcw size={11} /> Reset filters
                    </button>
                  )}
                </div>
              </div>
            )}

            {isLoading || !mapReady ? (
              <div className="h-full flex items-center justify-center">
                <div className="w-8 h-8 border-2 border-[#163B2E] border-t-transparent rounded-full animate-spin" />
              </div>
            ) : (
              <MapErrorBoundary>
                <MapContainer
                  center={initialMapCenter}
                  zoom={mappableIssues.length > 0 ? 13 : 5}
                  minZoom={3}
                  maxZoom={18}
                  style={{ height: '100%', width: '100%' }}
                >
                  <TileLayer url={tileUrl} attribution={tileAttribution} />
                  <ScaleControl position="bottomleft" metric imperial={false} />
                  <MapController
                    mappableIssues={mappableIssues}
                    villageGeo={villageGeo}
                    isSpecificVillage={villageFilter !== 'all'}
                    isVillageGeoPending={isVillageGeoPending}
                    filterKey={filterKey}
                    recenterSignal={recenterSignal}
                    fullscreen={fullscreen}
                    clusterZoomRequest={clusterZoomRequest}
                    containerRef={mapContainerRef}
                    onZoomChange={setZoom}
                  />

                  {showBoundaryLayer && villageFilter !== 'all' && villageGeo && (
                    <Circle
                      center={[villageGeo.lat, villageGeo.lng]}
                      radius={1800}
                      pathOptions={{
                        color: '#2D8A4E',
                        weight: 2,
                        fillColor: '#52C478',
                        fillOpacity: 0.1,
                        dashArray: '6 4',
                      }}
                    />
                  )}

                  {clusters.map(group => {
                    if (group.items.length === 1) {
                      const issue = group.items[0] as PlottedIssue
                      const catCfg = CATEGORY_CONFIG[issue.category] ?? CATEGORY_CONFIG.infrastructure
                      return (
                        <Marker
                          key={issue.id}
                          position={[issue.latitude!, issue.longitude!]}
                          icon={createCategoryIcon(issue.category, selected?.id === issue.id, issue.priority)}
                          eventHandlers={{ click: () => setSelected(issue) }}
                        >
                          <Tooltip direction="top" offset={[0, -40]} opacity={0.96}>
                            <div className="font-inter text-[11px] leading-snug">
                              <p className="font-bold text-[#163B2E]">{catCfg.label}: {issue.title}</p>
                              <p className="text-gray-500">
                                {issue.village}{issue.ward ? `, ${issue.ward}` : ''} • {issue.status} • {issue.priority}
                              </p>
                              {issue.isApproximateLocation && (
                                <p className="text-[10px] text-[#C88C45]">Approx. village location</p>
                              )}
                            </div>
                          </Tooltip>
                          <Popup>
                            <div className="font-inter text-xs space-y-1">
                              <p className="font-mono text-gray-400">{issue.id}</p>
                              <p className="font-bold text-[#163B2E]">{issue.title}</p>
                              <p className="text-gray-600">{catCfg.label} • {issue.status} • {issue.priority} Priority</p>
                              <p className="text-[11px] text-gray-500">{issue.village}{issue.ward ? `, ${issue.ward}` : ''}</p>
                              {issue.isApproximateLocation && (
                                <p className="text-[10px] text-[#C88C45]">Placed at geocoded village center (no exact GPS)</p>
                              )}
                            </div>
                          </Popup>
                        </Marker>
                      )
                    }

                    return (
                      <Marker
                        key={group.id}
                        position={group.center}
                        icon={createClusterIcon(group.items.length, group.categoryBreakdown.length)}
                        eventHandlers={{
                          click: () => {
                            setClusterZoomRequest({ id: Date.now(), items: group.items })
                            setSelected(group.items[0])
                          },
                        }}
                      >
                        <Tooltip direction="top" offset={[0, -20]} opacity={0.96}>
                          <div className="font-inter text-[11px]">
                            <p className="font-bold text-[#163B2E]">{group.items.length} Clustered Reports</p>
                            <p className="text-gray-500">Click to zoom in &amp; inspect</p>
                          </div>
                        </Tooltip>
                        <Popup>
                          <div className="font-inter text-xs space-y-1.5 min-w-[190px]">
                            <p className="font-bold text-[#163B2E]">{group.items.length} Clustered Reports</p>
                            <div className="flex flex-wrap gap-1">
                              {group.categoryBreakdown.map(cb => (
                                <span
                                  key={cb.category}
                                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-semibold text-white"
                                  style={{ backgroundColor: cb.color }}
                                >
                                  {cb.label}: {cb.count}
                                </span>
                              ))}
                            </div>
                            <div className="space-y-1 pt-0.5 border-t border-gray-100">
                              {group.items.slice(0, 4).map(it => (
                                <button
                                  key={it.id}
                                  type="button"
                                  onClick={() => setSelected(it)}
                                  className="block w-full text-left text-[#2D8A4E] hover:underline truncate"
                                >
                                  • {it.title}
                                </button>
                              ))}
                              {group.items.length > 4 && (
                                <p className="text-[10px] text-gray-400">+{group.items.length - 4} more</p>
                              )}
                            </div>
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
                  <span
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#163B2E]"
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: (CATEGORY_CONFIG[selected.category] ?? CATEGORY_CONFIG.infrastructure).color }}
                    />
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
                onClick={() => navigate('/issues', { state: { selectedIssueId: selected.id } })}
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
          <div className="flex items-center justify-between mb-3">
            <p className="font-manrope font-bold text-sm text-[#163B2E]">
              Legend <span className="text-xs font-normal text-gray-500">(Click category to filter)</span>
            </p>
            {selectedCategories.length > 0 && (
              <button
                type="button"
                onClick={() => setSelectedCategories([])}
                className="text-[11px] font-semibold text-[#2D8A4E] hover:underline"
              >
                Show all
              </button>
            )}
          </div>
          <div className="grid grid-cols-4 sm:grid-cols-7 gap-2 text-center">
            {Object.entries(CATEGORY_CONFIG).map(([key, cfg]) => {
              const Icon = cfg.icon
              const filteredCount = filtered.filter(i => i.category === key).length
              const isActive = selectedCategories.length === 0 || selectedCategories.includes(key)
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => toggleCategory(key)}
                  className={cn(
                    'flex flex-col items-center gap-1 rounded-xl p-1 transition-opacity hover:bg-gray-50',
                    !isActive && 'opacity-40'
                  )}
                  title={`Filter by ${cfg.label}`}
                >
                  <div
                    className={cn(
                      'w-8 h-8 rounded-full flex items-center justify-center text-white shadow-sm',
                      selectedCategories.includes(key) && 'ring-2 ring-offset-1 ring-[#163B2E]'
                    )}
                    style={{ backgroundColor: cfg.color }}
                  >
                    <Icon size={14} />
                  </div>
                  <span className="text-[11px] font-medium text-gray-600 leading-tight">
                    {cfg.label} ({filteredCount})
                  </span>
                </button>
              )
            })}
            <div className="flex flex-col items-center gap-1 p-1">
              <div className="w-8 h-8 rounded-full bg-[#F2C14E] text-[#163B2E] font-extrabold text-xs flex items-center justify-center shadow-sm">
                {clusters.filter(c => c.items.length > 1).length || 0}
              </div>
              <span className="text-[11px] font-medium text-gray-600 leading-tight">Clusters</span>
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
