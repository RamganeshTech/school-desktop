// src/main/db/repositories/financeLedgerRepo.ts
import { randomUUID } from 'crypto'
import { db } from '../../config/db'
import type { CreateLedgerEntryInput, FinanceLedgerRow, FinanceLedgerFilters } from '../../types/financeLedger.types'


// Finds the highest existing referenceNo for this school+year prefix and
// returns the next sequence number. Runs inside the same transaction as the
// insert that follows it, so as long as callers don't insert concurrently
// from two different db.transaction() calls at once (they can't — better-sqlite3
// is single-connection/synchronous), this can't race the way it theoretically
// could in Mongo without the pre-save hook's own atomicity guarantees.
function getNextLedgerReferenceNo(schoolId: string, year: number): string {
  const prefix = `FL-${year}-`

  const lastEntry = db
    .prepare(
      `SELECT referenceNo FROM finance_ledger
       WHERE schoolId = ? AND referenceNo LIKE ?
       ORDER BY referenceNo DESC LIMIT 1`
    )
    .get(schoolId, `${prefix}%`) as { referenceNo: string } | undefined

  let nextSeq = 1
  if (lastEntry?.referenceNo) {
    const parts = lastEntry.referenceNo.split('-')
    const lastSeqNum = parseInt(parts[2] || '0', 10)
    if (!isNaN(lastSeqNum)) nextSeq = lastSeqNum + 1
  }

  const formattedSeq = nextSeq < 1000 ? String(nextSeq).padStart(3, '0') : String(nextSeq)
  return `${prefix}${formattedSeq}`
}

export const financeLedgerRepo = {

  create(input: CreateLedgerEntryInput): FinanceLedgerRow {
    const _id = randomUUID()
    const now = Date.now()

    const year = new Date(input.date || now).getFullYear()
    const referenceNo = getNextLedgerReferenceNo(input.schoolId, year)


    db.prepare(
      `
      INSERT INTO finance_ledger (
        _id, schoolId, academicYear, transactionType, amount, date,
        referenceNo, referenceModel, referenceId, studentRecordId, feeReceiptId,
        category, section, paymentMode, description, status,
        createdBy, createdAt, updatedAt
      ) VALUES (
        @_id, @schoolId, @academicYear, @transactionType, @amount, @date,
        @referenceNo, @referenceModel, @referenceId, @studentRecordId, @feeReceiptId,
        @category, @section, @paymentMode, @description, 'active',
        @createdBy, @createdAt, @updatedAt
      )
      `
    ).run({
      _id,
      schoolId: input.schoolId,
      academicYear: input.academicYear,
      transactionType: input.transactionType,
      amount: input.amount,
      referenceNo,
      date: input.date,
      //   referenceNo: input.referenceNo ?? null,
      referenceModel: input.referenceModel,
      referenceId: input.referenceId,
      studentRecordId: input.studentRecordId ?? null,
      feeReceiptId: input.feeReceiptId ?? null,
      category: input.category,
      section: input.section ?? null,
      paymentMode: input.paymentMode ?? null,
      description: input.description ?? null,
      createdBy: input.createdBy,
      createdAt: now,
      updatedAt: now
    })

    return this.findRawById(_id) as FinanceLedgerRow
  },

  findRawById(_id: string): FinanceLedgerRow | null {
    const row = db.prepare(`SELECT * FROM finance_ledger WHERE _id = ?`).get(_id)
    return (row as FinanceLedgerRow) ?? null
  },

  updateStatus(_id: string, status: 'cancelled' | 'bounced', cancelledBy: string | null, cancellationReason: string | null): void {
    db.prepare(
      `UPDATE finance_ledger SET status = @status, cancelledBy = @cancelledBy, cancellationReason = @cancellationReason, updatedAt = @updatedAt WHERE _id = @_id`
    ).run({ _id, status, cancelledBy, cancellationReason, updatedAt: Date.now() })
  },

  findAll(filters: FinanceLedgerFilters): { data: FinanceLedgerRow[]; total: number } {
    const { schoolId, academicYear, transactionType, status, paymentMode, section, search, fromDate, toDate } = filters
    const page = filters.page ?? 1
    const limit = filters.limit ?? 10

    const where: string[] = ['schoolId = @schoolId']
    const params: Record<string, any> = { schoolId }

    if (academicYear) { where.push('academicYear = @academicYear'); params.academicYear = academicYear }
    if (transactionType) { where.push('transactionType = @transactionType'); params.transactionType = transactionType }
    if (status) { where.push('status = @status'); params.status = status }
    if (paymentMode) { where.push('paymentMode = @paymentMode'); params.paymentMode = paymentMode }
    if (section) { where.push('section = @section'); params.section = section }
    if (fromDate) { where.push('date >= @fromDate'); params.fromDate = fromDate }
    if (toDate) { where.push('date <= @toDate'); params.toDate = toDate }

    // Cross-model search: match ledger's own referenceNo, OR the linked
    // fee_transactions.receiptNo for rows referencing that table.
    if (search) {
      where.push(`(
        referenceNo LIKE @search
        OR referenceId IN (
          SELECT _id FROM fee_transactions WHERE schoolId = @schoolId AND receiptNo LIKE @search
        )
      )`)
      params.search = `%${search}%`
    }

    const whereClause = `WHERE ${where.join(' AND ')}`

    const total = (
      db.prepare(`SELECT COUNT(*) as count FROM finance_ledger ${whereClause}`).get(params) as { count: number }
    ).count

    const offset = (page - 1) * limit
    const data = db
      .prepare(`SELECT * FROM finance_ledger ${whereClause} ORDER BY date DESC, createdAt DESC LIMIT @limit OFFSET @offset`)
      .all({ ...params, limit, offset }) as FinanceLedgerRow[]

    return { data, total }
  },

  // --- Join helpers, used by the service to build FinanceLedgerOutput ---

  findStudentRecordSummary(recordId: string): { _id: string; studentId: string | null; className: string | null; sectionName: string | null } | null {
    const row = db.prepare(`SELECT _id, studentId, className, sectionName FROM student_records WHERE _id = ?`).get(recordId)
    return (row as any) ?? null
  },

  findUserSummary(userId: string): { _id: string; userName: string; role: string | null } | null {
    const row = db.prepare(`SELECT _id, userName, role FROM users WHERE _id = ?`).get(userId)
    return (row as any) ?? null
  },

  findFeeTransactionForLedger(feeTransactionId: string): any | null {
    const row = db.prepare(`SELECT * FROM fee_transactions WHERE _id = ?`).get(feeTransactionId)
    if (!row) return null
    const r = row as any
    return {
      ...r,
      allocation: r.allocation ? JSON.parse(r.allocation) : [],
      cashDenominations: r.cashDenominations ? JSON.parse(r.cashDenominations) : [],
      proofUpload: r.proofUpload ? JSON.parse(r.proofUpload) : []
    }
  },

  findExpenseForLedger(expenseId: string): any | null {
    const row = db.prepare(`SELECT * FROM expenses WHERE _id = ?`).get(expenseId)
    if (!row) return null
    const r = row as any
    return {
      ...r,
      chequeDetails: r.chequeDetails ? JSON.parse(r.chequeDetails) : { chequeNumber: null, bankName: null },
      bill: r.bill ? JSON.parse(r.bill) : [],
      workPhoto: r.workPhoto ? JSON.parse(r.workPhoto) : []
    }
  }
}