// The lesson tutor client. `askTutor` streams: the server sends plain text
// chunks and this calls `onChunk` with each. axios cannot read a body as it
// arrives, so this one helper uses fetch. Errors are thrown with the server's
// own sentence (the savedCode.js policy): a tutor that silently said nothing
// would look like it had no answer.
import axios from 'axios'
import { authHeaders } from './auth.js'

// Whether the tutor exists is server configuration, fixed for the life of a
// deploy, so it is asked once per page load and shared by every mount of
// the dock. A failed ask is not remembered.
let enabledPromise = null

/** { enabled, anon }: anon is true only on a dev server that lets a signed-out browser talk. */
export function tutorEnabled() {
  if (!enabledPromise) {
    enabledPromise = axios.get('/api/tutor/status')
      .then((res) => ({ enabled: Boolean(res.data?.enabled), anon: Boolean(res.data?.anon) }))
      .catch(() => {
        enabledPromise = null
        return { enabled: false, anon: false }
      })
  }
  return enabledPromise
}

export async function askTutor({ lessonId, pageText, messages }, onChunk, signal) {
  const res = await fetch('/api/tutor', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(await authHeaders()) },
    body: JSON.stringify({ lesson_id: lessonId, page_text: pageText, messages }),
    signal,
  })
  if (!res.ok) {
    let detail = `The tutor could not answer (${res.status}).`
    try { detail = (await res.json()).detail || detail } catch { /* keep the fallback */ }
    throw new Error(detail)
  }
  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let full = ''
  for (;;) {
    const { value, done } = await reader.read()
    if (done) break
    const text = decoder.decode(value, { stream: true })
    full += text
    onChunk(text, full)
  }
  return full
}

/** The visible lesson text, for the tutor to anchor to. Capped client-side too. */
export function currentPageText(limit = 12000) {
  if (typeof document === 'undefined') return ''
  const root = document.querySelector('.app-shell-content-inner') || document.body
  return (root.innerText || '').replace(/\n{3,}/g, '\n\n').slice(0, limit)
}

export const SITE_STARTERS = [
  'What should I learn next?',
  'How do contests and credits work?',
  'Where can I run a circuit on a real quantum computer?',
]

export const STARTERS = [
  'I do not follow this page. Where should I start?',
  'Give me one hint for the knowledge check, not the answer.',
  'Quiz me on what this page just explained.',
]
