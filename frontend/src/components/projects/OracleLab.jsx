import { useMemo, useState } from 'react'
import { Search, Binary, Zap } from 'lucide-react'

// Interactive oracle explorer for the Deutsch-Jozsa / Bernstein-Vazirani project.
//
// Two modes share one punchline: a single quantum query answers a question that
// costs a classical computer many queries.
//   - Deutsch-Jozsa: pick a hidden function (constant or balanced) and the
//     measured register is all-zeros iff the function is constant.
//   - Bernstein-Vazirani: pick a hidden secret string and the measured register
//     IS that string, recovered in one shot.
//
// The verdicts are exact, so we compute the measurement outcome directly rather
// than running a simulator.

const N = 3
const ZEROS = '0'.repeat(N)

const DJ_FUNCS = [
  { key: 'const0', label: 'Constant (always 0)', kind: 'constant' },
  { key: 'const1', label: 'Constant (always 1)', kind: 'constant' },
  { key: 'parity', label: 'Balanced (parity)', kind: 'balanced' },
  { key: 'first', label: 'Balanced (first bit)', kind: 'balanced' },
]

function djOutcome(kind) {
  // Constant -> all zeros. Balanced -> any non-zero string (we show 111 / 100
  // as representative deterministic outcomes for these two oracles).
  return kind === 'constant' ? ZEROS : null
}

export default function OracleLab() {
  const [mode, setMode] = useState('dj') // 'dj' | 'bv'
  const [func, setFunc] = useState('parity')
  const [secret, setSecret] = useState([1, 0, 1]) // q2 q1 q0 visual order
  const [revealed, setRevealed] = useState(false)

  const dj = DJ_FUNCS.find((f) => f.key === func)

  const result = useMemo(() => {
    if (mode === 'dj') {
      const zeros = djOutcome(dj.kind) === ZEROS
      // representative non-zero register for the two balanced oracles
      const reg = dj.kind === 'constant' ? ZEROS : dj.key === 'parity' ? '111' : '100'
      return { register: reg, verdict: zeros ? 'constant' : 'balanced' }
    }
    const reg = secret.join('')
    return { register: reg, verdict: `secret = ${reg}` }
  }, [mode, dj, secret])

  const classicalQueries = mode === 'dj' ? Math.pow(2, N - 1) + 1 : N

  function toggleSecretBit(i) {
    setSecret((prev) => prev.map((b, j) => (j === i ? (b ? 0 : 1) : b)))
    setRevealed(false)
  }

  return (
    <div className="qrng-lab">
      <p className="qrng-lab-intro">
        Hand the quantum computer a hidden function as a black box and it answers in a{' '}
        <strong>single query</strong>. A classical computer would need{' '}
        <strong>{classicalQueries}</strong> queries for the same {N}-bit problem.
      </p>

      {/* Mode switch */}
      <div className="qrng-register">
        <div className="qrng-register-head">
          <span className="qrng-register-title">Algorithm</span>
        </div>
        <div className="bell-gate-row">
          <button
            type="button"
            className={`bell-toggle${mode === 'dj' ? ' is-on' : ''}`}
            onClick={() => { setMode('dj'); setRevealed(false) }}
            aria-pressed={mode === 'dj'}
          >
            <span className="bell-toggle-label">Deutsch–Jozsa</span>
            <span className="bell-toggle-sub">constant or balanced?</span>
          </button>
          <button
            type="button"
            className={`bell-toggle${mode === 'bv' ? ' is-on' : ''}`}
            onClick={() => { setMode('bv'); setRevealed(false) }}
            aria-pressed={mode === 'bv'}
          >
            <span className="bell-toggle-label">Bernstein–Vazirani</span>
            <span className="bell-toggle-sub">recover the secret</span>
          </button>
        </div>
      </div>

      {/* Configure the hidden function */}
      <div className="qrng-register">
        <div className="qrng-register-head">
          <span className="qrng-register-title">
            {mode === 'dj' ? 'Choose the hidden function' : 'Set the hidden secret string'}
          </span>
        </div>
        {mode === 'dj' ? (
          <div className="bell-gate-row" style={{ flexWrap: 'wrap' }}>
            {DJ_FUNCS.map((f) => (
              <button
                key={f.key}
                type="button"
                className={`bell-toggle${func === f.key ? ' is-on' : ''}`}
                onClick={() => { setFunc(f.key); setRevealed(false) }}
                aria-pressed={func === f.key}
              >
                <span className="bell-toggle-label">{f.label.split(' ')[0]}</span>
                <span className="bell-toggle-sub">{f.label.replace(/^\S+\s/, '')}</span>
              </button>
            ))}
          </div>
        ) : (
          <div className="bell-gate-row">
            {secret.map((b, i) => (
              <button
                key={i}
                type="button"
                className={`bell-toggle${b ? ' is-on' : ''}`}
                onClick={() => toggleSecretBit(i)}
                aria-pressed={b === 1}
              >
                <span className="bell-toggle-label">{b}</span>
                <span className="bell-toggle-sub">bit q{N - 1 - i}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Run the single query */}
      <div className="qrng-controls">
        <span className="qrng-shots" style={{ pointerEvents: 'none' }}>
          <span>Quantum queries: <strong>1</strong> · classical: <strong>{classicalQueries}</strong></span>
        </span>
        <div className="qrng-control-btns">
          <button type="button" className="qrng-btn-primary" onClick={() => setRevealed(true)}>
            <Zap size={16} /> Run 1 query
          </button>
        </div>
      </div>

      {/* Result */}
      {revealed ? (
        <div className="qrng-histogram">
          <div className="qrng-hist-head">
            <span className="qrng-stream-label">
              <Binary size={12} style={{ verticalAlign: '-1px' }} /> Measured input register
            </span>
            <span className="qrng-uniformity is-good">
              {mode === 'dj'
                ? (result.verdict === 'constant' ? 'All zeros → CONSTANT' : 'Non-zero → BALANCED')
                : <><Search size={12} style={{ verticalAlign: '-1px' }} /> Recovered {result.register}</>}
            </span>
          </div>
          <div className="bell-amps">
            {result.register.split('').map((bit, i) => (
              <div key={i} className="bell-amp-row">
                <span className="bell-amp-ket">q{N - 1 - i}</span>
                <span className="bell-amp-track">
                  <span className="bell-amp-fill" style={{ width: bit === '1' ? '100%' : '6%' }} />
                </span>
                <span className="bell-amp-val">{bit}</span>
              </div>
            ))}
          </div>
          {mode === 'bv' && (
            <p className="qrng-empty" style={{ marginTop: '0.5rem' }}>
              The whole {N}-bit secret fell out of a single measurement. Classically you would have to
              query the oracle once per bit.
            </p>
          )}
        </div>
      ) : (
        <p className="qrng-empty">Press <strong>Run 1 query</strong> to read the answer out of one measurement.</p>
      )}
    </div>
  )
}
