import { useState, useEffect } from 'react'
import axios from 'axios'
import { supabase } from '../../lib/supabaseClient'

const CATEGORIES = {
  'Standard of Care': { bg: 'bg-red-200', text: 'text-red-900' },
  'Lifestyle': { bg: 'bg-green-200', text: 'text-green-900' },
  'Off-Label Drugs': { bg: 'bg-blue-200', text: 'text-blue-900' },
  'Supplements': { bg: 'bg-orange-200', text: 'text-orange-900' },
  'Clinical Trial': { bg: 'bg-purple-200', text: 'text-purple-900' }
}

const GOAL_HIERARCHY = {
  'Disease Control': ['Shrink tumor', 'Prevent recurrence', 'Slow progression', 'Eliminate disease'],
  'Symptom Management': ['Manage pain', 'Reduce nausea', 'Control fatigue', 'Improve appetite'],
  'Quality of Life': ['Improve energy', 'Enhance mood', 'Support sleep', 'Maintain mobility'],
  'Preventive': ['Reduce cancer risk', 'Prevent complications', 'Strengthen immunity', 'Protect organs']
}

const TIME_SLOTS = ['Morning', 'Afternoon', 'Evening', 'Night']
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export default function TreatmentModal({ treatment, profile, onClose, onSave }) {
  const [step, setStep] = useState(treatment ? 'form' : 'search')
  const [searchInput, setSearchInput] = useState(treatment?.name || '')
  const [researching, setResearching] = useState(false)
  const [saving, setSaving] = useState(false)
  const [researchData, setResearchData] = useState(null)
  
  const [formData, setFormData] = useState({
    name: treatment?.name || '',
    generic_name: treatment?.generic_name || '',
    category: treatment?.category || 'Standard of Care',
    goals: treatment?.goals || [],
    dosage: treatment?.dosage || '',
    frequency: treatment?.frequency || '',
    route: treatment?.route || 'oral',
    schedule: treatment?.schedule || { times: [], days: [0,1,2,3,4,5,6] },
    with_food: treatment?.with_food,
    description: treatment?.description || '',
    ai_risk_score: treatment?.ai_risk_score,
    ai_benefit_score: treatment?.ai_benefit_score,
    patient_notes: treatment?.patient_notes || ''
  })

  const handleSearch = async () => {
    if (!searchInput.trim()) {
      alert('Please enter a treatment name')
      return
    }

    setResearching(true)
    
    try {
      const response = await axios.post('/api/ai/research', {
        treatment_name: searchInput,
        patient_context: {
          diagnosis: profile?.diagnosis || '',
          condition_stage: profile?.condition_stage || '',
          comorbidities: profile?.comorbidities || [],
          allergies: profile?.allergies || []
        }
      })

      setResearchData(response.data)
      
      // Pre-fill form
      setFormData({
        name: response.data.name || searchInput,
        generic_name: response.data.generic_name || '',
        category: response.data.category || 'Standard of Care',
        goals: Array.isArray(response.data.common_goals) ? response.data.common_goals : [],
        dosage: response.data.dosage || '',
        frequency: response.data.frequency || '',
        route: response.data.route || 'oral',
        schedule: {
          times: Array.isArray(response.data.optimal_times) ? response.data.optimal_times : [],
          days: [0,1,2,3,4,5,6]
        },
        with_food: response.data.with_food !== undefined ? response.data.with_food : null,
        description: response.data.description || '',
        ai_risk_score: response.data.risk_assessment?.score || null,
        ai_benefit_score: response.data.benefit_assessment?.score || null,
        patient_notes: ''
      })
      
      setStep('form')
    } catch (error) {
      console.error('Research error:', error)
      setFormData({ ...formData, name: searchInput })
      setStep('form')
    } finally {
      setResearching(false)
    }
  }

  const toggleGoal = (category, specific) => {
    const goals = [...formData.goals]
    const existing = goals.findIndex(g => g.category === category && g.specific === specific)
    
    if (existing >= 0) {
      goals.splice(existing, 1)
    } else {
      goals.push({ category, specific })
    }
    
    setFormData({ ...formData, goals })
  }

  const toggleTimeSlot = (time) => {
    const times = [...formData.schedule.times]
    const idx = times.indexOf(time)
    if (idx >= 0) times.splice(idx, 1)
    else times.push(time)
    setFormData({ ...formData, schedule: { ...formData.schedule, times } })
  }

  const toggleDay = (dayIndex) => {
    const days = [...formData.schedule.days]
    const idx = days.indexOf(dayIndex)
    if (idx >= 0) days.splice(idx, 1)
    else days.push(dayIndex)
    setFormData({ ...formData, schedule: { ...formData.schedule, days: days.sort() } })
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      const headers = await (async () => {
        const { data: { session } } = await supabase.auth.getSession()
        return { 'Authorization': `Bearer ${session?.access_token}`, 'Content-Type': 'application/json' }
      })()
      
      if (treatment) {
        await axios.put(`/api/treatments/${treatment.id}`, formData, { headers })
      } else {
        await axios.post('/api/treatments', formData, { headers })
      }
      
      onSave()
    } catch (error) {
      console.error('Error saving treatment:', error)
      alert('Failed to save treatment')
    } finally {
      setSaving(false)
    }
  }

  const getRiskColor = (score) => {
    if (!score) return 'text-gray-400'
    if (score < 34) return 'text-success'
    if (score < 67) return 'text-warning'
    return 'text-error'
  }

  const getBenefitColor = (score) => {
    if (!score) return 'text-gray-400'
    if (score > 66) return 'text-success'
    if (score > 33) return 'text-warning'
    return 'text-error'
  }

  return (
    <div className="modal modal-open">
      <div className="modal-box max-w-5xl max-h-[90vh] overflow-y-auto">
        
        {step === 'search' ? (
          /* Search Step */
          <div>
            <h2 className="text-2xl font-bold mb-6">Add Treatment to Protocol</h2>
            
            <div className="form-control">
              <label className="label">
                <span className="label-text text-lg font-semibold">What treatment would you like to add?</span>
              </label>
              <input
                type="text"
                placeholder="Type treatment name (e.g., Tamoxifen, Vitamin D, Ketogenic Diet)..."
                className="input input-bordered input-lg"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                autoFocus
              />
            </div>

            {researching && (
              <div className="mt-6 p-6 bg-purple-50 rounded-lg text-center">
                <div className="loading loading-spinner loading-lg text-primary mb-3"></div>
                <p className="text-lg font-semibold text-gray-700">
                  🔍 Researching "{searchInput}"...
                </p>
                <p className="text-sm text-gray-500 mt-2">
                  AI is gathering comprehensive information. This may take 5-10 seconds.
                </p>
              </div>
            )}

            <div className="modal-action mt-8">
              <button onClick={onClose} className="btn btn-ghost" disabled={researching}>
                Cancel
              </button>
              <button 
                onClick={handleSearch} 
                className={`btn btn-primary btn-lg ${researching ? 'loading' : ''}`}
                disabled={researching || !searchInput.trim()}
              >
                {researching ? 'Researching...' : '🔍 Research & Continue'}
              </button>
            </div>
          </div>
        ) : (
          /* Form Step */
          <div>
            {/* Description at Top */}
            {formData.description && (
              <div className="mb-6 p-5 bg-purple-50 rounded-lg border-2 border-purple-200">
                <h3 className="text-xl font-bold text-primary mb-2">{formData.name}</h3>
                {formData.generic_name && (
                  <p className="text-sm text-gray-500 mb-2">Generic: {formData.generic_name}</p>
                )}
                <p className="text-gray-700 leading-relaxed">{formData.description}</p>
              </div>
            )}

            {/* AI Scores */}
            {(formData.ai_risk_score || formData.ai_benefit_score) && (
              <div className="flex gap-4 mb-6">
                {formData.ai_risk_score && (
                  <div className="stat bg-base-200 rounded-lg">
                    <div className="stat-title">Risk Assessment</div>
                    <div className={`stat-value text-3xl ${getRiskColor(formData.ai_risk_score)}`}>
                      {formData.ai_risk_score}/100
                    </div>
                    <div className="stat-desc">
                      {formData.ai_risk_score < 34 ? '🟢 Low risk' : 
                       formData.ai_risk_score < 67 ? '🟡 Medium risk' : '🔴 High risk'}
                    </div>
                  </div>
                )}
                {formData.ai_benefit_score && (
                  <div className="stat bg-base-200 rounded-lg">
                    <div className="stat-title">Benefit Score</div>
                    <div className={`stat-value text-3xl ${getBenefitColor(formData.ai_benefit_score)}`}>
                      {formData.ai_benefit_score}/100
                    </div>
                    <div className="stat-desc">
                      {formData.ai_benefit_score > 66 ? '🟢 High benefit' : 
                       formData.ai_benefit_score > 33 ? '🟡 Medium benefit' : '🔴 Low benefit'}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Treatment Goals */}
            <div className="mb-6">
              <label className="label">
                <span className="label-text text-lg font-semibold">Treatment Goals</span>
                <span className="label-text-alt">{formData.goals.length} selected</span>
              </label>
              <div className="space-y-3">
                {Object.entries(GOAL_HIERARCHY).map(([category, specifics]) => (
                  <div key={category} className="bg-base-200 p-4 rounded-lg">
                    <h4 className="font-semibold mb-2 text-primary">{category}</h4>
                    <div className="flex flex-wrap gap-2">
                      {specifics.map(specific => {
                        const isSelected = formData.goals.some(g => g.category === category && g.specific === specific)
                        return (
                          <button
                            key={specific}
                            type="button"
                            onClick={() => toggleGoal(category, specific)}
                            className={`btn btn-sm ${isSelected ? 'btn-primary' : 'btn-outline'}`}
                          >
                            {isSelected && '✓ '}{specific}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Dosage & Schedule */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              <div>
                <h4 className="font-semibold mb-3">Dosage Information</h4>
                <div className="space-y-3">
                  <div className="form-control">
                    <label className="label"><span className="label-text">Dosage</span></label>
                    <input type="text" placeholder="e.g., 20mg" className="input input-bordered" value={formData.dosage} onChange={(e) => setFormData({...formData, dosage: e.target.value})} />
                  </div>
                  <div className="form-control">
                    <label className="label"><span className="label-text">Frequency</span></label>
                    <input type="text" placeholder="e.g., daily, twice daily" className="input input-bordered" value={formData.frequency} onChange={(e) => setFormData({...formData, frequency: e.target.value})} />
                  </div>
                  <div className="form-control">
                    <label className="label"><span className="label-text">With Food?</span></label>
                    <select className="select select-bordered" value={formData.with_food === null ? 'null' : formData.with_food.toString()} onChange={(e) => setFormData({...formData, with_food: e.target.value === 'null' ? null : e.target.value === 'true'})}>
                      <option value="null">Not specified</option>
                      <option value="true">Yes</option>
                      <option value="false">No</option>
                    </select>
                  </div>
                </div>
              </div>

              <div>
                <h4 className="font-semibold mb-3">Schedule</h4>
                <div className="space-y-3">
                  <div>
                    <label className="label"><span className="label-text">Time of Day</span></label>
                    <div className="flex flex-wrap gap-2">
                      {TIME_SLOTS.map(time => (
                        <button key={time} type="button" onClick={() => toggleTimeSlot(time)} className={`btn btn-sm ${formData.schedule.times.includes(time) ? 'btn-primary' : 'btn-outline'}`}>
                          {formData.schedule.times.includes(time) && '✓ '}{time}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="label"><span className="label-text">Days of Week</span></label>
                    <div className="flex flex-wrap gap-2">
                      {DAYS.map((day, idx) => (
                        <button key={day} type="button" onClick={() => toggleDay(idx)} className={`btn btn-sm ${formData.schedule.days.includes(idx) ? 'btn-primary' : 'btn-outline'}`}>
                          {formData.schedule.days.includes(idx) && '✓ '}{day}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Additional Details - Collapsible */}
            <div className="collapse collapse-arrow bg-base-200 mb-6">
              <input type="checkbox" />
              <div className="collapse-title font-semibold">
                Additional Details (Optional)
              </div>
              <div className="collapse-content space-y-3">
                <div className="form-control">
                  <label className="label"><span className="label-text">Category</span></label>
                  <select className="select select-bordered" value={formData.category} onChange={(e) => setFormData({...formData, category: e.target.value})}>
                    {Object.keys(CATEGORIES).map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>

                <div className="form-control">
                  <label className="label"><span className="label-text">Route</span></label>
                  <select className="select select-bordered" value={formData.route} onChange={(e) => setFormData({...formData, route: e.target.value})}>
                    <option value="oral">Oral</option>
                    <option value="IV">IV</option>
                    <option value="topical">Topical</option>
                    <option value="injection">Injection</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                <div className="form-control">
                  <label className="label"><span className="label-text">Description</span></label>
                  <textarea className="textarea textarea-bordered h-20" placeholder="What is this treatment for?" value={formData.description} onChange={(e) => setFormData({...formData, description: e.target.value})} />
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex justify-between items-center pt-4">
              <button onClick={onClose} className="btn btn-ghost" disabled={saving}>
                Cancel
              </button>
              <button 
                onClick={handleSave} 
                className={`btn btn-primary btn-lg ${saving ? 'loading' : ''}`}
                disabled={saving || !formData.name}
              >
                {saving ? 'Adding...' : '✅ Add to Protocol'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}