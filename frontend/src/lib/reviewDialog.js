// Whether today's review is open, for the one popup the app shell draws.
//
// A store rather than a route or a hash: the review is something a reader
// does on top of whatever page they are on, so the header's due count, the
// dashboard and the certificate page all call openReview() and nobody is
// navigated anywhere. Kept apart from ReviewDialog.jsx so the callers stay
// in the eager bundle without pulling DailyFive (and its maths renderer) in.

let open = false
const listeners = new Set()

function emit() {
  for (const fn of listeners) fn(open)
}

export function openReview() {
  open = true
  emit()
}

export function closeReview() {
  open = false
  emit()
}

export function isReviewOpen() {
  return open
}

export function subscribeReview(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}
