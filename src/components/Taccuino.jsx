import { useState } from 'react'
import { X, BookOpen, ExternalLink, Search } from 'lucide-react'

function strengthColor(s) {
  if (s >= 7) return '#1D9E75'
  if (s >= 4) return '#BA7517'
  if (s > 0) return '#D85A30'
  return '#3a3a4a'
}

export default function Taccuino({ palace, onOpenEditor, onClose }) {
  const [search, setSearch] = useState('')
  const [sortBy, setSortBy] = useState('order')

  const nodes = palace.nodes || []

  const filtered = nodes
    .filter(n => !search || n.concept?.toLowerCase().includes(search.toLowerCase()) || n.definition?.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => {
      if (sortBy === 'strength') return (b.strength || 0) - (a.strength || 0)
      if (sortBy === 'name') return (a.concept || '').localeCompare(b.concept || '')
      return 0
    })

  const withCard = nodes.filter(n => n.card?.explanation).length
  const withNotes = nodes.filter(n => n.userNotes).length

  return (
    <div
      className="fade-in"
      style={{ position: 'absolute', inset: 0, zIndex: 20, background: '#1a1a22', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}
    >
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '13px 20px', borderBottom: '1px solid #2a2a3a', background: '#13131a', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <BookOpen size={17} style={{ color: '#534AB7' }} />
          <div>
            <h2 style={{ margin: 0, fontSize: 14, fontWeight: 600, color: '#e8e8f0' }}>{palace.topic}</h2>
            <p style={{ margin: 0, fontSize: 11, color: '#6e6e8a' }}>
              {nodes.length} concetti · {withCard} con scheda · {withNotes} con note
            </p>
          </div>
        </div>
        <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6e6e8a', padding: 4 }}>
          <X size={17} />
        </button>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 8, padding: '10px 16px', borderBottom: '1px solid #2a2a3a', background: '#13131a', flexShrink: 0 }}>
        <div style={{ position: 'relative', flex: 1 }}>
          <Search size={12} style={{ position: 'absolute', left: 8, top: '50%', transform: 'translateY(-50%)', color: '#6e6e8a' }} />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Cerca concetto..."
            style={{ width: '100%', paddingLeft: 26, paddingRight: 8, paddingTop: 5, paddingBottom: 5, borderRadius: 7, background: '#0a0a0f', border: '1px solid #2a2a3a', color: '#e8e8f0', fontSize: 12, outline: 'none', boxSizing: 'border-box' }}
          />
        </div>
        <select
          value={sortBy}
          onChange={e => setSortBy(e.target.value)}
          style={{ padding: '5px 8px', borderRadius: 7, background: '#0a0a0f', border: '1px solid #2a2a3a', color: '#6e6e8a', fontSize: 12, outline: 'none', cursor: 'pointer', flexShrink: 0 }}
        >
          <option value="order">Ordine palazzo</option>
          <option value="strength">Forza memoria</option>
          <option value="name">Alfabetico</option>
        </select>
      </div>

      {/* Node list */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '10px 14px', display: 'flex', flexDirection: 'column', gap: 5 }}>
        {filtered.length === 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', gap: 10 }}>
            <BookOpen size={40} style={{ color: '#2a2a3a' }} />
            <p style={{ color: '#6e6e8a', fontSize: 13, margin: 0, textAlign: 'center' }}>
              {search ? `Nessun risultato per "${search}"` : 'Nessun concetto nel palazzo.'}
            </p>
          </div>
        )}

        {filtered.map(node => (
          <button
            key={node.id}
            onClick={() => onOpenEditor(node.id)}
            style={{
              display: 'flex', alignItems: 'flex-start', gap: 12,
              padding: '12px 14px', borderRadius: 9,
              background: '#16161e', border: '1px solid #2a2a3a',
              cursor: 'pointer', textAlign: 'left', width: '100%',
              transition: 'border-color 150ms',
            }}
            onMouseEnter={e => e.currentTarget.style.borderColor = '#534AB760'}
            onMouseLeave={e => e.currentTarget.style.borderColor = '#2a2a3a'}
          >
            {/* Strength dot */}
            <div style={{
              width: 8, height: 8, borderRadius: '50%',
              background: strengthColor(node.strength),
              flexShrink: 0, marginTop: 4,
            }} />

            <div style={{ flex: 1, minWidth: 0 }}>
              {/* Concept + badges */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 13, fontWeight: 600, color: '#e8e8f0' }}>{node.concept}</span>
                {node.card?.explanation && (
                  <span style={{ fontSize: 9, fontWeight: 700, color: '#534AB7', background: '#534AB720', padding: '1px 5px', borderRadius: 4, flexShrink: 0 }}>SCHEDA</span>
                )}
                {node.userNotes && (
                  <span style={{ fontSize: 10, color: '#BA7517', flexShrink: 0 }}>✎</span>
                )}
              </div>
              {/* Definition snippet */}
              {node.definition && (
                <p style={{ margin: 0, fontSize: 12, color: '#6e6e8a', lineHeight: 1.5, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {node.definition}
                </p>
              )}
              {/* Explanation preview */}
              {node.card?.explanation && (
                <p style={{ margin: '4px 0 0', fontSize: 12, color: '#7878a0', lineHeight: 1.5, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontStyle: 'italic' }}>
                  {node.card.explanation.substring(0, 110)}{node.card.explanation.length > 110 ? '…' : ''}
                </p>
              )}
            </div>

            <ExternalLink size={13} style={{ color: '#3a3a52', flexShrink: 0, marginTop: 3 }} />
          </button>
        ))}
      </div>
    </div>
  )
}
