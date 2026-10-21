import { useParams } from 'react-router-dom'
import { CHALLENGE_KINDS, findChallenge } from '../lib/assessment/challenges.js'
import RunnerNotFound from '../components/assessment/RunnerNotFound.jsx'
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

/** Every challenge in the order the Assessment page lists them. */
const ORDER = [...CHALLENGE_KINDS.circuit, ...CHALLENGE_KINDS.code, ...CHALLENGE_KINDS.hardware]

/** /assessment/challenge/:kind/:challengeId — one problem, scored live. */
export default function ChallengeRunner() {
  const { kind, challengeId } = useParams()
  const challenge = findChallenge(kind, challengeId)
  if (!challenge) {
    return (
      <RunnerNotFound title="There is no challenge at this address" back="/assessment?mode=challenges">
        The link may be old, or the challenge may have been renamed. Every current challenge is on the Assessment page.
      </RunnerNotFound>
    )
  }

  const item = toItem(challenge)
  const position = ORDER.indexOf(challenge)
  const next = position >= 0 ? ORDER[position + 1] : null

  async function handleFinish(outcome) {
    if (!getUser()) return
    await submitChallengeAttempt(challenge.id, kind, outcome.score, outcome.passed)
  }

  return (
    <QuestionRunner
      key={`${kind}:${challenge.id}`}
      mode="challenge"
      title={challenge.name}
      items={[item]}
      onFinish={handleFinish}
      runKey={`challenge:${kind}:${challenge.id}`}
      // After the last challenge the next step is the certificate, which
      // gates on every challenge passed (services/mastery.py).
      nextHref={next ? `/assessment/challenge/${next.kind}/${next.id}` : '/certificate'}
      nextLabel={next ? `Next: ${next.name}` : 'See your certificate'}
    />
  )
}
