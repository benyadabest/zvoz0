import { useState, useEffect } from 'react'
import axios from 'axios'
import { supabase } from '../../lib/supabaseClient'
import TreatmentItem from './TreatmentItem'
import TreatmentModal from './TreatmentModal'
import TreatmentTable from './TreatmentTable'
import NotesPanel from './NotesPanel'
import FileUpload from '../Upload/FileUpload'

const CATEGORIES = {
  'Standard of Care': { bg: 'bg-red-200', text: 'text-red-900' },
  'Lifestyle': { bg: 'bg-green-200', text: 'text-green-900' },
  'Off-Label Drugs': { bg: 'bg-blue-200', text: 'text-blue-900' },
  'Supplements': { bg: 'bg-orange-200', text: 'text-orange-900' },
  'Clinical Trial': { bg: 'bg-purple-200', text: 'text-purple-900' }
}

export default function ProtocolBuilder({ user, profile }) {
  const [treatments, setTreatments] = useState([])
  const [selectedTreatment, setSelectedTreatment] = useState(null)
  const [showUploadModal, setShowUploadModal] = useState(false)
  const [showTreatmentModal, setShowTreatmentModal] = useState(false)
  const [editingTreatment, setEditingTreatment] = useState(null)
  const [viewMode, setViewMode] = useState('visual') // 'visual' or 'table'
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (user) {
      fetchTreatments()
    }
  }, [user])

  const getAuthHeaders = async () => {
    const { data: { session } } = await supabase.auth.getSession()
    return {
      'Authorization': `Bearer ${session?.access_token}`,
      'Content-Type': 'application/json'
    }
  }

  const fetchTreatments = async () => {
    try {
      const headers = await getAuthHeaders()
      const response = await axios.get('/api/treatments', { headers })
      setTreatments(response.data.treatments || [])
    } catch (error) {
      console.error('Error fetching treatments:', error)
    }
  }

  const handleTreatmentSaved = async (treatment) => {
    await fetchTreatments()
    setShowTreatmentModal(false)
    setEditingTreatment(null)
  }

  const handleEditTreatment = (treatment) => {
    setEditingTreatment(treatment)
    setShowTreatmentModal(true)
  }

  const handleDeleteTreatment = async (treatmentId) => {
    if (!confirm('Are you sure you want to delete this treatment?')) return
    
    try {
      const headers = await getAuthHeaders()
      await axios.delete(`/api/treatments/${treatmentId}`, { headers })
      await fetchTreatments()
      if (selectedTreatment?.id === treatmentId) {
        setSelectedTreatment(null)
      }
    } catch (error) {
      console.error('Error deleting treatment:', error)
      alert('Failed to delete treatment')
    }
  }

  const updateTreatmentNotes = async (treatmentId, notes) => {
    try {
      const headers = await getAuthHeaders()
      await axios.put(`/api/treatments/${treatmentId}`, {
        patient_notes: notes
      }, { headers })
      
      // Update local state
      setTreatments(treatments.map(t => 
        t.id === treatmentId ? { ...t, patient_notes: notes } : t
      ))
    } catch (error) {
      console.error('Error updating notes:', error)
    }
  }

  const handleFileUpload = async (uploadedTreatments) => {
    // Treatments are already AI-enriched from backend
    try {
      const headers = await getAuthHeaders()
      
      // Add each enriched treatment
      for (const treatment of uploadedTreatments) {
        await axios.post('/api/treatments', {
          name: treatment.name,
          generic_name: treatment.generic_name,
          rx_norm_code: treatment.rx_norm_code,
          category: treatment.category || 'Standard of Care',
          goals: treatment.goals || [],
          dosage: treatment.dosage,
          frequency: treatment.frequency,
          route: treatment.route,
          schedule: treatment.schedule,
          with_food: treatment.with_food,
          description: treatment.description,
          ai_risk_score: treatment.ai_risk_score,
          ai_benefit_score: treatment.ai_benefit_score,
          patient_notes: treatment.patient_notes || treatment.notes || '',
          status: 'active'
        }, { headers })
      }
      
      await fetchTreatments()
      setShowUploadModal(false)
    } catch (error) {
      console.error('Error uploading treatments:', error)
      alert('Failed to upload treatments')
    }
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="container mx-auto px-4 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-3">
              <img 
                src="/assets/logo.png" 
                alt="Zvoz Health Logo" 
                className="w-10 h-10"
              />
              <div>
                <h1 className="text-xl font-bold text-primary">Zvoz Health</h1>
                <p className="text-xs text-gray-600">Smart Protocol Wallet</p>
              </div>
            </div>
            <div className="flex gap-2 items-center">
              <span className="text-sm text-gray-600">
                {profile?.first_name ? `Hi, ${profile.first_name}!` : user?.email}
              </span>
              <button onClick={handleLogout} className="btn btn-ghost btn-sm">
                Logout
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="bg-white border-b shadow-sm">
        <div className="container mx-auto px-4 py-3">
          <div className="flex gap-2 flex-wrap items-center justify-between">
            <div className="flex gap-2 flex-wrap flex-1 max-w-2xl">
              <div className="flex-1 flex gap-2">
                <input
                  type="text"
                  placeholder="Search and add treatment (e.g., Tamoxifen, Vitamin D)..."
                  className="input input-bordered input-sm flex-1"
                  onFocus={() => {
                    setEditingTreatment(null)
                    setShowTreatmentModal(true)
                  }}
                  readOnly
                />
              </div>

              <button 
                onClick={() => setShowUploadModal(true)} 
                className="btn btn-sm btn-accent"
              >
                📄 Upload
              </button>
            </div>

            {/* View Toggle */}
            <div className="btn-group">
              <button 
                className={`btn btn-sm ${viewMode === 'visual' ? 'btn-active' : ''}`}
                onClick={() => setViewMode('visual')}
              >
                🎨 Visual
              </button>
              <button 
                className={`btn btn-sm ${viewMode === 'table' ? 'btn-active' : ''}`}
                onClick={() => setViewMode('table')}
              >
                📊 Table
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Category Legend (only in visual mode) */}
      {viewMode === 'visual' && (
        <div className="container mx-auto px-4 py-4">
          <div className="bg-white p-4 rounded-lg shadow-sm">
            <h3 className="text-sm font-semibold mb-2 text-gray-700">Categories:</h3>
            <div className="flex flex-wrap gap-3">
              {Object.entries(CATEGORIES).map(([name, style]) => (
                <div key={name} className="flex items-center gap-2">
                  <div className={`w-6 h-6 rounded-full ${style.bg}`}></div>
                  <span className="text-sm">{name}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="container mx-auto px-4 pb-8">
        {viewMode === 'table' ? (
          /* Table View */
          <TreatmentTable
            treatments={treatments}
            onEdit={handleEditTreatment}
            onDelete={handleDeleteTreatment}
            onSelect={setSelectedTreatment}
          />
        ) : (
          /* Visual View */
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Protocol Canvas (Left 2/3) */}
            <div className="lg:col-span-2">
              <div className="bg-white p-6 rounded-lg shadow-sm min-h-[500px]">
                <h2 className="text-lg font-semibold mb-4">My Protocol</h2>
                
                {treatments.length === 0 ? (
                  <div className="text-center py-20 text-gray-400">
                    <p className="text-lg mb-2">No treatments yet</p>
                    <p className="text-sm">Add treatments manually or upload a file</p>
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-3">
                    {treatments.map(treatment => (
                      <TreatmentItem
                        key={treatment.id}
                        treatment={treatment}
                        isSelected={selectedTreatment?.id === treatment.id}
                        onClick={() => setSelectedTreatment(treatment)}
                        onEdit={() => handleEditTreatment(treatment)}
                        onDelete={() => handleDeleteTreatment(treatment.id)}
                        categoryStyle={CATEGORIES[treatment.category] || CATEGORIES['Standard of Care']}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Notes Panel (Right 1/3) */}
            <div className="lg:col-span-1">
              <NotesPanel
                treatment={selectedTreatment}
                onUpdateNotes={(notes) => updateTreatmentNotes(selectedTreatment.id, notes)}
              />
            </div>
          </div>
        )}
      </div>

      {/* Treatment Modal */}
      {showTreatmentModal && (
        <TreatmentModal
          treatment={editingTreatment}
          profile={profile}
          onClose={() => {
            setShowTreatmentModal(false)
            setEditingTreatment(null)
          }}
          onSave={handleTreatmentSaved}
        />
      )}

      {/* Upload Modal */}
      {showUploadModal && (
        <FileUpload
          onClose={() => setShowUploadModal(false)}
          onUpload={handleFileUpload}
          profile={profile}
        />
      )}
    </div>
  )
}