// src/renderer/src/config/navConfig.ts
import { School, GraduationCap, Layers, ClipboardPlus, Users, Coins, SlidersHorizontal, ContactRound } from 'lucide-react'
import type { MenuItem } from '../types/nav.types'

export const NAV_ITEMS: MenuItem[] = [
  { name: 'School', path: '/school', icon: School },
  { name: 'Classes', path: '/classes', icon: GraduationCap },
  { name: 'Sections', path: '/sections', icon: Layers },
  { name: 'Admissions', path: '/admission', icon: ClipboardPlus  },
  { name: 'User', path: '/users', icon: Users  },
  { name: 'Students', path: '/students', icon: GraduationCap  },
  { name: 'Student Records', path: '/student-record', icon: ContactRound  },
  { name: 'Fee Structure Config', path: '/feestructure-config', icon: SlidersHorizontal  },
  { name: 'Fee Structure', path: '/feestructure', icon: Coins  }

  // Add Sections, Students, etc. here as they're built —
  // e.g. { name: 'Students', path: '/students', icon: Users, subMenu: [...] }
]