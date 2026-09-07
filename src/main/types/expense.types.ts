// src/main/types/expense.types.ts
import type { StoredFile } from '../services/fileStorageService'

export interface ChequeDetails {
  chequeNumber: string | null
  bankName: string | null
}

export interface ExpenseCreateInput {
  schoolId: string
  amount: number
  category: string
  paymentMode: string
  academicYear?: string | null
  date?: number | null
  remarks?: string | null
  chequeNumber?: string | null
  bankName?: string | null
  recordedBy: string | null
}

export interface ExpenseUpdateInput {
  amount?: number
  category?: string
  paymentMode?: string
  academicYear?: string
  remarks?: string
  chequeNumber?: string | null
  bankName?: string | null
}

export interface ExpenseOutput {
  _id: string
  expenseNo: string | null
  schoolId: string
  academicYear: string | null
  amount: number
  category: string | null
  remarks: string | null
  date: number
  paymentMode: string | null
  chequeDetails: ChequeDetails
  bill: StoredFile[]
  workPhoto: StoredFile[]
  verificationStatus: 'pending' | 'verified'
  recordedBy: string | null
  createdAt: number
  updatedAt: number
}

export interface ExpenseFilters {
  schoolId: string
  expenseNo?: string
  minAmount?: number
  maxAmount?: number
  fromDate?: number
  toDate?: number
  page?: number
  limit?: number
}

export interface ExpenseFileInput {
  target: 'bill' | 'workPhoto'
  path?: string
  fileBuffer?: Buffer
  originalName: string
  mimeType: string
}