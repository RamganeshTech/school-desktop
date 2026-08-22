// src/renderer/src/config/navConfig.ts
import { School, GraduationCap, Layers } from 'lucide-react'
import type { MenuItem } from '../types/nav.types'

export const NAV_ITEMS: MenuItem[] = [
  { name: 'School', path: '/school', icon: School },
  { name: 'Classes', path: '/classes', icon: GraduationCap },
  { name: 'Sections', path: '/sections', icon: Layers },
  { name: 'Admissions', path: '/admission', icon: Layers },
  { name: 'User', path: '/users', icon: Layers }

  // Add Sections, Students, etc. here as they're built —
  // e.g. { name: 'Students', path: '/students', icon: Users, subMenu: [...] }
]