import { useState, Suspense } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft, Target, ListChecks, Lightbulb, ExternalLink, Atom,
  CheckCircle2, FlaskConical, Code2, PartyPopper,
} from 'lucide-react'
import { getProjectWorkspace } from '../lib/projectWorkspaces.js'
import { getResearchWorkspace } from '../lib/researchWorkspaces.js'
import { PROJECT_LABS } from '../components/projects/labRegistry.js'
import GuidedCodeTrack from '../components/projects/GuidedCodeTrack.jsx'
import ResearchWorkspace from './ResearchWorkspace.jsx'
import RichMathText, { MathContent } from '../components/RichMathText.jsx'

function NotFoundBrief() {
  return (
    <div className="page-container">
      <div className="projects-hero">
        <h1 className="projects-hero-title">Project not found</h1>
        <p className="projects-hero-description">
          This project doesn’t have an interactive environment yet.
        </p>
        <Link to="/projects" className="btn-cta" style={{ marginTop: '1rem' }}>
          <ArrowLeft size={16} /> Back to projects
        </Link>
      </div>
    </div>
  )
}

export default function ProjectWorkspace() {
  const { slug } = useParams()
  const research = getResearchWorkspace(slug)
  if (research) return <ResearchWorkspace data={research} />
  return <ProjectWorkspaceInner key={slug} slug={slug} />
}

function ProjectWorkspaceInner({ slug }) {
  const project = getProjectWorkspace(slug)
  const LabComponent = PROJECT_LABS[slug]

  const [tab, setTab] = useState(() => (LabComponent ? 'lab' : 'code'))
  const [doneSteps, setDoneSteps] = useState({})
  const [completed, setCompleted] = useState(false)

  if (!project) return <NotFoundBrief />

  const objectivesDone = project.objectives.filter((_, i) => doneSteps[i]).length

  function toggleObjective(i) {
    setDoneSteps((prev) => ({ ...prev, [i]: !prev[i] }))
  }

  return (
    <div className={`project-workspace is-${project.level || 'beginner'}`}>
      {/* Header bar */}
      <div className="pw-topbar">
        <Link to="/projects" className="pw-back">
          <ArrowLeft size={15} /> Projects
        </Link>
        <div className="pw-topbar-meta">
          <span className="pw-level-chip">
            <Atom size={13} /> {project.levelLabel}
          </span>
          <span className="pw-tag-chip">{project.tag}</span>
          <span className="pw-estimate">{project.estimate}</span>
        </div>
      </div>

      <div className="pw-split">
        {/* Brief (left) */}
        <aside className="pw-brief">
          <h1 className="pw-title">{project.title}</h1>
          <RichMathText as="p" value={project.summary} className="pw-summary" />

          <div className="pw-concepts">
            {project.concepts.map((c) => (
              <span key={c} className="pw-concept">{c}</span>
            ))}
          </div>

          <section className="pw-block">
            <h2 className="pw-block-title">
              <Target size={16} /> Objectives
              <span className="pw-progress">{objectivesDone}/{project.objectives.length}</span>
            </h2>
            <ul className="pw-objectives">
              {project.objectives.map((obj, i) => (
                <li key={i}>
                  <button
                    type="button"
                    className={`pw-objective${doneSteps[i] ? ' is-done' : ''}`}
                    onClick={() => toggleObjective(i)}
                  >
                    <CheckCircle2 size={16} className="pw-objective-check" />
                    <span><MathContent value={obj} /></span>
                  </button>
                </li>
              ))}
            </ul>
          </section>

          <section className="pw-block">
            <h2 className="pw-block-title"><ListChecks size={16} /> How to run the experiment</h2>
            <ol className="pw-steps">
              {project.steps.map((step, i) => (
                <li key={i} className="pw-step">
                  <span className="pw-step-num">{i + 1}</span>
                  <div>
                    <h3 className="pw-step-title">{step.title}</h3>
                    <RichMathText as="p" value={step.body} className="pw-step-body" />
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <section className="pw-block">
            <h2 className="pw-block-title"><Lightbulb size={16} /> Take it further</h2>
            <ul className="pw-challenges">
              {project.challenges.map((c, i) => <li key={i}><MathContent value={c} /></li>)}
            </ul>
          </section>

          {project.expectedOutput && (
            <section className="pw-block pw-expected">
              <h2 className="pw-block-title">Expected result</h2>
              <RichMathText as="p" value={project.expectedOutput} className="pw-step-body" />
            </section>
          )}

          {project.paper && (
            <a
              className="pw-paper"
              href={`https://arxiv.org/abs/${project.paper.arxiv}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <span className="pw-paper-body">
                <span className="pw-paper-label">Reference paper</span>
                <span className="pw-paper-cite">{project.paper.cite}</span>
                <span className="pw-paper-arxiv">arXiv:{project.paper.arxiv}</span>
              </span>
              <ExternalLink size={14} />
            </a>
          )}
        </aside>

        {/* Workbench (right) */}
        <div className="pw-workbench">
          <div className="pw-tabs" role="tablist">
            {LabComponent && (
              <button
                role="tab"
                aria-selected={tab === 'lab'}
                className={`pw-tab${tab === 'lab' ? ' is-active' : ''}`}
                onClick={() => setTab('lab')}
              >
                <FlaskConical size={15} /> Lab
                <span className="pw-tab-sub">explore</span>
              </button>
            )}
            <button
              role="tab"
              aria-selected={tab === 'code'}
              className={`pw-tab${tab === 'code' ? ' is-active' : ''}`}
              onClick={() => setTab('code')}
            >
              <Code2 size={15} /> Code
              <span className="pw-tab-sub">build it</span>
              {completed && <CheckCircle2 size={14} className="pw-tab-done" />}
            </button>
          </div>

          <div className="pw-tabpanel">
            {tab === 'lab' && LabComponent && (
              <Suspense fallback={<div className="pw-lab-loading" style={{ padding: 'var(--space-md)' }}>Loading lab…</div>}>
                <LabComponent />
              </Suspense>
            )}
            {tab === 'code' && (
              project.codeTrack
                ? <GuidedCodeTrack steps={project.codeTrack} onComplete={() => setCompleted(true)} />
                : <p className="compiler-placeholder" style={{ padding: 'var(--space-md)' }}>No code track for this project yet.</p>
            )}
          </div>

          {completed && (
            <div className="pw-complete-banner">
              <PartyPopper size={16} /> Experiment complete. You built and verified a working {project.title}.
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
