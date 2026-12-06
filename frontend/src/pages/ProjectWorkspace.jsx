import { useState, useMemo, useRef, useEffect, useCallback, Suspense } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft, ArrowRight, Target, ListChecks, Lightbulb, ExternalLink,
  CheckCircle2, FlaskConical, Code2, Sparkles,
  Clock, FileText,
} from 'lucide-react'
import { loadProjectWorkspace } from '../lib/projectWorkspaces.js'
import { getResearchWorkspace } from '../lib/researchWorkspaces.js'
import { PROJECT_LABS } from '../components/projects/labRegistry.js'
import { LabTasksContext } from '../components/projects/labTasks.js'
import GuidedCodeTrack from '../components/projects/GuidedCodeTrack.jsx'
import { SplitDivider, PresetButtons, PaneSwitch, SmallScreenNote, TabStrip } from '../components/projects/WorkspaceShell.jsx'
import { useSplit, tabPanelProps, useVisited, useRailProgress, useRangeFill } from '../components/projects/workspaceState.js'
import AttachedNotes from '../components/notebook/AttachedNotes.jsx'
import ResearchWorkspace from './ResearchWorkspace.jsx'
import Paywall from '../components/Paywall.jsx'
import StatusMessage from '../components/ui/StatusMessage.jsx'
import { lockOf, opensProject, useEntitlements } from '../lib/entitlements.js'
import { useSessionUser } from '../lib/useSessionUser.js'
import { friendlyError } from '../lib/apiError.js'
import {
  loadProjectProgress, saveProjectProgress, readLocalSteps, writeLocalSteps, stepIds, parseStepIds,
  autoDoneSteps,
} from '../lib/projectProgress.js'
import RichMathText, { MathContent } from '../components/RichMathText.jsx'
// The not-found fallback below is styled as part of the practicals page.
import '../components/notebook/notebook.css'
import '../components/projects/labs.css'
import './compiler.css'
import './Projects.css'

function NotFoundBrief() {
  return (
    <div className="practicals-notfound">
      <h1>No project at this address</h1>
      <p>
        This link does not match any of the guided projects. Every project is
        listed on the projects page.
      </p>
      <Link to="/projects" className="btn-secondary">
        <ArrowLeft size={16} aria-hidden="true" /> All projects
      </Link>
    </div>
  )
}

