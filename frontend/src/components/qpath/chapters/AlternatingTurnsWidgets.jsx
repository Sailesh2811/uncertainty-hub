import { useId, useState } from 'react'
import {
  LANDSCAPE,
  SQUARE,
  SQUARE_ANSWERS,
  SQUARE_PATTERNS,
  answerChance,
  averageScore,
  cellOf,
  dialAfterScoreTurn,
  qaoaChances,
  scoreLandscape,
  squareScore,
  tune,
  tunedDepths,
} from '../../../lib/qpathOptimise'
import { BitSwitch } from '../player/Bits'
import Heatmap from '../player/Heatmap'
import LevelBars from '../player/LevelBars'
import PhaseDial from '../player/PhaseDial'

// The interactive figures of Optimisation and finance, chapter 4, one per
// step that needs one. The steps (copy, order, tasks) are in
// AlternatingTurns.jsx. The problem is colouring the four corners of a
// square in two colours so no side joins two corners of the same colour
// (Max-Cut on a ring of four); the score of a colouring is the number of
// sides that do. Every chance, dial and average comes from
// lib/quantum/qaoa.js through lib/qpathOptimise.js, laid out in Q-Path
// order through the pattern string, so the answers are 0101 and 1010.
// Angles are in degrees: the score turn gamma from 0 to 180, the mixing
// turn beta from 0 to 90.

const pct = (p) => `${Math.round(p * 1000) / 10} per cent`
const deg = (v) => `${Math.round(v * 10) / 10}°`

const chanceItems = (chances) =>
  SQUARE_PATTERNS.map((p, i) => ({ key: p, value: chances[i], state: SQUARE_ANSWERS.includes(p) ? 'best' : undefined }))

function Chances({ chances, label }) {
  return <LevelBars items={chanceItems(chances)} max={0.5} format={(v) => `${Math.round(v * 100)}`} unit="%" label={label} />
}

function Slider({ name, value, min, max, step = 2.5, onChange }) {
  const id = useId()
  return (
    <div className="qpc-range">
      <label htmlFor={id}>{name}: <output>{deg(value)}</output></label>
      <input id={id} type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </div>
  )
}

/* ── 1. Colour the corners ───────────────────────────────── */
const CORNERS = [
  { x: 50, y: 40 },
  { x: 170, y: 40 },
  { x: 170, y: 160 },
  { x: 50, y: 160 },
]

export function Square({ pattern }) {
  const score = squareScore(pattern)
  return (
    <div className="qpc-lattice" role="img" aria-label={`The square coloured ${pattern}: ${score} of 4 sides join two corners of the same colour`}>
      <svg viewBox="0 0 220 200">
        {SQUARE.edges.map(([a, b]) => (
          <line
            key={`${a}${b}`}
            className={`qpc-lat-vec${pattern[a] === pattern[b] ? ' is-bad' : ''}`}
            x1={CORNERS[a].x}
            y1={CORNERS[a].y}
            x2={CORNERS[b].x}
            y2={CORNERS[b].y}
          />
        ))}
        {CORNERS.map((c, i) => (
          <g key={i}>
            <circle className={`qpc-lat-pt${pattern[i] === '1' ? ' is-picked' : ''}`} cx={c.x} cy={c.y} r="12" />
            <text x={c.x + (i === 1 || i === 2 ? 18 : -18)} y={c.y + 4} textAnchor="middle">{i + 1}</text>
          </g>
        ))}
      </svg>
    </div>
  )
}

export function ColourSquare({ complete }) {
  const [bits, setBits] = useState([0, 0, 0, 0])
  const pattern = bits.join('')
  function flip(i) {
    const next = bits.map((b, j) => (j === i ? 1 - b : b))
    setBits(next)
    if (squareScore(next.join('')) === 0) complete()
  }
  return (
    <div className="qpc-stack">
      <div className="qpc-dial-layout">
        <Square pattern={pattern} />
        <div className="qpc-switch-row" role="group" aria-label="The colour of each corner">
          {bits.map((b, i) => (
            <BitSwitch key={i} value={b} onToggle={() => flip(i)} label={`Corner ${i + 1}`} size="md" />
          ))}
        </div>
      </div>
      <p className="qpc-readout" aria-live="polite">
        Colouring <b>{pattern}</b>, score <b>{squareScore(pattern)}</b>: the dashed sides join two corners of the same colour.
      </p>
    </div>
  )
}

/* ── 3. The score turn ───────────────────────────────────── */
const DIALS = ['0000', '0001', '0101']
const near = (a, b) => Math.abs((((a - b) % 360) + 540) % 360 - 180) < 1

export function ScoreTurn({ complete, start = 0 }) {
  const [gamma, setGamma] = useState(start)
  const chances = qaoaChances([gamma], [0])
  const dials = DIALS.map((p) => dialAfterScoreTurn(p, gamma))
  function onChange(g) {
    setGamma(g)
    if (near(dialAfterScoreTurn('0101', g), 180) && near(dialAfterScoreTurn('0001', g), 270)) complete()
  }
  return (
    <div className="qpc-stack">
      <Slider name="Score turn" value={gamma} min={0} max={180} onChange={onChange} />
      <div className="qpc-two-dials">
        {DIALS.map((p, i) => (
          <div key={p} className="qpc-twin">
            <p className="qpc-twin-name">{p}, score {squareScore(p)}</p>
            <PhaseDial angle={dials[i]} dim label={`The dial of ${p}`} />
          </div>
        ))}
      </div>
      <Chances chances={chances} label="Chance of each colouring" />
      <p className="qpc-goal">Goal: the 0101 dial at a half turn and the 0001 dial pointing straight down</p>
    </div>
  )
}

