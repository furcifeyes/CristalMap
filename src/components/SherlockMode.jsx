import { useState, useRef, useEffect } from 'react'
import { Send, X, Loader2, ArrowRight, Lightbulb, SkipForward } from 'lucide-react'
import { sherlockChat } from '../utils/llm'

const SESSION_KEY = (palaceId) => `cristalmap_sherlock_${palaceId}`

function loadSession(palaceId) {
  try {
    const raw = localStorage.getItem(SESSION_KEY(palaceId))
    if (!raw || raw === 'null') return null
    const s = JSON.parse(raw)
    return s && !s.completed && Array.isArray(s.messages) && s.messages.length > 0 ? s : null
  } catch { return null }
}

function saveSession(palaceId, data) {
  localStorage.setItem(SESSION_KEY(palaceId), JSON.stringify(data))
}

function clearSession(palaceId) {
  localStorage.removeItem(SESSION_KEY(palaceId))
}

// Strength bonus based on how many user messages it took to find the concept
function calcStrengthBonus(userMsgCount) {
  if (userMsgCount <= 2) return 3  // found very quickly
  if (userMsgCount <= 4) return 2
  if (userMsgCount <= 7) return 1
  return 0  // found but took many hints
}

// hintLevel: 0 = explore location, 1 = hint at anchor, 2 = direct story hint
function hintLevelFromCount(userMsgCount) {
  if (userMsgCount < 3) return 0
  if (userMsgCount < 6) return 1
  return 2
}

