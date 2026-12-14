// Import previous tab-session settings once, without overwriting persistent choices.
export function readReviewStorage(key: string): string | null {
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
  try { localStorage.setItem(key, value) } catch { /* Keep the change in memory if storage is unavailable. */ }
}
