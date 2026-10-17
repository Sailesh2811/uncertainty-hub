// Reusable button primitive. It renders the same classes as the global button
// system in index.css (.btn-primary, .btn-secondary, .btn-quiet, .btn-danger),
// so a <Button> and a hand-written <button className="btn-primary"> look the
// same in both themes.
//
//   <Button variant="danger" leftIcon={Trash2} onClick={...}>Clear</Button>

const VARIANTS = {
  default: 'btn-secondary',
  secondary: 'btn-secondary',
  primary: 'btn-primary',
  ghost: 'btn-quiet',
  quiet: 'btn-quiet',
  danger: 'btn-danger',
}

const SIZES = { sm: 'btn-sm', md: '', lg: 'btn-lg' }

export default function Button({
  variant = 'default',
  size = 'md',
  leftIcon: LeftIcon,
  rightIcon: RightIcon,
  iconSize = 15,
  className = '',
  type = 'button',
  children,
  ...rest
}) {
  const cls = [VARIANTS[variant] || VARIANTS.default, SIZES[size] || '', className].filter(Boolean).join(' ')
  return (
    <button type={type} className={cls} {...rest}>
      {LeftIcon && <LeftIcon size={iconSize} className="shrink-0" aria-hidden="true" />}
      {children}
      {RightIcon && <RightIcon size={iconSize} className="shrink-0" aria-hidden="true" />}
    </button>
  )
}
