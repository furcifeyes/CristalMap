import { useState } from 'react'
import { X, Loader2, Check, Minus, Sparkles } from 'lucide-react'
import { suggestConnections } from '../utils/llm'

export default function SemanticConnectionsModal({ palace, onAccept, onClose }) {
  const [suggestions, setSuggestions] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [accepted, setAccepted] = useState({})

  const getNodeById = (id) => palace.nodes.find(n => n.id === id)

  const analyze = async () => {
    setLoading(true)
    setError(null)
    try {
      const result = await suggestConnections(palace.nodes)
      // Filter out connections that already exist
      const filtered = result.connections.filter(c => {
        const fromNode = getNodeById(c.from)
        if (!fromNode) return false
        return !fromNode.connections?.includes(c.to)
      })
      setSuggestions(filtered)
      const init = {}
      filtered.forEach((_, i) => { init[i] = true })
      setAccepted(init)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleConfirm = () => {
    const toAccept = (suggestions || []).filter((_, i) => accepted[i])
    onAccept(toAccept)
    onClose()
  }

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 100, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ width: 500, maxHeight: '80vh', overflowY: 'auto', background: '#13131a', border: '1px solid #2a2a3a', borderRadius: 14, padding: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#e8e8f0' }}>Connessioni semantiche</h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6e6e8a' }}><X size={18} /></button>
        </div>

        {!suggestions && !loading && (
          <div style={{ textAlign: 'center', padding: '20px 0' }}>
            <p style={{ color: '#6e6e8a', fontSize: 13, marginBottom: 16 }}>
              Analizza i {palace.nodes.length} concetti e suggerisci connessioni semantiche non ovvie.
            </p>
            {error && <p style={{ color: '#D85A30', fontSize: 12, marginBottom: 12 }}>{error}</p>}
            <button onClick={analyze} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '10px 24px', borderRadius: 10, background: '#534AB7', color: '#fff', fontWeight: 600, fontSize: 13, border: 'none', cursor: 'pointer' }}>
              <Sparkles size={14} /> Analizza connessioni
            </button>
          </div>
        )}

        {loading && (
          <div style={{ textAlign: 'center', padding: '30px 0', color: '#6e6e8a', fontSize: 13 }}>
            <Loader2 size={20} className="animate-spin" style={{ color: '#534AB7', margin: '0 auto 12px', display: 'block' }} />
            GDS-01 sta analizzando i concetti...
          </div>
        )}

        {suggestions && suggestions.length === 0 && (
          <p style={{ color: '#6e6e8a', fontSize: 13, textAlign: 'center', padding: '20px 0' }}>Nessuna nuova connessione significativa trovata.</p>
        )}

        {suggestions && suggestions.length > 0 && (
          <>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 20 }}>
              {suggestions.map((c, i) => {
                const fromNode = getNodeById(c.from)
                const toNode = getNodeById(c.to)
                if (!fromNode || !toNode) return null
                return (
                  <div
                    key={i}
                    onClick={() => setAccepted(a => ({ ...a, [i]: !a[i] }))}
                    style={{ padding: '12px 14px', borderRadius: 10, background: accepted[i] ? '#1e1e2e' : '#0a0a0f', border: `1px solid ${accepted[i] ? '#BA7517' : '#2a2a3a'}`, cursor: 'pointer' }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span style={{ fontSize: 13, fontWeight: 500, color: '#e8e8f0' }}>{fromNode.concept}</span>
                        <span style={{ fontSize: 11, color: '#BA7517', padding: '2px 6px', background: '#BA751720', borderRadius: 4 }}>→ {c.label}</span>
                        <span style={{ fontSize: 13, fontWeight: 500, color: '#e8e8f0' }}>{toNode.concept}</span>
                      </div>
                      <div style={{ width: 20, height: 20, borderRadius: '50%', background: accepted[i] ? '#1D9E75' : '#2a2a3a', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        {accepted[i] ? <Check size={12} color="#fff" /> : <Minus size={12} color="#6e6e8a" />}
                      </div>
                    </div>
                    <p style={{ margin: 0, fontSize: 12, color: '#6e6e8a', lineHeight: 1.5 }}>{c.reason}</p>
                  </div>
                )
              })}
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button onClick={onClose} style={{ flex: 1, padding: '10px 0', borderRadius: 10, background: '#1e1e2e', border: '1px solid #2a2a3a', color: '#e8e8f0', fontWeight: 500, fontSize: 13, cursor: 'pointer' }}>Annulla</button>
              <button onClick={handleConfirm} style={{ flex: 2, padding: '10px 0', borderRadius: 10, background: '#534AB7', color: '#fff', fontWeight: 600, fontSize: 13, border: 'none', cursor: 'pointer' }}>
                Aggiungi {Object.values(accepted).filter(Boolean).length} connessioni
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
