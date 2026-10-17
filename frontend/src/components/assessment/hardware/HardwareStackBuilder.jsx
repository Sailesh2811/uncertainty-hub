import { useMemo, useState } from 'react'
import { Check, X, RotateCcw, ClipboardCheck } from 'lucide-react'
import { componentById } from '../../../lib/assessment/hardwareChallenges.js'
import QpuStackFigure from './QpuStackFigure.jsx'
import TransmonFigure from './TransmonFigure.jsx'
import TransmonCircuit from './TransmonCircuit.jsx'
import StackFieldPlot from './StackFieldPlot.jsx'

const FIGURES = { stack: QpuStackFigure, transmon: TransmonFigure }

/**
 * Assemble a stack (or a transmon) by choosing a component, then the slot it
 * belongs in. The slot list and the component chips are the full keyboard
 * and screen-reader path; the drawn figure is a pointer shortcut for the
 * same slots (see FigurePart.jsx). Each slot shows its hint as visible help
 * text, and its right or wrong state in words as well as colour.
 */
export default function HardwareStackBuilder({ item, answer, onAnswer, grade, readOnly = false }) {
  const placements = answer || {}
  const [announcement, setAnnouncement] = useState('')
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

  const slotLabel = (slotId) => item.slots.find(s => s.id === slotId)?.label || 'slot'

  function placeArmed(slotId) {
    if (readOnly) return
    if (placements[slotId]) {
      // Clicking a filled slot clears it — matches "click to place, click to
      // remove" rather than needing a separate delete control per slot.
      const next = { ...placements }
      const removed = componentById(next[slotId])?.name
      delete next[slotId]
      onAnswer(next)
      setAnnouncement(`${removed || 'Component'} removed from ${slotLabel(slotId)}.`)
      return
    }
    if (!armedId) return
    onAnswer({ ...placements, [slotId]: armedId })
    setAnnouncement(`${componentById(armedId)?.name || 'Component'} placed in ${slotLabel(slotId)}.`)
    setArmedId(null)
  }

  function reset() {
    if (readOnly) return
    onAnswer({})
    setArmedId(null)
    setValidateRun(0)
    setAnnouncement('Every slot cleared.')
  }

  return (
    <div className="qr-hardware">
      <p className="sr-only" role="status" aria-live="polite">{announcement}</p>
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
            <div className="cs-note is-ok"><Check size={14} aria-hidden="true" /><span>Every slot filled correctly.</span></div>
          )}
        </div>

        <div className="qr-hardware-slots" role="group" aria-label="Slots">
          {item.slots.map(slot => {
            const placedId = placements[slot.id]
            const placed = placedId ? componentById(placedId) : null
            const correct = placedId === slot.correctComponent
            const hintId = `qr-slot-hint-${item.id}-${slot.id}`
            return (
              <div key={slot.id} className="qr-hardware-slot-row">
                <button
                  type="button"
                  className={`qr-hardware-slot${placed ? (correct ? ' is-correct' : ' is-wrong') : ''}`}
                  onClick={() => placeArmed(slot.id)}
                  onMouseEnter={() => setHoverSlotId(slot.id)}
                  onMouseLeave={() => setHoverSlotId(id => (id === slot.id ? null : id))}
                  onFocus={() => setHoverSlotId(slot.id)}
                  onBlur={() => setHoverSlotId(id => (id === slot.id ? null : id))}
                  aria-describedby={slot.hint ? hintId : undefined}
                  disabled={readOnly}
                >
                  <span className="qr-hardware-slot-label">{slot.label}</span>
                  <span className="qr-hardware-slot-value">
                    {placed ? placed.name : (armedId ? 'Select to place here' : 'Empty')}
                    {placed && (correct
                      ? <Check size={14} aria-hidden="true" />
                      : <X size={14} aria-hidden="true" />)}
                    {placed && <span className="sr-only">{correct ? ' (correct)' : ' (not correct)'}</span>}
                  </span>
                </button>
                {slot.hint && <p className="qr-hardware-slot-hint" id={hintId}>{slot.hint}</p>}
              </div>
            )
          })}
        </div>

        <div className="qr-hardware-pool">
          <span className="cs-panel-title" id={`qr-pool-${item.id}`}>Components</span>
          <p className="qr-hardware-pool-help">
            {armedId ? 'Now select a slot to place it in.' : 'Choose a component, then select the slot it belongs in. Select a filled slot to empty it.'}
          </p>
          <div className="qr-hardware-chips" role="group" aria-labelledby={`qr-pool-${item.id}`}>
            {pool.map(component => (
              <button
                type="button"
                key={component.id}
                className={`qr-hardware-chip${armedId === component.id ? ' is-armed' : ''}${usedIds.has(component.id) ? ' is-used' : ''}`}
                onClick={() => setArmedId(id => (id === component.id ? null : component.id))}
                aria-pressed={armedId === component.id}
                disabled={readOnly}
              >
                {component.name}
                {usedIds.has(component.id) && <span className="qr-hardware-chip-state">Used</span>}
              </button>
            ))}
          </div>
          {armedId && (
            <p className="cs-caption">{componentById(armedId)?.blurb}</p>
          )}
        </div>

        <div className="qr-hardware-actions">
          <button type="button" className="btn-secondary btn-sm" onClick={() => setValidateRun(n => n + 1)}>
            <ClipboardCheck size={14} aria-hidden="true" /> Validate design
          </button>
          {!readOnly && (
            <button type="button" className="btn-quiet btn-sm" onClick={reset}>
              <RotateCcw size={14} aria-hidden="true" /> Clear all
            </button>
          )}
        </div>

        {validateRun > 0 && (
          <div className="qr-hardware-checklist" key={validateRun} role="status">
            <p className={`qr-hardware-checklist-verdict${grade?.correct ? ' is-pass' : ''}`}>
              {grade?.correct
                ? 'Design valid, every check passes.'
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
                    {correct ? <Check size={12} aria-hidden="true" /> : <X size={12} aria-hidden="true" />}
                    <span>{slot.label}</span>
                    <span className="sr-only">{correct ? ' passes' : ' fails'}</span>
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
