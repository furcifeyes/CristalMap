import { useState, useEffect, useRef } from 'react'
import { X, MapPin, Anchor, Loader2, RefreshCw, Dumbbell, Search, Edit2, BookOpen, ChevronsDown, ExternalLink } from 'lucide-react'
import { regenerateStory, evaluateAnswer, generatePalace } from '../utils/llm'

function CardSection({ title, content, items }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <p style={{ margin: '0 0 6px', fontSize: 11, fontWeight: 500, color: '#6e6e8a', textTransform: 'uppercase', letterSpacing: '0.08em' }}>{title}</p>
      {content && <p style={{ margin: 0, fontSize: 13, lineHeight: 1.75, color: '#d0d0e8' }}>{content}</p>}
      {items && (
        <ul style={{ margin: 0, paddingLeft: 16, display: 'flex', flexDirection: 'column', gap: 4 }}>
          {items.map((item, i) => (
            <li key={i} style={{ fontSize: 13, color: '#d0d0e8', lineHeight: 1.6 }}>{item}</li>
          ))}
        </ul>
      )}
    </div>
  )
}

const SENSE_COLORS = {
  visivo: '#534AB7',
  uditivo: '#1D9E75',
  tattile: '#D85A30',
  olfattivo: '#BA7517',
  gustativo: '#e07777',
}

const ALL_SENSES = ['visivo', 'uditivo', 'tattile', 'olfattivo', 'gustativo']

function strengthColor(s) {
  if (s >= 10) return '#534AB7'
  if (s >= 7) return '#1D9E75'
  if (s >= 4) return '#BA7517'
  return '#D85A30'
}

function scoreColor(s) {
  if (s >= 8) return '#1D9E75'
  if (s >= 5) return '#BA7517'
  return '#D85A30'
}

function formatNextReview(isoStr) {
  if (!isoStr) return 'Non pianificato'
  const diff = Math.ceil((new Date(isoStr) - new Date()) / (1000 * 60 * 60 * 24))
  if (diff <= 0) return 'Oggi!'
  if (diff === 1) return 'Domani'
  return `Tra ${diff} giorni`
}

function getNextReview(strength) {
  const days = strength <= 3 ? 1 : strength <= 6 ? 3 : strength <= 9 ? 7 : 30
  const d = new Date()
  d.setDate(d.getDate() + days)
  return d.toISOString()
}

