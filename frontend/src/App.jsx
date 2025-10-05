import { useState, useEffect } from 'react'
import axios from 'axios'
import { supabase } from './lib/supabaseClient'
import Login from './components/Auth/Login'
import ProfileSetup from './components/Profile/ProfileSetup'
import ProtocolBuilder from './components/Protocol/ProtocolBuilder'

function App() {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [checkingProfile, setCheckingProfile] = useState(true)

  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      if (session) {
        checkProfile(session)
      } else {
        setLoading(false)
        setCheckingProfile(false)
      }
    })

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
      if (session) {
        checkProfile(session)
      } else {
        setProfile(null)
        setLoading(false)
        setCheckingProfile(false)
      }
    })

    return () => subscription.unsubscribe()
  }, [])

  const checkProfile = async (session) => {
    setCheckingProfile(true)
    try {
      const response = await axios.get('/api/profile', {
        headers: { 'Authorization': `Bearer ${session?.access_token}` }
      })
      
      console.log('Profile response:', response.data)
      
      if (response.data.exists) {
        setProfile(response.data.profile)
      } else {
        setProfile(null)
      }
    } catch (error) {
      console.error('Error checking profile:', error)
      setProfile(null)
    } finally {
      setLoading(false)
      setCheckingProfile(false)
    }
  }

  const handleProfileComplete = async () => {
    if (session) {
      await checkProfile(session)
    }
  }

  console.log('App render - loading:', loading, 'checkingProfile:', checkingProfile, 'session:', !!session, 'profile:', !!profile)

  if (loading || checkingProfile) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="loading loading-spinner loading-lg text-primary"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
          <p className="text-xs text-gray-400 mt-2">
            {loading ? 'Checking session...' : 'Checking profile...'}
          </p>
        </div>
      </div>
    )
  }

  if (!session) {
    return <Login />
  }

  if (!profile) {
    return <ProfileSetup onComplete={handleProfileComplete} />
  }

  return <ProtocolBuilder user={session.user} profile={profile} />
}

export default App