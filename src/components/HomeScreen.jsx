import { Wand2, MessageSquare, ArrowRight } from 'lucide-react'

function scoreColor(avg) {
  if (avg === null || avg === undefined) return '#39FF1430'
  if (avg >= 7) return '#39FF14'
  if (avg >= 4) return '#FF6600'
  return '#FF2200'
}

function avgStrength(nodes) {
  if (!nodes || nodes.length === 0) return null
  return nodes.reduce((s, n) => s + (n.strength || 0), 0) / nodes.length
}

export default function HomeScreen({ palaces, onGenerate, onGuided, onSelectPalace, reviewCounts }) {
  return (
    <div
      className="flex-1 flex flex-col items-center justify-center overflow-y-auto p-8"
      style={{
        background: '#0D0015',
        backgroundImage: 'linear-gradient(#39FF1408 1px, transparent 1px), linear-gradient(90deg, #39FF1408 1px, transparent 1px)',
        backgroundSize: '48px 48px',
      }}
    >
      {/* GDS-02 Boot Title */}
      <div className="text-center mb-14">
        <div style={{ fontSize: 11, color: '#39FF1466', letterSpacing: '0.3em', marginBottom: 12, fontFamily: "'Courier New', monospace" }}>
          SYSTEM INIT · GDS-02 · SYNC_ACTIVE
        </div>
        <h1 style={{ margin: 0, fontSize: 48, fontWeight: 900, color: '#39FF14', letterSpacing: '0.05em', fontFamily: "'Courier New', monospace", textShadow: '0 0 20px #39FF1440' }}>
          GDS-02
        </h1>
        <div style={{ fontSize: 13, color: '#39FF1466', letterSpacing: '0.2em', marginTop: 6, fontFamily: "'Courier New', monospace" }}>
          MNEMONIC_ARCHITECT
        </div>
      </div>

      {/* Two main action cards */}
      <div className="flex gap-5 mb-12 w-full max-w-2xl">
        <button
          onClick={onGenerate}
          className="flex-1 flex flex-col items-start gap-4 p-6 text-left"
          style={{ background: '#0F001A', border: '1px solid #39FF1440', position: 'relative', overflow: 'hidden' }}
          onMouseEnter={e => e.currentTarget.style.borderColor = '#39FF14'}
          onMouseLeave={e => e.currentTarget.style.borderColor = '#39FF1440'}
        >
          <div style={{ width: 44, height: 44, background: '#39FF1415', border: '1px solid #39FF1440', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Wand2 size={20} style={{ color: '#39FF14' }} />
          </div>
          <div>
            <h2 style={{ margin: '0 0 6px', fontSize: 14, fontWeight: 700, color: '#E8FFE8', letterSpacing: '0.08em', fontFamily: "'Courier New', monospace" }}>GENERA CON AI</h2>
            <p style={{ margin: 0, fontSize: 12, color: '#39FF1066', lineHeight: 1.6, fontFamily: "'Courier New', monospace" }}>
              Descrivi l'obiettivo — il sistema costruisce tutto
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 'auto', fontSize: 11, color: '#39FF14', fontFamily: "'Courier New', monospace", letterSpacing: '0.1em' }}>
            AVVIA <ArrowRight size={12} />
          </div>
          <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 1, background: 'linear-gradient(90deg, transparent, #39FF14, transparent)' }} />
        </button>

        <button
          onClick={onGuided}
          className="flex-1 flex flex-col items-start gap-4 p-6 text-left"
          style={{ background: '#0F001A', border: '1px solid #FF660040', position: 'relative', overflow: 'hidden' }}
          onMouseEnter={e => e.currentTarget.style.borderColor = '#FF6600'}
          onMouseLeave={e => e.currentTarget.style.borderColor = '#FF660040'}
        >
          <div style={{ width: 44, height: 44, background: '#FF660015', border: '1px solid #FF660040', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <MessageSquare size={20} style={{ color: '#FF6600' }} />
          </div>
          <div>
            <h2 style={{ margin: '0 0 6px', fontSize: 14, fontWeight: 700, color: '#E8FFE8', letterSpacing: '0.08em', fontFamily: "'Courier New', monospace" }}>MODALITÀ GUIDATA</h2>
            <p style={{ margin: 0, fontSize: 12, color: '#FF660066', lineHeight: 1.6, fontFamily: "'Courier New', monospace" }}>
              Dialogo interattivo — il sistema guida la sincronizzazione
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 'auto', fontSize: 11, color: '#FF6600', fontFamily: "'Courier New', monospace", letterSpacing: '0.1em' }}>
            AVVIA <ArrowRight size={12} />
          </div>
          <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 1, background: 'linear-gradient(90deg, transparent, #FF6600, transparent)' }} />
        </button>
      </div>

      {/* Palace directory */}
      {palaces.length > 0 && (
        <div className="w-full max-w-2xl">
          <div style={{ fontSize: 10, color: '#39FF1450', letterSpacing: '0.25em', marginBottom: 10, fontFamily: "'Courier New', monospace" }}>
            ── PALACE_DIRECTORY [{palaces.length}] ──
          </div>
          <div className="flex flex-col gap-2">
            {palaces.map(palace => {
              const avg = avgStrength(palace.nodes)
              const dueCount = reviewCounts?.[palace.id] || 0
              return (
                <button
                  key={palace.id}
                  onClick={() => onSelectPalace(palace.id)}
                  className="flex items-center gap-3 p-4 text-left"
                  style={{ background: '#0F001A', border: '1px solid #39FF1425', fontFamily: "'Courier New', monospace" }}
                  onMouseEnter={e => e.currentTarget.style.borderColor = '#39FF1460'}
                  onMouseLeave={e => e.currentTarget.style.borderColor = '#39FF1425'}
                >
                  <div style={{ width: 8, height: 8, background: scoreColor(avg), flexShrink: 0, clipPath: 'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)' }} />
                  <div className="flex-1 min-w-0">
                    <span style={{ color: '#E8FFE8', fontWeight: 600, fontSize: 12, letterSpacing: '0.06em' }}>{palace.name.toUpperCase()}</span>
                    <span style={{ marginLeft: 10, fontSize: 10, color: '#39FF1050' }}>
                      {palace.nodes?.length || 0} NODE · {palace.topic}
                    </span>
                  </div>
                  {dueCount > 0 && (
                    <span style={{ fontSize: 9, fontWeight: 700, padding: '2px 6px', background: '#FF2200', color: '#E8FFE8', letterSpacing: '0.08em' }}>
                      !{dueCount}
                    </span>
                  )}
                  <ArrowRight size={13} style={{ color: '#39FF1460' }} />
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
