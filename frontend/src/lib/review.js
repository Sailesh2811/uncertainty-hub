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
