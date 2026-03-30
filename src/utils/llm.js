// ── Cache layer ───────────────────────────────────────────────────────────────
const CACHE_PREFIX = 'cristal_cache_'

function cacheGet(key) {
  try {
    const raw = localStorage.getItem(CACHE_PREFIX + key)
    return raw ? JSON.parse(raw) : null
  } catch { return null }
}

function cacheSet(key, value) {
  try { localStorage.setItem(CACHE_PREFIX + key, JSON.stringify(value)) } catch {}
}

export function cacheClear(key) {
  localStorage.removeItem(CACHE_PREFIX + key)
}

// ── Global history log ────────────────────────────────────────────────────────
const HISTORY_KEY = 'cristal_global_history'
const HISTORY_MAX = 500

export function appendToGlobalHistory({ nodeId, palaceId, palaceName, conceptName, summary }) {
  try {
    const history = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]')
    const entry = {
      id: crypto.randomUUID(),
      nodeId, palaceId, palaceName, conceptName,
      summary: (summary || '').substring(0, 120),
      timestamp: new Date().toISOString(),
    }
    localStorage.setItem(HISTORY_KEY, JSON.stringify([entry, ...history].slice(0, HISTORY_MAX)))
  } catch {}
}

export function getGlobalHistory() {
  try { return JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]') } catch { return [] }
}

export function clearGlobalHistory() {
  localStorage.removeItem(HISTORY_KEY)
}

// ── Settings ──────────────────────────────────────────────────────────────────
const SETTINGS_KEY = 'cristalmap_settings'

export const PROVIDER_DEFAULTS = {
  groq: {
    endpoint: 'https://api.groq.com/openai/v1/chat/completions',
    model: 'llama-3.3-70b-versatile',
  },
  openrouter: {
    endpoint: 'https://openrouter.ai/api/v1/chat/completions',
    model: 'meta-llama/llama-3.3-70b-instruct',
  },
  fireworks: {
    endpoint: 'https://api.fireworks.ai/inference/v1/chat/completions',
    model: 'accounts/fireworks/models/llama-v3p3-70b-instruct',
  },
}

// ── Env-var API keys (injected at build time by Vite) ─────────────────────────
const ENV_KEYS = {
  groq:       import.meta.env.VITE_GROQ_API_KEY || '',
  openrouter: import.meta.env.VITE_OPENROUTER_API_KEY || '',
  fireworks:  import.meta.env.VITE_FIREWORKS_API_KEY || '',
}

// Returns { provider, apiKey, model } resolving env vars first, then localStorage
function resolveConfig() {
  // 1. If Groq env key present, use Groq directly (zero-config)
  if (ENV_KEYS.groq) {
    const stored = getSettings()
    const provider = stored.provider || 'groq'
    const envKey = ENV_KEYS[provider]
    const apiKey = envKey || stored.apiKey || ''
    const model = stored.model || PROVIDER_DEFAULTS[provider]?.model || PROVIDER_DEFAULTS.groq.model
    return { provider, apiKey, model }
  }
  // 2. Fallback: read everything from localStorage
  return getSettings()
}

export function getSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY)
    return raw ? JSON.parse(raw) : { provider: 'groq', apiKey: '', model: PROVIDER_DEFAULTS.groq.model }
  } catch {
    return { provider: 'groq', apiKey: '', model: PROVIDER_DEFAULTS.groq.model }
  }
}

export function saveSettings(settings) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
}

// Returns true if at least one env key or a localStorage key is present
export function hasApiKey() {
  if (Object.values(ENV_KEYS).some(k => k)) return true
  const s = getSettings()
  return Boolean(s.apiKey?.trim())
}

// ── Core LLM call ─────────────────────────────────────────────────────────────
export async function callLLM({ systemPrompt, userMessage, maxTokens = 2000 }) {
  const { provider, apiKey, model } = resolveConfig()

  if (!apiKey || !apiKey.trim()) {
    throw new Error('API key mancante — configurala nelle impostazioni (icona ⚙ in basso a sinistra)')
  }

  const providerCfg = PROVIDER_DEFAULTS[provider] || PROVIDER_DEFAULTS.groq
  const usedModel = model || providerCfg.model

  const messages = []
  if (systemPrompt) messages.push({ role: 'system', content: systemPrompt })
  messages.push({ role: 'user', content: userMessage })

  const res = await fetch(providerCfg.endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey.trim()}`,
    },
    body: JSON.stringify({ model: usedModel, messages, max_tokens: maxTokens, temperature: 0.7 }),
  })

  if (!res.ok) {
    const err = await res.text().catch(() => res.statusText)
    if (res.status === 401) throw new Error('API key non valida o scaduta. Controlla le impostazioni.')
    if (res.status === 429) throw new Error('Limite richieste raggiunto. Aspetta qualche secondo e riprova.')
    throw new Error(`Errore ${res.status}: ${err.substring(0, 200)}`)
  }

  const data = await res.json()
  return data.choices?.[0]?.message?.content || ''
}

export async function callLLMWithHistory({ systemPrompt, messages, maxTokens = 1000 }) {
  const { provider, apiKey, model } = resolveConfig()

  if (!apiKey || !apiKey.trim()) {
    throw new Error('API key mancante — configurala nelle impostazioni (icona ⚙ in basso a sinistra)')
  }

  const providerCfg = PROVIDER_DEFAULTS[provider] || PROVIDER_DEFAULTS.groq
  const usedModel = model || providerCfg.model

  const apiMessages = []
  if (systemPrompt) apiMessages.push({ role: 'system', content: systemPrompt })
  for (const m of messages) {
    apiMessages.push({ role: m.role || 'user', content: m.content })
  }

  const res = await fetch(providerCfg.endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey.trim()}`,
    },
    body: JSON.stringify({ model: usedModel, messages: apiMessages, max_tokens: maxTokens, temperature: 0.7 }),
  })

  if (!res.ok) {
    const err = await res.text().catch(() => res.statusText)
    if (res.status === 401) throw new Error('API key non valida o scaduta. Controlla le impostazioni.')
    if (res.status === 429) throw new Error('Limite richieste raggiunto. Aspetta qualche secondo e riprova.')
    throw new Error(`Errore ${res.status}: ${err.substring(0, 200)}`)
  }

  const data = await res.json()
  return data.choices?.[0]?.message?.content || ''
}

