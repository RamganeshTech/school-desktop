// src/main/types/financeLedger.types.ts

export interface CreateLedgerEntryInput {
  schoolId: string
  academicYear: string | null
  transactionType: 'CREDIT' | 'DEBIT'
  amount: number
  date: number   // epoch ms
  referenceModel: string   // 'fee_transactions' | 'expenses' (future) | 'income' (future)
  referenceId: string
  studentRecordId?: string | null
  feeReceiptId?: string | null
  category: string
  section?: string | null
  paymentMode?: string | null
  referenceNo?: string | null
  description?: string | null
  createdBy: string | null
}

export interface FinanceLedgerRow {
  _id: string
  schoolId: string
  academicYear: string | null
  transactionType: 'CREDIT' | 'DEBIT'
  amount: number
  date: number
  referenceNo: string | null
  referenceModel: string
  referenceId: string
  studentRecordId: string | null
  feeReceiptId: string | null
  category: string | null
  section: string | null
  paymentMode: string | null
  description: string | null
  status: 'active' | 'cancelled' | 'bounced'
  penaltyAmount: number | null
  cancellationReason: string | null
  createdBy: string | null
  cancelledBy: string | null
  createdAt: number
  updatedAt: number
}

export interface UnifiedSourceDetails {
  documentType: string
  documentNumber: string | null
  billNo: string | null
  date: number | null
  amount: number | null
  paymentMode: string | null
  remarks: string | null
  bankDetails: { referenceNumber: string | null; bankName: string | null; date: string | null } | null
  attachments: any[]
}

export interface FinanceLedgerOutput extends FinanceLedgerRow {
  studentRecord: { _id: string; studentId: string | null; className: string | null; sectionName: string | null } | null
  createdByUser: { _id: string; userName: string; role: string | null } | null
  cancelledByUser: { _id: string; userName: string; role: string | null } | null
  unifiedSourceDetails: UnifiedSourceDetails
}

export interface FinanceLedgerFilters {
  schoolId: string
  academicYear?: string
  transactionType?: 'CREDIT' | 'DEBIT'
  status?: 'active' | 'cancelled' | 'bounced'
  paymentMode?: string
  section?: string
  search?: string
  fromDate?: number
  toDate?: number
  page?: number
  limit?: number
}


export interface FinanceStatsPayload {
  schoolId: string
  range?: string
  startDate?: string
  endDate?: string
  section?: string
}

export interface FinanceTimelinePayload {
  schoolId: string
  range?: string
  startDate?: string
  endDate?: string
  section?: string
}

export interface TimelinePoint {
  date: string
  income: number
  expense: number
}

export interface CollectedFeesStatsPayload {
  schoolId: string
  academicYear: string
}

export interface RecentFeeActivityPayload {
  schoolId: string
}

export interface RecentFeeActivityItem {
  id: string
  title: string
  amount: number
  date: number
  description: string
  category: string | null
}

export interface OutstandingStatsPayload {
  schoolId: string;
  academicYear: string;
}