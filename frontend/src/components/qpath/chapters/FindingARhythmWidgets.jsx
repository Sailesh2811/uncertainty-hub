import { useMemo, useState } from 'react'
import { fourierPower, orbit, peakSpacing, peaks, periodOf, samplePower, spacingToPeriod, stripes } from '../../../lib/qpathRhythm'
import Counts from '../player/Counts'
import LevelBars from '../player/LevelBars'

// The interactive figures of Q-Path chapter 16, one per step that needs one.
// The steps themselves (copy, order, tasks) are in FindingARhythm.jsx. The
// repeating list is lib/qpathRhythm.js::orbit, a striped pattern is
// stripes, and the Fourier step is fourierPower, which hands out only the
// chances. Measured answers go through Counts (--signal); the stripes and
// the chances are computed values, drawn in ink by LevelBars. No number
// here is typed in.

const SIZE = 16
const PERIODS = [2, 4, 8]
const BASE = 2
const MODULUS = 15
const pct = (p) => `${Math.round(p * 1000) / 10}`

function PeriodPicker({ value, onChange, label, disabled = false }) {
  return (
    <div className="qpc-picker" role="group" aria-label={label}>
      {PERIODS.map((p) => (
        <button key={p} type="button" className={`qpc-gate-btn${value === p ? ' is-on' : ''}`} aria-pressed={value === p} disabled={disabled} onClick={() => onChange(p)}>
          Period {p}
        </button>
      ))}
    </div>
  )
}

function StripeBars({ bars, label }) {
  return (
    <LevelBars
      items={bars.map((v, x) => ({ key: String(x), value: v, state: v > 0 ? 'best' : undefined }))}
      format={(v) => v.toFixed(2)}
      max={1}
      label={label}
    />
  )
}

function PowerBars({ power, label }) {
  return (
    <LevelBars
      items={power.map((v, k) => ({ key: String(k), value: v, state: v > 0.01 ? 'best' : undefined }))}
      format={pct}
      unit="%"
      max={0.5}
      label={label}
    />
  )
}

/* ── 1. A list that repeats ──────────────────────────────── */
export function RepeatingList({ complete, length = 12 }) {
  const values = useMemo(() => orbit(BASE, MODULUS, length), [length])
  const period = periodOf(BASE, MODULUS)
  const [shown, setShown] = useState(1)
  const [guess, setGuess] = useState(null)
  const solved = guess === period
  function next() {
    setShown(Math.min(length, shown + 1))
  }
  function pick(p) {
    if (solved) return
    setGuess(p)
    if (p === period) complete()
  }
  const choices = [2, 3, 4, 5, 8]
  return (
    <div className="qpc-stack">
      <div className="qpc-strip" role="img" aria-label={`${BASE} to the power x, remainder after dividing by ${MODULUS}: ${values.slice(0, shown).map((v, x) => `x ${x} gives ${v}`).join(', ')}`}>
        {values.map((v, x) => (
          <span key={x} className={`qpc-strip-cell${x >= shown ? ' is-dim' : ''}`}>
            x = {x}: {x < shown ? v : '?'}
          </span>
        ))}
      </div>
      <div className="qpc-actions">
        <button type="button" className="btn-primary" onClick={next} disabled={shown >= length}>Next x</button>
      </div>
      <p className="qpc-readout" aria-live="polite">
        <span>Values listed: <b>{shown}</b></span>
      </p>
      <p className="qpc-goal">Goal: say how many steps it takes the list to repeat</p>
      <div className="qpc-picker" role="group" aria-label="The period of the list">
        {choices.map((p) => (
          <button key={p} type="button" className={`qpc-gate-btn${guess === p ? ' is-on' : ''}`} aria-pressed={guess === p} disabled={shown < 3 || solved} onClick={() => pick(p)}>
            {p}
          </button>
        ))}
      </div>
      {shown < 3 && <p className="qpc-caption">List a few values before you decide.</p>}
      {guess !== null && !solved && (
        <p className="qpc-feedback is-wrong"><b>Not quite.</b> Find the first x where the list is back at 1, the value it started from.</p>
      )}
      {solved && (
        <p className="qpc-feedback is-right"><b>Right.</b> {values.slice(0, period).join(', ')}, then back to {values[period]}: the list repeats every {period} steps.</p>
      )}
    </div>
  )
}

