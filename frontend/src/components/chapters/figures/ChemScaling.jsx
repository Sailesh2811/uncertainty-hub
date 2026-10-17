import { useMemo, useState } from 'react'
import { resourceRows } from './quantumChemistry.js'

/**
 * Fig. - three costs, one table, and only one of them alarming.
 *
 * The qubit count is the number people quote and it is the least frightening
 * column here: an interesting molecule needs about a hundred qubits, which is
 * a number current hardware is near. The integral count grows as the fourth
 * power of the orbital count and sets how many terms have to be handled. The
 * determinant count is the exact classical problem, and it is the column that
 * explains why anyone is doing this at all.
 *
 * Every number is computed from the orbital and electron counts by plain
 * combinatorics. Only those counts are looked up, because the size of a
 * standard basis for a given molecule is a fact about the basis rather than
 * something to derive.
 */

/** Scientific notation with a readable exponent rather than "e+30". */
function big(value) {
  if (value < 10000) return value.toLocaleString('en-US')
  const exponent = Math.floor(Math.log10(value))
  const mantissa = value / 10 ** exponent
  return `${mantissa.toFixed(1)} x 10^${exponent}`
}

export default function ChemScaling() {
  const rows = useMemo(() => resourceRows(), [])
  const [open, setOpen] = useState(null)
  const current = open === null ? null : rows[open]

  return (
    <div className="fig12-panel fig-chem-scale">
      <table className="fig12-table fig-chem-table">
        <thead>
          <tr>
            <th>Molecule</th>
            <th>Qubits</th>
            <th>Integrals</th>
            <th>Determinants</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr
              key={row.id}
              className={i === open ? 'is-current' : ''}
            >
              <th scope="row">
                <button type="button" className="chapter-row-pick" aria-pressed={i === open} onClick={() => setOpen(i === open ? null : i)}>{row.name}</button>
              </th>
              <td className="is-key">{row.spinOrbitals}</td>
              <td>{big(row.integrals)}</td>
              <td className={row.determinants > 1e9 ? 'is-neg' : ''}>{big(row.determinants)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <p className="fig12-label">Select a row for its basis and electron count.</p>

      {current && (
        <p className="fig12-verdict is-on">
          {current.name} in the {current.basis}: {current.spatial} spatial
          orbitals holding {current.electrons} electrons. That is{' '}
          {current.spinOrbitals} qubits under a direct encoding,{' '}
          {big(current.integrals)} distinct two-electron integrals to handle,
          and {big(current.determinants)} determinants for an exact classical
          calculation.
        </p>
      )}

      <p className="fig12-verdict is-warn">
        Read the columns against each other. The qubit count crawls from 4 to
        108, which is a factor of 27. Over the same rows the determinant count
        goes from 4 to about 10^30, which is a factor of 10^29. The qubit
        count is not what makes this problem hard, and a proposal that quotes
        only the qubit count has quoted the easy number.
      </p>

      <p className="fig12-note">
        FeMoco is the active site of nitrogenase, the enzyme that fixes
        atmospheric nitrogen at ambient temperature and pressure. Industry does
        the same reaction at four hundred degrees and two hundred atmospheres,
        so understanding how the enzyme manages it is the standard example of a
        chemistry problem worth a machine. The (54 electron, 54 orbital) active
        space quoted here is the one from the resource estimates in the
        literature, and note what an active space is: a decision to treat only
        the interesting orbitals exactly, made because treating all of them is
        out of the question.
      </p>
    </div>
  )
}
