import { useState } from 'react'
import { Settings, Trash2, Circle, BookOpen, Download, Upload, Clock, LogOut } from 'lucide-react'

function scoreColor(avg) {
  if (avg === null || avg === undefined) return '#3a3a4a'
  if (avg >= 7) return '#1D9E75'
  if (avg >= 4) return '#BA7517'
  return '#D85A30'
}

function avgStrength(nodes) {
  if (!nodes || nodes.length === 0) return null
  return nodes.reduce((s, n) => s + (n.strength || 0), 0) / nodes.length
}

export default function Sidebar({ palaces, activePalaceId, onSelect, onDelete, onNew, onSettings, reviewCounts, onTaccuino, onStorico, onExport, onImport, onSignOut, isMobile = false, isOpen = false, onClose }) {
  const [hoveredId, setHoveredId] = useState(null)

  const activePalace = palaces.find(p => p.id === activePalaceId) || null

  const renderPalaceRow = (palace, depth = 0) => {
    const avg = avgStrength(palace.nodes)
    const dueCount = reviewCounts?.[palace.id] || 0
    const isActive = palace.id === activePalaceId
    const children = palaces.filter(p => p.parentPalaceId === palace.id)

    return [
      <div
        key={palace.id}
        style={{
          position: 'relative',
          display: 'flex', alignItems: 'center', gap: 8,
          padding: '7px 12px',
          margin: '1px 8px',
          marginLeft: 8 + depth * 14,
          borderRadius: 0,
          cursor: 'pointer',
          background: isActive ? '#39FF1412' : 'transparent',
          borderLeft: isActive ? '2px solid #39FF14' : depth > 0 ? '2px solid #39FF1430' : '2px solid transparent',
          transition: 'all 150ms',
        }}
        onClick={() => { onSelect(palace.id); if (isMobile && onClose) onClose() }}
        onMouseEnter={() => setHoveredId(palace.id)}
        onMouseLeave={() => setHoveredId(null)}
      >
        <Circle
          size={depth > 0 ? 6 : 8}
          fill={scoreColor(avg)}
          style={{ color: scoreColor(avg), flexShrink: 0 }}
        />

        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{
            fontSize: depth > 0 ? 11 : 12,
            fontWeight: isActive ? 700 : 400,
            color: isActive ? '#39FF14' : depth > 0 ? '#39FF1460' : '#39FF1499',
            overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
            letterSpacing: '0.05em',
          }}>
            {palace.name}
          </div>
          <div style={{ fontSize: 10, color: '#39FF1440', letterSpacing: '0.08em' }}>
            {palace.nodes?.length || 0} NODE{(palace.nodes?.length || 0) !== 1 ? 'S' : ''}
          </div>
        </div>

        {dueCount > 0 && hoveredId !== palace.id && (
          <span style={{
            fontWeight: 700, padding: '1px 6px',
            background: '#FF2200', color: '#E8FFE8', fontSize: 9, flexShrink: 0,
            letterSpacing: '0.08em', fontFamily: 'inherit',
          }}>
            !{dueCount}
          </span>
        )}

        {hoveredId === palace.id && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            {onExport && !palace.parentPalaceId && (
              <button
                onClick={e => { e.stopPropagation(); onExport(palace.id) }}
                style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 2, flexShrink: 0 }}
                title="Esporta palazzo"
              >
                <Download size={13} style={{ color: '#6e6e8a' }} />
              </button>
            )}
            <button
              onClick={e => { e.stopPropagation(); onDelete(palace.id) }}
              style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 2, flexShrink: 0 }}
              title="Elimina palazzo"
            >
              <Trash2 size={13} style={{ color: '#D85A30' }} />
            </button>
          </div>
        )}
      </div>,
      ...children.flatMap(child => renderPalaceRow(child, depth + 1))
    ]
  }

  const topLevelPalaces = palaces.filter(p => !p.parentPalaceId)

  const mobileStyle = isMobile ? {
    position: 'fixed',
    top: 0, left: 0, bottom: 0,
    zIndex: 100,
    transform: isOpen ? 'translateX(0)' : 'translateX(-100%)',
    transition: 'transform 280ms cubic-bezier(.4,0,.2,1)',
    boxShadow: isOpen ? '4px 0 40px rgba(0,0,0,0.8)' : 'none',
  } : {}

  return (
    <div
      className="flex flex-col h-full flex-shrink-0"
      style={{ width: 260, background: '#0A0010', borderRight: '1px solid #39FF1430', ...mobileStyle }}
    >
      {/* Header GDS-02 */}
      <div style={{ padding: '14px 16px 12px', borderBottom: '1px solid #39FF1430', position: 'relative', overflow: 'hidden' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div
            style={{
              width: 34, height: 34,
              background: '#0D0015',
              border: '1px solid #39FF14',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: '#39FF14', fontWeight: 900, fontSize: 10, letterSpacing: '0.05em',
              flexShrink: 0,
              clipPath: 'polygon(4px 0%, 100% 0%, calc(100% - 4px) 100%, 0% 100%)',
              fontFamily: 'inherit',
            }}
          >
            G02
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: '#39FF14', lineHeight: 1.2, letterSpacing: '0.08em' }}>GDS-02</div>
            <div style={{ fontSize: 9, color: '#39FF1466', letterSpacing: '0.12em' }}>MNEMONIC_ARCHITECT</div>
          </div>
          {isMobile && onClose && (
            <button
              onClick={onClose}
              style={{ background: 'none', border: '1px solid #39FF1430', cursor: 'pointer', color: '#39FF1466', padding: '4px 8px', fontSize: 16, lineHeight: 1, flexShrink: 0 }}
            >
              ✕
            </button>
          )}
        </div>
        {/* Tactical scan line */}
        <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: '1px', background: 'linear-gradient(90deg, transparent, #39FF14, transparent)' }} />
      </div>

      {/* Palaces list — tree */}
      <div className="flex-1 overflow-y-auto" style={{ padding: '8px 0' }}>
        {topLevelPalaces.length === 0 && (
          <p style={{ fontSize: 12, padding: '12px 16px', color: '#6e6e8a' }}>
            Nessun palazzo. Creane uno!
          </p>
        )}
        {topLevelPalaces.flatMap(p => renderPalaceRow(p, 0))}
      </div>

      {/* Bottom area */}
      <div style={{ padding: '10px 12px 14px', borderTop: '1px solid #2a2a3a', display: 'flex', flexDirection: 'column', gap: 8 }}>
        {/* Tactical button style shared */}
        {activePalace && onTaccuino && (
          <button onClick={onTaccuino} style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%', padding: '7px 12px', background: '#39FF1410', border: '1px solid #39FF1430', color: '#39FF1499', fontSize: 11, fontWeight: 600, cursor: 'pointer', letterSpacing: '0.07em', fontFamily: 'inherit' }}>
            <BookOpen size={12} style={{ color: '#39FF14' }} />
            NOTEBOOK
          </button>
        )}
        {onStorico && (
          <button onClick={onStorico} style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%', padding: '7px 12px', background: '#FF660010', border: '1px solid #FF660030', color: '#FF660099', fontSize: 11, fontWeight: 600, cursor: 'pointer', letterSpacing: '0.07em', fontFamily: 'inherit' }}>
            <Clock size={12} style={{ color: '#FF6600' }} />
            SYNC_LOG
          </button>
        )}
        {onImport && (
          <button onClick={onImport} style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%', padding: '7px 12px', background: 'transparent', border: '1px dashed #39FF1430', color: '#39FF1450', fontSize: 11, cursor: 'pointer', letterSpacing: '0.07em', fontFamily: 'inherit' }}>
            <Upload size={12} />
            IMPORT_PALACE
          </button>
        )}
        <button onClick={onNew} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%', padding: '8px 0', border: '1px dashed #39FF1430', background: 'transparent', color: '#39FF1450', fontSize: 11, fontWeight: 600, cursor: 'pointer', letterSpacing: '0.1em', fontFamily: 'inherit' }}>
          + NEW_PALACE
        </button>
        <div style={{ display: 'flex', gap: 6 }}>
          <button onClick={onSettings} style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5, padding: '6px 0', border: 'none', background: 'transparent', color: '#39FF1440', fontSize: 10, cursor: 'pointer', letterSpacing: '0.1em', fontFamily: 'inherit' }} title="Impostazioni">
            <Settings size={11} /> CONFIG
          </button>
          {onSignOut && (
            <button onClick={onSignOut} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5, padding: '6px 10px', border: '1px solid #FF220020', background: 'transparent', color: '#FF220050', fontSize: 10, cursor: 'pointer', letterSpacing: '0.08em', fontFamily: 'inherit' }} title="Esci">
              <LogOut size={11} />
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
