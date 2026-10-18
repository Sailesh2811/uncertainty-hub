/**
 * @vitest-environment jsdom
 *
 * Lesson progress — the deliberate opposite of savedCode.js.
 *
 * Here a failure must NOT reject: the lesson page keeps working offline off
 * localStorage, and a thrown error would blank the page over a sync problem.
 * But "does not throw" and "silently does nothing" look identical from the
 * outside, which is how a broken sync reaches production, so every fallback
 * also has to warn. Both halves are pinned below.
 *
 * The other contract under test is who decides a lesson is complete. The
 * server does. `submitQuizDB` relays the answer rather than recomputing it —
 * a client that graded itself would disagree with the dashboard the moment
 * the pass mark changed on one side only.
 */

import axios from 'axios'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('axios', () => ({
  default: { get: vi.fn(), post: vi.fn() },
}))
vi.mock('./auth.js', () => ({
  authHeaders: vi.fn(async () => ({ Authorization: 'Bearer test-token' })),
}))

const {
  PASS_MARK,
  getCompletedLessons,
  getCompletionsDB,
  getLocalCompletions,
  getProgressDB,
  getQuizScoresDB,
  markCompletedLocal,
  markLessonExplored,
  submitQuizDB,
} = await import('./progress.js')

let warnSpy

beforeEach(() => {
  vi.clearAllMocks()
  localStorage.clear()
  warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
})

afterEach(() => {
  warnSpy.mockRestore()
})

describe('the local fallback', () => {
  it('records a completion and reads it back', () => {
    markCompletedLocal('qubits_states', 'quiz')
    expect(getCompletedLessons()).toEqual(new Set(['qubits_states']))
  })

  it('keeps the source, so a local record describes the completion the same way', () => {
    markCompletedLocal('quantum_machine_learning', 'explored')
    const [row] = getLocalCompletions()

    expect(row.lesson_id).toBe('quantum_machine_learning')
    expect(row.source).toBe('explored')
    expect(Date.parse(row.completed_at)).not.toBeNaN()
  })

  it('ignores a missing lesson id instead of storing an empty key', () => {
    markCompletedLocal(undefined)
    markCompletedLocal('')
    expect(getCompletedLessons().size).toBe(0)
  })

  it('does not overwrite the original timestamp on a repeat completion', () => {
    markCompletedLocal('qubits_states')
    const first = JSON.parse(localStorage.getItem('qlearn-progress')).qubits_states.completedAt

    markCompletedLocal('qubits_states')
    const second = JSON.parse(localStorage.getItem('qlearn-progress')).qubits_states.completedAt

    expect(second).toBe(first)
  })

  it('treats corrupt storage as "no progress" rather than crashing the page', () => {
    localStorage.setItem('qlearn-progress', '{not json')

    expect(getCompletedLessons()).toEqual(new Set())
    expect(warnSpy).toHaveBeenCalled()
  })

  it('warns instead of throwing when storage rejects a write', () => {
    // Private browsing and quota limits both surface as a throw from setItem.
    const setItem = vi.spyOn(Storage.prototype, 'setItem')
      .mockImplementation(() => { throw new Error('QuotaExceededError') })

    expect(() => markCompletedLocal('qubits_states')).not.toThrow()
    expect(warnSpy).toHaveBeenCalled()
    setItem.mockRestore()
  })
})

describe('markLessonExplored', () => {
  it('posts the lesson id with the bearer token and no user identity', async () => {
    // The backend reads the uid from the token. Passing an email would be
    // decorative at best and misleading at worst now that rows are keyed by
    // auth uid — see supabase/migrations/004_user_id_backfill.sql.
    axios.post.mockResolvedValue({ data: { status: 'ok', completed: true } })

    await expect(markLessonExplored('quantum_machine_learning')).resolves.toBe(true)
    expect(axios.post).toHaveBeenCalledWith(
      '/api/progress/explored',
      { lesson_id: 'quantum_machine_learning' },
      { headers: { Authorization: 'Bearer test-token' } },
    )
  })

  it('reports false rather than throwing when the sync fails', async () => {
    axios.post.mockRejectedValue(new Error('Network Error'))

    await expect(markLessonExplored('quantum_machine_learning')).resolves.toBe(false)
    expect(warnSpy).toHaveBeenCalledWith(
      expect.stringContaining('lesson completion sync'),
      expect.anything(),
    )
  })

  it('reports false when the server refuses a quiz-track lesson', async () => {
    // A 409 means the caller used the wrong route for this lesson. It must not
    // read as a completion, and it is not something to retry.
    axios.post.mockRejectedValue(Object.assign(new Error('Conflict'), {
      response: { status: 409, data: { detail: 'This lesson is completed by passing its knowledge check.' } },
    }))

    await expect(markLessonExplored('qubits_states')).resolves.toBe(false)
  })
})

