import { useState } from 'react'
import { svgStyle, scales, path } from './deShared.js'
import Axes from './DeAxes.jsx'
import { Chips } from './snShared.jsx'
import SettledReadout from './SettledReadout'
import { fmt } from './qnShared.js'
import { qcnnRun, correlatorRule, endCorrelator, QCNN_TRAIN_H, phaseLabel } from '../../../lib/ml/qnn.js'

/**
 * Fig. - a four-qubit QCNN trained on eight ground states of the Ising
 * chain, and the one-number classical rule beside it. Top: the layers
 * (convolution with shared angles, pooling into two qubits, a last
 * convolution, read one qubit). Below: the trained output against the field
 * h, or the end-to-end correlator ⟨Z0 Z3⟩ with its threshold. The dotted
 * line is h = 1, where the infinite chain changes phase.
 */

const W = 300
const H = 160

function Layers() {
  const y = (q) => 12 + q * 14
  const box = (x, q0, q1, label, shade) => (
    <g key={`${x}-${q0}`}>
      <rect x={x} y={y(q0) - 6} width={30} height={y(q1) - y(q0) + 12} rx={3} fill={shade} stroke="var(--border-strong)" />
      <text x={x + 15} y={(y(q0) + y(q1)) / 2 + 3} fontSize="7.5" textAnchor="middle" fill="var(--text-primary)">{label}</text>
    </g>
  )
  return (
    <svg viewBox="0 0 300 66" style={svgStyle(22)} role="img" aria-label="QCNN layers: convolutions on qubit pairs 0 and 1, 2 and 3, then 1 and 2, pooling from qubits 0 and 3 into 1 and 2, a last convolution on 1 and 2, then read qubit 2.">
      {[0, 1, 2, 3].map((q) => (
        <g key={q}>
          <text x={10} y={y(q) + 3} fontSize="8" fill="var(--text-secondary)">q{q}</text>
          <line x1={22} y1={y(q)} x2={(q === 0 || q === 3) ? 182 : 280} y2={y(q)} stroke="var(--border-strong)" />
        </g>
      ))}
      {box(40, 0, 1, 'C', 'var(--surface-soft)')}
      {box(40, 2, 3, 'C', 'var(--surface-soft)')}
      {box(90, 1, 2, 'C′', 'var(--surface-soft)')}
      {box(140, 0, 1, 'P', 'var(--surface-soft)')}
      {box(140, 2, 3, 'P', 'var(--surface-soft)')}
      {box(200, 1, 2, 'C″', 'var(--surface-soft)')}
      <text x={284} y={y(2) + 3} fontSize="8" fill="var(--text-primary)">Z</text>
    </svg>
  )
}

export default function QnQcnn() {
  const [view, setView] = useState('qcnn')
  const q = qcnnRun()
  const rule = correlatorRule()
  const s = scales({ W, H, x0: 0, x1: 2.1, y0: view === 'qcnn' ? -1.05 : 0, y1: 1.05 })
  const f = view === 'qcnn' ? q.f : endCorrelator
  const cut = view === 'qcnn' ? 0 : rule.threshold
  const cross = view === 'qcnn' ? q.crossing : rule.crossing
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Classifier" value={view} onChange={setView} options={[{ value: 'qcnn', label: 'Trained QCNN' }, { value: 'rule', label: 'Correlator rule' }]} />
      </div>
      <Layers />
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={view === 'qcnn'
          ? `Trained QCNN output against field h. It crosses zero at h = ${fmt(q.crossing, 2)}. Test accuracy ${fmt(q.test, 3)}.`
          : `End-to-end correlator against field h. It crosses the threshold ${fmt(rule.threshold, 3)} at h = ${fmt(rule.crossing, 2)}. Test accuracy ${fmt(rule.test, 3)}.`}>
        <Axes s={s} xTicks={[0, 0.5, 1, 1.5, 2]} yTicks={view === 'qcnn' ? [-1, 0, 1] : [0, 0.5, 1]} xLabel="field h" yLabel={view === 'qcnn' ? 'QCNN output' : '⟨Z0 Z3⟩'} fmtX={(v) => v.toFixed(1)} fmtY={(v) => fmt(v, 1)} />
        <line x1={s.sx(1)} y1={s.top} x2={s.sx(1)} y2={s.bottom} stroke="var(--border)" strokeDasharray="2 3" />
        <line x1={s.left} y1={s.sy(cut)} x2={s.right} y2={s.sy(cut)} stroke="var(--text-secondary)" strokeDasharray="4 3" />
        <path d={path(f, 0.05, 2.05, s.sx, s.sy, 80)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        {QCNN_TRAIN_H.map((h) => (
          <circle key={h} cx={s.sx(h)} cy={s.sy(f(h))} r="2.8" fill={phaseLabel(h) > 0 ? 'var(--ch-accent)' : 'var(--surface-soft)'} stroke="var(--ch-accent)" />
        ))}
        {cross != null && <line x1={s.sx(cross)} y1={s.sy(cut) - 6} x2={s.sx(cross)} y2={s.sy(cut) + 6} stroke="var(--text-primary)" strokeWidth="1.5" />}
      </svg>
      <p className="fig-dm-readout">
        <span>Crosses at h = <b>{fmt(cross, 2)}</b></span>
        <span>Test accuracy: <b>{fmt(view === 'qcnn' ? q.test : rule.test, 3)}</b></span>
        <span>Trained numbers: <b>{view === 'qcnn' ? `${q.params} angles` : '1 threshold'}</b></span>
      </p>
      <SettledReadout text={view === 'qcnn' ? `QCNN crosses at h ${fmt(q.crossing, 2)}, test accuracy ${fmt(q.test, 3)}.` : `Correlator rule crosses at h ${fmt(rule.crossing, 2)}, test accuracy ${fmt(rule.test, 3)}.`} />
    </div>
  )
}
