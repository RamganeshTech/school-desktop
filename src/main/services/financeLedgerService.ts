// src/main/services/financeLedgerService.ts
import { feeStructureConfigRepo } from '../db/repositories/fee_structure/feeStructureConfigRepo'
import { financeLedgerRepo } from '../db/repositories/financeLedgerRepo'
import type {
  CollectedFeesStatsPayload,
  CreateLedgerEntryInput,
  FinanceLedgerFilters,
  FinanceLedgerOutput,
  FinanceStatsPayload,
  FinanceTimelinePayload,
  OutstandingStatsPayload,
  RecentFeeActivityItem,
  RecentFeeActivityPayload,
  TimelinePoint,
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


// UTILS HELPER FOR REPORTS



// Mirrors BUS_TERM_MAP from studentRecordService — bus heads are injected
// dynamically at fee-collection time and never appear in feeStructureConfig,
// so they need the same mapping here to land in the right term bucket.
const BUS_TERM_MAP: Record<string, 'firstTerm' | 'secondTerm' | 'thirdTerm' > = {
    'bus first term': 'firstTerm',
    'bus second term': 'secondTerm',
    'bus third term': 'thirdTerm'
}

const TERM_LABELS: Record<'firstTerm' | 'secondTerm' | 'thirdTerm', string> = {
  firstTerm: 'First Term',
  secondTerm: 'Second Term',
  thirdTerm: 'Third Term'
}

// ── getFinanceStats' date range — exact port of getDateRange ──
function getStatsDateRange(
  range: string,
  customStart?: string,
  customEnd?: string
): { start: number; end: number } {
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  let start = new Date(today)
  let end = new Date(today)
  end.setHours(23, 59, 59, 999)

  switch (range) {
    case 'today':
      break
    case 'week': {
      const day = start.getDay() || 7
      if (day !== 1) start.setHours(-24 * (day - 1))
      break
    }
    case 'month':
      start.setDate(1)
      break
    case 'year':
      start.setMonth(0, 1)
      break
    case 'custom':
      if (customStart) start = new Date(customStart)
      if (customEnd) end = new Date(customEnd)
      end.setHours(23, 59, 59, 999)
      break
    default:
      start.setDate(1)
      break
  }

  return { start: start.getTime(), end: end.getTime() }
}

// ── getFinanceTimeline's date range + grouping format — exact port of the
// switch inside getFinanceTimelinev1. Deliberately NOT unified with the
// function above — they support different range values and defaults. ──
function getTimelineDateRangeAndFormat(
  range: string,
  startDate?: string,
  endDate?: string
): { start: number; end: number; format: string } {
  const end = new Date()
  let start = new Date()
  let format = '%Y-%m-%d'

  switch (range) {
    case '30d':
      start.setDate(end.getDate() - 30)
      break
    case 'year':
      start = new Date(end.getFullYear(), 0, 1)
      format = '%Y-%m'
      break
    case 'all':
      start = new Date(2000, 0, 1)
      format = '%Y-%m'
      break
    case 'custom':
      if (startDate && endDate) {
        start = new Date(startDate)
        const customEnd = new Date(endDate)
        customEnd.setHours(23, 59, 59, 999)
        const diffDays = Math.ceil(Math.abs(customEnd.getTime() - start.getTime()) / (1000 * 60 * 60 * 24))
        if (diffDays > 90) format = '%Y-%m'
        return { start: start.getTime(), end: customEnd.getTime(), format }
      }
      break
    case 'month':
    default:
      start = new Date(end.getFullYear(), end.getMonth(), 1)
      break
  }

  return { start: start.getTime(), end: end.getTime(), format }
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
  },


  //  REPORTS

  getFinanceStats(payload: FinanceStatsPayload) {
    if (!payload.schoolId) throw new Error('schoolId is required')

    const range = payload.range && payload.range.trim() !== '' ? payload.range : 'month'
    const { start, end } = getStatsDateRange(range, payload.startDate, payload.endDate)

    const data = financeLedgerRepo.getStats({
      schoolId: payload.schoolId,
      start,
      end,
      section: payload.section
    })

    return {
      rangeUsed: range,
      dateStart: new Date(start).toDateString(),
      dateEnd: new Date(end).toDateString(),
      data
    }
  },

  getFinanceTimeline(payload: FinanceTimelinePayload): TimelinePoint[] {
    if (!payload.schoolId) throw new Error('schoolId is required')

    const { start, end, format } = getTimelineDateRangeAndFormat(
      payload.range || 'month',
      payload.startDate,
      payload.endDate
    )

    const rows = financeLedgerRepo.getTimeline({
      schoolId: payload.schoolId,
      start,
      end,
      format,
      section: payload.section
    })

    const formatted: Record<string, TimelinePoint> = {}
    for (const row of rows) {
      if (!formatted[row.dateLabel]) {
        formatted[row.dateLabel] = { date: row.dateLabel, income: 0, expense: 0 }
      }
      if (row.transactionType === 'CREDIT') formatted[row.dateLabel].income = row.total
      if (row.transactionType === 'DEBIT') formatted[row.dateLabel].expense = row.total
    }

    return Object.values(formatted)
  },

  getCollectedFeesStats(payload: CollectedFeesStatsPayload) {
    if (!payload.schoolId || !payload.academicYear) {
      throw new Error('schoolId and academicYear are required')
    }

    const feeConfig = feeStructureConfigRepo.findFeeStructureConfigBySchool(payload.schoolId)

    const headTermMap: Record<string, 'firstTerm' | 'secondTerm' | 'thirdTerm' | 'other'> = {}
    if (feeConfig) {
      for (const h of feeConfig.feeHeads) {
        headTermMap[h.feeHead] = h.isTerm && h.associatedTerm ? h.associatedTerm : 'other'
      }
    }
    for (const [head, term] of Object.entries(BUS_TERM_MAP)) {
      headTermMap[head] = term
    }

    const rows = financeLedgerRepo.getCollectedFeesRaw(payload.schoolId, payload.academicYear)

    const buckets = { firstTerm: 0, secondTerm: 0, thirdTerm: 0, other: 0 }
    let totalCollected = 0

    for (const row of rows) {
      const feePaid: Record<string, number> = row.feePaid ? JSON.parse(row.feePaid) : {}
      for (const [head, amount] of Object.entries(feePaid)) {
        const amt = Number(amount || 0)
        const bucket = headTermMap[head] ?? 'other'
        buckets[bucket] += amt
        totalCollected += amt
      }
    }

    return {
      totalCollected,
      breakdown: {
        [TERM_LABELS.firstTerm]: buckets.firstTerm,
        [TERM_LABELS.secondTerm]: buckets.secondTerm,
        [TERM_LABELS.thirdTerm]: buckets.thirdTerm,
        Other: buckets.other
      }
    }
  },

  getRecentFeeActivity(payload: RecentFeeActivityPayload): RecentFeeActivityItem[] {
    if (!payload.schoolId) throw new Error('schoolId is required')

    const rows = financeLedgerRepo.getRecentFeeActivity(payload.schoolId, 10)

    return rows.map((tx) => {
      const displayTitle = tx.studentName || tx.category || 'Fee Collection'

      let classInfo = ''
      if (tx.className) {
        classInfo = `Class ${tx.className}`
        if (tx.sectionName) classInfo += `-${tx.sectionName}`
      }

      const mode = tx.paymentMode || 'System'
      const description = classInfo ? `${classInfo} • ${mode}` : mode

      return {
        id: tx._id,
        title: displayTitle,
        amount: tx.amount,
        date: tx.date, // no `|| createdAt` fallback needed — date is NOT NULL in our schema, unlike Mongo's optional field
        description,
        category: tx.category
      }
    })
  },


  getOutstandingStats(payload: OutstandingStatsPayload) {
    if (!payload.schoolId || !payload.academicYear) {
      throw new Error('schoolId and academicYear are required')
    }

    const rows = financeLedgerRepo.getOutstandingDuesRaw(payload.schoolId, payload.academicYear)

    let admission = 0
    let term1 = 0
    let term2 = 0
    let term3 = 0
    let transport = 0

    for (const row of rows) {
      if (!row.dues) continue

      try {
        const dues = JSON.parse(row.dues)

        admission += Number(dues['admission fee'] || 0)
        term1 += Number(dues['first term fee'] || 0)
        term2 += Number(dues['second term fee'] || 0)
        // Accommodating the specific capitalization you noted, plus a fallback
        term3 += Number(dues['third Term Fee'] || dues['third term fee'] || 0)
        
        transport += Number(dues['bus first term'] || 0) + 
                     Number(dues['bus second term'] || 0) + 
                     Number(dues['bus third term'] || 0)

      } catch (_err) {
        // Skip rows with malformed JSON
        continue
      }
    }

    const totalOutstanding = admission + term1 + term2 + term3 + transport

    return {
      totalOutstanding,
      breakdown: {
        admission,
        term1,
        term2,
        term3,
        transport
      }
    }
  },
}