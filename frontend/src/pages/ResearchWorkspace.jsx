import { useState, lazy, Suspense } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft, Atom, HelpCircle, BookOpen, Library, SlidersHorizontal,
  BarChart3, GitCompare, Lightbulb, ExternalLink, FlaskConical, NotebookPen,
} from 'lucide-react'
import RichMathText, { MathContent } from '../components/RichMathText.jsx'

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
  'porter-thomas-lab': { title: 'Porter–Thomas', sub: 'statistics', Component: PorterThomasLab },
  'qldpc-studio': { title: 'qLDPC decoder', sub: 'BP + OSD', Component: QLDPCStudio },
  'qldpc-overhead': { title: 'Overhead lab', sub: 'vs surface code', Component: OverheadLab },
  'trotter-ising-lab': { title: 'Trotter Ising', sub: 'dynamics', Component: TrotterIsingLab },
  'error-mitigation-studio': { title: 'ZNE + PEC', sub: 'mitigation', Component: ErrorMitigationStudio },
  'provable-kernel-studio': { title: 'Quantum kernel', sub: 'discrete-log SVM', Component: ProvableKernelStudio },
  'generalization-lab': { title: 'Generalization', sub: 'learning curves', Component: GeneralizationLab },
  'pulse-studio': { title: 'Pulse shaping', sub: 'DRAG envelopes', Component: PulseStudio },
  'leakage-benchmark-lab': { title: 'Benchmark', sub: 'RB + trade-off', Component: LeakageBenchmarkLab },
}

function Section({ icon: Icon, role, title, kicker, children }) {
  return (
    <section className="rw-section">
      <div className="rw-section-head">
        <span className="rw-node"><Icon size={15} /></span>
        <div className="rw-section-headings">
          {role && <span className="rw-role">{role}</span>}
          <h2 className="rw-section-title">{title}</h2>
          {kicker && <p className="rw-section-kicker">{kicker}</p>}
        </div>
      </div>
      {children}
    </section>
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

      <div className="pw-split">
        {/* Theory / logbook (left) */}
        <aside className="pw-brief rw-brief">
          <p className="rw-hero-kicker"><span className="rw-rec" aria-hidden="true" /> Virtual quantum research laboratory</p>
          <h1 className="pw-title">{data.title}</h1>
          <RichMathText as="p" value={data.overview} className="pw-summary" />
          <div className="pw-concepts">
            {data.keyConcepts.map((c) => <span key={c} className="pw-concept">{c}</span>)}
          </div>

          <div className="rw-log">
          {/* Research question */}
          <Section icon={HelpCircle} role="Hypothesis" title="Research question" kicker="everything in the lab helps answer this">
            <blockquote className="rw-question">{data.researchQuestion}</blockquote>
          </Section>

          {/* Background */}
          <Section icon={BookOpen} role="Theory" title="Background" kicker="the theory you need, no more">
            <div className="rw-background-grid">
              {data.background.map((b) => (
                <div key={b.title} className="rw-card">
                  <h3 className="rw-card-title">{b.title}</h3>
                  <RichMathText as="p" value={b.body} className="rw-card-body" />
                </div>
              ))}
            </div>
          </Section>

          {/* Experiment controls reference */}
          <Section icon={SlidersHorizontal} role="Apparatus" title="Experiment controls" kicker="what each parameter changes">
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
          </Section>

          {/* Analysis */}
          <Section icon={BarChart3} role="Results" title="Data analysis" kicker="reading the numbers">
            <RichMathText as="p" value={data.analysisNotes} className="rw-prose" />
          </Section>

          {/* Published comparison */}
          <Section icon={GitCompare} role="Validation" title="Published comparison" kicker="your simulation vs the literature">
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
          </Section>

          {/* Literature */}
          <Section icon={Library} role="Prior art" title="Literature review" kicker="the papers this workspace is built on">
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
          </Section>

          {/* Open problems */}
          <Section icon={Lightbulb} role="Frontier" title="Open research problems" kicker="the topic is not finished">
            <ul className="rw-open">
              {data.openProblems.map((o, i) => <li key={i}><MathContent value={o} /></li>)}
            </ul>
          </Section>

          {/* References */}
          <Section icon={BookOpen} role="Sources" title="References" kicker="go deeper">
            <div className="rw-refs">
              {data.references.map((r) => (
                <a key={r.arxiv} href={`https://arxiv.org/abs/${r.arxiv}`} target="_blank" rel="noopener noreferrer" className="rw-ref">
                  <span>{r.cite}</span>
                  <span className="rw-ref-arxiv">arXiv:{r.arxiv} <ExternalLink size={12} /></span>
                </a>
              ))}
            </div>
          </Section>
          </div>
        </aside>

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
