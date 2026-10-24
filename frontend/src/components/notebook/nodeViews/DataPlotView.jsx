// The node view for DataPlotNode: a textarea of numbers beside an inline SVG
// plot. It lives here rather than in the extension so the extension file stays
// plain JS, the same split CircuitNode/CircuitNodeView uses.

import { useMemo, useState } from 'react'
import { NodeViewWrapper } from '@tiptap/react'
import { LineChart, BarChart3, ScatterChart, Trash2 } from 'lucide-react'
import PlotSvg from '../PlotSvg.jsx'
import { parsePlotData, pointCount } from '../../../lib/notebook/plotData.js'

function DataPlotView({ node, updateAttributes, editor, getPos }) {
  const [expanded, setExpanded] = useState(!node.attrs.data)
  const data = node.attrs.data || ''
  const kind = node.attrs.kind || 'line'
  const title = node.attrs.title || ''
  const xLabel = node.attrs.xLabel || ''
  const yLabel = node.attrs.yLabel || ''
  const yFrom = node.attrs.yFrom === 'data' ? 'data' : 'zero'

  const parsed = useMemo(() => parsePlotData(data), [data])

  const removeNode = () => {
    if (typeof getPos !== 'function') return
    const pos = getPos()
    editor.chain().focus().command(({ tr }) => {
      const n = tr.doc.nodeAt(pos)
      if (n) tr.delete(pos, pos + n.nodeSize)
      return true
    }).run()
  }

  return (
    <NodeViewWrapper as="figure" className="nb-plot" data-drag-handle>
      <div className="nb-plot-body">
        {expanded && (
          <div className="nb-plot-editor">
            <div className="nb-plot-fields">
              <input
                type="text"
                className="nb-plot-input"
                value={title}
                onChange={(e) => updateAttributes({ title: e.target.value })}
                placeholder="Title (optional)"
                aria-label="Plot title"
              />
              <div className="nb-plot-row">
                <input
                  type="text"
                  className="nb-plot-input"
                  value={xLabel}
                  onChange={(e) => updateAttributes({ xLabel: e.target.value })}
                  placeholder="x label"
                  aria-label="x axis label"
                />
                <input
                  type="text"
                  className="nb-plot-input"
                  value={yLabel}
                  onChange={(e) => updateAttributes({ yLabel: e.target.value })}
                  placeholder="y label"
                  aria-label="y axis label"
                />
              </div>
              <div className="nb-plot-kinds" role="group" aria-label="Plot type">
                <button
                  type="button"
                  className={`nb-plot-kind${kind === 'line' ? ' is-active' : ''}`}
                  onClick={() => updateAttributes({ kind: 'line' })}
                >
                  <LineChart size={13} /> Line
                </button>
                <button
                  type="button"
                  className={`nb-plot-kind${kind === 'bar' ? ' is-active' : ''}`}
                  onClick={() => updateAttributes({ kind: 'bar' })}
                >
                  <BarChart3 size={13} /> Bar
                </button>
                <button
                  type="button"
                  className={`nb-plot-kind${kind === 'scatter' ? ' is-active' : ''}`}
                  onClick={() => updateAttributes({ kind: 'scatter' })}
                >
                  <ScatterChart size={13} /> Scatter
                </button>
              </div>
              <div className="nb-plot-kinds" role="group" aria-label="y axis">
                <button
                  type="button"
                  className={`nb-plot-kind${yFrom === 'zero' ? ' is-active' : ''}`}
                  aria-pressed={yFrom === 'zero'}
                  onClick={() => updateAttributes({ yFrom: 'zero' })}
                  title="The y axis starts at zero"
                >
                  y from 0
                </button>
                <button
                  type="button"
                  className={`nb-plot-kind${yFrom === 'data' ? ' is-active' : ''}`}
                  aria-pressed={yFrom === 'data'}
                  onClick={() => updateAttributes({ yFrom: 'data' })}
                  title="Fit the y axis to the data, for values that sit close together. Bars always start at zero."
                >
                  Fit to data
                </button>
              </div>
            </div>
            <textarea
              className="nb-plot-data"
              value={data}
              onChange={(e) => updateAttributes({ data: e.target.value })}
              placeholder={'x, ideal, noisy, noisy_err\n1, 1.00, 0.97, 0.01\n2, 1.00, 0.93, 0.02\n3, 1.00, 0.88, 0.02'}
              spellCheck={false}
              aria-label="Plot data"
              rows={8}
            />
            {parsed.errors.length > 0 && (
              <p className="nb-plot-errors">{parsed.errors[0]}</p>
            )}
          </div>
        )}
        <div className="nb-plot-render">
          <PlotSvg parsed={parsed} kind={kind} title={title} xLabel={xLabel} yLabel={yLabel} yFrom={yFrom} />
        </div>
      </div>
      <div className="nb-plot-foot">
        <button type="button" className="nb-plot-toggle" onClick={() => setExpanded((v) => !v)}>
          {expanded ? 'Hide data' : 'Edit data'}
        </button>
        <span className="nb-plot-count">
          {pointCount(parsed)} points{parsed.series.length > 1 ? `, ${parsed.series.length} series` : ''}
        </span>
        <button type="button" className="nb-plot-remove" onClick={removeNode} title="Delete plot">
          <Trash2 size={13} />
        </button>
      </div>
    </NodeViewWrapper>
  )
}

export default DataPlotView
