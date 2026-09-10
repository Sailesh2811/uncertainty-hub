import { useMemo, useState } from 'react'
import { MAPPING_SIZES, mappingWeights, operatorWeights } from './quantumChemistry.js'

/**
 * Fig. - what it costs to make a qubit register behave like electrons.
 *
 * The left reading is per orbital, at one register size: how many qubits one
 * fermionic operator has to touch, orbital by orbital. Jordan-Wigner is cheap
 * at the bottom of the register and ruinous at the top, because the Z string
 * it needs is exactly as long as the number of orbitals below. Bravyi-Kitaev
 * is flat and short, and it is more expensive than Jordan-Wigner on the first
 * few orbitals, which is worth showing rather than hiding: the encoding is a
 * trade, not a free improvement.
 *
 * The right reading is the worst case against register size, and it is clean
 * enough to state as an identity. The test does: N against exactly
 * log2(N) + 1, for every size the figure offers.
 */

const W = 340
const H = 160
const PAD_L = 34
const PAD_R = 12
const PAD_T = 14
const PAD_B = 26

export default function ChemMapping() {
  const [sizeIndex, setSizeIndex] = useState(2)
  const n = MAPPING_SIZES[sizeIndex]

  const rows = useMemo(() => operatorWeights(n), [n])
  const worst = useMemo(() => mappingWeights(), [])
  const here = worst.find((w) => w.n === n)

  const barW = (W - PAD_L - PAD_R) / n
  const yPix = (w) => PAD_T + (1 - w / n) * (H - PAD_T - PAD_B)

  return (
    <div className="fig12-panel fig-chem-map">
      <div className="fig12-chips" role="group" aria-label="How many spin orbitals">
        {MAPPING_SIZES.map((value, i) => (
          <button
            key={value}
            type="button"
            className={`fig12-chip${i === sizeIndex ? ' is-active' : ''}`}
            onClick={() => setSizeIndex(i)}
          >
            {value} orbitals
          </button>
        ))}
      </div>

      <svg
        className="fig-chem-map-svg"
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label="Number of qubits one fermionic operator touches, orbital by orbital, under each encoding"
      >
        <line className="fig12-axis is-faint" x1={PAD_L} y1={yPix(0)} x2={W - PAD_R} y2={yPix(0)} />
        {rows.map((row, i) => (
          <rect
            key={`jw${row.orbital}`}
            className="fig-chem-map-bar is-jw"
            x={PAD_L + i * barW}
            y={yPix(row.jordanWigner)}
            width={Math.max(barW - 1, 0.6)}
            height={Math.max(0, yPix(0) - yPix(row.jordanWigner))}
          />
        ))}
        {rows.map((row, i) => (
          <rect
            key={`bk${row.orbital}`}
            className="fig-chem-map-bar is-bk"
            x={PAD_L + i * barW}
            y={yPix(row.bravyiKitaev)}
            width={Math.max(barW - 1, 0.6)}
            height={Math.max(0, yPix(0) - yPix(row.bravyiKitaev))}
          />
        ))}
        <text className="fig12-axis-label" x={PAD_L - 6} y={yPix(n) + 4} textAnchor="end">{n}</text>
        <text className="fig12-axis-label" x={PAD_L - 6} y={yPix(0) + 3} textAnchor="end">0</text>
        <text className="fig12-axis-label" x={W - PAD_R} y={H - 8} textAnchor="end">orbital index</text>
      </svg>

      <p className="fig12-label">
        One bar per orbital. Tall pale bars are <b>Jordan-Wigner</b>, short
        solid ones are <b>Bravyi-Kitaev</b>. The vertical axis is how many
        qubits one operator on that orbital touches.
      </p>

      <dl className="fig12-readout">
        <div>
          <dt>Jordan-Wigner, worst case</dt>
          <dd className="is-bad">{here.jordanWigner} qubits</dd>
        </div>
        <div>
          <dt>Bravyi-Kitaev, worst case</dt>
          <dd className="is-key">{here.bravyiKitaev} qubits</dd>
        </div>
        <div>
          <dt>Which is log2({n}) + 1</dt>
          <dd>{Math.log2(n)} + 1</dd>
        </div>
        <div>
          <dt>Cheapest orbital under Jordan-Wigner</dt>
          <dd>{rows[0].jordanWigner} qubit</dd>
        </div>
      </dl>

      <p className="fig12-verdict is-on">
        Bravyi-Kitaev is not a cleverer way of storing the same thing. It
        stores something different: a mixture of occupations and partial sums,
        arranged so that both the occupation of an orbital and the parity below
        it can be recovered from a logarithmic number of qubits. The identity
        it satisfies here is exact at every size the figure offers.
      </p>

      <p className="fig12-note">
        Notice the first few orbitals, where Jordan-Wigner is the cheaper
        encoding. Nothing is free: Bravyi-Kitaev pays on the occupation to save
        on the parity. Which encoding wins in practice depends on the device as
        much as the molecule, since a long Z string is nearly free on hardware
        with all-to-all connectivity and expensive on a chip where every
        interaction has to be routed.
      </p>
    </div>
  )
}
