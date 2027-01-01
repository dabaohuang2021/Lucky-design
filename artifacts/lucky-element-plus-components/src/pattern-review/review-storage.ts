import { requirementItems } from './requirements'

export const reviewPriorityStorageKey = 'lucky-review-priorities-v2'
export const reviewStatusStorageKey = 'lucky-review-statuses-v2'

const params = new URLSearchParams(location.search)
const sharedId = params.get('review')
export const sharedReview = sharedId === 'list' || requirementItems.some(item => item.id === sharedId)
export const sharedRequirement = requirementItems.find(item => item.id === sharedId)?.id
const snapshot = new Map<string, string>()
const settings = sharedReview ? params.get('settings') : null
if (settings) {
  const priorities: Record<string, string> = {}
  const statuses: Record<string, string> = {}
  for (const entry of settings.split(',')) {
    const [id, priority, status] = entry.split(':')
    if (!id || !requirementItems.some(item => item.id === id)) continue
    if (priority) priorities[id] = priority
    if (status) statuses[id] = status
  }
  snapshot.set(reviewPriorityStorageKey, JSON.stringify(priorities))
  snapshot.set(reviewStatusStorageKey, JSON.stringify(statuses))
}

// Import previous tab-session settings once, without overwriting persistent choices.
export function readReviewStorage(key: string): string | null {
  if (settings) return snapshot.get(key) ?? null
  try {
    const saved = localStorage.getItem(key)
    if (saved !== null) return saved
    const previous = sessionStorage.getItem(key)
    if (previous !== null) {
      localStorage.setItem(key, previous)
      sessionStorage.removeItem(key)
    }
    return previous
  } catch {
    try { return sessionStorage.getItem(key) } catch { return null }
  }
}

export function writeReviewStorage(key: string, value: string): void {
  if (settings) {
    snapshot.set(key, value)
    return
  }
  try { localStorage.setItem(key, value) } catch { /* Keep the change in memory if storage is unavailable. */ }
}
