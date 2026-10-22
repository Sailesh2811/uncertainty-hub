import { useState } from 'react'
import { FlaskConical, Layers, ShieldCheck, SlidersHorizontal } from 'lucide-react'
import MathText from '../MathText.jsx'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import {
  CONCAT_THRESHOLD,
  DISTILL_FIXED_POINT,
  DISTILL_INPUTS,
  LAB_DISTANCES,
  P_STEPS,
  SURFACE_PREFACTOR,
  SURFACE_THRESHOLD,
  TARGETS,
  concatRows,
  distanceForTarget,
  distillLadder,
  distillRoundsNeeded,
  levelsNeeded,
  patchQubits,
  sci,
  surfaceLadder,
  surfaceRate,
} from '../../lib/quantum/ftScaling.js'

// The fault tolerance lab: three deterministic scaling laws on one set of
// controls, each the same formula the chapter derives (see
// lib/quantum/ftScaling.js, which imports them from the chapter's own
// figures/faultTolerance.js).
//
// The previous lab sprayed random errors on a grid, "decoded" any set of at
// most (d - 1) / 2 of them regardless of where they were, quoted thresholds
// that matched nothing in the chapter, and made the logical error rate grow
// with every decoding cycle. Nothing here is random: moving a control moves a
// number the reader can check by hand against the chapter.

const DISTILL_STEPS = [1e-3, 2e-3, 5e-3, 1e-2, 2e-2, 5e-2, 0.1, 0.15, 0.2]
const MAX_ROUNDS = 3

