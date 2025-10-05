import { useState } from 'react'
import axios from 'axios'

export default function FileUpload({ onClose, onUpload, profile }) {
  const [file, setFile] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [reviewing, setReviewing] = useState(false)
  const [dragActive, setDragActive] = useState(false)
  const [error, setError] = useState('')
  const [uploadedTreatments, setUploadedTreatments] = useState(null)

  const allowedExtensions = ['xlsx', 'xls', 'csv', 'pdf', 'docx', 'doc', 'txt']

  const handleDrag = (e) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true)
    } else if (e.type === "dragleave") {
      setDragActive(false)
    }
  }

  const handleDrop = (e) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelect(e.dataTransfer.files[0])
    }
  }

  const handleFileSelect = (selectedFile) => {
    setError('')
    
    const fileName = selectedFile.name
    const fileExtension = fileName.split('.').pop().toLowerCase()
    
    if (!allowedExtensions.includes(fileExtension)) {
      setError(`Invalid file type. Allowed: ${allowedExtensions.join(', ')}`)
      return
    }

    if (selectedFile.size > 16 * 1024 * 1024) {
      setError('File is too large. Maximum size is 16MB.')
      return
    }

    setFile(selectedFile)
  }

  const handleUpload = async () => {
    if (!file) {
      setError('Please select a file')
      return
    }

    setUploading(true)
    setError('')

    try {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('enrich', 'true')
      formData.append('patient_context', JSON.stringify({
        diagnosis: profile?.diagnosis || '',
        condition_stage: profile?.condition_stage || '',
        comorbidities: profile?.comorbidities || [],
        allergies: profile?.allergies || []
      }))

      const response = await axios.post('/api/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })

      // Show review screen with conflicts
      setUploadedTreatments(response.data)
      setReviewing(true)
    } catch (err) {
      console.error('Upload error:', err)
      setError(err.response?.data?.message || 'Failed to upload file. Please try again.')
    } finally {
      setUploading(false)
    }
  }

  const handleConfirmUpload = () => {
    onUpload(uploadedTreatments.treatments)
    onClose()
  }

  const getTotalConflicts = () => {
    if (!uploadedTreatments) return 0
    return uploadedTreatments.treatments.reduce((sum, t) => sum + (t.conflicts?.length || 0), 0)
  }

  return (
    <div className="modal modal-open">
      <div className="modal-box max-w-4xl max-h-[90vh] overflow-y-auto">
        
        {!reviewing ? (
          /* Upload Step */
          <div>
            <h3 className="font-bold text-lg mb-4">Upload Treatment Protocol</h3>

            {/* Drag and Drop Area */}
            <div
              className={`
                border-2 border-dashed rounded-lg p-8 text-center
                transition-colors duration-200
                ${dragActive ? 'border-primary bg-primary bg-opacity-10' : 'border-gray-300'}
                ${file ? 'bg-success bg-opacity-10' : ''}
              `}
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
            >
              {!file ? (
                <>
                  <div className="text-6xl mb-4">📄</div>
                  <p className="text-lg mb-2">Drag and drop your file here</p>
                  <p className="text-sm text-gray-500 mb-4">or</p>
                  <label className="btn btn-primary btn-sm">
                    Browse Files
                    <input
                      type="file"
                      className="hidden"
                      accept=".xlsx,.xls,.csv,.pdf,.docx,.doc,.txt"
                      onChange={(e) => {
                        if (e.target.files && e.target.files[0]) {
                          handleFileSelect(e.target.files[0])
                        }
                      }}
                    />
                  </label>
                </>
              ) : (
                <>
                  <div className="text-6xl mb-4">✅</div>
                  <p className="font-semibold mb-2">{file.name}</p>
                  <p className="text-sm text-gray-500 mb-4">
                    {(file.size / 1024).toFixed(2)} KB
                  </p>
                  <button
                    onClick={() => setFile(null)}
                    className="btn btn-ghost btn-sm"
                  >
                    Choose Different File
                  </button>
                </>
              )}
            </div>

            {/* How it Works */}
            <div className="mt-4 p-4 bg-purple-50 rounded-lg border-2 border-purple-200">
              <p className="text-sm font-semibold mb-2">🤖 AI-Powered Upload:</p>
              <ul className="text-xs space-y-1 text-gray-700">
                <li>✓ Extracts treatments from your file</li>
                <li>✓ Runs AI research on each treatment concurrently</li>
                <li>✓ Fills in missing data (dosage, schedule, goals, scores)</li>
                <li>✓ Flags conflicts between your data and AI recommendations</li>
                <li>✓ You review before adding to protocol</li>
              </ul>
            </div>

            {error && (
              <div className="alert alert-error mt-4">
                <span>{error}</span>
              </div>
            )}

            <div className="modal-action">
              <button onClick={onClose} className="btn btn-ghost" disabled={uploading}>
                Cancel
              </button>
              <button
                onClick={handleUpload}
                className={`btn btn-primary ${uploading ? 'loading' : ''}`}
                disabled={!file || uploading}
              >
                {uploading ? 'Processing & Researching...' : '🔍 Upload & Analyze'}
              </button>
            </div>
          </div>
        ) : (
          /* Review Step */
          <div>
            <h3 className="font-bold text-xl mb-4">
              Review Uploaded Treatments
              {uploadedTreatments.enriched && (
                <span className="badge badge-success badge-lg ml-2">AI Enriched</span>
              )}
            </h3>

            {/* Summary */}
            <div className="grid grid-cols-3 gap-4 mb-6">
              <div className="stat bg-base-200 rounded-lg">
                <div className="stat-title">Treatments</div>
                <div className="stat-value text-primary">{uploadedTreatments.count}</div>
              </div>
              <div className="stat bg-base-200 rounded-lg">
                <div className="stat-title">Conflicts</div>
                <div className={`stat-value ${getTotalConflicts() > 0 ? 'text-warning' : 'text-success'}`}>
                  {getTotalConflicts()}
                </div>
              </div>
              <div className="stat bg-base-200 rounded-lg">
                <div className="stat-title">Enriched</div>
                <div className="stat-value text-success">
                  {uploadedTreatments.treatments.filter(t => t.ai_enriched).length}
                </div>
              </div>
            </div>

            {/* Treatments List */}
            <div className="space-y-3 max-h-96 overflow-y-auto mb-6">
              {uploadedTreatments.treatments.map((treatment, idx) => (
                <div key={idx} className={`card bg-base-200 ${treatment.conflicts?.length > 0 ? 'border-2 border-warning' : ''}`}>
                  <div className="card-body p-4">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <h4 className="font-bold">{treatment.name}</h4>
                        {treatment.description && (
                          <p className="text-sm text-gray-600 mt-1">{treatment.description}</p>
                        )}
                        <div className="flex gap-2 mt-2">
                          {treatment.ai_risk_score && (
                            <span className="badge badge-sm">Risk: {treatment.ai_risk_score}</span>
                          )}
                          {treatment.ai_benefit_score && (
                            <span className="badge badge-sm">Benefit: {treatment.ai_benefit_score}</span>
                          )}
                          {treatment.dosage && (
                            <span className="badge badge-sm badge-outline">{treatment.dosage}</span>
                          )}
                        </div>
                      </div>
                      
                      {treatment.ai_enriched && (
                        <span className="badge badge-success badge-sm">✓ Enriched</span>
                      )}
                    </div>

                    {/* Conflicts */}
                    {treatment.conflicts && treatment.conflicts.length > 0 && (
                      <div className="mt-3 p-3 bg-warning bg-opacity-20 rounded">
                        <p className="text-xs font-semibold mb-2">⚠️ {treatment.conflicts.length} Conflict(s) Detected:</p>
                        {treatment.conflicts.map((conflict, cidx) => (
                          <div key={cidx} className="text-xs mb-2">
                            <strong>{conflict.field}:</strong>
                            <div className="ml-3">
                              <div>Your file: <code className="bg-white px-1 rounded">{conflict.user_value}</code></div>
                              <div>AI suggests: <code className="bg-white px-1 rounded">{conflict.ai_value}</code></div>
                            </div>
                          </div>
                        ))}
                        <p className="text-xs text-gray-600 mt-2 italic">
                          Using AI recommendation. You can edit after adding.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Actions */}
            <div className="modal-action">
              <button onClick={() => {
                setReviewing(false)
                setUploadedTreatments(null)
                setFile(null)
              }} className="btn btn-ghost">
                Back
              </button>
              <button onClick={handleConfirmUpload} className="btn btn-primary btn-lg">
                ✅ Add All to Protocol ({uploadedTreatments.count})
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}