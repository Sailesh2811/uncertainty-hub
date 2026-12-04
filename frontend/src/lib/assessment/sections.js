// The Assessment page's left panel, in the order the ticket asked for:
// practice first, then proctored exams and project submissions below it.
// The mode lives in ?mode=, so each entry is a link and Back works.
export const SECTIONS = [
  { title: 'Practice', modes: ['tests', 'challenges', 'contests'] },
  { title: 'Proctored', modes: ['exams'] },
  { title: 'Projects', modes: ['projects'] },
]

export const MODES = SECTIONS.flatMap(s => s.modes)
