import { X, BarChart2 } from 'lucide-react'

function StatCard({ label, value, color = '#534AB7', sub }) {
  return (
    <div style={{ flex: 1, padding: 16, borderRadius: 10, background: '#13131a', border: '1px solid #2a2a3a', textAlign: 'center' }}>
      <p style={{ margin: '0 0 4px', fontSize: 28, fontWeight: 700, color }}>{value}</p>
      <p style={{ margin: 0, fontSize: 11, color: '#6e6e8a', textTransform: 'uppercase', letterSpacing: '0.07em' }}>{label}</p>
      {sub && <p style={{ margin: '4px 0 0', fontSize: 11, color: '#6e6e8a' }}>{sub}</p>}
    </div>
  )
}

function StrengthBar({ nodes }) {
  const red = nodes.filter(n => (n.strength || 0) <= 3).length
  const yellow = nodes.filter(n => (n.strength || 0) >= 4 && (n.strength || 0) <= 6).length
  const green = nodes.filter(n => (n.strength || 0) >= 7).length
  return (
    <div>
      <div style={{ display: 'flex', height: 12, borderRadius: 6, overflow: 'hidden', gap: 1 }}>
        <div style={{ flex: red, background: '#D85A30', minWidth: red > 0 ? 4 : 0 }} />
        <div style={{ flex: yellow, background: '#BA7517', minWidth: yellow > 0 ? 4 : 0 }} />
        <div style={{ flex: green, background: '#1D9E75', minWidth: green > 0 ? 4 : 0 }} />
      </div>
      <div style={{ display: 'flex', gap: 12, marginTop: 6 }}>
        <span style={{ fontSize: 11, color: '#D85A30' }}>● {red} deboli</span>
        <span style={{ fontSize: 11, color: '#BA7517' }}>● {yellow} medi</span>
        <span style={{ fontSize: 11, color: '#1D9E75' }}>● {green} forti</span>
      </div>
    </div>
  )
}

function LineChart({ nodes }) {
  const days = 14
  const today = new Date()
  const data = []
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today)
    d.setDate(d.getDate() - i)
    const dateStr = d.toDateString()
    const dayNodes = nodes.filter(n => n.last_tested && new Date(n.last_tested).toDateString() === dateStr)
    const avg = dayNodes.length ? dayNodes.reduce((s, n) => s + (n.strength || 0), 0) / dayNodes.length : null
    data.push({ date: d, avg })
  }

  const W = 300, H = 80, pad = 10
  const iW = W - pad * 2, iH = H - pad * 2
  const points = data.map((d, i) => ({
    x: pad + (i / (days - 1)) * iW,
    y: d.avg != null ? pad + iH - (d.avg / 10) * iH : null,
  }))
  const validPoints = points.filter(p => p.y != null)
  if (validPoints.length < 2) return <p style={{ fontSize: 12, color: '#6e6e8a', textAlign: 'center', padding: 20 }}>Nessun dato sufficiente</p>

  const pathD = validPoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ')

  return (
    <svg width={W} height={H} style={{ width: '100%', height: 'auto' }}>
      <defs>
        <linearGradient id="chartGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#534AB7" stopOpacity="0.3" />
          <stop offset="100%" stopColor="#534AB7" stopOpacity="0" />
        </linearGradient>
      </defs>
      {[0, 5, 10].map(v => (
        <line key={v} x1={pad} y1={pad + iH - (v / 10) * iH} x2={pad + iW} y2={pad + iH - (v / 10) * iH}
          stroke="#2a2a3a" strokeWidth={0.5} />
      ))}
      <path d={`${pathD} L ${validPoints[validPoints.length - 1].x} ${pad + iH} L ${validPoints[0].x} ${pad + iH} Z`}
        fill="url(#chartGrad)" />
      <path d={pathD} fill="none" stroke="#534AB7" strokeWidth={2} strokeLinejoin="round" />
      {validPoints.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={3} fill="#534AB7" />)}
    </svg>
  )
}

