import { useParams } from 'react-router-dom'
import { findTest } from '../lib/assessment/tests.js'
import { submitAssessmentAttempt } from '../lib/assessment/attempts.js'
import { getUser } from '../lib/auth.js'
import QuestionRunner from '../components/assessment/QuestionRunner.jsx'
import RunnerNotFound from '../components/assessment/RunnerNotFound.jsx'
import '../components/circuit/circuit.css'

/** /assessment/test/:id — a multi-question test, graded on submit. */
export default function TestRunner() {
  const { testId } = useParams()
  const test = findTest(testId)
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
    />
  )
}