// Shown for the one frame it takes the brief's chunk to arrive. Deliberately
// the same skeleton language as the route fallback in App.jsx, so a slow
// network reads as one continuous load rather than two different waits.
function BriefSkeleton() {
  return (
    <div className="practicals-notfound" role="status" aria-busy="true">
      <span className="sr-only">Loading the project.</span>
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
  // bought with credits (0017). This check only saves a round trip: the brief
  // comes from /api/projects/<slug>/brief, which refuses a locked project, and
  // the server refuses its progress too. Research studios still ship in the
  // bundle (lib/researchWorkspaces.js), so for them this is the only gate.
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
  return <ProjectWorkspaceInner key={slug} slug={slug} signedIn={Boolean(user)} />
}

/**
 * Which steps are finished, kept in this browser and on the account.
 *
 * Local first: the browser copy is read at once and written on every change,
 * so nothing waits on the network. The account copy is read once; until that
 * read lands nothing is sent, because a save replaces the stored list and an
 * early one would erase steps finished on another device. If the read fails,
 * saving stays off and the page says so, rather than overwrite what it could
 * not see.
 */
function useStepProgress(slug, project, signedIn) {
  const codeCount = project?.codeTrack?.length ?? 0
  const [steps, setSteps] = useState(() => parseStepIds(readLocalSteps(slug)))
  const [sync, setSync] = useState(signedIn ? 'loading' : 'off') // loading | ready | saving | saved | error | load-error | off
  const [syncError, setSyncError] = useState('')
  const [loadAttempt, setLoadAttempt] = useState(0)
  const dirty = useRef(false)

  useEffect(() => {
    if (!signedIn) return undefined
    let alive = true
    loadProjectProgress(slug)
      .then((row) => {
        if (!alive) return
        const remote = parseStepIds(row?.completed_steps)
        setSteps((local) => ({
          guide: { ...remote.guide, ...local.guide },
          code: new Set([...remote.code, ...local.code]),
        }))
        setSync('ready')
      })
      .catch((err) => {
        if (!alive) return
        setSyncError(friendlyError(err, 'Could not load your saved progress for this project.'))
        setSync('load-error')
      })
    return () => { alive = false }
  }, [slug, signedIn, loadAttempt])

  const codePassed = useMemo(
    () => Array.from({ length: codeCount }, (_, i) => steps.code.has(i)),
    [steps, codeCount],
  )
  const ids = useMemo(() => stepIds(steps.guide, codePassed), [steps, codePassed])
  const allCodePassed = codeCount > 0 && codePassed.every(Boolean)
  const [saveAttempt, setSaveAttempt] = useState(0)

  // The browser copy, on every change.
  useEffect(() => { writeLocalSteps(slug, ids) }, [slug, ids])

  // The account copy, shortly after a change the reader made.
  const canSave = sync !== 'loading' && sync !== 'load-error' && sync !== 'off'
  const idsKey = ids.join(',')
  useEffect(() => {
    if (!canSave || !dirty.current) return undefined
    const t = setTimeout(() => {
      setSync('saving')
      saveProjectProgress(slug, { completedSteps: ids, ...(allCodePassed ? { completed: true } : {}) })
        .then(() => setSync('saved'))
        .catch((err) => {
          setSyncError(friendlyError(err, 'Could not save your progress to your account.'))
          setSync('error')
        })
    }, 700)
    return () => clearTimeout(t)
  }, [idsKey, canSave, saveAttempt]) // eslint-disable-line react-hooks/exhaustive-deps

  // Guide steps are finished by the work, never by hand (autoDoneSteps), and
  // once finished they stay finished.
  function markGuide(indices) {
    dirty.current = true
    setSteps((prev) => {
      const guide = { ...prev.guide }
      indices.forEach((i) => { guide[i] = true })
      return { ...prev, guide }
    })
  }
  function setCodePassed(next) {
    dirty.current = true
    setSteps((prev) => ({ ...prev, code: new Set(next.flatMap((p, i) => (p ? [i] : []))) }))
  }

  return {
    guideDone: steps.guide, markGuide, codePassed, setCodePassed, allCodePassed,
    sync, syncError,
    retryLoad: () => { setSync('loading'); setLoadAttempt((n) => n + 1) },
    retrySave: () => { dirty.current = true; setSaveAttempt((n) => n + 1) },
  }
}

function ProjectWorkspaceInner({ slug, signedIn }) {
  // The brief is fetched from the API per slug (and its validators as one
  // small chunk), so only an account that has the project receives its text.
  // The resolved slug is stored alongside the brief so a result that lands
  // after the slug changed is recognised as stale rather than rendered.
  const [loaded, setLoaded] = useState(null)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let cancelled = false
    loadProjectWorkspace(slug).then(
      (data) => { if (!cancelled) setLoaded({ slug, project: data }) },
      // A chunk that fails to load (offline, or a deploy replaced it) used to
      // leave the skeleton up for ever.
      (err) => { if (!cancelled) setLoaded({ slug, error: err }) },
    )
    return () => { cancelled = true }
  }, [slug, attempt])

  if (loaded?.slug !== slug) return <BriefSkeleton />
  // The server is the authority on the brief: the page gate above can be
  // stale (a cached entitlement, a lapsed plan), and then the API's 402 is
  // what the reader sees.
  const lock = lockOf(loaded.error)
  if (lock) {
    return (
      <Paywall
        kind={lock.kind}
        item={lock.item}
        title="This project is part of Pro"
        itemLabel="this project"
        onUnlocked={() => { setLoaded(null); setAttempt((n) => n + 1) }}
      />
    )
  }
  if (loaded.error) {
    return (
      <div className="practicals-notfound">
        <h1>This project did not load</h1>
        <StatusMessage kind="error" onRetry={() => { setLoaded(null); setAttempt((n) => n + 1) }}>
          {navigator.onLine === false
            ? 'You are offline. Reconnect and try again.'
            : 'The project files could not be fetched. This can happen right after the site updates; trying again usually fixes it.'}
        </StatusMessage>
      </div>
    )
  }
  if (!loaded.project) return <NotFoundBrief />
  return <Workspace slug={slug} project={loaded.project} signedIn={signedIn} />
}

