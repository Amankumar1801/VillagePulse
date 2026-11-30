import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Settings as SettingsIcon, User, Sliders, Bell, Database, Users,
  Monitor, Moon, Sun, Info, Camera, Edit2, RefreshCw, ArrowRight,
  BookOpen, HelpCircle, FlaskConical, Download, Check, X, CheckCircle2
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'
import type { Profile } from '../lib/database.types'
import { ToastBanner } from '../components/motion/MotionPrimitives'
import { cn, formatDateTime } from '../lib/utils'

const NAV_ITEMS = [
  { id: 'profile', label: 'Profile & Account', icon: User },
  { id: 'preferences', label: 'Preferences', icon: Sliders },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'data-sync', label: 'Data & Sync', icon: Database },
  { id: 'users', label: 'User Management', icon: Users },
  { id: 'system', label: 'System Settings', icon: Monitor },
  { id: 'appearance', label: 'Appearance', icon: Moon },
  { id: 'about', label: 'About & Help', icon: Info },
]

function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={cn(
        'w-10 h-5 rounded-full transition-colors p-0.5 flex items-center shrink-0',
        checked ? 'bg-[#2D8A4E] justify-end' : 'bg-gray-300 justify-start'
      )}
    >
      <span className="w-4 h-4 rounded-full bg-white shadow-sm block" />
    </button>
  )
}

