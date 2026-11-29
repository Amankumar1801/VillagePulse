import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import {
  Eye, EyeOff, Mail, Lock, AlertCircle, CheckCircle2, ArrowLeft,
  BarChart2, Users, Target, ArrowRight
} from 'lucide-react'

type ViewMode = 'login' | 'register' | 'forgot' | 'sent'

const ROLES = ['District Planner', 'Block Officer', 'Panchayat Secretary', 'Field Surveyor', 'Citizen'] as const

const FEATURES = [
  {
    icon: BarChart2,
    title: 'Track Development',
    desc: "Understand your village's progress",
  },
  {
    icon: Users,
    title: 'Report Local Issues',
    desc: 'Raise and track community problems',
  },
  {
    icon: Target,
    title: 'Plan Better Interventions',
    desc: 'Use data and AI for greater impact',
  },
]

export default function AuthPage() {
  const navigate = useNavigate()
  const [view, setView] = useState<ViewMode>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [rememberMe, setRememberMe] = useState(true)
  const [showPwd, setShowPwd] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // Register form
  const [regForm, setRegForm] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPwd: '',
    role: 'Citizen' as typeof ROLES[number],
    organization: '',
    block: '',
  })

  const clearErr = () => setError('')

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault()
    clearErr()
    if (!email.trim() || !password) {
      setError('Please enter your email address and password.')
      return
    }
    setLoading(true)
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    setLoading(false)
    if (error) {
      setError(error.message)
      return
    }
    navigate('/dashboard')
  }

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault()
    clearErr()
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.')
      return
    }
    setLoading(true)
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/login`,
    })
    setLoading(false)
    if (error) {
      setError(error.message)
      return
    }
    setSuccess('Password reset link sent to your email.')
    setView('sent')
  }

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    clearErr()
    if (regForm.password !== regForm.confirmPwd) {
      setError('Passwords do not match.')
      return
    }
    if (regForm.password.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }
    setLoading(true)
    const { error } = await supabase.auth.signUp({
      email: regForm.email.trim(),
      password: regForm.password,
      options: {
        data: {
          full_name: regForm.fullName.trim(),
          role: regForm.role,
          organization: regForm.organization.trim(),
          block: regForm.block.trim(),
        },
      },
    })
    setLoading(false)
    if (error) {
      setError(error.message)
      return
    }
    setSuccess('Account created! Check your email to confirm, then sign in.')
    setView('sent')
  }

  return (
    <div className="min-h-screen relative flex items-center justify-center overflow-hidden font-inter bg-[#102D24]">
      {/* Full-bleed rural sunrise backdrop */}
      <img
        src="/images/login-rural-bg.jpg"
        alt="Indian village sunrise landscape"
        className="absolute inset-0 w-full h-full object-cover object-center"
      />

      {/* Forest-green atmospheric gradient overlay */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(90deg, rgba(16,45,36,0.86) 0%, rgba(16,45,36,0.68) 34%, rgba(16,45,36,0.18) 62%, rgba(255,255,255,0.06) 100%)',
        }}
      />

      {/* Subtle topographic contour lines bottom-left */}
      <svg
        viewBox="0 0 600 220"
        className="absolute bottom-0 left-0 w-[520px] opacity-20 pointer-events-none"
      >
        {[40, 75, 110, 145, 180].map((y, idx) => (
          <path
            key={idx}
            d={`M0,${y} Q150,${y - 35 + idx * 6} 300,${y + 12} T600,${y - 8}`}
            fill="none"
            stroke="#D8E7D2"
            strokeWidth="1.2"
          />
        ))}
      </svg>

      {/* Main Split Container */}
      <div className="relative z-10 w-full max-w-6xl mx-auto px-6 sm:px-10 py-10 grid lg:grid-cols-12 gap-10 items-center">
        {/* ── LEFT COLUMN: Branding & Value Props ── */}
        <div className="hidden lg:flex lg:col-span-6 flex-col justify-center space-y-7 text-white pr-4">
          {/* Custom VillagePulse Sun + Pulse + Leaf Logo */}
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-white/10 backdrop-blur-sm border border-white/15 flex items-center justify-center shrink-0">
              <svg viewBox="0 0 48 48" className="w-9 h-9">
                <circle cx="24" cy="22" r="12" fill="#F2B134" />
                <path
                  d="M8 28 Q16 32 24 28 T40 28"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
                <path
                  d="M11 23 L17 23 L20 17 L24 27 L28 19 L31 23 L37 23"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M14 35 C20 30, 30 30, 36 35 C30 37, 20 37, 14 35 Z"
                  fill="#4CAF50"
                />
              </svg>
            </div>
            <div>
              <p className="font-manrope font-extrabold text-3xl tracking-tight leading-none">
                <span className="text-white">Village</span>
                <span className="text-[#F2C14E]">Pulse</span>
              </p>
              <p className="text-[10px] tracking-[0.22em] text-white/80 font-semibold uppercase mt-1.5">
                Rural Development Intelligence
              </p>
            </div>
          </div>

          {/* Gold accent bar */}
          <div className="w-16 h-0.5 bg-[#E0A94F]" />

          {/* Main Headline */}
          <h1 className="font-manrope font-bold text-[42px] leading-[1.15] tracking-tight text-white">
            Empowering
            <br />
            Rural Development
            <br />
            with Data, People
            <br />
            and <span className="text-[#F2C14E]">Technology.</span>
          </h1>

          {/* 3 Feature Items */}
          <div className="space-y-4 pt-2">
            {FEATURES.map(f => {
              const Icon = f.icon
              return (
                <div key={f.title} className="flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-[#D8E7D2] text-[#163B2E] flex items-center justify-center shrink-0 shadow-sm">
                    <Icon size={20} strokeWidth={2} />
                  </div>
                  <div>
                    <p className="font-manrope font-bold text-sm text-white leading-snug">{f.title}</p>
                    <p className="text-xs text-white/75">{f.desc}</p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* ── RIGHT COLUMN: Floating Login Card ── */}
        <div className="lg:col-span-6 flex justify-center lg:justify-end">
          <div className="w-full max-w-[440px] rounded-[24px] bg-[#FAF8F4]/95 backdrop-blur-md shadow-2xl border border-white/70 relative overflow-hidden">
            <div className="p-8 sm:p-10 pb-14 relative z-10">
              {/* Mobile Logo */}
              <div className="lg:hidden flex items-center justify-center gap-2 mb-6">
                <p className="font-manrope font-extrabold text-2xl">
                  <span className="text-[#163B2E]">Village</span>
                  <span className="text-[#C88C45]">Pulse</span>
                </p>
              </div>

              {/* Error / Success */}
              {error && (
                <div className="flex items-start gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 mb-4">
                  <AlertCircle size={15} className="shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}
              {success && (
                <div className="flex items-start gap-2 p-3 rounded-xl bg-green-50 border border-green-200 text-xs text-green-700 mb-4">
                  <CheckCircle2 size={15} className="shrink-0 mt-0.5" />
                  <span>{success}</span>
                </div>
              )}

              {/* ── VIEW 1: LOGIN ── */}
              {view === 'login' && (
                <div className="animate-fade-in">
                  <div className="text-center mb-7">
                    <h2 className="font-manrope font-extrabold text-[28px] text-[#163B2E] leading-tight">
                      Welcome Back <span className="inline-block">👋</span>
                    </h2>
                    <p className="text-sm text-gray-500 mt-1">
                      Sign in to your VillagePulse account
                    </p>
                  </div>

                  <form onSubmit={handleSignIn} className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#252925] mb-1.5">
                        Email address
                      </label>
                      <div className="relative">
                        <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                        <input
                          type="email"
                          required
                          value={email}
                          onChange={e => { setEmail(e.target.value); clearErr() }}
                          placeholder="you@example.com"
                          className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 bg-white text-sm text-[#252925] placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#163B2E] transition-all"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#252925] mb-1.5">
                        Password
                      </label>
                      <div className="relative">
                        <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                        <input
                          type={showPwd ? 'text' : 'password'}
                          required
                          value={password}
                          onChange={e => { setPassword(e.target.value); clearErr() }}
                          placeholder="••••••••••"
                          className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-gray-200 bg-white text-sm text-[#252925] placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#163B2E] transition-all"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPwd(!showPwd)}
                          className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                          aria-label="Toggle password visibility"
                        >
                          {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs pt-0.5">
                      <label className="flex items-center gap-2 cursor-pointer text-[#252925] font-medium">
                        <input
                          type="checkbox"
                          checked={rememberMe}
                          onChange={e => setRememberMe(e.target.checked)}
                          className="w-4 h-4 rounded accent-[#163B2E]"
                        />
                        <span>Remember me</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => { setView('forgot'); clearErr() }}
                        className="text-[#163B2E] font-semibold hover:underline"
                      >
                        Forgot password?
                      </button>
                    </div>

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full py-3 rounded-xl text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-md hover:opacity-95 disabled:opacity-60 transition-all mt-1"
                      style={{ background: 'linear-gradient(90deg, #215E40 0%, #102D24 100%)' }}
                    >
                      {loading ? (
                        <div className="w-4 h-4 border-2 border-white/50 border-t-white rounded-full animate-spin" />
                      ) : (
                        <>
                          Login <ArrowRight size={16} />
                        </>
                      )}
                    </button>
                  </form>

                  <p className="text-center text-xs text-gray-500 mt-6">
                    Don&apos;t have an account?{' '}
                    <button
                      type="button"
                      onClick={() => { setView('register'); clearErr() }}
                      className="text-[#163B2E] font-bold hover:underline"
                    >
                      Register
                    </button>
                  </p>
                </div>
              )}

              {/* ── VIEW 2: REGISTER ── */}
              {view === 'register' && (
                <div className="animate-fade-in">
                  <button
                    type="button"
                    onClick={() => { setView('login'); clearErr() }}
                    className="flex items-center gap-1 text-xs text-gray-500 hover:text-[#163B2E] mb-4"
                  >
                    <ArrowLeft size={14} /> Back to Login
                  </button>
                  <h2 className="font-manrope font-bold text-2xl text-[#163B2E] mb-1">Create Account</h2>
                  <p className="text-xs text-gray-500 mb-4">Join VillagePulse to track rural development.</p>

                  <form onSubmit={handleRegister} className="space-y-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#252925] mb-1">Full Name *</label>
                      <input
                        type="text"
                        required
                        value={regForm.fullName}
                        onChange={e => setRegForm(f => ({ ...f, fullName: e.target.value }))}
                        placeholder="Ramesh Kumar"
                        className="w-full px-3.5 py-2 rounded-xl border border-gray-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#163B2E]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#252925] mb-1">Email *</label>
                      <input
                        type="email"
                        required
                        value={regForm.email}
                        onChange={e => setRegForm(f => ({ ...f, email: e.target.value }))}
                        placeholder="you@example.com"
                        className="w-full px-3.5 py-2 rounded-xl border border-gray-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#163B2E]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#252925] mb-1">Role *</label>
                      <select
                        value={regForm.role}
                        onChange={e => setRegForm(f => ({ ...f, role: e.target.value as typeof regForm.role }))}
                        className="w-full px-3.5 py-2 rounded-xl border border-gray-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#163B2E]"
                      >
                        {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
                      </select>
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-xs font-semibold text-[#252925] mb-1">Password *</label>
                        <input
                          type="password"
                          required
                          value={regForm.password}
                          onChange={e => setRegForm(f => ({ ...f, password: e.target.value }))}
                          placeholder="Min 8 chars"
                          className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#163B2E]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#252925] mb-1">Confirm *</label>
                        <input
                          type="password"
                          required
                          value={regForm.confirmPwd}
                          onChange={e => setRegForm(f => ({ ...f, confirmPwd: e.target.value }))}
                          placeholder="Repeat"
                          className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#163B2E]"
                        />
                      </div>
                    </div>
                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full py-2.5 rounded-xl text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-md disabled:opacity-60"
                      style={{ background: 'linear-gradient(90deg, #215E40 0%, #102D24 100%)' }}
                    >
                      {loading ? 'Creating…' : <>Create Account <ArrowRight size={15} /></>}
                    </button>
                  </form>
                </div>
              )}

              {/* ── VIEW 3: FORGOT PASSWORD ── */}
              {view === 'forgot' && (
                <div className="animate-fade-in">
                  <button
                    type="button"
                    onClick={() => { setView('login'); clearErr() }}
                    className="flex items-center gap-1 text-xs text-gray-500 hover:text-[#163B2E] mb-4"
                  >
                    <ArrowLeft size={14} /> Back to Login
                  </button>
                  <h2 className="font-manrope font-bold text-2xl text-[#163B2E] mb-1">Reset Password</h2>
                  <p className="text-xs text-gray-500 mb-5">Enter your email to receive a password reset link.</p>
                  <form onSubmit={handleForgotPassword} className="space-y-4">
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full px-4 py-2.5 rounded-xl border border-gray-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#163B2E]"
                    />
                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full py-3 rounded-xl text-white font-semibold text-sm shadow-md disabled:opacity-60"
                      style={{ background: 'linear-gradient(90deg, #215E40 0%, #102D24 100%)' }}
                    >
                      {loading ? 'Sending…' : 'Send Reset Link'}
                    </button>
                  </form>
                </div>
              )}

              {/* ── VIEW 4: EMAIL SENT ── */}
              {view === 'sent' && (
                <div className="text-center py-6 animate-fade-in space-y-4">
                  <div className="w-14 h-14 rounded-full bg-green-100 flex items-center justify-center mx-auto">
                    <CheckCircle2 size={28} className="text-green-700" />
                  </div>
                  <h2 className="font-manrope font-bold text-xl text-[#163B2E]">Check your email</h2>
                  <p className="text-xs text-gray-500">{success}</p>
                  <button
                    type="button"
                    onClick={() => { setView('login'); setSuccess(''); clearErr() }}
                    className="w-full py-2.5 rounded-xl text-white font-semibold text-sm"
                    style={{ background: 'linear-gradient(90deg, #215E40 0%, #102D24 100%)' }}
                  >
                    Back to Login
                  </button>
                </div>
              )}
            </div>

            {/* Subtle light-sage village & trees silhouette at bottom of card */}
            <svg
              viewBox="0 0 440 52"
              className="w-full h-12 absolute bottom-0 left-0 pointer-events-none opacity-45"
              preserveAspectRatio="none"
            >
              <path
                d="M0,52 L0,36 Q60,26 120,34 T240,32 T360,34 T440,30 L440,52 Z"
                fill="#D8E7D2"
              />
              <circle cx="38" cy="28" r="9" fill="#BBD6B3" />
              <circle cx="52" cy="31" r="7" fill="#C7DEC0" />
              <circle cx="115" cy="27" r="10" fill="#BBD6B3" />
              <rect x="64" y="34" width="16" height="10" fill="#BBD6B3" />
              <polygon points="62,34 72,27 82,34" fill="#A5C79B" />
              <rect x="330" y="34" width="18" height="10" fill="#BBD6B3" />
              <polygon points="328,34 339,26 350,34" fill="#A5C79B" />
              <polygon points="378,38 386,16 394,38" fill="#A5C79B" />
              <circle cx="408" cy="29" r="9" fill="#BBD6B3" />
            </svg>
          </div>
        </div>
      </div>
    </div>
  )
}
