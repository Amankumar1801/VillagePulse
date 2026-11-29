import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { ArrowLeft, Save, AlertCircle, CheckCircle2, Info } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useCreateSurvey } from '../lib/queries'
import { SECTOR_META, computeScore, computeRDI, validateSectorInput } from '../lib/rdi'
import type { SurveyMetrics } from '../lib/database.types'
import { cn } from '../lib/utils'

interface RawSectorInput {
  numerator: string
  denominator: string
}

export default function SurveyEntry() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const createSurvey = useCreateSurvey()

  const [villageName, setVillageName] = useState('')
  const [district, setDistrict] = useState('')
  const [periodLabel, setPeriodLabel] = useState('')
  const [surveyDate, setSurveyDate] = useState(() => new Date().toISOString().split('T')[0])
  const [notes, setNotes] = useState('')
  const [submitError, setSubmitError] = useState('')

  const [inputs, setInputs] = useState<Record<string, RawSectorInput>>({
    water: { numerator: '', denominator: '' },
    roads: { numerator: '', denominator: '' },
    healthcare: { numerator: '', denominator: '' },
    sanitation: { numerator: '', denominator: '' },
    education: { numerator: '', denominator: '' },
    infrastructure: { numerator: '', denominator: '' },
  })

  const updateField = (key: string, field: 'numerator' | 'denominator', value: string) => {
    setInputs(prev => ({
      ...prev,
      [key]: { ...prev[key], [field]: value },
    }))
  }

  // Compute live metrics & validation errors
  const sectorErrors: Record<string, { numerator?: string; denominator?: string }> = {}
  const liveMetrics: SurveyMetrics = {}
  let hasValidationError = false

  for (const meta of SECTOR_META) {
    const raw = inputs[meta.key]
    const err = validateSectorInput(raw.numerator, raw.denominator)
    sectorErrors[meta.key] = err
    if (err.numerator || err.denominator) hasValidationError = true

    const hasBoth = raw.numerator.trim() !== '' && raw.denominator.trim() !== ''
    const hasOne = raw.numerator.trim() !== '' || raw.denominator.trim() !== ''

    if (hasOne && !hasBoth) {
      if (raw.numerator.trim() === '') sectorErrors[meta.key].numerator = 'Required if denominator is entered'
      if (raw.denominator.trim() === '') sectorErrors[meta.key].denominator = 'Required if numerator is entered'
      hasValidationError = true
    }

    if (hasBoth && !err.numerator && !err.denominator) {
      const n = parseFloat(raw.numerator)
      const d = parseFloat(raw.denominator)
      const score = computeScore(n, d)
      if (score !== null) {
        liveMetrics[meta.key] = {
          numerator: n,
          denominator: d,
          score,
          label: meta.denominatorLabel,
        }
      }
    }
  }

  const liveRDI = computeRDI(liveMetrics)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitError('')

    if (!villageName.trim()) {
      setSubmitError('Village name is required.')
      return
    }
    if (hasValidationError) {
      setSubmitError('Please fix the validation errors in the sector inputs below.')
      return
    }
    if (liveRDI.recordedCount === 0) {
      setSubmitError('Enter valid data for at least one sector before saving.')
      return
    }

    try {
      await createSurvey.mutateAsync({
        village_name: villageName.trim(),
        district: district.trim(),
        period_label: periodLabel.trim() || surveyDate,
        survey_date: surveyDate,
        notes: notes.trim(),
        metrics: liveMetrics,
        rdi_score: liveRDI.rdi,
        completeness: liveRDI.completeness,
        is_complete: liveRDI.isComplete,
        created_by: user?.id ?? null,
      })
      navigate('/dashboard')
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : typeof err === 'object' && err !== null && 'message' in err
            ? String((err as { message: unknown }).message)
            : 'Failed to save survey to Supabase.'
      setSubmitError(msg)
    }
  }

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <Link to="/dashboard" className="inline-flex items-center gap-1.5 text-xs text-gray-500 hover:text-charcoal mb-2">
            <ArrowLeft size={14} /> Back to Dashboard
          </Link>
          <h1 className="page-heading">New Village Development Survey</h1>
          <p className="text-sm text-gray-500 mt-1">
            Enter raw household &amp; lane counts. Scores are normalized (0–100) and saved directly to PostgreSQL.
          </p>
        </div>
      </div>

      {submitError && (
        <div className="flex items-center gap-2 p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
          <AlertCircle size={16} className="shrink-0" />
          <span>{submitError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Village Metadata */}
        <div className="card grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-medium text-charcoal mb-1.5">Village Name *</label>
            <input
              type="text"
              required
              value={villageName}
              onChange={e => setVillageName(e.target.value)}
              placeholder="e.g. Bhagatpur"
              className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-forest-900"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-charcoal mb-1.5">District / Block</label>
            <input
              type="text"
              value={district}
              onChange={e => setDistrict(e.target.value)}
              placeholder="e.g. Jaipur"
              className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-forest-900"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-charcoal mb-1.5">Period Label</label>
            <input
              type="text"
              value={periodLabel}
              onChange={e => setPeriodLabel(e.target.value)}
              placeholder="e.g. Q2 2026"
              className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-forest-900"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-charcoal mb-1.5">Survey Date *</label>
            <input
              type="date"
              required
              value={surveyDate}
              onChange={e => setSurveyDate(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-forest-900"
            />
          </div>
        </div>

        {/* Live RDI Preview Banner */}
        <div className="card bg-forest-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs text-green-fresh/80 uppercase tracking-wider font-semibold">Live Computed Preview (Equal-Weight RDI)</p>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="font-manrope font-bold text-4xl">{liveRDI.recordedCount > 0 ? liveRDI.rdi.toFixed(1) : '—'}</span>
              <span className="text-sm text-white/60">/ 100</span>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div>
              <p className="text-xs text-white/60">Data Completeness</p>
              <p className="font-manrope font-bold text-xl">{liveRDI.completeness}% ({liveRDI.recordedCount}/6 sectors)</p>
            </div>
            <div className={cn(
              'px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5',
              liveRDI.isComplete ? 'bg-green-secondary text-white' : 'bg-amber-500/20 text-amber-300 border border-amber-400/40'
            )}>
              {liveRDI.isComplete ? <CheckCircle2 size={14} /> : <Info size={14} />}
              {liveRDI.isComplete ? 'Complete Survey' : 'Incomplete (Blank ≠ 0)'}
            </div>
          </div>
        </div>

        {/* 6 Sector Inputs */}
        <div className="grid md:grid-cols-2 gap-4">
          {SECTOR_META.map(meta => {
            const raw = inputs[meta.key]
            const err = sectorErrors[meta.key]
            const computed = liveMetrics[meta.key]?.score ?? null

            return (
              <div key={meta.key} className="card space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: meta.color }} />
                    <h3 className="font-manrope font-semibold text-base text-charcoal">{meta.label}</h3>
                  </div>
                  <span className={cn(
                    'font-manrope font-bold text-lg',
                    computed === null ? 'text-gray-300' : computed >= 70 ? 'text-green-600' : computed >= 45 ? 'text-amber-600' : 'text-red-600'
                  )}>
                    {computed !== null ? `${computed.toFixed(1)}` : 'Blank'}
                  </span>
                </div>
                <p className="text-xs text-gray-400">{meta.description}</p>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-2xs font-medium text-gray-500 mb-1">{meta.numeratorLabel}</label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={raw.numerator}
                      onChange={e => updateField(meta.key, 'numerator', e.target.value)}
                      placeholder="Numerator"
                      className={cn(
                        'w-full px-3 py-2 rounded-lg border text-sm focus:outline-none focus:ring-2',
                        err.numerator ? 'border-red-400 focus:ring-red-400' : 'border-gray-200 focus:ring-forest-900'
                      )}
                    />
                    {err.numerator && <p className="text-2xs text-red-600 mt-1">{err.numerator}</p>}
                  </div>
                  <div>
                    <label className="block text-2xs font-medium text-gray-500 mb-1">{meta.denominatorLabel}</label>
                    <input
                      type="number"
                      min="1"
                      step="any"
                      value={raw.denominator}
                      onChange={e => updateField(meta.key, 'denominator', e.target.value)}
                      placeholder="Denominator"
                      className={cn(
                        'w-full px-3 py-2 rounded-lg border text-sm focus:outline-none focus:ring-2',
                        err.denominator ? 'border-red-400 focus:ring-red-400' : 'border-gray-200 focus:ring-forest-900'
                      )}
                    />
                    {err.denominator && <p className="text-2xs text-red-600 mt-1">{err.denominator}</p>}
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        {/* Notes */}
        <div className="card">
          <label className="block text-xs font-medium text-charcoal mb-1.5">Survey Notes / Field Observations</label>
          <textarea
            rows={3}
            value={notes}
            onChange={e => setNotes(e.target.value)}
            placeholder="Record source methodology, field auditor remarks, or missing-data explanations…"
            className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-forest-900 resize-none"
          />
        </div>

        {/* Submit */}
        <div className="flex items-center justify-end gap-3">
          <Link to="/dashboard" className="btn-secondary">Cancel</Link>
          <button
            type="submit"
            disabled={createSurvey.isPending}
            className="btn-primary flex items-center gap-2 disabled:opacity-60"
          >
            {createSurvey.isPending ? (
              <>
                <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                Saving to Cloud…
              </>
            ) : (
              <>
                <Save size={16} /> Save Village Survey
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  )
}
