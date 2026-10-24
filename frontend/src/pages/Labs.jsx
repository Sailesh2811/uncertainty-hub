import { useEffect, useState } from 'react'
import { Atom, ArrowRight, Lock, Orbit, Snowflake } from 'lucide-react'
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom'
import { HARDWARE_LABS, labForKey } from '../lib/hardwareLabs.js'
import { COMPARE_ROWS, PLATFORMS } from '../lib/platformCompare.js'
import { opensLab, useEntitlements } from '../lib/entitlements.js'
import { useSessionUser } from '../lib/useSessionUser.js'
import { enterLab, forgetHop, justHopped, labUrl, labRoute } from '../lib/labSession.js'
import Paywall from '../components/Paywall.jsx'
import NotFound from './NotFound'
import './Tools.css'
import './Labs.css'

/**
 * Labs: the three 3D hardware models.
 *
 * Same bench furniture as Tools.jsx (it imports Tools.css), because a lab is
 * a destination of the same kind: something you open and use, not a lesson
 * you work through. The difference is in the links. Each lab is a separate
 * page the API serves only with a pass (lib/labSession.js), so every card
 * goes to LabHandoff at /labs/<key>, which asks for the pass or draws the
 * unlock card, and opening the lab is a full page load.
 */

const ICONS = { superconducting: Snowflake, 'trapped-ion': Orbit, 'neutral-atom': Atom }

/** Both ways in, said plainly: Pro, or this lab bought with credits. */
const lockText = (price) => (price ? `Pro or ${price.toLocaleString('en-IN')} credits` : 'part of Pro')

