import { useState } from 'react'
import axios from 'axios'
import { supabase } from '../../lib/supabaseClient'

export default function ProfileSetup({ onComplete }) {
  const [loading, setLoading] = useState(false)
  const [profile, setProfile] = useState({
    first_name: '',
    primary_condition: '',
    diagnosis: '',
    condition_stage: '',
    diagnosis_date: null,
    age: null,
    weight_lbs: null,
    allergies: [],
    comorbidities: [],
    primary_goals: []
  })
  
  const [allergyInput, setAllergyInput] = useState('')
  const [conditionInput, setConditionInput] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    setLoading(true)
    try {
      const { data: { session } } = await supabase.auth.getSession()
      
      await axios.post('/api/profile', profile, {
        headers: { 'Authorization': `Bearer ${session?.access_token}` }
      })
      
      onComplete()
    } catch (error) {
      console.error('Error creating profile:', error)
      alert('Failed to create profile. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const addAllergy = () => {
    if (allergyInput.trim()) {
      setProfile({ ...profile, allergies: [...profile.allergies, allergyInput.trim()] })
      setAllergyInput('')
    }
  }

  const removeAllergy = (index) => {
    setProfile({ ...profile, allergies: profile.allergies.filter((_, i) => i !== index) })
  }

  const addCondition = () => {
    if (conditionInput.trim()) {
      setProfile({ ...profile, comorbidities: [...profile.comorbidities, conditionInput.trim()] })
      setConditionInput('')
    }
  }

  const removeCondition = (index) => {
    setProfile({ ...profile, comorbidities: profile.comorbidities.filter((_, i) => i !== index) })
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-purple-100 flex items-center justify-center p-4">
      <div className="card w-full max-w-3xl bg-base-100 shadow-2xl">
        <div className="card-body">
          {/* Header */}
          <div className="text-center mb-6">
            <img 
              src="/assets/logo.png" 
              alt="Zvoz Health Logo" 
              className="w-16 h-16 mx-auto mb-3"
            />
            <h1 className="text-2xl font-bold text-primary mb-2">Welcome to Zvoz Health</h1>
            <p className="text-gray-600">Let's set up your profile to provide personalized recommendations</p>
            <p className="text-sm text-gray-500 mt-2">All information is optional and can be updated later</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Personal Information */}
            <div>
              <h3 className="font-semibold text-lg mb-3">Personal Information</h3>
              <div className="form-control">
                <label className="label"><span className="label-text font-semibold">First Name *</span></label>
                <input
                  type="text"
                  placeholder="Your first name"
                  className="input input-bordered"
                  value={profile.first_name}
                  onChange={(e) => setProfile({...profile, first_name: e.target.value})}
                  required
                />
              </div>
            </div>

            {/* Condition Information */}
            <div>
              <h3 className="font-semibold text-lg mb-3">Condition Information (Optional)</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="form-control">
                  <label className="label"><span className="label-text">Primary Condition</span></label>
                  <input
                    type="text"
                    placeholder="e.g., Breast Cancer, Type 2 Diabetes"
                    className="input input-bordered"
                    value={profile.primary_condition}
                    onChange={(e) => setProfile({...profile, primary_condition: e.target.value})}
                  />
                </div>
                
                <div className="form-control">
                  <label className="label"><span className="label-text">Stage/Severity</span></label>
                  <input
                    type="text"
                    placeholder="e.g., Stage 2, Moderate"
                    className="input input-bordered"
                    value={profile.condition_stage}
                    onChange={(e) => setProfile({...profile, condition_stage: e.target.value})}
                  />
                </div>
                
                <div className="form-control md:col-span-2">
                  <label className="label"><span className="label-text">Diagnosis Details</span></label>
                  <textarea
                    placeholder="Additional details about your diagnosis..."
                    className="textarea textarea-bordered h-20"
                    value={profile.diagnosis}
                    onChange={(e) => setProfile({...profile, diagnosis: e.target.value})}
                  />
                </div>
              </div>
            </div>

            {/* Patient Context */}
            <div>
              <h3 className="font-semibold text-lg mb-3">Patient Context</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="form-control">
                  <label className="label"><span className="label-text">Age</span></label>
                  <input
                    type="number"
                    placeholder="Years"
                    className="input input-bordered"
                    value={profile.age}
                    onChange={(e) => setProfile({...profile, age: e.target.value})}
                  />
                </div>
                
                <div className="form-control">
                  <label className="label"><span className="label-text">Weight (lbs)</span></label>
                  <input
                    type="number"
                    placeholder="Pounds"
                    className="input input-bordered"
                    value={profile.weight_lbs}
                    onChange={(e) => setProfile({...profile, weight_lbs: e.target.value})}
                  />
                </div>
              </div>
            </div>

            {/* Allergies */}
            <div>
              <label className="label"><span className="label-text font-semibold">Allergies</span></label>
              <div className="flex gap-2 mb-2">
                <input
                  type="text"
                  placeholder="Add allergy..."
                  className="input input-bordered input-sm flex-1"
                  value={allergyInput}
                  onChange={(e) => setAllergyInput(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addAllergy())}
                />
                <button type="button" onClick={addAllergy} className="btn btn-sm btn-primary">Add</button>
              </div>
              <div className="flex flex-wrap gap-2">
                {profile.allergies.map((allergy, idx) => (
                  <div key={idx} className="badge badge-lg gap-2">
                    {allergy}
                    <button type="button" onClick={() => removeAllergy(idx)} className="text-error">×</button>
                  </div>
                ))}
              </div>
            </div>

            {/* Other Current Conditions */}
            <div>
              <label className="label"><span className="label-text font-semibold">Other Current Conditions</span></label>
              <div className="flex gap-2 mb-2">
                <input
                  type="text"
                  placeholder="Add condition..."
                  className="input input-bordered input-sm flex-1"
                  value={conditionInput}
                  onChange={(e) => setConditionInput(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addCondition())}
                />
                <button type="button" onClick={addCondition} className="btn btn-sm btn-primary">Add</button>
              </div>
              <div className="flex flex-wrap gap-2">
                {profile.comorbidities.map((condition, idx) => (
                  <div key={idx} className="badge badge-lg gap-2">
                    {condition}
                    <button type="button" onClick={() => removeCondition(idx)} className="text-error">×</button>
                  </div>
                ))}
              </div>
            </div>

            {/* Submit */}
            <div className="flex justify-end items-center pt-4">
              <button
                type="submit"
                className={`btn btn-primary ${loading ? 'loading' : ''}`}
                disabled={loading || !profile.first_name}
              >
                {loading ? 'Saving...' : 'Complete Setup'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
