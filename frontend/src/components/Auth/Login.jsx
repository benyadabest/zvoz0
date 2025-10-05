import { useState } from 'react'
import { supabase } from '../../lib/supabaseClient'

export default function Login() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState({ type: '', text: '' })

  const handleLogin = async (e) => {
    e.preventDefault()
    
    if (!email) {
      setMessage({ type: 'error', text: 'Please enter your email address' })
      return
    }

    setLoading(true)
    setMessage({ type: '', text: '' })

    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: email,
        options: {
          emailRedirectTo: window.location.origin,
        }
      })

      if (error) throw error

      setMessage({
        type: 'success',
        text: '✉️ Check your email for the magic link!'
      })
      setEmail('')
    } catch (error) {
      setMessage({
        type: 'error',
        text: error.message || 'An error occurred. Please try again.'
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-purple-100 flex items-center justify-center p-4">
      <div className="card w-full max-w-md bg-base-100 shadow-2xl">
        <div className="card-body">
          {/* Header */}
          <div className="text-center mb-6">
            <img 
              src="/assets/logo.png" 
              alt="Zvoz Health Logo" 
              className="w-24 h-24 mx-auto mb-4"
            />
            <h1 className="text-3xl font-bold text-primary mb-1">
              Zvoz Health
            </h1>
            <p className="text-lg font-medium text-gray-700 mb-2">
              Smart Protocol Wallet
            </p>
            <p className="text-sm text-gray-600">
              Sign in with your email to get started
            </p>
          </div>

          {/* Login Form */}
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="form-control">
              <label className="label">
                <span className="label-text font-medium">Email Address</span>
              </label>
              <input
                type="email"
                placeholder="your@email.com"
                className="input input-bordered w-full"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={loading}
                required
              />
            </div>

            <button
              type="submit"
              className={`btn btn-primary w-full ${loading ? 'loading' : ''}`}
              disabled={loading}
            >
              {loading ? 'Sending Magic Link...' : 'Send Magic Link'}
            </button>
          </form>

          {/* Message Display */}
          {message.text && (
            <div className={`alert ${message.type === 'success' ? 'alert-success' : 'alert-error'} mt-4`}>
              <span>{message.text}</span>
            </div>
          )}

          {/* Info */}
          <div className="divider">How it works</div>
          <div className="text-sm text-gray-600 space-y-2">
            <p>🔒 <strong>Passwordless authentication</strong></p>
            <p>1. Enter your email address</p>
            <p>2. Check your inbox for the magic link</p>
            <p>3. Click the link to sign in securely</p>
          </div>
        </div>
      </div>
    </div>
  )
}
