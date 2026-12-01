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
  // Q-Path (redesigned 2026-10-31) is the visual beginner course; Learn is
  // the AICTE curriculum.
  { label: 'Explore', path: '/explore', match: ['/explore', '/path'] },
  // Since 2026-11-06 the 3D labs are shown on Learn and the tools on
  // Projects, so neither has a tab; their pages still exist and light up the
  // tab they now sit under.
  { label: 'Learn', path: '/learn', match: ['/learn', '/lesson', '/track', '/labs'] },
  { label: 'Projects', path: '/projects', match: ['/projects', '/tools', '/compiler', '/sandbox', '/notebook'] },
  { label: 'Assessment', path: '/assessment', match: ['/assessment'] },
]

// Signed out (2026-11-04), a visitor can browse every section's index page,
// and is asked to sign in only when they open a lesson, a tool, a project,
// a lab or a test. They also get the plans; the wordmark is the way home.
export const PUBLIC_TABS = [
  ...TABS,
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
