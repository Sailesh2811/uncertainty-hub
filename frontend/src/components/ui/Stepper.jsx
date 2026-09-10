import { Minus, Plus } from 'lucide-react'
import IconButton from './IconButton.jsx'

// Compact labelled numeric stepper (e.g. "Qubits  −  3  +").
export default function Stepper({
  label,
  value,
  onDecrement,
  onIncrement,
  min = -Infinity,
  max = Infinity,
  decLabel = 'Decrease',
  incLabel = 'Increase',
}) {
  return (
    <div className="flex h-11 shrink-0 items-center gap-1 whitespace-nowrap rounded-xl border border-border bg-surface-soft pl-3 pr-1">
      {label && (
        <span className="text-[11px] font-semibold uppercase tracking-wide text-text-muted">{label}</span>
      )}
      <IconButton icon={Minus} label={decLabel} onClick={onDecrement} disabled={value <= min} />
      <span className="w-6 text-center text-base font-bold text-text-primary tabular-nums">{value}</span>
      <IconButton icon={Plus} label={incLabel} onClick={onIncrement} disabled={value >= max} />
    </div>
  )
}
