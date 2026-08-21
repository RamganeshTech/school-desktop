// src/renderer/src/config/navConfig.ts
import { School, GraduationCap } from 'lucide-react'
import type { MenuItem } from '../types/nav.types'

export const NAV_ITEMS: MenuItem[] = [
  { name: 'School', path: '/school', icon: School },
  { name: 'Classes', path: '/classes', icon: GraduationCap }
  // Add Sections, Students, etc. here as they're built —
  // e.g. { name: 'Students', path: '/students', icon: Users, subMenu: [...] }
]