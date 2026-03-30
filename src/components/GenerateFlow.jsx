import { useState, useEffect, useRef } from 'react'
import { ArrowLeft, ArrowRight, Loader2 } from 'lucide-react'
import { generatePalace } from '../utils/llm'

const LOADING_PHRASES = [
  'Analizzando i concetti...',
  'Creando le storie...',
  'Collegando i nodi...',
  'Quasi pronto...',
]

export default function GenerateFlow({ onSave, onCancel}) {
  const [step, setStep] = useState(0) // 0=topic, 1=questions, 2=loading, 3=preview
  const [topic, setTopic] = useState('')
  const [questionStep, setQuestionStep] = useState(0) // 0,1,2
  const [place, setPlace] = useState('')
  const [anchors, setAnchors] = useState('')
  const [count, setCount] = useState(10)
  const [palaceData, setPalaceData] = useState(null)
  const [error, setError] = useState(null)
  const [loadingPhrase, setLoadingPhrase] = useState(0)
  const [animate, setAnimate] = useState(true)

  const questionInputRef = useRef(null)
  const phraseTimer = useRef(null)

  useEffect(() => {
    if (step === 2) {
      phraseTimer.current = setInterval(() => {
        setLoadingPhrase(p => (p + 1) % LOADING_PHRASES.length)
      }, 3000)
      return () => clearInterval(phraseTimer.current)
    }
  }, [step])

  useEffect(() => {
    if (step === 1 && questionInputRef.current) {
      questionInputRef.current.focus()
    }
  }, [step, questionStep])

  const animateTransition = (fn) => {
    setAnimate(false)
    setTimeout(() => {
      fn()
      setAnimate(true)
    }, 150)
  }

  const handleTopicSubmit = (e) => {
    e.preventDefault()
    if (!topic.trim()) return
    animateTransition(() => {
      setStep(1)
      setQuestionStep(0)
    })
  }

  const handlePlaceNext = (e) => {
    e.preventDefault()
    if (!place.trim()) return
    animateTransition(() => setQuestionStep(1))
  }

  const handleAnchorsNext = (e) => {
    e.preventDefault()
    if (!anchors.trim()) return
    animateTransition(() => setQuestionStep(2))
  }

  const handleGenerate = async () => {
    setError(null)
    setStep(2)
    try {
      const data = await generatePalace(topic, place, anchors, count)
      setPalaceData(data)
      setStep(3)
    } catch (err) {
      setError(err.message)
      setStep(1)
      setQuestionStep(2)
    }
  }

  const handleRegenerate = async () => {
    setError(null)
    setPalaceData(null)
    setStep(2)
    try {
      const data = await generatePalace(topic, place, anchors, count)
      setPalaceData(data)
      setStep(3)
    } catch (err) {
      setError(err.message)
      setStep(3)
    }
  }

  return (
    <div
      className="flex-1 flex flex-col items-center justify-center p-8 overflow-y-auto"
      style={{ background: '#0f0f13' }}
    >
      <div className="w-full max-w-lg">

        {/* Back button */}
        {step !== 2 && (
          <button
            onClick={onCancel}
            className="flex items-center gap-1.5 text-sm mb-8 transition-colors"
            style={{ color: '#8888aa' }}
          >
            <ArrowLeft size={14} /> Annulla
          </button>
        )}

        {/* Step 0: Topic input */}
        {step === 0 && (
          <form onSubmit={handleTopicSubmit} className="flex flex-col gap-6">
            <div>
              <h2 className="text-3xl font-bold text-white mb-2">Cosa vuoi imparare?</h2>
              <p className="text-sm" style={{ color: '#8888aa' }}>
                Descrivi l'argomento che vuoi memorizzare
              </p>
            </div>
            <textarea
              value={topic}
              onChange={e => setTopic(e.target.value)}
              placeholder="es. Gli stoici, La teoria della simulazione, React hooks..."
              rows={4}
              className="w-full p-4 rounded-xl text-white text-sm outline-none border resize-none focus:border-[#534AB7] transition-colors"
              style={{ background: '#16161e', borderColor: '#2a2a3a' }}
              autoFocus
            />
            <button
              type="submit"
              disabled={!topic.trim()}
              className="flex items-center justify-center gap-2 py-3 px-6 rounded-xl font-semibold text-white transition-opacity disabled:opacity-40 self-end"
              style={{ background: '#534AB7' }}
            >
              Avanti <ArrowRight size={16} />
            </button>
          </form>
        )}

        {/* Step 1: Three questions */}
        {step === 1 && (
          <div
            style={{
              opacity: animate ? 1 : 0,
              transform: animate ? 'translateX(0)' : 'translateX(20px)',
              transition: 'all 0.15s ease',
            }}
          >
            {/* Back to topic */}
            <button
              onClick={() => animateTransition(() => { setStep(0); setQuestionStep(0) })}
              className="flex items-center gap-1.5 text-sm mb-6"
              style={{ color: '#666677' }}
            >
              <ArrowLeft size={13} /> Indietro
            </button>

            {/* Progress dots */}
            <div className="flex gap-2 mb-8">
              {[0, 1, 2].map(i => (
                <div
                  key={i}
                  className="h-1 rounded-full transition-all"
                  style={{
                    width: i === questionStep ? 24 : 8,
                    background: i <= questionStep ? '#534AB7' : '#2a2a3a',
                  }}
                />
              ))}
            </div>

            {/* Q1: Place */}
            {questionStep === 0 && (
              <form onSubmit={handlePlaceNext} className="flex flex-col gap-6">
                <div>
                  <h2 className="text-2xl font-bold text-white mb-2">
                    Dimmi un luogo che conosci perfettamente
                  </h2>
                  <p className="text-sm" style={{ color: '#8888aa' }}>
                    Casa tua, la scuola, il posto del cuore...
                  </p>
                </div>
                <input
                  ref={questionInputRef}
                  type="text"
                  value={place}
                  onChange={e => setPlace(e.target.value)}
                  placeholder="es. La mia camera da letto, il bar sotto casa..."
                  className="w-full p-4 rounded-xl text-white text-sm outline-none border focus:border-[#534AB7] transition-colors"
                  style={{ background: '#16161e', borderColor: '#2a2a3a' }}
                />
                <button
                  type="submit"
                  disabled={!place.trim()}
                  className="flex items-center justify-center gap-2 py-3 px-6 rounded-xl font-semibold text-white transition-opacity disabled:opacity-40 self-end"
                  style={{ background: '#534AB7' }}
                >
                  Avanti <ArrowRight size={16} />
                </button>
              </form>
            )}

            {/* Q2: Anchors */}
            {questionStep === 1 && (
              <form onSubmit={handleAnchorsNext} className="flex flex-col gap-6">
                <div>
                  <h2 className="text-2xl font-bold text-white mb-2">
                    Cosa ami di più?
                  </h2>
                  <p className="text-sm" style={{ color: '#8888aa' }}>
                    Personaggi, universi, oggetti, hobby... tutto ciò che ti appassiona
                  </p>
                </div>
                <input
                  ref={questionInputRef}
                  type="text"
                  value={anchors}
                  onChange={e => setAnchors(e.target.value)}
                  placeholder="es. Star Wars, la pizza, mio gatto Pixel..."
                  className="w-full p-4 rounded-xl text-white text-sm outline-none border focus:border-[#534AB7] transition-colors"
                  style={{ background: '#16161e', borderColor: '#2a2a3a' }}
                />
                <div className="flex justify-between">
                  <button
                    type="button"
                    onClick={() => animateTransition(() => setQuestionStep(0))}
                    className="flex items-center gap-1.5 text-sm"
                    style={{ color: '#666677' }}
                  >
                    <ArrowLeft size={13} /> Indietro
                  </button>
                  <button
                    type="submit"
                    disabled={!anchors.trim()}
                    className="flex items-center gap-2 py-3 px-6 rounded-xl font-semibold text-white transition-opacity disabled:opacity-40"
                    style={{ background: '#534AB7' }}
                  >
                    Avanti <ArrowRight size={16} />
                  </button>
                </div>
              </form>
            )}

            {/* Q3: Count */}
            {questionStep === 2 && (
              <div className="flex flex-col gap-6">
                <div>
                  <h2 className="text-2xl font-bold text-white mb-2">
                    Quanti concetti vuoi memorizzare?
                  </h2>
                  <p className="text-sm" style={{ color: '#8888aa' }}>
                    Inizia con pochi se è la prima volta
                  </p>
                </div>
                <div className="flex gap-3">
                  {[5, 10, 20].map(n => (
                    <button
                      key={n}
                      onClick={() => setCount(n)}
                      className="flex-1 py-4 rounded-xl font-bold text-xl transition-all"
                      style={{
                        background: count === n ? '#534AB7' : '#16161e',
                        border: `2px solid ${count === n ? '#534AB7' : '#2a2a3a'}`,
                        color: count === n ? 'white' : '#8888aa',
                      }}
                    >
                      {n}
                    </button>
                  ))}
                </div>

                {error && (
                  <div className="p-3 rounded-xl text-sm" style={{ background: '#2a1a1a', color: '#D85A30', border: '1px solid #D85A3040' }}>
                    {error}
                  </div>
                )}

                <div className="flex justify-between">
                  <button
                    onClick={() => animateTransition(() => setQuestionStep(1))}
                    className="flex items-center gap-1.5 text-sm"
                    style={{ color: '#666677' }}
                  >
                    <ArrowLeft size={13} /> Indietro
                  </button>
                  <button
                    onClick={handleGenerate}
                    className="flex items-center gap-2 py-3 px-6 rounded-xl font-semibold text-white transition-opacity hover:opacity-90"
                    style={{ background: '#534AB7' }}
                  >
                    Genera palazzo →
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Step 2: Loading */}
        {step === 2 && (
          <div className="flex flex-col items-center gap-6 py-12">
            <Loader2 size={48} className="animate-spin" style={{ color: '#534AB7' }} />
            <div className="text-center">
              <p className="text-white font-semibold text-lg mb-2">
                L'AI sta costruendo il tuo palazzo...
              </p>
              <p className="text-sm transition-all" style={{ color: '#8888aa' }}>
                {LOADING_PHRASES[loadingPhrase]}
              </p>
            </div>
          </div>
        )}

        {/* Step 3: Preview */}
        {step === 3 && palaceData && (
          <div className="flex flex-col gap-6">
            <div>
              <h2 className="text-2xl font-bold text-white mb-1">{palaceData.palace_name}</h2>
              <p className="text-sm" style={{ color: '#8888aa' }}>{palaceData.environment}</p>
            </div>

            <div
              className="rounded-xl overflow-y-auto"
              style={{ maxHeight: 360, background: '#16161e', border: '1px solid #2a2a3a' }}
            >
              {(palaceData.nodes || []).map((node, i) => (
                <div
                  key={node.id || i}
                  className="p-4"
                  style={{ borderBottom: i < palaceData.nodes.length - 1 ? '1px solid #2a2a3a' : 'none' }}
                >
                  <div className="flex items-start gap-3">
                    <span
                      className="text-xs font-bold mt-0.5 px-1.5 py-0.5 rounded"
                      style={{ background: '#534AB720', color: '#534AB7' }}
                    >
                      {node.id}
                    </span>
                    <div>
                      <p className="text-white font-medium text-sm">{node.concept}</p>
                      <p className="text-xs mt-1 leading-relaxed" style={{ color: '#8888aa' }}>{node.story}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {error && (
              <div className="p-3 rounded-xl text-sm" style={{ background: '#2a1a1a', color: '#D85A30', border: '1px solid #D85A3040' }}>
                {error}
              </div>
            )}

            <div className="flex gap-3 justify-end">
              <button
                onClick={handleRegenerate}
                className="py-3 px-5 rounded-xl text-sm font-medium transition-colors"
                style={{ background: '#16161e', border: '1px solid #2a2a3a', color: '#cccccc' }}
              >
                Rigenera
              </button>
              <button
                onClick={() => onSave(palaceData)}
                className="flex items-center gap-2 py-3 px-6 rounded-xl font-semibold text-white transition-opacity hover:opacity-90"
                style={{ background: '#534AB7' }}
              >
                Salva e apri nel grafo →
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
