import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Droplets, Route, Heart, GraduationCap, Recycle, Building2,
  ChevronRight, ChevronLeft, Camera, Check, Search, AlertCircle, Upload, Clock,
  Home, PlusCircle, FileText, User, MapPin, CheckCircle2, Star, Navigation
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useCreateIssue, useIssues, useIssueById, useIssueTimeline, uploadIssuePhoto, useRealtimeIssues, useAllVillages } from '../lib/queries'
import type { Issue, IssueCategory, IssuePriority } from '../lib/database.types'
import { STATUS_COLORS } from '../lib/rdi'
import { cn, formatDate, formatDateTime } from '../lib/utils'
import { RuralLandscapeBackdrop } from '../components/brand/PulseMotif'

const CATEGORIES: { id: IssueCategory; label: string; icon: typeof Droplets; color: string; desc: string }[] = [
  { id: 'water', label: 'Water', icon: Droplets, color: '#2E6FA7', desc: 'Pipeline, supply, quality' },
  { id: 'roads', label: 'Roads', icon: Route, color: '#5B6770', desc: 'Potholes, streetlights' },
  { id: 'healthcare', label: 'Healthcare', icon: Heart, color: '#B5473A', desc: 'PHC, medicines, staff' },
  { id: 'education', label: 'Education', icon: GraduationCap, color: '#C88C45', desc: 'Schools, facilities' },
  { id: 'sanitation', label: 'Sanitation', icon: Recycle, color: '#2A8C82', desc: 'Garbage, drainage' },
  { id: 'infrastructure', label: 'Infrastructure', icon: Building2, color: '#3F4F8C', desc: 'Buildings, power' },
]

type CitizenTab = 'home' | 'report' | 'my-reports' | 'profile'
type ReportStep = 0 | 1 | 2 | 3 | 4 | 5 // 0:Category, 1:Details, 2:Photos, 3:Location, 4:Review, 5:Success

