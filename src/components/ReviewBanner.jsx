import { Zap } from 'lucide-react'

export default function ReviewBanner({ dueCount, onStart }) {
  if (!dueCount || dueCount <= 0) return null

  return (
    <div
      className="flex items-center justify-between px-5 py-3"
      style={{ background: '#111118', borderBottom: '1px solid #2a2a3a' }}
    >
      <div className="flex items-center gap-2">
        <Zap size={15} style={{ color: '#534AB7' }} />
        <span className="text-sm font-medium" style={{ color: '#e8e8f0' }}>
          Hai {dueCount} {dueCount === 1 ? 'nodo' : 'nodi'} da ripassare oggi
        </span>
      </div>
      <button
        onClick={onStart}
        className="text-sm font-semibold px-4 py-1.5 rounded-lg transition-colors"
        style={{ background: '#534AB7', color: 'white' }}
      >
        Inizia sessione →
      </button>
    </div>
  )
}
