import { BRAND_NAME } from '../../lib/branding.js'

/**
 * The Qaulium AI wordmark, the company's own logo, in place of the brand name
 * set as text.
 *
 * One asset for both themes. `assets/brand/qaulium-wordmark.png` is the white
 * logo from the brand files (logo-white.png, trimmed to the letters), used as a
 * mask and filled with `currentColor`. So the mark takes the ink of whatever it
 * sits in: ivory on the night theme, which is logo-white, and black on the day
 * theme, which is logo-dark. The two brand files are the same letterforms in
 * two inks, so a second asset would only be a second thing to keep in step.
 *
 * It is a picture of words, so it carries the name as its accessible label
 * (WCAG 1.1.1), and voice control can still say what it sees.
 *
 * @param {{ className?: string }} props
 */
export default function BrandWordmark({ className = '' }) {
  return <span className={`brand-wordmark ${className}`.trim()} role="img" aria-label={BRAND_NAME} />
}
