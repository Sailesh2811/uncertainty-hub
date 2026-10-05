// How many Daily Five questions are due, for the one number in the top bar.
//
// A tiny store rather than a second fetch per component: the header asks once
// per signed-in session, and the review panel pushes the new count as it is
// answered, so the bar and the bill never disagree about the same number.
// A failed read leaves the count unknown (null), which the header renders as
// nothing. It must never render as "0 due", which would be a claim.
import { getDailyReview } from './review.js'

let count = null
let inflight = null
const listeners = new Set()

function emit() {
  for (const fn of listeners) fn(count)
}

export function setDueCount(n) {
  count = Number.isFinite(n) ? Math.max(0, n) : null
  emit()
}

export function getDueCount() {
  return count
}

/** Load the count once; later calls reuse it unless `force`. */
export function loadDueCount({ force = false } = {}) {
  if (inflight && !force) return inflight
  if (count !== null && !force) return Promise.resolve(count)
  inflight = getDailyReview()
    .then((q) => { setDueCount(q?.questions?.length ?? 0); return count })
    .catch(() => { setDueCount(null); return null })
    .finally(() => { inflight = null })
  return inflight
}

export function subscribeDueCount(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

/** Forget the count, on sign-out. */
export function resetDueCount() {
  count = null
  emit()
}
