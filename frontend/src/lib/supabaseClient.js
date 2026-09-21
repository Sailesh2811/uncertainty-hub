/**
 * The Supabase client, created on first use rather than at module load.
 *
 * `@supabase/supabase-js` is 50 kB gzipped. It used to be constructed at the
 * top level of auth.js, which Layout imports, which App imports: that put the
 * whole library in the eager payload, so every visitor downloaded and parsed
 * it before the first paint of a page that may never touch an account.
 *
 * Nothing needs it that early. The header renders from the localStorage mirror
 * synchronously (`getUser()`), and the real session check is an effect that
 * runs after the first paint. Behind a dynamic import the library is fetched
 * in parallel with that effect instead of ahead of the page.
 *
 * The promise is cached, so every caller shares one client and one websocket
 * pool. Awaiting it twice costs nothing after the first await.
 */

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY

/** Whether this build has credentials at all. */
export const isAuthConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY)

if (!isAuthConfigured) {
  console.error(
    '[auth] VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are not set, so ' +
    'sign-in is disabled. Copy frontend/.env.example to frontend/.env for local ' +
    'development, and set both variables in your hosting provider for deployed builds.',
  )
}

let pending = null

/**
 * The shared client, as a promise.
 *
 * An unconfigured build gets a client pointed at nothing rather than a throw:
 * a missing key used to white-screen the whole app, lessons and sandbox
 * included, over a deploy that only breaks accounts. It is never reached,
 * because requireConfig() short-circuits every path that would use it.
 */
export function getSupabase() {
  if (!pending) {
    pending = import('@supabase/supabase-js').then(({ createClient }) =>
      createClient(
        SUPABASE_URL || 'http://unconfigured.invalid',
        SUPABASE_ANON_KEY || 'unconfigured',
        {
          auth: {
            // PKCE keeps the authorization code exchange off the URL fragment,
            // so a token is never exposed in browser history, Referer headers
            // or logs.
            flowType: 'pkce',
            persistSession: true,
            autoRefreshToken: true,
            // The client is built inside an effect on the first paint, which
            // is still the same page load that carries the callback code, so
            // a redirect back from a provider is detected as before.
            detectSessionInUrl: true,
          },
        },
      ),
    )
  }
  return pending
}
