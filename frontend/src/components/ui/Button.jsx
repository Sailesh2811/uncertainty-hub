// Reusable button primitive for the whole app. Prefer this over raw <button>
// elements so sizing, variants, focus rings and disabled states stay consistent.
//
//   <Button variant="danger" leftIcon={Trash2} onClick={...}>Clear</Button>

const BASE =
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl font-semibold ' +
  'transition-colors cursor-pointer select-none focus-visible:outline-none ' +
  'focus-visible:ring-2 focus-visible:ring-accent/60 ' +
  'disabled:opacity-30 disabled:pointer-events-none'

const VARIANTS = {
  default: 'border border-border bg-surface-soft text-text-secondary hover:bg-surface-muted hover:border-border-hover',
  primary: 'border border-accent/50 bg-accent/10 text-accent-strong hover:bg-accent/15',
  ghost: 'text-text-secondary hover:bg-surface-muted',
  danger: 'border border-border bg-surface-soft text-text-secondary hover:bg-danger/10 hover:border-danger/40 hover:text-danger',
}

const SIZES = {
  sm: 'h-9 px-3 text-sm',
  md: 'h-11 px-4 text-sm',
  lg: 'h-12 px-5 text-[15px]',
}

export default function Button({
  variant = 'default',
  size = 'md',
  leftIcon: LeftIcon,
  rightIcon: RightIcon,
  iconSize = 15,
  className = '',
  children,
  ...rest
}) {
  return (
    <button className={`${BASE} ${VARIANTS[variant] || VARIANTS.default} ${SIZES[size] || SIZES.md} ${className}`} {...rest}>
      {LeftIcon && <LeftIcon size={iconSize} className="shrink-0" />}
      {children}
      {RightIcon && <RightIcon size={iconSize} className="shrink-0" />}
    </button>
  )
}
