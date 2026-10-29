import { useState } from 'react'
import { deg, unambiguousPovm, trinePovm, trineProjectiveBest, TRINE } from '../../../lib/sensing/measurementTheory.js'
import SettledReadout from './SettledReadout'
import { svgStyle } from './deShared.js'

/**
 * Fig. - a measurement with three outcomes on a qubit.
 *
 * Two states: |0⟩ and |+⟩ (90° apart). The never-wrong POVM has three
 * elements: E1 along the state orthogonal to |+⟩ (so |+⟩ never fires it),
 * E2 along |1⟩ (so |0⟩ never fires it), and E? for the rest. Stacked bars
 * show what each state produces. Trine: three states 120° apart and the
 * three-outcome POVM Ek = (2/3)|ψk⟩⟨ψk|, which guesses right 2/3 of the time.
 */

const S = 130
const R = 50
const C = S / 2
const W = 180
const H = 120
const f3 = (v) => v.toFixed(3)

function Arrow({ th, color, label, len = R }) {
  return (
    <g>
      <line x1={C} y1={C} x2={C + len * Math.sin(th)} y2={C - len * Math.cos(th)} stroke={color} strokeWidth="2" />
      <text x={C + (len + 9) * Math.sin(th)} y={C - (len + 9) * Math.cos(th) + 3} fontSize="8" textAnchor="middle" fill={color}>{label}</text>
    </g>
  )
}

export default function MtPovm() {
  const [mode, setMode] = useState('two')
  const P = unambiguousPovm(deg(90))
  const T = trinePovm()
  const best = trineProjectiveBest()
  const sy = (v) => H - 22 - (H - 34) * v

  const stacks = [
    { label: 'from |0⟩', parts: [P.given1.one, P.given1.two, P.given1.unsure] },
    { label: 'from |+⟩', parts: [P.given2.one, P.given2.two, P.given2.unsure] },
  ]
  const colors = ['var(--ch-accent)', 'var(--signal)', 'var(--border-strong)']

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls" role="group" aria-label="Which example">
        <button type="button" className="btn-secondary btn-sm" aria-pressed={mode === 'two'} onClick={() => setMode('two')}>Never wrong: |0⟩ or |+⟩</button>
        <button type="button" className="btn-secondary btn-sm" aria-pressed={mode === 'trine'} onClick={() => setMode('trine')}>Trine: three states</button>
      </div>

      {mode === 'two' ? (
        <div className="fig-dm-two">
          <svg viewBox={`0 0 ${S} ${S}`} style={svgStyle(9)} role="img"
            aria-label="The states |0⟩ and |+⟩, and the two never-wrong measurement directions, one opposite |+⟩ and one along |1⟩.">
            <circle cx={C} cy={C} r={R} fill="none" stroke="var(--border-strong)" />
            <Arrow th={0} color="var(--text-secondary)" label="|0⟩" len={R * 0.7} />
            <Arrow th={deg(90)} color="var(--text-secondary)" label="|+⟩" len={R * 0.7} />
            <Arrow th={deg(270)} color="var(--ch-accent)" label="E1" />
            <Arrow th={deg(180)} color="var(--signal)" label="E2" />
          </svg>
          <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(11)} role="img"
            aria-label={`From |0⟩: says |0⟩ ${f3(P.given1.one)}, says |+⟩ 0, unsure ${f3(P.given1.unsure)}. From |+⟩: says |+⟩ ${f3(P.given2.two)}, says |0⟩ 0, unsure ${f3(P.given2.unsure)}.`}>
            <line x1={10} y1={sy(0)} x2={W - 10} y2={sy(0)} stroke="var(--border-strong)" />
            {stacks.map((st, i) => {
              const x = 34 + i * 70
              let acc = 0
              return (
                <g key={st.label}>
                  {st.parts.map((v, k) => {
                    const y0 = acc
                    acc += v
                    return v > 1e-9 ? <rect key={k} x={x} y={sy(acc)} width={36} height={sy(y0) - sy(acc)} fill={colors[k]} opacity="0.85" /> : null
                  })}
                  <text x={x + 18} y={H - 8} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{st.label}</text>
                </g>
              )
            })}
            <text x={W - 6} y={14} fontSize="8" textAnchor="end" fill="var(--ch-accent)">says |0⟩</text>
            <text x={W - 6} y={24} fontSize="8" textAnchor="end" fill="var(--signal)">says |+⟩</text>
            <text x={W - 6} y={34} fontSize="8" textAnchor="end" fill="var(--text-muted)">unsure</text>
          </svg>
        </div>
      ) : (
        <svg viewBox={`0 0 ${S} ${S}`} style={svgStyle(9)} role="img"
          aria-label="Three states 120 degrees apart on the Bloch circle, with the three POVM elements along them.">
          <circle cx={C} cy={C} r={R} fill="none" stroke="var(--border-strong)" />
          {TRINE.map((t, k) => <Arrow key={k} th={t} color={k === 0 ? 'var(--ch-accent)' : 'var(--signal)'} label={`ψ${k + 1}`} />)}
        </svg>
      )}

      <p className="fig-dm-readout">
        {mode === 'two' ? (
          <>
            <span>Right: <b>{f3(P.given1.one)}</b></span>
            <span>Wrong: <b>{f3(P.given1.two)}</b></span>
            <span>Unsure: <b>{f3(P.given1.unsure)}</b></span>
          </>
        ) : (
          <>
            <span>Trine POVM: <b>{f3(T.success)}</b></span>
            <span>Best projective guess: <b>{f3(best.success)}</b></span>
          </>
        )}
      </p>
      <SettledReadout text={mode === 'two'
        ? `Never-wrong measurement: right ${f3(P.given1.one)}, wrong 0, unsure ${f3(P.given1.unsure)}.`
        : `Trine: the POVM guesses right ${f3(T.success)}, the best projective guess ${f3(best.success)}.`} />
    </div>
  )
}
