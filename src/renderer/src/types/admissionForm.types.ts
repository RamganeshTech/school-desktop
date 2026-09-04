// src/renderer/src/types/admissionForm.types.ts

export type AdmissionFormStatus = 'Pending' | 'Approved' | 'Rejected'

export interface PopulatedStudentRef {
  _id: string
  studentName: string
  admissionNumber: string | null
  rollNumber: string | null
  currentClassId: string | null
  currentSectionId: string | null
  className: string | null
  sectionName: string | null
}

export interface AdmissionFormOutput {
  _id: string
  schoolId: string
  academicYear: string
  formNumber: string
  admissionBookId: string | null
  // studentId: string | null
  studentId:  PopulatedStudentRef | null // <-- Union type here

  // Student Details
  studentName: string | null
  mobileNumber: string | null
  dob: string | null
  age: number | null
  gender: string | null
  motherTongue: string | null
  religion: string | null
  community: string | null
  emisNumber: string | null

  // Addresses
  currentAddress: string | null
  permanentAddress: string | null

  // Parent Details
  fatherName: string | null
  fatherEducation: string | null
  fatherOccupation: string | null
  motherName: string | null
  motherEducation: string | null
  motherOccupation: string | null

  // Academic Details
  examinationPassed: string | null
  admissionSoughtFor: string | null

  // Internal Processing
  status: AdmissionFormStatus
  submittedAt: string | null
  isSubmitted: boolean
  createdAt: string
  updatedAt: string
}

export interface PublicSubmitAdmissionFormInput {
  studentName?: string
  mobileNumber?: string
  dob?: string
  age?: number
  gender?: string
  motherTongue?: string
  religion?: string
  community?: string
  emisNumber?: string
  currentAddress?: string
  permanentAddress?: string
  fatherName?: string
  fatherEducation?: string
  fatherOccupation?: string
  motherName?: string
  motherEducation?: string
  motherOccupation?: string
  examinationPassed?: string
  admissionSoughtFor?: string
}

export interface AdmissionFormFilter {
  schoolId: string
  academicYear?: string
  status?: AdmissionFormStatus | 'All'
  search?: string
  startDate?: string
  endDate?: string
  page?: number
  limit?: number
}

export interface PaginatedAdmissionForms {
  forms: AdmissionFormOutput[]
  totalForms: number
  currentPage: number
  totalPages: number
  hasNextPage: boolean
}

export interface AdmissionDropdownItem {
  _id: string
  formNumber: string | null
  studentName: string | null
  mobileNumber: string | null
  studentId: string | null
  submittedAt: string | null
  isSubmitted: boolean
  status: AdmissionFormStatus
}

export interface GeneratedAdmissionLinkResult {
  _id: string
  formNumber: string
  path: string
}