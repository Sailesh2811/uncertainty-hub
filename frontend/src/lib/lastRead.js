// The chapter page a reader last had open, per lesson, so the overview can say
// "resume at page 2 of 5" and Learn can open each lesson where it was left
// rather than at its top. Per device and per browser on purpose: it is a
// convenience, like a bookmark left in a book, and nothing that counts
// (completion, review, the certificate) reads it. Every access is guarded
// because storage can be missing (private window, blocked site data), and
// then resume simply opens the lesson at its top.
//
// The old single-slot record ({ lessonId, pageIndex, at }) under the same key
// is still read, as a one-entry map, so a reader's bookmark survives the
// change.
const KEY = 'qcb.lastRead'
const KEEP = 50

function readAll() {
  try {
    const raw = localStorage.getItem(KEY)
    const v = raw ? JSON.parse(raw) : null
    if (!v || typeof v !== 'object') return {}
    if (typeof v.lessonId === 'string') return { [v.lessonId]: { pageIndex: v.pageIndex, at: v.at ?? 0 } }
    return v.lessons && typeof v.lessons === 'object' ? v.lessons : {}
  } catch {
    return {}
  }
}

const valid = (entry) => entry && Number.isInteger(entry.pageIndex) && entry.pageIndex >= 0

export function recordLastRead(lessonId, pageIndex = 0) {
  if (!lessonId) return
  try {
    const lessons = { ...readAll(), [lessonId]: { pageIndex, at: Date.now() } }
    const kept = Object.entries(lessons)
      .filter(([, e]) => valid(e))
      .sort((a, b) => (b[1].at ?? 0) - (a[1].at ?? 0))
      .slice(0, KEEP)
    localStorage.setItem(KEY, JSON.stringify({ lessons: Object.fromEntries(kept) }))
  } catch { /* storage unavailable: resume falls back to the lesson's top */ }
}

/** The most recently read lesson, as { lessonId, pageIndex, at }, or null. */
export function getLastRead() {
  let best = null
  for (const [lessonId, e] of Object.entries(readAll())) {
    if (valid(e) && (!best || (e.at ?? 0) > best.at)) best = { lessonId, pageIndex: e.pageIndex, at: e.at ?? 0 }
  }
  return best
}

/** Where one lesson was left, as { pageIndex, at }, or null. */
export function getLessonPosition(lessonId) {
  const e = readAll()[lessonId]
  return valid(e) ? { pageIndex: e.pageIndex, at: e.at ?? 0 } : null
}
