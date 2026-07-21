import { useState, Suspense } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft, Target, ListChecks, Lightbulb, ExternalLink, Atom,
  CheckCircle2, FlaskConical, Code2, PartyPopper, Beaker, Sparkles,
  Clock, FileText,
} from 'lucide-react'
import { getProjectWorkspace } from '../lib/projectWorkspaces.js'
import { getResearchWorkspace } from '../lib/researchWorkspaces.js'
import { PROJECT_LABS } from '../components/projects/labRegistry.js'
import GuidedCodeTrack from '../components/projects/GuidedCodeTrack.jsx'
import ResearchWorkspace from './ResearchWorkspace.jsx'
import RichMathText, { MathContent } from '../components/RichMathText.jsx'
// The not-found fallback below is styled as part of the practicals page.
import './Projects.css'

function NotFoundBrief() {
  return (
    <div className="practicals-notfound">
      <h1>No workspace at this address</h1>
      <p>
        This practical doesn’t have an interactive environment yet. The rest of
        the schedule is on the practicals page.
      </p>
      <Link to="/projects" className="practicals-back">
        <ArrowLeft size={16} /> Back to the practicals
      </Link>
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
      {/* Spec strip */}
      <div className="pw-topbar">
        <Link to="/projects" className="pw-back">
          <ArrowLeft size={15} /> All projects
        </Link>
        <div className="pw-topbar-meta">
          <span className="pw-level-chip">
            <Atom size={13} /> {project.levelLabel}
          </span>
          <span className="pw-tag-chip">{project.tag}</span>
          <span className="pw-estimate"><Clock size={12} /> {project.estimate}</span>
        </div>
      </div>

      <div className="pw-split">
        {/* Brief (left) — a build spec that reads top-to-bottom */}
        <aside className="pw-brief">
          <header className="pw-brief-head">
            <p className="pw-eyebrow"><Beaker size={12} /> {project.levelLabel} build brief</p>
            <h1 className="pw-title">{project.title}</h1>
            <RichMathText as="p" value={project.summary} className="pw-summary" />
            <div className="pw-concepts">
              {project.concepts.map((c) => (
                <span key={c} className="pw-concept">{c}</span>
              ))}
            </div>
          </header>

          <div className="pw-log">
            <section className="pw-block">
              <h2 className="pw-block-title">
                <span className="pw-block-node"><Target size={14} /></span>
                <span className="pw-block-label">Objectives</span>
                <span className="pw-progress">{objectivesDone}/{project.objectives.length}</span>
              </h2>
              <ul className="pw-objectives">
                {project.objectives.map((obj, i) => (
                  <li key={i}>
                    <button
                      type="button"
                      className={`pw-objective${doneSteps[i] ? ' is-done' : ''}`}
                      onClick={() => toggleObjective(i)}
                      aria-pressed={Boolean(doneSteps[i])}
                    >
                      <CheckCircle2 size={16} className="pw-objective-check" />
                      <span><MathContent value={obj} /></span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>

            <section className="pw-block">
              <h2 className="pw-block-title">
                <span className="pw-block-node"><ListChecks size={14} /></span>
                <span className="pw-block-label">Procedure</span>
              </h2>
              <ol className="pw-steps">
                {project.steps.map((step, i) => (
                  <li key={i} className="pw-step">
                    <span className="pw-step-num">{i + 1}</span>
                    <div className="pw-step-copy">
                      <h3 className="pw-step-title">{step.title}</h3>
                      <RichMathText as="p" value={step.body} className="pw-step-body" />
                    </div>
                  </li>
                ))}
              </ol>
            </section>

            <section className="pw-block">
              <h2 className="pw-block-title">
                <span className="pw-block-node"><Lightbulb size={14} /></span>
                <span className="pw-block-label">Take it further</span>
              </h2>
              <ul className="pw-challenges">
                {project.challenges.map((c, i) => <li key={i}><MathContent value={c} /></li>)}
              </ul>
            </section>

            {project.expectedOutput && (
              <section className="pw-block pw-expected">
                <h2 className="pw-block-title">
                  <span className="pw-block-node"><Sparkles size={14} /></span>
                  <span className="pw-block-label">Expected result</span>
                </h2>
                <RichMathText as="p" value={project.expectedOutput} className="pw-step-body" />
              </section>
            )}

            {project.paper && (
              <section className="pw-block">
                <h2 className="pw-block-title">
                  <span className="pw-block-node"><FileText size={14} /></span>
                  <span className="pw-block-label">Reference paper</span>
                </h2>
                <a
                  className="pw-paper"
                  href={`https://arxiv.org/abs/${project.paper.arxiv}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span className="pw-paper-body">
                    <span className="pw-paper-cite">{project.paper.cite}</span>
                    <span className="pw-paper-arxiv">arXiv:{project.paper.arxiv}</span>
                  </span>
                  <ExternalLink size={14} />
                </a>
              </section>
            )}
          </div>
        </aside>

        {/* Workbench (right) — the live instrument */}
        <div className="pw-workbench">
          <div className="pw-bezel">
            <span className="pw-bezel-label"><span className="pw-bezel-dot" /> Workbench</span>
            <span className="pw-bezel-readout">
              {tab === 'lab' ? 'Interactive lab' : 'Guided build'}
            </span>
          </div>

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
              <PartyPopper size={16} /> Build complete — you shipped a working {project.title}.
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
