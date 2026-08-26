// src/main/types/billRecord.types.ts

export interface BillRecordListFilters {
  schoolId: string
  academicYear?: string
  billBookId?: string
  billNumber?: string
  page?: number
  limit?: number
}

export interface BillRecordListItem {
  _id: string
  schoolId: string
  academicYear: string | null
  billBookId: string
  billBook: { _id: string; bookName: string } | null
  studentId: string | null
  student: {
    _id: string
    studentName: string
    currentClassId: string | null
    currentSectionId: string | null
  } | null
  feeReceiptId: string
  feeReceipt: null // TODO: populate once a fee_transactions table exists offline
  billNumber: string
  createdAt: number
  updatedAt: number
}

export interface GetBillRecordsPayload {
  schoolId: string
  academicYear?: string
  billBookId?: string
  billNumber?: string
  page?: number
  limit?: number
}