import { Navigate, useParams } from 'react-router-dom'
import { findTest } from '../lib/assessment/tests.js'
import { submitAssessmentAttempt } from '../lib/assessment/attempts.js'
import { getUser } from '../lib/auth.js'
import QuestionRunner from '../components/assessment/QuestionRunner.jsx'
import '../components/circuit/circuit.css'

/** /assessment/test/:testId — a multi-question test, graded on submit. */
export default function TestRunner() {
  const { testId } = useParams()
  const test = findTest(testId)
  if (!test) return <Navigate to="/assessment" replace />

  async function handleFinish(outcome, answers) {
    // Signed out: nothing to persist. Same rule QuizSection follows for
    // lesson quizzes — the score is still shown, it just is not saved.
    if (!getUser()) return
    await submitAssessmentAttempt(test.id, outcome.score, outcome.total, answers)
  }

  return (
    <QuestionRunner mode="test" title={test.title} items={test.questions} onFinish={handleFinish} testId={test.id} />
  )
}
