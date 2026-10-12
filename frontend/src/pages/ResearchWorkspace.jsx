import { useState, useMemo, useRef, useEffect, lazy, Suspense } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft, Atom, HelpCircle, BookOpen, Library, SlidersHorizontal,
  BarChart3, GitCompare, Lightbulb, ExternalLink, FlaskConical, NotebookPen,
  GripVertical, Telescope,
} from 'lucide-react'
import RichMathText, { MathContent } from '../components/RichMathText.jsx'
import '../components/projects/labs.css'

// Studios are code-split: only the one the researcher opens is fetched, keeping
// the workspace chunk small.
const SurfaceCodeStudio = lazy(() => import('../components/research/SurfaceCodeStudio.jsx'))
const LatticeSurgeryPanel = lazy(() => import('../components/research/LatticeSurgeryPanel.jsx'))
const RCSXEBStudio = lazy(() => import('../components/research/RCSXEBStudio.jsx'))
const PorterThomasLab = lazy(() => import('../components/research/PorterThomasLab.jsx'))
const QLDPCStudio = lazy(() => import('../components/research/QLDPCStudio.jsx'))
const OverheadLab = lazy(() => import('../components/research/OverheadLab.jsx'))
const TrotterIsingLab = lazy(() => import('../components/research/TrotterIsingLab.jsx'))
const ErrorMitigationStudio = lazy(() => import('../components/research/ErrorMitigationStudio.jsx'))
const ProvableKernelStudio = lazy(() => import('../components/research/ProvableKernelStudio.jsx'))
const GeneralizationLab = lazy(() => import('../components/research/GeneralizationLab.jsx'))
const PulseStudio = lazy(() => import('../components/research/PulseStudio.jsx'))
const LeakageBenchmarkLab = lazy(() => import('../components/research/LeakageBenchmarkLab.jsx'))
const ResearchNotebook = lazy(() => import('../components/research/ResearchNotebook.jsx'))

const TOOL_COMPONENTS = {
  'surface-code-studio': { title: 'Surface-code lab', sub: 'investigate', Component: SurfaceCodeStudio },
  'lattice-surgery': { title: 'Lattice surgery', sub: 'logical CNOT', Component: LatticeSurgeryPanel },
  'rcs-xeb-studio': { title: 'RCS + XEB lab', sub: 'benchmark', Component: RCSXEBStudio },
  'porter-thomas-lab': { title: 'Porter-Thomas', sub: 'statistics', Component: PorterThomasLab },
  'qldpc-studio': { title: 'qLDPC decoder', sub: 'BP + OSD', Component: QLDPCStudio },
  'qldpc-overhead': { title: 'Overhead lab', sub: 'vs surface code', Component: OverheadLab },
  'trotter-ising-lab': { title: 'Trotter Ising', sub: 'dynamics', Component: TrotterIsingLab },
  'error-mitigation-studio': { title: 'ZNE + PEC', sub: 'mitigation', Component: ErrorMitigationStudio },
  'provable-kernel-studio': { title: 'Quantum kernel', sub: 'discrete-log SVM', Component: ProvableKernelStudio },
  'generalization-lab': { title: 'Generalization', sub: 'learning curves', Component: GeneralizationLab },
  'pulse-studio': { title: 'Pulse shaping', sub: 'DRAG envelopes', Component: PulseStudio },
  'leakage-benchmark-lab': { title: 'Benchmark', sub: 'RB + trade-off', Component: LeakageBenchmarkLab },
}

// Same resizable-split behaviour and presets as the other levels, so the whole
// projects module feels like one tool.
const DEFAULT_BRIEF_PCT = 44
const MIN_BRIEF_PCT = 30
const MAX_BRIEF_PCT = 64
const PRESETS = [
  { key: 'theory', label: 'Theory', pct: 60 },
  { key: 'even', label: 'Even', pct: 50 },
  { key: 'lab', label: 'Lab', pct: 34 },
]

