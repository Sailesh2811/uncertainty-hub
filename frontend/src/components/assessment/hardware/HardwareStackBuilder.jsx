import { useMemo, useState } from 'react'
import { Check, X, RotateCcw, ClipboardCheck } from 'lucide-react'
import { componentById } from '../../../lib/assessment/hardwareChallenges.js'
import QpuStackFigure from './QpuStackFigure.jsx'
import TransmonFigure from './TransmonFigure.jsx'
import TransmonCircuit from './TransmonCircuit.jsx'
import StackFieldPlot from './StackFieldPlot.jsx'

const FIGURES = { stack: QpuStackFigure, transmon: TransmonFigure }

export default function HardwareStackBuilder({ item, answer, onAnswer, grade }) {
  const placements = answer || {}
  const [armedId, setArmedId] = useState(null)
  const [hoverSlotId, setHoverSlotId] = useState(null)
  // Not a boolean: a run counter. Clicking Validate again re-keys the
  // checklist below so its CSS stagger-in replays every time, even when the
  // design hasn't changed since the last click.
  const [validateRun, setValidateRun] = useState(0)

  const pool = useMemo(
    () => item.componentPool.map(componentById).filter(Boolean),
    [item.componentPool],
  )

  const usedIds = new Set(Object.values(placements))
  const armedRole = armedId ? componentById(armedId)?.category : null
  const Figure = FIGURES[item.layout] || QpuStackFigure
  const isTransmon = item.layout === 'transmon'

  function placeArmed(slotId) {
    if (placements[slotId]) {
      // Clicking a filled slot clears it — matches "click to place, click to
      // remove" rather than needing a separate delete control per slot.
      const next = { ...placements }
      delete next[slotId]
      onAnswer(next)
      return
    }
    if (!armedId) return
    onAnswer({ ...placements, [slotId]: armedId })
    setArmedId(null)
  }

  function reset() {
    onAnswer({})
    setArmedId(null)
    setValidateRun(0)
  }

  return (
    <div className="qr-hardware">
      <div className="qr-hardware-viewport">
        <div className="qr-hardware-scene">
          <Figure
            slots={item.slots}
            placements={placements}
            armedRole={armedRole}
            hoverSlotId={hoverSlotId}
            onPartClick={placeArmed}
            onHoverPart={setHoverSlotId}
          />
          {isTransmon && (
            <div className="qr-hardware-circuit-wrap">
              <span className="qr-hardware-circuit-label">Equivalent circuit</span>
              <TransmonCircuit />
            </div>
          )}
        </div>
        <div className="qr-hardware-plot-wrap">
          <StackFieldPlot slots={item.slots} placements={placements} />
        </div>
      </div>

      <div className="qr-hardware-side">
        <div className="qr-hardware-score">
          <span className="cs-panel-title">{isTransmon ? 'Design quality' : 'Stack quality'}</span>
          <div className={`cs-fidelity ${grade?.correct ? 'is-pass' : ''}`}>
            <div className="cs-fidelity-track">
              <div className="cs-fidelity-fill" style={{ width: `${Math.max(0, (grade?.detail?.score || 0) * 100)}%` }} />
            </div>
            <span className="cs-fidelity-value">{Math.round((grade?.detail?.score || 0) * 100)}%</span>
          </div>
          {grade?.correct && (
            <div className="cs-note is-ok"><Check size={14} /><span>Every slot filled correctly.</span></div>
          )}
        </div>

        <div className="qr-hardware-slots">
          {item.slots.map(slot => {
            const placedId = placements[slot.id]
            const placed = placedId ? componentById(placedId) : null
            const correct = placedId === slot.correctComponent
            return (
              <button
                type="button"
                key={slot.id}
                className={`qr-hardware-slot${placed ? (correct ? ' is-correct' : ' is-wrong') : ''}`}
                onClick={() => placeArmed(slot.id)}
                onMouseEnter={() => setHoverSlotId(slot.id)}
                onMouseLeave={() => setHoverSlotId(id => (id === slot.id ? null : id))}
                onFocus={() => setHoverSlotId(slot.id)}
                onBlur={() => setHoverSlotId(id => (id === slot.id ? null : id))}
                title={slot.hint}
              >
                <span className="qr-hardware-slot-label">{slot.label}</span>
                <span className="qr-hardware-slot-value">
                  {placed ? placed.name : (armedId ? 'Click to place' : 'Empty')}
                  {placed && (correct ? <Check size={13} /> : <X size={13} />)}
                </span>
              </button>
            )
          })}
        </div>

        <div className="qr-hardware-pool">
          <span className="cs-panel-title">Components</span>
          <div className="qr-hardware-chips">
            {pool.map(component => (
              <button
                type="button"
                key={component.id}
                className={`qr-hardware-chip${armedId === component.id ? ' is-armed' : ''}${usedIds.has(component.id) ? ' is-used' : ''}`}
                onClick={() => setArmedId(id => (id === component.id ? null : component.id))}
                title={component.blurb}
              >
                {component.name}
              </button>
            ))}
          </div>
          {armedId && (
            <p className="cs-caption">{componentById(armedId)?.blurb}</p>
          )}
        </div>

        <div className="qr-hardware-actions">
          <button type="button" className="cs-btn" onClick={() => setValidateRun(n => n + 1)}>
            <ClipboardCheck size={13} /> Validate design
          </button>
          <button type="button" className="cs-btn is-icon" onClick={reset} title="Clear everything you've placed" aria-label="Clear everything you've placed">
            <RotateCcw size={13} />
          </button>
        </div>

        {validateRun > 0 && (
          <div className="qr-hardware-checklist" key={validateRun}>
            <p className={`qr-hardware-checklist-verdict${grade?.correct ? ' is-pass' : ''}`}>
              {grade?.correct
                ? 'Design valid — every check passes.'
                : `${item.slots.length - (grade?.detail?.correct || 0)} of ${item.slots.length} checks failing.`}
            </p>
            <ul>
              {item.slots.map((slot, i) => {
                const placedId = placements[slot.id]
                const correct = placedId === slot.correctComponent
                return (
                  <li
                    key={slot.id}
                    className={correct ? 'is-pass' : 'is-fail'}
                    style={{ '--qr-checklist-i': i }}
                  >
                    {correct ? <Check size={12} /> : <X size={12} />}
                    <span>{slot.label}</span>
                  </li>
                )
              })}
            </ul>
          </div>
        )}
      </div>
    </div>
  )
}
