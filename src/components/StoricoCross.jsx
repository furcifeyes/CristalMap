import { useState, useMemo } from 'react'
import { X, Clock, BookOpen, Search, Trash2 } from 'lucide-react'
import { getGlobalHistory, clearGlobalHistory } from '../utils/llm'

function formatDate(iso) {
  const d = new Date(iso)
  const now = new Date()
  const diffMs = now - d
  const diffDays = Math.floor(diffMs / 86400000)
  if (diffDays === 0) return 'Oggi ' + d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })
  if (diffDays === 1) return 'Ieri ' + d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })
  if (diffDays < 7) return `${diffDays} giorni fa`
  return d.toLocaleDateString('it-IT', { day: '2-digit', month: 'short', year: 'numeric' })
}

function groupByDate(entries) {
  const groups = {}
  entries.forEach(e => {
    const d = new Date(e.timestamp)
    const now = new Date()
    const diffDays = Math.floor((now - d) / 86400000)
    const label = diffDays === 0 ? 'Oggi'
      : diffDays === 1 ? 'Ieri'
      : diffDays < 7 ? 'Questa settimana'
      : diffDays < 30 ? 'Questo mese'
      : 'Precedenti'
    if (!groups[label]) groups[label] = []
    groups[label].push(e)
  })
  return groups
}

// Palette di colori per i badge palazzo (stabile per nome)
function palaceColor(name) {
  const colors = ['#534AB7', '#1D9E75', '#BA7517', '#D85A30', '#7a74cc', '#2ab890']
  let hash = 0
  for (const c of (name || '')) hash = (hash * 31 + c.charCodeAt(0)) & 0xffff
  return colors[hash % colors.length]
}

