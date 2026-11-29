import { useState } from 'react'
import { Outlet, NavLink, useNavigate, Link } from 'react-router-dom'
import {
  LayoutDashboard, TreePine, GitCompare, AlertCircle, Map,
  FlaskConical, HelpCircle, FileBarChart, Database, Settings,
  ChevronLeft, ChevronRight, Bell, Search,
  LogOut, Menu, User, PlusCircle, ClipboardList, Calendar
} from 'lucide-react'
import { cn } from '../../lib/utils'
import { VillagePulseLogo } from '../ui/Logo'
import { useAuth } from '../../contexts/AuthContext'

const NAV_MAIN = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/development', label: 'Village Development', icon: TreePine },
  { to: '/comparison', label: 'Village Comparison', icon: GitCompare },
  { to: '/issues', label: 'Issue Management', icon: AlertCircle },
  { to: '/map', label: 'Community Map', icon: Map },
  { to: '/intervention', label: 'Intervention Lab', icon: FlaskConical },
  { to: '/faq', label: 'FAQ & Help', icon: HelpCircle },
  { to: '/reports', label: 'Reports & Insights', icon: FileBarChart },
]

const NAV_ADMIN = [
  { to: '/surveys/new', label: 'Add Survey', icon: PlusCircle },
  { to: '/data', label: 'Data Management', icon: Database },
  { to: '/settings', label: 'Settings', icon: Settings },
]

