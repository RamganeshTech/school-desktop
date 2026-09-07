// src/main/services/financeLedgerService.ts
import { financeLedgerRepo } from '../db/repositories/financeLedgerRepo'
import type {
  CreateLedgerEntryInput,
  FinanceLedgerFilters,
  FinanceLedgerOutput,
  UnifiedSourceDetails
} from '../types/financeLedger.types'

// Mirrors the online normalizeLedgerEntry() — builds a consistent shape
// regardless of what referenceModel this row points to. Offline currently
// only ever has referenceModel === 'fee_transactions'; the branch structure
// is kept so adding 'expenses' later is a small addition, not a rewrite.
function buildUnifiedSourceDetails(referenceModel: string, ref: any): UnifiedSourceDetails {
  const base: UnifiedSourceDetails = {
    documentType: referenceModel,
    documentNumber: null,
    billNo: null,
    date: null,
    amount: null,
    paymentMode: null,
    remarks: null,
    bankDetails: null,
    attachments: []
  }

  if (!ref) return base

  if (referenceModel === 'expenses') {
    base.documentNumber = ref.expenseNo
    base.date = ref.date
    base.amount = ref.amount
    base.paymentMode = ref.paymentMode
    base.remarks = ref.remarks
    base.attachments = [...(ref.bill || []), ...(ref.workPhoto || [])]

    if (ref.chequeDetails?.chequeNumber || ref.chequeDetails?.bankName) {
      base.bankDetails = {
        referenceNumber: ref.chequeDetails.chequeNumber ?? null,
        bankName: ref.chequeDetails.bankName ?? null,
        date: null
      }
    }
  }

  if (referenceModel === 'fee_transactions') {
    base.documentNumber = ref.receiptNo
    base.billNo = ref.billNo
    base.date = ref.paymentDate
    base.amount = ref.amountPaid
    base.paymentMode = ref.paymentMode
    base.remarks = ref.remarks
    base.attachments = ref.proofUpload || []

    if (ref.referenceNumber || ref.bankName || ref.chequeDate) {
      base.bankDetails = {
        referenceNumber: ref.referenceNumber ?? null,
        bankName: ref.bankName ?? null,
        date: ref.chequeDate ?? null
      }
    }
  }

  // 'expenses' branch goes here once that table exists — same pattern as the
  // online ExpenseModel case (expenseNo, date, amount, bill[]+workPhoto[]
  // merged into attachments, chequeDetails -> bankDetails).

  return base
}

function enrich(row: any): FinanceLedgerOutput {
  const studentRecord = row.studentRecordId ? financeLedgerRepo.findStudentRecordSummary(row.studentRecordId) : null
  const createdByUser = row.createdBy ? financeLedgerRepo.findUserSummary(row.createdBy) : null
  const cancelledByUser = row.cancelledBy ? financeLedgerRepo.findUserSummary(row.cancelledBy) : null

  // let ref: any = null
  // if (row.referenceModel === 'fee_transactions') {
  //   ref = financeLedgerRepo.findFeeTransactionForLedger(row.referenceId)
  // }

  let ref: any = null
  if (row.referenceModel === 'fee_transactions') {
    ref = financeLedgerRepo.findFeeTransactionForLedger(row.referenceId)
  } else if (row.referenceModel === 'expenses') {
    ref = financeLedgerRepo.findExpenseForLedger(row.referenceId)
  }

  return {
    ...row,
    studentRecord,
    createdByUser,
    cancelledByUser,
    unifiedSourceDetails: buildUnifiedSourceDetails(row.referenceModel, ref)
  }
}

export const financeLedgerService = {

  // Internal write, called from within collectFeeAndManageRecord's transaction —
  // same role as the online createLedgerEntry(). Never throws silently: the
  // caller decides whether a failure here should roll back fee collection
  // (online treats it as a hard failure; mirror that unless told otherwise).
  createLedgerEntry(input: CreateLedgerEntryInput) {
    return financeLedgerRepo.create(input)
  },

  cancelLedgerEntry(id: string, cancelledBy: string | null, reason: string | null, status: 'cancelled' | 'bounced' = 'cancelled') {
    const existing = financeLedgerRepo.findRawById(id)
    if (!existing) throw new Error('Ledger entry not found.')
    financeLedgerRepo.updateStatus(id, status, cancelledBy, reason)
    return enrich(financeLedgerRepo.findRawById(id))
  },

  getAll(filters: FinanceLedgerFilters) {
    if (!filters.schoolId) throw new Error('schoolId is required.')
    const page = filters.page ?? 1
    const limit = filters.limit ?? 10

    const { data, total } = financeLedgerRepo.findAll(filters)

    return {
      data: data.map(enrich),
      pagination: { total, currentPage: page, totalPages: Math.ceil(total / limit), limit }
    }
  },

  getById(id: string): FinanceLedgerOutput {
    const row = financeLedgerRepo.findRawById(id)
    if (!row) throw new Error('Transaction not found')
    return enrich(row)
  }
}