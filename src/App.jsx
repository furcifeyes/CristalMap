import { useState, useRef, useCallback, useEffect } from 'react'
import { v4 as uuidv4 } from 'uuid'
import {
  supabase, isConfigured,
  fetchUserPalaces, upsertPalace, deletePalaceDB,
  upsertNodes, deleteNodeDB, migrateLegacyData,
  signOut,
} from './utils/supabase'
import { useLocalStorage } from './hooks/useLocalStorage'
import { useMobile } from './hooks/useMobile'
import SettingsModal from './components/SettingsModal'
import AuthScreen from './components/AuthScreen'
import Sidebar from './components/Sidebar'
import HomeScreen from './components/HomeScreen'
import GenerateFlow from './components/GenerateFlow'
import GuidedFlow from './components/GuidedFlow'
import PalaceGraph from './components/PalaceGraph'
import NodePanel from './components/NodePanel'
import TrainingSession from './components/TrainingSession'
import SherlockMode from './components/SherlockMode'
import ReviewBanner from './components/ReviewBanner'
import Taccuino from './components/Taccuino'
import StoricoCross from './components/StoricoCross'
import FullPageEditor from './components/FullPageEditor'
import AddNodeModal from './components/AddNodeModal'
import SemanticConnectionsModal from './components/SemanticConnectionsModal'
import StatsPanel from './components/StatsPanel'
import { Zap, Sparkles, Loader2 } from 'lucide-react'
import { reviewDueCount, isNodeDue } from './utils/spaced'

// ── Loading screen ─────────────────────────────────────────────────────────────
function BootScreen({ label = 'INITIALIZING_SYNC...' }) {
  return (
    <div style={{
      minHeight: '100vh', background: '#0D0015',
      backgroundImage: 'linear-gradient(#39FF1408 1px,transparent 1px),linear-gradient(90deg,#39FF1408 1px,transparent 1px)',
      backgroundSize: '48px 48px',
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      fontFamily: "'Courier New', monospace",
    }}>
      <div style={{ fontSize: 36, fontWeight: 900, color: '#39FF14', letterSpacing: '0.05em', textShadow: '0 0 24px #39FF1440', marginBottom: 20 }}>
        GDS-02
      </div>
      <Loader2 size={18} className="animate-spin" style={{ color: '#39FF1466' }} />
      <div style={{ fontSize: 9, color: '#39FF1040', marginTop: 14, letterSpacing: '0.25em' }}>{label}</div>
    </div>
  )
}

