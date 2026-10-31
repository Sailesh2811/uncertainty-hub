import { cell } from '../../../lib/optimisation/linear.js'

/**
 * One simplex tableau as a table: a row per basic variable, its right-hand
 * side and the ratio test, and the Z row (reduced costs) at the foot. The
 * entering column and the leaving row are outlined and named in words, so
 * the choice does not rest on colour. Columns dropped after phase one are
 * left out. Pass the run's `status` so a final tableau of an infeasible
 * problem is not called optimal. Shared by the Linear Programming figures and the SimplexLab.
 */
export default function LpTableau({ res, step, caption, status = null }) {
  const cols = res.cols.map((c, j) => ({ ...c, j })).filter((c) => step.r[c.j] !== null)
  const width = res.cols.length
  const pivotCell = (i, j) => step.leave === i && step.enter === j
  const enterName = step.enter >= 0 ? res.cols[step.enter].name : null
  const leaveName = step.leave >= 0 ? res.cols[step.basis[step.leave]].name : null
  const colStyle = (j) => (j === step.enter ? { outline: '1.5px solid var(--ch-accent)', outlineOffset: -2 } : undefined)

  return (
    <div style={{ overflowX: 'auto' }}>
      <table className="fig-bell-table" style={{ maxWidth: '36rem' }} aria-label={caption ?? 'Simplex tableau'}>
        <thead>
          <tr>
            <th scope="col">Basis</th>
            {cols.map((c) => <th key={c.j} scope="col" style={colStyle(c.j)}>{c.name}</th>)}
            <th scope="col">RHS</th>
            {step.ratios && <th scope="col">Ratio</th>}
          </tr>
        </thead>
        <tbody>
          {step.T.map((row, i) => (
            <tr key={i} style={step.leave === i ? { outline: '1.5px solid var(--ch-accent)', outlineOffset: -2 } : undefined}>
              <th scope="row">{res.cols[step.basis[i]].name}</th>
              {cols.map((c) => (
                <td key={c.j} style={pivotCell(i, c.j) ? { fontWeight: 700 } : colStyle(c.j)}>{cell(row[c.j])}</td>
              ))}
              <td>{cell(row[width])}</td>
              {step.ratios && <td>{step.ratios[i] ? cell(step.ratios[i]) : '·'}</td>}
            </tr>
          ))}
          <tr>
            <th scope="row">Z</th>
            {cols.map((c) => <td key={c.j} style={colStyle(c.j)}>{cell(step.r[c.j])}</td>)}
            <td>{cell(step.z)}</td>
            {step.ratios && <td />}
          </tr>
        </tbody>
      </table>
      <p className="fig-dm-note" style={{ marginTop: 6 }}>
        {enterName && leaveName && <>Entering: <b>{enterName}</b>. Leaving: <b>{leaveName}</b>. The pivot is in bold.</>}
        {enterName && !leaveName && <>Entering: <b>{enterName}</b>, but no entry in its column is positive, so no row limits it and Z can grow without bound.</>}
        {!enterName && step.repeat && <>This basis was seen before: the method is going round in a cycle.</>}
        {!enterName && !step.repeat && status === 'infeasible' && <>No column can raise Z, but an artificial variable is still positive: no point meets every constraint, so the problem is infeasible.</>}
        {!enterName && !step.repeat && status !== 'infeasible' && <>No entry in the Z row is negative, so no column can raise Z: this tableau is optimal{step.phase === 1 ? ' for phase one' : ''}.</>}
      </p>
    </div>
  )
}
