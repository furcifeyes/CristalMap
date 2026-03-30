import { useState } from 'react'
import { signIn, signUp } from '../utils/supabase'
import { Loader2 } from 'lucide-react'

export default function AuthScreen() {
  const [mode, setMode] = useState('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [success, setSuccess] = useState(null)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    setSuccess(null)
    try {
      if (mode === 'login') {
        const { error } = await signIn(email, password)
        if (error) throw error
        // onAuthStateChange in App.jsx handles the redirect
      } else {
        const { error } = await signUp(email, password)
        if (error) throw error
        setSuccess('Account creato. Controlla la tua email per confermare l\'account, poi accedi.')
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const inputBase = {
    width: '100%', padding: '11px 14px',
    background: '#0F001A', border: '1px solid #39FF1440',
    color: '#E8FFE8', fontSize: 14,
    fontFamily: "'Courier New', monospace",
    outline: 'none', boxSizing: 'border-box',
    caretColor: '#39FF14',
    transition: 'border-color 150ms',
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: '#0D0015',
      backgroundImage: 'linear-gradient(#39FF1408 1px, transparent 1px), linear-gradient(90deg, #39FF1408 1px, transparent 1px)',
      backgroundSize: '48px 48px',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontFamily: "'Courier New', monospace",
      padding: '0 24px',
    }}>
      <div style={{ width: '100%', maxWidth: 360 }}>

        {/* Logo block */}
        <div style={{ textAlign: 'center', marginBottom: 44 }}>
          <div style={{ fontSize: 9, color: '#39FF1466', letterSpacing: '0.35em', marginBottom: 12 }}>
            SYSTEM_AUTH · GDS-02 · SYNC_REQUIRED
          </div>
          <h1 style={{
            margin: '0 0 6px', fontSize: 44, fontWeight: 900,
            color: '#39FF14', letterSpacing: '0.05em',
            textShadow: '0 0 30px #39FF1440',
          }}>
            GDS-02
          </h1>
          <div style={{ fontSize: 11, color: '#39FF1066', letterSpacing: '0.22em' }}>
            MNEMONIC_ARCHITECT
          </div>
        </div>

        {/* Mode label */}
        <div style={{ fontSize: 9, color: '#39FF1050', letterSpacing: '0.25em', marginBottom: 20 }}>
          {mode === 'login' ? '── ACCESSO_ACCOUNT ──' : '── NUOVO_ACCOUNT ──'}
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <label style={{ display: 'block', fontSize: 9, color: '#39FF1066', letterSpacing: '0.2em', marginBottom: 7, textTransform: 'uppercase' }}>
              EMAIL_ID
            </label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
              placeholder="user@domain.com"
              style={inputBase}
              onFocus={e => e.target.style.borderColor = '#39FF14'}
              onBlur={e => e.target.style.borderColor = '#39FF1440'}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 9, color: '#39FF1066', letterSpacing: '0.2em', marginBottom: 7, textTransform: 'uppercase' }}>
              PASSWORD_KEY
            </label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
              placeholder="••••••••"
              minLength={6}
              style={inputBase}
              onFocus={e => e.target.style.borderColor = '#39FF14'}
              onBlur={e => e.target.style.borderColor = '#39FF1440'}
            />
          </div>

          {error && (
            <div style={{
              padding: '9px 12px',
              background: '#FF220012', border: '1px solid #FF220040',
              color: '#FF6666', fontSize: 12, lineHeight: 1.5,
            }}>
              ⚠ {error}
            </div>
          )}

          {success && (
            <div style={{
              padding: '9px 12px',
              background: '#39FF1412', border: '1px solid #39FF1440',
              color: '#39FF14', fontSize: 12, lineHeight: 1.5,
            }}>
              ✓ {success}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{
              marginTop: 4, padding: '13px 0',
              background: loading ? '#1a3a0a' : '#39FF14',
              color: '#0D0015',
              fontWeight: 900, fontSize: 11,
              letterSpacing: '0.22em', fontFamily: "'Courier New', monospace",
              border: 'none', cursor: loading ? 'not-allowed' : 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
              transition: 'background 150ms',
            }}
          >
            {loading
              ? <><Loader2 size={13} className="animate-spin" /> AUTENTICAZIONE...</>
              : mode === 'login' ? 'ACCEDI_SYNC' : 'CREA_ACCOUNT'
            }
          </button>

          <button
            type="button"
            onClick={() => { setMode(m => m === 'login' ? 'signup' : 'login'); setError(null); setSuccess(null) }}
            style={{
              background: 'none', border: 'none', cursor: 'pointer',
              color: '#39FF1050', fontSize: 11, letterSpacing: '0.12em',
              textAlign: 'center', padding: '6px 0',
              fontFamily: "'Courier New', monospace",
              transition: 'color 150ms',
            }}
            onMouseEnter={e => e.currentTarget.style.color = '#39FF1099'}
            onMouseLeave={e => e.currentTarget.style.color = '#39FF1050'}
          >
            {mode === 'login' ? '// CREA_NUOVO_ACCOUNT' : '// HAI_GIA_UN_ACCOUNT'}
          </button>
        </form>

        <div style={{ marginTop: 40, fontSize: 9, color: '#39FF1025', letterSpacing: '0.12em', textAlign: 'center', lineHeight: 1.8 }}>
          GDS-02 · SOVEREIGN_BACKEND · api.egovoid.app
        </div>
      </div>
    </div>
  )
}
