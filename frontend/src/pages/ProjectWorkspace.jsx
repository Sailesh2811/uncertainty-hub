import { useState, useMemo, useRef, useEffect, Suspense } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft, ArrowRight, Target, ListChecks, Lightbulb, ExternalLink, Atom,
  CheckCircle2, Circle, FlaskConical, Code2, PartyPopper, Beaker, Sparkles,
  Clock, FileText, GripVertical, BookOpen,
} from 'lucide-react'
import { loadProjectWorkspace } from '../lib/projectWorkspaces.js'
import { getResearchWorkspace } from '../lib/researchWorkspaces.js'
import { PROJECT_LABS } from '../components/projects/labRegistry.js'
import GuidedCodeTrack from '../components/projects/GuidedCodeTrack.jsx'
import AttachedNotes from '../components/notebook/AttachedNotes.jsx'
import ResearchWorkspace from './ResearchWorkspace.jsx'
import Paywall from '../components/Paywall.jsx'
import { opensProject, useEntitlements } from '../lib/entitlements.js'
import { useSessionUser } from '../lib/useSessionUser.js'
import RichMathText, { MathContent } from '../components/RichMathText.jsx'
// The not-found fallback below is styled as part of the practicals page.
import '../components/notebook/notebook.css'
import '../components/projects/labs.css'
import './compiler.css'
import './Projects.css'

// Default share of the split given to the brief, and the clamp that keeps
// neither panel from collapsing to an unusable width while dragging.
const DEFAULT_BRIEF_PCT = 44
const MIN_BRIEF_PCT = 30
const MAX_BRIEF_PCT = 64
// Snap presets — the three ratios people actually want.
const PRESETS = [
  { key: 'theory', label: 'Theory', pct: 60 },
  { key: 'even', label: 'Even', pct: 50 },
  { key: 'lab', label: 'Lab', pct: 34 },
]

function NotFoundBrief() {
  return (
    <div className="practicals-notfound">
      <h1>No workspace at this address</h1>
      <p>
        This practical doesn't have an interactive environment yet. The rest of
        the schedule is on the practicals page.
      </p>
      <Link to="/projects" className="practicals-back">
        <ArrowLeft size={16} /> Back to the practicals
      </Link>
    </div>
  )
}

// Shown for the one frame it takes the brief's chunk to arrive. Deliberately
// the same skeleton language as the route fallback in App.jsx, so a slow
// network reads as one continuous load rather than two different waits.
function BriefSkeleton() {
  return (
    <div className="practicals-notfound" aria-busy="true" aria-label="Loading project">
      <div className="skeleton-line skeleton-text" />
      <div className="skeleton-line skeleton-text" />
      <div className="skeleton-line skeleton-text-mid" />
    </div>
  )
}

export default function ProjectWorkspace() {
  const { slug } = useParams()
  const user = useSessionUser()
  // Past the free ones (two a stage, one research studio), a project is Pro or
  // bought with credits (0017). The brief ships in the bundle, so this is the
  // page's gate; the server's is that a locked project's progress is refused.
  const { ent, error } = useEntitlements(user)
  const opens = opensProject(ent, slug)
  if (opens === null && !error) return <BriefSkeleton />
  if (opens === false) {
    return (
      <Paywall
        kind="project"
        item={slug}
        title="This project is part of Pro"
        itemLabel="this project"
      />
    )
  }

  const research = getResearchWorkspace(slug)
  if (research) return <ResearchWorkspace data={research} />
  return <ProjectWorkspaceInner key={slug} slug={slug} />
}

