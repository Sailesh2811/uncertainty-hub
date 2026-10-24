// The Compiler's last few runs, for this tab only.
//
// sessionStorage rather than the account: a run history is scratch, useful
// for "what did the version before this print", and closing the tab is the
// right moment for it to go. Each entry is trimmed so ten runs of a chatty
// program cannot fill the storage quota, and every read and write tolerates
// a storage that throws (private windows, blocked site data).

export const HISTORY_KEY = 'qcb-compiler-history'
export const HISTORY_MAX = 10
const CODE_CAP = 20_000
const OUTPUT_CAP = 4_000

function storage() {
  try {
    return globalThis.sessionStorage || null
  } catch {
    return null
  }
}

export function readHistory() {
  const s = storage()
  if (!s) return []
  try {
    const rows = JSON.parse(s.getItem(HISTORY_KEY) || '[]')
    return Array.isArray(rows) ? rows : []
  } catch {
    return []
  }
}

/**
 * Record a run, newest first. `outcome` is 'ok' | 'error' | 'stopped'.
 * Runs that never reached the server are not history and are not recorded.
 * Returns the new list.
 */
export function recordRun({ code, title, sdk, outcome, stdout = '', stderr = '', durationMs = null, at = Date.now() }) {
  const entry = {
    id: `${at.toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    at,
    title: String(title || '').slice(0, 120),
    sdk,
    outcome,
    durationMs,
    code: String(code || '').slice(0, CODE_CAP),
    stdout: String(stdout || '').slice(0, OUTPUT_CAP),
    stderr: String(stderr || '').slice(0, OUTPUT_CAP),
  }
  const next = [entry, ...readHistory()].slice(0, HISTORY_MAX)
  const s = storage()
  if (s) {
    try {
      s.setItem(HISTORY_KEY, JSON.stringify(next))
    } catch {
      // Over quota: keep the list in memory for this render, drop it on reload.
    }
  }
  return next
}

export function clearHistory() {
  const s = storage()
  if (!s) return
  try {
    s.removeItem(HISTORY_KEY)
  } catch {
    // Nothing to clear when storage is blocked.
  }
}
