// The data-plot block's text format, parsed in one place so the editor, the
// report view, print and the tests all read a plot the same way.
//
// Rows of values separated by commas, tabs, semicolons or spaces. `#` starts
// a comment line. Everything the old one- and two-column format accepted
// still parses to the same points:
//
//   0.10                    one column: y, with x = row number
//   0, 0.10                 two columns: x, y
//   x, ideal, noisy         a header row names the series
//   1, 0.98, 0.91
//   x, fidelity, fidelity_err   a column named <series>_err is that series'
//   1, 0.95, 0.02               error bar (plus or minus), not a series
//   00, 512                 a first column that is not a number is a label,
//   11, 498                 so a counts histogram plots as categories
//
// A header is recognised when the first row's value columns are not all
// numbers. Without a header, columns after x are named y, y2, y3.

const SPLIT = /[,;\t]+|\s+/

function cells(line) {
  return line.split(SPLIT).map((c) => c.trim()).filter(Boolean)
}

const isNum = (v) => v !== '' && Number.isFinite(Number(v))

export function parsePlotData(text) {
  const errors = []
  const rows = []
  String(text || '').split(/\r?\n/).forEach((raw, i) => {
    const line = raw.trim()
    if (!line || line.startsWith('#')) return
    rows.push({ line: i + 1, cells: cells(line) })
  })

  if (rows.length === 0) return { series: [], categorical: false, labels: [], errors }

  // Header: any non-numeric cell after the first, or a lone "x" / "y" row.
  let header = null
  const first = rows[0].cells
  const looksLikeHeader = first.length > 1
    ? first.slice(1).some((c) => !isNum(c))
    : /^[a-z_]/i.test(first[0]) && !isNum(first[0]) && rows.length > 1 && rows.slice(1).every((r) => r.cells.length === 1)
  if (looksLikeHeader) {
    header = first
    rows.shift()
  }

  const width = header ? header.length : Math.max(...rows.map((r) => r.cells.length))
  const oneColumn = width === 1

  // Column names after x.
  const names = oneColumn
    ? [header?.[0] || 'y']
    : Array.from({ length: width - 1 }, (_, k) => header?.[k + 1] || (k === 0 ? 'y' : `y${k + 1}`))

  // Error columns attach to their series and are not drawn as one.
  const errFor = new Map() // series index -> column index
  const seriesCols = []
  names.forEach((name, k) => {
    const m = /^(.*?)(?:_err|_error|_sd|±)$/i.exec(name)
    if (m && !oneColumn) {
      const base = m[1]
      const target = names.findIndex((n, j) => j !== k && n === base)
      const owner = target >= 0 ? target : k - 1
      if (owner >= 0) { errFor.set(owner, k); return }
    }
    seriesCols.push(k)
  })

  // Bitstrings are labels, not numbers: "01" as x = 1 would put the 01 bar
  // where 1 goes and 11 at x = 11. A leading zero on an integer marks one.
  const isLabel = (v) => v !== undefined && (!isNum(v) || /^0\d/.test(v))
  const categorical = !oneColumn && rows.some((r) => isLabel(r.cells[0]))
  const labels = []
  const series = seriesCols.map((k) => ({ name: names[k], points: [] }))

  rows.forEach((r, idx) => {
    const c = r.cells
    if (oneColumn) {
      if (c.length !== 1 || !isNum(c[0])) { errors.push(`Line ${r.line}: not a number`); return }
      series[0].points.push({ x: series[0].points.length, y: Number(c[0]) })
      return
    }
    if (c.length < 2) { errors.push(`Line ${r.line}: needs an x and at least one value`); return }
    let x
    if (categorical) {
      labels.push(c[0])
      x = labels.length - 1
    } else if (isNum(c[0])) {
      x = Number(c[0])
    } else {
      errors.push(`Line ${r.line}: x is not a number`)
      return
    }
    let any = false
    seriesCols.forEach((k, s) => {
      const v = c[k + 1]
      if (v === undefined || v === '') return
      if (!isNum(v)) { errors.push(`Line ${r.line}: "${v}" is not a number`); return }
      const errCol = errFor.get(k)
      const e = errCol !== undefined && isNum(c[errCol + 1]) ? Math.abs(Number(c[errCol + 1])) : null
      series[s].points.push(e == null ? { x, y: Number(v) } : { x, y: Number(v), err: e })
      any = true
    })
    if (!any && idx >= 0 && categorical) labels.pop()
  })

  return { series: series.filter((s) => s.points.length > 0), categorical, labels, errors }
}

/** Total number of plotted points, for the block's footer. */
export function pointCount(parsed) {
  return parsed.series.reduce((n, s) => n + s.points.length, 0)
}

/**
 * The text of a counts histogram, for a plot block made from a run.
 * `sets` is [{ name, counts }]; several sets become several series over the
 * union of outcomes, in label order.
 */
export function countsToPlotData(sets) {
  const clean = (sets || []).filter((s) => s && s.counts)
  const keys = [...new Set(clean.flatMap((s) => Object.keys(s.counts)))].sort()
  const names = clean.map((s, i) => String(s.name || (i === 0 ? 'count' : `count${i + 1}`)).replace(/[\s,;]+/g, '_'))
  const lines = [['outcome', ...names].join(', ')]
  for (const k of keys) lines.push([k, ...clean.map((s) => s.counts[k] ?? 0)].join(', '))
  return lines.join('\n')
}

/** Probabilities as a bar-plot body, rounded for reading. */
export function probsToPlotData(probs, name = 'probability') {
  const keys = Object.keys(probs || {}).sort()
  return [`outcome, ${name}`, ...keys.map((k) => `${k}, ${Number(probs[k]).toFixed(4)}`)].join('\n')
}
