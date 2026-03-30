import { useRef, useEffect, useState, useCallback } from 'react'
import { RotateCcw } from 'lucide-react'

const NODE_R = 28
const H_GAP = 200
const V_GAP = 150

// Pointy-top hexagon SVG points string
function hexPoints(r) {
  return Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 3) * i - Math.PI / 6
    return `${(r * Math.cos(a)).toFixed(2)},${(r * Math.sin(a)).toFixed(2)}`
  }).join(' ')
}
const HEX_SM = hexPoints(NODE_R)
const HEX_LG = hexPoints(NODE_R + 8)
const HEX_DOT = hexPoints(6)

function strengthStroke(s) {
  if (!s) return '#39FF1440'
  if (s <= 3) return '#FF2200'
  if (s <= 6) return '#FF6600'
  return '#39FF14'
}

function computeBFSLayout(nodes) {
  if (!nodes.length) return {}
  // Build adjacency
  const childrenOf = {}
  const hasParent = new Set()
  nodes.forEach(n => { childrenOf[n.id] = [] })
  nodes.forEach(n => {
    (n.connections || []).forEach(cid => {
      if (childrenOf[cid] !== undefined) {
        childrenOf[cid].push(n.id)
        hasParent.add(n.id)
      }
    })
  })
  // Root: nodes with no parent, or first node
  let roots = nodes.filter(n => !hasParent.has(n.id)).map(n => n.id)
  if (!roots.length) roots = [nodes[0].id]

  const levels = {}
  const visited = new Set()
  const queue = roots.map(r => ({ id: r, depth: 0 }))
  while (queue.length) {
    const { id, depth } = queue.shift()
    if (visited.has(id)) continue
    visited.add(id)
    if (!levels[depth]) levels[depth] = []
    levels[depth].push(id)
    ;(childrenOf[id] || []).forEach(cid => {
      if (!visited.has(cid)) queue.push({ id: cid, depth: depth + 1 })
    })
  }

  // Disconnected nodes (not visited)
  const disconnected = nodes.filter(n => !visited.has(n.id)).map(n => n.id)

  const positions = {}
  const maxDepth = Math.max(...Object.keys(levels).map(Number))
  const maxRowLen = Math.max(...Object.values(levels).map(l => l.length))
  Object.entries(levels).forEach(([depth, ids]) => {
    const d = Number(depth)
    const totalW = (ids.length - 1) * H_GAP
    ids.forEach((id, i) => {
      positions[id] = {
        x: 80 + i * H_GAP - totalW / 2 + maxRowLen * H_GAP / 2,
        y: 80 + d * V_GAP,
      }
    })
  })

  if (disconnected.length) {
    const bottomY = 80 + (maxDepth + 2) * V_GAP
    disconnected.forEach((id, i) => {
      positions[id] = { x: 80 + i * H_GAP, y: bottomY }
    })
  }

  return positions
}

