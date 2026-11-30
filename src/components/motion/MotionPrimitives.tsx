import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { CheckCircle2, X } from 'lucide-react'
import { cn } from '../../lib/utils'

// ── 1. AnimatedNumber (smooth count-up & value transitions, never fabricated) ──
export function AnimatedNumber({
  value,
  decimals = 0,
  duration = 550,
  className = '',
}: {
  value: number
  decimals?: number
  duration?: number
  className?: string
}) {
  const [display, setDisplay] = useState(value)
  const prevRef = useRef(value)

  useEffect(() => {
    const start = prevRef.current
    const end = value
    if (start === end) {
      setDisplay(end)
      return
    }
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      prevRef.current = end
      setDisplay(end)
      return
    }

    let rafId = 0
    const startTime = performance.now()
    const step = (now: number) => {
      const elapsed = now - startTime
      const t = Math.min(1, elapsed / duration)
      const eased = 1 - Math.pow(1 - t, 3)
      setDisplay(start + (end - start) * eased)
      if (t < 1) {
        rafId = requestAnimationFrame(step)
      } else {
        prevRef.current = end
        setDisplay(end)
      }
    }
    rafId = requestAnimationFrame(step)
    return () => cancelAnimationFrame(rafId)
  }, [value, duration])

  const safeDisplay = typeof display === 'number' && Number.isFinite(display) ? display : 0
  return <span className={className}>{safeDisplay.toFixed(decimals)}</span>
}

// ── 2. RDIRing (circular progress ring with score-based color progression) ────
export function RDIRing({
  score,
  size = 76,
  strokeWidth = 6,
  dark = true,
}: {
  score: number
  size?: number
  strokeWidth?: number
  dark?: boolean
}) {
  const clamped = Math.max(0, Math.min(100, score))
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (clamped / 100) * circumference

  const strokeColor =
    clamped >= 70 ? '#4ADE80' : clamped >= 45 ? '#7BE495' : '#E5A84F'

  return (
    <div className="relative inline-flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={dark ? 'rgba(255,255,255,0.16)' : '#E5E7EB'}
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{
            transition: 'stroke-dashoffset 650ms cubic-bezier(0.22, 1, 0.36, 1), stroke 300ms ease',
            filter: dark ? `drop-shadow(0 0 6px ${strokeColor}66)` : 'none',
          }}
        />
      </svg>
      <span
        className={cn(
          'absolute font-manrope font-extrabold text-sm',
          dark ? 'text-white' : 'text-[#163B2E]'
        )}
      >
        <AnimatedNumber value={clamped} decimals={1} />
      </span>
    </div>
  )
}

// ── 3. PulseLineMotif (signature traveling pulse-line SVG) ────────────────────
export function PulseLineMotif({ className = '', light = false }: { className?: string; light?: boolean }) {
  const baseStroke = light ? 'rgba(123,228,149,0.28)' : 'rgba(45,138,78,0.22)'
  const pulseStroke = light ? '#7BE495' : '#2D8A4E'

  return (
    <svg viewBox="0 0 420 26" fill="none" className={cn('w-full h-5 pointer-events-none', className)} preserveAspectRatio="none">
      <path
        d="M0 13 H155 L168 13 L176 4 L185 22 L195 6 L203 17 L211 13 H420"
        stroke={baseStroke}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M0 13 H155 L168 13 L176 4 L185 22 L195 6 L203 17 L211 13 H420"
        stroke={pulseStroke}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="vp-pulse-travel"
        style={{ filter: `drop-shadow(0 0 4px ${pulseStroke})` }}
      />
    </svg>
  )
}

// ── 4. DashboardSkeleton (structured skeleton matching KPI + 3-col layout) ─────
export function DashboardSkeleton() {
  return (
    <div className="p-5 sm:p-6 max-w-[1400px] mx-auto space-y-5 animate-fade-in">
      <div className="flex justify-between items-center">
        <div className="space-y-2">
          <div className="h-7 w-64 rounded-xl vp-skeleton" />
          <div className="h-4 w-80 rounded-lg vp-skeleton" />
        </div>
        <div className="h-9 w-40 rounded-xl vp-skeleton" />
      </div>
      <div className="grid lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 h-36 rounded-2xl vp-skeleton" />
        <div className="lg:col-span-7 grid sm:grid-cols-3 gap-4">
          <div className="h-36 rounded-2xl vp-skeleton" />
          <div className="h-36 rounded-2xl vp-skeleton" />
          <div className="h-36 rounded-2xl vp-skeleton" />
        </div>
      </div>
      <div className="grid lg:grid-cols-3 gap-4">
        <div className="h-64 rounded-2xl vp-skeleton" />
        <div className="h-64 rounded-2xl vp-skeleton" />
        <div className="h-64 rounded-2xl vp-skeleton" />
      </div>
    </div>
  )
}

// ── 5. ToastBanner (non-blocking confirmation toast) ──────────────────────────
export function ToastBanner({
  message,
  onClose,
}: {
  message: string | null
  onClose: () => void
}) {
  return (
    <AnimatePresence>
      {message && (
        <motion.div
          initial={{ opacity: 0, y: 16, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.96 }}
          transition={{ duration: 0.2 }}
          className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl bg-[#163B2E] text-white text-xs font-semibold shadow-modal border border-white/15"
        >
          <CheckCircle2 size={16} className="text-[#7BE495] shrink-0" />
          <span>{message}</span>
          <button type="button" onClick={onClose} className="text-white/70 hover:text-white ml-1">
            <X size={14} />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