function LabCard({ lab, index, locked, price }) {
  const Icon = ICONS[lab.key]
  // Locked or open, the card goes to LabHandoff: it draws the unlock card, or
  // asks the API for the lab's pass and then loads the lab.
  const Card = Link
  const target = { to: `/labs/${lab.key}` }
  const actionId = `lab-action-${lab.key}`
  // The link is the title, so a screen reader's links list reads the lab's
  // name, and its ::after stretches over the card so the whole card is still
  // the target. The action line ("Open in 3D" or the unlock price) is its
  // description, which is how the locked state reaches a screen reader.
  return (
    <li id={`lab-${lab.key}`}>
      <div className={`bench-card labs-card${locked ? ' is-locked' : ''}`}>
        <span className="bench-card-top">
          <span className="bench-icon" aria-hidden="true">
            <Icon size={20} />
          </span>
          <span className="bench-topic">{lab.tag}</span>
          {locked && (
            <span className="bench-lock">
              <Lock size={13} aria-hidden="true" /> Locked
            </span>
          )}
          <span className="bench-num" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
        </span>

        <h2 className="bench-title">
          <Card {...target} className="labs-card-link" aria-describedby={actionId}>
            {lab.name}
          </Card>
        </h2>
        <p className="labs-scale">{lab.scale}</p>
        <p className="bench-summary">{lab.summary}</p>
        <p className="bench-detail">{lab.detail}</p>

        <ul className="bench-does">
          {lab.does.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>

        <span className="bench-open" id={actionId}>
          {locked ? `Unlock: ${lockText(price)}` : 'Open in 3D'}
          <ArrowRight size={14} aria-hidden="true" />
        </span>
      </div>
    </li>
  )
}

/**
 * /labs/:lab (with or without the slash, which old links and the sitemap
 * carry). The labs are Pro, or bought one at a time (0017), and the API is
 * what refuses: it serves a lab's files only with the pass this asks for.
 * A locked reader gets the unlock card here; anyone else is handed over.
 *
 * The API sends a browser with no pass back here with ?pass=missing. Arriving
 * that way straight after a hop means the cookie was not kept, and asking
 * again would loop, so stop and say so.
 *
 * A link may name a place inside the lab with a fragment (a lesson's "see it
 * in 3D", /labs/<key>#/chip/transmon-qubit). The fragment is carried onto the
 * lab's URL here; browsers keep it through the API's redirects on their own.
 */
export function LabHandoff() {
  const { lab: key } = useParams()
  const [params] = useSearchParams()
  const { hash } = useLocation()
  const lab = labForKey(key)
  const user = useSessionUser()
  const { ent, error } = useEntitlements(user)
  const [refused, setRefused] = useState(null)
  const [stuck, setStuck] = useState(() => Boolean(lab) && params.get('pass') === 'missing' && justHopped(lab.key))
  const opens = lab ? opensLab(ent, lab.key) : null
  const go = Boolean(lab) && !stuck && !refused && (opens === true || (opens === null && error))

  useEffect(() => {
    if (!go) return undefined
    let alive = true
    labUrl(lab).then(
      (url) => { if (alive) enterLab(lab.key, url + labRoute(hash)) },
      (err) => {
        if (!alive) return
        const detail = err?.response?.data?.detail
        setRefused(
          err?.response?.status === 402
            ? 'locked'
            : typeof detail === 'string' ? detail : 'We could not open this lab just now. Please try again.',
        )
      },
    )
    return () => { alive = false }
  }, [go, lab, hash])

  if (!lab) return <NotFound />
  if (opens === false || refused === 'locked') {
    return (
      <Paywall
        kind="lab"
        item={lab.key}
        title={`The ${lab.name.toLowerCase()} lab is part of Pro`}
        itemLabel={`the ${lab.name.toLowerCase()} lab`}
        onUnlocked={() => setRefused(null)}
      />
    )
  }
  if (stuck || refused) {
    const retry = () => {
      forgetHop()
      setStuck(false)
      setRefused(null)
    }
    return (
      <div className="bench-page labs-page">
        <p role="alert">
          {stuck
            ? 'Your browser did not keep the pass that opens this lab. Allow cookies for this site, then try again.'
            : refused}
        </p>
        <p>
          <button type="button" className="btn-secondary" onClick={retry}>Try again</button>{' '}
          <Link to="/labs">Back to the labs</Link>
        </p>
      </div>
    )
  }
  return (
    <div className="dash-loading" role="status" aria-busy="true">
      <span className="sr-only">Opening the {lab.name.toLowerCase()} lab.</span>
    </div>
  )
}

/** How a value was arrived at, in words a reader can use. */
const CLASS_LABEL = {
  typical: 'typical',
  approximate: 'approximate',
  'architecture-dependent': 'depends on design',
  illustrative: 'illustrative',
  computed: 'computed',
}

/**
 * The three platforms side by side, from the same table the labs' own
 * Compare panels read (lib/platformCompare.js). A real table on a wide
 * screen; under 720px each row becomes a card with the three values stacked,
 * which is the same markup restyled, so a screen reader always gets a table.
 */
function SideBySide() {
  return (
    <section className="labs-compare" aria-labelledby="labs-compare-title">
      <div className="labs-compare-head">
        <h2 id="labs-compare-title">Side by side</h2>
        <p>
          The same questions asked of all three machines. Numbers are typical of
          published devices in 2024 to 2026, not of any one product, and each says
          how it was arrived at. Four more platforms (photons, spins in silicon,
          diamond and topological qubits) are compared in{' '}
          <Link to="/lesson/qubit_modalities">Kinds of Qubits</Link>.
        </p>
      </div>
      <div className="labs-compare-scroll">
        <table className="labs-compare-table">
          <thead>
            <tr>
              <th scope="col"><span className="sr-only">Question</span></th>
              {PLATFORMS.map((p) => (
                <th scope="col" key={p.id}>
                  <Link to={`/labs/${p.lab}#/compare`}>{p.name}</Link>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {COMPARE_ROWS.map((row) => (
              <tr key={row.id}>
                <th scope="row">
                  {row.label}
                  <span className="labs-compare-trade">{row.tradeoff}</span>
                </th>
                {PLATFORMS.map((p) => (
                  <td key={p.id} data-platform={p.name}>
                    <span className="labs-compare-value">{row[p.id].value}</span>
                    <span className="labs-compare-class">{CLASS_LABEL[row[p.id].class] ?? row[p.id].class}</span>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

export default function Labs() {
  const user = useSessionUser()
  const { ent } = useEntitlements(user)
  return (
    <div className="bench-page labs-page">
      <header className="bench-masthead">
        <div className="bench-masthead-top">
          <h1 className="bench-title-main">Take a quantum computer apart</h1>
          <p className="bench-standfirst">
            A qubit is a physical object, and each kind of quantum computer is a
            different machine built to keep that object isolated and under
            control. These three labs are working 3D models of the leading
            platforms. Rotate each machine, strip it down, and zoom from the
            whole installation to the single atom or circuit that holds the
            qubit. Then run the physics that makes it work. Each lab opens as
            its own full-screen page and needs a browser with WebGL; it works
            best on a laptop or desktop.
          </p>
        </div>

        <nav className="bench-contents" aria-label="Jump to a lab">
          <span className="bench-contents-cap">Three machines</span>
          {HARDWARE_LABS.map((lab, i) => (
            <a key={lab.key} href={`#lab-${lab.key}`}>
              {String(i + 1).padStart(2, '0')} · {lab.name}
            </a>
          ))}
        </nav>
      </header>

      <ol className="bench-grid">
        {HARDWARE_LABS.map((lab, i) => (
          <LabCard key={lab.key} lab={lab} index={i} locked={opensLab(ent, lab.key) === false} price={ent?.prices?.lab} />
        ))}
      </ol>

      <SideBySide />

      <section className="bench-colophon">
        <div className="bench-colophon-main">
          <h2>How to use a lab</h2>
          <p>
            Start with the guided tour: it walks the machine from the room down
            to the qubit and stops at each part that matters. After that, click
            any part to read what it does and why it is built that way, or use
            the scale ladder to jump between levels. Every number on screen says
            whether it is typical, approximate or only illustrative, because
            real machines differ between labs and generations. The models are
            teaching models. Proportions are drawn so you can see the parts, and
            the labs say where something is exaggerated.
          </p>
          <p>
            The labs pair with the hardware track. Read{' '}
            <Link to="/lesson/qubit_modalities">Kinds of Qubits</Link> to see how
            the platforms compare, then open the machine it describes.
          </p>
        </div>
        <aside className="bench-colophon-aside" aria-label="Inside each lab">
          <p className="bench-index-cap">Inside each lab</p>
          <ol className="bench-ladder">
            {[
              ['Explore', 'Orbit, strip down, click a part'],
              ['Tour', 'The machine, room to qubit'],
              ['Go deeper', 'The scale ladder'],
              ['Learn', 'Short modules, tied to parts'],
            ].map(([label, tag], i) => (
              <li key={label}>
                <span className="bench-ladder-num">{String(i + 1).padStart(2, '0')}</span>
                <span className="bench-ladder-label">{label}</span>
                <span className="bench-ladder-tag">{tag}</span>
              </li>
            ))}
          </ol>
        </aside>
      </section>
    </div>
  )
}
