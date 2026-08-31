// src/main/types/feeReport.types.ts

export interface GetFeeReportPayload {
  schoolId: string
  startAt: number
  endAt: number
}

export interface FeeReportRow {
  transactionId: string
  paymentDate: number
  receiptNo: string | null
  billNo: string | null
  paymentMode: 'cash' | 'upi' | 'cheque' | 'bank_transfer'
  amountPaid: number
  allocation: string
  cashDenominations: string
  referenceNumber: string | null
  bankName: string | null
  chequeDate: string | null
  status: 'success' | 'cancelled' | 'bounced' | 'pending' | 'draft'
  remarks: string | null
  studentId: string
  studentName: string
  className: string | null
  sectionName: string | null
  dues: string | null
  collectedById: string
  collectedByName: string | null
  collectedByRole: string | null
}

export interface FeeReportRowOutput {
  transactionId: string
  paymentDate: number
  receiptNo: string | null
  billNo: string | null
  paymentMode: 'cash' | 'upi' | 'cheque' | 'bank_transfer'
  amountPaid: number
  allocation: { feeHead: string; amount: number }[]
  cashDenominations: { label: string; count: number }[] | null
  referenceNumber: string | null
  bankName: string | null
  chequeDate: string | null
  status: 'success' | 'cancelled' | 'bounced' | 'pending' | 'draft'
  remarks: string | null
  studentId: string
  studentName: string
  className: string | null
  sectionName: string | null
  outstandingDue: number
  collectedBy: {
    id: string
    userName: string | null
    role: string | null
  }
}

export interface FeeReportModeSummary {
  count: number
  amount: number
}

export interface FeeReportStatusSummary {
  count: number
  amount: number
}

export interface FeeReportDenominationSummary {
  count: number
  value: number
}

export interface FeeReportOutput {
  filters: GetFeeReportPayload

  // status === 'success' only
  rows: FeeReportRowOutput[]

  // status in ('cancelled', 'bounced', 'pending', 'draft') — listed, never in totals
  nonSuccessRows: FeeReportRowOutput[]

  summary: {
    // derived ONLY from success rows
    totalTransactions: number
    totalCollected: number
    byMode: Record<'cash' | 'upi' | 'cheque' | 'bank_transfer', FeeReportModeSummary>
    denominationTotals: Record<string, FeeReportDenominationSummary>

    // subtotals for the non-success bucket, split by status — informational only
    nonSuccessByStatus: Record<'cancelled' | 'bounced' | 'pending' | 'draft', FeeReportStatusSummary>
  }
}