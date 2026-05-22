import { createElement, useEffect, useState } from 'react'
import { useParams, useLocation, useNavigate } from 'react-router-dom'
import axios from 'axios'
import { Loader2, AlertCircle, BookOpen, Cpu, HelpCircle, Atom, ArrowRight } from 'lucide-react'
import TheorySection from '../components/TheorySection'
import SimulationSection from '../components/SimulationSection'
import QuizSection from '../components/QuizSection'
import { resolveHeaderState } from '../components/Header'

function getCardEdgePoint(from, to, cardWidth, cardHeight, padding = 14) {
  const dx = to.x - from.x
  const dy = to.y - from.y
  const angle = Math.atan2(dy, dx)
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  const halfWidth = cardWidth / 2 + padding
  const halfHeight = cardHeight / 2 + padding
  const epsilon = 0.0001
  const distanceToEdge = Math.min(
    halfWidth / Math.max(Math.abs(cos), epsilon),
    halfHeight / Math.max(Math.abs(sin), epsilon),
  )

  return {
    x: from.x + cos * distanceToEdge,
    y: from.y + sin * distanceToEdge,
  }
}

function getWorkflowPresentation(topicId, workflow) {
  if (topicId === 'quantum_chemistry') {
    return {
      label: 'Chemistry Pipeline',
      title: workflow?.overview?.title || workflow?.title || 'Quantum Chemistry Workflow',
      subtitle: workflow?.overview?.content || 'A molecular simulation pipeline from geometry and basis choice through qubit mapping, algorithm execution, and chemical interpretation.',
      centerLabel: 'Molecular Model',
      centerCopy: 'Geometry, Hamiltonian construction, qubit mapping, and energy estimation work together to approximate molecular behavior.',
      accentColor: '#22c55e',
    }
  }

  if (topicId === 'quantum_machine_learning') {
    return {
      label: 'Learning Pipeline',
      title: workflow?.title || 'Quantum Machine Learning Workflow',
      subtitle: 'A circular view of the hybrid quantum-classical training cycle, from data preparation through parameter updates.',
      centerLabel: 'Hybrid Training',
      centerCopy: 'Classical data, quantum embeddings, measurements, and optimizer updates repeat until the model stabilizes.',
      accentColor: 'var(--neon-purple)',
    }
  }

  if (topicId === 'topological_quantum_computing') {
    return {
      label: 'Braiding Pipeline',
      title: workflow?.title || 'Topological Braiding Workflow',
      subtitle: 'A cyclic view of how topological hardware prepares, braids, measures, and benchmarks protected logical information.',
      centerLabel: 'Protected Logic',
      centerCopy: 'The braid class shapes the logical operation, while many microscopic path errors stay locally confined.',
      accentColor: '#2dd4bf',
    }
  }

  return {
    label: 'Visual Summary',
    title: workflow?.title || 'Optimization Loop',
    subtitle: 'A circular view of the hybrid quantum-classical optimization cycle, with connected directional flow.',
    centerLabel: 'Hybrid Feedback',
    centerCopy: 'Quantum measurements drive classical updates, which then reshape the ansatz for the next iteration.',
    accentColor: 'var(--neon-blue)',
  }
}

