// src/main/services/feeReportService.ts
import { feeReportRepo } from '../db/repositories/feeReportRepo'
import type {
  GetFeeReportPayload,
  FeeReportOutput,
  FeeReportRow,
  FeeReportRowOutput,
  FeeReportModeSummary,
  FeeReportStatusSummary
} from '../types/feeReport.types'

const PAYMENT_MODES = ['cash', 'upi', 'cheque', 'bank_transfer'] as const
const NON_SUCCESS_STATUSES = ['cancelled', 'bounced', 'pending', 'draft'] as const

function sumDues(duesJson: string | null): number {
  if (!duesJson) return 0
  try {
    const dues = JSON.parse(duesJson) as Record<string, number>
    return Object.values(dues).reduce((sum, v) => sum + (Number(v) || 0), 0)
  } catch {
    return 0
  }
}

function emptySummary(): FeeReportModeSummary {
  return { count: 0, amount: 0 }
}

function mapRow(row: FeeReportRow): FeeReportRowOutput {
  const allocation = row.allocation ? JSON.parse(row.allocation) : []
  const isCash = row.paymentMode === 'cash'
  const cashDenominations = isCash && row.cashDenominations
    ? JSON.parse(row.cashDenominations)
    : null

  return {
    transactionId: row.transactionId,
    paymentDate: row.paymentDate,
    receiptNo: row.receiptNo,
    billNo: row.billNo,
    paymentMode: row.paymentMode,
    amountPaid: row.amountPaid,
    allocation,
    cashDenominations,
    referenceNumber: row.referenceNumber,
    bankName: row.bankName,
    chequeDate: row.chequeDate,
    status: row.status,
    remarks: row.remarks,
    studentId: row.studentId,
    studentName: row.studentName,
    className: row.className,
    sectionName: row.sectionName,
    outstandingDue: sumDues(row.dues),
    collectedBy: {
      id: row.collectedById,
      userName: row.collectedByName,
      role: row.collectedByRole
    }
  }
}

export const feeReportService = {

  generateFeeCollectionReport(payload: GetFeeReportPayload): FeeReportOutput {
    if (!payload.schoolId) throw new Error('schoolId is required.')
    if (payload.startAt == null || payload.endAt == null) {
      throw new Error('startAt and endAt are required.')
    }
    if (payload.startAt > payload.endAt) {
      throw new Error('startAt cannot be after endAt.')
    }

    const rawRows = feeReportRepo.findForReport(payload.schoolId, payload.startAt, payload.endAt)

    const byMode: Record<string, FeeReportModeSummary> = {}
    for (const mode of PAYMENT_MODES) byMode[mode] = emptySummary()

    const nonSuccessByStatus: Record<string, FeeReportStatusSummary> = {}
    for (const status of NON_SUCCESS_STATUSES) nonSuccessByStatus[status] = emptySummary()

    const denominationTotals: Record<string, { count: number; value: number }> = {}

    const rows: FeeReportRowOutput[] = []
    const nonSuccessRows: FeeReportRowOutput[] = []
    let totalCollected = 0

    for (const row of rawRows) {
      const mapped = mapRow(row)

      if (row.status !== 'success') {
        nonSuccessRows.push(mapped)
        nonSuccessByStatus[row.status].count += 1
        nonSuccessByStatus[row.status].amount += row.amountPaid
        continue // never contributes to totals or denomination summary
      }

      rows.push(mapped)
      totalCollected += row.amountPaid
      byMode[row.paymentMode].count += 1
      byMode[row.paymentMode].amount += row.amountPaid

      if (mapped.cashDenominations) {
        for (const d of mapped.cashDenominations) {
          const denomValue = Number(d.label) || 0
          if (!denominationTotals[d.label]) {
            denominationTotals[d.label] = { count: 0, value: 0 }
          }
          denominationTotals[d.label].count += d.count
          denominationTotals[d.label].value += denomValue * d.count
        }
      }
    }

    return {
      filters: payload,
      rows,
      nonSuccessRows,
      summary: {
        totalTransactions: rows.length,
        totalCollected,
        byMode: byMode as FeeReportOutput['summary']['byMode'],
        denominationTotals,
        nonSuccessByStatus: nonSuccessByStatus as FeeReportOutput['summary']['nonSuccessByStatus']
      }
    }
  }
}