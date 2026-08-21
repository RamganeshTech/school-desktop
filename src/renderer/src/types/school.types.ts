// src/shared/types/school.ts

import { StoredFile } from "./types"

export interface SchoolOutput {
  _id: string
  name: string
  schoolCode: string | null
  email: string | null
  phoneNo: string | null
  address: string | null
  currentAcademicYear: string | null
  logo: StoredFile | null
  subscription: Record<string, unknown>
  isActive: boolean
  socialPlatform: Record<string, unknown>
  academicTermDates: unknown[]
  createdAt: number
  updatedAt: number
}