/* ── 3. Stripes ──────────────────────────────────────────── */
export function Stripes({ complete }) {
  const [period, setPeriod] = useState(null)
  const [seen, setSeen] = useState(() => new Set())
  const bars = stripes(SIZE, period ?? 1)
  function pick(p) {
    setPeriod(p)
    const next = new Set(seen).add(p)
    setSeen(next)
    if (seen.size < PERIODS.length && next.size === PERIODS.length) complete()
  }
  const lit = bars.filter((b) => b > 0).length
  return (
    <div className="qpc-stack">
      <PeriodPicker value={period} onChange={pick} label="The period of the stripes" />
      <StripeBars bars={bars} label={period ? `Sixteen bars striped with period ${period}` : 'Sixteen bars, all lit'} />
      <p className="qpc-caption" aria-live="polite">
        {period
          ? `Period ${period}: ${lit} of the 16 bars are lit, one in every ${period}, each at height ${bars.find((b) => b > 0).toFixed(2)} so the chances still add to 1.`
          : 'Pick a period. The lit bars will sit every period-th place along the sixteen.'}
      </p>
      <ul className="qpc-checklist">
        {PERIODS.map((p) => (
          <li key={p} className={seen.has(p) ? 'is-done' : ''}>
            Period {p}<span className="sr-only">{seen.has(p) ? ' (done)' : ''}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/* ── 4. The Fourier step ─────────────────────────────────── */
export function FourierStep({ complete, period = 4 }) {
  const bars = useMemo(() => stripes(SIZE, period), [period])
  const power = useMemo(() => fourierPower(bars), [bars])
  const [after, setAfter] = useState(false)
  function step() {
    if (after) return
    setAfter(true)
    complete()
  }
  const ks = peaks(power)
  return (
    <div className="qpc-stack">
      {after ? (
        <PowerBars power={power} label={`The chances after the Fourier step, period ${period}`} />
      ) : (
        <StripeBars bars={bars} label={`Sixteen bars striped with period ${period}`} />
      )}
      <div className="qpc-actions">
        <button type="button" className="btn-primary" onClick={step} disabled={after}>Fourier step</button>
      </div>
      <p className="qpc-readout" aria-live="polite">
        {after ? (
          <>
            <span>Peaks at <b>{ks.join(', ')}</b></span>
            <span>Each peak: <b>{pct(power[ks[0]])} per cent</b></span>
          </>
        ) : (
          <span>Lit bars at <b>{bars.map((b, x) => (b > 0 ? x : -1)).filter((x) => x >= 0).join(', ')}</b></span>
        )}
      </p>
      {after && (
        <p className="qpc-caption">
          The stripes became {ks.length} peaks, {peakSpacing(power)} apart, and every other outcome has no chance at all. Sixteen divided by the spacing gives back the period, {spacingToPeriod(SIZE, peakSpacing(power))}.
        </p>
      )}
    </div>
  )
}

/* ── 6. A hidden period ──────────────────────────────────── */
export function HiddenPeriod({ complete, period = null, offset = null, shots = 20, random = Math.random }) {
  const [hidden] = useState(() => ({
    period: period ?? PERIODS[Math.floor(Math.random() * PERIODS.length)],
    offset: offset ?? Math.floor(Math.random() * 2),
  }))
  const power = useMemo(() => fourierPower(stripes(SIZE, hidden.period, hidden.offset)), [hidden])
  const [counts, setCounts] = useState(null)
  const [guess, setGuess] = useState(null)
  const solved = guess === hidden.period
  function measure() {
    const fresh = samplePower(power, shots, random)
    setCounts(counts ? counts.map((c, k) => c + fresh[k]) : fresh)
  }
  function pick(p) {
    if (solved) return
    setGuess(p)
    if (p === hidden.period) complete()
  }
  const total = counts ? counts.reduce((a, b) => a + b, 0) : 0
  const landed = counts ? counts.map((c, k) => (c > 0 ? k : -1)).filter((k) => k >= 0) : []
  return (
    <div className="qpc-stack">
      <p className="qpc-caption">The stripes are hidden. Only the answers after the Fourier step come out.</p>
      <div className="qpc-actions">
        <button type="button" className="btn-primary" onClick={measure}>Measure {shots} copies</button>
      </div>
      <Counts rows={power.map((_, k) => ({ key: String(k), n: counts?.[k] ?? 0 }))} label={`${total} answers after the Fourier step`} />
      {counts && (
        <p className="qpc-readout" aria-live="polite">
          <span>Answers seen: <b>{landed.join(', ')}</b></span>
        </p>
      )}
      <p className="qpc-goal">Goal: read the spacing of the answers and name the hidden period</p>
      <PeriodPicker value={guess} onChange={pick} label="The hidden period" disabled={!counts || solved} />
      {guess !== null && !solved && (
        <p className="qpc-feedback is-wrong"><b>Not quite.</b> Sixteen divided by the gap between neighbouring answers is the period. Measure more copies if a peak is missing.</p>
      )}
      {solved && (
        <p className="qpc-feedback is-right"><b>Right.</b> The answers sat {SIZE / hidden.period} apart, and 16 divided by {SIZE / hidden.period} is {hidden.period}.</p>
      )}
    </div>
  )
}

/* ── 7. The offset does not move the peaks ───────────────── */
export function OffsetSlider({ complete, period = 4 }) {
  const [offset, setOffset] = useState(0)
  const [seen, setSeen] = useState(() => new Set([0]))
  const bars = useMemo(() => stripes(SIZE, period, offset), [period, offset])
  const power = useMemo(() => fourierPower(bars), [bars])
  function onChange(e) {
    const v = Number(e.target.value)
    setOffset(v)
    const next = new Set(seen).add(v)
    setSeen(next)
    if (seen.size < period && next.size === period) complete()
  }
  const lit = bars.map((b, x) => (b > 0 ? x : -1)).filter((x) => x >= 0)
  return (
    <div className="qpc-stack">
      <div className="qpc-range">
        <label htmlFor="qpc-rhythm-offset">Where the stripes start</label>
        <input id="qpc-rhythm-offset" type="range" min={0} max={period - 1} step={1} value={offset} onChange={onChange} />
        <output htmlFor="qpc-rhythm-offset">offset {offset}</output>
      </div>
      <StripeBars bars={bars} label={`Stripes with period ${period} starting at ${offset}`} />
      <PowerBars power={power} label={`The chances after the Fourier step, offset ${offset}`} />
      <p className="qpc-readout" aria-live="polite">
        <span>Lit bars at <b>{lit.join(', ')}</b></span>
        <span>Peaks at <b>{peaks(power).join(', ')}</b></span>
      </p>
      <p className="qpc-caption">
        {seen.size < period
          ? `Try every starting place, 0 to ${period - 1}.`
          : 'Every start moved the stripes and left the peaks where they were. The machine does not need to know where the rhythm began.'}
      </p>
    </div>
  )
}
