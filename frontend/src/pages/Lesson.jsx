import { useEffect, useState } from 'react'
import { useParams, useLocation, useNavigate } from 'react-router-dom'
import axios from 'axios'
import { AlertCircle, BookOpen, Cpu, HelpCircle, Atom, ArrowRight, Lock } from 'lucide-react'
import TheorySection from '../components/TheorySection'
import SimulationSection from '../components/SimulationSection'
import QuizSection from '../components/QuizSection'
import AuthModal from '../components/AuthModal'
import { resolveHeaderState } from '../components/Header'
import { findLessonContext } from '../lib/lessons.js'
import { trackStyle } from '../lib/theme.js'
import { markVisited, markLessonDB } from '../lib/progress.js'
import { getUser, signIn } from '../lib/auth.js'
import { canAccessLesson } from '../lib/access.js'
import Section from '../components/Section'

function WorkflowDiagram({ workflow }) {
  if (!workflow?.steps?.length) return null

  const steps = workflow.steps.map((step, index) => ({
    id: step.id || `step_${index + 1}`,
    number: step.step_number ?? step.step ?? index + 1,
    title: step.title,
    description: step.description,
  }))
  const isCyclic = Array.isArray(workflow.connections)
    && workflow.connections.some(([, to]) => to === steps[0]?.id)

  return (
    <Section.Shell>
      <Section.Intro
        icon={ArrowRight}
        label="Visual Summary"
        title={workflow.title || 'Workflow'}
        subtitle={isCyclic
          ? 'A compact illustration of the iterative loop this lesson follows — each pass feeds the next.'
          : 'A compact, step-by-step illustration of the workflow described in this lesson.'}
        accentColor="var(--accent)"
      />
      <div className="workflow-scroll">
        <div className="workflow-steps">
          {steps.map((step, index) => (
            <div key={step.id} className="workflow-step-group">
              <div className="workflow-step-card">
                <div className="workflow-step-header">
                  <div className="workflow-step-number">{step.number}</div>
                  <p className="workflow-step-title">{step.title}</p>
                </div>
                <p className="workflow-step-description">{step.description}</p>
              </div>
              {index < steps.length - 1 && (
                <ArrowRight size={20} className="workflow-step-arrow" />
              )}
            </div>
          ))}
        </div>
      </div>
    </Section.Shell>
  )
}

function extractIntro(lesson) {
  if (!lesson) return 'Read the lesson, inspect the circuit, and review the core ideas step by step.'
  if (lesson.header_intro) return lesson.header_intro

  const extract = (v) => {
    if (!v) return ''
    if (typeof v === 'string') return v
    if (typeof v === 'object') return v.content || v.description || v.summary || ''
    return ''
  }

  const source = lesson.level === 'research'
    ? extract(lesson.theory?.introduction) || extract(lesson.summary) || extract(lesson.theory?.why_it_matters)
    : extract(lesson.summary) || extract(lesson.theory?.introduction) || extract(lesson.theory?.why_it_matters)

  if (typeof source === 'string') {
    return source.split(/\n\s*\n/)[0].trim() || 'Read the lesson, inspect the circuit, and review the core ideas step by step.'
  }

  return extract(lesson.summary) || 'Read the lesson, inspect the circuit, and review the core ideas step by step.'
}

