/**
 * The admin portal's modules, listed once.
 *
 * Shared by the rail (AdminLayout) and by nothing else yet, but written as a
 * roster for the same reason lib/tools.js is: the moment a second surface
 * lists these — a portal index, a command palette, a mobile menu — the two
 * lists start disagreeing about what exists, and the disagreement is invisible
 * until someone reports a missing screen.
 *
 * `end` marks a path that must match exactly. /admin would otherwise light up
 * as active on every child route, since NavLink matches by prefix.
 */

import { BarChart3, BookOpen, FileStack, FileUp, FolderKanban, Timer, Users } from 'lucide-react'

export const ADMIN_MODULES = [
  {
    key: 'dashboard',
    name: 'Dashboard',
    path: '/admin',
    end: true,
    icon: BarChart3,
    blurb: 'Totals, activity and what needs attention.',
  },
  {
    key: 'users',
    name: 'Users',
    path: '/admin/users',
    end: false,
    icon: Users,
    blurb: 'Search accounts, set roles, suspend and restore.',
  },
  {
    key: 'lessons',
    name: 'Lessons',
    path: '/admin/lessons',
    end: true,
    icon: BookOpen,
    blurb: 'Completion and pass rates for all 26 lessons.',
  },
  {
    key: 'projects',
    name: 'Projects',
    path: '/admin/projects',
    end: true,
    icon: FolderKanban,
    blurb: 'Progress and stalled learners across the roadmap.',
  },
  {
    key: 'contests',
    name: 'Contests',
    path: '/admin/contests',
    // Not `end`: the rail should stay lit on /admin/contests/:id, which is
    // where an operator spends the whole of a running contest.
    end: false,
    icon: Timer,
    blurb: 'Invite people by email, start a timed contest, release results.',
  },
  {
    key: 'submissions',
    name: 'Submissions',
    path: '/admin/submissions',
    end: true,
    icon: FileUp,
    blurb: 'Project files learners handed in from the assessment page.',
  },
  {
    key: 'content',
    name: 'Content',
    path: '/admin/content',
    end: true,
    icon: FileStack,
    blurb: 'Audit the catalogue and moderate published notes.',
  },
]
