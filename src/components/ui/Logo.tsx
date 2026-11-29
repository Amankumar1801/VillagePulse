import { Link } from 'react-router-dom'

interface LogoProps {
  collapsed?: boolean
  dark?: boolean
  size?: 'sm' | 'md' | 'lg'
}

export function VillagePulseLogo({ collapsed = false, dark = false, size = 'md' }: LogoProps) {
  const textColor = dark ? 'text-forest-900' : 'text-white'
  const subColor = dark ? 'text-green-secondary' : 'text-green-fresh'

  const iconSizes = { sm: 28, md: 34, lg: 44 }
  const s = iconSizes[size]

  return (
    <div className="flex items-center gap-2.5">
      {/* Logo mark */}
      <div
        className="relative shrink-0 flex items-center justify-center rounded-lg"
        style={{
          width: s, height: s,
          background: 'linear-gradient(135deg, #286447 0%, #6EA982 100%)',
        }}
      >
        {/* Village house shape */}
        <svg width={s * 0.65} height={s * 0.65} viewBox="0 0 22 22" fill="none">
          <path d="M11 3L4 9h2v9h3v-5h4v5h3V9h2L11 3z" fill="white" opacity="0.95" />
          <circle cx="16" cy="6" r="2.5" fill="#C88C45" />
          <path d="M14.5 6 Q16 4 17.5 6" stroke="#C88C45" strokeWidth="1.2" fill="none" strokeLinecap="round" />
          <path d="M13 6 Q16 3 19 6" stroke="#C88C45" strokeWidth="0.8" fill="none" strokeLinecap="round" opacity="0.6" />
        </svg>
      </div>

      {!collapsed && (
        <div>
          <p className={`font-manrope font-bold leading-none ${textColor} ${size === 'sm' ? 'text-sm' : size === 'lg' ? 'text-xl' : 'text-base'}`}>
            VillagePulse
          </p>
          {size !== 'sm' && (
            <p className={`text-2xs font-medium leading-tight mt-0.5 ${subColor}`}>
              Rural Intelligence
            </p>
          )}
        </div>
      )}
    </div>
  )
}

export function VillagePulseLogoFull() {
  return (
    <Link to="/" className="flex items-center gap-3">
      <VillagePulseLogo dark size="lg" />
    </Link>
  )
}