export function AppLayout() {
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const [selectedVillage, setSelectedVillage] = useState('Bhagatpur Village')
  const [searchQuery, setSearchQuery] = useState('')
  const { user, profile, isOfficer, signOut } = useAuth()
  const navigate = useNavigate()

  const firstName = profile?.full_name?.split(' ')[0] || user?.email?.split('@')[0] || 'User'

  const handleSignOut = async () => {
    await signOut()
    navigate('/logout')
  }

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="flex items-center justify-between px-4 py-5 border-b border-forest-800">
        <VillagePulseLogo collapsed={collapsed} />
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="hidden lg:flex items-center justify-center w-7 h-7 rounded-lg text-green-fresh hover:bg-forest-800 transition-colors"
        >
          {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>
      </div>

      {/* Quick Report CTA for logged-in users */}
      <div className="px-3 pt-4 pb-1">
        <Link
          to="/report"
          onClick={() => setMobileOpen(false)}
          className={cn(
            'flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-gold-muted text-white font-semibold text-xs hover:bg-gold-soft transition-colors shadow-sm',
            collapsed ? 'justify-center px-2' : ''
          )}
          title="Report a Village Issue"
        >
          <PlusCircle size={16} className="shrink-0" />
          {!collapsed && <span>Report an Issue</span>}
        </Link>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-3 overflow-y-auto space-y-0.5">
        {!collapsed && (
          <p className="text-2xs text-green-fresh/40 font-semibold tracking-widest px-3 mb-2 uppercase">Main</p>
        )}
        {NAV_MAIN.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              cn('sidebar-nav-item', isActive ? 'active' : '', collapsed ? 'justify-center px-2' : '')
            }
            title={collapsed ? label : undefined}
          >
            <Icon size={18} className="shrink-0" />
            {!collapsed && <span className="truncate">{label}</span>}
          </NavLink>
        ))}

        {isOfficer && (
          <div className="pt-4">
            {!collapsed && (
              <p className="text-2xs text-green-fresh/40 font-semibold tracking-widest px-3 mb-2 uppercase">Administration</p>
            )}
            {NAV_ADMIN.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  cn('sidebar-nav-item', isActive ? 'active' : '', collapsed ? 'justify-center px-2' : '')
                }
                title={collapsed ? label : undefined}
              >
                <Icon size={18} className="shrink-0" />
                {!collapsed && <span className="truncate">{label}</span>}
              </NavLink>
            ))}
          </div>
        )}
      </nav>

      {/* User info at bottom */}
      <div className={cn('border-t border-forest-800 p-3', collapsed ? 'flex justify-center' : '')}>
        {collapsed ? (
          <div className="w-8 h-8 rounded-full bg-green-secondary flex items-center justify-center cursor-pointer"
            onClick={handleSignOut} title="Sign Out">
            <User size={15} className="text-white" />
          </div>
        ) : (
          <div className="px-2 py-2 rounded-lg">
            <p className="text-xs font-semibold text-white truncate">{profile?.full_name || user?.email}</p>
            <p className="text-2xs text-green-fresh/60 truncate mt-0.5">{profile?.role || 'Citizen'}</p>
            <button
              onClick={handleSignOut}
              className="mt-2 flex items-center gap-1.5 text-2xs text-green-fresh/60 hover:text-white transition-colors"
            >
              <LogOut size={12} /> Sign Out
            </button>
          </div>
        )}
      </div>
    </div>
  )

  return (
    <div className="flex h-screen bg-ivory-cream overflow-hidden">
      {/* Desktop Sidebar */}
      <aside className={cn(
        'hidden lg:flex flex-col bg-forest-900 transition-all duration-300 ease-in-out shrink-0 shadow-sidebar',
        collapsed ? 'w-16' : 'w-60'
      )}>
        <SidebarContent />
      </aside>

      {/* Mobile Sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-10 flex flex-col w-64 h-full bg-forest-900 shadow-modal animate-slide-in-left">
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Header */}
        <header className="h-14 bg-white border-b border-gray-100 flex items-center px-4 gap-3 shrink-0 z-10 shadow-sm">
          <button className="lg:hidden p-2 rounded-lg hover:bg-gray-100 text-charcoal" onClick={() => setMobileOpen(true)}>
            <Menu size={20} />
          </button>

          {/* Village Selector */}
          <select
            value={selectedVillage}
            onChange={e => setSelectedVillage(e.target.value)}
            className="hidden sm:block px-3 py-1.5 rounded-lg border border-gray-200 bg-ivory-cream text-xs font-semibold text-charcoal focus:outline-none focus:ring-2 focus:ring-forest-900"
          >
            <option>Bhagatpur Village</option>
            <option>Rampur Village</option>
            <option>Deograh Village</option>
          </select>

          {/* Search */}
          <div className="flex-1 max-w-xs hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg border border-gray-200 bg-ivory-cream">
            <Search size={14} className="text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search anything..."
              className="bg-transparent text-xs text-charcoal focus:outline-none w-full"
            />
          </div>

          <div className="flex-1" />

          {/* Reporting Period */}
          <div className="hidden xl:flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 text-xs text-gray-600 bg-white">
            <Calendar size={13} className="text-gray-400" />
            <span>Jan 2025 - Mar 2025</span>
          </div>

          {/* Report Issue Quick Button */}
          <Link
            to="/report"
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-forest-900 text-white text-xs font-medium hover:bg-forest-800 transition-colors"
          >
            <PlusCircle size={13} /> Report Issue
          </Link>

          {/* Notifications */}
          <button
            onClick={() => navigate('/issues')}
            className="relative p-2 rounded-lg hover:bg-gray-100 text-charcoal transition-colors"
            title="View Notifications & Issues"
          >
            <Bell size={18} />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-red-500" />
          </button>

          {/* Account Menu */}
          <div className="relative">
            <button
              onClick={() => setAccountOpen(!accountOpen)}
              className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-gray-100 transition-colors"
            >
              {profile?.role === 'District Planner' ? (
                <img
                  src="/images/district-planner-avatar.jpg"
                  alt="District Planner"
                  className="w-7 h-7 rounded-full object-cover border border-green-sage"
                />
              ) : (
                <div className="w-7 h-7 rounded-full bg-forest-900 flex items-center justify-center">
                  <span className="text-white text-xs font-bold">{firstName[0]?.toUpperCase()}</span>
                </div>
              )}
              <div className="hidden sm:block text-left">
                <p className="text-2xs text-gray-400 leading-none">Hello, {firstName}</p>
                <p className="text-xs font-semibold text-charcoal leading-tight">{profile?.role || 'Account'} ▾</p>
              </div>
            </button>

            {accountOpen && (
              <div className="absolute right-0 top-full mt-2 w-64 bg-white rounded-xl shadow-modal border border-gray-100 z-50 overflow-hidden animate-fade-in">
                <div className="px-4 py-3 bg-forest-50 border-b border-gray-100">
                  <p className="font-semibold text-sm text-charcoal">{profile?.full_name || 'User'}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{user?.email}</p>
                  <span className="inline-block mt-1.5 px-2 py-0.5 bg-forest-900 text-white text-2xs rounded-full">
                    {profile?.role || 'Citizen'}
                  </span>
                </div>
                <div className="p-2">
                  <button
                    onClick={() => { setAccountOpen(false); navigate('/report') }}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-charcoal hover:bg-gray-100 transition-colors"
                  >
                    <PlusCircle size={15} className="text-gold-muted" /> Report an Issue
                  </button>
                  {isOfficer && (
                    <button
                      onClick={() => { setAccountOpen(false); navigate('/surveys/new') }}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-charcoal hover:bg-gray-100 transition-colors"
                    >
                      <PlusCircle size={15} className="text-green-secondary" /> Add Village Survey
                    </button>
                  )}
                  <button
                    onClick={() => { setAccountOpen(false); navigate('/issues') }}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-charcoal hover:bg-gray-100 transition-colors"
                  >
                    <ClipboardList size={15} className="text-blue-500" /> Manage Issues
                  </button>
                  <div className="border-t border-gray-100 mt-1 pt-1">
                    <button
                      onClick={() => { setAccountOpen(false); handleSignOut() }}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-red-600 hover:bg-red-50 transition-colors"
                    >
                      <LogOut size={15} /> Sign Out
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto" onClick={() => setAccountOpen(false)}>
          <Outlet />
        </main>
      </div>
    </div>
  )
}