export default function SherlockMode({ palace, onComplete, onExit }) {
  const nodesToExplore = (palace?.nodes || []).filter(n => (n.strength || 0) < 8)

  const savedSession = loadSession(palace?.id)

  const [askResume, setAskResume] = useState(!!savedSession)
  const [nodeIndex, setNodeIndex] = useState(savedSession?.nodeIndex ?? 0)
  const [messages, setMessages] = useState(savedSession?.messages ?? [])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [foundIt, setFoundIt] = useState(savedSession?.foundIt ?? false)
  const [surrendered, setSurrendered] = useState(savedSession?.surrendered ?? false)
  const [updatedNodes, setUpdatedNodes] = useState(savedSession?.updatedNodes ?? [])
  const [done, setDone] = useState(false)
  const [initiated, setInitiated] = useState(!!savedSession)
  // Count user messages for hint escalation and scoring
  const [userMsgCount, setUserMsgCount] = useState(savedSession?.userMsgCount ?? 0)

  const messagesEndRef = useRef(null)
  const inputRef = useRef(null)

  const currentNode = nodesToExplore[nodeIndex]
  const hintLevel = hintLevelFromCount(userMsgCount)

  // Persist session
  useEffect(() => {
    if (askResume || done) return
    saveSession(palace?.id, {
      nodeIndex, messages, foundIt, surrendered,
      updatedNodes, userMsgCount, completed: false,
    })
  }, [nodeIndex, messages, foundIt, surrendered, updatedNodes, userMsgCount, done, askResume, palace?.id])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  useEffect(() => {
    if (askResume) return
    if (!initiated && currentNode) {
      startNode(currentNode)
      setInitiated(true)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentNode, initiated, askResume])

  const handleResume = () => setAskResume(false)

  const handleStartFresh = () => {
    clearSession(palace?.id)
    setNodeIndex(0); setMessages([]); setFoundIt(false)
    setSurrendered(false); setUpdatedNodes([]); setUserMsgCount(0)
    setInitiated(false); setAskResume(false)
  }

  const startNode = async (node) => {
    setMessages([]); setFoundIt(false); setSurrendered(false)
    setUserMsgCount(0); setLoading(true)
    try {
      // Give Holmes a proper opening brief instead of generic "inizia"
      const initMsg = [{
        role: 'user',
        content: `Sono pronto. Il luogo è: "${node.location || 'palazzo mentale'}". Cosa noti?`
      }]
      const reply = await sherlockChat(initMsg, node, 0)
      setMessages([{ role: 'assistant', content: reply }])
    } catch (err) {
      setMessages([{ role: 'assistant', content: `Errore: ${err.message}` }])
    } finally {
      setLoading(false)
    }
  }

  const sendMessage = async (userText, isHintRequest = false) => {
    const newCount = userMsgCount + 1
    setUserMsgCount(newCount)
    const newMessages = [...messages, { role: 'user', content: userText, isHint: isHintRequest }]
    setMessages(newMessages)
    setLoading(true)

    try {
      const apiMsgs = newMessages.map(m => ({ role: m.role, content: m.content }))
      // Pass hint level based on exchange count for escalation
      const level = hintLevelFromCount(newCount)
      const reply = await sherlockChat(apiMsgs, currentNode, level)

      // Found detection: case-insensitive, handles formatting variants
      const found = /\[trovato\]/i.test(reply)
      const cleanReply = reply.replace(/\[trovato\]/gi, '').trim()

      setMessages(prev => [...prev, { role: 'assistant', content: cleanReply }])
      if (found) setFoundIt(true)
    } catch (err) {
      setMessages(prev => [...prev, { role: 'assistant', content: `Errore: ${err.message}` }])
    } finally {
      setLoading(false)
    }
  }

  const handleSend = async () => {
    if (!input.trim() || loading || !currentNode) return
    const userText = input.trim()
    setInput('')

    if (userText.toLowerCase().includes('mi arrendo') || userText.toLowerCase() === 'arrendo') {
      setSurrendered(true)
      setMessages(prev => [...prev,
        { role: 'user', content: userText },
        {
          role: 'assistant',
          content: `Come previsto... Il concetto era: **${currentNode.concept}**.\n\n${currentNode.definition ? `_${currentNode.definition}_\n\n` : ''}La storia: *"${currentNode.story}"*\n\nNon importa, la prossima volta il tuo intelletto sarà più affilato.`
        }
      ])
      return
    }

    await sendMessage(userText)
  }

  const handleHint = async () => {
    if (loading || !currentNode) return
    await sendMessage('Dammi un indizio.', true)
  }

  const handleSkip = () => {
    if (nodeIndex >= nodesToExplore.length - 1) {
      setDone(true)
      saveSession(palace?.id, { completed: true })
      onComplete(updatedNodes)
    } else {
      setNodeIndex(i => i + 1)
      setInitiated(false)
      setFoundIt(false)
      setSurrendered(false)
      setUserMsgCount(0)
    }
  }

  const handleNextNode = () => {
    const bonus = foundIt ? calcStrengthBonus(userMsgCount) : 0
    const updated = {
      ...currentNode,
      strength: Math.min(10, (currentNode.strength || 0) + bonus),
      last_tested: new Date().toISOString(),
      sessions: (currentNode.sessions || 0) + 1,
    }
    const newUpdated = [...updatedNodes, updated]
    setUpdatedNodes(newUpdated)

    if (nodeIndex >= nodesToExplore.length - 1) {
      setDone(true)
      saveSession(palace?.id, { completed: true })
      onComplete(newUpdated)
    } else {
      setNodeIndex(i => i + 1)
      setInitiated(false)
      setUserMsgCount(0)
    }
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend() }
  }

  const renderContent = (text) => text
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/_(.*?)_/g, '<em>$1</em>')

  const hintLabel = hintLevel === 0 ? 'Esplora' : hintLevel === 1 ? 'Ancora' : 'Indizio diretto'

  // — Resume prompt —
  if (askResume) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8" style={{ background: '#0c0c10' }}>
        <div style={{ background: '#13131a', border: '1px solid #2a2a3a', borderRadius: 14, padding: 28, maxWidth: 400, textAlign: 'center' }}>
          <p style={{ fontSize: 24, marginBottom: 8 }}>🔍</p>
          <h3 style={{ color: '#e8e8f0', fontSize: 16, fontWeight: 700, margin: '0 0 8px' }}>Sessione in corso</h3>
          <p style={{ color: '#6e6e8a', fontSize: 13, margin: '0 0 20px', lineHeight: 1.6 }}>
            Hai una sessione Sherlock non completata per <strong style={{ color: '#e8e8f0' }}>{palace?.name}</strong>.
          </p>
          <div style={{ display: 'flex', gap: 8 }}>
            <button onClick={handleStartFresh} style={{ flex: 1, padding: '10px 0', borderRadius: 10, background: '#1e1e2e', border: '1px solid #2a2a3a', color: '#e8e8f0', fontWeight: 500, fontSize: 13, cursor: 'pointer' }}>
              Ricomincia
            </button>
            <button onClick={handleResume} style={{ flex: 2, padding: '10px 0', borderRadius: 10, background: '#534AB7', color: '#fff', fontWeight: 600, fontSize: 13, border: 'none', cursor: 'pointer' }}>
              Riprendi
            </button>
          </div>
        </div>
      </div>
    )
  }

  if (nodesToExplore.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8" style={{ background: '#0c0c10' }}>
        <p className="text-xl font-bold text-white mb-2">Nessun nodo da esplorare</p>
        <p className="mb-6" style={{ color: '#8888aa' }}>Tutti i nodi hanno forza memoria ≥ 8. Ottimo lavoro!</p>
        <button onClick={onExit} className="py-3 px-8 rounded-xl font-semibold text-white" style={{ background: '#534AB7' }}>Torna al grafo</button>
      </div>
    )
  }

  if (done) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8" style={{ background: '#0c0c10' }}>
        <div className="text-center mb-8">
          <p className="text-4xl mb-3">🔍</p>
          <h2 className="text-2xl font-bold text-white mb-2">Indagine completata</h2>
          <p style={{ color: '#8888aa' }}>Hai esplorato {updatedNodes.length} nodi del palazzo</p>
        </div>
        <div className="w-full max-w-md rounded-xl overflow-hidden mb-6" style={{ border: '1px solid #2a2a3a' }}>
          {updatedNodes.map((n, i) => {
            const bonus = n.strength - ((nodesToExplore.find(x => x.id === n.id)?.strength) || 0)
            return (
              <div key={i} className="flex items-center justify-between px-4 py-3"
                style={{ borderBottom: i < updatedNodes.length - 1 ? '1px solid #2a2a3a' : 'none', background: '#16161e' }}>
                <span className="text-sm text-white">{n.concept}</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span className="text-xs" style={{ color: '#6e6e8a' }}>Forza: {n.strength}/10</span>
                  {bonus > 0 && (
                    <span style={{ fontSize: 11, fontWeight: 700, color: bonus >= 3 ? '#1D9E75' : bonus >= 2 ? '#BA7517' : '#6e6e8a', background: '#1D9E7520', padding: '2px 7px', borderRadius: 10 }}>
                      +{bonus}
                    </span>
                  )}
                </div>
              </div>
            )
          })}
        </div>
        <button onClick={onExit} className="py-3 px-8 rounded-xl font-semibold text-white" style={{ background: '#534AB7' }}>Torna al grafo</button>
      </div>
    )
  }

  return (
    <div className="flex-1 flex flex-col" style={{ background: '#0c0c10' }}>
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-3" style={{ borderBottom: '1px solid #1a1a22', background: '#0f0f13' }}>
        <div className="flex items-center gap-3">
          <span className="text-xl">🔍</span>
          <div>
            <span className="text-white font-semibold">Modalità Sherlock</span>
            <span className="ml-3 text-sm" style={{ color: '#8888aa' }}>{palace?.name}</span>
          </div>
        </div>
        <div className="flex items-center gap-4">
          {/* Hint level indicator */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            {[0, 1, 2].map(l => (
              <div key={l} style={{
                width: 6, height: 6, borderRadius: '50%',
                background: hintLevel >= l ? '#BA7517' : '#2a2a3a',
                transition: 'background 300ms',
              }} />
            ))}
            <span style={{ fontSize: 11, color: '#6e6e8a', marginLeft: 4 }}>{hintLabel}</span>
          </div>
          <span className="text-xs" style={{ color: '#666677' }}>Nodo {nodeIndex + 1}/{nodesToExplore.length}</span>
          <button onClick={onExit} className="flex items-center gap-1.5 text-sm" style={{ color: '#8888aa' }}>
            <X size={15} /> Esci
          </button>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-6 py-6 flex flex-col gap-4">
        {messages.map((msg, i) => (
          <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            {msg.role === 'assistant' && (
              <div className="w-7 h-7 rounded-full flex items-center justify-center text-sm mr-2 flex-shrink-0 mt-1" style={{ background: '#BA751720' }}>🔍</div>
            )}
            <div
              className="max-w-[80%] px-4 py-3 rounded-2xl text-sm leading-relaxed"
              style={msg.role === 'user'
                ? { background: msg.isHint ? '#1a1a10' : '#1e2a1e', color: '#cccccc', border: `1px solid ${msg.isHint ? '#3a3010' : '#2a3a2a'}`, borderBottomRightRadius: 4 }
                : { background: '#1e1a0e', color: '#e5d5a5', border: '1px solid #3a3020', borderBottomLeftRadius: 4 }}
              dangerouslySetInnerHTML={{ __html: renderContent(msg.content) }}
            />
          </div>
        ))}

        {loading && (
          <div className="flex justify-start">
            <div className="w-7 h-7 rounded-full flex items-center justify-center text-sm mr-2" style={{ background: '#BA751720' }}>🔍</div>
            <div className="px-4 py-3 rounded-2xl flex items-center gap-2" style={{ background: '#1e1a0e', border: '1px solid #3a3020', borderBottomLeftRadius: 4 }}>
              <Loader2 size={14} className="animate-spin" style={{ color: '#BA7517' }} />
              <span className="text-sm" style={{ color: '#8888aa' }}>Holmes sta riflettendo...</span>
            </div>
          </div>
        )}

        {foundIt && !loading && (
          <div style={{ margin: '8px 0', padding: 16, borderRadius: 12, background: '#0e1a0e', border: '1px solid #1D9E7540' }}>
            <p style={{ margin: '0 0 4px', fontSize: 11, fontWeight: 600, color: '#1D9E75', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Concetto trovato</p>
            <p style={{ margin: '0 0 6px', fontSize: 16, fontWeight: 700, color: '#e8e8f0' }}>{currentNode?.concept}</p>
            {currentNode?.definition && (
              <p style={{ margin: '0 0 8px', fontSize: 13, color: '#a0d0b0', lineHeight: 1.6 }}>{currentNode.definition}</p>
            )}
            {currentNode?.story && (
              <p style={{ margin: 0, fontSize: 12, color: '#6e8e6e', fontStyle: 'italic', lineHeight: 1.6, fontFamily: 'Georgia, serif' }}>"{currentNode.story}"</p>
            )}
          </div>
        )}

        {(foundIt || surrendered) && !loading && (
          <div className="flex justify-center mt-4">
            <button onClick={handleNextNode} className="flex items-center gap-2 py-3 px-8 rounded-xl font-semibold text-white" style={{ background: '#534AB7' }}>
              {nodeIndex >= nodesToExplore.length - 1 ? 'Completa indagine' : 'Nodo successivo'}
              <ArrowRight size={16} />
            </button>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      {!foundIt && !surrendered && (
        <div className="px-6 py-4" style={{ borderTop: '1px solid #1a1a22', background: '#0f0f13' }}>
          <div className="flex gap-3 items-end">
            <textarea
              ref={inputRef}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder='Rispondi a Holmes... ("mi arrendo" per rivelare)'
              rows={1}
              disabled={loading}
              className="flex-1 px-4 py-3 rounded-xl text-white text-sm outline-none border resize-none focus:border-[#BA7517] transition-colors disabled:opacity-50"
              style={{ background: '#16161e', borderColor: '#2a2a3a', maxHeight: 120 }}
            />
            <button
              onClick={handleSkip}
              disabled={loading}
              title="Salta questo nodo"
              style={{ padding: '11px 12px', borderRadius: 12, background: '#1e1e2e', border: '1px solid #2a2a3a', color: '#6e6e8a', cursor: 'pointer', opacity: loading ? 0.4 : 1, flexShrink: 0 }}
            >
              <SkipForward size={16} />
            </button>
            <button
              onClick={handleHint}
              disabled={loading}
              title="Chiedi un indizio"
              style={{ padding: '11px 12px', borderRadius: 12, background: '#1e1e2e', border: '1px solid #2a2a3a', color: '#BA7517', cursor: 'pointer', opacity: loading ? 0.4 : 1, flexShrink: 0 }}
            >
              <Lightbulb size={16} />
            </button>
            <button
              onClick={handleSend}
              disabled={!input.trim() || loading}
              className="p-3 rounded-xl disabled:opacity-40"
              style={{ background: '#BA7517', color: 'white', flexShrink: 0 }}
            >
              <Send size={16} />
            </button>
          </div>
          <p style={{ fontSize: 11, color: '#6e6e8a', marginTop: 6, textAlign: 'center' }}>
            {userMsgCount === 0 ? 'Esplora il luogo...' :
             userMsgCount < 3 ? `Trovare ora vale +3 forza` :
             userMsgCount < 6 ? `Trovare ora vale +2 forza` :
             userMsgCount < 8 ? `Trovare ora vale +1 forza` :
             'Trovare vale +0 forza — considera di arrenderti'}
          </p>
        </div>
      )}
    </div>
  )
}
