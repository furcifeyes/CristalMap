export function getNextReview(strength) {
  const days = strength <= 3 ? 1 : strength <= 6 ? 3 : strength <= 9 ? 7 : 30
  const d = new Date()
  d.setDate(d.getDate() + days)
  return d.toISOString()
}

export function isNodeDue(node) {
  if (!node.next_review) return false
  return new Date(node.next_review) <= new Date()
}

export function reviewDueCount(palace) {
  if (!palace?.nodes) return 0
  return palace.nodes.filter(isNodeDue).length
}
