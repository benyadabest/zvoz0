export default function TreatmentItem({ treatment, isSelected, onClick, onEdit, onDelete, categoryStyle }) {
  return (
    <div className="relative group">
      <button
        onClick={onClick}
        className={`
          px-4 py-2 rounded-full font-medium
          transition-all duration-200
          hover:scale-105 hover:shadow-lg
          ${categoryStyle.bg} ${categoryStyle.text}
          ${isSelected ? 'ring-4 ring-primary ring-offset-2 shadow-lg scale-105' : ''}
        `}
      >
        {treatment.name}
      </button>
      
      {/* Action buttons (shows on hover) */}
      <div className="absolute -top-2 -right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
        <button
          onClick={(e) => {
            e.stopPropagation()
            onEdit()
          }}
          className="
            w-6 h-6 rounded-full
            bg-info text-white
            flex items-center justify-center
            hover:scale-110
            text-xs font-bold
          "
          title="Edit treatment"
        >
          ✏
        </button>
        <button
          onClick={(e) => {
            e.stopPropagation()
            onDelete()
          }}
          className="
            w-6 h-6 rounded-full
            bg-error text-white
            flex items-center justify-center
            hover:scale-110
            text-xs font-bold
          "
          title="Delete treatment"
        >
          ×
        </button>
      </div>
    </div>
  )
}