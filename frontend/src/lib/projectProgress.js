/**
 * One project's working state: the reader's code buffers and finished steps.
 *
 * The API (`/api/projects/:slug/progress`, backend routes/projects.py) and its
 * table existed with no writer, so /projects drew "In progress" and
 * "Complete" from rows nothing ever wrote, and closing the tab lost every
 * buffer. The workspace now keeps both.
 *
 *  - Code buffers and finished steps go to localStorage on every change. That
 *    is what survives a reload, a closed tab or a crash, and it costs no
 *    request per keystroke. Every access is wrapped: storage can be full,
 *    blocked or absent, and the writers return false so the page can say the
 *    work is not being kept.
 *  - Finished steps and completion also go to the account. Saving rejects
 *    with the reason, the savedCode.js policy, so the page can say "not saved
 *    to your account" rather than let a failed save pass for a recorded one.
 *
 * Step ids are `guide-<i>` for a brief step the reader marked done and
 * `code-<i>` for a code-track step whose validator passed.
 */
import axios from 'axios'
import { authHeaders } from './auth.js'

const codeKey = (slug) => `qcb:project-code:${slug}`
const stepsKey = (slug) => `qcb:project-steps:${slug}`

function read(key) {
  try {
    return JSON.parse(localStorage.getItem(key))
  } catch {
    return null
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

/** The saved code buffers for a project's code track, or null. */
export function readCodes(slug, stepCount) {
  const raw = read(codeKey(slug))
  if (!Array.isArray(raw) || raw.length !== stepCount) return null
  return raw.map((c) => (typeof c === 'string' ? c : null))
}

/** Store the buffers. Returns false when this browser would not keep them. */
export function writeCodes(slug, codes) {
  return write(codeKey(slug), codes)
}

/** Step ids saved in this browser. */
export function readLocalSteps(slug) {
  const raw = read(stepsKey(slug))
  return Array.isArray(raw) ? raw.filter((s) => typeof s === 'string') : []
}

export function writeLocalSteps(slug, ids) {
  return write(stepsKey(slug), ids)
}

/** The account's row for this project, or null when there is none yet. */
export async function loadProjectProgress(slug) {
  const res = await axios.get(`/api/projects/${encodeURIComponent(slug)}/progress`, {
    headers: await authHeaders(),
  })
  return res.data?.progress ?? null
}

/** Save finished steps (and completion, when given). Rejects on failure. */
export async function saveProjectProgress(slug, { completedSteps, completed } = {}) {
  const body = {}
  if (completedSteps) body.completed_steps = completedSteps
  if (completed !== undefined) body.completed = completed
  const res = await axios.put(`/api/projects/${encodeURIComponent(slug)}/progress`, body, {
    headers: await authHeaders(),
  })
  return res.data?.progress ?? null
}

/** Step ids as the API stores them, from the guide map and the passed list. */
export function stepIds(guideDone, codePassed) {
  const ids = []
  Object.keys(guideDone)
    .map(Number)
    .sort((a, b) => a - b)
    .forEach((i) => { if (guideDone[i]) ids.push(`guide-${i}`) })
  codePassed.forEach((p, i) => { if (p) ids.push(`code-${i}`) })
  return ids
}

/** The inverse of stepIds: `{ guide: {i: true}, code: Set<i> }`. */
export function parseStepIds(ids = []) {
  const guide = {}
  const code = new Set()
  for (const id of ids) {
    const m = /^(guide|code)-(\d+)$/.exec(id)
    if (!m) continue
    if (m[1] === 'guide') guide[Number(m[2])] = true
    else code.add(Number(m[2]))
  }
  return { guide, code }
}

/**
 * Which guide steps the reader's own work has finished.
 *
 * Nobody ticks a step by hand: a step is done when the thing it asks for has
 * happened. The brief does not say which code check or lab stage belongs to
 * which step, so the two tracks are spread evenly over their steps: with m
 * code steps in the guide, the j-th is done once j of m of the code track has
 * passed, and the same for lab steps against the lab's own stage rail. A
 * reading step (no workbench) is done once the next hands-on step after it
 * is, since the reader has plainly moved past it; one at the very end is done
 * when everything hands-on is.
 *
 * `codeFraction` and `labFraction` are 0 to 1. With no lab (`hasLab` false) a
 * lab step counts as reading.
 *
 * A brief that has been gone through says exactly what finishes a step, and
 * that wins over the even spread: `"done": "code:3"` is the third code check
 * passing (`codePassed`), `"done": "lab:fault-run"` is a milestone the bench
 * reported (`labTasks`, components/projects/labTasks.js).
 */
export function autoDoneSteps(steps, {
  codeFraction = 0, labFraction = 0, hasLab = true, codePassed = [], labTasks = new Set(),
} = {}) {
  const exact = steps.map((s) => /^(code|lab):(.+)$/.exec(s.done || ''))
  const kind = steps.map((s) => (
    s.workbench === 'code' ? 'code' : s.workbench === 'lab' && hasLab ? 'lab' : 'read'
  ))
  const done = steps.map(() => false)
  for (const [k, fraction] of [['code', codeFraction], ['lab', labFraction]]) {
    const at = kind.flatMap((x, i) => (x === k && !exact[i] ? [i] : []))
    at.forEach((i, j) => { done[i] = fraction + 1e-9 >= (j + 1) / at.length })
  }
  exact.forEach((m, i) => {
    if (!m) return
    done[i] = m[1] === 'code' ? Boolean(codePassed[Number(m[2]) - 1]) : labTasks.has(m[2])
    if (kind[i] === 'read') kind[i] = m[1]
  })
  const handsOn = kind.flatMap((x, i) => (x === 'read' ? [] : [i]))
  if (!handsOn.length) return done
  kind.forEach((x, i) => {
    if (x !== 'read') return
    const next = handsOn.find((h) => h > i)
    done[i] = next === undefined ? handsOn.every((h) => done[h]) : done[next]
  })
  return done
}
