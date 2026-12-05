import { useState } from 'react'
import { Compass, FlaskConical, Grid3x3, Play, Shuffle, Target, Wand2 } from 'lucide-react'
import { PRIMES, ESTIMATORS, LEARNERS, groupFor, runTrial, runTrials, bsgsOps } from '../../lib/research/provableQML.js'
import { REPRO, pct, shotLabel } from '../../lib/research/qmlBench.js'

// One instance of the discrete-log learning problem, three learners on the
// same split: the quantum feature-map kernel (estimated from shots), a
// generic classical kernel on x, and the same feature-map kernel computed
// classically from a discrete-log table, which is possible only because p is
// small. Run many trials to put an error bar on each.

const SHOTS = [0, 1024, 64, 16, 4]
const ORDER = ['quantum', 'rbf', 'dlog']

function Gram({ K, labels, title, tone }) {
  const n = K.length
  const S = 240
  const cell = S / n
  let split = labels.findIndex((l) => l > 0)
  if (split < 0) split = n
  return (
    <figure className="pqk-gram">
      <figcaption className="pqk-gram-title">{title}</figcaption>
      <svg viewBox={`0 0 ${S + 2} ${S + 2}`} className="pqk-gram-svg" role="img" aria-label={`${title}, ${n} by ${n}, rows ordered by label then log`}>
        {K.map((row, i) => row.map((v, j) => (
          <rect key={`${i}-${j}`} x={1 + j * cell} y={1 + i * cell} width={cell + 0.4} height={cell + 0.4}
            className={`pqk-cell is-${tone}`} opacity={Math.max(0, Math.min(1, v)) * 0.92 + 0.03} />
        )))}
        <line x1={1 + split * cell} y1={1} x2={1 + split * cell} y2={1 + S} className="pqk-block-line" />
        <line x1={1} y1={1 + split * cell} x2={1 + S} y2={1 + split * cell} className="pqk-block-line" />
        <rect x={1} y={1} width={S} height={S} className="pqk-gram-frame" />
      </svg>
    </figure>
  )
}

