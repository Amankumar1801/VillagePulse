import { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  HelpCircle, Search, X, ChevronDown, ChevronRight,
  LayoutGrid, Monitor, BarChart3, AlertCircle, Map as MapIcon,
  FlaskConical, FileText, PlayCircle, TrendingUp, ClipboardList,
  Scale, Headphones, Mail, ArrowRight, CheckCircle2
} from 'lucide-react'
import {
  FAQ_CATEGORIES, FAQ_ITEMS, QUICK_GUIDES,
  type FAQCategory, type QuickGuide
} from '../data/faqData'
import { cn } from '../lib/utils'

const CATEGORY_ICONS: Record<FAQCategory, typeof Monitor> = {
  'Platform & Access': Monitor,
  'RDI & Indicators': BarChart3,
  'Reporting Issues': AlertCircle,
  'Maps & Data': MapIcon,
  'Intervention Lab': FlaskConical,
  'Reports & Insights': FileText,
}

const GUIDE_ICONS: Record<string, typeof PlayCircle> = {
  'guide-overview': PlayCircle,
  'guide-rdi': TrendingUp,
  'guide-report': ClipboardList,
  'guide-compare': Scale,
  'guide-lab': FlaskConical,
}

export default function FAQPage() {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<'all' | FAQCategory>('all')
  const [openIds, setOpenIds] = useState<string[]>(['faq-1'])
  const [activeGuide, setActiveGuide] = useState<QuickGuide | null>(null)
  const [supportOpen, setSupportOpen] = useState(false)
  const [supportSubmitted, setSupportSubmitted] = useState(false)
  const [supportSubject, setSupportSubject] = useState('')
  const [supportMessage, setSupportMessage] = useState('')

  const filteredFaqs = useMemo(() => {
    const q = search.trim().toLowerCase()
    return FAQ_ITEMS.filter(item => {
      const matchCategory = selectedCategory === 'all' || item.category === selectedCategory
      if (!matchCategory) return false
      if (!q) return true
      return (
        item.question.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.keywords.some(k => k.toLowerCase().includes(q))
      )
    })
  }, [search, selectedCategory])

  const toggleItem = (id: string) => {
    setOpenIds(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]))
  }

  const resetFilters = () => {
    setSearch('')
    setSelectedCategory('all')
  }

  const handleSupportSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setSupportSubmitted(true)
    setTimeout(() => {
      setSupportOpen(false)
      setSupportSubmitted(false)
      setSupportSubject('')
      setSupportMessage('')
    }, 1800)
  }

  return (
    <div className="p-5 sm:p-6 max-w-[1400px] mx-auto space-y-5 animate-fade-in">
      {/* ── A. PAGE HEADER WITH RESTRAINED RURAL BANNER ── */}
      <div className="relative rounded-2xl overflow-hidden bg-white border border-gray-100 shadow-card p-5 sm:px-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5 relative z-10">
          <div className="w-11 h-11 rounded-2xl bg-[#E6F4EA] text-[#163B2E] flex items-center justify-center shrink-0">
            <HelpCircle size={23} />
          </div>
          <div>
            <h1 className="font-manrope font-extrabold text-2xl sm:text-[28px] text-[#163B2E] leading-tight">
              FAQ &amp; Help
            </h1>
            <p className="text-sm text-gray-500 mt-0.5">
              Find quick answers to common questions about VillagePulse, its features and usage.
            </p>
          </div>
        </div>

        {/* Subtle right-side village landscape accent */}
        <div className="hidden lg:block absolute right-0 top-0 bottom-0 w-96 pointer-events-none">
          <img
            src="/images/landing-hero-bg.jpg"
            alt=""
            className="w-full h-full object-cover object-center opacity-85"
          />
          <div
            className="absolute inset-0"
            style={{ background: 'linear-gradient(90deg, #FFFFFF 0%, rgba(255,255,255,0.65) 35%, rgba(255,255,255,0.05) 100%)' }}
          />
        </div>
      </div>

      {/* ── B. PROMINENT SEARCH BAR ── */}
      <div className="relative">
        <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#163B2E]" />
        <input
          type="text"
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder='Search questions, e.g., "How is RDI calculated?"'
          className="w-full pl-11 pr-11 py-3.5 rounded-2xl border border-[#CFE2C8] bg-white text-sm text-[#252925] placeholder:text-gray-400 shadow-card focus:outline-none focus:ring-2 focus:ring-[#163B2E] transition-all"
        />
        {search && (
          <button
            type="button"
            onClick={() => setSearch('')}
            className="absolute right-4 top-1/2 -translate-y-1/2 p-1 rounded-lg text-gray-400 hover:text-[#163B2E] hover:bg-gray-100"
            aria-label="Clear search"
          >
            <X size={16} />
          </button>
        )}
      </div>

      {/* ── C. CATEGORY NAVIGATION PILLS ── */}
      <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setSelectedCategory('all')}
          className={cn(
            'inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all shrink-0 border',
            selectedCategory === 'all'
              ? 'bg-[#163B2E] text-white border-[#163B2E] shadow-sm'
              : 'bg-white text-[#252925] border-gray-200 hover:border-[#2D8A4E] hover:bg-[#EFF6EC]'
          )}
        >
          <LayoutGrid size={14} />
          <span>All FAQs</span>
        </button>

        {FAQ_CATEGORIES.map(cat => {
          const Icon = CATEGORY_ICONS[cat]
          const active = selectedCategory === cat
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={cn(
                'inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all shrink-0 border',
                active
                  ? 'bg-[#163B2E] text-white border-[#163B2E] shadow-sm'
                  : 'bg-white text-[#252925] border-gray-200 hover:border-[#2D8A4E] hover:bg-[#EFF6EC]'
              )}
            >
              <Icon size={14} className={active ? 'text-[#7BE495]' : 'text-[#2D8A4E]'} />
              <span>{cat}</span>
            </button>
          )
        })}
      </div>

      {/* ── MAIN 2-COLUMN WORKSPACE ── */}
      <div className="grid lg:grid-cols-12 gap-5 items-start">
        {/* LEFT (8/12): FAQ ACCORDION */}
        <div className="lg:col-span-8 space-y-3">
          <div className="flex items-center justify-between px-1">
            <h2 className="font-manrope font-bold text-lg text-[#163B2E]">
              Frequently Asked Questions
              {selectedCategory !== 'all' && (
                <span className="ml-2 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#EFF6EC] text-[#2D8A4E] border border-[#CFE2C8]">
                  {selectedCategory}
                </span>
              )}
            </h2>
            <span className="text-xs font-bold text-[#2D8A4E]">
              {filteredFaqs.length} Question{filteredFaqs.length === 1 ? '' : 's'}
            </span>
          </div>

          {filteredFaqs.length === 0 ? (
            <div className="bg-white rounded-2xl p-10 border border-gray-100 shadow-card text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[#EFF6EC] text-[#2D8A4E] flex items-center justify-center mx-auto">
                <Search size={22} />
              </div>
              <h3 className="font-manrope font-bold text-base text-[#163B2E]">No matching questions found</h3>
              <p className="text-xs text-gray-500 max-w-sm mx-auto">
                Try a different keyword or reset your category filter to browse all {FAQ_ITEMS.length} FAQs.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="px-4 py-2 rounded-xl bg-[#163B2E] text-white text-xs font-bold hover:bg-[#102D24] transition-colors"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredFaqs.map(item => {
                const isOpen = openIds.includes(item.id)
                return (
                  <div
                    key={item.id}
                    className={cn(
                      'rounded-2xl border transition-all overflow-hidden bg-white',
                      isOpen ? 'border-[#9FD1A8] shadow-sm' : 'border-gray-100 shadow-card hover:border-[#CFE2C8]'
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => toggleItem(item.id)}
                      aria-expanded={isOpen}
                      className={cn(
                        'w-full px-5 py-4 flex items-center justify-between gap-3 text-left transition-colors',
                        isOpen ? 'bg-[#EFF6EC]' : 'bg-white hover:bg-[#FAF8F4]'
                      )}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="font-manrope font-extrabold text-sm text-[#2D8A4E] shrink-0">Q</span>
                        <span className="font-manrope font-bold text-sm text-[#163B2E] leading-snug">
                          {item.question}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="hidden sm:inline-block px-2 py-0.5 rounded-full bg-white/80 border border-gray-200 text-[10px] font-semibold text-gray-500">
                          {item.category}
                        </span>
                        <ChevronDown
                          size={17}
                          className={cn(
                            'text-[#163B2E] transition-transform duration-200',
                            isOpen ? 'rotate-180' : ''
                          )}
                        />
                      </div>
                    </button>

                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.2, ease: 'easeOut' }}
                          className="overflow-hidden"
                        >
                          <div className="px-5 py-4 pl-11 bg-[#F7FBF5] border-t border-[#DCEAD6] text-xs sm:text-sm text-[#252925] leading-relaxed">
                            {item.answer}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* RIGHT (4/12): QUICK GUIDES + STILL NEED HELP */}
        <div className="lg:col-span-4 space-y-4">
          {/* E. Quick Guides Panel */}
          <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-card space-y-3">
            <div className="flex items-center gap-2">
              <HelpCircle size={17} className="text-[#2D8A4E]" />
              <h2 className="font-manrope font-bold text-base text-[#163B2E]">Quick Guides</h2>
            </div>

            <div className="space-y-2.5">
              {QUICK_GUIDES.map(guide => {
                const Icon = GUIDE_ICONS[guide.id] || PlayCircle
                return (
                  <button
                    key={guide.id}
                    type="button"
                    onClick={() => setActiveGuide(guide)}
                    className="w-full text-left p-3 rounded-xl bg-[#FAF8F4] hover:bg-[#EFF6EC] border border-gray-100 hover:border-[#CFE2C8] flex items-center justify-between gap-3 transition-colors group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-[#E6F4EA] text-[#2D8A4E] flex items-center justify-center shrink-0">
                        <Icon size={17} />
                      </div>
                      <div className="min-w-0">
                        <p className="font-manrope font-bold text-xs text-[#163B2E] truncate">{guide.title}</p>
                        <p className="text-[11px] text-gray-500 truncate">{guide.subtitle}</p>
                      </div>
                    </div>
                    <ChevronRight size={15} className="text-gray-400 group-hover:text-[#163B2E] shrink-0" />
                  </button>
                )
              })}
            </div>
          </div>

          {/* F. Still Need Help? */}
          <div className="relative rounded-2xl p-5 pb-12 bg-[#EFF6EC] border border-[#CFE2C8] shadow-card overflow-hidden space-y-3">
            <div className="flex items-center gap-2 relative z-10">
              <Headphones size={18} className="text-[#2D8A4E]" />
              <h2 className="font-manrope font-bold text-base text-[#163B2E]">Still Need Help?</h2>
            </div>
            <p className="text-xs text-gray-600 leading-relaxed relative z-10">
              Can&apos;t find what you&apos;re looking for? Reach out to our support team.
            </p>
            <button
              type="button"
              onClick={() => setSupportOpen(true)}
              className="relative z-10 px-4 py-2 rounded-xl bg-white border border-[#B9D4B0] text-[#163B2E] text-xs font-bold inline-flex items-center gap-2 hover:bg-[#D8E7D2] transition-colors shadow-sm"
            >
              <Mail size={14} className="text-[#2D8A4E]" /> Contact Support
            </button>

            {/* Subtle rural silhouette */}
            <svg
              viewBox="0 0 260 44"
              className="w-full h-10 absolute bottom-0 left-0 pointer-events-none opacity-75"
              preserveAspectRatio="none"
            >
              <path d="M0,44 L0,30 Q65,18 130,28 T260,22 L260,44 Z" fill="#D5E7CE" />
              <rect x="190" y="24" width="16" height="10" fill="#BBD6B3" />
              <polygon points="188,24 198,17 208,24" fill="#A2C698" />
              <circle cx="224" cy="24" r="7" fill="#BBD6B3" />
              <circle cx="32" cy="26" r="7" fill="#BBD6B3" />
            </svg>
          </div>
        </div>
      </div>

      {/* ── QUICK GUIDE MODAL ── */}
      <AnimatePresence>
        {activeGuide && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4"
            onClick={() => setActiveGuide(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              onClick={e => e.stopPropagation()}
              className="bg-white rounded-2xl max-w-md w-full p-6 shadow-modal border border-gray-100 space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#2D8A4E]">Quick Guide</span>
                  <h3 className="font-manrope font-extrabold text-xl text-[#163B2E] mt-0.5">{activeGuide.title}</h3>
                  <p className="text-xs text-gray-500">{activeGuide.subtitle}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveGuide(null)}
                  className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="space-y-3">
                {activeGuide.steps.map((step, idx) => (
                  <div key={idx} className="flex items-start gap-3 p-3 rounded-xl bg-[#FAF8F4] border border-gray-100 text-xs text-[#252925]">
                    <span className="w-5 h-5 rounded-full bg-[#163B2E] text-white text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                      {idx + 1}
                    </span>
                    <span className="leading-relaxed">{step}</span>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveGuide(null)}
                  className="px-4 py-2 rounded-xl border border-gray-200 text-xs font-semibold text-gray-600 hover:bg-gray-50"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const dest = activeGuide.route
                    setActiveGuide(null)
                    navigate(dest)
                  }}
                  className="px-4 py-2 rounded-xl bg-[#163B2E] text-white text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[#102D24]"
                >
                  {activeGuide.routeLabel} <ArrowRight size={13} />
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── CONTACT SUPPORT MODAL ── */}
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
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-manrope font-extrabold text-lg text-[#163B2E]">Contact Platform Support</h3>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Need help using VillagePulse, or want to report a local village issue?
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSupportOpen(false)}
                  className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100"
                >
                  <X size={16} />
                </button>
              </div>

              {supportSubmitted ? (
                <div className="py-6 text-center space-y-2">
                  <CheckCircle2 size={36} className="text-[#2D8A4E] mx-auto" />
                  <p className="font-manrope font-bold text-sm text-[#163B2E]">Support Note Recorded</p>
                  <p className="text-xs text-gray-500">Thank you for your feedback.</p>
                </div>
              ) : (
                <form onSubmit={handleSupportSubmit} className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#163B2E] mb-1">Topic</label>
                    <input
                      type="text"
                      required
                      value={supportSubject}
                      onChange={e => setSupportSubject(e.target.value)}
                      placeholder="e.g., Question about survey completeness"
                      className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#163B2E]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#163B2E] mb-1">Message</label>
                    <textarea
                      rows={3}
                      required
                      value={supportMessage}
                      onChange={e => setSupportMessage(e.target.value)}
                      placeholder="Describe how we can help…"
                      className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#163B2E] resize-none"
                    />
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <button
                      type="button"
                      onClick={() => { setSupportOpen(false); navigate('/report') }}
                      className="text-xs font-semibold text-[#2D8A4E] hover:underline"
                    >
                      Report a village issue instead →
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-xl bg-[#163B2E] text-white text-xs font-bold hover:bg-[#102D24]"
                    >
                      Send Message
                    </button>
                  </div>
                </form>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
