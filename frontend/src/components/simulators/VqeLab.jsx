import { useEffect, useMemo, useRef, useState } from 'react'
import { Play, RotateCcw } from 'lucide-react'
import CircuitRenderer from '../CircuitRenderer'
import MathText from '../MathText.jsx'
import RichMathText from '../RichMathText.jsx'
import { A, B, GROUND, ansatzOps, energy, expectation, gradient, termOps } from '../../lib/quantum/vqe.js'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'

const DEFAULT_THETA = 0.6

// Shots per term. 0 means the exact expectation value, which is what a
// simulator can print and a device cannot. Any other value draws that many
// plus-or-minus-one outcomes per term, so the energy becomes a sample mean
// with an error of about sqrt((1 - <P>^2) / S) per term, as part 06 derives.
const SHOT_CHOICES = [0, 100, 1000, 10000]

// A small seeded generator, so a resample is a new seed rather than a call to
// Math.random during render.
function mulberry32(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** The mean of `shots` draws of a plus or minus one outcome whose exact mean is `value`. */
function sampleMean(value, shots, rng) {
  const pPlus = (1 + value) / 2
  let sum = 0
  for (let i = 0; i < shots; i += 1) sum += rng() < pPlus ? 1 : -1
  return sum / shots
}

// VQE on H = Z + 0.6·X with the ansatz Ry(θ)|0⟩.
//
// The two expectation values are measured, not evaluated: ⟨Z⟩ from the ansatz
// as-is, ⟨X⟩ after a Hadamard rotates X into the computational basis. That
// split is the part of VQE a formula hides — a real device cannot measure H in
// one go, so every Pauli term costs its own circuit.

const W = 460
const Hgt = 200
const PAD = 34
const T_MAX = 2 * Math.PI
const E_MIN = -1.4
const E_MAX = 1.4

const xPix = t => PAD + (t / T_MAX) * (W - 2 * PAD)
const yPix = e => PAD + (1 - (e - E_MIN) / (E_MAX - E_MIN)) * (Hgt - 2 * PAD)

function TermCard({ term, coefficient, theta, note, sampled, shots }) {
  const exact = expectation(theta, term)
  const value = sampled ?? exact

  return (
    <div className="soft-panel p-3">
      <span className="value-label">
        <MathText raw value={`\\langle ${term} \\rangle`} />
      </span>
      <p className="font-mono" style={{ margin: '2px 0 0', fontSize: 20, fontWeight: 800, color: 'var(--text-primary)' }}>
        {value.toFixed(4)}
      </p>
      <p style={{ margin: '2px 0 6px', fontSize: 11, color: 'var(--text-muted)' }}>
        contributes {(coefficient * value).toFixed(4)}
        {shots > 0 && <> · from {shots.toLocaleString('en-US')} shots, exact {exact.toFixed(4)}</>}
      </p>
      <div className="lab-strip">
        <CircuitRenderer operations={termOps(theta, term)} initialState="|0>" fitToWidth />
      </div>
      <p style={{ margin: '6px 0 0', fontSize: 11, color: 'var(--text-muted)' }}>{note}</p>
    </div>
  )
}

export default function VqeLab({ lesson }) {
  const [theta, setTheta] = useState(DEFAULT_THETA)
  const [optimizing, setOptimizing] = useState(false)
  const [shots, setShots] = useState(0)
  const [draw, setDraw] = useState(1)
  const timerRef = useRef(null)

  useEffect(() => {
    if (!optimizing) return undefined
    let current = theta
    const learningRate = 0.15

    const tick = () => {
      const slope = gradient(current)
      current -= learningRate * slope
      setTheta(current)
      if (Math.abs(slope) < 1e-3) {
        setOptimizing(false)
        return
      }
      timerRef.current = setTimeout(tick, 40)
    }

    timerRef.current = setTimeout(tick, 40)
    return () => clearTimeout(timerRef.current)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [optimizing])

  const exactEnergy = energy(theta)

  // With a shot budget, each term is estimated from its own finite sample,
  // exactly as a device would report it. The seed depends on the draw counter
  // and the angle, so moving theta or pressing Resample gives a new sample.
  const sampled = useMemo(() => {
    if (shots === 0) return null
    const rng = mulberry32(draw * 7919 + Math.round(theta * 1000))
    const z = sampleMean(expectation(theta, 'Z'), shots, rng)
    const x = sampleMean(expectation(theta, 'X'), shots, rng)
    const sigma = Math.sqrt(
      (A * A * (1 - expectation(theta, 'Z') ** 2) + B * B * (1 - expectation(theta, 'X') ** 2)) / shots,
    )
    return { z, x, energy: A * z + B * x, sigma }
  }, [shots, draw, theta])

  const e = sampled ? sampled.energy : exactEnergy
  const gap = e - GROUND

  const curve = useMemo(() => Array.from({ length: 121 }, (_, i) => {
    const t = (i / 120) * T_MAX
    return `${xPix(t).toFixed(1)},${yPix(energy(t)).toFixed(1)}`
  }).join(' '), [])

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div className="soft-panel p-4 md:p-5">
        <div className="section-heading" style={{ marginBottom: 10 }}>
          <p className="section-eyebrow">Variational Loop</p>
          <h3 className="section-title">One angle, walked downhill</h3>
        </div>
        <RichMathText as="p" style={{ margin: 0, color: 'var(--text-secondary)', fontSize: 13.5, lineHeight: 1.7 }}>
          Tune θ to minimise ⟨ψ(θ)|H|ψ(θ)⟩ for H = Z + 0.6·X, or let the classical optimizer
          descend for you. The quantum computer only ever measures; the search is classical.
        </RichMathText>
      </div>

      <GuidedExperiments
        experiments={lesson?.guided_experiments}
        footnote="The energy is assembled from two separate measurements. Watch both as θ moves."
      />

      <div className="soft-panel p-4 md:p-5">
        <p className="section-eyebrow" style={{ marginBottom: 12 }}>
          Energy landscape <MathText raw value={String.raw`E(\theta)`} />
        </p>
        <svg
          viewBox={`0 0 ${W} ${Hgt}`}
          role="img"
          aria-label={`Energy against theta. At theta ${(theta * 180 / Math.PI).toFixed(0)} degrees the exact energy is ${exactEnergy.toFixed(3)}; the ground energy is ${GROUND.toFixed(3)}.`}
          style={{ width: '100%', maxWidth: W * 1.5, height: 'auto', display: 'block', margin: '0 auto' }}
        >
          <line x1={PAD} y1={yPix(GROUND)} x2={W - PAD} y2={yPix(GROUND)} stroke="var(--accent)" strokeWidth="1.4" strokeDasharray="5 4" opacity="0.7" />
          <text x={W - PAD} y={yPix(GROUND) - 6} textAnchor="end" fill="var(--accent-strong)" fontFamily="var(--font-mono)" fontSize="11">
            ground = {GROUND.toFixed(3)}
          </text>
          <line x1={PAD} y1={yPix(0)} x2={W - PAD} y2={yPix(0)} stroke="var(--border)" strokeWidth="1" />
          <polyline points={curve} fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeLinecap="round" />
          <line x1={xPix(theta)} y1={PAD} x2={xPix(theta)} y2={Hgt - PAD} stroke="var(--border)" strokeWidth="1" strokeDasharray="3 3" />
          <circle cx={xPix(theta)} cy={yPix(exactEnergy)} r="7" fill="var(--accent-strong)" stroke="var(--bg-card)" strokeWidth="2" />
          <text x={PAD} y={Hgt - 10} fill="var(--text-muted)" fontFamily="var(--font-mono)" fontSize="10">θ = 0</text>
          <text x={W - PAD} y={Hgt - 10} textAnchor="end" fill="var(--text-muted)" fontFamily="var(--font-mono)" fontSize="10">θ = 2π</text>
        </svg>

        <input
          type="range" min={0} max={T_MAX} step={0.01} value={theta}
          onChange={event => { setOptimizing(false); setTheta(Number(event.target.value)) }}
          aria-label="Ansatz angle theta"
          aria-valuetext={`theta ${(theta * 180 / Math.PI).toFixed(0)} degrees, energy ${e.toFixed(3)}`}
          style={{ width: '100%', accentColor: 'var(--accent)', marginTop: 8 }}
        />

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 12 }}>
          <button
            type="button"
            className="btn-primary btn-sm"
            onClick={() => setOptimizing(true)}
            disabled={optimizing}
          >
            <Play size={14} aria-hidden="true" /> {optimizing ? 'Optimizing…' : 'Optimize'}
          </button>
          <button
            type="button"
            className="btn-secondary btn-sm"
            onClick={() => { setOptimizing(false); setTheta(DEFAULT_THETA) }}
          >
            <RotateCcw size={14} aria-hidden="true" /> Reset
          </button>
          <span className="font-mono" style={{ alignSelf: 'center', fontSize: 12.5, color: 'var(--text-secondary)' }}>
            θ = {theta.toFixed(3)}, E = {exactEnergy.toFixed(4)} (exact)
          </span>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10, marginTop: 12 }}>
          <label htmlFor="vqe-lab-shots" style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Shots per term</label>
          <select
            id="vqe-lab-shots"
            value={shots}
            onChange={event => setShots(Number(event.target.value))}
            style={{ fontSize: 13 }}
          >
            {SHOT_CHOICES.map(s => (
              <option key={s} value={s}>{s === 0 ? 'Exact (no sampling)' : s.toLocaleString('en-US')}</option>
            ))}
          </select>
          <button
            type="button"
            className="btn-secondary btn-sm"
            onClick={() => setDraw(d => d + 1)}
            disabled={shots === 0}
          >
            Resample
          </button>
          {sampled && (
            <span className="font-mono" style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
              estimate {sampled.energy.toFixed(4)} ± {sampled.sigma.toFixed(4)}
            </span>
          )}
        </div>
        <p style={{ margin: '10px 0 0', fontSize: 13, color: 'var(--text-secondary)' }}>
          Try: drag θ to the lowest point of the curve yourself, then press Reset and Optimize and compare the energies.
          Then pick a shot count and press Resample a few times: the estimate scatters around the exact value, and the
          scatter shrinks only as one over the square root of the shots.
        </p>
        <SettledReadout
          text={`Theta ${(theta * 180 / Math.PI).toFixed(0)} degrees: ${sampled ? `estimated energy ${e.toFixed(4)} from ${shots} shots per term` : `energy ${e.toFixed(4)}`}, ${gap.toFixed(4)} above the ground energy ${GROUND.toFixed(3)}.`}
        />
      </div>

      {/* ── The two circuits the energy is actually built from ── */}
      <div className="soft-panel p-4 md:p-5">
        <p className="section-eyebrow" style={{ marginBottom: 4 }}>One term, one circuit</p>
        <p style={{ margin: '0 0 12px', fontSize: 12, color: 'var(--text-muted)' }}>
          H cannot be measured in one shot. Each Pauli term is measured in its own basis and the
          results are added up classically.
        </p>
        <div className="lab-grid">
          <TermCard term="Z" coefficient={A} theta={theta} sampled={sampled?.z} shots={shots} note="Measured straight off the ansatz." />
          <TermCard term="X" coefficient={B} theta={theta} sampled={sampled?.x} shots={shots} note="A Hadamard first, rotating X onto Z." />
        </div>
        <div className="lab-strip" style={{ marginTop: 12 }}>
          <div style={{ fontSize: 15, color: 'var(--text-primary)', minWidth: 'max-content' }}>
            <MathText raw value={`E = ${A}\\,\\langle Z\\rangle + ${B}\\,\\langle X\\rangle = ${e.toFixed(4)}`} />
          </div>
        </div>
      </div>

      <div className="section-grid" data-columns="3">
        <div className="value-card" style={{ textAlign: 'center' }}>
          <span className="value-label">Ansatz</span>
          <div className="lab-strip" style={{ marginTop: 6 }}>
            <CircuitRenderer operations={ansatzOps(theta)} initialState="|0>" fitToWidth />
          </div>
        </div>
        <div className="value-card" style={{ textAlign: 'center' }}>
          <span className="value-label">{sampled ? 'Estimated energy' : 'Current energy'}</span>
          <p className="font-mono" style={{ margin: '4px 0 0', fontSize: 22, fontWeight: 800, color: 'var(--text-primary)' }}>{e.toFixed(4)}</p>
        </div>
        <div className="value-card" style={{ textAlign: 'center' }}>
          <span className="value-label">Gap above ground</span>
          <p className="font-mono" style={{
            margin: '4px 0 0', fontSize: 22, fontWeight: 800,
            color: gap < 0.01 ? 'var(--accent-strong)' : 'var(--text-secondary)',
          }}>{gap.toFixed(4)}</p>
        </div>
      </div>
    </div>
  )
}
