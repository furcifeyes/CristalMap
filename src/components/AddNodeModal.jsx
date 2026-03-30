import { useState } from 'react'
import { X, Loader2, Sparkles } from 'lucide-react'
import { callLLM } from '../utils/llm'
import { v4 as uuidv4 } from 'uuid'

const SENSES = ['visivo', 'uditivo', 'tattile', 'olfattivo', 'gustativo']

export default function AddNodeModal({ palace, onAdd, onClose }) {
  const [concept, setConcept] = useState('')
  const [definition, setDefinition] = useState('')
  const [location, setLocation] = useState('')
  const [story, setStory] = useState('')
  const [selectedSenses, setSelectedSenses] = useState(['visivo'])
  const [selectedConnections, setSelectedConnections] = useState([])
  const [generatingStory, setGeneratingStory] = useState(false)
  const [error, setError] = useState(null)

  const toggleSense = (s) => setSelectedSenses(prev =>
    prev.includes(s) ? prev.filter(x => x !== s) : [...prev, s]
  )
  const toggleConnection = (id) => setSelectedConnections(prev =>
    prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
  )

  const handleGenerateStory = async () => {
    if (!concept.trim()) return
    setGeneratingStory(true)
    setError(null)
    try {
      const result = await callLLM({
        systemPrompt: 'Sei un maestro del metodo dei loci. Genera una storia mnemonica bizzarra, sensoriale e indimenticabile. Rispondi SOLO con la storia, nessun testo extra.',
        userMessage: `Concetto: ${concept}\nDefinizione: ${definition || ''}\nLuogo: ${location || 'palazzo mentale'}`,
        maxTokens: 300,
      })
      setStory(result)
    } catch (err) {
      setError(err.message)
    } finally {
      setGeneratingStory(false)
    }
  }

  const handleAdd = () => {
    if (!concept.trim()) return
    const newNode = {
      id: uuidv4(),
      concept: concept.trim(),
      definition: definition.trim(),
      location: location.trim() || palace.environment || '',
      anchor: '',
      story: story.trim(),
      senses: selectedSenses,
      connections: selectedConnections,
      strength: 0,
      last_tested: null,
      next_review: null,
      graphX: null,
      graphY: null,
      sessions: 0,
    }
    onAdd(newNode)
    onClose()
  }

  const inputStyle = {
    width: '100%', padding: '8px 10px', borderRadius: 8,
    background: '#0a0a0f', border: '1px solid #2a2a3a',
    color: '#e8e8f0', fontSize: 13, outline: 'none',
    fontFamily: 'system-ui',
  }
  const labelStyle = { display: 'block', fontSize: 11, color: '#6e6e8a', marginBottom: 5, textTransform: 'uppercase', letterSpacing: '0.07em', fontWeight: 500 }

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 100, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ width: 520, maxHeight: '85vh', overflowY: 'auto', background: '#13131a', border: '1px solid #2a2a3a', borderRadius: 14, padding: 24 }}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#e8e8f0' }}>Aggiungi nodo</h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6e6e8a' }}><X size={18} /></button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {/* Concept */}
          <div>
            <label style={labelStyle}>Concetto *</label>
            <input value={concept} onChange={e => setConcept(e.target.value)} placeholder="Es. Legge di Newton" style={inputStyle} autoFocus />
          </div>

          {/* Definition */}
          <div>
            <label style={labelStyle}>Definizione</label>
            <textarea value={definition} onChange={e => setDefinition(e.target.value)} placeholder="Breve definizione..." rows={2} style={{ ...inputStyle, resize: 'none' }} />
          </div>

          {/* Location */}
          <div>
            <label style={labelStyle}>Luogo nel palazzo</label>
            <input value={location} onChange={e => setLocation(e.target.value)} placeholder={`Es. ${palace?.environment || 'ingresso'}`} style={inputStyle} />
          </div>

          {/* Story */}
          <div>
            <label style={labelStyle}>Storia mnemonica</label>
            <textarea value={story} onChange={e => setStory(e.target.value)} placeholder="Racconta la scena..." rows={3} style={{ ...inputStyle, resize: 'none', marginBottom: 8, fontFamily: 'Georgia, serif' }} />
            {error && <p style={{ fontSize: 12, color: '#D85A30', margin: '0 0 6px' }}>{error}</p>}
            <button
              onClick={handleGenerateStory}
              disabled={!concept.trim() || generatingStory}
              style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '6px 12px', borderRadius: 8, background: '#1e1e2e', border: '1px solid #2a2a3a', color: '#6e6e8a', fontSize: 12, cursor: 'pointer', opacity: (!concept.trim() || generatingStory) ? 0.5 : 1 }}
            >
              {generatingStory ? <Loader2 size={12} className="animate-spin" /> : <Sparkles size={12} />}
              {generatingStory ? 'GDS-01 sta generando...' : 'Genera storia con AI'}
            </button>
          </div>

          {/* Senses */}
          <div>
            <label style={labelStyle}>Sensi</label>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {SENSES.map(s => (
                <button
                  key={s}
                  onClick={() => toggleSense(s)}
                  style={{
                    padding: '4px 10px', borderRadius: 20, fontSize: 12, fontWeight: 500, cursor: 'pointer',
                    background: selectedSenses.includes(s) ? '#534AB720' : '#1e1e2e',
                    border: selectedSenses.includes(s) ? '1px solid #534AB7' : '1px solid #2a2a3a',
                    color: selectedSenses.includes(s) ? '#534AB7' : '#6e6e8a',
                  }}
                >{s}</button>
              ))}
            </div>
          </div>

          {/* Connections */}
          {palace?.nodes?.length > 0 && (
            <div>
              <label style={labelStyle}>Collega a</label>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4, maxHeight: 120, overflowY: 'auto' }}>
                {palace.nodes.map(n => (
                  <label key={n.id} style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', padding: '5px 8px', borderRadius: 7, background: selectedConnections.includes(n.id) ? '#1e1e2e' : 'transparent', border: selectedConnections.includes(n.id) ? '1px solid #2a2a3a' : '1px solid transparent' }}>
                    <input type="checkbox" checked={selectedConnections.includes(n.id)} onChange={() => toggleConnection(n.id)} style={{ accentColor: '#534AB7' }} />
                    <span style={{ fontSize: 13, color: '#e8e8f0' }}>{n.concept}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* Actions */}
          <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
            <button onClick={onClose} style={{ flex: 1, padding: '10px 0', borderRadius: 10, background: '#1e1e2e', border: '1px solid #2a2a3a', color: '#e8e8f0', fontWeight: 500, fontSize: 13, cursor: 'pointer' }}>
              Annulla
            </button>
            <button
              onClick={handleAdd}
              disabled={!concept.trim()}
              style={{ flex: 2, padding: '10px 0', borderRadius: 10, background: '#534AB7', color: '#fff', fontWeight: 600, fontSize: 13, border: 'none', cursor: 'pointer', opacity: !concept.trim() ? 0.4 : 1 }}
            >
              Aggiungi nodo
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