// The theory column's tabs, each a run of brief blocks in reading order.
const GROUPS = [
  { key: 'overview', label: 'Overview', keys: ['overview', 'question'] },
  { key: 'theory', label: 'Theory', keys: ['background', 'controls'] },
  { key: 'results', label: 'Results', keys: ['analysis', 'comparison'] },
  { key: 'sources', label: 'Sources', keys: ['literature', 'open', 'references'] },
]

function SectionHead({ icon: Icon, role, title, kicker }) {
  return (
    <div className="rw-section-head">
      <span className="rw-node"><Icon size={15} /></span>
      <div className="rw-section-headings">
        {role && <span className="rw-role">{role}</span>}
        <h2 className="rw-section-title">{title}</h2>
        {kicker && <p className="rw-section-kicker">{kicker}</p>}
      </div>
    </div>
  )
}

export default function ResearchWorkspace({ data }) {
  // Right-hand workbench tabs: one per interactive tool, plus the lab notebook.
  const tabs = [
    ...data.tools.filter((id) => TOOL_COMPONENTS[id]).map((id) => ({ id, ...TOOL_COMPONENTS[id] })),
    { id: 'notebook', title: 'Notebook', sub: 'record', Component: null },
  ]
  const [tab, setTab] = useState(tabs[0].id)
  const active = tabs.find((t) => t.id === tab) || tabs[0]

  // Resizable split — pure UI state, nothing persisted server-side.
  const splitRef = useRef(null)
  const [briefPct, setBriefPct] = useState(DEFAULT_BRIEF_PCT)
  const [dragging, setDragging] = useState(false)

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

  const activePreset = PRESETS.reduce(
    (best, p) => (Math.abs(p.pct - briefPct) < Math.abs(best.pct - briefPct) ? p : best),
    PRESETS[0],
  )
  const presetIsActive = (p) => Math.abs(p.pct - briefPct) < 2.5 && activePreset.key === p.key

  // Brief blocks. These used to be nine tabs, one per block, which was more
  // switching than reading; they are now grouped into four tabs below (GROUPS).
  // A block the project does not carry is skipped, and a tab with no blocks
  // left is not drawn.
  const sections = useMemo(() => {
    const blocks = [
      {
        key: 'overview', label: 'Overview',
        show: Boolean(data.overview),
        render: () => (
          <section className="rw-section rw-section-overview">
            <SectionHead icon={Telescope} role="Studio" title="Overview" kicker="what this studio is about" />
            <RichMathText as="p" value={data.overview} className="rw-prose" />
            {Boolean(data.keyConcepts?.length) && (
              <div className="pw-concepts rw-overview-concepts">
                {data.keyConcepts.map((c) => <span key={c} className="pw-concept">{c}</span>)}
              </div>
            )}
          </section>
        ),
      },
      {
        key: 'question', label: 'Question',
        show: Boolean(data.researchQuestion),
        render: () => (
          <section className="rw-section">
            <SectionHead icon={HelpCircle} role="Hypothesis" title="Research question" kicker="everything in the lab helps answer this" />
            <blockquote className="rw-question">{data.researchQuestion}</blockquote>
          </section>
        ),
      },
      {
        key: 'background', label: 'Background',
        show: Boolean(data.background?.length),
        render: () => (
          <section className="rw-section">
            <SectionHead icon={BookOpen} role="Theory" title="Background" kicker="the theory you need, no more" />
            <div className="rw-background-grid">
              {data.background.map((b) => (
                <div key={b.title} className="rw-card">
                  <h3 className="rw-card-title">{b.title}</h3>
                  <RichMathText as="p" value={b.body} className="rw-card-body" />
                </div>
              ))}
            </div>
          </section>
        ),
      },
      {
        key: 'controls', label: 'Controls',
        show: Boolean(data.experimentControls?.length),
        render: () => (
          <section className="rw-section">
            <SectionHead icon={SlidersHorizontal} role="Apparatus" title="Experiment controls" kicker="what each parameter changes" />
            <div className="vqe-chart" style={{ width: '100%', overflowX: 'auto' }}>
              <table className="rw-table">
                <thead><tr><th>Control</th><th>Options</th><th>Effect</th></tr></thead>
                <tbody>
                  {data.experimentControls.map((c) => (
                    <tr key={c.name}><td><strong>{c.name}</strong></td><td>{c.options}</td><td>{c.effect}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ),
      },
      {
        key: 'analysis', label: 'Analysis',
        show: Boolean(data.analysisNotes),
        render: () => (
          <section className="rw-section">
            <SectionHead icon={BarChart3} role="Results" title="Data analysis" kicker="reading the numbers" />
            <RichMathText as="p" value={data.analysisNotes} className="rw-prose" />
          </section>
        ),
      },
      {
        key: 'comparison', label: 'Comparison',
        show: Boolean(data.publishedComparison?.rows?.length),
        render: () => (
          <section className="rw-section">
            <SectionHead icon={GitCompare} role="Validation" title="Published comparison" kicker="your simulation vs the literature" />
            <div className="vqe-chart" style={{ width: '100%', overflowX: 'auto' }}>
              <table className="rw-table">
                <thead><tr><th>Metric</th><th>This studio</th><th>Published</th></tr></thead>
                <tbody>
                  {data.publishedComparison.rows.map((r) => (
                    <tr key={r.metric}><td>{r.metric}</td><td>{r.sim}</td><td>{r.published}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
            <RichMathText as="p" value={data.publishedComparison.discussion} className="rw-prose" />
          </section>
        ),
      },
      {
        key: 'literature', label: 'Literature',
        show: Boolean(data.literature?.length),
        render: () => (
          <section className="rw-section">
            <SectionHead icon={Library} role="Prior art" title="Literature review" kicker="the papers this workspace is built on" />
            <div className="rw-lit-list">
              {data.literature.map((l) => (
                <a key={l.arxiv} className="rw-lit" href={`https://arxiv.org/abs/${l.arxiv}`} target="_blank" rel="noopener noreferrer">
                  <div className="rw-lit-main">
                    <h3 className="rw-lit-title">{l.title}</h3>
                    <p className="rw-lit-meta">{l.authors} · {l.year} · arXiv:{l.arxiv}</p>
                    <p className="rw-lit-contribution"><strong>Contribution.</strong> {l.contribution}</p>
                    <p className="rw-lit-why"><strong>Why it matters.</strong> {l.why}</p>
                  </div>
                  <ExternalLink size={15} className="rw-lit-icon" />
                </a>
              ))}
            </div>
          </section>
        ),
      },
      {
        key: 'open', label: 'Open problems',
        show: Boolean(data.openProblems?.length),
        render: () => (
          <section className="rw-section">
            <SectionHead icon={Lightbulb} role="Frontier" title="Open research problems" kicker="the topic is not finished" />
            <ul className="rw-open">
              {data.openProblems.map((o, i) => <li key={i}><MathContent value={o} /></li>)}
            </ul>
          </section>
        ),
      },
      {
        key: 'references', label: 'References',
        show: Boolean(data.references?.length),
        render: () => (
          <section className="rw-section">
            <SectionHead icon={BookOpen} role="Sources" title="References" kicker="go deeper" />
            <div className="rw-refs">
              {data.references.map((r) => (
                <a key={r.arxiv} href={`https://arxiv.org/abs/${r.arxiv}`} target="_blank" rel="noopener noreferrer" className="rw-ref">
                  <span>{r.cite}</span>
                  <span className="rw-ref-arxiv">arXiv:{r.arxiv} <ExternalLink size={12} /></span>
                </a>
              ))}
            </div>
          </section>
        ),
      },
    ]
    return GROUPS
      .map((g) => ({ ...g, blocks: blocks.filter((b) => g.keys.includes(b.key) && b.show) }))
      .filter((g) => g.blocks.length)
      .map((g) => ({ key: g.key, label: g.label, render: () => g.blocks.map((b) => <div key={b.key}>{b.render()}</div>) }))
  }, [data])

  const [activeSection, setActiveSection] = useState(sections[0]?.key)
  const briefScrollRef = useRef(null)
  const tabsRef = useRef(null)
  const current = sections.find((s) => s.key === activeSection) || sections[0]

  const goSection = (key) => {
    setActiveSection(key)
    // The whole theory column scrolls here (tabs are sticky), so on switch we
    // scroll the tall intro header out of the way and land on the section.
    const brief = briefScrollRef.current
    const tabs = tabsRef.current
    if (brief && tabs) requestAnimationFrame(() => { brief.scrollTop = tabs.offsetTop })
  }

  return (
    <div className="project-workspace is-research rw-workspace">
      <div className="pw-topbar">
        <Link to="/projects" className="pw-back"><ArrowLeft size={15} /> Projects</Link>
        <div className="pw-topbar-meta">
          <span className="pw-level-chip"><Atom size={13} /> {data.levelLabel}</span>
          <span className="pw-tag-chip">{data.tag}</span>
          <span className="pw-estimate">Research studio</span>
        </div>
      </div>

      <div
        className="pw-split"
        ref={splitRef}
        style={{ '--pw-brief-w': `${briefPct}%` }}
      >
        {/* Theory / logbook (left) */}
        <aside className="pw-brief rw-brief" ref={briefScrollRef}>
          <header className="pw-brief-header">
            <p className="rw-hero-kicker"><span className="rw-rec" aria-hidden="true" /> Virtual quantum research laboratory</p>
            <h1 className="pw-title">{data.title}</h1>
            <div className="pw-brief-meta rw-brief-meta">
              <div className="pw-presets" role="group" aria-label="Resize presets">
                {PRESETS.map((p) => (
                  <button
                    key={p.key}
                    type="button"
                    className={`pw-preset${presetIsActive(p) ? ' is-active' : ''}`}
                    onClick={() => setBriefPct(p.pct)}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
          </header>

          <nav className="pw-brief-tabs" role="tablist" aria-label="Sections of the research brief" ref={tabsRef}>
            {sections.map((s) => (
              <button
                key={s.key}
                role="tab"
                aria-selected={activeSection === s.key}
                className={`pw-brief-tab${activeSection === s.key ? ' is-active' : ''}`}
                onClick={() => goSection(s.key)}
              >
                {s.label}
              </button>
            ))}
          </nav>

          <div className="pw-brief-body rw-brief-body">
            {current?.render()}
          </div>
        </aside>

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

        {/* Lab workbench (right) — the live instrument */}
        <div className="pw-workbench rw-instrument">
          <div className="rw-bezel">
            <span className="rw-bezel-label"><span className="rw-bezel-dot" /> Live instrument</span>
            <span className="rw-bezel-readout">{active.title} · {active.sub}</span>
          </div>
          <div className="pw-tabs" role="tablist">
            {tabs.map((t) => (
              <button
                key={t.id}
                role="tab"
                aria-selected={tab === t.id}
                className={`pw-tab${tab === t.id ? ' is-active' : ''}`}
                onClick={() => setTab(t.id)}
              >
                {t.id === 'notebook' ? <NotebookPen size={15} /> : <FlaskConical size={15} />}
                {t.title}
                <span className="pw-tab-sub">{t.sub}</span>
              </button>
            ))}
          </div>

          <div className="pw-tabpanel">
            <Suspense fallback={<div className="rw-lab-loading">Loading instrument…</div>}>
              {active.id === 'notebook'
                ? <div className="rw-notebook-panel"><ResearchNotebook slug={data.slug} /></div>
                : <active.Component />}
            </Suspense>
          </div>
        </div>
      </div>
    </div>
  )
}
