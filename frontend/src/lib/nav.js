// Top-level navigation tabs, shared between the desktop header and the mobile
// menu overlay so both stay in sync.
//
// There is no "Overview" tab: the wordmark is the way home, and home is Today
// for a signed-in reader. Each tab owns the paths under it (`match`), so the
// bar still says where you are when you are three levels into a lesson or a
// tool. The old exact-path test left every lesson with no active tab.
//
// Tools is its own destination rather than a shelf inside the learning
// sidebar. The sandbox, the notebook and the compiler are used *against*
// whatever you happen to be working on, including nothing at all.
export const TABS = [
  // Q-Path leads: it is the one screen that answers "where am I and what is
  // next", and it is where a returning reader should land. Learn stays beside
  // it as the catalogue, and keeps the lesson routes, so a reader three pages
  // into a chapter is still told which tab they are under.
  { label: 'Q-Path', path: '/path', match: ['/path'] },
  { label: 'Learn', path: '/learn', match: ['/learn', '/lesson', '/track'] },
  { label: 'Projects', path: '/projects', match: ['/projects'] },
  { label: 'Labs', path: '/labs', match: ['/labs'] },
  { label: 'Tools', path: '/tools', match: ['/tools', '/compiler', '/sandbox', '/notebook'] },
  { label: 'Assessment', path: '/assessment', match: ['/assessment'] },
]

// Signed out, every tab above is a detour to /login, so a visitor sees what
// they can actually open: the overview and the plans.
export const PUBLIC_TABS = [
  { label: 'Overview', path: '/', match: ['/'] },
  { label: 'Pricing', path: '/pricing', match: ['/pricing'] },
]

/** The tabs to show for this reader. */
export function tabsFor(user) {
  return user ? TABS : PUBLIC_TABS
}

/** The tab a path belongs to, or null (Today, account pages). */
export function activeTab(pathname, tabs = TABS) {
  return tabs.find((tab) =>
    tab.match.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))
  ) ?? null
}