export default function NodePanel({ node, palaceTopic, palaceEnvironment, palaceId, palaceName, onClose, onTrainNode, onSherlockNode, onUpdateNode, onDeleteNode, allNodes, subPalace, onCreateSubPalace, onNavigateToSubPalace, onOpenEditor, isMobile = false, panelWidth = 320, onResizeStart }) {
  const [tab, setTab] = useState('storia')
  const [regenerating, setRegenerating] = useState(false)
  const [regenError, setRegenError] = useState(null)
  // Train tab state
  const [answer, setAnswer] = useState('')
  const [evalLoading, setEvalLoading] = useState(false)
  const [evalResult, setEvalResult] = useState(null)
  const [evalError, setEvalError] = useState(null)

  // Sub-palace creation state
  const [subPalaceLoading, setSubPalaceLoading] = useState(false)
  const [subPalaceError, setSubPalaceError] = useState(null)

  // Mobile bottom-sheet drag-to-dismiss
  const [sheetDragY, setSheetDragY] = useState(0)
  const [isDraggingSheet, setIsDraggingSheet] = useState(false)
  const touchStartY = useRef(0)

  const handleSheetTouchStart = (e) => {
    touchStartY.current = e.touches[0].clientY
    setIsDraggingSheet(true)
  }
  const handleSheetTouchMove = (e) => {
    const dy = e.touches[0].clientY - touchStartY.current
    if (dy > 0) setSheetDragY(dy)
  }
  const handleSheetTouchEnd = () => {
    setIsDraggingSheet(false)
    if (sheetDragY > 90) { setSheetDragY(0); onClose() }
    else setSheetDragY(0)
  }

  // Edit mode state
  const [editMode, setEditMode] = useState(false)
  const [editConcept, setEditConcept] = useState('')
  const [editDefinition, setEditDefinition] = useState('')
  const [editStory, setEditStory] = useState('')
  const [editLocation, setEditLocation] = useState('')
  const [editAnchor, setEditAnchor] = useState('')
  const [editSenses, setEditSenses] = useState([])
  const [regenEditError, setRegenEditError] = useState(null)
  const [regenEditLoading, setRegenEditLoading] = useState(false)

  // Reset all state when the selected node changes
  useEffect(() => {
    setEditMode(false)
    setAnswer('')
    setEvalResult(null)
    setEvalError(null)
    setRegenError(null)
    setSubPalaceLoading(false)
    setSubPalaceError(null)
  }, [node?.id])

  if (!node) return null

  const enterEdit = () => {
    setEditConcept(node.concept || '')
    setEditDefinition(node.definition || '')
    setEditStory(node.story || '')
    setEditLocation(node.location || '')
    setEditAnchor(node.anchor || '')
    setEditSenses(node.senses ? [...node.senses] : [])
    setRegenEditError(null)
    setEditMode(true)
  }

  const cancelEdit = () => {
    setEditMode(false)
    setRegenEditError(null)
  }

  const saveEdit = () => {
    onUpdateNode({
      ...node,
      concept: editConcept.trim(),
      definition: editDefinition.trim(),
      story: editStory.trim(),
      location: editLocation.trim(),
      anchor: editAnchor.trim(),
      senses: editSenses,
    })
    setEditMode(false)
  }

  const toggleEditSense = (s) => {
    setEditSenses(prev => prev.includes(s) ? prev.filter(x => x !== s) : [...prev, s])
  }

  const handleRegenEditStory = async () => {
    setRegenEditLoading(true)
    setRegenEditError(null)
    try {
      const newStory = await regenerateStory(editConcept, editDefinition, editLocation, editAnchor)
      setEditStory(newStory)
    } catch (err) {
      setRegenEditError(err.message)
    } finally {
      setRegenEditLoading(false)
    }
  }

  const handleCreateSubPalace = async () => {
    setSubPalaceLoading(true)
    setSubPalaceError(null)
    try {
      const data = await generatePalace(
        node.concept,
        palaceEnvironment || 'luogo familiare',
        node.anchor || node.concept + ' — sottoconcetti correlati',
        6
      )
      onCreateSubPalace(data, node.id)
    } catch (err) {
      setSubPalaceError(err.message)
    } finally {
      setSubPalaceLoading(false)
    }
  }

  const handleRegenerate = async () => {
    setRegenerating(true)
    setRegenError(null)
    try {
      const newStory = await regenerateStory(node.concept, node.definition, node.location, node.anchor)
      onUpdateNode({ ...node, story: newStory })
    } catch (err) {
      setRegenError(err.message)
    } finally {
      setRegenerating(false)
    }
  }

  const handleEvaluate = async () => {
    if (!answer.trim()) return
    setEvalLoading(true)
    setEvalError(null)
    setEvalResult(null)
    try {
      const ev = await evaluateAnswer(node.concept, node.story, answer)
      setEvalResult(ev)
      const oldStrength = node.strength || 0
      const newStrength = Math.min(10, Math.max(0, Math.round((oldStrength + ev.score) / 2)))
      onUpdateNode({
        ...node,
        strength: newStrength,
        last_tested: new Date().toISOString(),
        next_review: getNextReview(newStrength),
        sessions: (node.sessions || 0) + 1,
      })
    } catch (err) {
      setEvalError(err.message)
    } finally {
      setEvalLoading(false)
    }
  }

  const strength = node.strength || 0
  const color = strengthColor(strength)
  const tabs = ['storia', 'definizione', 'conosci', 'allenati']

  const inputStyle = {
    width: '100%', padding: '7px 10px', borderRadius: 8,
    background: '#0a0a0f', border: '1px solid #2a2a3a',
    color: '#e8e8f0', fontSize: 13, outline: 'none',
    fontFamily: 'system-ui', boxSizing: 'border-box',
  }

  const panelStyle = isMobile
    ? {
        position: 'fixed',
        bottom: 0, left: 0, right: 0,
        maxHeight: '80vh',
        background: '#13131a',
        borderTop: '2px solid #39FF1440',
        borderRadius: '16px 16px 0 0',
        display: 'flex', flexDirection: 'column',
        zIndex: 40,
        overflowY: 'auto',
        transform: `translateY(${sheetDragY}px)`,
        transition: isDraggingSheet ? 'none' : 'transform 250ms ease',
        paddingBottom: 'env(safe-area-inset-bottom, 16px)',
      }
    : {
        width: panelWidth,
        background: '#13131a',
        borderLeft: '1px solid #2a2a3a',
        display: 'flex', flexDirection: 'column',
        height: '100%',
        overflowY: 'auto',
        flexShrink: 0,
        position: 'relative',
      }

  return (
    <div className="panel-slide-in" style={panelStyle}>

      {/* Mobile: pill handle — touch to drag-dismiss */}
      {isMobile && (
        <div
          onTouchStart={handleSheetTouchStart}
          onTouchMove={handleSheetTouchMove}
          onTouchEnd={handleSheetTouchEnd}
          style={{ padding: '10px 0 4px', display: 'flex', justifyContent: 'center', flexShrink: 0, touchAction: 'none', cursor: 'grab' }}
        >
          <div style={{ width: 44, height: 4, borderRadius: 2, background: '#39FF1430' }} />
        </div>
      )}

      {/* Desktop: left-edge resize handle */}
      {!isMobile && onResizeStart && (
        <div
          onMouseDown={onResizeStart}
          style={{
            position: 'absolute', left: 0, top: 0, bottom: 0, width: 6,
            cursor: 'col-resize', zIndex: 20, background: 'transparent', transition: 'background 150ms',
          }}
          onMouseEnter={e => { e.currentTarget.style.background = '#39FF1420' }}
          onMouseLeave={e => { e.currentTarget.style.background = 'transparent' }}
        />
      )}

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', padding: '14px 16px', borderBottom: '1px solid #2a2a3a', background: '#13131a', position: 'sticky', top: 0, zIndex: 10 }}>
        <h2 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: '#e8e8f0', lineHeight: 1.3, paddingRight: 8 }}>
          {editMode ? 'Modifica nodo' : node.concept}
        </h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
          {!editMode && (
            <>
              <button
                onClick={enterEdit}
                title="Modifica"
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6e6e8a', padding: 2 }}
              >
                <Edit2 size={15} />
              </button>
              {onDeleteNode && (
                <button
                  onClick={() => {
                    if (window.confirm(`Eliminare il nodo "${node.concept}"?`)) onDeleteNode(node.id)
                  }}
                  title="Elimina nodo"
                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#D85A3066', padding: 2 }}
                  onMouseEnter={e => e.currentTarget.style.color = '#D85A30'}
                  onMouseLeave={e => e.currentTarget.style.color = '#D85A3066'}
                >
                  <X size={15} />
                </button>
              )}
            </>
          )}
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6e6e8a', padding: 2 }}>
            <X size={17} />
          </button>
        </div>
      </div>

      {/* Edit Mode */}
      {editMode ? (
        <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <label style={{ display: 'block', fontSize: 11, color: '#6e6e8a', marginBottom: 5, textTransform: 'uppercase', letterSpacing: '0.07em' }}>Concetto</label>
            <input value={editConcept} onChange={e => setEditConcept(e.target.value)} style={inputStyle} />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: 11, color: '#6e6e8a', marginBottom: 5, textTransform: 'uppercase', letterSpacing: '0.07em' }}>Definizione</label>
            <textarea value={editDefinition} onChange={e => setEditDefinition(e.target.value)} rows={3} style={{ ...inputStyle, resize: 'none' }} />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: 11, color: '#6e6e8a', marginBottom: 5, textTransform: 'uppercase', letterSpacing: '0.07em' }}>Storia mnemonica</label>
            <textarea value={editStory} onChange={e => setEditStory(e.target.value)} rows={4} style={{ ...inputStyle, resize: 'none', fontFamily: 'Georgia, serif' }} />
            {regenEditError && <p style={{ fontSize: 12, color: '#D85A30', margin: '4px 0 0' }}>{regenEditError}</p>}
            <button
              onClick={handleRegenEditStory}
              disabled={regenEditLoading}
              style={{ display: 'flex', alignItems: 'center', gap: 5, marginTop: 6, padding: '5px 10px', borderRadius: 7, background: '#1e1e2e', border: '1px solid #2a2a3a', color: '#6e6e8a', fontSize: 12, cursor: 'pointer' }}
            >
              {regenEditLoading ? <Loader2 size={12} className="animate-spin" /> : <RefreshCw size={12} />}
              {regenEditLoading ? 'Rigenerando...' : 'Rigenera storia'}
            </button>
          </div>
          <div>
            <label style={{ display: 'block', fontSize: 11, color: '#6e6e8a', marginBottom: 5, textTransform: 'uppercase', letterSpacing: '0.07em' }}>Luogo nel palazzo</label>
            <input value={editLocation} onChange={e => setEditLocation(e.target.value)} style={inputStyle} />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: 11, color: '#6e6e8a', marginBottom: 5, textTransform: 'uppercase', letterSpacing: '0.07em' }}>Ancora</label>
            <input value={editAnchor} onChange={e => setEditAnchor(e.target.value)} style={inputStyle} />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: 11, color: '#6e6e8a', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.07em' }}>Sensi</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {ALL_SENSES.map(s => (
                <button
                  key={s}
                  onClick={() => toggleEditSense(s)}
                  style={{
                    padding: '3px 9px', borderRadius: 20, fontSize: 11, fontWeight: 500, cursor: 'pointer',
                    background: editSenses.includes(s) ? ((SENSE_COLORS[s] || '#534AB7') + '20') : '#1e1e2e',
                    border: editSenses.includes(s) ? `1px solid ${SENSE_COLORS[s] || '#534AB7'}` : '1px solid #2a2a3a',
                    color: editSenses.includes(s) ? (SENSE_COLORS[s] || '#534AB7') : '#6e6e8a',
                  }}
                >{s}</button>
              ))}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
            <button
              onClick={cancelEdit}
              style={{ flex: 1, padding: '9px 0', borderRadius: 10, background: '#1e1e2e', border: '1px solid #2a2a3a', color: '#e8e8f0', fontWeight: 500, fontSize: 13, cursor: 'pointer' }}
            >
              Annulla
            </button>
            <button
              onClick={saveEdit}
              style={{ flex: 2, padding: '9px 0', borderRadius: 10, background: '#1D9E75', color: '#fff', fontWeight: 600, fontSize: 13, border: 'none', cursor: 'pointer' }}
            >
              Salva
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Tabs */}
          <div style={{ display: 'flex', gap: 2, padding: '8px 12px', borderBottom: '1px solid #2a2a3a', background: '#13131a' }}>
            {tabs.map(t => (
              <button
                key={t}
                onClick={() => setTab(t)}
                style={{
                  flex: 1, padding: '6px 0', borderRadius: 7, fontSize: 12, fontWeight: 500,
                  border: tab === t ? 'none' : '1px solid #2a2a3a',
                  background: tab === t ? '#534AB7' : 'transparent',
                  color: tab === t ? '#fff' : '#6e6e8a',
                  cursor: 'pointer',
                  textTransform: 'capitalize',
                }}
              >
                {t}
              </button>
            ))}
          </div>

          <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 14 }}>
            {/* TAB: Storia */}
            {tab === 'storia' && (
              <>
                <div>
                  <p style={{ margin: '0 0 6px', fontSize: 11, fontWeight: 500, color: '#6e6e8a', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Storia mnemonica</p>
                  <div style={{ padding: 12, borderRadius: 10, background: '#0a0a0f', border: '1px solid #2a2a3a', fontSize: 13, lineHeight: 1.8, color: '#e5e5e5', fontFamily: 'Georgia, serif', marginBottom: 10 }}>
                    {node.story || '—'}
                  </div>
                  {regenError && <p style={{ fontSize: 12, color: '#D85A30', marginBottom: 6 }}>{regenError}</p>}
                  <button
                    onClick={handleRegenerate}
                    disabled={regenerating}
                    style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '6px 12px', borderRadius: 8, background: '#1e1e2e', border: '1px solid #2a2a3a', color: '#6e6e8a', fontSize: 12, cursor: 'pointer' }}
                  >
                    {regenerating ? <Loader2 size={12} className="animate-spin" /> : <RefreshCw size={12} />}
                    {regenerating ? 'Rigenerando...' : 'Rigenera storia'}
                  </button>
                </div>

                {node.senses && node.senses.length > 0 && (
                  <div>
                    <p style={{ margin: '0 0 8px', fontSize: 11, fontWeight: 500, color: '#6e6e8a', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Sensi</p>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {node.senses.map(sense => (
                        <span key={sense} style={{
                          fontSize: 11, padding: '3px 8px', borderRadius: 20, fontWeight: 500,
                          background: ((SENSE_COLORS[sense] || '#3a3a4a') + '25'),
                          color: SENSE_COLORS[sense] || '#6e6e8a',
                          border: `1px solid ${(SENSE_COLORS[sense] || '#3a3a4a')}40`,
                        }}>
                          {sense}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Strength bar */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                    <p style={{ margin: 0, fontSize: 11, fontWeight: 500, color: '#6e6e8a', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Forza memoria</p>
                    <span style={{ fontSize: 15, fontWeight: 700, color }}>{strength}/10</span>
                  </div>
                  <div style={{ height: 6, borderRadius: 3, background: '#2a2a3a', overflow: 'hidden' }}>
                    <div style={{ height: '100%', borderRadius: 3, width: `${(strength / 10) * 100}%`, background: color, transition: 'width 400ms' }} />
                  </div>
                </div>

                <div>
                  <p style={{ margin: '0 0 4px', fontSize: 11, fontWeight: 500, color: '#6e6e8a', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Prossimo ripasso</p>
                  <p style={{ margin: 0, fontSize: 13, fontWeight: 500, color: node.next_review && new Date(node.next_review) <= new Date() ? '#1D9E75' : '#e8e8f0' }}>
                    {formatNextReview(node.next_review)}
                  </p>
                </div>
              </>
            )}

            {/* TAB: Definizione */}
            {tab === 'definizione' && (
              <>
                <div>
                  <p style={{ margin: '0 0 6px', fontSize: 11, fontWeight: 500, color: '#6e6e8a', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Definizione</p>
                  <p style={{ margin: 0, fontSize: 13, lineHeight: 1.7, color: '#e8e8f0' }}>{node.definition || '—'}</p>
                </div>
                <div>
                  <p style={{ margin: '0 0 6px', fontSize: 11, fontWeight: 500, color: '#6e6e8a', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Luogo nel palazzo</p>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 10px', borderRadius: 8, background: '#0a0a0f', border: '1px solid #2a2a3a' }}>
                    <MapPin size={12} style={{ color: '#534AB7', flexShrink: 0 }} />
                    <span style={{ fontSize: 13, color: '#e8e8f0' }}>{node.location || '—'}</span>
                  </div>
                </div>
                <div>
                  <p style={{ margin: '0 0 6px', fontSize: 11, fontWeight: 500, color: '#6e6e8a', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Ancora</p>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 10px', borderRadius: 8, background: '#0a0a0f', border: '1px solid #2a2a3a' }}>
                    <Anchor size={12} style={{ color: '#BA7517', flexShrink: 0 }} />
                    <span style={{ fontSize: 13, color: '#e8e8f0' }}>{node.anchor || '—'}</span>
                  </div>
                </div>
                {allNodes && (node.connections || []).length > 0 && (
                  <div>
                    <p style={{ margin: '0 0 8px', fontSize: 11, fontWeight: 500, color: '#6e6e8a', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Nodi collegati</p>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                      {(node.connections || []).map(cid => {
                        const cn = allNodes.find(n => n.id === cid)
                        if (!cn) return null
                        return (
                          <div key={cid} style={{ padding: '6px 10px', borderRadius: 7, background: '#1e1e2e', border: '1px solid #2a2a3a', fontSize: 12, color: '#e8e8f0' }}>
                            → {cn.concept}
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}
              </>
            )}

            {/* TAB: Conosci */}
            {tab === 'conosci' && (
              <div style={{ paddingTop: 8 }}>
                {node.card?.explanation ? (
                  <>
                    <p style={{ margin: '0 0 6px', fontSize: 11, fontWeight: 500, color: '#6e6e8a', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Anteprima</p>
                    <p style={{ margin: '0 0 14px', fontSize: 13, color: '#8888aa', lineHeight: 1.65, fontStyle: 'italic' }}>
                      {node.card.explanation.substring(0, 160)}{node.card.explanation.length > 160 ? '…' : ''}
                    </p>
                    {node.userNotes && (
                      <p style={{ margin: '0 0 14px', fontSize: 12, color: '#BA7517', lineHeight: 1.6, fontStyle: 'italic' }}>
                        ✎ {node.userNotes.substring(0, 100)}{node.userNotes.length > 100 ? '…' : ''}
                      </p>
                    )}
                  </>
                ) : (
                  <div style={{ textAlign: 'center', paddingTop: 16, paddingBottom: 8 }}>
                    <BookOpen size={32} style={{ color: '#2a2a3a', marginBottom: 10 }} />
                    <p style={{ color: '#6e6e8a', fontSize: 13, marginBottom: 0, lineHeight: 1.6 }}>
                      Apri l'editor per generare e annotare la conoscenza su <strong style={{ color: '#e8e8f0' }}>{node.concept}</strong>
                    </p>
                  </div>
                )}
                <button
                  onClick={() => onOpenEditor && onOpenEditor(node.id)}
                  style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                    width: '100%', padding: '10px 0', borderRadius: 10,
                    background: '#534AB7', color: '#fff',
                    fontWeight: 600, fontSize: 13, border: 'none', cursor: 'pointer',
                    marginTop: 4,
                  }}
                >
                  <ExternalLink size={13} /> Apri Editor
                </button>
              </div>
            )}

            {/* TAB: Allenati */}
            {tab === 'allenati' && (
              <>
                <div style={{ padding: 12, borderRadius: 10, background: '#0a0a0f', border: '1px solid #2a2a3a', textAlign: 'center' }}>
                  <p style={{ margin: '0 0 4px', fontSize: 11, color: '#6e6e8a', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Concetto</p>
                  <h3 style={{ margin: 0, fontSize: 20, fontWeight: 700, color: '#e8e8f0' }}>{node.concept}</h3>
                </div>

                {!evalResult ? (
                  <>
                    <div>
                      <label style={{ display: 'block', fontSize: 12, color: '#e8e8f0', marginBottom: 8 }}>
                        Descrivi la storia mnemonica che ricordi
                      </label>
                      <textarea
                        value={answer}
                        onChange={e => setAnswer(e.target.value)}
                        placeholder="Racconta la storia..."
                        rows={4}
                        style={{ width: '100%', padding: '10px 12px', borderRadius: 8, background: '#0a0a0f', border: '1px solid #2a2a3a', color: '#e8e8f0', fontSize: 13, lineHeight: 1.6, resize: 'none', outline: 'none', fontFamily: 'system-ui' }}
                      />
                      {evalError && <p style={{ fontSize: 12, color: '#D85A30', marginTop: 4 }}>{evalError}</p>}
                    </div>
                    <button
                      onClick={handleEvaluate}
                      disabled={!answer.trim() || evalLoading}
                      style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, width: '100%', padding: '10px 0', borderRadius: 10, background: '#534AB7', color: '#fff', fontWeight: 600, fontSize: 13, border: 'none', cursor: 'pointer', opacity: (!answer.trim() || evalLoading) ? 0.4 : 1 }}
                    >
                      {evalLoading ? <><Loader2 size={14} className="animate-spin" /> GDS-01 sta elaborando...</> : 'Valuta'}
                    </button>
                  </>
                ) : (
                  <>
                    <div style={{ padding: 16, borderRadius: 10, background: '#0a0a0f', border: `1px solid ${scoreColor(evalResult.score)}40`, textAlign: 'center' }}>
                      <p style={{ margin: '0 0 4px', fontSize: 44, fontWeight: 700, color: scoreColor(evalResult.score), lineHeight: 1 }}>{evalResult.score}</p>
                      <p style={{ margin: '0 0 10px', fontSize: 11, color: '#6e6e8a' }}>su 10</p>
                      <p style={{ margin: 0, fontSize: 13, color: '#e8e8f0', lineHeight: 1.6 }}>{evalResult.feedback}</p>
                    </div>
                    <div style={{ padding: 12, borderRadius: 8, background: '#1e1e2e', border: '1px solid #2a2a3a' }}>
                      <p style={{ margin: '0 0 6px', fontSize: 11, color: '#6e6e8a', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Storia originale</p>
                      <p style={{ margin: 0, fontSize: 12, color: '#8888aa', lineHeight: 1.7, fontFamily: 'Georgia, serif' }}>{node.story}</p>
                    </div>
                    <button
                      onClick={() => { setAnswer(''); setEvalResult(null); setEvalError(null) }}
                      style={{ width: '100%', padding: '9px 0', borderRadius: 10, background: '#1e1e2e', color: '#e8e8f0', fontWeight: 500, fontSize: 13, border: '1px solid #2a2a3a', cursor: 'pointer' }}
                    >
                      Riprova
                    </button>
                  </>
                )}

                <div style={{ borderTop: '1px solid #2a2a3a', paddingTop: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <button
                    onClick={() => onTrainNode(node.id)}
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, width: '100%', padding: '10px 0', borderRadius: 10, background: '#534AB7', color: '#fff', fontWeight: 500, fontSize: 12, border: 'none', cursor: 'pointer' }}
                  >
                    <Dumbbell size={13} /> Sessione completa
                  </button>
                  <button
                    onClick={() => onSherlockNode(node.id)}
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, width: '100%', padding: '10px 0', borderRadius: 10, background: '#1e1e2e', color: '#e8e8f0', fontWeight: 500, fontSize: 12, border: '1px solid #2a2a3a', cursor: 'pointer' }}
                  >
                    <Search size={13} /> Modalità Sherlock
                  </button>
                </div>

                {/* Sub-palace section */}
                <div style={{ borderTop: '1px solid #2a2a3a', paddingTop: 12 }}>
                  <p style={{ margin: '0 0 8px', fontSize: 11, fontWeight: 500, color: '#6e6e8a', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Sotto-palazzo</p>
                  {subPalace ? (
                    <button
                      onClick={() => onNavigateToSubPalace(subPalace.id)}
                      style={{ display: 'flex', alignItems: 'center', gap: 6, width: '100%', padding: '9px 12px', borderRadius: 10, background: '#1e1e2e', border: '1px solid #534AB740', color: '#a0a0cc', fontSize: 12, cursor: 'pointer', fontWeight: 500 }}
                    >
                      <ChevronsDown size={13} style={{ color: '#534AB7' }} /> {subPalace.name}
                    </button>
                  ) : (
                    <>
                      {subPalaceError && <p style={{ color: '#D85A30', fontSize: 12, marginBottom: 6 }}>{subPalaceError}</p>}
                      <button
                        onClick={handleCreateSubPalace}
                        disabled={subPalaceLoading}
                        style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, width: '100%', padding: '9px 0', borderRadius: 10, background: 'transparent', border: '1px dashed #2a2a3a', color: '#6e6e8a', fontSize: 12, cursor: 'pointer', opacity: subPalaceLoading ? 0.6 : 1 }}
                      >
                        {subPalaceLoading ? <><Loader2 size={12} className="animate-spin" /> Generando...</> : <><ChevronsDown size={12} /> Genera sotto-palazzo</>}
                      </button>
                    </>
                  )}
                </div>
              </>
            )}
          </div>
        </>
      )}
    </div>
  )
}
