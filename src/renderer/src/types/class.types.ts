// src/shared/types/class.ts
export interface ClassOutput {
  _id: string
  schoolId: string
  name: string
  order: number
  hasSections: boolean
  classTeacherId: string[]
  createdAt: number
  updatedAt: number
}