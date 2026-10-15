// How many live notebook notes this account may hold (migration 0017): 5 on
// the free plan, 10 with Pro, plus one per note bought with credits. The
// number comes from /api/entitlements (lib/entitlements.js sets it here);
// null means no limit is known, which is the case with billing off.
//
// The database trigger enforce_note_allowance() is the authority: a note past
// the limit is refused at sync. This is what stops the note being made in the
// first place, so the reader gets an unlock card rather than a note that will
// never leave the browser.

export const NOTE_LIMIT_EVENT = 'qcb:note-limit'

let allowance = null

export function setNoteAllowance(n) {
  allowance = typeof n === 'number' ? n : null
}

export function getNoteAllowance() {
  return allowance
}

/** True when `live` notes already fill the allowance. */
export function atNoteLimit(live) {
  return allowance !== null && live >= allowance
}

/** Tell whoever draws the unlock card (NoteLimitDialog in Layout). */
export function announceNoteLimit() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(NOTE_LIMIT_EVENT, { detail: { allowance } }))
  }
}
