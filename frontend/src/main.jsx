import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import * as Sentry from '@sentry/react'
import axios from 'axios'
import './index.css'
import App from './App.jsx'
import ErrorFallback from './ErrorFallback.jsx'

// Every API call gives up eventually. Without a default, a request to a
// replica that has stopped answering (a deploy, a scale-down) hangs for the
// browser's own limit, which is minutes, and the panel that made it shows a
// spinner for as long. Ninety seconds is above the sandbox's 30 s run limit
// plus its queue, so a legitimate long run is never cut from this side.
// The tutor streams through fetch and is not affected.
axios.defaults.timeout = 90_000

// Error monitoring is opt-in via VITE_SENTRY_DSN so local dev needs no
// account, and Vite inlines it at build time like the Supabase vars.
const sentryDsn = import.meta.env.VITE_SENTRY_DSN
if (sentryDsn) {
  Sentry.init({
    dsn: sentryDsn,
    environment: import.meta.env.VITE_SENTRY_ENVIRONMENT || import.meta.env.MODE,
    tracesSampleRate: 0,
  })
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Sentry.ErrorBoundary fallback={<ErrorFallback />}>
      <App />
    </Sentry.ErrorBoundary>
  </StrictMode>,
)
