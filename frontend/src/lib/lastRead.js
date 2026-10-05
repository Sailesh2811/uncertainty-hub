// The last chapter page a reader had open, so the overview can say "resume at
// page 2 of 5" rather than "open the lesson". Per device and per browser on
// purpose: it is a convenience, like a bookmark left in a book, and nothing
// that counts (completion, review, the certificate) reads it. Every access is
// guarded because storage can be missing (private window, blocked site data),
// and then resume simply opens the lesson at its top.
const KEY = 'qcb.lastRead'

export function recordLastRead(lessonId, pageIndex = 0) {
  if (!lessonId) return
  try {
    localStorage.setItem(KEY, JSON.stringify({ lessonId, pageIndex, at: Date.now() }))
  } catch { /* storage unavailable: resume falls back to the lesson's top */ }
}

/** { lessonId, pageIndex, at } or null. */
export function getLastRead() {
  try {
    const raw = localStorage.getItem(KEY)
    const v = raw ? JSON.parse(raw) : null
    return v && typeof v.lessonId === 'string' && Number.isInteger(v.pageIndex) ? v : null
  } catch {
    return null
  }
}