describe('getProgressDB', () => {
  it('returns the completed lesson ids from the API', async () => {
    axios.get.mockResolvedValue({
      data: { lessons: [{ lesson_id: 'qubits_states' }, { lesson_id: 'single_gates' }] },
    })

    await expect(getProgressDB()).resolves.toEqual(new Set(['qubits_states', 'single_gates']))
  })

  it('falls back to local progress rather than reporting nothing completed', async () => {
    // Returning an empty set here would show a signed-in user their whole
    // history wiped because one request failed.
    markCompletedLocal('superposition')
    axios.get.mockRejectedValue(new Error('Network Error'))

    await expect(getProgressDB()).resolves.toEqual(new Set(['superposition']))
    expect(warnSpy).toHaveBeenCalled()
  })
})

describe('getCompletionsDB', () => {
  it('returns the rows with their timestamps, which the calendar needs', async () => {
    const rows = [{ lesson_id: 'qubits_states', completed_at: '2026-08-01T10:00:00Z', source: 'quiz' }]
    axios.get.mockResolvedValue({ data: { lessons: rows } })

    await expect(getCompletionsDB()).resolves.toEqual(rows)
  })

  it('falls back to local completions, which carry timestamps too', async () => {
    markCompletedLocal('superposition', 'quiz')
    axios.get.mockRejectedValue(new Error('Network Error'))

    const rows = await getCompletionsDB()
    expect(rows).toHaveLength(1)
    expect(rows[0].lesson_id).toBe('superposition')
    expect(rows[0].completed_at).toBeTruthy()
  })
})

describe('submitQuizDB', () => {
  it('posts the chosen options, never a score', async () => {
    axios.post.mockResolvedValue({ data: { passed: true, completed: true, score: 1, total: 2, results: [] } })
    await submitQuizDB('qubits_states', ['4', null])

    expect(axios.post).toHaveBeenCalledWith(
      '/api/quiz/submit',
      { lesson_id: 'qubits_states', answers: ['4', null] },
      expect.anything(),
    )
  })

  it('relays the server grading as it is', async () => {
    const results = [{ correct: true, answer: '4', explanation: 'x' }, { correct: false, answer: 'blue', explanation: 'y' }]
    axios.post.mockResolvedValue({ data: { passed: false, completed: false, score: 1, total: 2, results } })

    await expect(submitQuizDB('qubits_states', ['4', 'red'])).resolves.toEqual({
      graded: true, offline: false, passed: false, completed: false, score: 1, total: 2, results,
    })
  })

  it('reports a completion when the server grants one', async () => {
    axios.post.mockResolvedValue({ data: { passed: true, completed: true, score: 2, total: 2, results: [] } })
    await expect(submitQuizDB('qubits_states', ['4', 'blue'])).resolves.toMatchObject({
      graded: true, passed: true, completed: true,
    })
  })

  it('grades nothing itself when the request fails', async () => {
    // The lesson carries no answers any more, so there is nothing to grade
    // with offline: no pass, no completion, and the caller is told so.
    axios.post.mockRejectedValue(new Error('Network Error'))

    await expect(submitQuizDB('qubits_states', ['4', 'blue'])).resolves.toEqual({
      graded: false, offline: true, passed: false, completed: false, error: null,
    })
    expect(warnSpy).toHaveBeenCalled()
  })

  it('passes the server sentence through when it refuses', async () => {
    axios.post.mockRejectedValue({ response: { data: { detail: 'This lesson is locked.' } } })
    await expect(submitQuizDB('x', [])).resolves.toMatchObject({ graded: false, error: 'This lesson is locked.' })
  })

  it('keeps the documented pass mark for the copy that states it', () => {
    expect(PASS_MARK).toBe(0.7)
  })
})

describe('getQuizScoresDB', () => {
  it('returns the scores the API sent', async () => {
    axios.get.mockResolvedValue({ data: { scores: [{ lesson_id: 'qubits_states', score: 4 }] } })
    await expect(getQuizScoresDB()).resolves.toEqual([{ lesson_id: 'qubits_states', score: 4 }])
  })

  it('returns an empty list when the API answered with none', async () => {
    axios.get.mockResolvedValue({ data: { scores: [] } })
    await expect(getQuizScoresDB()).resolves.toEqual([])
  })

  it('returns null on failure, not [], and warns', async () => {
    // [] would read as "this user has taken no quizzes". Null is the
    // dashboard's cue to say the scores could not be loaded instead.
    axios.get.mockRejectedValue(new Error('Network Error'))

    await expect(getQuizScoresDB()).resolves.toBeNull()
    expect(warnSpy).toHaveBeenCalledWith(
      expect.stringContaining('quiz score fetch'),
      expect.anything(),
    )
  })
})
