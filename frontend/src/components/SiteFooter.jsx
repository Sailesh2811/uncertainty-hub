import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import ProductWordmark from './ui/ProductWordmark.jsx'
import BrandWordmark from './ui/BrandWordmark.jsx'
import { PUBLIC_TABS } from '../lib/nav.js'
import './SiteFooter.css'

/**
 * The site footer, drawn at the foot of the overview.
 *
 * Two kinds of link, and the difference is shown: the first column is this
 * product's own sections (router links), the rest go to the company's site
 * and open in a new tab, each marked with an arrow and an sr-only note.
 *
 * Every company fact here was read off qauliumai.com on 2026-12-06 (its own
 * footer, contact, privacy and terms pages): product names and status, the
 * company line, the address, the legal name. Nothing is invented, so when the
 * company site changes, this table is what to update.
 */
const SITE = 'https://www.qauliumai.com'

const COLUMNS = [
  {
    title: 'Products',
    links: [
      { label: 'Uncertainty Hub', href: `${SITE}/uncertainty-hub` },
      { label: 'MENOS', href: `${SITE}/menos` },
      { label: 'STHIRAS', href: `${SITE}/sthiras`, soon: true },
      { label: 'Qaulium Studio', href: `${SITE}/studio`, soon: true },
      { label: 'Startup Accelerator', href: `${SITE}/startup-accelerator`, soon: true },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About Qaulium AI', href: `${SITE}/` },
      { label: 'Blog', href: `${SITE}/blog` },
      { label: 'Team', href: `${SITE}/teams` },
      { label: 'Careers', href: `${SITE}/careers` },
      { label: 'Contact', href: `${SITE}/contact` },
    ],
  },
  {
    title: 'Resources',
    links: [
      { label: 'MENOS docs', href: `${SITE}/menos/docs` },
      { label: 'MENOS on GitHub', href: 'https://github.com/Qaulium-AI-Open-Source/MENOS' },
      { label: 'LinkedIn', href: 'https://www.linkedin.com/company/qaulium-ai/' },
      { label: 'Medium', href: 'https://medium.com/@qauliumai' },
    ],
  },
]

function External({ href, children }) {
  return (
    <a className="site-footer-link" href={href} target="_blank" rel="noopener noreferrer">
      {children}
      <ArrowUpRight size={13} aria-hidden="true" />
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  )
}

export default function SiteFooter() {
  const year = new Date().getFullYear()
  return (
    <footer className="site-footer">
      <div className="site-footer-top">
        <div className="site-footer-brand">
          <Link to="/" className="site-footer-lockup">
            <ProductWordmark className="site-footer-product" />
            <span className="sr-only">, home</span>
          </Link>
          <p className="site-footer-credit">
            by <BrandWordmark className="site-footer-company" />
          </p>
          <p className="site-footer-about">
            Learn quantum computing hands-on, from a first qubit to recent research.
            Built by Qaulium AI, where quantum computing and AI meet.
          </p>
          <a className="site-footer-mail" href="mailto:contact@qauliumai.com">contact@qauliumai.com</a>
        </div>

        <nav className="site-footer-cols" aria-label="Footer">
          <div className="site-footer-col">
            <h2 className="site-footer-head">Uncertainty Hub</h2>
            <ul>
              {PUBLIC_TABS.map((tab) => (
                <li key={tab.path}>
                  <Link className="site-footer-link" to={tab.path}>{tab.label}</Link>
                </li>
              ))}
            </ul>
          </div>
          {COLUMNS.map((col) => (
            <div className="site-footer-col" key={col.title}>
              <h2 className="site-footer-head">{col.title}</h2>
              <ul>
                {col.links.map((l) => (
                  <li key={l.label}>
                    <External href={l.href}>{l.label}</External>
                    {l.soon && <span className="site-footer-soon">Soon</span>}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>

      <div className="site-footer-base">
        <p className="site-footer-legal">
          © {year} Qaulium AI Private Limited. Bangalore, Karnataka, India.
        </p>
        <p className="site-footer-backed">Backed by the Amaravati Quantum Valley ecosystem.</p>
        <ul className="site-footer-policies">
          <li><External href={`${SITE}/privacy`}>Privacy</External></li>
          <li><External href={`${SITE}/terms`}>Terms</External></li>
        </ul>
      </div>
    </footer>
  )
}
