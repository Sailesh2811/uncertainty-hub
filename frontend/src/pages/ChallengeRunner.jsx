import { Navigate, useParams } from 'react-router-dom'
import { findChallenge } from '../lib/assessment/challenges.js'
import { submitChallengeAttempt } from '../lib/assessment/attempts.js'
import { getUser } from '../lib/auth.js'
import QuestionRunner from '../components/assessment/QuestionRunner.jsx'
import '../components/circuit/circuit.css'

/**
 * Normalise a challenge (circuit, code or hardware — three different data
 * shapes, see lib/assessment/challenges.js) into the one question-item shape
 * QuestionRunner already knows how to render. A test question and a
 * challenge of the same kind end up rendered by the exact same component.
 */
function toItem(challenge) {
  if (challenge.kind === 'circuit') {
    return {
      type: 'circuit',
      id: challenge.id,
      prompt: challenge.brief,
      numQubits: challenge.numQubits,
      target: challenge.target,
      par: challenge.par,
    }
  }
  if (challenge.kind === 'code') {
    return {
      type: 'code',
      id: challenge.id,
      prompt: challenge.brief,
      starterCode: challenge.starterCode,
      expectedOutput: challenge.expectedOutput,
      explanation: challenge.explanation,
    }
  }
  return {
    type: 'hardware',
    id: challenge.id,
    prompt: challenge.brief,
    layout: challenge.layout,
    slots: challenge.slots,
    componentPool: challenge.componentPool,
  }
}

/** /assessment/challenge/:kind/:challengeId — one problem, scored live. */
export default function ChallengeRunner() {
  const { kind, challengeId } = useParams()
  const challenge = findChallenge(kind, challengeId)
  if (!challenge) return <Navigate to="/assessment" replace />

  const item = toItem(challenge)

  async function handleFinish(outcome) {
    if (!getUser()) return
    await submitChallengeAttempt(challenge.id, kind, outcome.score, outcome.passed)
  }

  return (
    <QuestionRunner mode="challenge" title={challenge.name} items={[item]} onFinish={handleFinish} />
  )
}
