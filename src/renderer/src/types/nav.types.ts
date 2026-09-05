// src/renderer/src/types/nav.types.ts
import type { LucideIcon } from 'lucide-react'

export interface SubMenuItem {
  name: string
  path: string
  icon: LucideIcon
}

export interface MenuItem {
  name: string
  path?: string
  icon: LucideIcon
  subMenu?: SubMenuItem[]
}