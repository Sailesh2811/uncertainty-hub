// Drawn by the Sentry boundary when a render throws. index.css is already
// loaded, so this uses the same tokens and button as the rest of the app and
// follows the light or dark theme.
export default function ErrorFallback() {
  return (
    <main className="error-fallback" role="alert">
      <h1>Something went wrong on this page.</h1>
      <p>Reloading usually fixes it. If it keeps happening, the error has been reported and we will look at it.</p>
      <div className="error-fallback-actions">
        <button type="button" className="btn-primary" onClick={() => window.location.reload()}>
          Reload the page
        </button>
        <a className="btn-secondary" href="/">Go to the overview</a>
      </div>
    </main>
  )
}
