// Top-level navigation tabs, shared between the desktop header and the mobile
// menu overlay so both stay in sync.
//
// Tools is its own destination rather than a shelf inside the learning
// sidebar. The sandbox, the notebook and the compiler are not lessons — they
// are used *against* whatever you happen to be working on, including nothing
// at all — so hanging them off the syllabus made them look like the last three
// items of the research track.
export const TABS = [
  { label: 'Overview', path: '/' },
  { label: 'Learning', path: '/learn' },
  { label: 'Projects', path: '/projects' },
  { label: 'Tools', path: '/tools' },
  { label: 'Assessment', path: '/assessment' },
]
