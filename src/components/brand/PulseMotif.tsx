import type { ReactNode } from 'react'

export function PulseDivider({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 600 18"
      fill="none"
      className={`w-full h-3 opacity-40 ${className}`}
      preserveAspectRatio="none"
    >
      <path
        d="M0 9 H255 L268 9 L276 2 L286 16 L296 4 L304 12 L312 9 H600"
        stroke="#286447"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function RuralLandscapeBackdrop({
  className = '',
  children,
}: {
  className?: string
  children?: ReactNode
}) {
  return (
    <div className={`relative overflow-hidden ${className}`}>
      {/* Layered golden-hour / emerald rural landscape */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(175deg, #102D24 0%, #163B2E 42%, #286447 75%, #3D7A58 100%)',
        }}
      />
      {/* Warm sunlight glow */}
      <div
        className="absolute -top-24 right-1/4 w-96 h-96 rounded-full opacity-25 blur-3xl pointer-events-none"
        style={{ background: 'radial-gradient(circle, #E5A84F 0%, transparent 70%)' }}
      />
      {/* Rolling hills & village silhouette */}
      <svg
        viewBox="0 0 1200 400"
        preserveAspectRatio="none"
        className="absolute bottom-0 left-0 right-0 w-full h-48 opacity-25 pointer-events-none"
      >
        <path
          d="M0,260 Q220,180 480,230 T960,200 T1200,240 L1200,400 L0,400 Z"
          fill="#102D24"
        />
        <path
          d="M0,310 Q300,250 620,295 T1200,275 L1200,400 L0,400 Z"
          fill="#0A1E18"
        />
        {/* Subtle village rooftops */}
        <path d="M820 295 L845 275 L870 295 V320 H820 Z" fill="#C88C45" opacity="0.55" />
        <path d="M880 302 L900 286 L920 302 V320 H880 Z" fill="#D8E7D2" opacity="0.35" />
        <path d="M770 305 L790 290 L810 305 V322 H770 Z" fill="#D8E7D2" opacity="0.3" />
      </svg>
      {/* Topographic contour lines */}
      <svg
        viewBox="0 0 1200 600"
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full opacity-[0.07] pointer-events-none"
      >
        {[120, 200, 280, 360, 440, 520].map((y, idx) => (
          <path
            key={y}
            d={`M0,${y} Q300,${y - 45 + idx * 12} 600,${y + 20} T1200,${y - 18}`}
            fill="none"
            stroke="#FAF9F5"
            strokeWidth="1.2"
          />
        ))}
      </svg>
      {children}
    </div>
  )
}