export default function PalaceGraph({ palace, selectedNodeId, onSelectNode, onUpdateNodePositions, subPalaceMap = {} }) {
  const svgRef = useRef(null)
  const [positions, setPositions] = useState({})
  const [dragging, setDragging] = useState(null)
  const [svgSize, setSvgSize] = useState({ w: 800, h: 600 })
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 })
  const [panning, setPanning] = useState(null)
  const [zoom, setZoom] = useState(1)

  const nodes = palace?.nodes || []

  // Initialize/update positions
  useEffect(() => {
    if (!nodes.length) return
    setPositions(prev => {
      const next = { ...prev }
      let needsBFS = false
      nodes.forEach(n => {
        if (next[n.id]) return // already positioned (custom or computed)
        if (n.graphX != null) {
          next[n.id] = { x: n.graphX, y: n.graphY }
        } else {
          needsBFS = true
        }
      })
      // Remove positions for deleted nodes
      Object.keys(next).forEach(id => {
        if (!nodes.find(n => n.id === id)) delete next[id]
      })
      if (needsBFS) {
        // New nodes without position: compute full BFS and assign only missing ones
        const bfs = computeBFSLayout(nodes)
        nodes.forEach(n => {
          if (!next[n.id]) next[n.id] = bfs[n.id] || { x: 100, y: 100 }
        })
      }
      return next
    })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nodes.length, palace?.id])

  // SVG resize
  useEffect(() => {
    if (!svgRef.current) return
    const ro = new ResizeObserver(entries => {
      const { width, height } = entries[0].contentRect
      setSvgSize({ w: width, h: height })
    })
    ro.observe(svgRef.current.parentElement)
    return () => ro.disconnect()
  }, [])

  const resetLayout = () => {
    const newPos = computeBFSLayout(nodes)
    setPositions(newPos)
    setPanOffset({ x: 0, y: 0 })
    setZoom(1)
    onUpdateNodePositions(nodes.map(n => ({ id: n.id, graphX: null, graphY: null })))
  }

  // Wheel zoom
  const handleWheel = useCallback((e) => {
    e.preventDefault()
    const delta = e.deltaY > 0 ? 0.9 : 1.1
    setZoom(z => {
      const newZoom = Math.min(3, Math.max(0.3, z * delta))
      const svg = svgRef.current
      if (!svg) return newZoom
      const rect = svg.getBoundingClientRect()
      const cursorX = e.clientX - rect.left
      const cursorY = e.clientY - rect.top
      setPanOffset(pan => ({
        x: cursorX - (cursorX - pan.x) * (newZoom / z),
        y: cursorY - (cursorY - pan.y) * (newZoom / z),
      }))
      return newZoom
    })
  }, [])

  useEffect(() => {
    const svg = svgRef.current
    if (!svg) return
    svg.addEventListener('wheel', handleWheel, { passive: false })
    return () => svg.removeEventListener('wheel', handleWheel)
  }, [handleWheel])

  // Node drag handlers
  const handleNodeMouseDown = useCallback((e, nodeId) => {
    e.preventDefault()
    e.stopPropagation()
    const pos = positions[nodeId] || { x: 0, y: 0 }
    setDragging({ nodeId, startClientX: e.clientX, startClientY: e.clientY, startX: pos.x, startY: pos.y })
  }, [positions])

  const handleMouseMove = useCallback((e) => {
    if (dragging) {
      const dx = (e.clientX - dragging.startClientX) / zoom
      const dy = (e.clientY - dragging.startClientY) / zoom
      setPositions(prev => ({ ...prev, [dragging.nodeId]: { x: dragging.startX + dx, y: dragging.startY + dy } }))
      return
    }
    if (panning) {
      const dx = e.clientX - panning.startX
      const dy = e.clientY - panning.startY
      setPanOffset({ x: panning.originX + dx, y: panning.originY + dy })
    }
  }, [dragging, panning, zoom])

  const handleMouseUp = useCallback(() => {
    if (dragging) {
      const updated = nodes.map(n => ({
        id: n.id,
        graphX: positions[n.id]?.x ?? null,
        graphY: positions[n.id]?.y ?? null,
      }))
      onUpdateNodePositions(updated)
      setDragging(null)
    }
    if (panning) setPanning(null)
  }, [dragging, panning, positions, nodes, onUpdateNodePositions])

  // Pan on background
  const handleSvgMouseDown = useCallback((e) => {
    if (e.target !== svgRef.current && e.target.tagName !== 'svg') return
    setPanning({ startX: e.clientX, startY: e.clientY, originX: panOffset.x, originY: panOffset.y })
  }, [panOffset])

  // Touch pan
  const touchPanRef = useRef(null)
  const handleSvgTouchStart = useCallback((e) => {
    if (e.touches.length === 1) {
      const t = e.touches[0]
      touchPanRef.current = { startX: t.clientX, startY: t.clientY, originX: panOffset.x, originY: panOffset.y }
    }
  }, [panOffset])

  const handleSvgTouchMove = useCallback((e) => {
    if (e.touches.length === 1 && touchPanRef.current) {
      e.preventDefault()
      const t = e.touches[0]
      const dx = t.clientX - touchPanRef.current.startX
      const dy = t.clientY - touchPanRef.current.startY
      setPanOffset({ x: touchPanRef.current.originX + dx, y: touchPanRef.current.originY + dy })
    }
  }, [])

  const handleSvgTouchEnd = useCallback(() => {
    touchPanRef.current = null
  }, [])

  // Double click to reset zoom/pan
  const handleSvgDoubleClick = useCallback((e) => {
    if (e.target !== svgRef.current && e.target.tagName !== 'svg') return
    setPanOffset({ x: 0, y: 0 })
    setZoom(1)
  }, [])

  if (!nodes.length) {
    return (
      <div className="dot-pattern" style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#6e6e8a', fontSize: 14 }}>
        Nessun nodo nel palazzo
      </div>
    )
  }

  // Build edges
  const edges = []
  nodes.forEach(n => {
    (n.connections || []).forEach(cid => {
      const from = positions[n.id]
      const to = positions[cid]
      if (from && to) {
        const isSemantic = (n.semanticConnections || []).includes(cid)
        edges.push({ from, to, key: `${n.id}-${cid}`, isSemantic })
      }
    })
  })

  const now = new Date()

  return (
    <div className="dot-pattern" style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden' }}>
      {/* Reset button */}
      <button
        onClick={resetLayout}
        title="Reset layout"
        style={{
          position: 'absolute', top: 12, right: 12, zIndex: 10,
          display: 'flex', alignItems: 'center', gap: 5,
          padding: '5px 12px',
          background: '#0A0010', border: '1px solid #39FF1440',
          color: '#39FF1480', fontSize: 11, cursor: 'pointer',
          fontFamily: 'inherit', letterSpacing: '0.08em',
          clipPath: 'polygon(6px 0%, 100% 0%, calc(100% - 6px) 100%, 0% 100%)',
        }}
      >
        <RotateCcw size={11} /> RESET
      </button>

      {/* Zoom controls overlay */}
      <div style={{
        position: 'absolute', top: 12, left: 12, zIndex: 10,
        display: 'flex', alignItems: 'center', gap: 0,
        background: '#0A0010', border: '1px solid #39FF1440', overflow: 'hidden',
      }}>
        <button
          onClick={() => setZoom(z => Math.max(0.3, parseFloat((z - 0.1).toFixed(2))))}
          style={{ padding: '4px 10px', background: 'none', border: 'none', color: '#39FF1480', fontSize: 16, cursor: 'pointer', lineHeight: 1, fontFamily: 'inherit' }}
        >−</button>
        <span style={{ padding: '0 6px', fontSize: 10, color: '#39FF1466', minWidth: 36, textAlign: 'center', userSelect: 'none', letterSpacing: '0.1em' }}>
          {Math.round(zoom * 100)}%
        </span>
        <button
          onClick={() => setZoom(z => Math.min(3, parseFloat((z + 0.1).toFixed(2))))}
          style={{ padding: '4px 10px', background: 'none', border: 'none', color: '#39FF1480', fontSize: 16, cursor: 'pointer', lineHeight: 1, fontFamily: 'inherit' }}
        >+</button>
      </div>

      <svg
        ref={svgRef}
        width="100%"
        height="100%"
        style={{ cursor: panning ? 'grabbing' : dragging ? 'grabbing' : 'grab', touchAction: 'none' }}
        onMouseDown={handleSvgMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onDoubleClick={handleSvgDoubleClick}
        onTouchStart={handleSvgTouchStart}
        onTouchMove={handleSvgTouchMove}
        onTouchEnd={handleSvgTouchEnd}
      >
        <defs>
          <marker id="arrow" markerWidth="6" markerHeight="6" refX="14" refY="3" orient="auto">
            <path d="M0,0 L0,6 L6,3 z" fill="#39FF1460" />
          </marker>
          <marker id="arrow-semantic" markerWidth="6" markerHeight="6" refX="14" refY="3" orient="auto">
            <path d="M0,0 L0,6 L6,3 z" fill="#FF6600" />
          </marker>
          <filter id="glow-green" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
          </filter>
          <filter id="glow-orange" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
          </filter>
        </defs>

        <g transform={`translate(${panOffset.x},${panOffset.y}) scale(${zoom})`}>
          {/* Edges — laser lines */}
          {edges.map(e => (
            <line
              key={e.key}
              x1={e.from.x} y1={e.from.y}
              x2={e.to.x} y2={e.to.y}
              stroke={e.isSemantic ? '#FF6600' : '#39FF1450'}
              strokeWidth={e.isSemantic ? 1.5 : 1}
              strokeDasharray={e.isSemantic ? '6 3' : undefined}
              markerEnd={e.isSemantic ? 'url(#arrow-semantic)' : 'url(#arrow)'}
            />
          ))}

          {/* Nodes */}
          {nodes.map(node => {
            const pos = positions[node.id] || { x: 100, y: 100 }
            const selected = node.id === selectedNodeId
            const stroke = strengthStroke(node.strength)
            const concept = node.concept || ''
            const isDue = node.next_review && new Date(node.next_review) <= now
            // Word-wrap: split at space around midpoint if long
            const words = concept.split(' ')
            let line1 = concept, line2 = null
            if (concept.length > 14 && words.length > 1) {
              const mid = Math.ceil(words.length / 2)
              line1 = words.slice(0, mid).join(' ')
              line2 = words.slice(mid).join(' ')
            }

            return (
              <g
                key={node.id}
                className={isDue ? 'node-due' : undefined}
                transform={`translate(${pos.x},${pos.y})`}
                style={{ cursor: 'grab', filter: selected ? 'drop-shadow(0 0 8px #FF6600)' : isDue ? 'drop-shadow(0 0 5px #39FF14)' : 'none' }}
                onMouseDown={e => handleNodeMouseDown(e, node.id)}
                onClick={e => { if (!dragging) { e.stopPropagation(); onSelectNode(node.id) } }}
              >
                {/* Selection ring */}
                {selected && (
                  <polygon
                    points={HEX_LG}
                    fill="rgba(255,102,0,0.08)"
                    stroke="#FF6600"
                    strokeWidth={1}
                    strokeDasharray="4 2"
                    style={{ pointerEvents: 'none' }}
                  />
                )}
                {/* Main hex body */}
                <polygon
                  points={HEX_SM}
                  fill="#1A0030"
                  stroke={selected ? '#FF6600' : stroke}
                  strokeWidth={selected ? 2 : 1.5}
                  style={{ transition: 'stroke 200ms' }}
                />
                {/* Sub-palace indicator */}
                {subPalaceMap[node.id] && (
                  <polygon
                    points={HEX_DOT}
                    transform={`translate(${NODE_R - 6},${-(NODE_R - 6)})`}
                    fill="#39FF14"
                    stroke="#0D0015"
                    strokeWidth={1}
                    style={{ pointerEvents: 'none' }}
                  />
                )}
                {/* Strength number */}
                <text
                  textAnchor="middle"
                  dominantBaseline="central"
                  style={{ fontSize: 11, fontWeight: 700, fill: selected ? '#FF6600' : stroke, pointerEvents: 'none', fontFamily: "'Courier New', monospace", letterSpacing: '0.05em' }}
                >
                  {node.strength || 0}
                </text>
                {/* Label */}
                <text
                  y={NODE_R + 16}
                  textAnchor="middle"
                  style={{ fontSize: 10, fill: selected ? '#FF9940' : '#39FF14B0', pointerEvents: 'none', fontFamily: "'Courier New', monospace", letterSpacing: '0.04em' }}
                >
                  <tspan x="0" dy="0">{line1}</tspan>
                  {line2 && <tspan x="0" dy="13">{line2}</tspan>}
                </text>
              </g>
            )
          })}
        </g>
      </svg>
    </div>
  )
}