export default function ProvableKernelStudio() {
  const [p, setP] = useState(257)
  const [nTrain, setNTrain] = useState(32)
  const [shots, setShots] = useState(64)
  const [estimator, setEstimator] = useState('inversion')
  const [seed, setSeed] = useState(1)
  const [summary, setSummary] = useState(null)

  const G = groupFor(p)
  const one = runTrial({ p, nTrain, shots, estimator, seed, keepGram: true })
  const change = (setter) => (v) => { setter(v); setSummary(null) }

  function runMany(cfg = { p, nTrain, shots, estimator, seed }, trials = 20) {
    setSummary({ cfg, trials, ...runTrials(cfg, trials) })
  }
  function reproduce() {
    setP(REPRO.p); setNTrain(REPRO.nTrain); setShots(REPRO.shots); setEstimator(REPRO.estimator)
    runMany({ p: REPRO.p, nTrain: REPRO.nTrain, shots: REPRO.shots, estimator: REPRO.estimator, seed }, REPRO.trials)
  }

  const coach = (() => {
    if (!summary) return { text: 'One trial is one random concept and one random sample. Is the gap between the learners real, or this draw? Liu et al. claim the quantum learner succeeds and every efficient classical one is stuck at chance.', cta: { label: `Reproduce: 20 trials at p = ${REPRO.p}, ${REPRO.shots} shots`, do: 'repro' } }
    if (summary.dlog.mean > 0.9 && shots !== 4) return { text: `The classical learner with a log table scores ${pct(summary.dlog.mean)}, the same as the quantum one: at p = ${summary.cfg.p} a table takes ${summary.cfg.p - 1} entries. The theorem is about p with hundreds of digits. How few shots does the quantum learner tolerate?`, cta: { label: 'Try 4 shots per entry', do: 'shots4' } }
    return { text: 'Open the Generalization tab to sweep training size, shots and p with error bars, and see whether the samples needed grow with p.' }
  })()
  function runCoach(cta) {
    if (cta.do === 'repro') reproduce()
    else if (cta.do === 'shots4') { setShots(4); runMany({ ...summary.cfg, shots: 4 }, summary.trials) }
  }

  return (
    <div className="qrng-lab ftq-lab">
      <div className="qrng-console">
        <header className="qrng-console-head">
          <span className="qrng-console-name"><Grid3x3 size={14} /> Three learners, one hard problem</span>
          <span className="qrng-lamps">
            <span className="qrng-lamp is-ok"><span className="qrng-lamp-dot" /> p = {p}, g = {G.g}, d = {G.d}</span>
            <span className={`qrng-lamp is-${summary ? 'ok' : 'idle'}`} role="status"><span className="qrng-lamp-dot" /> {summary ? `${summary.trials} trials` : 'One trial'}</span>
          </span>
        </header>
        <p className="qrng-mission">
          <Target size={14} />
          <span><strong>Question:</strong> the labels here depend on a discrete logarithm, which is hard to compute classically. How well do a quantum kernel, an ordinary classical kernel and a classical learner that is handed a table of logs each do, and from how few samples and shots?</span>
        </p>
        <div className="qrng-screen">
          <div className="qrng-readout">
            <span className="qrng-screen-label">Quantum kernel: accuracy on unseen points</span>
            <span className="qrng-readout-value">{pct(summary ? summary.quantum.mean : one.quantum.test)}</span>
            <span className="qrng-readout-meta">
              {summary ? ORDER.map((k) => (
                <span key={k} className="mc-meta-line">{LEARNERS[k].label}: {pct(summary[k].mean)} ± {pct(summary[k].se)} (range {pct(summary[k].min, 0)} to {pct(summary[k].max, 0)})</span>
              )) : ORDER.map((k) => <span key={k} className="mc-meta-line">{LEARNERS[k].label}: {pct(one[k].test)} this trial</span>)}
              <span className="mc-meta-line">{summary ? `${summary.trials} trials, ` : ''}{one.train} train, {one.test} test points{one.test < 100 ? ' (all the group has left)' : ''}</span>
              <span className="mc-meta-line">a log table here: {p - 1} entries; baby-step giant-step: about {bsgsOps(p)} steps</span>
            </span>
          </div>
          <div className="ftq-display">
            <span className="qrng-screen-label">Gram matrices, rows by label then log{one.gram.every > 1 ? `, every ${one.gram.every}th point` : ''}</span>
            <div className="pqk-gram-row">
              <Gram K={one.gram.quantum} labels={one.gram.labels} title={`Quantum, ${shotLabel(shots)} shots`} tone="q" />
              <Gram K={one.gram.rbf} labels={one.gram.labels} title="Classical RBF on x" tone="c" />
            </div>
            <span className="qrng-screen-hint ftq-model-line">
              Kernel ridge, λ 0.05 · {ESTIMATORS[estimator].label.toLowerCase()}, {shotLabel(shots)} shots per entry · concept shift s = {one.s} · seed {seed}
            </span>
          </div>
        </div>
        <div className="qrng-transport">
          <span className="ftq-transport-note">{nTrain} training points</span>
          <div className="qrng-control-btns">
            <button type="button" className="qrng-btn-primary" onClick={() => runMany()}><Play size={15} /> Run 20 trials</button>
            <button type="button" className="qrng-btn-ghost" onClick={reproduce}><FlaskConical size={14} /> Reproduce paper</button>
            <button type="button" className="qrng-btn-ghost" onClick={() => change(setSeed)(seed + 1)}><Shuffle size={14} /> New trial</button>
          </div>
        </div>
      </div>

      <div className="qrng-coach">
        <span className="qrng-coach-icon"><Compass size={15} /></span>
        <p className="qrng-coach-text"><span className="qrng-coach-label">Worth asking</span>{coach.text}</p>
        <div className="qrng-coach-actions">
          {coach.cta && <button type="button" className="qrng-btn-primary qrng-btn-sm" onClick={() => runCoach(coach.cta)}><Wand2 size={13} /> {coach.cta.label}</button>}
        </div>
      </div>

      <div className="qrng-modules">
        <div className="qrng-module">
          <section className="qrng-stage">
            <header className="qrng-stage-head">
              <span className="qrng-register-title">Instance</span>
              <span className="qrng-stage-note">Each trial draws a new hidden rule and new sample points from its seed.</span>
            </header>
            <div className="ftq-sweep-grid">
              <div className="ftq-field">
                <span className="ftq-field-label">Size of the problem (prime p)</span>
                <div className="bell-gate-row" role="group" aria-label="Prime p">
                  {PRIMES.map((v) => <button key={v} type="button" className={`qaoa-pill${p === v ? ' is-on' : ''}`} aria-pressed={p === v} onClick={() => change(setP)(v)}>{v}</button>)}
                </div>
              </div>
              <label className="ftq-field">
                <span className="ftq-field-label">Training points {nTrain}</span>
                <input type="range" min="4" max="128" step="4" value={nTrain} onChange={(e) => change(setNTrain)(Number(e.target.value))} aria-valuetext={`${nTrain} training points`} />
              </label>
              <div className="ftq-field">
                <span className="ftq-field-label">Shots per kernel entry</span>
                <div className="bell-gate-row" role="group" aria-label="Shots per kernel entry">
                  {SHOTS.map((v) => <button key={v} type="button" className={`qaoa-pill${shots === v ? ' is-on' : ''}`} aria-pressed={shots === v} onClick={() => change(setShots)(v)}>{shotLabel(v)}</button>)}
                </div>
              </div>
              <div className="ftq-field">
                <span className="ftq-field-label">How the kernel is measured</span>
                <div className="bell-gate-row" role="group" aria-label="Estimator">
                  {Object.entries(ESTIMATORS).map(([id, e]) => <button key={id} type="button" className={`qaoa-pill${estimator === id ? ' is-on' : ''}`} aria-pressed={estimator === id} onClick={() => change(setEstimator)(id)}>{e.label}</button>)}
                </div>
                <span className="ftq-field-note">{ESTIMATORS[estimator].blurb}</span>
              </div>
            </div>
            <ul className="ftq-list">
              {ORDER.map((k) => <li key={k} className="ftq-muted"><strong>{LEARNERS[k].label}.</strong> {LEARNERS[k].blurb}</li>)}
            </ul>
            <p className="qrng-fault-hint">
              The quantum kernel here is computed in your browser from a log table and then given shot noise, exactly as a quantum
              computer would return it. Liu et al. prove that, if discrete log is hard, no efficient classical learner can do better than
              chance by more than an inverse polynomial when p is large; at these primes a table is cheap, which the third learner shows.
            </p>
          </section>
        </div>
      </div>
    </div>
  )
}