const pct = (x) => `${(x * 100).toPrecision(2)}%`
const qubitText = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)} million` : n.toLocaleString('en-US'))

/** Bar height on a log scale from 1e-18 (empty) up to 1 (full). */
function barHeight(rate) {
  if (rate <= 0) return 3
  return Math.max(3, Math.min(100, ((Math.log10(rate) + 18) / 18) * 100))
}

function LabCard({ icon, eyebrow, title, children }) {
  const Icon = icon
  return (
    <section className="vqa-lab-card">
      <div className="vqa-lab-card-header">
        <div className="vqa-lab-card-heading">
          <div className="vqa-lab-card-icon"><Icon size={18} aria-hidden="true" /></div>
          <div>
            {eyebrow && <p className="vqa-lab-card-eyebrow">{eyebrow}</p>}
            <h4 className="vqa-lab-card-title">{title}</h4>
          </div>
        </div>
      </div>
      <div className="vqa-lab-card-body">{children}</div>
    </section>
  )
}

function Tile({ label, value }) {
  return (
    <div className="vqa-lab-status-tile">
      <span className="vqa-lab-status-label">{label}</span>
      <strong className="vqa-lab-status-value">{value}</strong>
    </div>
  )
}

export default function FaultTolerantSimulator({ lesson }) {
  const [pIndex, setPIndex] = useState(P_STEPS.indexOf(1e-3))
  const [distance, setDistance] = useState(7)
  const [targetIndex, setTargetIndex] = useState(2)
  const [inIndex, setInIndex] = useState(DISTILL_STEPS.indexOf(1e-2))

  const p = P_STEPS[pIndex]
  const target = TARGETS[targetIndex]
  const pIn = DISTILL_STEPS[inIndex]

  const below = p < SURFACE_THRESHOLD
  const ladder = surfaceLadder(p)
  const pL = surfaceRate(p, distance)
  const dNeeded = distanceForTarget(p, target)

  const concat = concatRows(p)
  const levels = levelsNeeded(p, target)
  const concatBelow = p < CONCAT_THRESHOLD

  const distill = distillLadder(pIn, MAX_ROUNDS)
  const rounds = distillRoundsNeeded(pIn, target)
  const distillHelps = pIn < DISTILL_FIXED_POINT

  const surfaceVerdict = below
    ? 'Below the surface code threshold: every step up in distance lowers the logical error rate.'
    : 'At or above the surface code threshold: a bigger patch has more ways to fail, so the logical error rate rises with distance.'

  return (
    <div className="vqa-lab-shell ftlab">
      <div className="section-heading">
        <p className="section-eyebrow">Fault tolerance lab</p>
        <h3 className="section-title">What a target error rate costs, three ways</h3>
        <p className="section-subtitle text-sm md:text-base">
          Set one physical error rate p and read what the surface code, a concatenated code and
          magic state distillation each do with it, and how many physical qubits that takes.
        </p>
      </div>

      <GuidedExperiments experiments={lesson?.guided_experiments} />

      <LabCard icon={SlidersHorizontal} eyebrow="Controls" title="Physical error rate and target">
        <div className="vqa-lab-field">
          <label className="vqa-lab-field-label" htmlFor="ftlab-p">
            Physical error rate per operation: p = {sci(p)} ({pct(p)})
          </label>
          <input
            id="ftlab-p"
            type="range"
            min="0"
            max={P_STEPS.length - 1}
            step="1"
            value={pIndex}
            onChange={(e) => setPIndex(Number(e.target.value))}
            aria-valuetext={`p ${sci(p)}`}
            className="vqa-lab-range"
          />
        </div>
        <div className="vqa-lab-field">
          <label className="vqa-lab-field-label" htmlFor="ftlab-d">Surface code distance: d = {distance}</label>
          <input
            id="ftlab-d"
            type="range"
            min="3"
            max="15"
            step="2"
            value={distance}
            onChange={(e) => setDistance(Number(e.target.value))}
            aria-valuetext={`distance ${distance}`}
            className="vqa-lab-range"
          />
        </div>
        <div className="vqa-lab-field">
          <label className="vqa-lab-field-label" htmlFor="ftlab-target">Target logical error rate</label>
          <select
            id="ftlab-target"
            className="vqa-lab-select"
            value={targetIndex}
            onChange={(e) => setTargetIndex(Number(e.target.value))}
          >
            {TARGETS.map((t, i) => <option key={t} value={i}>{sci(t)}</option>)}
          </select>
        </div>
      </LabCard>

      <div className="vqa-lab-grid">
        <div className="vqa-lab-stack">
          <LabCard icon={ShieldCheck} eyebrow="1. Surface code" title="Logical error rate per cycle, by distance">
            <MathText value="p_L \approx A\left(\frac{p}{p_{th}}\right)^{(d+1)/2},\quad A = 0.1,\ p_{th} = 10^{-2}" display />
            <p className="vqa-lab-card-copy">
              This is the standard near-threshold heuristic, not a decoder run. A = {SURFACE_PREFACTOR} and
              p<sub>th</sub> = {pct(SURFACE_THRESHOLD)} are the values the chapter uses. Bars are on a log scale.
            </p>
            <div className="ftlab-chart" role="img" aria-label={`Logical error rate for distances ${LAB_DISTANCES.join(', ')} at p ${sci(p)}`}>
              {ladder.map((row) => (
                <div key={row.d} className="ftqc-bar-column">
                  <div className="ftqc-bar-track">
                    <span style={{ height: `${barHeight(row.rate)}%` }} data-active={row.d === distance} />
                  </div>
                  <strong>d={row.d}</strong>
                  <small>{sci(row.rate)}</small>
                </div>
              ))}
            </div>
            <p className={`ftlab-verdict${below ? '' : ' is-warn'}`}>{surfaceVerdict}</p>
            <div className="vqa-lab-status-grid">
              <Tile label={`p_L at d = ${distance}`} value={sci(pL)} />
              <Tile label="Qubits per logical qubit, 2d²" value={qubitText(patchQubits(distance))} />
              <Tile
                label={`Smallest d for ${sci(target)}`}
                value={dNeeded === null ? 'none' : `d = ${dNeeded}, ${qubitText(patchQubits(dNeeded))} qubits`}
              />
            </div>
          </LabCard>
        </div>

        <div className="vqa-lab-stack">
          <LabCard icon={Layers} eyebrow="2. Concatenation" title="Steane code inside Steane code">
            <MathText value="p_{k+1} = \frac{p_k^2}{p_{th}},\quad p_{th} = 10^{-4},\quad 7^k \text{ qubits}" display />
            <div className="ftlab-table-wrap" role="region" aria-label="Concatenation levels" tabIndex={0}>
              <table className="ftlab-table">
                <thead>
                  <tr><th scope="col">Level k</th><th scope="col">Logical error</th><th scope="col">Qubits</th></tr>
                </thead>
                <tbody>
                  {concat.map((row) => (
                    <tr key={row.level} className={row.level === levels ? 'is-current' : ''}>
                      <td>{row.level}</td>
                      <td>{sci(row.rate)}</td>
                      <td>{qubitText(row.qubits)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className={`ftlab-verdict${concatBelow ? '' : ' is-warn'}`}>
              {concatBelow
                ? levels === null
                  ? `Below the concatenation threshold, but more than eight levels would be needed for ${sci(target)}.`
                  : `Reaching ${sci(target)} takes ${levels} level${levels === 1 ? '' : 's'}, ${qubitText(7 ** levels)} physical qubits per logical qubit. The exponent doubles each level while the qubit count grows by 7.`
                : `p is at or above the concatenation threshold of ${sci(CONCAT_THRESHOLD)}, so every level squares a number above p_th and makes things worse. The surface code tolerates a hundred times more noise.`}
            </p>
          </LabCard>

          <LabCard icon={FlaskConical} eyebrow="3. Magic states" title="15-to-1 distillation">
            <MathText value="p_{out} = 35\,p_{in}^3,\quad 15 \text{ inputs per output}" display />
            <div className="vqa-lab-field">
              <label className="vqa-lab-field-label" htmlFor="ftlab-pin">Raw magic state error: p_in = {sci(pIn)}</label>
              <input
                id="ftlab-pin"
                type="range"
                min="0"
                max={DISTILL_STEPS.length - 1}
                step="1"
                value={inIndex}
                onChange={(e) => setInIndex(Number(e.target.value))}
                aria-valuetext={`p in ${sci(pIn)}`}
                className="vqa-lab-range"
              />
            </div>
            <div className="ftlab-table-wrap" role="region" aria-label="Distillation rounds" tabIndex={0}>
              <table className="ftlab-table">
                <thead>
                  <tr><th scope="col">Rounds</th><th scope="col">Output error</th><th scope="col">Raw states per output</th></tr>
                </thead>
                <tbody>
                  {distill.map((row) => (
                    <tr key={row.round} className={row.round === rounds ? 'is-current' : ''}>
                      <td>{row.round}</td>
                      <td>{sci(Math.min(1, row.rate))}</td>
                      <td>{qubitText(row.cost)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className={`ftlab-verdict${distillHelps ? '' : ' is-warn'}`}>
              {distillHelps
                ? rounds === null
                  ? `Each round helps, but more than eight would be needed for ${sci(target)}.`
                  : `${rounds} round${rounds === 1 ? '' : 's'} reach${rounds === 1 ? 'es' : ''} ${sci(target)}, at ${qubitText(DISTILL_INPUTS ** rounds)} raw states per clean one.`
                : `p_in is above the fixed point 1/√35 ≈ ${DISTILL_FIXED_POINT.toFixed(3)}, so 35 p³ is larger than p and every round makes the state worse.`}
            </p>
            <p className="vqa-lab-card-copy">
              The output can never be cleaner than the Clifford gates running the protocol. At d = {distance} those
              fail at about {sci(pL)} per cycle, so that is the floor under any number of rounds.
            </p>
          </LabCard>
        </div>
      </div>

      <p className="ftlab-note">
        All three numbers are closed-form scaling laws from the chapter, not simulations. They ignore how the
        decoder is built, correlated errors, the cost of moving magic states to where they are used, and the
        routing space between surface code patches, which roughly doubles the qubit bill again.
      </p>

      <SettledReadout
        text={`p ${sci(p)}. Surface code at distance ${distance}: logical error ${sci(pL)}, ${below ? 'below' : 'above'} threshold. Concatenation needs ${levels === null ? 'no reachable number of' : levels} levels for ${sci(target)}. Distillation from ${sci(pIn)} needs ${rounds === null ? 'no reachable number of' : rounds} rounds.`}
      />
    </div>
  )
}
