// Opening a 3D hardware lab from the SPA.
//
// The labs are served by the API, not the static host, and only to a browser
// holding a pass for that lab: a short-lived HttpOnly cookie that
// POST /api/labs/<key>/session sets after checking the caller's entitlements
// (backend/app/routes/labs.py). So every way into a lab goes through
// LabHandoff at /labs/<key>, which asks for the pass and then loads the lab
// with a full page navigation.
//
// The API sends a reader with no pass back to /labs/<key>. If the cookie was
// not kept (cookies blocked), that would loop, so a hop is recorded in
// sessionStorage and LabHandoff stops instead of asking again within
// HOP_WINDOW_MS.
//
// Under `vite` dev the labs are served from source at lab.path, ungated, so
// no pass is asked for; VITE_LABS_FROM_API=1 exercises the real path against
// a local API after `npm run build:labs`.
import axios from 'axios'
import { authHeaders } from './auth.js'

const HOP_KEY = 'qcb-lab-hop'
const HOP_WINDOW_MS = 15_000

export const LABS_FROM_API = !import.meta.env.DEV || import.meta.env.VITE_LABS_FROM_API === '1'

/** True if this tab was sent to `key`'s lab a moment ago and came back. */
export function justHopped(key) {
  try {
    const raw = window.sessionStorage.getItem(HOP_KEY)
    if (!raw) return false
    const [hopKey, at] = raw.split(':')
    return hopKey === key && Date.now() - Number(at) < HOP_WINDOW_MS
  } catch {
    return false
  }
}

function markHop(key) {
  try {
    window.sessionStorage.setItem(HOP_KEY, `${key}:${Date.now()}`)
  } catch {
    // Storage blocked: a returning reader sees the lab again or the API's
    // redirect, and the next hop asks for a pass once more.
  }
}

export function forgetHop() {
  try {
    window.sessionStorage.removeItem(HOP_KEY)
  } catch {
    // Nothing to forget.
  }
}

/**
 * Ask for the lab's pass and resolve to the URL to load. Rejects with the
 * API's error (a 402 carries the unlock card's detail) and does not navigate.
 */
export async function labUrl(lab) {
  if (!LABS_FROM_API) return lab.path
  const res = await axios.post(`/api/labs/${lab.key}/session`, null, { headers: await authHeaders() })
  return res.data.url
}

/**
 * The part of a link's fragment the lab understands: its own hash route,
 * `#/<stage>/<part>?view=...` (systems/deeplink.ts in each lab). Anything else,
 * such as an in-page anchor, is dropped rather than handed to the lab.
 */
export function labRoute(hash) {
  if (typeof hash !== 'string' || !hash.startsWith('#/') || hash.length > 300) return ''
  return hash
}

/** Load the lab in this tab, recording the hop first. */
export function enterLab(key, url) {
  markHop(key)
  window.location.assign(url)
}
