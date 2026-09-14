import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { metaForPath, SITE_NAME } from '../lib/seo.js'

/**
 * Keeps the document head in step with the route: title, description,
 * canonical, robots and the Open Graph copies of the same.
 *
 * Rendered once, inside the router and outside <Routes>, so no page has to
 * remember to set its own title. What each path says lives in `lib/seo.js`.
 *
 * The canonical link is created here and never written into index.html: the
 * static head is served for every route, so a canonical there would tell a
 * crawler that reads raw HTML that every lesson is the home page.
 */

function upsert(selector, create) {
  let el = document.head.querySelector(selector)
  if (!el) {
    el = create()
    document.head.appendChild(el)
  }
  return el
}

function setMeta(attr, key, content) {
  upsert(`meta[${attr}="${key}"]`, () => {
    const el = document.createElement('meta')
    el.setAttribute(attr, key)
    return el
  }).setAttribute('content', content)
}

export default function RouteMeta() {
  const { pathname } = useLocation()

  useEffect(() => {
    const meta = metaForPath(pathname)
    document.title = meta.title

    setMeta('name', 'description', meta.description)
    setMeta('name', 'robots', meta.index ? 'index, follow' : 'noindex, nofollow')
    setMeta('property', 'og:title', meta.title)
    setMeta('property', 'og:description', meta.description)
    setMeta('property', 'og:url', meta.canonical)
    setMeta('property', 'og:site_name', SITE_NAME)
    setMeta('name', 'twitter:title', meta.title)
    setMeta('name', 'twitter:description', meta.description)

    upsert('link[rel="canonical"]', () => {
      const el = document.createElement('link')
      el.setAttribute('rel', 'canonical')
      return el
    }).setAttribute('href', meta.canonical)
  }, [pathname])

  return null
}