export default function CitizenReporting() {
  const { user, profile } = useAuth()
  const createIssue = useCreateIssue()
  const { data: allIssues = [], isLoading: loadingIssues } = useIssues()
  const { data: allVillages = [] } = useAllVillages()
  useRealtimeIssues()

  const [activeTab, setActiveTab] = useState<CitizenTab>('report')
  const [step, setStep] = useState<ReportStep>(0)

  // Report form state
  const [category, setCategory] = useState<IssueCategory | ''>('')
  const [village, setVillage] = useState('')
  const [ward, setWard] = useState('')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [priority, setPriority] = useState<IssuePriority>('Medium')
  const [reporterName, setReporterName] = useState(profile?.full_name || '')
  const [photoFile, setPhotoFile] = useState<File | null>(null)
  const [photoPreview, setPhotoPreview] = useState('')
  const [gpsCoords, setGpsCoords] = useState<{ lat: number; lng: number } | null>(null)
  const [gpsMessage, setGpsMessage] = useState('')
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const [createdId, setCreatedId] = useState('')

  // My Reports & Details state
  const [reportFilter, setReportFilter] = useState<'active' | 'resolved'>('active')
  const [trackInput, setTrackInput] = useState('')
  const [searchId, setSearchId] = useState('')
  const [detailIssue, setDetailIssue] = useState<Issue | null>(null)
  const [feedbackRating, setFeedbackRating] = useState(0)
  const [feedbackSent, setFeedbackSent] = useState(false)

  const { data: trackedIssue, isLoading: trackingLoading } = useIssueById(searchId)
  const { data: detailTimeline = [] } = useIssueTimeline(detailIssue?.id || trackedIssue?.id || '')

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 8 * 1024 * 1024) {
      setError('Photo must be under 8 MB.')
      return
    }
    setError('')
    setPhotoFile(file)
    setPhotoPreview(URL.createObjectURL(file))
  }

  const handleUseLocation = () => {
    if (!navigator.geolocation) {
      setGpsMessage('Geolocation not supported on this browser.')
      return
    }
    setGpsMessage('Detecting location…')
    navigator.geolocation.getCurrentPosition(
      pos => {
        setGpsCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude })
        setGpsMessage(`GPS captured (${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)})`)
      },
      () => {
        setGpsMessage('Location permission denied — enter ward/landmark manually.')
      },
      { timeout: 8000 }
    )
  }

  const handleSubmit = async () => {
    if (!category || !village.trim() || !title.trim()) {
      setError('Please complete Category, Village, and Title.')
      return
    }
    setError('')
    setUploading(true)
    try {
      let photoUrl = ''
      if (photoFile) {
        photoUrl = await uploadIssuePhoto(photoFile)
      }
      const matchedVillage = allVillages.find(
        v => v.village_name.trim().toLowerCase() === village.trim().toLowerCase()
      )
      const created = await createIssue.mutateAsync({
        village: village.trim(),
        district: matchedVillage?.district || undefined,
        category,
        title: title.trim(),
        description: description.trim(),
        ward: ward.trim(),
        priority,
        reporter_name: reporterName.trim() || profile?.full_name || 'Citizen',
        photo_url: photoUrl,
        latitude: gpsCoords?.lat ?? null,
        longitude: gpsCoords?.lng ?? null,
        created_by: user?.id ?? null,
      })
      setCreatedId(created.id)
      setStep(5)
    } catch (err: unknown) {
      const rawMsg =
        err instanceof Error
          ? err.message
          : typeof err === 'object' && err !== null && 'message' in err
            ? String((err as { message: unknown }).message)
            : 'Failed to submit complaint.'
      const lower = rawMsg.toLowerCase()
      if (lower.includes('row-level security') || lower.includes('bucket not found') || lower.includes('does not exist')) {
        setError(
          `Supabase backend error: "${rawMsg}". Please run the updated supabase-schema.sql in your Supabase SQL Editor (creates the issue-photos bucket and enables citizen INSERT/SELECT RLS policies).`
        )
      } else {
        setError(rawMsg)
      }
    } finally {
      setUploading(false)
    }
  }

  const resetForm = () => {
    setStep(0)
    setCategory('')
    setVillage('')
    setWard('')
    setTitle('')
    setDescription('')
    setPriority('Medium')
    setPhotoFile(null)
    setPhotoPreview('')
    setGpsCoords(null)
    setGpsMessage('')
    setCreatedId('')
    setError('')
  }

  const myReportsList = allIssues.filter(i => {
    if (user?.id && i.created_by && i.created_by !== user.id) return false
    return reportFilter === 'resolved' ? i.status === 'Resolved' : i.status !== 'Resolved'
  })

  const activeDetail = detailIssue || trackedIssue

  return (
    <div className="min-h-screen bg-ivory-cream font-inter pb-24">
      {/* Top Bar */}
      <header className="bg-forest-900 text-white px-4 py-3.5 sticky top-0 z-30 shadow-sm">
        <div className="max-w-lg mx-auto flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-green-secondary flex items-center justify-center font-manrope font-bold text-sm">
              VP
            </div>
            <div>
              <p className="font-manrope font-bold text-sm leading-tight">
                Village<span className="text-gold-soft">Pulse</span>
              </p>
              <p className="text-2xs text-green-fresh/80">Citizen Mobile Portal</p>
            </div>
          </Link>
          <Link to="/dashboard" className="text-xs text-green-fresh hover:underline">
            Admin →
          </Link>
        </div>
      </header>

      <div className="max-w-lg mx-auto px-4 py-5">
        {/* ── TAB 1: CITIZEN HOME ── */}
        {activeTab === 'home' && (
          <div className="space-y-5 animate-fade-in">
            <RuralLandscapeBackdrop className="rounded-2xl p-6 text-white shadow-card">
              <div className="relative z-10 space-y-3">
                <span className="inline-block px-2.5 py-0.5 rounded-full bg-white/15 text-2xs font-medium">
                  Citizen Portal
                </span>
                <h1 className="font-manrope font-bold text-2xl leading-tight">
                  Report local issues &amp; make your village better
                </h1>
                <p className="text-xs text-white/80">
                  Photo-backed, geotagged complaints go directly to village officers with live status tracking.
                </p>
                <button
                  onClick={() => { resetForm(); setActiveTab('report') }}
                  className="mt-2 w-full py-3 rounded-xl bg-white text-forest-900 font-semibold text-sm flex items-center justify-center gap-2 shadow-sm hover:bg-green-sage transition-colors"
                >
                  <PlusCircle size={17} /> Report an Issue
                </button>
              </div>
            </RuralLandscapeBackdrop>

            <div className="grid grid-cols-2 gap-3">
              <div className="card text-center">
                <p className="font-manrope font-bold text-2xl text-forest-900">{allIssues.length}</p>
                <p className="text-xs text-gray-500 mt-0.5">Community Reports</p>
              </div>
              <div className="card text-center">
                <p className="font-manrope font-bold text-2xl text-green-600">
                  {allIssues.filter(i => i.status === 'Resolved').length}
                </p>
                <p className="text-xs text-gray-500 mt-0.5">Resolved Issues</p>
              </div>
            </div>

            <div className="card space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-manrope font-semibold text-sm text-charcoal">Track a Complaint</h2>
                <button onClick={() => setActiveTab('my-reports')} className="text-xs text-green-secondary hover:underline">
                  My Reports →
                </button>
              </div>
              <form
                onSubmit={e => {
                  e.preventDefault()
                  setSearchId(trackInput)
                  setDetailIssue(null)
                  setActiveTab('my-reports')
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  value={trackInput}
                  onChange={e => setTrackInput(e.target.value)}
                  placeholder="Enter ID (e.g. VP-2026-1000)"
                  className="flex-1 px-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-forest-900"
                />
                <button type="submit" className="btn-primary px-4">Track</button>
              </form>
            </div>
          </div>
        )}

        {/* ── TAB 2: REPORT AN ISSUE (6-STEP MOBILE FLOW) ── */}
        {activeTab === 'report' && (
          <div className="space-y-5 animate-fade-in">
            {step < 5 && (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h1 className="font-manrope font-bold text-lg text-charcoal">Report an Issue</h1>
                  <span className="text-xs font-medium text-gray-500">Step {step + 1} of 5</span>
                </div>
                <div className="flex gap-1.5">
                  {[0, 1, 2, 3, 4].map(i => (
                    <div
                      key={i}
                      className={cn(
                        'flex-1 h-1.5 rounded-full transition-colors',
                        i <= step ? 'bg-forest-900' : 'bg-gray-200'
                      )}
                    />
                  ))}
                </div>
              </div>
            )}

            {error && (
              <div className="flex items-start gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                <AlertCircle size={15} className="shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {/* Step 1: Select Category */}
            {step === 0 && (
              <div className="space-y-4">
                <p className="text-sm text-gray-500">Select issue category:</p>
                <div className="grid grid-cols-2 gap-3">
                  {CATEGORIES.map(cat => {
                    const Icon = cat.icon
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setCategory(cat.id)}
                        className={cn(
                          'flex flex-col items-center justify-center gap-2 p-4 rounded-2xl border-2 min-h-[112px] transition-all',
                          category === cat.id
                            ? 'border-forest-900 bg-forest-50 shadow-card'
                            : 'border-gray-200 bg-white hover:border-gray-300'
                        )}
                      >
                        <div
                          className="w-11 h-11 rounded-xl flex items-center justify-center"
                          style={{ backgroundColor: `${cat.color}18` }}
                        >
                          <Icon size={22} style={{ color: cat.color }} />
                        </div>
                        <span className="font-semibold text-sm text-charcoal">{cat.label}</span>
                        <span className="text-2xs text-gray-400 text-center">{cat.desc}</span>
                      </button>
                    )
                  })}
                </div>
                <button
                  type="button"
                  disabled={!category}
                  onClick={() => setStep(1)}
                  className="btn-primary w-full py-3.5 flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  Next <ChevronRight size={16} />
                </button>
              </div>
            )}

            {/* Step 2: Details */}
            {step === 1 && (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-charcoal mb-1.5">Village Name *</label>
                  <input
                    type="text"
                    value={village}
                    onChange={e => setVillage(e.target.value)}
                    placeholder="e.g. Bhagatpur"
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-white text-base focus:outline-none focus:ring-2 focus:ring-forest-900"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-charcoal mb-1.5">Issue Title *</label>
                  <input
                    type="text"
                    value={title}
                    onChange={e => setTitle(e.target.value)}
                    placeholder="e.g. Water pipeline leaking near school"
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-white text-base focus:outline-none focus:ring-2 focus:ring-forest-900"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-charcoal mb-1.5">Description</label>
                  <textarea
                    rows={3}
                    value={description}
                    onChange={e => setDescription(e.target.value)}
                    placeholder="How long has this been happening and who is affected?"
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-white text-base focus:outline-none focus:ring-2 focus:ring-forest-900 resize-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-charcoal mb-1">Urgency</label>
                    <select
                      value={priority}
                      onChange={e => setPriority(e.target.value as IssuePriority)}
                      className="w-full px-3 py-2.5 rounded-xl border border-gray-200 bg-white text-sm"
                    >
                      <option value="High">High</option>
                      <option value="Medium">Medium</option>
                      <option value="Low">Low</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-charcoal mb-1">Your Name</label>
                    <input
                      type="text"
                      value={reporterName}
                      onChange={e => setReporterName(e.target.value)}
                      placeholder="Optional"
                      className="w-full px-3 py-2.5 rounded-xl border border-gray-200 bg-white text-sm"
                    />
                  </div>
                </div>
                <div className="flex gap-3 pt-1">
                  <button type="button" onClick={() => setStep(0)} className="btn-secondary flex-1 py-3 flex items-center justify-center gap-1">
                    <ChevronLeft size={16} /> Back
                  </button>
                  <button
                    type="button"
                    disabled={!village.trim() || !title.trim()}
                    onClick={() => setStep(2)}
                    className="btn-primary flex-1 py-3 flex items-center justify-center gap-1 disabled:opacity-50"
                  >
                    Next <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            )}

            {/* Step 3: Photos */}
            {step === 2 && (
              <div className="space-y-4">
                <p className="text-sm text-gray-500">Add a photo as evidence (uploaded directly to Supabase Storage):</p>
                <label className="block border-2 border-dashed border-gray-300 rounded-2xl p-8 text-center bg-white hover:border-green-secondary cursor-pointer">
                  <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
                  {photoPreview ? (
                    <div className="space-y-2">
                      <img src={photoPreview} alt="Preview" className="max-h-52 mx-auto rounded-xl object-cover" />
                      <p className="text-xs text-green-700 font-medium">✓ {photoFile?.name}</p>
                    </div>
                  ) : (
                    <>
                      <Camera size={28} className="text-gray-400 mx-auto mb-2" />
                      <p className="text-sm font-medium text-charcoal">Tap to take or upload a photo</p>
                      <p className="text-xs text-gray-400 mt-1">Optional • Max 8 MB</p>
                    </>
                  )}
                </label>
                <div className="flex gap-3">
                  <button type="button" onClick={() => setStep(1)} className="btn-secondary flex-1 py-3">Back</button>
                  <button type="button" onClick={() => setStep(3)} className="btn-primary flex-1 py-3">Next</button>
                </div>
              </div>
            )}

            {/* Step 4: Location */}
            {step === 3 && (
              <div className="space-y-4">
                <p className="text-sm text-gray-500">Pinpoint the location of the issue:</p>
                <div className="card space-y-3">
                  <button
                    type="button"
                    onClick={handleUseLocation}
                    className="w-full py-2.5 rounded-xl bg-forest-50 text-forest-900 font-medium text-sm flex items-center justify-center gap-2 border border-forest-200 hover:bg-green-sage/40"
                  >
                    <Navigation size={15} /> Use My Current GPS Location
                  </button>
                  {gpsMessage && <p className="text-xs text-green-700 text-center">{gpsMessage}</p>}
                  <div>
                    <label className="block text-xs font-medium text-charcoal mb-1">Ward / Landmark</label>
                    <input
                      type="text"
                      value={ward}
                      onChange={e => setWard(e.target.value)}
                      placeholder="e.g. Ward 3, Near Govt Primary School"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm"
                    />
                  </div>
                </div>
                <div className="flex gap-3">
                  <button type="button" onClick={() => setStep(2)} className="btn-secondary flex-1 py-3">Back</button>
                  <button type="button" onClick={() => setStep(4)} className="btn-primary flex-1 py-3">Review</button>
                </div>
              </div>
            )}

            {/* Step 5: Review & Submit */}
            {step === 4 && (
              <div className="space-y-4">
                <p className="text-sm text-gray-500">Review your complaint before submitting:</p>
                <div className="card space-y-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-400">Category</span>
                    <span className="font-semibold capitalize text-charcoal">{category}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Village / Ward</span>
                    <span className="font-semibold text-charcoal">{village}{ward ? ` • ${ward}` : ''}</span>
                  </div>
                  <div>
                    <span className="text-gray-400 block text-xs">Title</span>
                    <span className="font-semibold text-charcoal">{title}</span>
                  </div>
                  {description && (
                    <div>
                      <span className="text-gray-400 block text-xs">Description</span>
                      <span className="text-gray-600 text-xs">{description}</span>
                    </div>
                  )}
                  {photoPreview && (
                    <img src={photoPreview} alt="Review" className="w-full max-h-40 object-cover rounded-xl border border-gray-100" />
                  )}
                </div>
                <div className="flex gap-3">
                  <button type="button" onClick={() => setStep(3)} className="btn-secondary flex-1 py-3">Edit</button>
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={handleSubmit}
                    className="btn-primary flex-1 py-3 flex items-center justify-center gap-2 disabled:opacity-60"
                  >
                    {uploading ? (
                      <>
                        <Upload size={16} className="animate-bounce" /> Submitting…
                      </>
                    ) : (
                      'Submit Report ✓'
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* Step 6: Success */}
            {step === 5 && (
              <motion.div
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.3 }}
                className="text-center py-8 space-y-4"
              >
                <motion.div
                  initial={{ scale: 0.6 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 260, damping: 20 }}
                  className="w-20 h-20 rounded-full bg-green-100 flex items-center justify-center mx-auto"
                >
                  <Check size={36} className="text-green-600" />
                </motion.div>
                <h2 className="font-manrope font-bold text-2xl text-charcoal">Report Submitted!</h2>
                <p className="text-sm text-gray-500">Your complaint has been registered in the cloud database.</p>
                <div className="card max-w-xs mx-auto">
                  <p className="label-sm mb-1">Complaint ID</p>
                  <p className="font-manrope font-bold text-2xl text-forest-900">{createdId}</p>
                </div>
                <div className="flex flex-col gap-2.5 max-w-xs mx-auto pt-2">
                  <button
                    onClick={() => {
                      setTrackInput(createdId)
                      setSearchId(createdId)
                      setDetailIssue(null)
                      setActiveTab('my-reports')
                    }}
                    className="btn-primary py-3"
                  >
                    Track Status
                  </button>
                  <button onClick={resetForm} className="btn-secondary py-3">
                    Report Another Issue
                  </button>
                </div>
              </motion.div>
            )}
          </div>
        )}

        {/* ── TAB 3: MY REPORTS & COMPLAINT DETAILS ── */}
        {activeTab === 'my-reports' && (
          <div className="space-y-4 animate-fade-in">
            {activeDetail ? (
              <div className="space-y-4">
                <button
                  onClick={() => { setDetailIssue(null); setSearchId('') }}
                  className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-charcoal"
                >
                  <ChevronLeft size={14} /> Back to My Reports
                </button>
                <div className="card space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-mono text-xs text-gray-400">{activeDetail.id}</p>
                      <h2 className="font-manrope font-bold text-lg text-charcoal mt-0.5">{activeDetail.title}</h2>
                    </div>
                    <span className={cn('status-badge border', STATUS_COLORS[activeDetail.status] || '')}>
                      {activeDetail.status}
                    </span>
                  </div>
                  <div className="text-xs text-gray-500 flex items-center gap-3">
                    <span className="flex items-center gap-1"><MapPin size={12} /> {activeDetail.village} {activeDetail.ward && `• ${activeDetail.ward}`}</span>
                    <span>• {formatDate(activeDetail.created_at)}</span>
                  </div>
                  {activeDetail.photo_url && (
                    <img src={activeDetail.photo_url} alt="Evidence" className="w-full max-h-56 object-cover rounded-xl border border-gray-100" />
                  )}
                  <p className="text-sm text-gray-600">{activeDetail.description || 'No description provided.'}</p>

                  {activeDetail.status === 'Resolved' ? (
                    <div className="p-3 rounded-xl bg-green-50 border border-green-200 text-xs text-green-800 space-y-1">
                      <p className="font-semibold flex items-center gap-1.5">
                        <CheckCircle2 size={14} className="text-green-600" /> Approved &amp; Resolved by District Planner
                      </p>
                      {activeDetail.resolution_note && (
                        <p className="text-green-700">{activeDetail.resolution_note}</p>
                      )}
                    </div>
                  ) : (
                    <div className="p-2.5 rounded-xl bg-ivory-cream border border-gray-200 text-2xs text-gray-500">
                      Submitted complaints are read-only for citizens. A District Planner will review, update, and approve resolution.
                    </div>
                  )}

                  <div className="border-t border-gray-100 pt-3">
                    <p className="label-sm mb-2">Progress Timeline</p>
                    {detailTimeline.length === 0 ? (
                      <div className="flex items-center gap-2 text-xs text-gray-500">
                        <CheckCircle2 size={13} className="text-green-600" />
                        <span>Submitted on {formatDateTime(activeDetail.created_at)}</span>
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {detailTimeline.map(ev => (
                          <div key={ev.id} className="flex items-start gap-2 text-xs">
                            <Clock size={13} className="text-green-secondary mt-0.5 shrink-0" />
                            <div>
                              <p className="font-semibold text-charcoal">{ev.action}</p>
                              {ev.note && <p className="text-gray-500">{ev.note}</p>}
                              <p className="text-2xs text-gray-400">{ev.actor_name} • {formatDateTime(ev.created_at)}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {activeDetail.status === 'Resolved' && (
                    <div className="border-t border-gray-100 pt-3">
                      <p className="label-sm mb-2">Rate Resolution</p>
                      {feedbackSent ? (
                        <p className="text-xs text-green-700 font-medium">✓ Thank you for your feedback!</p>
                      ) : (
                        <div className="flex items-center gap-2">
                          {[1, 2, 3, 4, 5].map(star => (
                            <button
                              key={star}
                              type="button"
                              onClick={() => { setFeedbackRating(star); setFeedbackSent(true) }}
                              className="p-1"
                            >
                              <Star size={20} className={star <= feedbackRating ? 'text-gold-muted fill-gold-muted' : 'text-gray-300'} />
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between">
                  <h1 className="font-manrope font-bold text-xl text-charcoal">My Reports</h1>
                </div>
                <form
                  onSubmit={e => { e.preventDefault(); setSearchId(trackInput) }}
                  className="flex gap-2"
                >
                  <div className="relative flex-1">
                    <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                      type="text"
                      value={trackInput}
                      onChange={e => setTrackInput(e.target.value)}
                      placeholder="Track by ID (e.g. VP-2026-1000)"
                      className="w-full pl-9 pr-3 py-2 rounded-xl border border-gray-200 bg-white text-sm"
                    />
                  </div>
                  <button type="submit" className="btn-primary px-4 text-xs">Find</button>
                </form>

                <div className="flex gap-2">
                  <button
                    onClick={() => setReportFilter('active')}
                    className={cn(
                      'flex-1 py-2 rounded-xl text-xs font-semibold',
                      reportFilter === 'active' ? 'bg-forest-900 text-white' : 'bg-white text-gray-600 border border-gray-200'
                    )}
                  >
                    Active
                  </button>
                  <button
                    onClick={() => setReportFilter('resolved')}
                    className={cn(
                      'flex-1 py-2 rounded-xl text-xs font-semibold',
                      reportFilter === 'resolved' ? 'bg-forest-900 text-white' : 'bg-white text-gray-600 border border-gray-200'
                    )}
                  >
                    Resolved
                  </button>
                </div>

                {loadingIssues || trackingLoading ? (
                  <p className="text-center py-8 text-xs text-gray-400">Loading reports from cloud…</p>
                ) : myReportsList.length === 0 ? (
                  <div className="card text-center py-8 text-sm text-gray-400">
                    No {reportFilter} reports found.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {myReportsList.map(r => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => setDetailIssue(r)}
                        className="w-full text-left card flex items-center justify-between gap-3 hover:border-green-sage"
                      >
                        <div className="min-w-0">
                          <p className="font-mono text-2xs text-gray-400">{r.id}</p>
                          <p className="font-semibold text-sm text-charcoal truncate">{r.title}</p>
                          <p className="text-xs text-gray-400 mt-0.5">{r.village} • {formatDate(r.created_at)}</p>
                        </div>
                        <span className={cn('status-badge border shrink-0', STATUS_COLORS[r.status] || '')}>
                          {r.status}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* ── TAB 4: PROFILE ── */}
        {activeTab === 'profile' && (
          <div className="space-y-4 animate-fade-in">
            <h1 className="font-manrope font-bold text-xl text-charcoal">Citizen Profile</h1>
            <div className="card space-y-3">
              {user ? (
                <>
                  <p className="font-semibold text-charcoal">{profile?.full_name || user.email}</p>
                  <p className="text-xs text-gray-500">{user.email}</p>
                  <span className="inline-block px-2.5 py-0.5 rounded-full bg-forest-50 text-forest-900 text-xs font-medium">
                    {profile?.role || 'Citizen'}
                  </span>
                  <div className="pt-2">
                    <Link to="/logout" className="btn-secondary inline-block text-xs">Sign Out</Link>
                  </div>
                </>
              ) : (
                <>
                  <p className="text-sm text-gray-600">You are reporting as a guest citizen.</p>
                  <Link to="/login" className="btn-primary inline-block text-xs">Sign In / Create Account</Link>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Mobile Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 z-40">
        <div className="max-w-lg mx-auto grid grid-cols-4 h-16">
          {[
            { id: 'home', label: 'Home', icon: Home },
            { id: 'report', label: 'Report', icon: PlusCircle },
            { id: 'my-reports', label: 'My Reports', icon: FileText },
            { id: 'profile', label: 'Profile', icon: User },
          ].map(item => {
            const Icon = item.icon
            const active = activeTab === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id as CitizenTab)}
                className={cn(
                  'flex flex-col items-center justify-center gap-1 text-2xs font-medium transition-colors',
                  active ? 'text-forest-900 font-semibold' : 'text-gray-400 hover:text-gray-600'
                )}
              >
                <Icon size={20} className={active ? 'text-forest-900' : 'text-gray-400'} />
                <span>{item.label}</span>
              </button>
            )
          })}
        </div>
      </nav>
    </div>
  )
}
