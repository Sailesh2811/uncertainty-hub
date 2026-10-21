import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { TESTS, findTest } from '../lib/assessment/tests.js'
import { fetchAssessmentAttempts, submitAssessmentAttempt, summariseTestAttempts } from '../lib/assessment/attempts.js'
import { getUser } from '../lib/auth.js'
import QuestionRunner from '../components/assessment/QuestionRunner.jsx'
import RunnerNotFound from '../components/assessment/RunnerNotFound.jsx'
import '../components/circuit/circuit.css'

/**
 * Where a pass leads: the next test after this one (wrapping round) that has
 * no attempt on record, else the certificate, which is what the tests are
 * practice for. `taken` is null when the record could not be read; then the
 * next test in the list stands in.
 */
function nextAfterTest(testId, taken) {
  const at = TESTS.findIndex(t => t.id === testId)
  const rest = [...TESTS.slice(at + 1), ...TESTS.slice(0, Math.max(at, 0))]
  const next = taken ? rest.find(t => !taken[t.id]) : TESTS[at + 1]
  return next
    ? { href: `/assessment/test/${next.id}`, label: `Next: ${next.title}` }
    : { href: '/certificate', label: 'See your certificate' }
}

/** /assessment/test/:id — a multi-question test, graded on submit. */
export default function TestRunner() {
  const { testId } = useParams()
  const test = findTest(testId)
  // Keyed by the test it was worked out for: following "Next" keeps this
  // component mounted, so a value left from the last test must not apply.
  const [found, setFound] = useState(null)
  const next = found?.testId === testId ? found.next : nextAfterTest(testId, null)
  if (!test) {
    return (
      <RunnerNotFound title="There is no test at this address" back="/assessment?mode=tests">
        The link may be old, or the test may have been renamed. Every current test is on the Assessment page.
      </RunnerNotFound>
    )
  }

  async function handleFinish(outcome, answers) {
    // Signed out: nothing to persist. Same rule QuizSection follows for
    // lesson quizzes — the score is still shown, it just is not saved.
    if (!getUser()) return
    await submitAssessmentAttempt(test.id, outcome.score, outcome.total, answers)
    // After the save, so this attempt counts as taken. A failed read keeps
    // the plain next-in-list link rather than failing the save line.
    try {
      const taken = summariseTestAttempts(await fetchAssessmentAttempts())
      setFound({ testId: test.id, next: nextAfterTest(test.id, taken) })
    } catch { /* keep the fallback */ }
  }

  return (
    <QuestionRunner
      key={test.id}
      mode="test"
      title={test.title}
      items={test.questions}
      onFinish={handleFinish}
      testId={test.id}
      runKey={`test:${test.id}`}
      nextHref={next.href}
      nextLabel={next.label}
    />
  )
}