// ── JSON parsing helper ───────────────────────────────────────────────────────
export function safeParseJSON(text) {
  let clean = text.replace(/```(?:json)?\n?/g, '').trim()
  const start = clean.indexOf('{')
  const end = clean.lastIndexOf('}')
  if (start === -1 || end === -1) return null
  const slice = clean.substring(start, end + 1)
  try { return JSON.parse(slice) } catch {}
  for (const suffix of ['}}', '}]}', ']}', '}']) {
    try { return JSON.parse(slice + suffix) } catch {}
  }
  return null
}

// ─── DOMAIN FUNCTIONS ─────────────────────────────────────────────────────────

const PALACE_SYSTEM = `Sei un maestro del metodo dei loci. Rispondi SOLO con JSON valido, zero testo extra, zero markdown, zero backtick.
Schema esatto:
{"palace_name":"string","topic":"string","environment":"string","nodes":[{"id":"n1","concept":"string","definition":"string","location":"string","anchor":"string","story":"storia bizzarra MAX 3 frasi sensoriali","senses":["visivo"],"connections":["id_nodo_collegato_semanticamente"],"strength":0,"graphX":0,"graphY":0,"sessions":0,"last_tested":null,"next_review":null,"semanticConnections":[]}]}
Story: bizzarra, esagerata, sensoriale. Connections: OBBLIGATORIO — collega ogni nodo ad almeno 1-2 altri nodi correlati usando i loro id (es. n1 collega a n2 e n3). Crea una rete semantica reale, non lasciare mai connections vuoto.`

async function generatePalaceBatch(topic, place, anchors, batchCount, startIndex) {
  const text = await callLLM({
    systemPrompt: PALACE_SYSTEM,
    userMessage: `Argomento: ${topic}\nLuogo familiare: ${place}\nCose care / ancore: ${anchors}\nGenera esattamente ${batchCount} nodi numerati da n${startIndex + 1} a n${startIndex + batchCount}.`,
    maxTokens: 3000,
  })
  const result = safeParseJSON(text)
  if (!result || !Array.isArray(result.nodes)) {
    throw new Error('Generazione incompleta — riprova con meno concetti')
  }
  return result
}

export async function generatePalace(topic, place, anchors, count) {
  if (count <= 10) {
    return generatePalaceBatch(topic, place, anchors, count, 0)
  }
  const half1 = Math.ceil(count / 2)
  const half2 = count - half1
  const [batch1, batch2] = await Promise.all([
    generatePalaceBatch(topic, place, anchors, half1, 0),
    generatePalaceBatch(topic, place, anchors, half2, half1),
  ])
  return {
    palace_name: batch1.palace_name,
    topic: batch1.topic,
    environment: batch1.environment,
    nodes: [...batch1.nodes, ...batch2.nodes],
  }
}

export async function guidedChat(messages) {
  return callLLMWithHistory({
    systemPrompt: 'Sei un assistente che aiuta a costruire palazzi mentali passo per passo. Guida l\'utente a creare storie mnemoniche vivide e bizzarre. In italiano. Max 4 righe. Fai una domanda alla volta.',
    messages,
    maxTokens: 400,
  })
}

export async function evaluateAnswer(concept, story, userAnswer) {
  const text = await callLLM({
    systemPrompt: 'Valuta quanto l\'utente ha ricordato la storia mnemonica. Rispondi SOLO JSON: {"score":<1-10>,"feedback":"max 2 frasi incoraggianti","remembered":["cosa ricordato"],"missed":["cosa dimenticato"]}',
    userMessage: `Concetto: ${concept}\nStoria originale: ${story}\nRisposta utente: ${userAnswer}`,
    maxTokens: 400,
  })
  const result = safeParseJSON(text)
  if (!result) throw new Error('Valutazione non valida. Riprova.')
  return result
}

export async function sherlockChat(messages, node, hintLevel = 0) {
  const location = node.location || 'palazzo mentale'
  const anchor = node.anchor || ''
  const senses = (node.senses || ['visivo']).join(', ')
  const hintInstructions = hintLevel === 0
    ? `Fase ESPLORAZIONE: descrivi il luogo con dettagli sensoriali (${senses}). Chiedi cosa l'utente nota. NON menzionare ancora o storia.`
    : hintLevel === 1
    ? `Fase ANCORA: fai riferimento all'oggetto peculiare${anchor ? ` ("${anchor}")` : ''} senza nominarlo esplicitamente.`
    : `Fase INDIZIO DIRETTO: la storia è: "${node.story || ''}". Descrivine un elemento visivo bizzarro senza nominare il concetto.`

  return callLLMWithHistory({
    systemPrompt: `Sei Sherlock Holmes che conduce un'indagine mnemonica nel palazzo mentale dell'utente.
CONCETTO NASCOSTO (NON rivelare mai): "${node.concept}"
LUOGO: ${location} | ANCORA: ${anchor} | SENSI: ${senses}
STORIA (non citare verbatim): ${node.story || ''}
ISTRUZIONI FASE: ${hintInstructions}
REGOLE: Non dire MAI "${node.concept}". Max 3 frasi per messaggio. Quando l'utente trova il concetto scrivi ESATTAMENTE: "Elementare! [TROVATO]". Rispondi SEMPRE in italiano.`,
    messages,
    maxTokens: 300,
  })
}

export async function regenerateStory(concept, definition, location, anchor) {
  return callLLM({
    systemPrompt: 'Sei un maestro del metodo dei loci. Genera una storia mnemonica bizzarra, sensoriale, MAX 3 frasi. Niente introduzioni, vai subito alla scena. Rispondi SOLO con la storia.',
    userMessage: `Concetto: ${concept}\nDefinizione: ${definition}\nLuogo: ${location}\nAncora: ${anchor}`,
    maxTokens: 180,
  })
}

export async function suggestConnections(nodes) {
  const nodeList = nodes.map(n => ({ id: n.id, concept: n.concept, definition: n.definition || '' }))
  const text = await callLLM({
    systemPrompt: 'Identifica connessioni semantiche non ovvie tra concetti. Rispondi SOLO JSON: {"connections":[{"from":"id","to":"id","label":"tipo","reason":"spiegazione breve in italiano"}]}. Massimo 5 connessioni genuinamente significative.',
    userMessage: `Concetti: ${JSON.stringify(nodeList)}`,
    maxTokens: 600,
  })
  const result = safeParseJSON(text)
  if (!result) throw new Error('Risposta non valida.')
  return result
}

export async function generateConceptCard(concept, definition, topic, nodeId = null, palaceId = null, palaceName = null, userNotes = '') {
  const cacheKey = nodeId ? `card_${nodeId}` : null
  if (cacheKey && !userNotes) {
    const cached = cacheGet(cacheKey)
    if (cached) return cached
  }

  const notesContext = userNotes?.trim() ? `\nNote personali: "${userNotes.trim()}"` : ''

  const text = await callLLM({
    systemPrompt: 'Sei un professore universitario esperto. Rispondi SOLO JSON: {"explanation":"spiegazione 3-5 frasi","analogy":"analogia visiva semplice","how_it_works":"meccanismo interno","examples":["es1","es2"],"common_mistakes":["errore frequente"],"questions":["domanda riflessione 1","domanda riflessione 2"]}',
    userMessage: `Argomento palazzo: ${topic}\nConcetto: ${concept}\nDefinizione: ${definition || 'non fornita'}${notesContext}`,
    maxTokens: 900,
  })

  const result = safeParseJSON(text)
  if (!result) throw new Error('Risposta non valida. Riprova.')

  if (cacheKey) cacheSet(cacheKey, result)
  appendToGlobalHistory({ nodeId, palaceId, palaceName: palaceName || topic, conceptName: concept, summary: result.explanation || '' })
  return result
}

export async function generateTaccuino(topic, nodes) {
  const text = await callLLM({
    systemPrompt: `Sei un professore universitario. Genera un taccuino di studio completo. Includi TUTTI i concetti. "overview" almeno 200 parole. "concepts" con definizione estesa + esempio per ognuno. "connections" almeno 150 parole. "glossary" con tutti i termini tecnici. Rispondi SOLO JSON: {"overview":"string","concepts":[{"term":"string","extended_definition":"string","example":"string"}],"connections":"string","glossary":[{"word":"string","definition":"string","example":"string"}]}`,
    userMessage: `Argomento: ${topic}\nConcetti:\n${nodes.map(n => `- ${n.concept}: ${n.definition || ''}`).join('\n')}`,
    maxTokens: 5000,
  })
  const result = safeParseJSON(text)
  if (!result) throw new Error('Risposta non valida. Riprova.')
  return result
}

export async function testConnection() {
  return callLLM({ userMessage: 'Rispondi solo con: OK', maxTokens: 10 })
}
