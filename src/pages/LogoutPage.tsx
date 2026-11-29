import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { VillagePulseLogo } from '../components/ui/Logo'
import { CheckCircle2, LogIn } from 'lucide-react'

export default function LogoutPage() {
  const { user, signOut } = useAuth()
  const signedOutAt = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })

  useEffect(() => {
    // Ensure we're signed out
    if (user) signOut()
  }, [])

  return (
    <div className="min-h-screen bg-ivory-cream flex flex-col items-center justify-center p-6 font-inter">
      <div className="w-full max-w-sm text-center">
        <div className="mb-6">
          <VillagePulseLogo dark size="lg" />
        </div>

        <div className="card py-8 px-6">
          <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 size={32} className="text-green-600" />
          </div>

          <h1 className="font-manrope font-bold text-2xl text-charcoal mb-2">Signed Out</h1>
          <p className="text-sm text-gray-500 mb-1">You have been securely signed out of VillagePulse.</p>
          <p className="text-xs text-gray-400 mb-6">
            Session ended at {signedOutAt} IST
          </p>

          <div className="p-3 rounded-xl bg-ivory-cream border border-gray-100 mb-6 text-left">
            <p className="text-xs text-gray-500 leading-relaxed">
              Your session has been revoked. All cloud data remains safely stored in Supabase and will be available on your next sign in.
            </p>
          </div>

          <Link
            to="/login"
            className="btn-primary w-full flex items-center justify-center gap-2 py-3"
          >
            <LogIn size={16} /> Sign Back In
          </Link>

          <Link to="/" className="block mt-3 text-sm text-gray-500 hover:text-charcoal hover:underline">
            Return to Home
          </Link>
        </div>
      </div>
    </div>
  )
}
