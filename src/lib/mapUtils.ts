import {
  Droplets, Route, Plus, GraduationCap, Sprout, Building2
} from 'lucide-react'
import type { Issue } from './database.types'

export interface CategoryMeta {
  label: string
  color: string
  icon: typeof Droplets
  svgPath: string
}

export const CATEGORY_CONFIG: Record<string, CategoryMeta> = {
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

export type DateRangeFilter = 'all' | '7d' | '30d' | '90d'

export interface MapFiltersState {
  village: string
  categories: string[]
  status: string
  priority: string
  dateRange: DateRangeFilter
}

export interface ClusterGroup {
  id: string
  center: [number, number]
  items: Issue[]
  categoryBreakdown: { category: string; label: string; color: string; count: number }[]
}

/**
 * Validates that an issue has finite numeric latitude and longitude
 * within valid WGS84 bounds. Never treats (0, 0) or nullish values as valid
 * unless explicitly non-null finite numbers within [-90..90, -180..180].
 */
export function hasValidCoords(issue: Pick<Issue, 'latitude' | 'longitude'>): boolean {
  return (
    typeof issue.latitude === 'number' &&
    Number.isFinite(issue.latitude) &&
    issue.latitude >= -90 &&
    issue.latitude <= 90 &&
    typeof issue.longitude === 'number' &&
    Number.isFinite(issue.longitude) &&
    issue.longitude >= -180 &&
    issue.longitude <= 180 &&
    !(issue.latitude === 0 && issue.longitude === 0)
  )
}

/**
 * Applies all map filters simultaneously (AND semantics).
 */
export function filterMapIssues(
  issues: Issue[],
  filters: MapFiltersState,
  nowMs: number = Date.now()
): Issue[] {
  const targetVillage = filters.village.trim().toLowerCase()
  return issues.filter(issue => {
    if (filters.village !== 'all' && (issue.village ?? '').trim().toLowerCase() !== targetVillage) return false
    if (filters.categories.length > 0 && !filters.categories.includes(issue.category)) return false
    if (filters.status !== 'all' && issue.status !== filters.status) return false
    if (filters.priority !== 'all' && issue.priority !== filters.priority) return false
    if (filters.dateRange !== 'all') {
      const days = filters.dateRange === '7d' ? 7 : filters.dateRange === '30d' ? 30 : 90
      const created = new Date(issue.created_at).getTime()
      if (!Number.isFinite(created) || nowMs - created > days * 86400000) return false
    }
    return true
  })
}

export interface GeocodedPlace {
  lat: number
  lng: number
  bounds?: [[number, number], [number, number]]
  displayName: string
}

export interface PlottedIssue extends Issue {
  isApproximateLocation?: boolean
}

/**
 * Deterministic small radial offset (~80m-280m) so multiple GPS-less issues
 * in the same village don't overlap on the exact same pixel.
 */
export function getDeterministicVillageOffset(id: string): [number, number] {
  let hash = 0
  for (let i = 0; i < id.length; i++) {
    hash = (hash * 31 + id.charCodeAt(i)) | 0
  }
  const angle = ((Math.abs(hash) % 360) * Math.PI) / 180
  const radiusDeg = 0.001 + ((Math.abs(hash >> 4) % 15) * 0.00015)
  return [Math.sin(angle) * radiusDeg, Math.cos(angle) * radiusDeg]
}

const geocodeCache = new Map<string, GeocodedPlace | null>()
let nominatimQueue: Promise<void> = Promise.resolve()
let lastNominatimRequestAt = 0

/**
 * Computes approximate great-circle distance in kilometers between two lat/lng points.
 */
export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371
  const dLat = ((lat2 - lat1) * Math.PI) / 180
  const dLon = ((lon2 - lon1) * Math.PI) / 180
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2)
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

