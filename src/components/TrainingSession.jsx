import { useState } from 'react'
import { Loader2, X, ArrowRight, CheckCircle } from 'lucide-react'
import { evaluateAnswer } from '../utils/llm'

function getNextReview(strength) {
  const days = strength <= 3 ? 1 : strength <= 6 ? 3 : strength <= 9 ? 7 : 30
  const d = new Date()
  d.setDate(d.getDate() + days)
  return d.toISOString()
}

function scoreColor(s) {
  if (s >= 8) return '#1D9E75'
  if (s >= 5) return '#BA7517'
  return '#D85A30'
}

function strengthDelta(oldS, newS) {
  const diff = newS - oldS
  if (diff > 0) return `+${diff}`
  if (diff < 0) return `${diff}`
  return '='
}

export default function TrainingSession({ nodes, onComplete, onCancel}) {
  const sorted = [...nodes].sort((a, b) => (a.strength || 0) - (b.strength || 0))

  const [currentIndex, setCurrentIndex] = useState(0)
  const [userAnswer, setUserAnswer] = useState('')
  const [evaluation, setEvaluation] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [results, setResults] = useState([]) // {node, oldStrength, newStrength, score, feedback}
  const [done, setDone] = useState(false)

  const currentNode = sorted[currentIndex]

  const handleEvaluate = async () => {
    if (!userAnswer.trim() || loading) return
    setLoading(true)
    setError(null)
    try {
      const ev = await evaluateAnswer(
        currentNode.concept,
        currentNode.story,
        userAnswer
      )
      setEvaluation(ev)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleNext = () => {
    if (!evaluation) return

    const oldStrength = currentNode.strength || 0
    const newStrength = Math.min(10, Math.max(0, Math.round((oldStrength + evaluation.score) / 2)))
    const updatedNode = {
      ...currentNode,
      strength: newStrength,
      last_tested: new Date().toISOString(),
      next_review: getNextReview(newStrength),
      sessions: (currentNode.sessions || 0) + 1,
    }

    const newResults = [...results, {
      node: updatedNode,
      oldStrength,
      newStrength,
      score: evaluation.score,
      feedback: evaluation.feedback,
    }]
    setResults(newResults)

    if (currentIndex >= sorted.length - 1) {
      setDone(true)
      onComplete(newResults.map(r => r.node))
    } else {
      setCurrentIndex(i => i + 1)
      setUserAnswer('')
      setEvaluation(null)
      setError(null)
    }
  }

  if (done) {
    const avgScore = results.reduce((s, r) => s + r.score, 0) / results.length
    return (
      <div
        className="flex-1 flex flex-col items-center justify-center p-8 overflow-y-auto"
        style={{ background: '#0f0f13' }}
      >
        <div className="w-full max-w-md">
          <div className="flex items-center gap-3 mb-2">
            <CheckCircle size={28} style={{ color: '#1D9E75' }} />
            <h2 className="text-2xl font-bold text-white">Sessione completata!</h2>
          </div>
          <p className="mb-6" style={{ color: '#8888aa' }}>
            Score medio: <span className="font-bold" style={{ color: scoreColor(avgScore) }}>{avgScore.toFixed(1)}/10</span>
          </p>

          <div
            className="rounded-xl overflow-hidden mb-6"
            style={{ border: '1px solid #2a2a3a' }}
          >
            {results.map((r, i) => (
              <div
                key={i}
                className="flex items-center justify-between px-4 py-3"
                style={{ borderBottom: i < results.length - 1 ? '1px solid #2a2a3a' : 'none', background: '#16161e' }}
              >
                <div>
                  <p className="text-sm font-medium text-white">{r.node.concept}</p>
                  <p className="text-xs mt-0.5" style={{ color: '#8888aa' }}>{r.feedback}</p>
                </div>
                <div className="flex items-center gap-2 ml-4 flex-shrink-0">
                  <span className="text-xs" style={{ color: '#666677' }}>{r.oldStrength} → {r.newStrength}</span>
                  <span
                    className="text-xs font-bold px-2 py-0.5 rounded-full"
                    style={{
                      background: strengthDelta(r.oldStrength, r.newStrength).startsWith('+') ? '#1D9E7520' : '#D85A3020',
                      color: strengthDelta(r.oldStrength, r.newStrength).startsWith('+') ? '#1D9E75' : '#D85A30',
                    }}
                  >
                    {strengthDelta(r.oldStrength, r.newStrength)}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <button
            onClick={onCancel}
            className="w-full py-3 rounded-xl font-semibold text-white transition-opacity hover:opacity-90"
            style={{ background: '#534AB7' }}
          >
            Torna al grafo
          </button>
        </div>
      </div>
    )
  }

  return (
    <div
      className="flex-1 flex flex-col items-center justify-center p-8 overflow-y-auto"
      style={{ background: '#0f0f13' }}
    >
      <div className="w-full max-w-lg">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <p className="text-xs mb-1" style={{ color: '#8888aa' }}>
              Nodo {currentIndex + 1} di {sorted.length}
            </p>
            <div className="flex gap-1">
              {sorted.map((_, i) => (
                <div
                  key={i}
                  className="h-1 rounded-full"
                  style={{
                    width: 24,
                    background: i < currentIndex ? '#1D9E75' : i === currentIndex ? '#534AB7' : '#2a2a3a',
                  }}
                />
              ))}
            </div>
          </div>
          <button onClick={onCancel} style={{ color: '#8888aa' }}>
            <X size={18} />
          </button>
        </div>

        {/* Concept */}
        <div
          className="p-6 rounded-2xl mb-6 text-center"
          style={{ background: '#16161e', border: '1px solid #2a2a3a' }}
        >
          <p className="text-xs mb-2 uppercase tracking-wider" style={{ color: '#666677' }}>Concetto</p>
          <h2 className="text-3xl font-bold text-white">{currentNode.concept}</h2>
        </div>

        {/* Answer area */}
        {!evaluation && (
          <div className="flex flex-col gap-4">
            <label className="text-sm font-medium" style={{ color: '#cccccc' }}>
              Descrivi la storia che hai associato a questo concetto
            </label>
            <textarea
              value={userAnswer}
              onChange={e => setUserAnswer(e.target.value)}
              placeholder="Racconta la storia mnemonica che ricordi..."
              rows={5}
              className="w-full p-4 rounded-xl text-white text-sm outline-none border resize-none focus:border-[#534AB7] transition-colors"
              style={{ background: '#16161e', borderColor: '#2a2a3a' }}
              autoFocus
            />

            {error && (
              <p className="text-sm" style={{ color: '#D85A30' }}>{error}</p>
            )}

            <button
              onClick={handleEvaluate}
              disabled={!userAnswer.trim() || loading}
              className="flex items-center justify-center gap-2 py-3 px-6 rounded-xl font-semibold text-white transition-opacity disabled:opacity-40"
              style={{ background: '#534AB7' }}
            >
              {loading ? (
                <><Loader2 size={16} className="animate-spin" /> Valutazione in corso...</>
              ) : (
                'Valuta'
              )}
            </button>
          </div>
        )}

        {/* Evaluation result */}
        {evaluation && (
          <div className="flex flex-col gap-4">
            <div
              className="p-5 rounded-2xl text-center"
              style={{ background: '#16161e', border: `1px solid ${scoreColor(evaluation.score)}40` }}
            >
              <p
                className="text-6xl font-bold mb-2"
                style={{ color: scoreColor(evaluation.score) }}
              >
                {evaluation.score}
              </p>
              <p className="text-xs mb-3" style={{ color: '#666677' }}>su 10</p>
              <p className="text-sm leading-relaxed" style={{ color: '#cccccc' }}>{evaluation.feedback}</p>
            </div>

            <div
              className="p-4 rounded-xl"
              style={{ background: '#16161e', border: '1px solid #2a2a3a' }}
            >
              <p className="text-xs font-medium mb-2 uppercase tracking-wider" style={{ color: '#666677' }}>
                Storia originale
              </p>
              <p className="text-sm leading-relaxed" style={{ color: '#8888aa', fontFamily: 'Georgia, serif' }}>
                {currentNode.story}
              </p>
            </div>

            <button
              onClick={handleNext}
              className="flex items-center justify-center gap-2 py-3 px-6 rounded-xl font-semibold text-white transition-opacity hover:opacity-90"
              style={{ background: '#534AB7' }}
            >
              {currentIndex >= sorted.length - 1 ? 'Completa sessione' : 'Prossimo'}
              <ArrowRight size={16} />
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