function WorkflowDiagram({ workflow, topicId }) {
  if (!workflow?.steps?.length) return null

  const steps = workflow.steps
  const stepCount = steps.length
  const isDense = stepCount >= 7
  const width = 760
  const height = 760
  const center = width / 2
  const radius = isDense ? 268 : 246
  const nodeWidth = stepCount >= 8 ? 136 : isDense ? 148 : 176
  const nodeHeight = stepCount >= 8 ? 104 : isDense ? 116 : 132
  const angleStep = (Math.PI * 2) / steps.length
  const presentation = getWorkflowPresentation(topicId, workflow)

  const positions = steps.map((step, index) => {
    const angle = angleStep * index - Math.PI / 2
    return {
      ...step,
      x: center + Math.cos(angle) * radius,
      y: center + Math.sin(angle) * radius,
      angle,
    }
  })

  return (
    <section className="section-shell vqa-loop-shell" style={{ marginBottom: 20 }}>
      <SectionIntro
        icon={ArrowRight}
        label={presentation.label}
        title={presentation.title}
        subtitle={presentation.subtitle}
        accentColor={presentation.accentColor}
      />

      <div className={`vqa-loop-canvas${isDense ? ' is-dense' : ''}`}>
        <svg viewBox={`0 0 ${width} ${height}`} className="vqa-loop-svg" aria-hidden="true">
          <defs>
            <marker id="vqa-loop-arrow" markerWidth="8" markerHeight="8" viewBox="0 0 10 10" refX="8" refY="5" orient="auto-start-reverse">
              <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--accent)" />
            </marker>
          </defs>

          <circle cx={center} cy={center} r={radius + 12} fill="none" stroke="rgba(56, 189, 248, 0.14)" strokeWidth="2" />
          <circle cx={center} cy={center} r={radius} fill="none" stroke="rgba(56, 189, 248, 0.08)" strokeDasharray="6 12" strokeWidth="1.5" />

          {positions.map((step, index) => {
            const next = positions[(index + 1) % positions.length]
            const start = getCardEdgePoint(step, next, nodeWidth, nodeHeight)
            const end = getCardEdgePoint(next, step, nodeWidth, nodeHeight)
            const midX = (start.x + end.x) / 2
            const midY = (start.y + end.y) / 2
            const curveDx = midX - center
            const curveDy = midY - center
            const curveDistance = Math.sqrt(curveDx * curveDx + curveDy * curveDy) || 1
            const curve = 34
            const controlX = midX + (curveDx / curveDistance) * curve
            const controlY = midY + (curveDy / curveDistance) * curve

            return (
              <path
                key={`arrow-${step.id}`}
                d={`M ${start.x} ${start.y} Q ${controlX} ${controlY} ${end.x} ${end.y}`}
                stroke="var(--accent)"
                strokeWidth="2"
                fill="none"
                markerEnd="url(#vqa-loop-arrow)"
                opacity="0.8"
              />
            )
          })}
        </svg>

        <div className="vqa-loop-core" aria-hidden="true">
          <span className="vqa-loop-core-label">{presentation.centerLabel}</span>
          <p className="vqa-loop-core-copy">
            {presentation.centerCopy}
          </p>
        </div>

        {positions.map(step => (
          <div
            key={step.id}
            className="vqa-loop-node"
            style={{
              left: `${(step.x / width) * 100}%`,
              top: `${(step.y / height) * 100}%`,
              width: `${(nodeWidth / width) * 100}%`,
              height: `${(nodeHeight / height) * 100}%`,
            }}
          >
            <div className="vqa-loop-card" data-density={isDense ? 'dense' : 'regular'}>
              <div className="vqa-loop-step-number">{step.step_number ?? step.step}</div>
              <p className="vqa-loop-step-title">{step.title}</p>
              <p className="vqa-loop-step-copy">{step.description}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

function SectionIntro({ icon, label, title, subtitle, accentColor }) {
  const color = accentColor || 'var(--accent)'
  return (
    <header style={{ marginBottom: 20 }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14 }}>
        <div style={{
          width: 40, height: 40,
          borderRadius: 10,
          background: `color-mix(in srgb, ${color} 10%, transparent)`,
          border: `1px solid color-mix(in srgb, ${color} 25%, transparent)`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          flexShrink: 0,
        }}>
          {createElement(icon, { size: 18, color })}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{
            margin: '0 0 5px',
            fontSize: 10, fontWeight: 700, letterSpacing: '0.22em',
            textTransform: 'uppercase', color,
            fontFamily: 'var(--font-display)',
          }}>{label}</p>
          <h2 style={{
            margin: 0,
            fontSize: 'clamp(1.2rem, 2.2vw, 1.6rem)',
            fontWeight: 700,
            color: 'var(--text-primary)',
            letterSpacing: '-0.025em',
            lineHeight: 1.2,
          }}>{title}</h2>
          {subtitle && (
            <p style={{ margin: '8px 0 0', color: 'var(--text-secondary)', fontSize: 14, lineHeight: 1.65 }}>
              {subtitle}
            </p>
          )}
        </div>
      </div>
      <div style={{ height: 1, background: 'var(--rule)', marginTop: 16 }} />
    </header>
  )
}

export default function Lesson() {
  const { id } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const headerState = resolveHeaderState(location.pathname)

  function getHeaderIntro(lesson) {
    if (!lesson) return 'Read the lesson, inspect the circuit, and review the core ideas step by step.'
    if (lesson.header_intro) return lesson.header_intro

    const extractText = value => {
      if (!value) return ''
      if (typeof value === 'string') return value
      if (typeof value === 'object') return value.content || value.description || value.summary || ''
      return ''
    }

    const sourceText = lesson.level === 'research'
      ? extractText(lesson.theory?.introduction) || extractText(lesson.summary) || extractText(lesson.theory?.why_it_matters)
      : extractText(lesson.summary) || extractText(lesson.theory?.introduction) || extractText(lesson.theory?.why_it_matters)

    if (typeof sourceText === 'string') {
      return sourceText.split(/\n\s*\n/)[0].trim() || 'Read the lesson, inspect the circuit, and review the core ideas step by step.'
    }

    return extractText(lesson.summary) || 'Read the lesson, inspect the circuit, and review the core ideas step by step.'
  }

  useEffect(() => {
    setLoading(true)
    setError(null)
    setData(null)
    axios
      .get(`/api/lessons/${id}`)
      .then(res => setData(res.data))
      .catch(() => setError('Could not load lesson. Make sure the backend is running.'))
      .finally(() => setLoading(false))
  }, [id])

  const isResearch = data?.level === 'research'
  const effectiveSimulation = data?.simulation || (data?.simulator_hooks ? {
    type: 'research_simulator',
    section_title: data.simulator_hooks.section_title || `${data.title} Research Lab`,
    section_subtitle: data.simulator_hooks.section_subtitle || 'Explore the interactive modules connected to this research lesson.',
    ...data.simulator_hooks,
  } : null)
  const effectiveWorkflow = data?.workflow || data?.simulation_workflow
  const hasSimulation = Boolean(effectiveSimulation)
  const hasQuiz = data?.quiz?.length > 0 && !isResearch
  const openQuestions = Array.isArray(data?.open_questions)
    ? data.open_questions
    : Array.isArray(data?.open_questions?.questions)
      ? data.open_questions.questions
      : []
  const hasOpenQuestions = openQuestions.length > 0 && isResearch
  const hasWorkflowVisualization = Boolean(effectiveWorkflow?.steps?.length)
  const lessonSummary = getHeaderIntro(data)
  const simulationTitle = effectiveSimulation?.section_title ||
    (effectiveSimulation?.type === 'state_visualization' ? 'State Visualizer' : 'Quantum Simulator')
  const simulationSubtitle = effectiveSimulation?.section_subtitle ||
    (effectiveSimulation?.type === 'state_visualization'
      ? 'Interact with predefined states to observe their properties and components.'
      : 'Run the interactive circuit to inspect amplitudes or measurement results.')

  return (
    <article style={{ padding: 'clamp(16px, 2vw, 28px) 0 clamp(32px, 4vw, 56px)' }}>

      {loading && (
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          gap: 12, padding: '80px 20px',
          color: 'var(--text-muted)',
        }}>
          <Loader2 size={20} style={{ animation: 'quantum-spin 1s linear infinite' }} />
          <span style={{ fontSize: 14, letterSpacing: '0.05em', fontFamily: 'var(--font-display)' }}>
            Loading lesson...
          </span>
        </div>
      )}

      {error && (
        <div style={{
          display: 'flex', alignItems: 'flex-start', gap: 12,
          padding: 16, borderRadius: 12, marginTop: 32,
          background: 'var(--danger-soft)',
          border: '1px solid var(--danger-border)',
          color: 'var(--danger)',
        }}>
          <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 1 }} />
          <p style={{ fontSize: 14, margin: 0 }}>{error}</p>
        </div>
      )}

      {data && (
        <>
          {/* Page header */}
          <div className="page-header-card" style={{ marginBottom: 24 }}>
            <div style={{
              display: 'inline-flex', alignItems: 'center', gap: 7,
              marginBottom: 14,
              fontSize: 10, fontWeight: 700, letterSpacing: '0.2em',
              textTransform: 'uppercase', color: 'var(--accent)',
              fontFamily: 'var(--font-display)',
              padding: '3px 10px',
              background: 'var(--neon-cyan-dim)',
              border: '1px solid rgba(56,189,248,0.18)',
              borderRadius: 999,
            }}>
              <Atom size={10} />
              {isResearch ? 'Research Track' : 'Quantum Lesson'}
            </div>
            <h1 style={{
              fontSize: 'clamp(24px, 3.5vw, 36px)',
              fontWeight: 800,
              color: 'var(--text-primary)',
              letterSpacing: '-0.04em',
              lineHeight: 1.1,
              marginBottom: 14,
            }}>
              {data.title}
            </h1>
            <p style={{
              fontSize: 'clamp(14px, 1.4vw, 16px)',
              color: 'var(--text-secondary)',
              lineHeight: 1.75,
              maxWidth: '72ch',
              margin: 0,
            }}>
              {lessonSummary}
            </p>
            {data?.image && (
              <div style={{ margin: '18px auto 0', maxWidth: 520, width: '100%', textAlign: 'center' }}>
                <img
                  src={data.image}
                  alt={data.title}
                  style={{ width: '100%', maxHeight: 360, borderRadius: 20, objectFit: 'contain', display: 'inline-block' }}
                />
              </div>
            )}          </div>

          {/* Theory */}
          <section className="section-shell" style={{ marginBottom: 20 }}>
            <SectionIntro
              icon={BookOpen}
              label="Lesson Content"
              title="Theory and Intuition"
              accentColor="var(--neon-cyan)"
            />
            <TheorySection lesson={data} />
          </section>

          {hasWorkflowVisualization && (
            <WorkflowDiagram workflow={effectiveWorkflow} topicId={id} />
          )}

          {/* Simulation */}
          {hasSimulation && (
            <section className="section-shell" style={{ marginBottom: 20 }}>
              <SectionIntro
                icon={Cpu}
                label="Interactive Lab"
                title={simulationTitle}
                subtitle={simulationSubtitle}
                accentColor="var(--neon-blue)"
              />
              <SimulationSection topic={id} simulation={effectiveSimulation} theory={data.theory} lesson={data} />
            </section>
          )}

          {/* Quiz */}
          {hasQuiz && (
            <section className="section-shell" style={{ marginBottom: 20 }}>
              <SectionIntro
                icon={HelpCircle}
                label="Knowledge Check"
                title="Quiz and Recap"
                subtitle="Answer the questions below to confirm you understand the lesson before moving on."
                accentColor="var(--neon-purple)"
              />
              <QuizSection quiz={data.quiz} />
            </section>
          )}

          {/* Open questions (research) */}
          {hasOpenQuestions && (
            <section className="section-shell" style={{ marginBottom: 20 }}>
              <SectionIntro
                icon={HelpCircle}
                label="Thought Experiment"
                title="Open Questions"
                subtitle="Contemplate these unanswered questions and active research directions."
                accentColor="#34d399"
              />
              <div style={{
                background: 'var(--surface-soft)',
                border: '1px solid var(--border)',
                borderRadius: 10,
                padding: '16px 20px',
                marginTop: 4,
              }}>
                <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {openQuestions.map((questionItem, idx) => (
                    <li key={idx} style={{
                      display: 'flex', gap: 12, alignItems: 'flex-start',
                      fontSize: 15, color: 'var(--text-secondary)', lineHeight: 1.7,
                    }}>
                      <span style={{
                        fontSize: 10, fontFamily: 'var(--font-mono)',
                        color: '#34d399', fontWeight: 600, marginTop: 5, flexShrink: 0,
                      }}>{String(idx + 1).padStart(2, '0')}</span>
                      <div>
                        {typeof questionItem === 'string' ? questionItem : (
                          <>
                            <strong>{questionItem.question}</strong>
                            {questionItem.importance && <div style={{ fontSize: 13, opacity: 0.8 }}>{questionItem.importance}</div>}
                          </>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          )}

          {/* Next Lesson Button */}
          <div style={{
            display: 'flex',
            justifyContent: 'flex-end',
            marginTop: 40,
            paddingTop: 24,
            borderTop: '1px solid var(--rule)'
          }}>
            <button 
              onClick={() => navigate(headerState.nextPath)}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 12,
                fontSize: 16, fontWeight: 700,
                color: 'var(--bg-primary)',
                background: 'var(--accent)',
                border: 'none',
                padding: '14px 28px',
                borderRadius: 12,
                cursor: 'pointer',
                transition: 'transform 0.15s, box-shadow 0.15s',
                letterSpacing: '0.01em',
              }}
              onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = 'var(--glow-cyan)' }}
              onMouseLeave={e => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = 'none' }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 0 }}>
                <span style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.15em', opacity: 0.9 }}>Next</span>
                <span>{headerState.nextLabel}</span>
              </div>
              <ArrowRight size={20} />
            </button>
          </div>

          <div style={{ paddingBottom: 48 }} />
        </>
      )}
    </article>
  )
}