export default function App() {
  const isMobile = useMobile()

  // ── Auth ─────────────────────────────────────────────────────────────────────
  const [user, setUser] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [dataLoading, setDataLoading] = useState(false)

  // ── Palace data — Supabase backed ────────────────────────────────────────────
  const [palaces, setPalaces] = useState([])
  const [activePalaceId, setActivePalaceId] = useLocalStorage('cm-active-palace', null)

  // ── UI state ─────────────────────────────────────────────────────────────────
  const [view, setView] = useState('home')
  const [selectedNodeId, setSelectedNodeId] = useState(null)
  const [showSettings, setShowSettings] = useState(false)
  const [showTaccuino, setShowTaccuino] = useState(false)
  const [showAddNode, setShowAddNode] = useState(false)
  const [showSemanticModal, setShowSemanticModal] = useState(false)
  const [showStats, setShowStats] = useState(false)
  const [showGlobalHistory, setShowGlobalHistory] = useState(false)
  const [editorNodeId, setEditorNodeId] = useState(null)
  const [globalBannerDismissed, setGlobalBannerDismissed] = useState(false)
  const [showSidebar, setShowSidebar] = useState(false)
  const [nodePanelWidth, setNodePanelWidth] = useState(320)
  const importRef = useRef(null)

  // Fire-and-forget Supabase sync — only when user is logged in
  const sync = useCallback((fn) => {
    if (user) fn().catch(err => console.warn('[GDS-02 sync]', err.message))
  }, [user])

  // ── Auth initialization ───────────────────────────────────────────────────────
  useEffect(() => {
    if (!isConfigured) { setAuthLoading(false); return }

    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null)
      setAuthLoading(false)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
    })
    return () => subscription.unsubscribe()
  }, [])

  // ── Load palaces on login ─────────────────────────────────────────────────────
  useEffect(() => {
    if (!user || !isConfigured) return
    const load = async () => {
      setDataLoading(true)
      try {
        const remote = await fetchUserPalaces()

        // Auto-migrate localStorage data if Supabase is empty
        if (remote.length === 0) {
          try {
            const lsRaw = localStorage.getItem('cm-palaces')
            if (lsRaw) {
              const lsPalaces = JSON.parse(lsRaw)
              if (lsPalaces.length > 0) {
                await migrateLegacyData(lsPalaces, user.id)
                setPalaces(lsPalaces)
                localStorage.removeItem('cm-palaces')
                return
              }
            }
          } catch {}
        }

        setPalaces(remote)
      } catch (err) {
        console.error('[GDS-02] Load failed:', err)
      } finally {
        setDataLoading(false)
      }
    }
    load()
  }, [user])

  // ── Desktop NodePanel resize ──────────────────────────────────────────────────
  const handlePanelResizeStart = useCallback((e) => {
    e.preventDefault()
    const startX = e.clientX
    const startW = nodePanelWidth
    const onMove = (ev) => setNodePanelWidth(Math.min(600, Math.max(240, startW + (startX - ev.clientX))))
    const onUp = () => { window.removeEventListener('mousemove', onMove); window.removeEventListener('mouseup', onUp) }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
  }, [nodePanelWidth])

  const activePalace = palaces.find(p => p.id === activePalaceId) || null

  const reviewCounts = {}
  palaces.forEach(p => { reviewCounts[p.id] = reviewDueCount(p) })

  const dueNodes = activePalace ? activePalace.nodes.filter(isNodeDue) : []
  const allDueNodes = palaces.flatMap(p => (p.nodes || []).filter(isNodeDue))
  const dueByPalace = palaces.filter(p => (reviewCounts[p.id] || 0) > 0).length

  // ── Palace CRUD ───────────────────────────────────────────────────────────────
  const savePalace = (data) => {
    const palace = {
      id: uuidv4(),
      name: data.palace_name,
      topic: data.topic,
      environment: data.environment,
      createdAt: new Date().toISOString(),
      nodes: (data.nodes || []).map(n => ({
        ...n, strength: 0, last_tested: null, next_review: null,
        graphX: null, graphY: null, sessions: 0,
      })),
    }
    setPalaces(ps => [...ps, palace])
    setActivePalaceId(palace.id)
    setView('palace')
    setSelectedNodeId(null)
    sync(() => upsertPalace(palace, user.id))
  }

  const deletePalace = (id) => {
    const getAllDescendants = (pid) => {
      const children = palaces.filter(p => p.parentPalaceId === pid)
      return [pid, ...children.flatMap(c => getAllDescendants(c.id))]
    }
    const toDelete = new Set(getAllDescendants(id))
    setPalaces(ps => ps.filter(p => !toDelete.has(p.id)))
    if (toDelete.has(activePalaceId)) {
      const remaining = palaces.filter(p => !toDelete.has(p.id))
      setActivePalaceId(remaining[0]?.id || null)
      setView('home')
      setSelectedNodeId(null)
    }
    // Delete root only — ON DELETE CASCADE handles descendants
    sync(() => deletePalaceDB(id))
  }

  // ── Node updates ──────────────────────────────────────────────────────────────
  const handleUpdateNode = (updatedNode) => {
    if (!activePalaceId) return
    setPalaces(ps => ps.map(p =>
      p.id === activePalaceId
        ? { ...p, nodes: p.nodes.map(n => n.id === updatedNode.id ? updatedNode : n) }
        : p
    ))
    sync(() => upsertNodes([updatedNode], activePalaceId, user?.id))
  }

  const handleUpdateNodePositions = (positions) => {
    if (!activePalaceId || !activePalace) return
    const updatedNodes = activePalace.nodes.map(n => {
      const pos = positions.find(x => x.id === n.id)
      return pos ? { ...n, graphX: pos.graphX, graphY: pos.graphY } : n
    })
    setPalaces(ps => ps.map(p => p.id === activePalaceId ? { ...p, nodes: updatedNodes } : p))
    sync(() => upsertNodes(updatedNodes, activePalaceId, user?.id))
  }

  const handleAddNode = (newNode) => {
    if (!activePalaceId) return
    setPalaces(ps => ps.map(p =>
      p.id === activePalaceId ? { ...p, nodes: [...p.nodes, newNode] } : p
    ))
    sync(() => upsertNodes([newNode], activePalaceId, user?.id))
  }

  const handleDeleteNode = (nodeId) => {
    if (!activePalaceId) return
    setPalaces(ps => ps.map(p =>
      p.id === activePalaceId
        ? {
            ...p,
            nodes: p.nodes
              .filter(n => n.id !== nodeId)
              .map(n => ({
                ...n,
                connections: (n.connections || []).filter(c => c !== nodeId),
                semanticConnections: (n.semanticConnections || []).filter(c => c !== nodeId),
              })),
          }
        : p
    ))
    setSelectedNodeId(null)
    sync(() => deleteNodeDB(nodeId))
  }

  // ── Export / Import ───────────────────────────────────────────────────────────
  const handleExportPalace = (id) => {
    const palace = palaces.find(p => p.id === id)
    if (!palace) return
    const blob = new Blob([JSON.stringify(palace, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${palace.name.toLowerCase().replace(/\s+/g, '-')}-${new Date().toISOString().slice(0, 10)}.cristal`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleImportFile = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => {
      try {
        const data = JSON.parse(ev.target.result)
        if (!data.name || !Array.isArray(data.nodes)) { alert('File non valido.'); return }
        const newPalace = { ...data, id: uuidv4(), createdAt: new Date().toISOString() }
        const existing = palaces.find(p => p.name === data.name)
        if (existing) {
          if (!window.confirm(`Esiste già "${data.name}". Importare come copia?`)) return
          newPalace.name = `${data.name} (copia)`
        }
        setPalaces(ps => [...ps, newPalace])
        setActivePalaceId(newPalace.id)
        setView('palace')
        sync(() => upsertPalace(newPalace, user.id))
      } catch { alert('File corrotto o non valido.') }
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  // ── Sub-palace ────────────────────────────────────────────────────────────────
  const handleCreateSubPalace = (data, parentNodeId) => {
    if (!activePalaceId) return
    const subPalace = {
      id: uuidv4(),
      name: `${data.palace_name || data.topic} ↳`,
      topic: data.topic,
      environment: data.environment,
      createdAt: new Date().toISOString(),
      parentPalaceId: activePalaceId,
      parentNodeId,
      nodes: (data.nodes || []).map(n => ({
        ...n, strength: 0, last_tested: null, next_review: null,
        graphX: null, graphY: null, sessions: 0,
      })),
    }
    setPalaces(ps => [...ps, subPalace])
    setActivePalaceId(subPalace.id)
    setView('palace')
    setSelectedNodeId(null)
    sync(() => upsertPalace(subPalace, user.id))
  }

  const subPalaceMap = {}
  palaces.filter(p => p.parentPalaceId === activePalaceId).forEach(p => {
    subPalaceMap[p.parentNodeId] = p
  })

  // ── Semantic connections ──────────────────────────────────────────────────────
  const handleAcceptSemanticConnections = (connections) => {
    if (!activePalaceId || !activePalace) return
    const updatedNodes = activePalace.nodes.map(n => {
      const incoming = connections.filter(c => c.from === n.id)
      if (!incoming.length) return n
      const newConns = [...new Set([...(n.connections || []), ...incoming.map(c => c.to)])]
      return { ...n, connections: newConns, semanticConnections: [...(n.semanticConnections || []), ...incoming.map(c => c.to)] }
    })
    setPalaces(ps => ps.map(p => p.id === activePalaceId ? { ...p, nodes: updatedNodes } : p))
    const changed = updatedNodes.filter(n => connections.some(c => c.from === n.id))
    sync(() => upsertNodes(changed, activePalaceId, user?.id))
  }

  // ── Training ──────────────────────────────────────────────────────────────────
  const handleTrainNode = (nodeId) => {
    if (!activePalace) return
    if (!activePalace.nodes.find(n => n.id === nodeId)) return
    setView('train')
    setSelectedNodeId(nodeId)
  }

  const handleTrainDue = () => {
    if (!activePalace || dueNodes.length === 0) return
    setView('train')
    setSelectedNodeId(null)
  }

  const handleTrainingComplete = (updatedNodes) => {
    if (!activePalaceId) return
    setPalaces(ps => ps.map(p =>
      p.id === activePalaceId
        ? { ...p, nodes: p.nodes.map(n => updatedNodes.find(u => u.id === n.id) || n) }
        : p
    ))
    setView('palace')
    setSelectedNodeId(null)
    sync(() => upsertNodes(updatedNodes, activePalaceId, user?.id))
  }

  // ── Sherlock ──────────────────────────────────────────────────────────────────
  const handleSherlockComplete = (updatedNodes) => {
    if (!activePalaceId) return
    setPalaces(ps => ps.map(p =>
      p.id === activePalaceId
        ? { ...p, nodes: p.nodes.map(n => updatedNodes.find(u => u.id === n.id) || n) }
        : p
    ))
    setView('palace')
    setSelectedNodeId(null)
    sync(() => upsertNodes(updatedNodes, activePalaceId, user?.id))
  }

  // ── Navigation ────────────────────────────────────────────────────────────────
  const handleSelectPalace = (id) => {
    setActivePalaceId(id)
    setView('palace')
    setSelectedNodeId(null)
    setShowTaccuino(false)
    setShowStats(false)
    setEditorNodeId(null)
  }

  const handleNavigateToNode = (palaceId, nodeId) => {
    setActivePalaceId(palaceId)
    setView('palace')
    setSelectedNodeId(nodeId)
    setShowTaccuino(false)
    setShowStats(false)
    setShowGlobalHistory(false)
  }

  const handleGlobalBannerStart = () => {
    const best = palaces.reduce((b, p) =>
      (reviewCounts[p.id] || 0) > (reviewCounts[b?.id] || 0) ? p : b, palaces[0])
    if (!best) return
    setActivePalaceId(best.id)
    setView('train')
    setSelectedNodeId(null)
    setGlobalBannerDismissed(true)
  }

  const trainingNodes = (() => {
    if (!activePalace) return []
    if (view === 'train' && selectedNodeId) {
      const n = activePalace.nodes.find(x => x.id === selectedNodeId)
      return n ? [n] : []
    }
    const due = activePalace.nodes.filter(isNodeDue)
    return due.length > 0 ? due : activePalace.nodes.filter(n => (n.strength || 0) < 7)
  })()

  // ── Render gates ──────────────────────────────────────────────────────────────

  if (authLoading) return <BootScreen label="INITIALIZING_SYNC..." />

  if (!isConfigured) {
    return (
      <div style={{
        minHeight: '100vh', background: '#0D0015',
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        fontFamily: "'Courier New', monospace", padding: 32, textAlign: 'center',
      }}>
        <div style={{ fontSize: 28, fontWeight: 900, color: '#FF6600', marginBottom: 16 }}>⚠ CONFIG_ERROR</div>
        <p style={{ color: '#39FF1066', fontSize: 12, maxWidth: 440, lineHeight: 2 }}>
          Aggiungi al file <code style={{ color: '#FF6600' }}>.env.local</code>:<br />
          <code style={{ color: '#39FF14' }}>VITE_SUPABASE_URL</code> e <code style={{ color: '#39FF14' }}>VITE_SUPABASE_ANON_KEY</code><br />
          poi riavvia il dev server.
        </p>
      </div>
    )
  }

  if (!user) return <AuthScreen />

  if (showSettings) return <SettingsModal onClose={() => setShowSettings(false)} />

  if (dataLoading) return <BootScreen label="LOADING_PALACES..." />

  // Sherlock fullscreen
  if (view === 'sherlock' && activePalace) {
    return (
      <div className="flex h-screen" style={{ background: '#0a0a0f' }}>
        <SherlockMode
          palace={activePalace}
          onComplete={handleSherlockComplete}
          onExit={() => { setView('palace'); setSelectedNodeId(null) }}
        />
      </div>
    )
  }

  const sidebarProps = {
    palaces,
    activePalaceId,
    onSelect: handleSelectPalace,
    onDelete: deletePalace,
    onNew: () => { setView('home'); setSelectedNodeId(null) },
    onSettings: () => setShowSettings(true),
    onSignOut: () => signOut(),
    reviewCounts,
    onTaccuino: view === 'palace' && activePalace ? () => setShowTaccuino(t => !t) : null,
    onStorico: () => setShowGlobalHistory(true),
    onExport: handleExportPalace,
    onImport: () => importRef.current?.click(),
  }

  return (
    <div className="flex h-screen overflow-hidden" style={{ background: '#0a0a0f' }}>
      <input type="file" accept=".cristal,.json" ref={importRef} onChange={handleImportFile} style={{ display: 'none' }} />

      {/* Sidebar */}
      {!isMobile && <Sidebar {...sidebarProps} />}
      {isMobile && (
        <>
          {showSidebar && (
            <div onClick={() => setShowSidebar(false)} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', zIndex: 99, backdropFilter: 'blur(2px)' }} />
          )}
          <Sidebar {...sidebarProps} isMobile isOpen={showSidebar} onClose={() => setShowSidebar(false)} />
        </>
      )}

      {/* Main area */}
      <div className="flex-1 flex flex-col overflow-hidden" style={{ minWidth: 0 }}>

        {/* Mobile top bar (non-palace views) */}
        {isMobile && view !== 'palace' && view !== 'sherlock' && (
          <div style={{ height: 48, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 16px', background: '#0A0010', borderBottom: '1px solid #39FF1430' }}>
            <button onClick={() => setShowSidebar(true)} style={{ background: 'none', border: '1px solid #39FF1430', cursor: 'pointer', color: '#39FF14', padding: '6px 10px', fontSize: 14, lineHeight: 1, fontFamily: 'inherit' }}>☰</button>
            <span style={{ fontSize: 11, fontWeight: 700, color: '#39FF14', letterSpacing: '0.12em', fontFamily: "'Courier New', monospace" }}>GDS-02</span>
            <div style={{ width: 36 }} />
          </div>
        )}

        {/* Global review banner */}
        {!globalBannerDismissed && allDueNodes.length > 0 && view === 'home' && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 20px', background: '#1a1408', borderBottom: '1px solid #3a2e10' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Zap size={15} style={{ color: '#BA7517' }} />
              <span style={{ fontSize: 13, fontWeight: 500, color: '#e8e8f0' }}>
                Hai {allDueNodes.length} nodi da ripassare in {dueByPalace} {dueByPalace === 1 ? 'palazzo' : 'palazzi'}
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <button onClick={handleGlobalBannerStart} style={{ padding: '5px 14px', borderRadius: 8, background: '#BA7517', color: '#fff', fontWeight: 600, fontSize: 12, border: 'none', cursor: 'pointer' }}>Inizia sessione</button>
              <button onClick={() => setGlobalBannerDismissed(true)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6e6e8a', fontSize: 16, padding: '2px 4px' }}>✕</button>
            </div>
          </div>
        )}

        {/* Review banner */}
        {view === 'palace' && activePalace && dueNodes.length > 0 && (
          <ReviewBanner dueCount={dueNodes.length} onStart={handleTrainDue} />
        )}

        {/* Palace header bar */}
        {view === 'palace' && activePalace && (
          <div style={{ height: 44, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 16px', background: '#0A0010', borderBottom: '1px solid #39FF1430' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0, maxWidth: isMobile ? 160 : 220 }}>
              {isMobile && (
                <button onClick={() => setShowSidebar(true)} style={{ background: 'none', border: '1px solid #39FF1430', cursor: 'pointer', color: '#39FF14', padding: '4px 8px', fontSize: 13, lineHeight: 1, flexShrink: 0, fontFamily: 'inherit' }}>☰</button>
              )}
              {activePalace.parentPalaceId && (
                <button onClick={() => handleSelectPalace(activePalace.parentPalaceId)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6e6e8a', fontSize: 12, padding: '2px 6px', flexShrink: 0 }}>← su</button>
              )}
              <span style={{ fontSize: 12, fontWeight: 700, color: '#39FF14', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', letterSpacing: '0.06em', fontFamily: "'Courier New', monospace" }}>
                {activePalace.name.toUpperCase()}
              </span>
            </div>

            <div style={{ display: 'flex', gap: 2, background: '#0D0015', border: '1px solid #39FF1430', padding: 2, overflowX: 'auto', maxWidth: isMobile ? 160 : 'none' }}>
              {[
                { label: 'GRAPH', active: !showTaccuino && !showStats, onClick: () => { setShowTaccuino(false); setShowStats(false) } },
                { label: 'NOTEBOOK', active: showTaccuino, onClick: () => { setShowTaccuino(t => !t); setShowStats(false) } },
                { label: 'SHERLOCK', active: false, onClick: () => setView('sherlock') },
                { label: 'STATS', active: showStats, onClick: () => { setShowStats(s => !s); setShowTaccuino(false) } },
              ].map(btn => (
                <button key={btn.label} onClick={btn.onClick} style={{ padding: '4px 12px', fontSize: 10, fontWeight: 700, letterSpacing: '0.1em', border: 'none', cursor: 'pointer', fontFamily: "'Courier New', monospace", background: btn.active ? '#39FF14' : 'transparent', color: btn.active ? '#0D0015' : '#39FF1460', whiteSpace: 'nowrap' }}>
                  {btn.label}
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: isMobile ? 'auto' : 160, justifyContent: 'flex-end' }}>
              {!isMobile && (
                <button onClick={() => setShowSemanticModal(true)} style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '4px 10px', background: 'transparent', border: '1px dashed #39FF1430', color: '#39FF1460', fontSize: 10, cursor: 'pointer', letterSpacing: '0.08em', fontFamily: "'Courier New', monospace" }}>
                  <Sparkles size={11} /> LINK
                </button>
              )}
              <button onClick={() => setShowAddNode(true)} style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '4px 10px', background: 'transparent', border: '1px solid #39FF1440', color: '#39FF1480', fontSize: 10, cursor: 'pointer', letterSpacing: '0.1em', fontFamily: "'Courier New', monospace", whiteSpace: 'nowrap' }}>
                + NODE
              </button>
            </div>
          </div>
        )}

        <div className="flex-1 flex overflow-hidden">
          {view === 'home' && (
            <HomeScreen palaces={palaces} onGenerate={() => setView('generate')} onGuided={() => setView('guided')} onSelectPalace={handleSelectPalace} reviewCounts={reviewCounts} />
          )}
          {view === 'generate' && <GenerateFlow onSave={savePalace} onCancel={() => setView('home')} />}
          {view === 'guided' && <GuidedFlow onSave={savePalace} onCancel={() => setView('home')} />}

          {view === 'palace' && activePalace && (
            <>
              <div className="flex-1 relative" style={{ overflow: 'hidden' }}>
                <PalaceGraph
                  palace={activePalace}
                  selectedNodeId={selectedNodeId}
                  onSelectNode={(id) => setSelectedNodeId(prev => prev === id ? null : id)}
                  onUpdateNodePositions={handleUpdateNodePositions}
                  subPalaceMap={subPalaceMap}
                />
                {showTaccuino && (
                  <Taccuino palace={activePalace} onOpenEditor={(nodeId) => { setEditorNodeId(nodeId); setShowTaccuino(false) }} onClose={() => setShowTaccuino(false)} />
                )}
                {showStats && (
                  <StatsPanel palaces={palaces} activePalace={activePalace} onClose={() => setShowStats(false)} />
                )}
              </div>
              {selectedNodeId && !showTaccuino && !showStats && (
                <>
                  {isMobile && <div onClick={() => setSelectedNodeId(null)} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 39 }} />}
                  <NodePanel
                    node={activePalace.nodes.find(n => n.id === selectedNodeId)}
                    palaceTopic={activePalace.topic}
                    palaceEnvironment={activePalace.environment}
                    palaceId={activePalace.id}
                    palaceName={activePalace.name}
                    onClose={() => setSelectedNodeId(null)}
                    onTrainNode={handleTrainNode}
                    onSherlockNode={() => setView('sherlock')}
                    onUpdateNode={handleUpdateNode}
                    onDeleteNode={handleDeleteNode}
                    allNodes={activePalace?.nodes}
                    subPalace={subPalaceMap[selectedNodeId] || null}
                    onCreateSubPalace={handleCreateSubPalace}
                    onNavigateToSubPalace={handleSelectPalace}
                    onOpenEditor={(nodeId) => setEditorNodeId(nodeId)}
                    isMobile={isMobile}
                    panelWidth={nodePanelWidth}
                    onResizeStart={handlePanelResizeStart}
                  />
                </>
              )}
            </>
          )}

          {view === 'palace' && !activePalace && (
            <HomeScreen palaces={palaces} onGenerate={() => setView('generate')} onGuided={() => setView('guided')} onSelectPalace={handleSelectPalace} reviewCounts={reviewCounts} />
          )}

          {view === 'train' && activePalace && trainingNodes.length > 0 && (
            <TrainingSession nodes={trainingNodes} onComplete={handleTrainingComplete} onCancel={() => { setView('palace'); setSelectedNodeId(null) }} />
          )}
          {view === 'train' && (!activePalace || trainingNodes.length === 0) && (
            <div className="flex-1 flex flex-col items-center justify-center" style={{ background: '#0a0a0f' }}>
              <p className="text-white font-semibold mb-2">Nessun nodo da allenare</p>
              <button onClick={() => setView('palace')} className="py-2 px-6 rounded-xl text-sm font-medium text-white" style={{ background: '#534AB7' }}>Torna al grafo</button>
            </div>
          )}
        </div>
      </div>

      {/* Modals */}
      {showAddNode && activePalace && (
        <AddNodeModal palace={activePalace} onAdd={handleAddNode} onClose={() => setShowAddNode(false)} />
      )}
      {showSemanticModal && activePalace && (
        <SemanticConnectionsModal palace={activePalace} onAccept={handleAcceptSemanticConnections} onClose={() => setShowSemanticModal(false)} />
      )}
      {showGlobalHistory && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 50, display: 'flex' }}>
          {!isMobile && <div style={{ width: 260, flexShrink: 0 }} />}
          <div style={{ flex: 1, position: 'relative' }}>
            <StoricoCross onNavigateToNode={handleNavigateToNode} onClose={() => setShowGlobalHistory(false)} />
          </div>
        </div>
      )}
      {editorNodeId && activePalace && (() => {
        const editorNode = activePalace.nodes.find(n => n.id === editorNodeId)
        if (!editorNode) return null
        return (
          <FullPageEditor
            node={editorNode}
            palaceTopic={activePalace.topic}
            palaceId={activePalace.id}
            palaceName={activePalace.name}
            onUpdateNode={handleUpdateNode}
            onClose={() => setEditorNodeId(null)}
            isMobile={isMobile}
          />
        )
      })()}
    </div>
  )
}