function ProjectWorkspaceInner({ slug }) {
  // Briefs are fetched per slug rather than bundled together: the full set is
  // hundreds of kilobytes of prose and validators, and a reader opens one.
  // The resolved slug is stored alongside the brief so a result that lands
  // after the slug changed is recognised as stale rather than rendered.
  const [loaded, setLoaded] = useState(null)
  const LabComponent = PROJECT_LABS[slug]

  const [tab, setTab] = useState(() => (LabComponent ? 'lab' : 'code'))
  const [doneSteps, setDoneSteps] = useState({})
  const [completed, setCompleted] = useState(false)
  // Below 900px the two panes stack, and the workbench used to sit under the
  // whole brief: a phone reader scrolled past every section to reach the lab.
  // There, only one pane shows at a time behind a two-way switch. Desktop
  // ignores this, since both panes are always visible side by side.
  const [mobilePane, setMobilePane] = useState('brief')

  // Resizable split — pure UI state, nothing persisted server-side.
  const splitRef = useRef(null)
  const [briefPct, setBriefPct] = useState(DEFAULT_BRIEF_PCT)
  const [dragging, setDragging] = useState(false)

  // While dragging, listen on the window so the pointer can leave the divider;
  // the effect's cleanup removes the listeners and restores the cursor, which
  // also covers an unmount mid-drag.
  useEffect(() => {
    if (!dragging) return undefined
    const onMove = (e) => {
      if (!splitRef.current) return
      const rect = splitRef.current.getBoundingClientRect()
      const pct = ((e.clientX - rect.left) / rect.width) * 100
      setBriefPct(Math.max(MIN_BRIEF_PCT, Math.min(MAX_BRIEF_PCT, pct)))
    }
    const onUp = () => setDragging(false)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    document.body.style.cursor = 'col-resize'
    document.body.style.userSelect = 'none'
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      document.body.style.cursor = ''
      document.body.style.userSelect = ''
    }
  }, [dragging])

  useEffect(() => {
    let cancelled = false
    loadProjectWorkspace(slug).then((data) => {
      if (!cancelled) setLoaded({ slug, project: data })
    })
    return () => { cancelled = true }
  }, [slug])

  if (loaded?.slug !== slug) return <BriefSkeleton />
  const project = loaded.project
  if (!project) return <NotFoundBrief />

  // Progress counts procedure steps, not objectives: a step is something the
  // reader does and can tick off, while an objective states what they will be
  // able to do, and ticking one off by hand meant nothing.
  const stepsDone = project.steps.filter((_, i) => doneSteps[i]).length
  const stepsTotal = project.steps.length
  const stepsPct = stepsTotal ? Math.round((stepsDone / stepsTotal) * 100) : 0

  function toggleStep(i) {
    setDoneSteps((prev) => ({ ...prev, [i]: !prev[i] }))
  }

  const hasWorkbench = (key) => (key === 'lab' ? Boolean(LabComponent) : key === 'code')
  function openWorkbench(key) {
    if (!hasWorkbench(key)) return
    setTab(key)
    setMobilePane('workbench')
  }

  const activePreset = PRESETS.reduce(
    (best, p) => (Math.abs(p.pct - briefPct) < Math.abs(best.pct - briefPct) ? p : best),
    PRESETS[0],
  )
  const presetIsActive = (p) => Math.abs(p.pct - briefPct) < 2.5 && activePreset.key === p.key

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

      <div className="pw-pane-switch" role="tablist" aria-label="Show">
        <button
          type="button"
          role="tab"
          aria-selected={mobilePane === 'brief'}
          className={`pw-pane-btn${mobilePane === 'brief' ? ' is-active' : ''}`}
          onClick={() => setMobilePane('brief')}
        >
          <BookOpen size={14} /> Guide
          <span className="pw-pane-count">{stepsDone}/{stepsTotal}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mobilePane === 'workbench'}
          className={`pw-pane-btn${mobilePane === 'workbench' ? ' is-active' : ''}`}
          onClick={() => setMobilePane('workbench')}
        >
          <FlaskConical size={14} /> Workbench
        </button>
      </div>

      <div
        className={`pw-split shows-${mobilePane}`}
        ref={splitRef}
        style={{ '--pw-brief-w': `${briefPct}%` }}
      >
        {/* Brief (left) — instructions, organised as switchable sections */}
        <BriefPane
          project={project}
          doneSteps={doneSteps}
          toggleStep={toggleStep}
          stepsDone={stepsDone}
          stepsTotal={stepsTotal}
          stepsPct={stepsPct}
          hasWorkbench={hasWorkbench}
          openWorkbench={openWorkbench}
          presets={PRESETS}
          presetIsActive={presetIsActive}
          onPreset={(pct) => setBriefPct(pct)}
        />

        {/* Draggable divider */}
        <div
          className="pw-divider"
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize the panels"
          onPointerDown={(e) => { e.preventDefault(); setDragging(true) }}
          onDoubleClick={() => setBriefPct(DEFAULT_BRIEF_PCT)}
          title="Drag to resize · double-click to reset"
        >
          <span className="pw-divider-grip"><GripVertical size={14} /></span>
        </div>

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
              <PartyPopper size={16} /> Build complete. You built a working {project.title}.
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

/* ── Brief pane: a compact pinned header, three section tabs, one scrolling body.
   It used to be six tabs (Objectives, Procedure, Take further, Result, Paper,
   Notes), and three of them held one paragraph or one link each. What a
   reader needs while working is one Guide: what the project is, what they will
   be able to do, the steps, and what a correct result looks like. The extras
   share one tab, and notes keep their own. ── */
const WORKBENCH_LABEL = { lab: 'Try it in the Lab', code: 'Build it in Code' }

