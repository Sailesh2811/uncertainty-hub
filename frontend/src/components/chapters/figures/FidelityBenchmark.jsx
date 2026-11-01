import { useState } from 'react'
import { circuitOf, run, collapseOn } from './registerMath.js'
import {
  prepare, BELL_MEAS, BRANCHES, partialPair, blochOf, blochOfAmps, correct,
  fidelityOf, CLASSICAL_FIDELITY,
} from './teleport.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. — the number an experiment has to beat, and what a real link scores.
 *
 * Any laboratory can claim to have teleported something. The question is
 * whether they did anything a classical channel could not, and there is a
 * sharp line: measure the unknown state, send the result, prepare it at the
 * other end. Averaged over states that scores exactly two thirds.
 *
 * So two thirds is the bar. Beating it is the standard evidence that a real
 * quantum channel was involved, and it is why teleportation papers quote an
 * average fidelity rather than a success rate.
 *
 * The curve is what a pure but weaker pair delivers, cos θ|00> + sin θ|11>.
 * With the standard protocol its average fidelity is exactly (2 + C)/3, C the
 * concurrence the readout prints, so it starts on the classical line at
 * θ = 0 (no entanglement) and is above it for every θ > 0. Only noise, which
 * this figure does not model, can push a real link down to the line or below;
 * the chapter says so in words rather than letting the curve imply it.
 */

/* Enough states to average honestly and few enough to compute at import time.
   A spiral over the sphere rather than random sampling, so the curve is smooth
   and identical on every render. */
const SAMPLES = 60

function averageFidelity(theta) {
  let total = 0
  for (let i = 0; i < SAMPLES; i += 1) {
    const z = 1 - (2 * (i + 0.5)) / SAMPLES
    const t = Math.acos(z)
    const p = i * 2.399963
    const want = blochOf(t, p)
    const full = run(circuitOf(3, [...prepare(t, p), ...partialPair(theta), ...BELL_MEAS]))
    for (const b of BRANCHES) {
      const first = collapseOn(full, 3, 0, b.q0)
      if (first.p < 1e-12) continue
      const second = collapseOn({ statevector: first.state }, 2, 0, b.q1)
      if (second.p < 1e-12) continue
      const got = blochOfAmps(correct(second.state, b.gates))
      total += ((first.p * second.p) * fidelityOf(got, want)) / SAMPLES
    }
  }
  return total
}

/**
 * How entangled the shared pair is, read off the engine rather than off the
 * raw amplitudes.
 *
 * The pair lives on q1 and q2 of a three qubit register while q0 sits in |0⟩,
 * so picking the four pair amplitudes out of the eight by hand means getting
 * the little-endian index arithmetic right, which is exactly the mistake this
 * chapter warns about twice. For a pure pair the concurrence follows from the
 * length of either qubit's Bloch vector, which `simulate` already returns.
 */
function pairConcurrence(theta) {
  const r = run(circuitOf(3, partialPair(theta))).reducedStates[1]
  const len = Math.hypot(r.x, r.y, r.z)
  return Math.sqrt(Math.max(0, 1 - len * len))
}

/* Computed once. It does not depend on anything the reader can change, and
   recomputing a few thousand simulations on every slider move would make the
   figure stutter. */
const STEPS = Array.from({ length: 16 }, (_, i) => i * 3)
const CURVE = STEPS.map((d) => ({
  d,
  f: averageFidelity((d * Math.PI) / 180),
  c: pairConcurrence((d * Math.PI) / 180),
}))

const W = 420
const H = 150
const PAD_L = 46

export default function FidelityBenchmark() {
  const [deg, setDeg] = useState(45)

  const point = CURVE.find((p) => p.d === deg) ?? CURVE[CURVE.length - 1]
  const beatsClassical = point.f > CLASSICAL_FIDELITY + 1e-6

  const x = (d) => PAD_L + (d / 45) * (W - PAD_L - 20)
  const y = (f) => H - 30 - ((f - 0.4) / 0.65) * (H - 50)

  return (
    <div className="fig8-panel fig-bench">
      <label className="fig8-slider">
        <span>Pair quality, at <b>{deg}°</b> of the preparation</span>
        <input
          type="range"
          min="0"
          max="45"
          step="3"
          value={deg}
          onChange={(e) => setDeg(Number(e.target.value))}
          aria-valuetext={`${deg} degrees`}
        />
      </label>

      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Average fidelity ${point.f.toFixed(3)} against pair quality`}>
        {[0.5, 2 / 3, 0.8, 1].map((f) => (
          <g key={f}>
            <line
              className={`fig8-axis${Math.abs(f - 2 / 3) < 1e-6 ? ' is-bound' : ' is-faint'}`}
              x1={PAD_L}
              y1={y(f)}
              x2={W - 20}
              y2={y(f)}
            />
            <text className="fig8-axis-label" x={PAD_L - 6} y={y(f) + 4} textAnchor="end">
              {f.toFixed(2)}
            </text>
          </g>
        ))}
        <text className="fig8-axis-label is-bound" x={W - 22} y={y(2 / 3) - 6} textAnchor="end">
          the classical bound
        </text>
        <polyline
          className="fig-bench-line"
          points={CURVE.map((p) => `${x(p.d).toFixed(1)},${y(p.f).toFixed(1)}`).join(' ')}
        />
        <circle className="fig-bench-dot" cx={x(point.d)} cy={y(point.f)} r="5" />
        <text className="fig8-axis-label" x={PAD_L} y={H - 8}>no entanglement</text>
        <text className="fig8-axis-label" x={W - 20} y={H - 8} textAnchor="end">a perfect pair</text>
      </svg>

      <dl className="fig8-readout">
        <div>
          <dt>How entangled the pair is</dt>
          <dd>{point.c.toFixed(3)}</dd>
        </div>
        <div>
          <dt>Average fidelity</dt>
          <dd className={beatsClassical ? 'is-key' : 'is-bad'}>{point.f.toFixed(3)}</dd>
        </div>
        <div>
          <dt>What a classical channel manages</dt>
          <dd>{CLASSICAL_FIDELITY.toFixed(3)}</dd>
        </div>
      </dl>
      <SettledReadout text={`Entanglement ${point.c.toFixed(3)}, average fidelity ${point.f.toFixed(3)}, ${beatsClassical ? 'above' : 'at or below'} the classical ${CLASSICAL_FIDELITY.toFixed(3)}`} />

      <p className={`fig8-verdict${beatsClassical ? ' is-on' : ' is-warn'}`}>
        {beatsClassical
          ? 'Above the line, so this link is doing something no classical strategy could. At a perfect pair the fidelity is 1 exactly, which is the only point where the transfer is not merely good but exact.'
          : 'On the line, which means a classical channel would have done as well. At 0° the pair has no entanglement left, so what Bob receives is no better than what Alice could have described over the telephone.'}
      </p>

      <p className="fig8-note">
        Averaged over sixty states spread evenly over the sphere, because
        fidelity for one convenient state says nothing. A protocol that only
        works on |0⟩ and |1⟩ is a classical channel with extra steps.
      </p>
    </div>
  )
}