export default function SettingsPage() {
  const navigate = useNavigate()
  const qc = useQueryClient()
  const { profile, user, refreshProfile } = useAuth()
  const isDistrictPlanner = profile?.role === 'District Planner'

  const [activeNav, setActiveNav] = useState('profile')
  const [editingProfile, setEditingProfile] = useState(false)
  const [savingProfile, setSavingProfile] = useState(false)
  const [fullName, setFullName] = useState(profile?.full_name || '')
  const [organization, setOrganization] = useState(profile?.organization || '')
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    setFullName(profile?.full_name || '')
    setOrganization(profile?.organization || '')
  }, [profile])

  const showToast = (msg: string) => {
    setToast(msg)
    setTimeout(() => setToast(null), 2600)
  }

  // Preferences
  const [defaultView, setDefaultView] = useState('Overview Dashboard')
  const [defaultPeriod, setDefaultPeriod] = useState('Last 3 Months')
  const [rdiFormat, setRdiFormat] = useState('Score (0 – 100)')
  const [language, setLanguage] = useState('English')

  // Notifications
  const [notifNewIssue, setNotifNewIssue] = useState(true)
  const [notifStatus, setNotifStatus] = useState(true)
  const [notifSync, setNotifSync] = useState(true)
  const [notifReports, setNotifReports] = useState(false)

  // Data & Sync
  const [autoSync, setAutoSync] = useState(true)
  const [syncFreq, setSyncFreq] = useState('Daily')
  const [syncing, setSyncing] = useState(false)
  const [lastSync, setLastSync] = useState(() => formatDateTime(new Date().toISOString()))

  // User Management (live profiles from Supabase)
  const [usersModalOpen, setUsersModalOpen] = useState(false)
  const { data: profilesList = [] } = useQuery({
    queryKey: ['all-profiles'],
    queryFn: async () => {
      const { data, error } = await supabase.from('profiles').select('*')
      if (error) return profile ? [profile] : []
      return (data ?? []) as Profile[]
    },
  })
  const visibleProfiles = profilesList.length > 0 ? profilesList : (profile ? [profile] : [])
  const totalUsersCount = visibleProfiles.length
  const plannersCount = visibleProfiles.filter(p => p.role === 'District Planner').length
  const officersCount = visibleProfiles.filter(p => p.role === 'Block Officer' || p.role === 'Panchayat Secretary').length
  const citizensCount = visibleProfiles.filter(p => p.role === 'Citizen').length

  // System Settings
  const [enableFAQ, setEnableFAQ] = useState(true)
  const [enableLab, setEnableLab] = useState(true)
  const [allowExport, setAllowExport] = useState(true)

  // Appearance (actually applies .dark on <html>)
  const [theme, setTheme] = useState<'light' | 'dark' | 'system'>(() =>
    document.documentElement.classList.contains('dark') ? 'dark' : 'light'
  )

  // Support Modal
  const [supportOpen, setSupportOpen] = useState(false)
  const [supportSent, setSupportSent] = useState(false)

  const applyTheme = (next: 'light' | 'dark' | 'system') => {
    setTheme(next)
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
    const useDark = next === 'dark' || (next === 'system' && prefersDark)
    document.documentElement.classList.toggle('dark', useDark)
    showToast(`Appearance set to ${next === 'light' ? 'Light' : next === 'dark' ? 'Dark' : 'System (Auto)'}`)
  }

  const handleSaveProfile = async () => {
    if (!user) return
    setSavingProfile(true)
    const { error } = await supabase
      .from('profiles')
      .update({ full_name: fullName.trim(), organization: organization.trim() })
      .eq('id', user.id)
    setSavingProfile(false)
    if (error) {
      showToast(`Failed to update profile: ${error.message}`)
      return
    }
    await refreshProfile()
    setEditingProfile(false)
    showToast('Profile saved to Supabase!')
  }

  const handleSyncNow = async () => {
    setSyncing(true)
    await qc.invalidateQueries()
    setLastSync(formatDateTime(new Date().toISOString()))
    setSyncing(false)
    showToast('Synced live data with Supabase!')
  }

  return (
    <div className="p-5 sm:p-6 max-w-[1400px] mx-auto space-y-5 animate-fade-in">
      {/* ── HEADER ── */}
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-[#E6F4EA] text-[#163B2E] flex items-center justify-center shrink-0 mt-0.5">
          <SettingsIcon size={20} />
        </div>
        <div>
          <h1 className="font-manrope font-extrabold text-2xl sm:text-[26px] text-[#163B2E] leading-tight">
            Settings
          </h1>
          <p className="text-sm text-gray-500">
            Manage your account, preferences, data and system configurations.
          </p>
        </div>
      </div>

      {/* ── MAIN 2-COLUMN SETTINGS LAYOUT ── */}
      <div className="grid lg:grid-cols-12 gap-5 items-start">
        {/* LEFT SUB-NAV (3/12) */}
        <div className="lg:col-span-3 bg-white rounded-2xl p-2.5 border border-gray-100 shadow-card space-y-1">
          {NAV_ITEMS.map(item => {
            const Icon = item.icon
            const active = activeNav === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveNav(item.id)
                  document.getElementById(`settings-${item.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
                }}
                className={cn(
                  'w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors',
                  active
                    ? 'bg-[#EFF6EC] text-[#163B2E]'
                    : 'text-gray-600 hover:bg-[#FAF8F4] hover:text-[#163B2E]'
                )}
              >
                <Icon size={16} className={active ? 'text-[#2D8A4E]' : 'text-gray-400'} />
                <span>{item.label}</span>
              </button>
            )
          })}
        </div>

        {/* RIGHT SETTINGS CARDS (9/12) */}
        <div className="lg:col-span-9 space-y-4">
          {/* 1. Profile & Account */}
          <div id="settings-profile" className="bg-white rounded-2xl p-5 border border-gray-100 shadow-card space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <User size={18} className="text-[#2D8A4E]" />
                <div>
                  <h2 className="font-manrope font-bold text-base text-[#163B2E]">Profile &amp; Account</h2>
                  <p className="text-xs text-gray-500">Update your personal and account information.</p>
                </div>
              </div>
              {editingProfile ? (
                <button
                  type="button"
                  disabled={savingProfile}
                  onClick={handleSaveProfile}
                  className="px-3.5 py-1.5 rounded-xl bg-[#163B2E] text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-60"
                >
                  <Check size={13} /> {savingProfile ? 'Saving…' : 'Save'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setEditingProfile(true)}
                  className="px-3.5 py-1.5 rounded-xl bg-[#EFF6EC] border border-[#CFE2C8] text-[#163B2E] text-xs font-bold flex items-center gap-1.5 hover:bg-[#D8E7D2]"
                >
                  <Edit2 size={13} /> Edit Profile
                </button>
              )}
            </div>

            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5">
              <div className="relative shrink-0">
                {isDistrictPlanner ? (
                  <img
                    src="/images/district-planner-avatar.jpg"
                    alt="District Planner"
                    className="w-20 h-20 rounded-full object-cover border-2 border-[#CFE2C8] shadow-sm"
                  />
                ) : (
                  <div className="w-20 h-20 rounded-full bg-[#FAF8F4] border-2 border-dashed border-gray-300 flex items-center justify-center text-gray-400">
                    <User size={28} />
                  </div>
                )}
                <span className="absolute bottom-0 right-0 w-7 h-7 rounded-full bg-[#2D8A4E] text-white flex items-center justify-center border-2 border-white shadow-sm">
                  <Camera size={12} />
                </span>
              </div>

              <div className="flex-1 w-full grid sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block font-semibold text-gray-500 mb-1">Full Name</label>
                  <input
                    type="text"
                    disabled={!editingProfile}
                    value={fullName}
                    onChange={e => setFullName(e.target.value)}
                    placeholder="Enter your name"
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-[#FAF8F4] text-[#252925] font-medium disabled:opacity-85"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-500 mb-1">Email</label>
                  <input
                    type="email"
                    disabled
                    value={user?.email || ''}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-[#FAF8F4] text-[#252925] font-medium opacity-85"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-500 mb-1">Role</label>
                  <input
                    type="text"
                    disabled
                    value={profile?.role || 'Citizen'}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-[#FAF8F4] text-[#252925] font-medium opacity-85"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-500 mb-1">Organization</label>
                  <input
                    type="text"
                    disabled={!editingProfile}
                    value={organization}
                    onChange={e => setOrganization(e.target.value)}
                    placeholder="Organization / Office"
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-[#FAF8F4] text-[#252925] font-medium disabled:opacity-85"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* 2. Preferences + Notifications */}
          <div className="grid md:grid-cols-2 gap-4">
            <div id="settings-preferences" className="bg-white rounded-2xl p-5 border border-gray-100 shadow-card space-y-3">
              <div className="flex items-center gap-2">
                <Sliders size={16} className="text-[#2D8A4E]" />
                <div>
                  <h2 className="font-manrope font-bold text-sm text-[#163B2E]">Preferences</h2>
                  <p className="text-[11px] text-gray-500">Set your application and analysis preferences.</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div>
                  <label className="block text-[11px] font-semibold text-gray-500 mb-1">Default Village View</label>
                  <select value={defaultView} onChange={e => { setDefaultView(e.target.value); showToast(`Default view: ${e.target.value}`) }}
                    className="w-full px-2.5 py-2 rounded-xl border border-gray-200 bg-white">
                    <option>Overview Dashboard</option>
                    <option>Village Development</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-gray-500 mb-1">Default Time Period</label>
                  <select value={defaultPeriod} onChange={e => { setDefaultPeriod(e.target.value); showToast(`Default period: ${e.target.value}`) }}
                    className="w-full px-2.5 py-2 rounded-xl border border-gray-200 bg-white">
                    <option>Last 3 Months</option>
                    <option>Last 6 Months</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-gray-500 mb-1">RDI Display Format</label>
                  <select value={rdiFormat} onChange={e => { setRdiFormat(e.target.value); showToast(`RDI format: ${e.target.value}`) }}
                    className="w-full px-2.5 py-2 rounded-xl border border-gray-200 bg-white">
                    <option>Score (0 – 100)</option>
                    <option>Percentage (%)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-gray-500 mb-1">Language</label>
                  <select value={language} onChange={e => { setLanguage(e.target.value); showToast(`Language: ${e.target.value}`) }}
                    className="w-full px-2.5 py-2 rounded-xl border border-gray-200 bg-white">
                    <option>English</option>
                    <option>Hindi</option>
                  </select>
                </div>
              </div>
            </div>

            <div id="settings-notifications" className="bg-white rounded-2xl p-5 border border-gray-100 shadow-card space-y-3">
              <div className="flex items-center gap-2">
                <Bell size={16} className="text-[#2D8A4E]" />
                <div>
                  <h2 className="font-manrope font-bold text-sm text-[#163B2E]">Notifications</h2>
                  <p className="text-[11px] text-gray-500">Choose what updates you want to receive.</p>
                </div>
              </div>
              <div className="space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[#252925] font-medium">New issue reports</span>
                  <Toggle checked={notifNewIssue} onChange={v => { setNotifNewIssue(v); showToast('Notification preference updated') }} />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#252925] font-medium">Issue status updates (in progress / resolved)</span>
                  <Toggle checked={notifStatus} onChange={v => { setNotifStatus(v); showToast('Notification preference updated') }} />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#252925] font-medium">Data sync and validation alerts</span>
                  <Toggle checked={notifSync} onChange={v => { setNotifSync(v); showToast('Notification preference updated') }} />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#252925] font-medium">Reports generation (completion)</span>
                  <Toggle checked={notifReports} onChange={v => { setNotifReports(v); showToast('Notification preference updated') }} />
                </div>
              </div>
            </div>
          </div>

          {/* 3. Data & Sync + User Management */}
          <div className="grid md:grid-cols-2 gap-4">
            <div id="settings-data-sync" className="bg-white rounded-2xl p-5 border border-gray-100 shadow-card space-y-3">
              <div className="flex items-center gap-2">
                <Database size={16} className="text-[#2D8A4E]" />
                <div>
                  <h2 className="font-manrope font-bold text-sm text-[#163B2E]">Data &amp; Sync</h2>
                  <p className="text-[11px] text-gray-500">Manage data updates and synchronization.</p>
                </div>
              </div>
              <div className="space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[#252925] font-medium">Auto Sync (with configured sources)</span>
                  <Toggle checked={autoSync} onChange={v => { setAutoSync(v); showToast(`Auto Sync ${v ? 'enabled' : 'disabled'}`) }} />
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[#252925] font-medium">Sync Frequency</span>
                  <select value={syncFreq} onChange={e => { setSyncFreq(e.target.value); showToast(`Sync frequency: ${e.target.value}`) }}
                    className="px-3 py-1.5 rounded-xl border border-gray-200 bg-white text-xs">
                    <option>Daily</option>
                    <option>Hourly</option>
                    <option>Manual</option>
                  </select>
                </div>
                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="text-gray-500">Last Sync: <strong className="text-[#163B2E] bg-[#EFF6EC] px-2 py-0.5 rounded-md">{lastSync}</strong></span>
                  <button
                    type="button"
                    onClick={handleSyncNow}
                    disabled={syncing}
                    className="px-3 py-1.5 rounded-xl bg-[#FAF8F4] border border-gray-200 text-xs font-bold text-[#163B2E] flex items-center gap-1 hover:bg-[#EFF6EC] disabled:opacity-60"
                  >
                    <RefreshCw size={12} className={syncing ? 'animate-spin' : ''} /> {syncing ? 'Syncing…' : 'Sync Now'}
                  </button>
                </div>
              </div>
            </div>

            <div id="settings-users" className="bg-white rounded-2xl p-5 border border-gray-100 shadow-card space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Users size={16} className="text-[#2D8A4E]" />
                  <div>
                    <h2 className="font-manrope font-bold text-sm text-[#163B2E]">User Management</h2>
                    <p className="text-[11px] text-gray-500">Manage users, roles and access permissions.</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setUsersModalOpen(true)}
                  className="px-3 py-1.5 rounded-xl bg-[#EFF6EC] border border-[#CFE2C8] text-[#163B2E] text-[11px] font-bold flex items-center gap-1 hover:bg-[#D8E7D2] transition-colors"
                >
                  Manage Users <ArrowRight size={11} />
                </button>
              </div>
              <div className="grid grid-cols-4 gap-2 pt-1">
                {[
                  { n: totalUsersCount, label: 'Total Users', bg: 'bg-[#EFF6EC]', fg: 'text-[#2D8A4E]' },
                  { n: plannersCount, label: 'District Planners', bg: 'bg-[#EFF6FF]', fg: 'text-[#2563EB]' },
                  { n: officersCount, label: 'Officers', bg: 'bg-[#FDF4E7]', fg: 'text-[#C88C45]' },
                  { n: citizensCount, label: 'Citizens', bg: 'bg-[#F5F3FF]', fg: 'text-[#7C3AED]' },
                ].map(tile => (
                  <div key={tile.label} className={cn('p-2.5 rounded-xl text-center', tile.bg)}>
                    <p className={cn('font-manrope font-extrabold text-lg', tile.fg)}>{tile.n}</p>
                    <p className="text-[10px] text-gray-600 leading-tight mt-0.5">{tile.label}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* 4. System Settings + Appearance + About & Help */}
          <div className="grid md:grid-cols-3 gap-4">
            <div id="settings-system" className="bg-white rounded-2xl p-5 border border-gray-100 shadow-card space-y-3">
              <div className="flex items-center gap-2">
                <Monitor size={16} className="text-[#2D8A4E]" />
                <div>
                  <h2 className="font-manrope font-bold text-sm text-[#163B2E]">System Settings</h2>
                  <p className="text-[11px] text-gray-500">Configure application-level settings.</p>
                </div>
              </div>
              <div className="space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-[#252925] font-medium"><HelpCircle size={13} className="text-[#2D8A4E]" /> Enable FAQ &amp; Help</span>
                  <Toggle checked={enableFAQ} onChange={v => { setEnableFAQ(v); showToast(`FAQ & Help ${v ? 'enabled' : 'disabled'}`) }} />
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-[#252925] font-medium"><FlaskConical size={13} className="text-[#2D8A4E]" /> Enable Intervention Lab</span>
                  <Toggle checked={enableLab} onChange={v => { setEnableLab(v); showToast(`Intervention Lab ${v ? 'enabled' : 'disabled'}`) }} />
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-[#252925] font-medium"><Download size={13} className="text-[#2D8A4E]" /> Allow report export</span>
                  <Toggle checked={allowExport} onChange={v => { setAllowExport(v); showToast(`Report export ${v ? 'enabled' : 'disabled'}`) }} />
                </div>
              </div>
            </div>

            <div id="settings-appearance" className="bg-white rounded-2xl p-5 border border-gray-100 shadow-card space-y-3">
              <div className="flex items-center gap-2">
                <Moon size={16} className="text-[#2D8A4E]" />
                <div>
                  <h2 className="font-manrope font-bold text-sm text-[#163B2E]">Appearance</h2>
                  <p className="text-[11px] text-gray-500">Customize the look and feel.</p>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2 text-xs">
                {[
                  { id: 'light', label: 'Light (Default)', icon: Sun },
                  { id: 'dark', label: 'Dark', icon: Moon },
                  { id: 'system', label: 'System (Auto)', icon: Monitor },
                ].map(opt => {
                  const Icon = opt.icon
                  const selected = theme === opt.id
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => applyTheme(opt.id as typeof theme)}
                      className={cn(
                        'p-2.5 rounded-xl border text-center flex flex-col items-center gap-1.5 transition-colors',
                        selected ? 'bg-[#EFF6EC] border-[#2D8A4E] text-[#163B2E] font-bold' : 'bg-white border-gray-200 text-gray-500 hover:border-[#2D8A4E]'
                      )}
                    >
                      <Icon size={15} />
                      <span className="text-[10px] leading-tight">{opt.label}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            <div id="settings-about" className="bg-white rounded-2xl p-5 border border-gray-100 shadow-card space-y-3 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Info size={16} className="text-[#2D8A4E]" />
                  <div>
                    <h2 className="font-manrope font-bold text-sm text-[#163B2E]">About &amp; Help</h2>
                    <p className="text-[11px] text-gray-500">Version, documentation and support.</p>
                  </div>
                </div>
                <p className="font-manrope font-bold text-xs text-[#163B2E]">VillagePulse v1.0.0</p>
                <p className="text-[11px] text-gray-500">Rural Development Intelligence Platform</p>
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => navigate('/faq')}
                  className="px-3 py-1.5 rounded-lg bg-[#FAF8F4] border border-gray-200 text-[11px] font-semibold text-[#163B2E] flex items-center gap-1.5 hover:bg-[#EFF6EC] transition-colors"
                >
                  <BookOpen size={12} /> User Guide
                </button>
                <button
                  type="button"
                  onClick={() => setSupportOpen(true)}
                  className="px-3 py-1.5 rounded-lg bg-[#FAF8F4] border border-gray-200 text-[11px] font-semibold text-[#163B2E] flex items-center gap-1.5 hover:bg-[#EFF6EC] transition-colors"
                >
                  <HelpCircle size={12} /> Help &amp; Support
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── MANAGE USERS MODAL ── */}
      <AnimatePresence>
        {usersModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4"
            onClick={() => setUsersModalOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              onClick={e => e.stopPropagation()}
              className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-modal border border-gray-100 space-y-4"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-manrope font-extrabold text-lg text-[#163B2E]">User Management</h3>
                  <p className="text-xs text-gray-500">Active user profiles synced from Supabase</p>
                </div>
                <button type="button" onClick={() => setUsersModalOpen(false)} className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100">
                  <X size={16} />
                </button>
              </div>

              <div className="space-y-2 max-h-72 overflow-y-auto">
                {visibleProfiles.map(p => (
                  <div key={p.id} className="flex items-center justify-between p-3 rounded-xl bg-[#FAF8F4] border border-gray-100 text-xs">
                    <div>
                      <p className="font-bold text-[#163B2E]">{p.full_name || 'Unnamed User'}</p>
                      <p className="text-[11px] text-gray-500">{p.organization || p.block || 'VillagePulse Member'}</p>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-[#EFF6EC] border border-[#CFE2C8] text-[#163B2E] font-bold text-[11px]">
                      {p.role}
                    </span>
                  </div>
                ))}
              </div>
              <p className="text-[11px] text-gray-400">
                Note: Officer roles (e.g. District Planner) are managed securely via Supabase `public.profiles`.
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── HELP & SUPPORT MODAL ── */}
      <AnimatePresence>
        {supportOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4"
            onClick={() => setSupportOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              onClick={e => e.stopPropagation()}
              className="bg-white rounded-2xl max-w-md w-full p-6 shadow-modal border border-gray-100 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-manrope font-extrabold text-lg text-[#163B2E]">Help &amp; Support</h3>
                <button type="button" onClick={() => setSupportOpen(false)} className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100">
                  <X size={16} />
                </button>
              </div>
              {supportSent ? (
                <div className="py-5 text-center space-y-2">
                  <CheckCircle2 size={32} className="text-[#2D8A4E] mx-auto" />
                  <p className="font-manrope font-bold text-sm text-[#163B2E]">Support Request Submitted</p>
                </div>
              ) : (
                <form
                  onSubmit={e => {
                    e.preventDefault()
                    setSupportSent(true)
                    setTimeout(() => { setSupportOpen(false); setSupportSent(false) }, 1500)
                  }}
                  className="space-y-3"
                >
                  <input
                    type="text"
                    required
                    placeholder="Subject"
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-xs"
                  />
                  <textarea
                    rows={3}
                    required
                    placeholder="Describe your question or issue…"
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-xs resize-none"
                  />
                  <div className="flex justify-between items-center pt-1">
                    <button type="button" onClick={() => { setSupportOpen(false); navigate('/faq') }} className="text-xs font-semibold text-[#2D8A4E] hover:underline">
                      Browse FAQ &amp; Help →
                    </button>
                    <button type="submit" className="px-4 py-2 rounded-xl bg-[#163B2E] text-white text-xs font-bold">
                      Send
                    </button>
                  </div>
                </form>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <ToastBanner message={toast} onClose={() => setToast(null)} />
    </div>
  )
}
