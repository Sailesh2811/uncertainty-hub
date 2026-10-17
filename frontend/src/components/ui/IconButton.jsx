// Square, icon-only button. Always requires `label` (used for both the tooltip
// and the accessible name) so icon-only controls stay screen-reader friendly.
//
//   <IconButton icon={Plus} label="Add a qubit" onClick={...} />

const BASE =
  'inline-flex items-center justify-center rounded text-text-secondary transition-colors ' +
  'cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed'

const VARIANTS = {
  default: 'hover:bg-surface-muted hover:text-text-primary',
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
  type = 'button',
  ...rest
}) {
  return (
    <button
      type={type}
      title={label}
      aria-label={label}
      className={`${BASE} ${VARIANTS[variant] || VARIANTS.default} ${SIZES[size] || SIZES.sm} ${className}`}
      {...rest}
    >
      <Icon size={iconSize} aria-hidden="true" />
    </button>
  )
}
