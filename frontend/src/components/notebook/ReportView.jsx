// Read-only rendering of a note projected onto the report frame.
//
// Used in two places, which is why it takes a report rather than a note: the
// note page renders one built live, and the public /notebook/shared/:slug page
// renders one stored at publish time. The stored copy is deliberately
// pre-projected, so a later change to the projection rules can never rearrange
// something someone already shared.

import { FlaskConical, TriangleAlert } from 'lucide-react'
import MarkdownView from './MarkdownView.jsx'
import NotebookCircuitView from './NotebookCircuitView.jsx'
import { portableToCircuit } from '../../lib/quantum/persistence.js'
import { reportHints } from '../../lib/notebook/report.js'
import { parsePlotData } from '../../lib/notebook/plotData.js'
import RunOutput from './RunOutput.jsx'
import PlotSvg from './PlotSvg.jsx'

function safeCircuit(data) {
  try {
    return data ? portableToCircuit(data) : null
  } catch {
    // A circuit saved by an older format version shouldn't take the report down
    // with it — the rest of the write-up is still worth reading.
    return null
  }
}

function ReportBlock({ block }) {
  if (block.type === 'text') return <MarkdownView markdown={block.markdown || ''} />

  if (block.type === 'code') {
    return (
      <div className="nb-report-code-wrap">
        <pre className="nb-report-code">{block.code || '# Empty code block'}</pre>
        <RunOutput
          result={block.lastResult}
          labelClass="nb-report-sublabel"
          outputClass="nb-report-output"
          figuresClass="nb-report-figures"
          figureClass="nb-report-figure"
        />
      </div>
    )
  }

  if (block.type === 'plot') {
    return (
      <figure className="nb-report-plot">
        <PlotSvg
          parsed={parsePlotData(block.data)}
          kind={block.kind || 'line'}
          title={block.title}
          xLabel={block.xLabel}
          yLabel={block.yLabel}
          yFrom={block.yFrom}
        />
      </figure>
    )
  }

  if (block.type === 'sketch' && block.src) {
    return (
      <figure className="nb-report-sketch">
        <img src={block.src} alt="Sketch" className="nb-report-figure" />
      </figure>
    )
  }

  if (block.type === 'circuit') {
    const circuit = safeCircuit(block.data)
    return (
      <div className="nb-report-circuit">
        {circuit ? <NotebookCircuitView circuit={circuit} /> : <p className="nb-report-sublabel">No circuit imported.</p>}
        {block.name && <p className="nb-report-sublabel">{block.name}</p>}
      </div>
    )
  }

  return null
}

/**
 * @param report   from buildReport(), or a stored share payload
 * @param showHints whether to nudge about missing sections (never on a shared
 *                  page — the reader can't act on it, and it would read as a
 *                  criticism of the author to their own audience)
 */
export default function ReportView({ report, showHints = false }) {
  const hints = showHints ? reportHints(report) : []
  const isEmpty = report.sections.length === 0 && report.appendix.length === 0

  return (
    <article className="nb-report">
      <header className="nb-report-header">
        <p className="nb-report-eyebrow">
          <FlaskConical size={13} aria-hidden="true" /> Lab report
        </p>
        <h1 className="nb-report-title">{report.title}</h1>
      </header>

      {hints.length > 0 && (
        <aside className="nb-report-hints" role="note">
          <p className="nb-report-hints-title">
            <TriangleAlert size={14} aria-hidden="true" /> Still to fill in
          </p>
          <ul>
            {hints.map((h) => (
              <li key={h.key}>{h.message}</li>
            ))}
          </ul>
        </aside>
      )}

      {isEmpty && (
        <p className="nb-report-empty">
          This note is empty. Write something under headings like “Objective”, “Method” or
          “Result” and they’ll be laid out here.
        </p>
      )}

      {report.sections.map((section) => (
        <section key={section.key} className="nb-report-section">
          <h2 className="nb-report-section-title">{section.label}</h2>
          {section.blocks.map((block, i) => (
            <div key={i} className="nb-report-block">
              <ReportBlock block={block} />
            </div>
          ))}
        </section>
      ))}

      {/* Anything whose heading didn't match the frame. It keeps its own
          heading and is never dropped — see the note atop lib/notebook/report.js. */}
      {report.appendix.length > 0 && (
        <section className="nb-report-section nb-report-appendix">
          <h2 className="nb-report-section-title">Appendix</h2>
          {report.appendix.map((block, i) => (
            <div key={i} className="nb-report-block">
              <ReportBlock block={block} />
            </div>
          ))}
        </section>
      )}
    </article>
  )
}
