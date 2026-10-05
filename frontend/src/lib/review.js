// The Daily Five: today's due review questions and the answer round trip.
//
// Same policy as savedCode.js, not progress.js: nothing is swallowed. A review
// panel that quietly showed no questions would look like "nothing due today".
import axios from 'axios'
import { authHeaders } from './auth.js'

export async function getDailyReview() {
  const res = await axios.get('/api/review/today', { headers: await authHeaders() })
  return res.data
}

export async function answerReview(lessonId, qIndex, option) {
  const res = await axios.post('/api/review/answer', {
    lesson_id: lessonId,
    q_index: qIndex,
    option,
  }, { headers: await authHeaders() })
  return res.data
}

/** "tomorrow" or "in 3 days", for a due date; null when there is none. */
export function whenDue(iso) {
  if (!iso) return null
  const days = Math.max(1, Math.ceil((new Date(iso) - Date.now()) / 86400000))
  return days === 1 ? 'tomorrow' : `in ${days} days`
}
