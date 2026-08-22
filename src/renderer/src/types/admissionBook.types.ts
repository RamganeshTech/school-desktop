// src/renderer/src/types/admissionBook.types.ts

export interface AdmissionBookCreatedBy {
  _id: string
  userName: string | null
}

export interface AdmissionBookOutput {
  _id: string
  schoolId: string
  academicYear: string
  bookName: string
  formNumber: string
  isActive: boolean
  createdBy: AdmissionBookCreatedBy
  createdAt: string
  updatedAt: string
}

export interface CreateAdmissionBookInput {
  schoolId: string
  bookName: string
  startingFormNumber: string
  userId: string
}

export interface UpdateAdmissionBookInput {
  id: string
  bookName?: string
  isActive?: boolean
}

export interface EditFormNumberInput {
  id: string
  newFormNumber: string
}