export default function StoricoCross({ onNavigateToNode, onClose }) {
  const [search, setSearch] = useState('')
  const [filterPalace, setFilterPalace] = useState('all')

  const history = getGlobalHistory()

  const palaceNames = useMemo(() => {
    const names = [...new Set(history.map(e => e.palaceName).filter(Boolean))]
    return names.sort()
  }, [history.length])

  const filtered = useMemo(() => {
    return history.filter(e => {
      const matchSearch = !search || e.conceptName?.toLowerCase().includes(search.toLowerCase()) || e.palaceName?.toLowerCase().includes(search.toLowerCase())
      const matchPalace = filterPalace === 'all' || e.palaceName === filterPalace
      return matchSearch && matchPalace
    })
  }, [history, search, filterPalace])

  const groups = useMemo(() => groupByDate(filtered), [filtered])
  const GROUP_ORDER = ['Oggi', 'Ieri', 'Questa settimana', 'Questo mese', 'Precedenti']

  // Per ogni entry, cerca le note nel Taccuino del palazzo corrispondente
  const getNotesForEntry = (entry) => {
    if (!entry.palaceId || !entry.conceptName) return []
    try {
      const notebook = JSON.parse(localStorage.getItem(`cristalmap_notebook_${entry.palaceId}`) || 'null')
      return notebook?.notes?.[entry.conceptName] || []
    } catch { return [] }
  }

  const handleClearHistory = () => {
    if (window.confirm('Cancellare tutto lo storico studi?')) {
      clearGlobalHistory()
      onClose()
    }
  }

  return (
    <div
      className="fade-in"
      style={{ position: 'absolute', inset: 0, zIndex: 20, background: '#1a1a22', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}
    >
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '13px 20px', borderBottom: '1px solid #2a2a3a', background: '#13131a', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Clock size={17} style={{ color: '#BA7517' }} />
          <div>
            <h2 style={{ margin: 0, fontSize: 14, fontWeight: 600, color: '#e8e8f0' }}>Storico Studi</h2>
            <p style={{ margin: 0, fontSize: 11, color: '#6e6e8a' }}>{filtered.length} sessioni · cross-palazzo</p>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {history.length > 0 && (
            <button
              onClick={handleClearHistory}
              title="Cancella storico"
              style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '5px 10px', borderRadius: 7, background: '#1e1e2e', border: '1px solid #2a2a3a', color: '#D85A3088', fontSize: 11, cursor: 'pointer' }}
              onMouseEnter={e => e.currentTarget.style.color = '#D85A30'}
              onMouseLeave={e => e.currentTarget.style.color = '#D85A3088'}
            >
              <Trash2 size={11} /> Cancella
            </button>
          )}
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6e6e8a', padding: 4 }}>
            <X size={17} />
          </button>
        </div>
      </div>

      {/* Filtri */}
      {history.length > 0 && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 20px', borderBottom: '1px solid #2a2a3a', background: '#13131a', flexShrink: 0, flexWrap: 'wrap' }}>
          {/* Search */}
          <div style={{ position: 'relative', flex: '1 1 160px', minWidth: 120 }}>
            <Search size={12} style={{ position: 'absolute', left: 8, top: '50%', transform: 'translateY(-50%)', color: '#6e6e8a' }} />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Cerca concetto o palazzo..."
              style={{ width: '100%', paddingLeft: 26, paddingRight: 8, paddingTop: 5, paddingBottom: 5, borderRadius: 7, background: '#0a0a0f', border: '1px solid #2a2a3a', color: '#e8e8f0', fontSize: 12, outline: 'none', boxSizing: 'border-box' }}
            />
          </div>
          {/* Palace filter pills */}
          <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
            <button
              onClick={() => setFilterPalace('all')}
              style={{ padding: '3px 10px', borderRadius: 20, fontSize: 11, fontWeight: 500, cursor: 'pointer', background: filterPalace === 'all' ? '#534AB7' : '#1e1e2e', color: filterPalace === 'all' ? '#fff' : '#6e6e8a', border: filterPalace === 'all' ? 'none' : '1px solid #2a2a3a' }}
            >
              Tutti
            </button>
            {palaceNames.map(name => (
              <button
                key={name}
                onClick={() => setFilterPalace(filterPalace === name ? 'all' : name)}
                style={{ padding: '3px 10px', borderRadius: 20, fontSize: 11, fontWeight: 500, cursor: 'pointer', background: filterPalace === name ? palaceColor(name) + '33' : '#1e1e2e', color: filterPalace === name ? palaceColor(name) : '#6e6e8a', border: filterPalace === name ? `1px solid ${palaceColor(name)}` : '1px solid #2a2a3a', maxWidth: 120, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
              >
                {name}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Body */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '16px 20px' }}>

        {history.length === 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', gap: 12 }}>
            <Clock size={48} style={{ color: '#2a2a3a' }} />
            <p style={{ color: '#6e6e8a', fontSize: 14, margin: 0, textAlign: 'center' }}>
              Lo storico si popola quando generi<br />le schede di approfondimento dei nodi.
            </p>
          </div>
        )}

        {filtered.length === 0 && history.length > 0 && (
          <p style={{ color: '#6e6e8a', fontSize: 13, textAlign: 'center', paddingTop: 24 }}>Nessun risultato per "{search}"</p>
        )}

        {GROUP_ORDER.filter(g => groups[g]?.length > 0).map(groupLabel => (
          <div key={groupLabel} style={{ marginBottom: 24 }}>
            <p style={{ margin: '0 0 10px', fontSize: 11, fontWeight: 600, color: '#6e6e8a', textTransform: 'uppercase', letterSpacing: '0.09em' }}>
              {groupLabel}
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {groups[groupLabel].map(entry => {
                const notes = getNotesForEntry(entry)
                const color = palaceColor(entry.palaceName)
                return (
                  <div
                    key={entry.id}
                    onClick={() => entry.palaceId && entry.nodeId && onNavigateToNode(entry.palaceId, entry.nodeId)}
                    style={{
                      padding: '10px 14px',
                      borderRadius: 9,
                      background: '#16161e',
                      border: '1px solid #2a2a3a',
                      cursor: entry.palaceId ? 'pointer' : 'default',
                      transition: 'border-color 150ms',
                    }}
                    onMouseEnter={e => { if (entry.palaceId) e.currentTarget.style.borderColor = color + '60' }}
                    onMouseLeave={e => e.currentTarget.style.borderColor = '#2a2a3a'}
                  >
                    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8, marginBottom: entry.summary ? 6 : 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 7, minWidth: 0 }}>
                        <span style={{ fontSize: 13, fontWeight: 600, color: '#e8e8f0', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {entry.conceptName || '—'}
                        </span>
                        {notes.length > 0 && (
                          <span style={{ fontSize: 10, color: '#BA7517', flexShrink: 0 }}>✎{notes.length}</span>
                        )}
                      </div>
                      <div style={{ display: 'flex', align: 'center', gap: 6, flexShrink: 0 }}>
                        {entry.palaceName && (
                          <span style={{ fontSize: 10, fontWeight: 600, color, background: color + '20', padding: '1px 7px', borderRadius: 10, maxWidth: 100, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {entry.palaceName}
                          </span>
                        )}
                        <span style={{ fontSize: 10, color: '#6e6e8a', flexShrink: 0 }}>{formatDate(entry.timestamp)}</span>
                      </div>
                    </div>

                    {entry.summary && (
                      <p style={{ margin: 0, fontSize: 12, color: '#8888aa', lineHeight: 1.55 }}>
                        {entry.summary}{entry.summary.length >= 120 ? '...' : ''}
                      </p>
                    )}

                    {/* Sottonote dal Taccuino */}
                    {notes.length > 0 && (
                      <div style={{ marginTop: 7, paddingTop: 7, borderTop: '1px solid #2a2a3a', display: 'flex', flexDirection: 'column', gap: 3 }}>
                        {notes.slice(0, 2).map(note => (
                          <p key={note.id} style={{ margin: 0, fontSize: 11, color: '#9090aa', fontStyle: 'italic', lineHeight: 1.5 }}>
                            ✎ {note.inline}
                          </p>
                        ))}
                        {notes.length > 2 && (
                          <p style={{ margin: 0, fontSize: 10, color: '#6e6e8a' }}>+{notes.length - 2} altre note nel Taccuino</p>
                        )}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
