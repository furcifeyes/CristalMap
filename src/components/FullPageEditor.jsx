import { useState, useEffect, useRef } from 'react'
import { X, RefreshCw, Loader2, ChevronDown, ChevronRight, MapPin, Anchor } from 'lucide-react'
import { generateConceptCard, cacheClear } from '../utils/llm'

function AutoTextarea({ value, onChange, placeholder, style = {} }) {
  const ref = useRef(null)

  useEffect(() => {
    if (ref.current) {
      ref.current.style.height = 'auto'
      ref.current.style.height = ref.current.scrollHeight + 'px'
    }
  }, [value])

  return (
    <textarea
      ref={ref}
      value={value || ''}
      onChange={e => onChange(e.target.value)}
      placeholder={placeholder}
      style={{
        width: '100%', boxSizing: 'border-box',
        background: 'transparent', border: 'none', outline: 'none',
        color: '#E8FFE8', fontSize: 15, lineHeight: 1.9,
        fontFamily: "'Courier New', monospace",
        resize: 'none', overflow: 'hidden',
        padding: '4px 0',
        caretColor: '#39FF14',
        ...style,
      }}
    />
  )
}

export default function FullPageEditor({ node, palaceTopic, palaceId, palaceName, onUpdateNode, onClose, isMobile = false }) {
  const [cardLoading, setCardLoading] = useState(false)
  const [cardError, setCardError] = useState(null)
  const [showExtra, setShowExtra] = useState(false)

  // Silently hydrate from cache on mount if node has no card yet
  useEffect(() => {
    if (!node?.card && node?.id) {
      try {
        const raw = localStorage.getItem(`cristal_cache_card_${node.id}`)
        if (raw) onUpdateNode({ ...node, card: JSON.parse(raw) })
      } catch {}
    }
    setCardError(null)
    setShowExtra(false)
  }, [node?.id])

  if (!node) return null

  const updateCard = (field, value) => {
    onUpdateNode({ ...node, card: { ...(node.card || {}), [field]: value } })
  }

  const handleGenerate = async (force = false) => {
    if (force && node.id) cacheClear(`card_${node.id}`)
    setCardLoading(true)
    setCardError(null)
    try {
      const card = await generateConceptCard(
        node.concept, node.definition, palaceTopic || '',
        node.id, palaceId, palaceName,
        node.userNotes || ''
      )
      onUpdateNode({ ...node, card })
    } catch (err) {
      setCardError(err.message)
    } finally {
      setCardLoading(false)
    }
  }

  const hasExtras = node.card && (
    node.card.how_it_works ||
    node.card.examples?.length > 0 ||
    node.card.common_mistakes?.length > 0 ||
    node.card.questions?.length > 0
  )

  return (
    <div
      className="fade-in"
      style={{
        position: 'fixed', left: isMobile ? 0 : 260, right: 0, top: 0, bottom: 0,
        zIndex: 30, background: '#0D0015',
        overflowY: 'auto', overflowX: 'hidden',
        display: 'flex', flexDirection: 'column', alignItems: 'center',
      }}
    >
      {/* Sticky top bar */}
      <div style={{
        position: 'sticky', top: 0, width: '100%', boxSizing: 'border-box',
        background: '#0D001599', backdropFilter: 'blur(12px)',
        borderBottom: '1px solid #39FF1430',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '10px 24px', zIndex: 10,
      }}>
        <span style={{ fontSize: 10, color: '#39FF1466', letterSpacing: '0.2em', textTransform: 'uppercase', fontFamily: "'Courier New', monospace" }}>
          GDS-02 · {(palaceName || palaceTopic || '').toUpperCase()} · EDITOR
        </span>
        <button
          onClick={onClose}
          style={{ display: 'flex', alignItems: 'center', gap: 5, background: 'none', border: '1px solid #39FF1430', cursor: 'pointer', color: '#39FF1466', fontSize: 11, padding: '4px 10px', fontFamily: "'Courier New', monospace", letterSpacing: '0.1em' }}
        >
          <X size={12} /> CLOSE
        </button>
      </div>

      {/* Page body — max 800px centered */}
      <div style={{ width: '100%', maxWidth: 800, padding: '4rem 2.5rem 7rem', boxSizing: 'border-box' }}>

        {/* H1 — concept name */}
        <div style={{ fontSize: 10, color: '#39FF1050', letterSpacing: '0.2em', marginBottom: 10, fontFamily: "'Courier New', monospace" }}>
          NODE_SYNC · {node.id?.slice(0, 8).toUpperCase()}
        </div>
        <h1 style={{
          margin: '0 0 20px',
          fontSize: 38, fontWeight: 900,
          color: '#39FF14', lineHeight: 1.1,
          letterSpacing: '0.04em',
          fontFamily: "'Courier New', monospace",
          textShadow: '0 0 30px #39FF1440',
        }}>
          {node.concept.toUpperCase()}
        </h1>

        {/* Mnemonic badges: location + anchor */}
        {(node.location || node.anchor) && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 28 }}>
            {node.location && (
              <span style={{
                display: 'inline-flex', alignItems: 'center', gap: 5,
                padding: '3px 12px',
                background: '#39FF1412', border: '1px solid #39FF1440',
                color: '#39FF14', fontSize: 11,
                fontFamily: "'Courier New', monospace", letterSpacing: '0.06em',
              }}>
                <MapPin size={10} /> {node.location.toUpperCase()}
              </span>
            )}
            {node.anchor && (
              <span style={{
                display: 'inline-flex', alignItems: 'center', gap: 5,
                padding: '3px 12px',
                background: '#FF660012', border: '1px solid #FF660040',
                color: '#FF6600', fontSize: 11,
                fontFamily: "'Courier New', monospace", letterSpacing: '0.06em',
              }}>
                <Anchor size={10} /> {node.anchor.toUpperCase()}
              </span>
            )}
          </div>
        )}

        {/* Story — blockquote viola */}
        {node.story && (
          <blockquote style={{
            margin: '0 0 44px',
            padding: '16px 22px',
            borderLeft: '4px solid #534AB7',
            background: '#534AB712',
            borderRadius: 0,
            color: '#a0a0d8',
            fontSize: 14, lineHeight: 1.9,
            fontFamily: "'Courier New', monospace", fontStyle: 'italic',
          }}>
            {node.story}
          </blockquote>
        )}

        {/* Definition — read only */}
        {node.definition && (
          <div style={{ marginBottom: 36 }}>
            <p style={{ margin: '0 0 10px', fontSize: 10, fontWeight: 700, color: '#39FF1066', textTransform: 'uppercase', letterSpacing: '0.2em', fontFamily: "'Courier New', monospace" }}>Definizione</p>
            <p style={{ margin: 0, fontSize: 13, color: '#39FF1066', lineHeight: 1.8, fontFamily: "'Courier New', monospace" }}>{node.definition}</p>
          </div>
        )}

        <div style={{ borderTop: '1px solid #39FF1420', marginBottom: 40 }} />

        {/* ── Spiegazione — editable ── */}
        <div style={{ marginBottom: 40 }}>
          <p style={{ margin: '0 0 10px', fontSize: 10, fontWeight: 700, color: '#39FF1066', textTransform: 'uppercase', letterSpacing: '0.2em', fontFamily: "'Courier New', monospace" }}>Spiegazione</p>
          <AutoTextarea
            value={node.card?.explanation || ''}
            onChange={v => updateCard('explanation', v)}
            placeholder="La spiegazione approfondita apparirà dopo la generazione, oppure scrivila direttamente..."
          />
        </div>

        {/* ── Analogia — editable ── */}
        <div style={{ marginBottom: 40 }}>
          <p style={{ margin: '0 0 10px', fontSize: 10, fontWeight: 700, color: '#39FF1066', textTransform: 'uppercase', letterSpacing: '0.2em', fontFamily: "'Courier New', monospace" }}>Analogia</p>
          <AutoTextarea
            value={node.card?.analogy || ''}
            onChange={v => updateCard('analogy', v)}
            placeholder="Un'analogia visiva e semplice per capire questo concetto..."
            style={{ color: '#a8a8d8', fontStyle: 'italic' }}
          />
        </div>

        {/* ── Le mie note — free form ── */}
        <div style={{ marginBottom: 40, borderTop: '1px dashed #1e1e2a', paddingTop: 32 }}>
          <p style={{ margin: '0 0 10px', fontSize: 10, fontWeight: 700, color: '#39FF1066', textTransform: 'uppercase', letterSpacing: '0.2em', fontFamily: "'Courier New', monospace" }}>Le mie note</p>
          <AutoTextarea
            value={node.userNotes || ''}
            onChange={v => onUpdateNode({ ...node, userNotes: v })}
            placeholder="Analisi, connessioni, dubbi, domande, riflessioni personali..."
            style={{ color: '#d0d0e8', fontSize: 15 }}
          />
        </div>

        {/* ── Approfondimenti AI (collapsible) ── */}
        {hasExtras && (
          <div style={{ marginBottom: 40, borderTop: '1px solid #39FF1420', paddingTop: 24 }}>
            <button
              onClick={() => setShowExtra(s => !s)}
              style={{
                display: 'flex', alignItems: 'center', gap: 6,
                background: 'none', border: 'none', cursor: 'pointer',
                padding: '0 0 16px', color: 'inherit',
              }}
            >
              {showExtra
                ? <ChevronDown size={13} style={{ color: '#6e6e8a' }} />
                : <ChevronRight size={13} style={{ color: '#6e6e8a' }} />}
              <span style={{ fontSize: 10, fontWeight: 700, color: '#39FF1066', textTransform: 'uppercase', letterSpacing: '0.2em', fontFamily: "'Courier New', monospace" }}>
                Approfondimenti AI
              </span>
            </button>
            {showExtra && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
                {node.card.how_it_works && (
                  <div>
                    <p style={{ margin: '0 0 10px', fontSize: 10, fontWeight: 700, color: '#39FF1066', textTransform: 'uppercase', letterSpacing: '0.2em', fontFamily: "'Courier New', monospace" }}>Come funziona</p>
                    <p style={{ margin: 0, fontSize: 15, color: '#d0d0e8', lineHeight: 1.8 }}>{node.card.how_it_works}</p>
                  </div>
                )}
                {node.card.examples?.length > 0 && (
                  <div>
                    <p style={{ margin: '0 0 10px', fontSize: 10, fontWeight: 700, color: '#39FF1066', textTransform: 'uppercase', letterSpacing: '0.2em', fontFamily: "'Courier New', monospace" }}>Esempi pratici</p>
                    <ul style={{ margin: 0, paddingLeft: 22, display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {node.card.examples.map((ex, i) => (
                        <li key={i} style={{ fontSize: 15, color: '#d0d0e8', lineHeight: 1.65 }}>{ex}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {node.card.common_mistakes?.length > 0 && (
                  <div>
                    <p style={{ margin: '0 0 10px', fontSize: 11, fontWeight: 700, color: '#D85A30', textTransform: 'uppercase', letterSpacing: '0.12em' }}>Errori comuni</p>
                    <ul style={{ margin: 0, paddingLeft: 22, display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {node.card.common_mistakes.map((m, i) => (
                        <li key={i} style={{ fontSize: 15, color: '#d0d0e8', lineHeight: 1.65 }}>{m}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {node.card.questions?.length > 0 && (
                  <div>
                    <p style={{ margin: '0 0 10px', fontSize: 11, fontWeight: 700, color: '#BA7517', textTransform: 'uppercase', letterSpacing: '0.12em' }}>Domande di riflessione</p>
                    <ul style={{ margin: 0, paddingLeft: 22, display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {node.card.questions.map((q, i) => (
                        <li key={i} style={{ fontSize: 15, color: '#d0d0e8', lineHeight: 1.65, fontStyle: 'italic' }}>{q}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ── Genera / Aggiorna pulsante ── */}
        <div style={{ borderTop: '1px solid #39FF1420', paddingTop: 32 }}>
          {cardError && (
            <p style={{ color: '#D85A30', fontSize: 13, marginBottom: 14 }}>{cardError}</p>
          )}
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <button
              onClick={() => handleGenerate(false)}
              disabled={cardLoading}
              style={{
                display: 'flex', alignItems: 'center', gap: 8,
                padding: '9px 22px',
                background: node.card ? '#0F001A' : '#39FF14',
                border: node.card ? '1px solid #39FF1440' : 'none',
                color: node.card ? '#39FF1480' : '#0D0015',
                fontWeight: 700, fontSize: 11,
                letterSpacing: '0.12em', fontFamily: "'Courier New', monospace",
                cursor: cardLoading ? 'not-allowed' : 'pointer',
                opacity: cardLoading ? 0.6 : 1,
              }}
            >
              {cardLoading
                ? <><Loader2 size={14} className="animate-spin" /> Generando...</>
                : node.card
                  ? <><RefreshCw size={12} /> AGGIORNA_SYNC</>
                  : 'GENERA_SYNC'
              }
            </button>
            {node.card && !cardLoading && (
              <button
                onClick={() => handleGenerate(true)}
                title="Ignora cache e chiama l'API"
                style={{
                  padding: '10px 14px', borderRadius: 10,
                  background: 'transparent', border: '1px dashed #2a2a3a',
                  color: '#4a4a6a', fontSize: 12, cursor: 'pointer',
                }}
              >
                ↺ Forza
              </button>
            )}
          </div>
          <p style={{ margin: '10px 0 0', fontSize: 10, color: '#39FF1040', fontFamily: "'Courier New', monospace", letterSpacing: '0.06em' }}>
            {node.card
              ? '// AGGIORNA usa cache · FORZA richiama API (consuma crediti)'
              : '// Genera spiegazione · analogia · esempi · riflessioni via AI'}
          </p>
          {node.userNotes?.trim() && (
            <p style={{ margin: '6px 0 0', fontSize: 10, color: '#FF6600', fontFamily: "'Courier New', monospace", letterSpacing: '0.06em' }}>
              ✎ NOTE_PERSONALI rilevate — generazione contestualizzata attiva
            </p>
          )}
        </div>

      </div>
    </div>
  )
}
