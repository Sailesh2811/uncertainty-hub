import CodePanel from './CodePanel.jsx'

// Full-width, below the composer/state-analysis row — export is a "check it
// once at the end" action, not something read while building, so it doesn't
// need to compete for the sticky side rail.
export default function ExportPanel({ circuit, onExport }) {
  return (
    <section className="cs-panel cs-export-row cs-numbered-panel">
      <div className="cs-panel-head">
        <div className="cs-panel-heading">
          <h2 className="cs-panel-title">Export</h2>
          <p className="cs-panel-sub">This exact circuit, transcribed into a working SDK program.</p>
        </div>
      </div>

      <CodePanel circuit={circuit} onExport={onExport} />
    </section>
  )
}
