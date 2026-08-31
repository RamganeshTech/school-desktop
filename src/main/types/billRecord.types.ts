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
    className: string | null
    sectionName: string | null
  } | null
  feeReceiptId: string
  // feeReceipt: null // TODO: populate once a fee_transactions table exists offline
  feeReceipt: {
    _id: string
    receiptNo: string | null
    amountPaid: number
    paymentMode: string
    status: string
  } | null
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