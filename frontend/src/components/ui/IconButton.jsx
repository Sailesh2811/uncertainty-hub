// Square, icon-only button. Always requires `label` (used for both the tooltip
// and the accessible name) so icon-only controls stay screen-reader friendly.
//
//   <IconButton icon={Plus} label="Add a qubit" onClick={...} />

const BASE =
  'inline-flex items-center justify-center rounded-lg text-text-secondary transition-colors ' +
  'cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 ' +
  'disabled:opacity-30 disabled:pointer-events-none'

const VARIANTS = {
  default: 'hover:bg-surface-muted',
  danger: 'hover:bg-danger/10 hover:text-danger',
  soft: 'text-text-muted hover:bg-surface-muted hover:text-text-secondary',
}

const SIZES = {
  sm: 'w-9 h-9',
  md: 'w-11 h-11',
}

export default function IconButton({
  icon: Icon,
  label,
  variant = 'default',
  size = 'sm',
  iconSize = 16,
  className = '',
  ...rest
}) {
  return (
    <button
      title={label}
      aria-label={label}
      className={`${BASE} ${VARIANTS[variant] || VARIANTS.default} ${SIZES[size] || SIZES.sm} ${className}`}
      {...rest}
    >
      <Icon size={iconSize} />
    </button>
  )
}
