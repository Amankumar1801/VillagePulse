import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { AnimatedNumber, PulseLineMotif } from '../components/motion/MotionPrimitives'
import {
  BarChart3, MapPin, Users, Target, Layers, ChevronDown,
  ArrowRight, Sparkles, SlidersHorizontal, ShieldCheck,
  Droplets, Plus, GraduationCap, Sprout
} from 'lucide-react'

const WORKFLOW_STEPS = [
  { icon: BarChart3, title: 'Measure', desc: 'Track development across key sectors' },
  { icon: Users, title: 'Report', desc: 'Raise and track local issues' },
  { icon: Target, title: 'Prioritize', desc: 'Identify key areas that need attention' },
  { icon: Layers, title: 'Explore', desc: 'Simulate solutions and plan better interventions' },
]

const CAPABILITY_CARDS = [
  {
    icon: BarChart3,
    title: 'Development Analytics',
    desc: 'Track RDI and sector performance with rich visualizations',
  },
  {
    icon: MapPin,
    title: 'Geographic Intelligence',
    desc: 'Visualize community issues on interactive village maps',
  },
  {
    icon: Users,
    title: 'Citizen Reporting',
    desc: 'Enable villagers to report, track and resolve local issues',
  },
  {
    icon: Sparkles,
    title: 'AI-Assisted Insights',
    desc: 'Get data-driven recommendations for development',
  },
  {
    icon: SlidersHorizontal,
    title: 'Intervention Simulation',
    desc: 'Test "what-if" scenarios to improve the RDI score',
  },
  {
    icon: ShieldCheck,
    title: 'Accountability & Transparency',
    desc: 'Track actions, monitor progress and ensure community trust',
  },
]

