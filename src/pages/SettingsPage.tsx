import { useState } from 'react'
import {
  Settings as SettingsIcon, User, Sliders, Bell, Database, Users,
  Monitor, Moon, Sun, Info, Camera, Edit2, RefreshCw, ArrowRight,
  BookOpen, HelpCircle, FlaskConical, Download, Check
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { cn } from '../lib/utils'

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
  const { profile, user } = useAuth()
  const isDistrictPlanner = profile?.role === 'District Planner'

  const [activeNav, setActiveNav] = useState('profile')
  const [editingProfile, setEditingProfile] = useState(false)
  const [fullName, setFullName] = useState(profile?.full_name || 'Admin')
  const [organization, setOrganization] = useState(profile?.organization || 'District Rural Development Office')
  const [savedMsg, setSavedMsg] = useState(false)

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

  // System Settings
  const [enableAI, setEnableAI] = useState(true)
  const [enableLab, setEnableLab] = useState(true)
  const [allowExport, setAllowExport] = useState(true)

  // Appearance
  const [theme, setTheme] = useState<'light' | 'dark' | 'system'>('light')

  const handleSaveProfile = () => {
    setEditingProfile(false)
    setSavedMsg(true)
    setTimeout(() => setSavedMsg(false), 2500)
  }

  const handleSyncNow = () => {
    setSyncing(true)
    setTimeout(() => setSyncing(false), 800)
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
                  onClick={handleSaveProfile}
                  className="px-3.5 py-1.5 rounded-xl bg-[#163B2E] text-white text-xs font-bold flex items-center gap-1.5"
                >
                  <Check size={13} /> Save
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

            {savedMsg && (
              <p className="text-xs font-semibold text-[#2D8A4E]">✓ Profile preferences updated.</p>
            )}

            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5">
              {/* District Planner gets the photo; normal users stay blank/empty avatar */}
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
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-[#FAF8F4] text-[#252925] font-medium disabled:opacity-85"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-500 mb-1">Email</label>
                  <input
                    type="email"
                    disabled
                    value={user?.email || 'admin@villagepulse.gov.in'}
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
                  <select value={defaultView} onChange={e => setDefaultView(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl border border-gray-200 bg-white">
                    <option>Overview Dashboard</option>
                    <option>Village Development</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-gray-500 mb-1">Default Time Period</label>
                  <select value={defaultPeriod} onChange={e => setDefaultPeriod(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl border border-gray-200 bg-white">
                    <option>Last 3 Months</option>
                    <option>Last 6 Months</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-gray-500 mb-1">RDI Display Format</label>
                  <select value={rdiFormat} onChange={e => setRdiFormat(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl border border-gray-200 bg-white">
                    <option>Score (0 – 100)</option>
                    <option>Percentage (%)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-gray-500 mb-1">Language</label>
                  <select value={language} onChange={e => setLanguage(e.target.value)}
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
                  <Toggle checked={notifNewIssue} onChange={setNotifNewIssue} />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#252925] font-medium">Issue status updates (in progress / resolved)</span>
                  <Toggle checked={notifStatus} onChange={setNotifStatus} />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#252925] font-medium">Data sync and validation alerts</span>
                  <Toggle checked={notifSync} onChange={setNotifSync} />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#252925] font-medium">Reports generation (completion)</span>
                  <Toggle checked={notifReports} onChange={setNotifReports} />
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
                  <Toggle checked={autoSync} onChange={setAutoSync} />
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[#252925] font-medium">Sync Frequency</span>
                  <select value={syncFreq} onChange={e => setSyncFreq(e.target.value)}
                    className="px-3 py-1.5 rounded-xl border border-gray-200 bg-white text-xs">
                    <option>Daily</option>
                    <option>Hourly</option>
                    <option>Manual</option>
                  </select>
                </div>
                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="text-gray-500">Last Sync: <strong className="text-[#163B2E] bg-[#EFF6EC] px-2 py-0.5 rounded-md">Mar 30, 2025, 10:24 AM</strong></span>
                  <button
                    type="button"
                    onClick={handleSyncNow}
                    className="px-3 py-1.5 rounded-xl bg-[#FAF8F4] border border-gray-200 text-xs font-bold text-[#163B2E] flex items-center gap-1 hover:bg-[#EFF6EC]"
                  >
                    <RefreshCw size={12} className={syncing ? 'animate-spin' : ''} /> Sync Now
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
                <span className="px-3 py-1 rounded-xl bg-[#EFF6EC] border border-[#CFE2C8] text-[#163B2E] text-[11px] font-bold flex items-center gap-1">
                  Manage Users <ArrowRight size={11} />
                </span>
              </div>
              <div className="grid grid-cols-4 gap-2 pt-1">
                {[
                  { n: 5, label: 'Total Users', bg: 'bg-[#EFF6EC]', fg: 'text-[#2D8A4E]' },
                  { n: 2, label: 'Administrators', bg: 'bg-[#FDF4E7]', fg: 'text-[#C88C45]' },
                  { n: 2, label: 'District Planners', bg: 'bg-[#EFF6FF]', fg: 'text-[#2563EB]' },
                  { n: 1, label: 'Field Officer', bg: 'bg-[#F5F3FF]', fg: 'text-[#7C3AED]' },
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
                  <Toggle checked={enableAI} onChange={setEnableAI} />
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-[#252925] font-medium"><FlaskConical size={13} className="text-[#2D8A4E]" /> Enable Intervention Lab</span>
                  <Toggle checked={enableLab} onChange={setEnableLab} />
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-[#252925] font-medium"><Download size={13} className="text-[#2D8A4E]" /> Allow report export</span>
                  <Toggle checked={allowExport} onChange={setAllowExport} />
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
                      onClick={() => setTheme(opt.id as typeof theme)}
                      className={cn(
                        'p-2.5 rounded-xl border text-center flex flex-col items-center gap-1.5 transition-colors',
                        selected ? 'bg-[#EFF6EC] border-[#2D8A4E] text-[#163B2E] font-bold' : 'bg-white border-gray-200 text-gray-500'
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
              <div className="flex flex-wrap gap-1.5 pt-1">
                <span className="px-2.5 py-1 rounded-lg bg-[#FAF8F4] border border-gray-200 text-[10px] font-semibold text-[#163B2E] flex items-center gap-1">
                  <BookOpen size={11} /> User Guide
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-[#FAF8F4] border border-gray-200 text-[10px] font-semibold text-[#163B2E] flex items-center gap-1">
                  <HelpCircle size={11} /> Help &amp; Support
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
