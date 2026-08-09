/**
 * Post-authentication redirect targets.
 *
 * Kept in its own module (rather than in auth.js) because it is pure logic
 * with no Supabase or browser dependency, so it can be unit-checked directly
 * by scripts/check-auth-policy.mjs under plain node.
 */

// Control characters — browsers strip tab/newline/NUL before parsing a URL, so
// a string like "/\tjavascript:..." can smuggle a scheme past a naive check.
// eslint-disable-next-line no-control-regex
const CONTROL_CHARS = /[\u0000-\u001f\u007f]/

/**
 * Only same-origin, non-protocol-relative paths may be used as a post-auth
 * redirect. Anything else is an open-redirect vector — a crafted
 * `/login?next=https://evil.example` would otherwise bounce a user off-site
 * at the exact moment they are primed to trust the page and re-enter
 * credentials. Anything unsafe collapses to `fallback`.
 */
export function safeNext(path, fallback = '/dashboard') {
  if (typeof path !== 'string' || !path) return fallback
  // Must be a rooted, relative path.
  if (!path.startsWith('/')) return fallback
  // `//host` and `/\host` are protocol-relative: browsers treat both as
  // absolute URLs despite the leading slash.
  if (path.startsWith('//') || path.startsWith('/\\')) return fallback
  if (CONTROL_CHARS.test(path)) return fallback
  return path
}