export default function Lesson() {
  const { id } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [showAuthGate, setShowAuthGate] = useState(false)

  const user = getUser()
  const hasAccess = canAccessLesson(id, user)

  const headerState = resolveHeaderState(location.pathname)
  const lessonCtx = findLessonContext(id)
  const lessonTrackStyle = trackStyle(lessonCtx?.track.key || 'beginner')

  useEffect(() => {
    if (!hasAccess) {
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    setData(null)
    axios
      .get(`/api/lessons/${id}`)
      .then(res => {
        if (!res.data || typeof res.data !== 'object' || !res.data.title) {
          setError('Lesson data is missing or malformed.')
          return
        }
        setData(res.data)
      })
      .catch((err) => {
        console.warn('[Lesson] fetch failed:', err)
        setError('Could not load lesson. Make sure the backend is running.')
      })
      .finally(() => setLoading(false))
  }, [id, hasAccess])

  // Mark lesson as visited once data loads
  useEffect(() => {
    if (data && id) {
      markVisited(id)
      const u = getUser()
      if (u?.email) markLessonDB(u.email, id)
    }
  }, [data, id])

  // Locked lesson gate
  if (!hasAccess) {
    return (
      <div className="lesson-locked-gate">
        <div className="lesson-locked-card">
          <div className="lesson-locked-icon">
            <Lock size={32} />
          </div>
          <h2 className="lesson-locked-title">Sign in to unlock this lesson</h2>
          <p className="lesson-locked-description">
            This lesson requires a free account. Sign in to access all lessons, quizzes, and the quantum compiler.
          </p>
          <button className="btn-cta" onClick={() => setShowAuthGate(true)}>
            Sign in to continue
          </button>
        </div>

        {showAuthGate && (
          <AuthModal
            onClose={() => setShowAuthGate(false)}
            onSignIn={(creds) => {
              signIn(creds)
              setShowAuthGate(false)
              window.location.reload()
            }}
          />
        )}
      </div>
    )
  }

  const isResearch = data?.level === 'research'
  const hasSimulation = Boolean(data?.simulation)
  const hasQuiz = data?.quiz?.length > 0 && !isResearch
  const normalizeOpenQuestions = (raw) => {
    if (!raw) return []
    // flat array: [{question, importance}, ...]
    if (Array.isArray(raw)) return raw
    // object with .questions array: {section_type, questions: [...]}
    if (Array.isArray(raw.questions)) return raw.questions
    // object with .items array: {section_type, items: [...]}
    if (Array.isArray(raw.items)) return raw.items.map(it => ({ question: it.question || it.prompt || it.title, importance: it.importance || it.hint || '' }))
    return []
  }

  const openQuestions = isResearch
    ? (normalizeOpenQuestions(data?.open_questions).length > 0
        ? normalizeOpenQuestions(data?.open_questions)
        : normalizeOpenQuestions(data?.thought_experiments).length > 0
            ? normalizeOpenQuestions(data?.thought_experiments)
            : [])
    : []
  const hasOpenQuestions = openQuestions.length > 0
  const workflowSource = data?.workflow?.steps?.length
    ? data.workflow
    : data?.simulation_workflow?.steps?.length
      ? data.simulation_workflow
      : null
  const hasWorkflow = Boolean(workflowSource)
  const summary = extractIntro(data)
  const simTitle = data?.simulation?.section_title
    || (data?.simulation?.type === 'state_visualization' ? 'State Visualizer' : 'Quantum Simulator')
  const simSubtitle = data?.simulation?.section_subtitle
    || (data?.simulation?.type === 'state_visualization'
      ? 'Interact with predefined states to observe their properties and components.'
      : 'Run the interactive circuit to inspect amplitudes or measurement results.')

  const scrollTo = (sectionId) => {
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <div className="lesson-container" data-level={data?.level} style={lessonTrackStyle}>
      <article className="lesson-article">
        {loading && (
          <div className="lesson-skeleton">
            <div className="section-shell lesson-skeleton-header">
              <div className="skeleton-line skeleton-badge" />
              <div className="skeleton-line skeleton-title" />
              <div className="skeleton-line skeleton-title-short" />
              <div className="skeleton-line skeleton-summary" />
              <div className="skeleton-line skeleton-summary-short" />
            </div>
            <div className="section-shell">
              <div className="skeleton-line skeleton-section-label" />
              <div className="skeleton-line skeleton-section-heading" />
              <div className="skeleton-divider" />
              <div className="skeleton-line skeleton-text" />
              <div className="skeleton-line skeleton-text" />
              <div className="skeleton-line skeleton-text-short" />
              <div className="skeleton-line skeleton-text" />
              <div className="skeleton-line skeleton-text-mid" />
            </div>
          </div>
        )}

        {error && (
          <div className="error-banner">
            <AlertCircle size={20} className="error-banner-icon" />
            <p>{error}</p>
          </div>
        )}

        {data && (
          <div className="lesson-sections">
            <Section.Shell className="lesson-page-header" data-section="header">
              <div className="lesson-page-badge">
                <Atom size={14} />
                {isResearch ? 'Research Track' : 'Quantum Lesson'}
              </div>
              <h1 className="lesson-page-title">{data.title}</h1>
              <p className="lesson-page-summary">{summary}</p>
              {data?.image && (
                <div className="lesson-image-wrapper">
                  <img src={data.image} alt={data.title} />
                </div>
              )}
            </Section.Shell>

            <div id="theory">
              <Section.Shell data-section="theory">
                <Section.Intro
                  icon={BookOpen}
                  label="Lesson Content"
                  title="Theory and Intuition"
                  accentColor="var(--section-theory)"
                />
                <TheorySection lesson={data} />
              </Section.Shell>
            </div>

            {hasWorkflow && (
              <WorkflowDiagram workflow={workflowSource} />
            )}

            {hasSimulation && (
              <div id="simulation">
                <Section.Shell data-section="simulation">
                  <Section.Intro
                    icon={Cpu}
                    label="Interactive Lab"
                    title={simTitle}
                    subtitle={simSubtitle}
                    accentColor="var(--section-simulation)"
                  />
                  <SimulationSection topic={id} simulation={data.simulation} theory={data.theory} lesson={data} />
                </Section.Shell>
              </div>
            )}

            {hasQuiz && (
              <div id="quiz">
                <Section.Shell data-section="quiz">
                  <Section.Intro
                    icon={HelpCircle}
                    label="Knowledge Check"
                    title="Quiz and Recap"
                    subtitle="Answer the questions below to confirm you understand the lesson before moving on."
                    accentColor="var(--section-quiz)"
                  />
                  <QuizSection quiz={data.quiz} lessonId={id} />
                </Section.Shell>
              </div>
            )}

            {hasOpenQuestions && (
              <div id="open-questions">
                <Section.Shell data-section="research">
                  <Section.Intro
                    icon={HelpCircle}
                    label="Thought Experiment"
                    title="Open Questions"
                    subtitle="Contemplate these unanswered questions and active research directions."
                    accentColor="var(--section-research)"
                  />
                  <div className="soft-panel about-mission-callout">
                    <ul className="open-questions-list">
                      {openQuestions.map((item, idx) => (
                        <li key={typeof item === 'string' ? item.slice(0, 40) : (item.question?.slice(0, 40) || idx)} className="open-question-item">
                          <span className="open-question-index">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          <div>
                            {typeof item === 'string' ? item : (
                              <>
                                <strong className="open-question-title">{item.question}</strong>
                                {item.importance && (
                                  <span className="open-question-importance">{item.importance}</span>
                                )}
                              </>
                            )}
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                </Section.Shell>
              </div>
            )}

            <div className="next-lesson-bar">
              <button onClick={() => navigate(headerState.nextPath)} className="next-lesson-button">
                <div className="next-lesson-label">
                  <span className="next-lesson-eyebrow">Next</span>
                  <span className="next-lesson-title">{headerState.nextLabel}</span>
                </div>
                <ArrowRight size={24} />
              </button>
            </div>
          </div>
        )}
      </article>

      {data && (
        <aside className="app-shell-right-sidebar">
          <div className="toc-sticky-container">
            <p className="toc-label">On this page</p>
            <nav>
              <ul className="toc-list">
                <li><button onClick={() => scrollTo('theory')} className="toc-link">Theory and Intuition</button></li>
                {hasSimulation && (
                  <li><button onClick={() => scrollTo('simulation')} className="toc-link">Interactive Lab</button></li>
                )}
                {hasQuiz && (
                  <li><button onClick={() => scrollTo('quiz')} className="toc-link">Knowledge Check</button></li>
                )}
                {hasOpenQuestions && (
                  <li><button onClick={() => scrollTo('open-questions')} className="toc-link">Open Questions</button></li>
                )}
              </ul>
            </nav>
          </div>
        </aside>
      )}
    </div>
  )
}
