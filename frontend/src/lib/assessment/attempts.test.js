import { describe, it, expect } from 'vitest'
import { summariseTestAttempts, summariseChallengeAttempts } from './attempts.js'

describe('summariseTestAttempts', () => {
  it('keeps the best score and remembers any pass', () => {
    const out = summariseTestAttempts([
      { test_id: 'gates', score: 2, total: 5, passed: false },
      { test_id: 'gates', score: 4, total: 5, passed: true },
      { test_id: 'gates', score: 3, total: 5, passed: false },
      { test_id: 'qft', score: 1, total: 4, passed: false },
    ])
    expect(out.gates).toEqual({ best: 4, total: 5, passed: true, attempts: 3 })
    expect(out.qft).toEqual({ best: 1, total: 4, passed: false, attempts: 1 })
  })

  it('returns an empty record for no attempts', () => {
    expect(summariseTestAttempts([])).toEqual({})
    expect(summariseTestAttempts()).toEqual({})
  })
})

describe('summariseChallengeAttempts', () => {
  it('keys by kind and id, keeping the best fraction', () => {
    const out = summariseChallengeAttempts([
      { challenge_id: 'bell', challenge_type: 'circuit', score: 0.5, passed: false },
      { challenge_id: 'bell', challenge_type: 'circuit', score: 1, passed: true },
      { challenge_id: 'bell', challenge_type: 'code', score: 0, passed: false },
    ])
    expect(out['circuit:bell']).toEqual({ best: 1, passed: true, attempts: 2 })
    expect(out['code:bell']).toEqual({ best: 0, passed: false, attempts: 1 })
  })
})
