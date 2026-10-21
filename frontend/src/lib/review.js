// The Daily Five: today's due review items and the answer round trip.
//
// Same policy as savedCode.js, not progress.js: nothing is swallowed. A review
// panel that quietly showed no questions would look like "nothing due today".
//
// An item is a multiple choice question (`kind: 'mcq'`, answered with an
// option) or a drill (`circuit`, `numeric`, `order`, answered with a circuit,
// a number or a list of step ids). The server grades both.
import axios from 'axios'
import { authHeaders } from './auth.js'
import { emptyCircuit } from './quantum/circuitModel.js'

export async function getDailyReview() {
  const res = await axios.get('/api/review/today', { headers: await authHeaders() })
  return res.data
}

export async function answerReview(item, given) {
  const res = await axios.post('/api/review/answer', {
    lesson_id: item.lesson_id,
    q_index: item.q_index,
    ...(isDrill(item) ? { answer: given } : { option: given }),
  }, { headers: await authHeaders() })
  return res.data
}

/** Anything the server sends that is not multiple choice. A queue served
 *  before drills existed has no `kind`, and is all multiple choice. */
export function isDrill(item) {
  return Boolean(item?.kind) && item.kind !== 'mcq'
}

/** Whether a drill's current answer is worth sending. */
export function drillReady(item, answer) {
  switch (item.kind) {
    case 'circuit': return Boolean(answer?.gates?.length)
    case 'numeric': return answer != null && String(answer).trim() !== '' && Number.isFinite(Number(answer))
    case 'order': return Array.isArray(answer) && answer.length === item.steps.length
    default: return false
  }
}

/** The answer a drill starts from, so Check sends exactly what the reader sees. */
export function initialAnswer(item) {
  if (item.kind === 'circuit') return emptyCircuit(item.numQubits)
  if (item.kind === 'order') return item.steps.map(s => s.id)
  return ''
}

/** "tomorrow" or "in 3 days", for a due date; null when there is none. */
export function whenDue(iso) {
  if (!iso) return null
  const days = Math.max(1, Math.ceil((new Date(iso) - Date.now()) / 86400000))
  return days === 1 ? 'tomorrow' : `in ${days} days`
}
