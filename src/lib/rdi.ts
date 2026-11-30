import type { SurveyMetrics } from './database.types'

// ─── RDI Calculation ──────────────────────────────────────────────────────────

/**
 * Compute sector score from raw inputs: (numerator / denominator) × 100
 * Returns null if denominator ≤ 0
 */
export function computeScore(numerator: number, denominator: number): number | null {
  const n = Number(numerator)
  const d = Number(denominator)
  if (!Number.isFinite(n) || !Number.isFinite(d)) return null
  if (d <= 0 || n < 0 || n > d) return null
  return Math.round((n / d) * 10000) / 100
}

export type WeightMap = { [key: string]: number }

export const DEFAULT_WEIGHTS: WeightMap = {
  water: 1 / 6,
  roads: 1 / 6,
  healthcare: 1 / 6,
  sanitation: 1 / 6,
  education: 1 / 6,
  infrastructure: 1 / 6,
}

export const PROTOTYPE_WEIGHTS: WeightMap = {
  water: 0.20,
  roads: 0.15,
  healthcare: 0.15,
  education: 0.15,
  sanitation: 0.15,
  infrastructure: 0.20,
}

export const SECTORS = ['water', 'roads', 'healthcare', 'sanitation', 'education', 'infrastructure'] as const
export type SectorKey = typeof SECTORS[number]

export interface ComputedRDI {
  rdi: number
  completeness: number    // 0–100 %
  isComplete: boolean
  sectorScores: { [key: string]: number | null }
  recordedCount: number   // how many sectors have valid data
}

/**
 * Compute equal-weight RDI from survey metrics.
 * Blank sectors are excluded from average (not treated as 0).
 */
export function computeRDI(metrics?: SurveyMetrics | string | null, weights?: WeightMap): ComputedRDI {
  let safeMetrics: SurveyMetrics = {}
  if (typeof metrics === 'string') {
    try {
      safeMetrics = (JSON.parse(metrics) as SurveyMetrics) ?? {}
    } catch {
      safeMetrics = {}
    }
  } else if (metrics && typeof metrics === 'object') {
    safeMetrics = metrics
  }
  const w = weights || DEFAULT_WEIGHTS
  const sectorScores: { [key: string]: number | null } = {}
  let totalWeightUsed = 0
  let weightedSum = 0
  let recorded = 0

  for (const key of SECTORS) {
    const m = safeMetrics[key]
    if (!m || m.denominator <= 0) {
      sectorScores[key] = null
    } else {
      const score = computeScore(m.numerator, m.denominator)
      sectorScores[key] = score
      if (score !== null) {
        const weight = w[key] ?? (1 / 6)
        weightedSum += score * weight
        totalWeightUsed += weight
        recorded++
      }
    }
  }

  const rdi = totalWeightUsed > 0
    ? Math.round((weightedSum / totalWeightUsed) * 100) / 100
    : 0

  const completeness = Math.round((recorded / SECTORS.length) * 100)
  const isComplete = recorded === SECTORS.length

  return { rdi, completeness, isComplete, sectorScores, recordedCount: recorded }
}

// ─── Validation ───────────────────────────────────────────────────────────────
export interface SectorInputError {
  numerator?: string
  denominator?: string
}

export function validateSectorInput(
  numerator: string,
  denominator: string
): SectorInputError {
  const errors: SectorInputError = {}
  const n = parseFloat(numerator)
  const d = parseFloat(denominator)

  if (denominator !== '' && d <= 0) errors.denominator = 'Denominator must be greater than 0'
  if (denominator !== '' && isNaN(d)) errors.denominator = 'Enter a valid number'
  if (numerator !== '' && n < 0) errors.numerator = 'Cannot be negative'
  if (numerator !== '' && isNaN(n)) errors.numerator = 'Enter a valid number'
  if (numerator !== '' && denominator !== '' && !isNaN(n) && !isNaN(d) && d > 0 && n > d) {
    errors.numerator = 'Cannot exceed denominator'
  }

  return errors
}

// ─── Sector metadata ──────────────────────────────────────────────────────────
export interface SectorMeta {
  key: SectorKey
  label: string
  numeratorLabel: string
  denominatorLabel: string
  color: string
  description: string
}

export const SECTOR_META: SectorMeta[] = [
  {
    key: 'water',
    label: 'Water',
    numeratorLabel: 'HH with reliable water supply',
    denominatorLabel: 'Total surveyed households',
    color: '#3B82F6',
    description: 'Percentage of surveyed households with reliable water supply',
  },
  {
    key: 'roads',
    label: 'Roads',
    numeratorLabel: 'All-weather lanes / roads',
    denominatorLabel: 'Total village lanes / roads',
    color: '#8B5CF6',
    description: 'Percentage of lanes with all-weather road coverage',
  },
  {
    key: 'healthcare',
    label: 'Healthcare',
    numeratorLabel: 'HH with healthcare access',
    denominatorLabel: 'Total surveyed households',
    color: '#EF4444',
    description: 'Percentage of households covered by primary healthcare',
  },
  {
    key: 'sanitation',
    label: 'Sanitation',
    numeratorLabel: 'HH with sanitation coverage',
    denominatorLabel: 'Total surveyed households',
    color: '#10B981',
    description: 'Percentage of households with proper sanitation facilities',
  },
  {
    key: 'education',
    label: 'Education',
    numeratorLabel: 'Regular school attendees',
    denominatorLabel: 'Total enrolled children',
    color: '#F59E0B',
    description: 'School attendance rate among enrolled children',
  },
  {
    key: 'infrastructure',
    label: 'Infrastructure',
    numeratorLabel: 'HH with power/connectivity',
    denominatorLabel: 'Total surveyed households',
    color: '#6B7280',
    description: 'Percentage of households with electricity and basic infrastructure',
  },
]

// ─── Status helpers ───────────────────────────────────────────────────────────
export const STATUS_COLORS: Record<string, string> = {
  Submitted:   'bg-gray-100 text-gray-700 border-gray-300',
  Verified:    'bg-blue-50 text-blue-700 border-blue-200',
  Assigned:    'bg-purple-50 text-purple-700 border-purple-200',
  'In Progress': 'bg-amber-50 text-amber-700 border-amber-200',
  Resolved:    'bg-green-50 text-green-700 border-green-200',
}

export const PRIORITY_COLORS: Record<string, string> = {
  High:   'bg-red-50 text-red-700 border-red-200',
  Medium: 'bg-amber-50 text-amber-700 border-amber-200',
  Low:    'bg-green-50 text-green-700 border-green-200',
}

export function getScoreStatus(score: number | null): 'strong' | 'moderate' | 'attention' | 'missing' {
  if (score === null) return 'missing'
  if (score >= 70) return 'strong'
  if (score >= 45) return 'moderate'
  return 'attention'
}

export const SCORE_STATUS_LABELS = {
  strong: 'Strong',
  moderate: 'Moderate',
  attention: 'Needs Attention',
  missing: 'No Data',
}

export const SCORE_STATUS_COLORS = {
  strong: 'bg-green-50 text-green-700 border-green-200',
  moderate: 'bg-amber-50 text-amber-700 border-amber-200',
  attention: 'bg-red-50 text-red-700 border-red-200',
  missing: 'bg-gray-50 text-gray-500 border-gray-200',
}