const RDI_BARS = [
  { h: 16, color: '#D8B45A' },
  { h: 24, color: '#D8B45A' },
  { h: 34, color: '#D2CE5E' },
  { h: 46, color: '#9FD96B' },
  { h: 60, color: '#78D46B' },
  { h: 74, color: '#58C46A' },
  { h: 90, color: '#42AE61' },
]

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#F5F1E8] font-inter text-[#252925] overflow-x-hidden">
      {/* ── HERO SECTION WITH TRANSPARENT TOP NAV ── */}
      <section className="relative min-h-[650px] lg:min-h-[690px] flex flex-col justify-between overflow-hidden bg-[#102D24]">
        {/* Full-bleed Indian village valley backdrop */}
        <img
          src="/images/landing-hero-bg.jpg"
          alt="Scenic Indian village valley at sunrise"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />

        {/* Forest-green atmospheric gradient overlay */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(95deg, rgba(16,45,36,0.90) 0%, rgba(16,45,36,0.74) 36%, rgba(16,45,36,0.28) 65%, rgba(16,45,36,0.18) 100%)',
          }}
        />
        <div
          className="absolute inset-x-0 top-0 h-24"
          style={{
            background: 'linear-gradient(180deg, rgba(16,45,36,0.78) 0%, rgba(16,45,36,0) 100%)',
          }}
        />

        {/* ── TOP NAVIGATION ── */}
        <header className="relative z-20 max-w-7xl mx-auto w-full px-6 sm:px-8 pt-4 pb-2 flex items-center justify-between gap-6">
          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            <div className="w-9 h-9 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center">
              <svg viewBox="0 0 48 48" className="w-7 h-7">
                <circle cx="24" cy="22" r="12" fill="#F2B134" />
                <path d="M11 23 L17 23 L20 17 L24 27 L28 19 L31 23 L37 23" fill="none" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M14 35 C20 30, 30 30, 36 35 C30 37, 20 37, 14 35 Z" fill="#4CAF50" />
              </svg>
            </div>
            <span className="font-manrope font-extrabold text-xl tracking-tight text-white">
              Village<span className="text-[#F2C14E]">Pulse</span>
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-white/90">
            <a href="#workflow" className="flex items-center gap-1 hover:text-[#F2C14E] transition-colors">
              Platform <ChevronDown size={14} />
            </a>
            <a href="#features" className="hover:text-[#F2C14E] transition-colors">Features</a>
            <a href="#features" className="hover:text-[#F2C14E] transition-colors">Impact</a>
            <Link to="/report" className="hover:text-[#F2C14E] transition-colors">About</Link>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              to="/login"
              className="px-4 py-2 rounded-xl border border-white/35 bg-[#163B2E]/60 text-white text-xs sm:text-sm font-semibold hover:bg-white/15 transition-colors"
            >
              Login
            </Link>
            <Link
              to="/login"
              className="px-4 py-2 rounded-xl bg-white text-[#163B2E] text-xs sm:text-sm font-bold flex items-center gap-1.5 hover:bg-[#D8E7D2] transition-colors shadow-sm"
            >
              Get Started <ArrowRight size={14} />
            </Link>
          </div>
        </header>

        {/* ── HERO CONTENT ── */}
        <div className="relative z-10 max-w-7xl mx-auto w-full px-6 sm:px-8 pt-8 pb-24 grid lg:grid-cols-12 gap-8 items-center">
          {/* Left Text */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
            className="lg:col-span-6 space-y-5"
          >
            <h1 className="font-manrope font-extrabold text-5xl sm:text-6xl lg:text-[64px] leading-[1.03] tracking-tight text-white">
              Village<span className="text-[#F2C14E]">Pulse</span>
            </h1>

            <p className="text-lg sm:text-[21px] font-medium text-white/95 leading-snug max-w-xl">
              Rural Development Intelligence &amp; Community Reporting Platform
            </p>

            <div className="space-y-3">
              <p className="text-base sm:text-lg italic text-white/85 font-normal">
                From scattered problems to informed development.
              </p>
              <div className="w-12 h-0.5 bg-[#E0A94F]" />
            </div>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <Link
                to="/dashboard"
                className="px-6 py-3 rounded-full font-semibold text-sm text-[#102D24] flex items-center gap-2 shadow-lg hover:brightness-105 transition-all"
                style={{ background: 'linear-gradient(90deg, #9BF09B 0%, #52C478 100%)' }}
              >
                Explore Platform <ArrowRight size={16} />
              </Link>
              <Link
                to="/report"
                className="px-6 py-3 rounded-full bg-[#FAF8F4] text-[#163B2E] font-semibold text-sm flex items-center gap-2 shadow-lg hover:bg-[#D8E7D2] transition-colors"
              >
                <MapPin size={16} className="text-[#163B2E]" /> Report an Issue
              </Link>
            </div>
            <PulseLineMotif light className="max-w-xs opacity-75 pt-1" />
          </motion.div>

          {/* Right Floating RDI Card + Geographic Markers */}
          <div className="lg:col-span-6 relative h-[320px] sm:h-[360px] hidden md:block">
            {/* Connecting glowing arcs */}
            <svg viewBox="0 0 560 320" className="absolute inset-0 w-full h-full pointer-events-none">
              <defs>
                <filter id="glow">
                  <feGaussianBlur stdDeviation="2.5" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>
              <path
                d="M 85 260 Q 170 155 245 205 T 375 150 T 495 160"
                fill="none"
                stroke="#7BE495"
                strokeWidth="2"
                strokeDasharray="4 4"
                filter="url(#glow)"
                opacity="0.85"
              />
              <path
                d="M 110 230 Q 200 205 265 245 T 435 170"
                fill="none"
                stroke="#A8F5BA"
                strokeWidth="1.5"
                opacity="0.65"
              />
            </svg>

            {/* Floating RDI Analytics Glass Card */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.12, ease: 'easeOut' }}
              className="absolute left-4 sm:left-8 top-4 w-[250px] rounded-2xl p-4 text-white border border-white/25 shadow-2xl backdrop-blur-md"
              style={{
                background: 'linear-gradient(145deg, rgba(16,45,36,0.82) 0%, rgba(28,84,56,0.72) 100%)',
                transform: 'perspective(900px) rotateY(-6deg) rotateX(2deg)',
              }}
            >
              <p className="text-xs font-semibold text-white/85">RDI</p>
              <div className="flex items-baseline gap-1.5 mt-0.5">
                <AnimatedNumber value={50.7} decimals={1} className="font-manrope font-extrabold text-4xl tracking-tight text-white" />
                <span className="text-sm text-white/75 font-medium">/ 100</span>
              </div>
              <p className="text-[11px] text-[#7BE495] font-medium mt-1">
                ▲ +7.6 <span className="text-white/70">(vs previous period)</span>
              </p>

              {/* Ascending mini bar chart */}
              <div className="flex items-end gap-2 h-16 mt-3 pt-2 border-t border-white/10">
                {RDI_BARS.map((bar, idx) => (
                  <div
                    key={idx}
                    className="flex-1 rounded-t-sm"
                    style={{ height: `${bar.h}%`, backgroundColor: bar.color }}
                  />
                ))}
              </div>
            </motion.div>

            {/* Geographic Pin Markers */}
            {[
              { left: '14%', top: '62%', Icon: Droplets },
              { left: '24%', top: '56%', Icon: Plus },
              { left: '43%', top: '34%', Icon: Plus },
              { left: '65%', top: '28%', Icon: GraduationCap },
              { left: '84%', top: '24%', Icon: Sprout },
            ].map((pin, idx) => {
              const Icon = pin.Icon
              return (
                <div
                  key={idx}
                  className="absolute flex flex-col items-center"
                  style={{ left: pin.left, top: pin.top }}
                >
                  <div className="w-9 h-9 rounded-full bg-[#163B2E]/90 border-2 border-[#7BE495] flex items-center justify-center text-white shadow-[0_0_16px_rgba(123,228,149,0.7)]">
                    <Icon size={16} />
                  </div>
                  <div className="w-0.5 h-4 bg-gradient-to-b from-[#7BE495] to-transparent" />
                  <div className="w-2.5 h-2.5 rounded-full bg-[#7BE495] shadow-[0_0_12px_#7BE495]" />
                </div>
              )
            })}
          </div>
        </div>

        {/* Curved Organic Wave Divider into Workflow Strip */}
        <div className="relative z-10 w-full -mb-px">
          <svg viewBox="0 0 1440 70" className="w-full h-12 sm:h-16 block" preserveAspectRatio="none">
            <path
              d="M0,45 Q240,0 520,38 T1060,26 T1440,42 L1440,70 L0,70 Z"
              fill="#FAF8F4"
            />
          </svg>
        </div>
      </section>

      {/* ── 4-PART WORKFLOW STRIP (Measure, Report, Prioritize, Explore) ── */}
      <section id="workflow" className="bg-[#FAF8F4] border-b border-[#E7E2D6] py-6">
        <div className="max-w-7xl mx-auto px-6 sm:px-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {WORKFLOW_STEPS.map(({ icon: Icon, title, desc }) => (
            <div key={title} className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-[#E3EFE0] text-[#163B2E] flex items-center justify-center shrink-0">
                <Icon size={22} strokeWidth={2} />
              </div>
              <div>
                <h3 className="font-manrope font-bold text-base text-[#163B2E]">{title}</h3>
                <p className="text-xs text-gray-600 leading-snug mt-0.5">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── COMPREHENSIVE PLATFORM SECTION (6 CARDS) ── */}
      <section id="features" className="py-14 bg-[#F5F1E8]">
        <div className="max-w-7xl mx-auto px-6 sm:px-8">
          {/* Decorative leaf & gold divider */}
          <div className="flex items-center justify-center gap-3 mb-4">
            <div className="w-12 h-px bg-[#D6C5A3]" />
            <Sprout size={18} className="text-[#4B8A5B]" />
            <div className="w-12 h-px bg-[#D6C5A3]" />
          </div>

          <div className="text-center max-w-2xl mx-auto mb-10">
            <p className="font-manrope font-semibold text-xl sm:text-2xl text-[#252925]">
              A Comprehensive Platform for
            </p>
            <h2 className="font-manrope font-extrabold text-2xl sm:text-3xl text-[#163B2E] mt-1">
              Smarter &amp; More Inclusive Village Development
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
            {CAPABILITY_CARDS.map(({ icon: Icon, title, desc }) => (
              <div
                key={title}
                className="relative bg-white rounded-2xl p-5 pb-12 border border-[#E6E2D8] shadow-sm hover:shadow-md hover:border-[#B9D4B0] transition-all overflow-hidden flex flex-col"
              >
                <div className="w-10 h-10 rounded-xl bg-[#E6F1E3] text-[#163B2E] flex items-center justify-center mb-3.5">
                  <Icon size={20} />
                </div>
                <h3 className="font-manrope font-bold text-sm text-[#163B2E] leading-snug mb-2">
                  {title}
                </h3>
                <p className="text-xs text-gray-500 leading-relaxed">
                  {desc}
                </p>

                {/* Subtle bottom rural silhouette */}
                <svg
                  viewBox="0 0 180 34"
                  className="w-full h-8 absolute bottom-0 left-0 pointer-events-none opacity-65"
                  preserveAspectRatio="none"
                >
                  <path d="M0,34 L0,22 Q45,14 90,22 T180,18 L180,34 Z" fill="#E4EFE0" />
                  <circle cx="24" cy="18" r="5" fill="#C4DBC0" />
                  <rect x="34" y="21" width="10" height="7" fill="#C4DBC0" />
                  <polygon points="32,21 39,16 46,21" fill="#AECDA8" />
                  <circle cx="145" cy="17" r="6" fill="#C4DBC0" />
                  <circle cx="158" cy="20" r="4" fill="#D2E4CE" />
                </svg>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer className="bg-[#102D24] py-6 border-t border-[#1D4B3C]">
        <div className="max-w-7xl mx-auto px-6 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/70">
          <span className="font-manrope font-bold text-white">
            Village<span className="text-[#F2C14E]">Pulse</span>
          </span>
          <p>© {new Date().getFullYear()} VillagePulse • Rural Development Intelligence &amp; Community Reporting Platform</p>
        </div>
      </footer>
    </div>
  )
}