async function queryNominatim(query: string): Promise<GeocodedPlace | null> {
  const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=in&q=${encodeURIComponent(query)}`
  const request = nominatimQueue.then(async () => {
    const waitMs = Math.max(0, 1000 - (Date.now() - lastNominatimRequestAt))
    if (waitMs > 0) {
      await new Promise(resolve => setTimeout(resolve, waitMs))
    }
    lastNominatimRequestAt = Date.now()
    return fetch(url, { headers: { Accept: 'application/json' } })
  })
  nominatimQueue = request.then(() => undefined, () => undefined)

  const res = await request
  if (!res.ok) return null
  const data = (await res.json()) as Array<{
    lat: string
    lon: string
    display_name: string
    boundingbox?: [string, string, string, string]
  }>
  if (!Array.isArray(data) || data.length === 0) return null
  const hit = data[0]
  const lat = Number(hit.lat)
  const lng = Number(hit.lon)
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null
  let bounds: [[number, number], [number, number]] | undefined
  if (Array.isArray(hit.boundingbox) && hit.boundingbox.length === 4) {
    const [s, n, w, e] = hit.boundingbox.map(Number)
    if ([s, n, w, e].every(Number.isFinite)) {
      bounds = [
        [s, w],
        [n, e],
      ]
    }
  }
  return { lat, lng, bounds, displayName: hit.display_name }
}

/**
 * Resolves a village + optional district to real-world coordinates via OpenStreetMap Nominatim,
 * falling back to the district if the hamlet name isn't indexed. Caches results in memory & sessionStorage.
 */
export async function geocodeVillageLocation(
  village: string,
  district?: string
): Promise<GeocodedPlace | null> {
  const v = village.trim()
  const d = (district ?? '').trim()
  if (!v && !d) return null

  const cacheKey = `${v.toLowerCase()}|${d.toLowerCase()}`
  if (geocodeCache.has(cacheKey)) {
    const cached = geocodeCache.get(cacheKey)
    if (cached) return cached
  }

  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      const raw = window.sessionStorage.getItem(`vp_geo_${cacheKey}`)
      if (raw) {
        const parsed = JSON.parse(raw) as GeocodedPlace | null
        if (parsed && Number.isFinite(parsed.lat) && Number.isFinite(parsed.lng)) {
          geocodeCache.set(cacheKey, parsed)
          return parsed
        }
      }
    }
  } catch {
    // ignore storage errors
  }

  const candidates: string[] = []
  if (v && d) candidates.push(`${v}, ${d}, India`)
  if (v) candidates.push(`${v}, India`)
  if (d && d.toLowerCase() !== v.toLowerCase()) candidates.push(`${d}, India`)

  let result: GeocodedPlace | null = null
  for (const q of candidates) {
    try {
      result = await queryNominatim(q)
      if (result) break
    } catch {
      // try next fallback query
    }
  }

  if (result) {
    geocodeCache.set(cacheKey, result)
    try {
      if (typeof window !== 'undefined' && window.sessionStorage) {
        window.sessionStorage.setItem(`vp_geo_${cacheKey}`, JSON.stringify(result))
      }
    } catch {
      // ignore storage errors
    }
  }
  return result
}

/**
 * Groups mappable issues into spatial clusters based on current map zoom level.
 * At zoom >= 16, only identical/near-identical coordinates cluster.
 */
export function clusterIssues(items: Issue[], zoom: number): ClusterGroup[] {
  const cellSize =
    zoom >= 17 ? 0.00003
    : zoom >= 16 ? 0.00008
    : zoom >= 15 ? 0.0005
    : zoom >= 14 ? 0.0025
    : zoom >= 12 ? 0.008
    : 0.025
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

    const catCounts: Record<string, number> = {}
    group.forEach(i => {
      catCounts[i.category] = (catCounts[i.category] || 0) + 1
    })
    const categoryBreakdown = Object.entries(catCounts)
      .sort((a, b) => b[1] - a[1])
      .map(([category, count]) => {
        const cfg = CATEGORY_CONFIG[category] ?? CATEGORY_CONFIG.infrastructure
        return { category, label: cfg.label, color: cfg.color, count }
      })

    result.push({
      id: key,
      center: [avgLat, avgLng],
      items: group,
      categoryBreakdown,
    })
  })
  return result
}

/**
 * Derives human-readable Map Insights strictly from the filtered dataset.
 */
export function computeMapInsights(filtered: Issue[], mappableCount: number): string[] {
  if (filtered.length === 0) {
    return ['No complaints match the current filter selection.']
  }

  const catCounts: Record<string, number> = {}
  const villageCounts: Record<string, number> = {}
  let openCount = 0
  let highPriorityCount = 0

  filtered.forEach(i => {
    catCounts[i.category] = (catCounts[i.category] || 0) + 1
    if (i.village) villageCounts[i.village] = (villageCounts[i.village] || 0) + 1
    if (i.status !== 'Resolved') openCount += 1
    if (i.priority === 'High') highPriorityCount += 1
  })

  const topCat = Object.entries(catCounts).sort((a, b) => b[1] - a[1])[0]
  const topVillage = Object.entries(villageCounts).sort((a, b) => b[1] - a[1])[0]
  const unplottedCount = Math.max(0, filtered.length - mappableCount)

  const list: string[] = []
  if (topCat) {
    const label = CATEGORY_CONFIG[topCat[0]]?.label ?? topCat[0]
    list.push(`Most reported category: ${label} (${topCat[1]} of ${filtered.length} report${filtered.length === 1 ? '' : 's'}).`)
  }
  if (topVillage) {
    list.push(`Highest concentration: ${topVillage[0]} (${topVillage[1]} report${topVillage[1] === 1 ? '' : 's'}, ${openCount} open, ${highPriorityCount} high priority).`)
  } else {
    list.push(`${openCount} open report${openCount === 1 ? '' : 's'}, ${highPriorityCount} high priority.`)
  }

  if (unplottedCount > 0) {
    list.push(`${mappableCount} of ${filtered.length} plotted on map (${unplottedCount} missing GPS coordinates).`)
  } else {
    list.push(`All ${mappableCount} matching report${mappableCount === 1 ? '' : 's'} include valid GPS coordinates.`)
  }

  return list
}