/* ── 4. The mixing turn ──────────────────────────────────── */
export function MixTurn({ complete, gamma = 67.5, start = 0, target = 0.5 }) {
  const [beta, setBeta] = useState(start)
  const chances = qaoaChances([gamma], [beta])
  const hit = answerChance(chances)
  function onChange(b) {
    setBeta(b)
    if (answerChance(qaoaChances([gamma], [b])) >= target) complete()
  }
  return (
    <div className="qpc-stack">
      <Slider name="Mixing turn" value={beta} min={0} max={90} onChange={onChange} />
      <Chances chances={chances} label={`Chance of each colouring after a score turn of ${deg(gamma)}`} />
      <p className="qpc-goal">Goal: the two answers together above {Math.round(target * 100)} per cent</p>
      <p className="qpc-readout" aria-live="polite">
        Chance of an answer (0101 or 1010): <b>{pct(hit)}</b>.
      </p>
    </div>
  )
}

/* ── 5. The landscape of both turns ──────────────────────── */
const toCell = (p) => ({ col: (p.gamma / 180) * LANDSCAPE.cols - 0.5, row: (p.beta / 90) * LANDSCAPE.rows - 0.5 })

export function LandscapeMap({ complete, start = [30, 30], target = 1.05 }) {
  const [gamma, setGamma] = useState(start[0])
  const [beta, setBeta] = useState(start[1])
  const { grid } = scoreLandscape()
  const score = averageScore(gamma, beta)
  function change(g, b) {
    setGamma(g)
    setBeta(b)
    if (averageScore(g, b) <= target) complete()
  }
  return (
    <div className="qpc-stack">
      <Heatmap grid={grid} point={cellOf(gamma, beta)} xLabel="score turn" yLabel="mixing turn" label="Average score over both turns, darker is worse" />
      <Slider name="Score turn" value={gamma} min={0} max={180} onChange={(g) => change(g, beta)} />
      <Slider name="Mixing turn" value={beta} min={0} max={90} onChange={(b) => change(gamma, b)} />
      <p className="qpc-goal">Goal: an average score of {target.toFixed(2)} or less</p>
      <p className="qpc-readout" aria-live="polite">
        Average score: <b>{score.toFixed(2)}</b>. Random colouring: 2.00.
      </p>
    </div>
  )
}

/* ── 7. Let a computer tune the turns ────────────────────── */
export function TuneRun({ complete, done = false }) {
  const [ran, setRan] = useState(done)
  const t = ran ? tune() : null
  const { grid } = scoreLandscape()
  function go() {
    setRan(true)
    complete()
  }
  return (
    <div className="qpc-stack">
      <Heatmap
        grid={grid}
        path={t ? t.path.map(toCell) : []}
        point={t ? cellOf(t.gamma, t.beta) : null}
        xLabel="score turn"
        yLabel="mixing turn"
        label="Average score over both turns, with every setting the tuner tried"
      />
      <div className="qpc-actions">
        <button type="button" className="btn-primary" onClick={go} disabled={ran}>Tune</button>
      </div>
      <p className="qpc-readout" aria-live="polite">
        {t
          ? <>Started at about 17° and 17°. After <b>{t.evals}</b> tries: score turn {deg(t.gamma)}, mixing turn {deg(t.beta)}, average score <b>{t.score.toFixed(2)}</b>.</>
          : 'The tuner starts at about 17° for both turns.'}
      </p>
    </div>
  )
}

/* ── 8. Two rounds ───────────────────────────────────────── */
export function TwoRounds({ complete, target = 0.99 }) {
  const [p, setP] = useState(null)
  const d = p === null ? null : tunedDepths()[p - 1]
  const chances = d ? qaoaChances(d.gammas, d.betas) : null
  function pick(rounds) {
    setP(rounds)
    const r = tunedDepths()[rounds - 1]
    if (answerChance(qaoaChances(r.gammas, r.betas)) >= target) complete()
  }
  return (
    <div className="qpc-stack">
      <div className="qpc-picker" role="group" aria-label="How many rounds of the two turns">
        {[1, 2].map((r) => (
          <button key={r} type="button" className={`qpc-gate-btn${p === r ? ' is-on' : ''}`} aria-pressed={p === r} onClick={() => pick(r)}>
            {r === 1 ? 'One round' : 'Two rounds'}
          </button>
        ))}
      </div>
      {chances && <Chances chances={chances} label={`Chance of each colouring after ${p === 1 ? 'one round' : 'two rounds'}, tuned`} />}
      <p className="qpc-readout" aria-live="polite">
        {d ? <>Tuned in {d.evals} tries. Chance of an answer: <b>{pct(answerChance(chances))}</b>, average score {d.score.toFixed(2)}.</> : 'Pick a number of rounds.'}
      </p>
    </div>
  )
}
