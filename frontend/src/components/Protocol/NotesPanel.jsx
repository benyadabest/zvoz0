import { useState, useEffect } from 'react'
import axios from 'axios'

export default function NotesPanel({ treatment, onUpdateNotes }) {
  const [notes, setNotes] = useState('')
  const [question, setQuestion] = useState('')
  const [aiResponse, setAiResponse] = useState('')
  const [loading, setLoading] = useState(false)
  const [showExamples, setShowExamples] = useState(true)

  const exampleQuestions = [
    "What are the common side effects?",
    "What is the typical dosage?",
    "Are there any drug interactions?",
    "What is the mechanism of action?",
    "What are alternative treatments?"
  ]

  useEffect(() => {
    if (treatment) {
      setNotes(treatment.patient_notes || '')
      setAiResponse('')
      setQuestion('')
      setShowExamples(true)
    }
  }, [treatment])

  useEffect(() => {
    if (!treatment) return

    const timeoutId = setTimeout(() => {
      if (notes !== treatment.patient_notes) {
        onUpdateNotes(notes)
      }
    }, 500)

    return () => clearTimeout(timeoutId)
  }, [notes, treatment, onUpdateNotes])

  const askAI = async (questionText = question) => {
    if (!questionText.trim()) {
      alert('Please enter a question')
      return
    }

    setLoading(true)
    setShowExamples(false)

    try {
      const response = await axios.post('/api/ai/ask', {
        question: questionText,
        treatment_name: treatment.name,
        treatment_notes: notes,
        context: `Category: ${treatment.category}`
      })

      setAiResponse(response.data.answer)
    } catch (error) {
      console.error('Error asking AI:', error)
      setAiResponse('❌ Failed to get AI response. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleExampleClick = (example) => {
    setQuestion(example)
    askAI(example)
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

  const formatSchedule = (schedule) => {
    if (!schedule || !schedule.times) return 'Not set'
    return schedule.times.join(', ')
  }

  const formatDays = (schedule) => {
    if (!schedule || !schedule.days || schedule.days.length === 7) return 'Daily'
    const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
    return schedule.days.map(d => dayNames[d]).join(', ')
  }

  if (!treatment) {
    return (
      <div className="bg-white p-6 rounded-lg shadow-sm sticky top-4">
        <div className="text-center py-20 text-gray-400">
          <p className="text-lg mb-2">No treatment selected</p>
          <p className="text-sm">Click on a treatment to view details</p>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white p-6 rounded-lg shadow-sm sticky top-4 max-h-[calc(100vh-120px)] overflow-y-auto">
      {/* Treatment Header */}
      <div className="mb-4">
        <h2 className="text-xl font-bold text-primary">{treatment.name}</h2>
        {treatment.generic_name && (
          <p className="text-sm text-gray-500">{treatment.generic_name}</p>
        )}
        <p className="text-xs text-gray-400">{treatment.category}</p>
      </div>

      {/* AI Scores */}
      {(treatment.ai_risk_score || treatment.ai_benefit_score) && (
        <div className="mb-4 p-3 bg-purple-50 rounded-lg">
          <p className="text-xs font-semibold mb-2">AI Assessment</p>
          <div className="space-y-1">
            {treatment.ai_risk_score && (
              <div className="flex justify-between items-center">
                <span className="text-sm">Risk Score:</span>
                <span className={`font-bold ${getRiskColor(treatment.ai_risk_score)}`}>
                  {treatment.ai_risk_score}/100
                </span>
              </div>
            )}
            {treatment.ai_benefit_score && (
              <div className="flex justify-between items-center">
                <span className="text-sm">Benefit Score:</span>
                <span className={`font-bold ${getBenefitColor(treatment.ai_benefit_score)}`}>
                  {treatment.ai_benefit_score}/100
                </span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Treatment Details */}
      <div className="mb-4 space-y-2 text-sm">
        {treatment.dosage && (
          <div className="flex justify-between">
            <span className="text-gray-600">Dosage:</span>
            <span className="font-medium">{treatment.dosage} {treatment.frequency}</span>
          </div>
        )}
        
        {treatment.schedule && treatment.schedule.times && treatment.schedule.times.length > 0 && (
          <div className="flex justify-between">
            <span className="text-gray-600">Time:</span>
            <span className="font-medium">{formatSchedule(treatment.schedule)}</span>
          </div>
        )}
        
        {treatment.schedule && treatment.schedule.days && (
          <div className="flex justify-between">
            <span className="text-gray-600">Days:</span>
            <span className="font-medium">{formatDays(treatment.schedule)}</span>
          </div>
        )}
        
        {treatment.with_food !== null && (
          <div className="flex justify-between">
            <span className="text-gray-600">With Food:</span>
            <span className="font-medium">{treatment.with_food ? 'Yes' : 'No'}</span>
          </div>
        )}
      </div>

      {/* Goals */}
      {treatment.goals && treatment.goals.length > 0 && (
        <div className="mb-4">
          <p className="text-sm font-semibold mb-2">Goals:</p>
          <div className="flex flex-wrap gap-1">
            {treatment.goals.map((goal, idx) => (
              <span key={idx} className="badge badge-sm badge-outline">
                {goal.specific}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Description */}
      {treatment.description && (
        <div className="mb-4 p-3 bg-base-200 rounded">
          <p className="text-sm">{treatment.description}</p>
        </div>
      )}

      <div className="divider"></div>

      {/* Notes Section */}
      <div className="mb-6">
        <label className="label">
          <span className="label-text font-semibold">Patient Notes</span>
        </label>
        <textarea
          className="textarea textarea-bordered w-full h-32"
          placeholder="Add your personal notes..."
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
        <p className="text-xs text-gray-400 mt-1">Notes are saved automatically</p>
      </div>

      <div className="divider"></div>

      {/* AI Assistant */}
      <div>
        <h3 className="font-semibold mb-3 flex items-center gap-2">
          <span>🤖 Ask AI</span>
        </h3>

        <div className="form-control mb-3">
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Ask a question..."
              className="input input-bordered input-sm flex-1"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && askAI()}
            />
            <button
              onClick={() => askAI()}
              className={`btn btn-sm btn-primary ${loading ? 'loading' : ''}`}
              disabled={loading}
            >
              {loading ? '' : 'Ask'}
            </button>
          </div>
        </div>

        {showExamples && (
          <div className="mb-4">
            <p className="text-xs text-gray-500 mb-2">Example questions:</p>
            <div className="flex flex-col gap-1">
              {exampleQuestions.map((example, index) => (
                <button
                  key={index}
                  onClick={() => handleExampleClick(example)}
                  className="text-left text-xs text-primary hover:underline hover:bg-base-200 p-2 rounded"
                >
                  • {example}
                </button>
              ))}
            </div>
          </div>
        )}

        {aiResponse && (
          <div className="bg-base-200 p-4 rounded-lg">
            <div className="flex justify-between items-start mb-2">
              <p className="text-sm font-semibold">AI Response:</p>
              <button
                onClick={() => {
                  setAiResponse('')
                  setQuestion('')
                  setShowExamples(true)
                }}
                className="btn btn-ghost btn-xs"
              >
                Clear
              </button>
            </div>
            <p className="text-sm whitespace-pre-wrap">{aiResponse}</p>
            
            <button
              onClick={() => {
                setNotes(notes ? `${notes}\n\n---\n${aiResponse}` : aiResponse)
                setAiResponse('')
                setQuestion('')
                setShowExamples(true)
              }}
              className="btn btn-xs btn-secondary mt-3"
            >
              📝 Add to Notes
            </button>
          </div>
        )}

        <div className="mt-4 p-3 bg-warning bg-opacity-10 rounded text-xs text-gray-600">
          ⚠️ AI responses are for informational purposes only. Always consult healthcare professionals.
        </div>
      </div>
    </div>
  )
}