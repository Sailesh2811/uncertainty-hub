import { useEffect, useState } from 'react'
import { Link, useInRouterContext } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import { encodeProgram } from '../lib/codeShare.js'

/**
 * Redirector from a code listing to the Compiler, carrying the program with it
 * (in the URL fragment, so it never reaches the server). While the link is
 * being built, or where the browser cannot build one, it opens the empty
 * Compiler instead of doing nothing.
 */
export default function OpenInCompiler({ code, sdk = 'qiskit', label = 'Open in Compiler', className = 'redirect-chip' }) {
  const inRouter = useInRouterContext()
  const [fragment, setFragment] = useState(null)

  useEffect(() => {
    let live = true
    encodeProgram(String(code), sdk)
      .then((r) => { if (live) setFragment(r.fragment || null) })
      .catch(() => { if (live) setFragment(null) })
    return () => { live = false }
  }, [code, sdk])

  const icon = <ArrowUpRight size={14} aria-hidden="true" />
  if (!inRouter) {
    return <a className={className} href={`/compiler${fragment ? `#${fragment}` : ''}`}>{label} {icon}</a>
  }
  return (
    <Link className={className} to={{ pathname: '/compiler', hash: fragment ? `#${fragment}` : '' }}>
      {label} {icon}
    </Link>
  )
}