function BriefPane({
  project, doneSteps, toggleStep,
  stepsDone, stepsTotal, stepsPct,
  hasWorkbench, openWorkbench,
  presets, presetIsActive, onPreset,
}) {
  const hasFurther = Boolean(project.challenges?.length || project.paper)
  const sections = useMemo(() => ([
    { key: 'guide', label: 'Guide', show: true },
    { key: 'further', label: 'Go further', show: hasFurther },
    // Always shown: an empty notes tab is still the affordance that tells
    // someone they can keep a lab record here at all.
    { key: 'notes', label: 'Notes', show: true },
  ].filter((s) => s.show)), [hasFurther])

  const [active, setActive] = useState('guide')
  const bodyRef = useRef(null)

  const go = (key) => {
    setActive(key)
    if (bodyRef.current) bodyRef.current.scrollTop = 0
  }

  return (
    <aside className="pw-brief">
      <header className="pw-brief-header">
        <p className="pw-eyebrow"><Beaker size={12} /> {project.levelLabel} project</p>
        <h1 className="pw-title">{project.title}</h1>
        <div className="pw-concepts">
          {project.concepts.map((c) => (
            <span key={c} className="pw-concept">{c}</span>
          ))}
        </div>

        <div className="pw-brief-meta">
          <div className="pw-progress-inline" title={`${stepsDone} of ${stepsTotal} steps done`}>
            <span className="pw-progress-inline-label">Steps</span>
            <span className="pw-progress-inline-track" aria-hidden="true">
              <span className="pw-progress-inline-fill" style={{ width: `${stepsPct}%` }} />
            </span>
            <span className="pw-progress-inline-count">{stepsDone}/{stepsTotal}</span>
          </div>
          <div className="pw-presets" role="group" aria-label="Panel width">
            {presets.map((p) => (
              <button
                key={p.key}
                type="button"
                className={`pw-preset${presetIsActive(p) ? ' is-active' : ''}`}
                onClick={() => onPreset(p.pct)}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      <nav className="pw-brief-tabs" role="tablist" aria-label="Sections of the brief">
        {sections.map((s) => (
          <button
            key={s.key}
            role="tab"
            aria-selected={active === s.key}
            className={`pw-brief-tab${active === s.key ? ' is-active' : ''}`}
            onClick={() => go(s.key)}
          >
            {s.label}
            {s.key === 'guide' && (
              <span className="pw-brief-tab-badge">{stepsDone}/{stepsTotal}</span>
            )}
          </button>
        ))}
      </nav>

      <div className="pw-brief-body" ref={bodyRef}>
        {active === 'guide' && (
          <>
            <section className="pw-section">
              <RichMathText as="p" value={project.summary} className="pw-summary" />
            </section>

            <section className="pw-section">
              <h2 className="pw-section-title"><Target size={15} /> By the end you can</h2>
              <ul className="pw-goals">
                {project.objectives.map((obj, i) => (
                  <li key={i}><MathContent value={obj} /></li>
                ))}
              </ul>
            </section>

            <section className="pw-section">
              <h2 className="pw-section-title">
                <ListChecks size={15} /> Steps
                <span className="pw-progress">{stepsDone}/{stepsTotal}</span>
              </h2>
              <ol className="pw-steps">
                {project.steps.map((step, i) => (
                  <li key={i} className={`pw-step${doneSteps[i] ? ' is-done' : ''}`}>
                    <span className="pw-step-num" aria-hidden="true">
                      {doneSteps[i] ? <CheckCircle2 size={15} /> : i + 1}
                    </span>
                    <div className="pw-step-copy">
                      <h3 className="pw-step-title">{step.title}</h3>
                      <RichMathText as="p" value={step.body} className="pw-step-body" />
                      <div className="pw-step-actions">
                        {step.workbench && hasWorkbench(step.workbench) && (
                          <button
                            type="button"
                            className="pw-step-link"
                            onClick={() => openWorkbench(step.workbench)}
                          >
                            {WORKBENCH_LABEL[step.workbench]} <ArrowRight size={13} />
                          </button>
                        )}
                        <button
                          type="button"
                          className={`pw-step-check${doneSteps[i] ? ' is-done' : ''}`}
                          onClick={() => toggleStep(i)}
                          aria-pressed={Boolean(doneSteps[i])}
                        >
                          {doneSteps[i] ? <CheckCircle2 size={13} /> : <Circle size={13} />}
                          {doneSteps[i] ? 'Done' : 'Mark done'}
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            </section>

            {project.expectedOutput && (
              <section className="pw-section pw-expected">
                <h2 className="pw-section-title"><Sparkles size={15} /> What a correct result looks like</h2>
                <RichMathText as="p" value={project.expectedOutput} className="pw-step-body" />
              </section>
            )}
          </>
        )}

        {active === 'further' && hasFurther && (
          <>
            {Boolean(project.challenges?.length) && (
              <section className="pw-section">
                <h2 className="pw-section-title"><Lightbulb size={15} /> Challenges</h2>
                <ul className="pw-challenges">
                  {project.challenges.map((c, i) => <li key={i}><MathContent value={c} /></li>)}
                </ul>
              </section>
            )}
            {project.paper && (
              <section className="pw-section">
                <h2 className="pw-section-title"><FileText size={15} /> Reference paper</h2>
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
          </>
        )}

        {active === 'notes' && (
          <section className="pw-section">
            <AttachedNotes
              kind="project"
              id={project.slug}
              project={project}
              // The first guided step's starter code, so a note begun here
              // arrives with something runnable rather than an empty block.
              code={project.codeTrack?.[0]?.code}
            />
          </section>
        )}
      </div>
    </aside>
  )
}
