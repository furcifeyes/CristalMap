import { useState, useEffect } from 'react'
import { X, Eye, EyeOff, Wifi, WifiOff, Loader2 } from 'lucide-react'
import { getSettings, saveSettings, PROVIDER_DEFAULTS, testConnection } from '../utils/llm'

const PROVIDERS = [
  { value: 'groq', label: 'Groq', hint: 'console.groq.com — gratuito, molto veloce' },
  { value: 'openrouter', label: 'OpenRouter', hint: 'openrouter.ai — accesso a molti modelli' },
  { value: 'fireworks', label: 'Fireworks AI', hint: 'fireworks.ai — inference veloce' },
]

export default function SettingsModal({ onClose }) {
  const [provider, setProvider] = useState('groq')
  const [apiKey, setApiKey] = useState('')
  const [model, setModel] = useState(PROVIDER_DEFAULTS.groq.model)
  const [showKey, setShowKey] = useState(false)
  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] = useState(null) // null | 'ok' | 'error'
  const [testMsg, setTestMsg] = useState('')
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    const s = getSettings()
    setProvider(s.provider || 'groq')
    setApiKey(s.apiKey || '')
    setModel(s.model || PROVIDER_DEFAULTS[s.provider || 'groq'].model)
  }, [])

  const handleProviderChange = (p) => {
    setProvider(p)
    setModel(PROVIDER_DEFAULTS[p].model)
    setTestResult(null)
  }

  const handleSave = () => {
    saveSettings({ provider, apiKey, model })
    setSaved(true)
    setTimeout(() => { setSaved(false); onClose() }, 800)
  }

  const handleTest = async () => {
    saveSettings({ provider, apiKey, model })
    setTesting(true)
    setTestResult(null)
    try {
      await testConnection()
      setTestResult('ok')
      setTestMsg('Connessione riuscita')
    } catch (e) {
      setTestResult('error')
      setTestMsg(e.message || 'Errore sconosciuto')
    } finally {
      setTesting(false)
    }
  }

  const c = {
    bg: '#0a0a0f',
    surface: '#12111a',
    border: '#2a2840',
    accent: '#534AB7',
    accentHover: '#6a60d4',
    accentDim: '#534AB720',
    text: '#e8e8f0',
    textMid: '#a0a0c0',
    textDim: '#60607a',
    ok: '#3ecf7a',
    err: '#ef4444',
  }

  const inputStyle = {
    width: '100%',
    padding: '10px 12px',
    background: c.surface,
    border: `1px solid ${c.border}`,
    borderRadius: 6,
    color: c.text,
    fontSize: 13,
    fontFamily: 'inherit',
    outline: 'none',
    boxSizing: 'border-box',
  }

  const labelStyle = {
    display: 'block',
    fontSize: 11,
    fontWeight: 600,
    color: c.textMid,
    marginBottom: 6,
    letterSpacing: '0.05em',
    textTransform: 'uppercase',
  }

  return (
    <div
      style={{
        position: 'fixed', inset: 0,
        background: 'rgba(0,0,0,0.75)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        zIndex: 50, padding: 16,
        fontFamily: "'Inter', 'Segoe UI', system-ui, sans-serif",
      }}
    >
      <div style={{
        width: '100%', maxWidth: 440,
        background: c.bg,
        border: `1px solid ${c.border}`,
        borderRadius: 12,
        boxShadow: '0 24px 64px rgba(0,0,0,0.6)',
        overflow: 'hidden',
      }}>
        {/* Header */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '16px 20px',
          borderBottom: `1px solid ${c.border}`,
        }}>
          <div>
            <div style={{ fontSize: 15, fontWeight: 700, color: c.text }}>Impostazioni AI</div>
            <div style={{ fontSize: 12, color: c.textDim, marginTop: 2 }}>Provider e chiave API per le funzioni AI</div>
          </div>
          <button
            onClick={onClose}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: c.textDim, display: 'flex', padding: 4, borderRadius: 4 }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: 18 }}>

          {/* Provider select */}
          <div>
            <label style={labelStyle}>Provider</label>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {PROVIDERS.map(p => (
                <label
                  key={p.value}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 10,
                    padding: '10px 14px',
                    background: provider === p.value ? c.accentDim : c.surface,
                    border: `1px solid ${provider === p.value ? c.accent : c.border}`,
                    borderRadius: 8,
                    cursor: 'pointer',
                    transition: 'all 120ms',
                  }}
                >
                  <input
                    type="radio"
                    name="provider"
                    value={p.value}
                    checked={provider === p.value}
                    onChange={() => handleProviderChange(p.value)}
                    style={{ accentColor: c.accent, flexShrink: 0 }}
                  />
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: c.text }}>{p.label}</div>
                    <div style={{ fontSize: 11, color: c.textDim, marginTop: 1 }}>{p.hint}</div>
                  </div>
                </label>
              ))}
            </div>
          </div>

          {/* API Key */}
          <div>
            <label style={labelStyle}>API Key</label>
            <div style={{ position: 'relative' }}>
              <input
                type={showKey ? 'text' : 'password'}
                value={apiKey}
                onChange={e => setApiKey(e.target.value)}
                placeholder={`Chiave ${PROVIDERS.find(p => p.value === provider)?.label}`}
                style={{ ...inputStyle, paddingRight: 40 }}
                onFocus={e => e.target.style.borderColor = c.accent}
                onBlur={e => e.target.style.borderColor = c.border}
              />
              <button
                onClick={() => setShowKey(v => !v)}
                style={{
                  position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)',
                  background: 'none', border: 'none', cursor: 'pointer', color: c.textDim, display: 'flex',
                }}
              >
                {showKey ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>

          {/* Model */}
          <div>
            <label style={labelStyle}>Modello</label>
            <input
              type="text"
              value={model}
              onChange={e => setModel(e.target.value)}
              style={inputStyle}
              onFocus={e => e.target.style.borderColor = c.accent}
              onBlur={e => e.target.style.borderColor = c.border}
            />
          </div>

          {/* Test result */}
          {testResult && (
            <div style={{
              display: 'flex', alignItems: 'center', gap: 8,
              padding: '10px 14px',
              background: testResult === 'ok' ? `${c.ok}15` : `${c.err}15`,
              border: `1px solid ${testResult === 'ok' ? c.ok + '40' : c.err + '40'}`,
              borderRadius: 6,
            }}>
              {testResult === 'ok'
                ? <Wifi size={14} style={{ color: c.ok, flexShrink: 0 }} />
                : <WifiOff size={14} style={{ color: c.err, flexShrink: 0 }} />
              }
              <span style={{ fontSize: 12, color: testResult === 'ok' ? c.ok : c.err }}>{testMsg}</span>
            </div>
          )}

          {/* Actions */}
          <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
            <button
              onClick={handleTest}
              disabled={testing || !apiKey.trim()}
              style={{
                flex: 1, padding: '10px 0',
                background: 'transparent',
                border: `1px solid ${c.border}`,
                borderRadius: 8,
                color: !apiKey.trim() ? c.textDim : c.textMid,
                fontSize: 13, fontWeight: 500,
                cursor: testing || !apiKey.trim() ? 'not-allowed' : 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                transition: 'all 120ms',
              }}
            >
              {testing
                ? <><Loader2 size={13} className="animate-spin" /> Test in corso...</>
                : 'Testa connessione'
              }
            </button>

            <button
              onClick={handleSave}
              style={{
                flex: 1, padding: '10px 0',
                background: saved ? c.ok : c.accent,
                border: 'none',
                borderRadius: 8,
                color: '#fff',
                fontSize: 13, fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 120ms',
              }}
            >
              {saved ? '✓ Salvato' : 'Salva e chiudi'}
            </button>
          </div>

          <p style={{ fontSize: 11, color: c.textDim, margin: 0, lineHeight: 1.6 }}>
            La chiave API viene salvata solo nel tuo browser (localStorage) e non viene mai inviata ai nostri server.
          </p>
        </div>
      </div>
    </div>
  )
}
