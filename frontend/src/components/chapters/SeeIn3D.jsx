import { Link } from 'react-router-dom'
import { ArrowRight, Box } from 'lucide-react'
import { HARDWARE_LABS } from '../../lib/hardwareLabs.js'
import { LESSON_LAB_LINKS, labLinkPath } from '../../lib/lessonLabLinks.js'

const LAB_NAME = Object.fromEntries(HARDWARE_LABS.map((lab) => [lab.key, lab.name]))

/**
 * The places in the 3D labs a hardware lesson describes, at the foot of its
 * exit. Each link opens the lab at that place (lib/lessonLabLinks.js), so a
 * reader who has just read about the mixing chamber lands in front of it.
 * Renders nothing for a lesson with no lab.
 */
export default function SeeIn3D({ lesson }) {
  const links = LESSON_LAB_LINKS[lesson]
  if (!links?.length) return null
  return (
    <nav className="see-in-3d" aria-label="See it in the 3D labs">
      <h3>
        <Box size={15} aria-hidden="true" /> See it in 3D
      </h3>
      <ul>
        {links.map((link) => (
          <li key={`${link.lab}-${link.route}`}>
            <Link to={labLinkPath(link)} className="redirect-chip redirect-chip--sm">
              {link.label} <ArrowRight size={14} aria-hidden="true" />
            </Link>
            <span className="see-in-3d-lab">{LAB_NAME[link.lab]} lab</span>
          </li>
        ))}
      </ul>
      <p>
        The labs are interactive models that open full screen. <Link to="/labs" className="lesson-link">All three labs</Link>.
      </p>
    </nav>
  )
}
