// Where a reader is in each Q-Path chapter: the step they reached and whether
// they finished. Kept in this browser only for now, so every read and write is
// wrapped: a private window or blocked storage must not break the chapter, it
// only means the reader starts from step one next time.
//
// Moving this to the server is a follow-up (a table and a route), and nothing
// here grants anything: a chapter is not a lesson and opens no certificate.

const KEY = 'qcb-qpath-chapters'

function readAll() {
  try {
    const raw = window.localStorage.getItem(KEY)
    const parsed = raw ? JSON.parse(raw) : {}
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

function writeAll(all) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(all))
  } catch {
    // Storage refused: progress just is not remembered.
  }
}

/** { step, done } for one chapter, with step 0 and not done as the default. */
export function chapterProgress(id) {
  const entry = readAll()[id]
  return {
    step: Number.isInteger(entry?.step) && entry.step >= 0 ? entry.step : 0,
    done: entry?.done === true,
  }
}

export function saveStep(id, step) {
  const all = readAll()
  all[id] = { ...all[id], step }
  writeAll(all)
}

export function markDone(id) {
  const all = readAll()
  all[id] = { step: 0, done: true }
  writeAll(all)
}
