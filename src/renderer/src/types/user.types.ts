// src/renderer/src/types/user.types.ts

import { SelectOption } from "@renderer/shared/ui/SearchSelect"
import { StoredFile } from "./types"

export type UserRole =
  | 'correspondent'
  | 'principal'
  | 'teacher'
  | 'parent'
  | 'administrator'
  | 'accountant'
  | 'viceprincipal'
  | null

export type StaffRole =  | 'correspondent'
  | 'principal'
  | 'teacher'
  | 'administrator'
  | 'accountant'
  | 'viceprincipal'
  | null


export interface UserAssignment {
  classId: string
  sectionId: string | null
}

export interface UserOutput {
  _id: string
  email: string
  userName: string
  password: string
  role: UserRole
  phoneNo: string
  schoolCode: string | null
  schoolId: string | null
  isPlatformAdmin: boolean
  profileImage: StoredFile | null
  fcmTokens: string[]
  assignments: UserAssignment[]
  studentId: string[]
  createdAt: number
  updatedAt: number
}


export const ROLE_OPTIONS: SelectOption[] = [
  { label: 'Correspondent', value: 'correspondent' },
  { label: 'Principal', value: 'principal' },
  { label: 'Teacher', value: 'teacher' },
  { label: 'Parent', value: 'parent' },
  { label: 'Administrator', value: 'administrator' },
  { label: 'Accountant', value: 'accountant' },
  { label: 'Vice Principal', value: 'viceprincipal' },
]