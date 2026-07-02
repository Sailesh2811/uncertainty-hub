import { Link } from 'react-router-dom'
import {
  ArrowLeft, Atom, HelpCircle, BookOpen, Library, FlaskConical, SlidersHorizontal,
  BarChart3, GitCompare, Lightbulb, ExternalLink, FileText,
} from 'lucide-react'
import RichMathText, { MathContent } from '../components/RichMathText.jsx'
import SurfaceCodeStudio from '../components/research/SurfaceCodeStudio.jsx'
import LatticeSurgeryPanel from '../components/research/LatticeSurgeryPanel.jsx'
import ResearchNotebook from '../components/research/ResearchNotebook.jsx'

const TOOL_COMPONENTS = {
  'surface-code-studio': { title: 'Interactive surface-code lab', Component: SurfaceCodeStudio },
  'lattice-surgery': { title: 'Lattice surgery: logical CNOT', Component: LatticeSurgeryPanel },
}

function Section({ icon: Icon, title, kicker, children }) {
  return (
    <section className="rw-section">
      <div className="rw-section-head">
        <span className="rw-section-icon"><Icon size={17} /></span>
        <div>
          <h2 className="rw-section-title">{title}</h2>
          {kicker && <p className="rw-section-kicker">{kicker}</p>}
        </div>
      </div>
      {children}
    </section>
  )
}

export default function ResearchWorkspace({ data }) {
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

      <header className="rw-hero">
        <p className="rw-hero-kicker">Virtual quantum research laboratory</p>
        <h1 className="rw-hero-title">{data.title}</h1>
        <p className="rw-hero-overview">{data.overview}</p>
        <div className="rw-concepts">
          {data.keyConcepts.map((c) => <span key={c} className="pw-concept">{c}</span>)}
        </div>
      </header>

      {/* Research question */}
      <Section icon={HelpCircle} title="Research question" kicker="everything in this studio helps answer this">
        <blockquote className="rw-question">{data.researchQuestion}</blockquote>
      </Section>

      {/* Background */}
      <Section icon={BookOpen} title="Background" kicker="the theory you need, no more">
        <div className="rw-background-grid">
          {data.background.map((b) => (
            <div key={b.title} className="rw-card">
              <h3 className="rw-card-title">{b.title}</h3>
              <RichMathText as="p" value={b.body} className="rw-card-body" />
            </div>
          ))}
        </div>
      </Section>

      {/* Literature */}
      <Section icon={Library} title="Literature review" kicker="the papers this workspace is built on">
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

      {/* Interactive tools */}
      {data.tools.map((toolId, i) => {
        const tool = TOOL_COMPONENTS[toolId]
        if (!tool) return null
        const { Component } = tool
        return (
          <Section key={toolId} icon={FlaskConical} title={tool.title}
            kicker={i === 0 ? 'the centerpiece — investigate, don’t "complete"' : 'compute on the protected qubits'}>
            <div className="rw-tool"><Component /></div>
          </Section>
        )
      })}

      {/* Experiment controls reference */}
      <Section icon={SlidersHorizontal} title="Experiment controls" kicker="what each parameter changes">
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
      <Section icon={BarChart3} title="Data analysis" kicker="reading the numbers">
        <RichMathText as="p" value={data.analysisNotes} className="rw-prose" />
      </Section>

      {/* Published comparison */}
      <Section icon={GitCompare} title="Published comparison" kicker="your simulation vs the literature">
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

      {/* Research notebook */}
      <Section icon={FileText} title="Research notebook" kicker="record your thinking — it persists in this browser">
        <ResearchNotebook slug={data.slug} />
      </Section>

      {/* Open problems */}
      <Section icon={Lightbulb} title="Open research problems" kicker="the topic is not finished">
        <ul className="rw-open">
          {data.openProblems.map((o, i) => <li key={i}><MathContent value={o} /></li>)}
        </ul>
      </Section>

      {/* References */}
      <Section icon={BookOpen} title="References" kicker="go deeper">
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
  )
}
