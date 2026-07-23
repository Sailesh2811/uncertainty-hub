import { useState } from 'react'

// Shor's algorithm demo: factoring reduces to finding the period r of
// f(x) = aˣ mod N. The quantum part finds r; classical post-processing
// recovers the factors via gcd(a^{r/2} ± 1, N).
function gcd(a, b) { while (b) { [a, b] = [b, a % b] } return a }
function modpow(base, exp, mod) {
  let r = 1; base %= mod
  for (let i = 0; i < exp; i += 1) r = (r * base) % mod
  return r
}

const N_OPTIONS = [15, 21, 35]
const COPRIMES = {
  15: [2, 4, 7, 8, 11, 13],
  21: [2, 5, 8, 10, 11, 13],
  35: [2, 3, 4, 6, 8, 9, 12],
}

function analyze(N, a) {
  const seq = []
  let r = 0
  for (let x = 1; x <= N; x += 1) {
    const v = modpow(a, x, N)
    seq.push(v)
    if (v === 1) { r = x; break }
  }
  let factors = null, note = ''
  if (r === 0) { note = 'No period found in range.' }
  else if (r % 2 !== 0) { note = `Period r = ${r} is odd — try a different a.` }
  else {
    const half = modpow(a, r / 2, N)
    if (half === N - 1) { note = `a^(r/2) ≡ −1 (mod N) — try a different a.` }
    else {
      const f1 = gcd(half - 1, N), f2 = gcd(half + 1, N)
      factors = [f1, f2].filter(f => f > 1 && f < N)
      if (factors.length) note = `Period r = ${r} → factors found!`
      else note = 'Trivial factors — try a different a.'
    }
  }
  return { seq: seq.slice(0, Math.max(r, 1)) , r, factors, note }
}

export default function ShorLab() {
  const [N, setN] = useState(15)
  const [a, setA] = useState(7)

  const { seq, r, factors, note } = analyze(N, a)
  const maxVal = Math.max(...seq, 1)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="soft-panel p-4 md:p-5">
        <p className="section-eyebrow" style={{ marginBottom: 6 }}>Interactive Lab</p>
        <h3 className="section-title">Shor's Period Finding</h3>
        <p style={{ margin: '8px 0 0', color: 'var(--text-secondary)', fontSize: 14, lineHeight: 1.7 }}>
          Pick a number N to factor and a base a. The function f(x) = aˣ mod N is periodic — the quantum
          subroutine finds its period r, and a little classical number theory turns r into the factors of N.
        </p>
      </div>

      <div className="soft-panel p-4 md:p-5">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 20 }}>
          <div>
            <span className="section-eyebrow" style={{ display: 'block', marginBottom: 8 }}>Number N</span>
            <div style={{ display: 'flex', gap: 6 }}>
              {N_OPTIONS.map(v => (
                <button key={v} type="button" onClick={() => { setN(v); setA(COPRIMES[v][0]) }}
                  style={{
                    padding: '6px 14px', borderRadius: 8, cursor: 'pointer',
                    fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: 14,
                    border: `2px solid ${N === v ? 'var(--accent)' : 'var(--border)'}`,
                    background: N === v ? 'rgba(var(--accent-rgb),0.12)' : 'var(--surface-soft)',
                    color: N === v ? 'var(--accent-strong)' : 'var(--text-secondary)',
                  }}>{v}</button>
              ))}
            </div>
          </div>
          <div>
            <span className="section-eyebrow" style={{ display: 'block', marginBottom: 8 }}>Base a</span>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {COPRIMES[N].map(v => (
                <button key={v} type="button" onClick={() => setA(v)}
                  style={{
                    padding: '6px 12px', borderRadius: 8, cursor: 'pointer',
                    fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: 13,
                    border: `2px solid ${a === v ? 'var(--accent)' : 'var(--border)'}`,
                    background: a === v ? 'rgba(var(--accent-rgb),0.12)' : 'var(--surface-soft)',
                    color: a === v ? 'var(--accent-strong)' : 'var(--text-secondary)',
                  }}>{v}</button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="soft-panel p-4 md:p-5">
        <p className="section-eyebrow" style={{ marginBottom: 6 }}>f(x) = {a}ˣ mod {N}</p>
        <p style={{ margin: '0 0 14px', fontSize: 13, color: 'var(--text-secondary)' }}>
          The sequence repeats every <strong>r = {r}</strong> steps — that is the period.
        </p>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height: 150 }}>
          {seq.map((v, x) => (
            <div key={x} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, minWidth: 0 }}>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-secondary)' }}>{v}</span>
              <div style={{ flex: 1, width: '100%', display: 'flex', alignItems: 'flex-end' }}>
                <div style={{ width: '100%', height: `${(v / maxVal) * 100}%`, minHeight: 2, background: 'var(--accent)', borderRadius: '3px 3px 0 0', opacity: 0.85 }} />
              </div>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-muted)' }}>{x + 1}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="soft-panel p-4 md:p-5" style={{
        borderLeft: `3px solid ${factors && factors.length ? 'var(--accent)' : '#DB2777'}`,
      }}>
        <p className="section-eyebrow" style={{ marginBottom: 8 }}>Classical post-processing</p>
        {factors && factors.length ? (
          <p style={{ margin: 0, fontSize: 15, color: 'var(--text-primary)', lineHeight: 1.7 }}>
            gcd({a}<sup>{r}/2</sup> ± 1, {N}) → <strong className="font-mono" style={{ color: 'var(--accent-strong)', fontSize: 18 }}>
              {N} = {factors[0]} × {Math.round(N / factors[0])}
            </strong>
          </p>
        ) : (
          <p style={{ margin: 0, fontSize: 14, color: 'var(--text-secondary)' }}>{note}</p>
        )}
      </div>
    </div>
  )
}
