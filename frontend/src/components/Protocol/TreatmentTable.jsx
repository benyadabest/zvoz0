export default function TreatmentTable({ treatments, onEdit, onDelete, onSelect }) {
  const formatSchedule = (schedule) => {
    if (!schedule || !schedule.times || schedule.times.length === 0) return '-'
    return schedule.times.join(', ')
  }

  const formatDays = (schedule) => {
    if (!schedule || !schedule.days || schedule.days.length === 0) return 'Daily'
    if (schedule.days.length === 7) return 'Daily'
    
    const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
    return schedule.days.map(d => dayNames[d]).join(', ')
  }

  const formatGoals = (goals) => {
    if (!goals || goals.length === 0) return '-'
    return goals.map(g => g.specific).join(', ')
  }

  const getRiskBadge = (score) => {
    if (!score) return null
    if (score < 34) return <span className="badge badge-success badge-sm">Risk: {score}</span>
    if (score < 67) return <span className="badge badge-warning badge-sm">Risk: {score}</span>
    return <span className="badge badge-error badge-sm">Risk: {score}</span>
  }

  const getBenefitBadge = (score) => {
    if (!score) return null
    if (score > 66) return <span className="badge badge-success badge-sm">Benefit: {score}</span>
    if (score > 33) return <span className="badge badge-warning badge-sm">Benefit: {score}</span>
    return <span className="badge badge-error badge-sm">Benefit: {score}</span>
  }

  return (
    <div className="bg-white rounded-lg shadow-sm overflow-hidden">
      <div className="overflow-x-auto">
        <table className="table table-zebra">
          <thead>
            <tr>
              <th>Treatment</th>
              <th>Goal</th>
              <th>Schedule</th>
              <th>Days</th>
              <th>Dosage</th>
              <th>With Food</th>
              <th>Scores</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {treatments.length === 0 ? (
              <tr>
                <td colSpan="8" className="text-center py-8 text-gray-400">
                  No treatments yet
                </td>
              </tr>
            ) : (
              treatments.map(treatment => (
                <tr 
                  key={treatment.id}
                  className="hover cursor-pointer"
                  onClick={() => onSelect(treatment)}
                >
                  <td>
                    <div>
                      <div className="font-semibold">{treatment.name}</div>
                      {treatment.generic_name && (
                        <div className="text-xs text-gray-500">{treatment.generic_name}</div>
                      )}
                      <div className="text-xs text-gray-500">{treatment.category}</div>
                    </div>
                  </td>
                  <td className="text-sm">{formatGoals(treatment.goals)}</td>
                  <td className="text-sm">{formatSchedule(treatment.schedule)}</td>
                  <td className="text-sm">{formatDays(treatment.schedule)}</td>
                  <td className="text-sm">{treatment.dosage || '-'}</td>
                  <td className="text-sm">
                    {treatment.with_food === null ? '-' : treatment.with_food ? '✓' : '✗'}
                  </td>
                  <td>
                    <div className="flex flex-col gap-1">
                      {getRiskBadge(treatment.ai_risk_score)}
                      {getBenefitBadge(treatment.ai_benefit_score)}
                    </div>
                  </td>
                  <td>
                    <div className="flex gap-1">
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          onEdit(treatment)
                        }}
                        className="btn btn-ghost btn-xs"
                      >
                        ✏️
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          onDelete(treatment.id)
                        }}
                        className="btn btn-ghost btn-xs text-error"
                      >
                        🗑️
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
