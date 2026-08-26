// src/renderer/src/config/navConfig.ts
import { School, GraduationCap, Layers, ClipboardPlus, Users, UserRound } from 'lucide-react'
import type { MenuItem } from '../types/nav.types'

export const NAV_ITEMS: MenuItem[] = [
  { name: 'School', path: '/school', icon: School },
  { name: 'Classes', path: '/classes', icon: GraduationCap },
  { name: 'Sections', path: '/sections', icon: Layers },
  { name: 'Admissions', path: '/admission', icon: ClipboardPlus  },
  { name: 'User', path: '/users', icon: Users  },
  { name: 'Students', path: '/students', icon: UserRound  },
  { name: 'Student Records', path: '/student-record', icon: UserRound  }

  // Add Sections, Students, etc. here as they're built —
  // e.g. { name: 'Students', path: '/students', icon: Users, subMenu: [...] }
]