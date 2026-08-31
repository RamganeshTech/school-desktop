// src/main/types/studentRecord.types.ts

import { StoredFile } from "../services/fileStorageService"

export interface ConcessionData {
  isApplied: boolean
  type: 'percentage' | 'amount' | null
  value: number
  inAmount: number
  remark?: string | null
  proof?: StoredFile | null
  approvedBy?: string | null
}

export interface UpdateConcessionDetailsPayload {
  schoolId: string
  studentRecordId: string
  concessionType: 'amount' | 'percentage'
  concessionValue: number
  academicYear: string
}

export interface ConcessionProofFileInput {
  path: string
  originalName: string
  mimeType: string
}

export interface UploadConcessionProofPayload {
  schoolId: string
  studentRecordId: string
  proofFile: ConcessionProofFileInput
}

export interface ApproveConcessionPayload {
  studentId: string
  academicYear: string
  approverId: string
}





export interface RevertFeeTransactionPayload {
  receiptId: string
  status: 'cancelled' | 'bounced'
  remarks?: string
  penaltyAmount?: number
}

export interface AssignStudentToClassPayload {
  schoolId: string
  studentId: string
  classId: string
  sectionId?: string | null
  studentName?: string | null
  newOld: 'new' | 'old'
  rollNumber?: string | null
  className?: string | null
  sectionName?: string | null
  academicYear?: string
}

export interface RemoveStudentFromClassPayload {
  schoolId: string
  studentId: string
  academicYear?: string
}

export interface StudentRecordCreateInput {
  schoolId: string
  studentId: string
  studentName?: string | null
  academicYear: string
  classId?: string | null
  sectionId?: string | null
  className?: string | null
  sectionName?: string | null
  newOld?: string | null
  rollNumber?: string | null
  feeStructure?: Record<string, number>
  feePaid?: Record<string, number>
  dues?: Record<string, number>
  concession?: Partial<ConcessionData>
  isActive?: boolean
  isBusApplicable?: boolean
  isFullyPaid?: boolean
  busPoint?: string | null
  feeStatus?: 'paid' | 'unpaid'
}

export interface StudentRecordOutput extends Omit<
  StudentRecordCreateInput,
  'feeStructure' | 'feePaid' | 'dues' | 'concession'
> {
  _id: string
  feeStructure: Record<string, number>
  feePaid: Record<string, number>
  dues: Record<string, number>
  concession: ConcessionData
  lastActivationCodeGeneratedBy: string  | null
  createdAt: number
  updatedAt: number
}

// --- List / filter shapes (mirrors getAllStudentRecordsV1 query params) ---
export interface StudentRecordListFilters {
  schoolId: string
  academicYear: string
  page?: number
  limit?: number
  search?: string
  classId?: string
  sectionId?: string
  isActive?: boolean
  feeStatus?: 'paid' | 'unpaid'
  isFullyPaid?: boolean
  hasConcession?: boolean
  hasBusPoint?: boolean
}

export interface StudentRecordListItem {
  studentId: string
  studentName: string
  srId: string | null
  studentImage: unknown | null
  recordId: string | null // null => "ghost row", no record exists for this year yet
  academicYear: string
  className: string | null
  sectionName: string | null
  isActive: boolean
  isFullyPaid: boolean
  hasConcession: boolean
  feeStatus: 'paid' | 'unpaid'
}

// --- IPC payload shapes ---
export interface GetAllStudentRecordsPayload {
  schoolId: string
  academicYear: string
  page?: number
  limit?: number
  search?: string
  classId?: string
  sectionId?: string
  isActive?: boolean
  feeStatus?: 'paid' | 'unpaid'
  isFullyPaid?: boolean
  hasConcession?: boolean
  hasBusPoint?: boolean
}

export interface GetStudentRecordPayload {
  schoolId: string
  studentId: string
  academicYear: string // required offline for now — see note on currentAcademicYear
}