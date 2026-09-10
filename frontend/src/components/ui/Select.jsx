// Styled native <select>. Native keeps it accessible and keyboard-friendly.
//
//   <Select value={v} onChange={setV} options={[{value:0,label:'q0'}]} />

export default function Select({ value, onChange, options, className = '', ...rest }) {
  return (
    <select
      value={value}
      onChange={e => onChange(Number.isNaN(Number(e.target.value)) ? e.target.value : Number(e.target.value))}
      className={`text-xs rounded-lg border border-border bg-[var(--surface-overlay)] text-text-primary px-2 py-1.5 cursor-pointer focus:border-accent focus-visible:outline-none ${className}`}
      {...rest}
    >
      {options.map(o => (
        <option key={o.value} value={o.value} disabled={o.disabled}>
          {o.label}
        </option>
      ))}
    </select>
  )
}