export default function StatsPanel({ palaces, activePalace, onClose }) {
  const allNodes = palaces.flatMap(p => p.nodes || [])
  const memorized = allNodes.filter(n => (n.strength || 0) >= 7).length
  const totalSessions = allNodes.reduce((s, n) => s + (n.sessions || 0), 0)

  // Streak calculation
  const sessionDates = [...new Set(
    allNodes.filter(n => n.last_tested).map(n => new Date(n.last_tested).toDateString())
  )].sort()
  let streak = 0
  const todayStr = new Date().toDateString()
  const yesterdayStr = new Date(Date.now() - 86400000).toDateString()
  if (sessionDates.includes(todayStr) || sessionDates.includes(yesterdayStr)) {
    let check = sessionDates.includes(todayStr) ? new Date() : new Date(Date.now() - 86400000)
    while (sessionDates.includes(check.toDateString())) {
      streak++
      check = new Date(check.getTime() - 86400000)
    }
  }

  const palace = activePalace || palaces[0]
  const nodes = palace?.nodes || []
  const weakest = nodes.length ? nodes.reduce((min, n) => (n.strength || 0) < (min.strength || 0) ? n : min, nodes[0]) : null
  const strongest = nodes.length ? nodes.reduce((max, n) => (n.strength || 0) > (max.strength || 0) ? n : max, nodes[0]) : null
  const avgStrength = nodes.length ? (nodes.reduce((s, n) => s + (n.strength || 0), 0) / nodes.length).toFixed(1) : 0

  return (
    <div className="fade-in" style={{ position: 'absolute', inset: 0, zIndex: 20, background: '#0a0a0f', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 20px', borderBottom: '1px solid #2a2a3a', background: '#13131a', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <BarChart2 size={18} style={{ color: '#534AB7' }} />
          <h2 style={{ margin: 0, fontSize: 15, fontWeight: 600, color: '#e8e8f0' }}>Statistiche</h2>
        </div>
        <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6e6e8a' }}><X size={18} /></button>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: 20 }}>
        {/* Global */}
        <p style={{ fontSize: 11, color: '#6e6e8a', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 10 }}>Globale</p>
        <div style={{ display: 'flex', gap: 10, marginBottom: 24 }}>
          <StatCard label="Memorizzati" value={memorized} color="#1D9E75" sub="strength ≥ 7" />
          <StatCard label="Sessioni" value={totalSessions} color="#534AB7" />
          <StatCard label="Streak" value={`${streak}g`} color="#BA7517" sub="giorni consecutivi" />
        </div>

        {/* Palace specific */}
        {palace && (
          <>
            <p style={{ fontSize: 11, color: '#6e6e8a', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 10 }}>{palace.name}</p>
            <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
              <StatCard label="Forza media" value={avgStrength} color="#534AB7" sub={`su ${nodes.length} nodi`} />
              {weakest && <StatCard label="Più debole" value={weakest.concept.slice(0, 10)} color="#D85A30" sub={`forza ${weakest.strength || 0}`} />}
              {strongest && <StatCard label="Più forte" value={strongest.concept.slice(0, 10)} color="#1D9E75" sub={`forza ${strongest.strength || 0}`} />}
            </div>

            <div style={{ padding: 16, borderRadius: 10, background: '#13131a', border: '1px solid #2a2a3a', marginBottom: 16 }}>
              <p style={{ fontSize: 12, color: '#6e6e8a', marginBottom: 10 }}>Distribuzione forza</p>
              <StrengthBar nodes={nodes} />
            </div>

            <div style={{ padding: 16, borderRadius: 10, background: '#13131a', border: '1px solid #2a2a3a' }}>
              <p style={{ fontSize: 12, color: '#6e6e8a', marginBottom: 10 }}>Ultimi 14 giorni</p>
              <LineChart nodes={nodes} />
            </div>
          </>
        )}
      </div>
    </div>
  )
}
