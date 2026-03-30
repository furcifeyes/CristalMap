import { useState } from 'react'
import { Key, Zap, ChevronDown } from 'lucide-react'

const PROVIDERS = [
  { id: 'groq', label: 'Groq', hint: 'gsk_...', url: 'console.groq.com', model: 'Llama 3.3 70B (velocissimo)' },
  { id: 'openrouter', label: 'OpenRouter', hint: 'sk-or-...', url: 'openrouter.ai/keys', model: 'Llama 3.3 70B' },
  { id: 'fireworks', label: 'Fireworks AI', hint: 'fw_...', url: 'fireworks.ai', model: 'Llama 3.3 70B' },
]

export default function ApiKeyModal({ onSave, onSkip }) {
  const [provider, setProvider] = useState('groq')
  const [key, setKey] = useState('')
  const [showInfo, setShowInfo] = useState(false)
  const current = PROVIDERS.find(p => p.id === provider)

  const handleSubmit = (e) => {
    e.preventDefault()
    if (key.trim()) onSave(provider, key.trim())
  }

  return (
    <div className="fixed inset-0 flex items-center justify-center z-50" style={{ background: '#0f0f13' }}>
      <div className="w-full max-w-md p-8 rounded-2xl border" style={{ background: '#16161e', borderColor: '#2a2a3a' }}>

        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold text-lg" style={{ background: '#534AB7' }}>CM</div>
          <div>
            <h1 className="text-2xl font-bold text-white leading-none">CristalMap</h1>
            <p className="text-xs" style={{ color: '#534AB7' }}>il tuo campo di allenamento mentale</p>
          </div>
        </div>

        <p className="text-sm mt-4 mb-6" style={{ color: '#8888aa' }}>Scegli il provider AI e inserisci la tua API key gratuita.</p>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          {/* Provider selector */}
          <div className="grid grid-cols-3 gap-2">
            {PROVIDERS.map(p => (
              <button key={p.id} type="button" onClick={() => setProvider(p.id)}
                className="py-2 px-3 rounded-xl text-sm font-medium border transition-all"
                style={{
                  background: provider === p.id ? '#534AB7' : '#0f0f13',
                  borderColor: provider === p.id ? '#534AB7' : '#2a2a3a',
                  color: provider === p.id ? 'white' : '#8888aa',
                }}>
                {p.label}
              </button>
            ))}
          </div>

          <p className="text-xs" style={{ color: '#555577' }}>
            Modello: {current.model} — key su <span className="text-white">{current.url}</span>
          </p>

          <div className="relative">
            <Key size={16} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: '#534AB7' }} />
            <input
              type="password"
              value={key}
              onChange={e => setKey(e.target.value)}
              placeholder={current.hint}
              className="w-full pl-9 pr-4 py-3 rounded-xl text-white text-sm outline-none border transition-colors"
              style={{ background: '#0f0f13', borderColor: key ? '#534AB7' : '#2a2a3a' }}
              autoFocus
            />
          </div>

          <button type="submit" disabled={!key.trim()}
            className="w-full py-3 rounded-xl font-semibold text-white transition-opacity disabled:opacity-40 flex items-center justify-center gap-2"
            style={{ background: '#534AB7' }}>
            <Zap size={16} />Inizia con AI
          </button>
        </form>

        <div className="relative my-4">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t" style={{ borderColor: '#2a2a3a' }} />
          </div>
          <div className="relative flex justify-center text-xs" style={{ color: '#555566' }}>
            <span className="px-3" style={{ background: '#16161e' }}>oppure</span>
          </div>
        </div>

        <button onClick={onSkip}
          className="w-full py-3 rounded-xl font-semibold transition-colors border text-sm"
          style={{ borderColor: '#2a2a3a', color: '#aaaacc', background: 'transparent' }}
          onMouseEnter={e => e.currentTarget.style.background = '#1e1e2a'}
          onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
          Continua senza AI (manuale)
        </button>

        <button onClick={() => setShowInfo(v => !v)} className="mt-4 text-xs underline block" style={{ color: '#534AB7' }}>
          {showInfo ? 'Nascondi info' : 'Perché questi provider?'}
        </button>
        {showInfo && (
          <p className="mt-2 text-xs leading-relaxed" style={{ color: '#8888aa' }}>
            Groq, OpenRouter e Fireworks offrono tutti API gratuite (con limiti generosi) su modelli Llama 3.3 70B — ottimi per generare storie mnemoniche. Nessuna carta di credito richiesta per iniziare.
          </p>
        )}
      </div>
    </div>
  )
}
