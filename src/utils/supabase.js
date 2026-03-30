import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || ''
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || ''

export const isConfigured = Boolean(
  SUPABASE_URL && SUPABASE_ANON_KEY &&
  !SUPABASE_URL.includes('YOUR_PROJECT')
)

export const supabase = isConfigured
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null

// ── Auth ──────────────────────────────────────────────────────────────────────

export async function getToken() {
  if (!supabase) return null
  const { data: { session } } = await supabase.auth.getSession()
  return session?.access_token ?? null
}

export async function signIn(email, password) {
  return supabase.auth.signInWithPassword({ email, password })
}

export async function signUp(email, password) {
  return supabase.auth.signUp({ email, password })
}

export async function signOut() {
  return supabase.auth.signOut()
}

// ── Data mapping ──────────────────────────────────────────────────────────────
// Aligned with actual DB schema (nodes has user_id, name, title; palaces has title)

function nodeToRow(node, palaceId, userId) {
  return {
    id: node.id,
    palace_id: palaceId,
    ...(userId ? { user_id: userId } : {}),
    name: node.concept || '',
    title: node.concept || '',
    concept: node.concept || '',
    definition: node.definition || '',
    location: node.location || '',
    anchor: node.anchor || '',
    story: node.story || '',
    senses: node.senses || [],
    connections: node.connections || [],
    semantic_connections: node.semanticConnections || [],
    strength: node.strength || 0,
    last_tested: node.last_tested || null,
    next_review: node.next_review || null,
    sessions: node.sessions || 0,
    graph_x: node.graphX ?? null,
    graph_y: node.graphY ?? null,
    card: node.card || null,
    user_notes: node.userNotes || '',
    updated_at: new Date().toISOString(),
  }
}

function rowToNode(row) {
  return {
    id: row.id,
    concept: row.concept || row.name || '',
    definition: row.definition || '',
    location: row.location || '',
    anchor: row.anchor || '',
    story: row.story || '',
    senses: Array.isArray(row.senses) ? row.senses : [],
    connections: Array.isArray(row.connections) ? row.connections : [],
    semanticConnections: Array.isArray(row.semantic_connections) ? row.semantic_connections : [],
    strength: row.strength || 0,
    last_tested: row.last_tested || null,
    next_review: row.next_review || null,
    sessions: row.sessions || 0,
    graphX: row.graph_x ?? null,
    graphY: row.graph_y ?? null,
    card: typeof row.card === 'string' ? JSON.parse(row.card) : (row.card || null),
    userNotes: row.user_notes || '',
  }
}

function palaceToRow(palace, userId) {
  return {
    id: palace.id,
    user_id: userId,
    name: palace.name || '',
    title: palace.name || '',
    topic: palace.topic || '',
    environment: palace.environment || '',
    parent_palace_id: palace.parentPalaceId || null,
    parent_node_id: palace.parentNodeId || null,
    created_at: palace.createdAt || new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }
}

function rowToPalace(row, nodes) {
  return {
    id: row.id,
    name: row.name || row.title || '',
    topic: row.topic || '',
    environment: row.environment || '',
    parentPalaceId: row.parent_palace_id || null,
    parentNodeId: row.parent_node_id || null,
    createdAt: row.created_at,
    nodes: (nodes || []).map(rowToNode),
  }
}

// ── CRUD ──────────────────────────────────────────────────────────────────────

export async function fetchUserPalaces() {
  const { data, error } = await supabase
    .from('palaces')
    .select('*, nodes(*)')
    .order('created_at', { ascending: true })

  if (error) throw error
  return (data || []).map(row => rowToPalace(row, row.nodes))
}

export async function upsertPalace(palace, userId) {
  const { error: palErr } = await supabase
    .from('palaces')
    .upsert(palaceToRow(palace, userId), { onConflict: 'id' })
  if (palErr) throw palErr

  if (palace.nodes?.length > 0) {
    const { error: nodesErr } = await supabase
      .from('nodes')
      .upsert(palace.nodes.map(n => nodeToRow(n, palace.id, userId)), { onConflict: 'id' })
    if (nodesErr) throw nodesErr
  }
}

export async function deletePalaceDB(palaceId) {
  const { error } = await supabase.from('palaces').delete().eq('id', palaceId)
  if (error) throw error
}

export async function upsertNodes(nodes, palaceId, userId) {
  if (!nodes?.length) return
  const { error } = await supabase
    .from('nodes')
    .upsert(nodes.map(n => nodeToRow(n, palaceId, userId)), { onConflict: 'id' })
  if (error) throw error
}

export async function deleteNodeDB(nodeId) {
  const { error } = await supabase.from('nodes').delete().eq('id', nodeId)
  if (error) throw error
}

// Auto-migrate localStorage data on first login
export async function migrateLegacyData(palaces, userId) {
  for (const palace of palaces) {
    await upsertPalace(palace, userId)
  }
}
