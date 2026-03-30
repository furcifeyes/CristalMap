import { useState, useRef, useEffect } from 'react'
import { Send, X, Loader2 } from 'lucide-react'
import { v4 as uuidv4 } from 'uuid'
import { guidedChat } from '../utils/llm'

const INITIAL_MESSAGE = {
  role: 'assistant',
  content: 'Ciao! Sono qui per guidarti nella creazione del tuo palazzo mentale. Iniziamo: **qual è l\'argomento che vuoi memorizzare?** Può essere qualsiasi cosa — un concetto filosofico, una materia scolastica, un insieme di informazioni...',
}

function buildPalaceFromData(topic, place, nodeData) {
  return {
    palace_name: `Palazzo di ${topic}`,
    topic,
    environment: `Il palazzo è ambientato in ${place}.`,
    nodes: nodeData.map((nd, i) => ({
      id: `n${i + 1}`,
      concept: nd.concept,
      definition: nd.definition || '',
      location: nd.location || place,
      anchor: nd.anchor || '',
      story: nd.story || '',
      senses: nd.senses || ['visivo'],
      connections: i > 0 ? [`n${i}`] : [],
      strength: 0,
    })),
  }
}

export default function GuidedFlow({ onSave, onCancel}) {
  const [messages, setMessages] = useState([INITIAL_MESSAGE])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [state, setState] = useState('collecting_topic') // collecting_topic | collecting_place | building_nodes | done
  const [topic, setTopic] = useState('')
  const [place, setPlace] = useState('')
  const [collectedNodes, setCollectedNodes] = useState([])
  const [currentNode, setCurrentNode] = useState(null)
  const [palaceReady, setPalaceReady] = useState(null)

  const messagesEndRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  useEffect(() => {
    inputRef.current?.focus()
  }, [loading])

  const addMessage = (role, content) => {
    setMessages(prev => [...prev, { role, content }])
  }

  const getApiMessages = (msgs) => msgs.map(m => ({ role: m.role, content: m.content }))

  const handleSend = async () => {
    if (!input.trim() || loading) return
    const userText = input.trim()
    setInput('')
    addMessage('user', userText)
    setLoading(true)

    try {
      if (state === 'collecting_topic') {
        const newTopic = userText
        setTopic(newTopic)
        const newMsgs = [
          ...messages,
          { role: 'user', content: userText },
          { role: 'assistant', content: '__placeholder__' },
        ]
        const apiMsgs = [
          ...getApiMessages(messages),
          { role: 'user', content: userText },
          { role: 'assistant', content: `Ottimo! Hai scelto "${newTopic}" come argomento.` },
          { role: 'user', content: 'Cosa devo fare adesso?' },
        ]
        const reply = await guidedChat([
          ...getApiMessages(messages),
          { role: 'user', content: userText },
          { role: 'assistant', content: `Perfetto! Hai scelto di memorizzare "${newTopic}". Ora ho bisogno di sapere: **qual è un luogo fisico che conosci alla perfezione?** Potrebbe essere la tua camera, la cucina di casa, il tuo posto preferito... Questo diventerà l'ambiente del tuo palazzo mentale.` },
        ].slice(0, -0))
        void newMsgs
        void apiMsgs
        addMessage('assistant', `Perfetto! Hai scelto di memorizzare "${newTopic}". Ora ho bisogno di sapere: **qual è un luogo fisico che conosci alla perfezione?** Potrebbe essere la tua camera, la cucina di casa, il tuo posto preferito... Questo diventerà l'ambiente del tuo palazzo mentale.`)
        setState('collecting_place')
      } else if (state === 'collecting_place') {
        const newPlace = userText
        setPlace(newPlace)
        addMessage('assistant', `Fantastico! "${newPlace}" sarà il tuo palazzo. Ora costruiamo i nodi uno alla volta.\n\n**Dimmi il primo concetto** che vuoi memorizzare su "${topic}". Oppure scrivi "suggerisci" e ti proporrò io una lista di concetti fondamentali.`)
        setState('building_nodes')
        setCurrentNode({ step: 'concept' })
      } else if (state === 'building_nodes') {
        await handleBuildingNodes(userText)
      }
    } catch (err) {
      addMessage('assistant', `Mi dispiace, si è verificato un errore: ${err.message}. Riprova.`)
    }

    setLoading(false)
  }

  const handleBuildingNodes = async (userText) => {
    if (!currentNode) return

    if (currentNode.step === 'concept') {
      if (userText.toLowerCase() === 'suggerisci' || userText.toLowerCase().startsWith('suggerisci')) {
        const apiMsgs = [
          ...getApiMessages(messages),
          { role: 'user', content: userText },
        ]
        const reply = await guidedChat([
          { role: 'user', content: `Suggerisci 5 concetti fondamentali da memorizzare su "${topic}". Elencali numerati, uno per riga, con una breve definizione.` },
        ])
        addMessage('assistant', reply + '\n\nDimmi quale vuoi aggiungere per primo, oppure scrivine uno tuo.')
        return
      }

      const concept = userText
      const allMsgs = [
        ...getApiMessages(messages),
        { role: 'user', content: userText },
      ]
      const reply = await guidedChat([
        ...allMsgs,
        { role: 'assistant', content: `Ottimo concetto: "${concept}". Ora dimmi: **come spiegheresti questo concetto in una frase?** (Questa sarà la sua definizione)` },
      ].slice(0, -1))
      void reply
      addMessage('assistant', `Ottimo concetto: "${concept}". Ora dimmi: **come spiegheresti questo concetto in una frase?** (Questa sarà la sua definizione)`)
      setCurrentNode({ step: 'definition', concept })
    } else if (currentNode.step === 'definition') {
      const definition = userText
      addMessage('assistant', `Perfetto. Ora **quale storia bizzarra e visiva** potresti associare a "${currentNode.concept}" nel luogo "${place}"? Più è assurda e sensoriale, meglio è! Scrivi "crea" se vuoi che la inventi io.`)
      setCurrentNode({ ...currentNode, step: 'story', definition })
    } else if (currentNode.step === 'story') {
      let story = userText
      if (userText.toLowerCase() === 'crea' || userText.toLowerCase().startsWith('crea')) {
        const reply = await guidedChat([
          { role: 'user', content: `Crea una storia mnemonica bizzarra, sensoriale e memorabile per il concetto "${currentNode.concept}" (${currentNode.definition}) da posizionare in "${place}". Sii creativo e usa immagini vivide.` },
        ])
        story = reply
        addMessage('assistant', `Ecco la storia che ho creato:\n\n*"${story}"*\n\n`)
      }

      const newNode = {
        concept: currentNode.concept,
        definition: currentNode.definition,
        story,
        location: place,
        anchor: '',
        senses: ['visivo'],
      }
      const updatedNodes = [...collectedNodes, newNode]
      setCollectedNodes(updatedNodes)

      if (updatedNodes.length >= 10) {
        const palace = buildPalaceFromData(topic, place, updatedNodes)
        setPalaceReady(palace)
        addMessage('assistant', `Palazzo completato! Hai memorizzato **${updatedNodes.length} concetti** su "${topic}". Il tuo palazzo è pronto!`)
        setState('done')
      } else {
        addMessage('assistant', `Nodo aggiunto! (${updatedNodes.length} totali)\n\n**Vuoi aggiungere un altro concetto?** Dimmi il prossimo, oppure scrivi "finisci" per completare il palazzo.`)
        setCurrentNode({ step: 'concept' })
      }
    }

    if (userText.toLowerCase() === 'finisci' && state === 'building_nodes' && currentNode?.step === 'concept') {
      if (collectedNodes.length === 0) {
        addMessage('assistant', 'Hai bisogno di almeno un nodo per creare il palazzo. Dimmi il primo concetto!')
        return
      }
      const palace = buildPalaceFromData(topic, place, collectedNodes)
      setPalaceReady(palace)
      addMessage('assistant', `Palazzo completato! Hai memorizzato **${collectedNodes.length} concetti** su "${topic}". Il tuo palazzo è pronto!`)
      setState('done')
    }
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const renderContent = (text) => {
    // Simple markdown: **bold**
    return text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>').replace(/\*(.*?)\*/g, '<em>$1</em>')
  }

  return (
    <div
      className="flex-1 flex flex-col"
      style={{ background: '#12121a' }}
    >
      {/* Header */}
      <div
        className="flex items-center justify-between px-6 py-4"
        style={{ borderBottom: '1px solid #2a2a3a', background: '#0f0f13' }}
      >
        <h2 className="text-white font-semibold">Costruttore guidato</h2>
        <button
          onClick={onCancel}
          className="flex items-center gap-1.5 text-sm transition-colors"
          style={{ color: '#8888aa' }}
        >
          <X size={15} /> Annulla
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-6 py-6 flex flex-col gap-4">
        {messages.map((msg, i) => (
          <div
            key={i}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className="max-w-[80%] px-4 py-3 rounded-2xl text-sm leading-relaxed"
              style={
                msg.role === 'user'
                  ? { background: '#534AB7', color: 'white', borderBottomRightRadius: 4 }
                  : { background: '#1e1e2a', color: '#e5e5e5', border: '1px solid #2a2a3a', borderBottomLeftRadius: 4 }
              }
              dangerouslySetInnerHTML={{ __html: renderContent(msg.content) }}
            />
          </div>
        ))}

        {loading && (
          <div className="flex justify-start">
            <div
              className="px-4 py-3 rounded-2xl flex items-center gap-2"
              style={{ background: '#1e1e2a', border: '1px solid #2a2a3a', borderBottomLeftRadius: 4 }}
            >
              <Loader2 size={14} className="animate-spin" style={{ color: '#534AB7' }} />
              <span className="text-sm" style={{ color: '#8888aa' }}>Sto pensando...</span>
            </div>
          </div>
        )}

        {/* Done: open graph button */}
        {state === 'done' && palaceReady && (
          <div className="flex justify-center mt-4">
            <button
              onClick={() => onSave(palaceReady)}
              className="flex items-center gap-2 py-3 px-8 rounded-xl font-semibold text-white transition-opacity hover:opacity-90"
              style={{ background: '#534AB7' }}
            >
              Apri nel grafo →
            </button>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      {state !== 'done' && (
        <div
          className="px-6 py-4"
          style={{ borderTop: '1px solid #2a2a3a', background: '#0f0f13' }}
        >
          <div className="flex gap-3 items-end">
            <textarea
              ref={inputRef}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Scrivi qui..."
              rows={1}
              disabled={loading}
              className="flex-1 px-4 py-3 rounded-xl text-white text-sm outline-none border resize-none focus:border-[#534AB7] transition-colors disabled:opacity-50"
              style={{
                background: '#16161e',
                borderColor: '#2a2a3a',
                maxHeight: 120,
              }}
            />
            <button
              onClick={handleSend}
              disabled={!input.trim() || loading}
              className="p-3 rounded-xl transition-opacity disabled:opacity-40"
              style={{ background: '#534AB7', color: 'white' }}
            >
              <Send size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
