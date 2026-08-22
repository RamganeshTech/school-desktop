// src/renderer/src/types/section.types.ts
export interface SectionOutput {
  _id: string
  schoolId: string
  classId: string
  name: string
  classTeacherId: string[]
  roomNumber: string | null
  capacity: number | null
  createdAt: number
  updatedAt: number
}