function SyncNote({ progress }) {
  const { sync, syncError, retryLoad, retrySave } = progress
  if (sync === 'load-error' || sync === 'error') {
    return (
      <p className="pw-sync is-error" role="alert">
        {syncError} {sync === 'error' ? 'Your steps are kept in this browser.' : 'Changes here are kept in this browser only.'}{' '}
        <button type="button" className="btn-quiet btn-sm" onClick={sync === 'error' ? retrySave : retryLoad}>
          Try again
        </button>
      </p>
    )
  }
  return (
    <p className="pw-sync" role="status">
      {sync === 'saving' ? 'Saving to your account' : sync === 'saved' ? 'Saved to your account' : ''}
    </p>
  )
}

function Workspace({ slug, project, signedIn }) {
  const LabComponent = PROJECT_LABS[slug]
  const [tab, setTab] = useState(() => (LabComponent ? 'lab' : 'code'))
  const visited = useVisited(tab)
  // Below 900px only one pane shows at a time behind a two-way switch; the
  // workbench used to sit under the whole brief, so a phone reader scrolled
  // past every section to reach the lab. Desktop ignores this.
  const [mobilePane, setMobilePane] = useState('brief')
  const split = useSplit()
  const progress = useStepProgress(slug, project, signedIn)
  const [railRef, labFraction] = useRailProgress()
  const fillRef = useRangeFill()
  const labRef = useCallback((node) => { railRef(node); fillRef(node) }, [railRef, fillRef])
  // Milestones the bench reports for itself (labTasks.js). They only add up.
  const [labTasks, setLabTasks] = useState(() => new Set())
  const reportLabTasks = useCallback((keys) => {
    setLabTasks((prev) => (keys.every((k) => prev.has(k)) ? prev : new Set([...prev, ...keys])))
  }, [])

  // Tick off every guide step the reader's work has finished: code checks
  // passed, lab stages reached. Only steps not yet marked are sent, so this
  // settles after one pass.
  const codeCount = project.codeTrack?.length ?? 0
  const codeFraction = codeCount ? progress.codePassed.filter(Boolean).length / codeCount : 0
  const { guideDone, markGuide } = progress
  useEffect(() => {
    const auto = autoDoneSteps(project.steps, {
      codeFraction, labFraction, hasLab: Boolean(LabComponent), codePassed: progress.codePassed, labTasks,
    })
    const fresh = auto.flatMap((d, i) => (d && !guideDone[i] ? [i] : []))
    if (fresh.length) markGuide(fresh)
  }, [project.steps, codeFraction, labFraction, labTasks, guideDone, LabComponent]) // eslint-disable-line react-hooks/exhaustive-deps

  // Progress counts procedure steps, not objectives: a step is something the
  // reader does and can tick off, while an objective states what they will be
  // able to do, and ticking one off by hand meant nothing.
  const stepsDone = project.steps.filter((_, i) => progress.guideDone[i]).length
  const stepsTotal = project.steps.length

  const hasWorkbench = (key) => (key === 'lab' ? Boolean(LabComponent) : key === 'code')
  function openWorkbench(key) {
    if (!hasWorkbench(key)) return
    setTab(key)
    setMobilePane('workbench')
    // Move focus to the tab it opened, so a keyboard or screen-reader user
    // lands where the content changed instead of staying on the step.
    requestAnimationFrame(() => document.getElementById(`pw-wb-tab-${key}`)?.focus())
  }

  const workbenchTabs = [
    ...(LabComponent ? [{ key: 'lab', label: 'Lab', sub: 'explore', Icon: FlaskConical }] : []),
    { key: 'code', label: 'Code', sub: 'build it', Icon: Code2 },
  ]

  return (
    <div className={`project-workspace is-${project.level || 'beginner'}`}>
      {/* Spec strip */}
      <div className="pw-topbar">
        <Link to="/projects" className="redirect-link redirect-link--back redirect-chip--sm pw-back">
          <ArrowLeft size={15} aria-hidden="true" /> All projects
        </Link>
        <div className="pw-topbar-meta">
          <span className="pw-level-chip">{project.levelLabel}</span>
          <span className="pw-tag-chip">{project.tag}</span>
          {project.estimate && (
            <span className="pw-estimate">
              <Clock size={12} aria-hidden="true" /> <span className="sr-only">Estimated time:</span> {project.estimate}
            </span>
          )}
          {/* The width presets are a control over the whole page, so they sit
              in the page's bar and leave the guide's header to the title. */}
          <PresetButtons split={split} />
        </div>
      </div>

      <SmallScreenNote />
      <PaneSwitch
        pane={mobilePane}
        onChange={setMobilePane}
        briefCount={`${stepsDone}/${stepsTotal}`}
      />

      <div
        className={`pw-split shows-${mobilePane}`}
        style={{ '--pw-brief-w': `${split.briefPct}%` }}
      >
        <BriefPane
          project={project}
          progress={progress}
          stepsDone={stepsDone}
          stepsTotal={stepsTotal}
          hasWorkbench={hasWorkbench}
          openWorkbench={openWorkbench}
        />

        <SplitDivider split={split} controls="pw-brief" />

        {/* Workbench (right): the live instrument */}
        <section className="pw-workbench" aria-label="Workbench">
          <TabStrip
            className="pw-tabs"
            tabClassName="pw-tab"
            label="Workbench"
            idPrefix="pw-wb"
            tabs={workbenchTabs}
            value={tab}
            onChange={setTab}
            renderTab={(t) => (
              <>
                <t.Icon size={15} aria-hidden="true" /> {t.label}
                <span className="pw-tab-sub">{t.sub}</span>
                {t.key === 'code' && progress.allCodePassed && (
                  <>
                    <CheckCircle2 size={14} className="pw-tab-done" aria-hidden="true" />
                    <span className="sr-only"> (complete)</span>
                  </>
                )}
              </>
            )}
          />

          {/* Each panel mounts the first time it is opened and then stays,
              hidden, so switching tabs keeps the code and the lab's state. */}
          {LabComponent && visited.has('lab') && (
            <div className="pw-tabpanel" ref={labRef} {...tabPanelProps('pw-wb', 'lab', tab === 'lab')}>
              <Suspense fallback={<StatusMessage kind="loading">Loading the lab.</StatusMessage>}>
                <LabTasksContext.Provider value={reportLabTasks}>
                  <LabComponent />
                </LabTasksContext.Provider>
              </Suspense>
            </div>
          )}
          {visited.has('code') && (
            <div className="pw-tabpanel" {...tabPanelProps('pw-wb', 'code', tab === 'code')}>
              {project.codeTrack
                ? (
                  <GuidedCodeTrack
                    steps={project.codeTrack}
                    slug={slug}
                    passed={progress.codePassed}
                    onPassedChange={progress.setCodePassed}
                  />
                )
                : <StatusMessage kind="empty">This project has no code track yet. The lab is the whole build.</StatusMessage>}
            </div>
          )}

          <div role="status" aria-live="polite">
            {progress.allCodePassed && (
              <div className="pw-complete-banner">
                <CheckCircle2 size={16} aria-hidden="true" /> Build complete: every code step passed for {project.title}.
              </div>
            )}
          </div>
        </section>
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
  project, progress, stepsDone, stepsTotal,
  hasWorkbench, openWorkbench,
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
  const { guideDone } = progress
  // The step to do now: the first one the work has not finished yet.
  const currentStep = project.steps.findIndex((_, i) => !guideDone[i])

  const go = (key) => {
    setActive(key)
    const body = bodyRef.current
    if (!body) return
    body.scrollTop = 0
    // On short screens the whole pane scrolls instead (labs.css), so the new
    // tab opens at its top, just under the pinned tab row.
    const pane = body.closest('.pw-brief')
    const head = pane?.querySelector('.pw-brief-header')
    if (pane && head && pane.scrollTop > head.offsetHeight) pane.scrollTop = head.offsetHeight
  }

  return (
    <aside className="pw-brief" id="pw-brief" aria-label="Project guide">
      <header className="pw-brief-header">
        <h1 className="pw-title">{project.title}</h1>

        <div className="pw-brief-meta">
          <div className="pw-progress-inline">
            <span className="pw-progress-inline-label" id="pw-steps-label">Steps done</span>
            <span
              className="pw-progress-inline-track"
              role="progressbar"
              aria-labelledby="pw-steps-label"
              aria-valuemin={0}
              aria-valuemax={stepsTotal}
              aria-valuenow={stepsDone}
              aria-valuetext={`${stepsDone} of ${stepsTotal} steps done`}
            >
              <span
                className="pw-progress-inline-fill"
                style={{ transform: `scaleX(${stepsTotal ? stepsDone / stepsTotal : 0})` }}
              />
            </span>
            <span className="pw-progress-inline-count" aria-hidden="true">{stepsDone}/{stepsTotal}</span>
          </div>
        </div>
        <SyncNote progress={progress} />
      </header>

      <TabStrip
        className="pw-brief-tabs"
        tabClassName="pw-brief-tab"
        label="Sections of the brief"
        idPrefix="pw-brief"
        tabs={sections}
        value={active}
        onChange={go}
      />

      <div className="pw-brief-body" ref={bodyRef} {...tabPanelProps('pw-brief', active, true)} tabIndex={0}>
        {active === 'guide' && (
          <>
            <section className="pw-section">
              <RichMathText as="p" value={project.summary} className="pw-summary" />
              {Boolean(project.concepts?.length) && (
                <ul className="pw-concepts" aria-label="Concepts">
                  {project.concepts.map((c) => (
                    <li key={c} className="pw-concept">{c}</li>
                  ))}
                </ul>
              )}
            </section>

            <section className="pw-section">
              <h2 className="pw-section-title"><Target size={15} aria-hidden="true" /> By the end you can</h2>
              <ul className="pw-goals">
                {project.objectives.map((obj, i) => (
                  <li key={i}><MathContent value={obj} /></li>
                ))}
              </ul>
            </section>

            <section className="pw-section">
              <h2 className="pw-section-title">
                <ListChecks size={15} aria-hidden="true" /> Steps
              </h2>
              <p className="pw-steps-note">
                Each step ticks itself off as you work: when a code check passes, or when you reach that stage in the lab.
              </p>
              <ol className="pw-steps">
                {project.steps.map((step, i) => (
                  <li
                    key={i}
                    className={`pw-step${guideDone[i] ? ' is-done' : ''}${i === currentStep ? ' is-current' : ''}`}
                    aria-current={i === currentStep ? 'step' : undefined}
                  >
                    <span className="pw-step-num" aria-hidden="true">
                      {guideDone[i] ? <CheckCircle2 size={15} /> : i + 1}
                    </span>
                    <div className="pw-step-copy">
                      <h3 className="pw-step-title">
                        {step.title}
                        {guideDone[i] && <span className="sr-only"> (done)</span>}
                      </h3>
                      <RichMathText as="p" value={step.body} className="pw-step-body" />
                      {step.workbench && hasWorkbench(step.workbench) && (
                        <div className="pw-step-actions">
                          <button
                            type="button"
                            className={`pw-step-link${i === currentStep ? ' is-primary' : ''}`}
                            onClick={() => openWorkbench(step.workbench)}
                          >
                            {WORKBENCH_LABEL[step.workbench]} <ArrowRight size={13} aria-hidden="true" />
                          </button>
                        </div>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            </section>

            {project.expectedOutput && (
              <section className="pw-section pw-expected">
                <h2 className="pw-section-title"><Sparkles size={15} aria-hidden="true" /> What a correct result looks like</h2>
                <RichMathText as="p" value={project.expectedOutput} className="pw-step-body" />
              </section>
            )}
          </>
        )}

        {active === 'further' && hasFurther && (
          <>
            {Boolean(project.challenges?.length) && (
              <section className="pw-section">
                <h2 className="pw-section-title"><Lightbulb size={15} aria-hidden="true" /> Challenges</h2>
                <ul className="pw-challenges">
                  {project.challenges.map((c, i) => <li key={i}><MathContent value={c} /></li>)}
                </ul>
              </section>
            )}
            {project.paper && (
              <section className="pw-section">
                <h2 className="pw-section-title"><FileText size={15} aria-hidden="true" /> Reference paper</h2>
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
                  <ExternalLink size={14} aria-hidden="true" />
                  <span className="sr-only"> (opens in a new tab)</span>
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
