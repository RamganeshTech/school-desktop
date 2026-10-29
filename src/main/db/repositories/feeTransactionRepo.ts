// src/main/db/repositories/feeTransactionRepo.ts
import { randomUUID } from 'crypto'
import { db } from '../../config/db'
import type { FeeTransactionRow, FeeTransactionOutput } from '../../types/feeTransaction.types'
import { StoredFile } from '../../services/fileStorageService'

export function parseFeeTransactionRow(row: FeeTransactionRow): FeeTransactionOutput {
  return {
    ...row,
    allocation: row.allocation ? JSON.parse(row.allocation) : [],
    cashDenominations: row.cashDenominations ? JSON.parse(row.cashDenominations) : [],
    proofUpload: row.proofUpload ? JSON.parse(row.proofUpload) : []
  }
}

export const feeTransactionRepo = {

  createFeeTransaction(input: {
    schoolId: string
    studentId: string
    recordId: string
    academicYear: string | null
    receiptNo: string
    billNo: string | null
    paymentDate: number
    paymentMode: 'cash' | 'upi' | 'cheque' | 'bank_transfer'
    amountPaid: number
    allocation: { feeHead: string; amount: number }[]
    cashDenominations: { label: string; count: number }[]
    proofUpload: StoredFile[]
    referenceNumber?: string
    bankName?: string
    chequeDate?: string
    collectedBy: string
    remarks?: string
    status: 'success' | 'cancelled' | 'bounced' | 'pending' | 'draft'
  }): FeeTransactionOutput {
    const _id = randomUUID()
    const now = Date.now()

    db.prepare(
      `
      INSERT INTO fee_transactions (
        _id, schoolId, studentId, recordId, academicYear,
        receiptNo, billNo, paymentDate, paymentMode, amountPaid,
        allocation, cashDenominations, proofUpload,
        referenceNumber, bankName, chequeDate, collectedBy, remarks, status,
        createdAt, updatedAt
      ) VALUES (
        @_id, @schoolId, @studentId, @recordId, @academicYear,
        @receiptNo, @billNo, @paymentDate, @paymentMode, @amountPaid,
        @allocation, @cashDenominations, @proofUpload,
        @referenceNumber, @bankName, @chequeDate, @collectedBy, @remarks, @status,
        @createdAt, @updatedAt
      )
    `
    ).run({
      _id,
      schoolId: input.schoolId,
      studentId: input.studentId,
      recordId: input.recordId,
      academicYear: input.academicYear,
      receiptNo: input.receiptNo,
      billNo: input.billNo,
      paymentDate: input.paymentDate,
      paymentMode: input.paymentMode,
      amountPaid: input.amountPaid,
      allocation: JSON.stringify(input.allocation),
      cashDenominations: JSON.stringify(input.cashDenominations),
      proofUpload: JSON.stringify(input.proofUpload),
      referenceNumber: input.referenceNumber ?? null,
      bankName: input.bankName ?? null,
      chequeDate: input.chequeDate ?? null,
      collectedBy: input.collectedBy,
      remarks: input.remarks ?? null,
      status: input.status,
      createdAt: now,
      updatedAt: now
    })

    return this.findById(_id) as FeeTransactionOutput
  },

  findAll(schoolId: string, filters: { studentId?: string; recordId?: string }): FeeTransactionOutput[] {
    // let query = `SELECT * FROM fee_transactions WHERE schoolId = @schoolId`
    let query = `
      SELECT t.*, u.userName as collectorName, u.role as collectorRole 
      FROM fee_transactions t
      LEFT JOIN users u ON t.collectedBy = u._id
      WHERE t.schoolId = @schoolId
    `
    const params: any = { schoolId }

    if (filters.recordId) {
      query += ` AND recordId = @recordId`
      params.recordId = filters.recordId
    } else if (filters.studentId) {
      query += ` AND studentId = @studentId`
      params.studentId = filters.studentId
    }

    query += ` ORDER BY createdAt DESC`

    const rows = db.prepare(query).all(params) as any[]
    // return rows.map(parseFeeTransactionRow)

    return rows.map(row => {
      // Keep your existing base parser
      const tx = parseFeeTransactionRow(row)

      // Inject the resolved user object into the output
      return {
        ...tx,
        collectedByUser: row.collectorName ? {
          userName: row.collectorName,
          role: row.collectorRole
        } : null
      }
    })
  },

  findById(_id: string): FeeTransactionOutput | null {
    const row = db.prepare(`SELECT * FROM fee_transactions WHERE _id = ?`).get(_id) as FeeTransactionRow | undefined
    return row ? parseFeeTransactionRow(row) : null
  },


  revertFeeTransactionStatus(
    _id: string,
    params: { status: string; remarks: string }
  ): FeeTransactionOutput {
    db.prepare(
      `UPDATE fee_transactions
       SET status = @status, remarks = @remarks,  updatedAt = @updatedAt
       WHERE _id = @_id`
    ).run({
      _id,
      status: params.status,
      remarks: params.remarks,
      // penaltyAmount: params.penaltyAmount ?? null,
      updatedAt: Date.now()
    })

    return this.findById(_id) as FeeTransactionOutput
  },

  updateStatusAndRemarks(_id: string, status: string, remarks: string | null): void {
    db.prepare(
      `UPDATE fee_transactions SET status = @status, remarks = @remarks, updatedAt = @updatedAt WHERE _id = @_id`
    ).run({
      _id,
      status,
      remarks,
      updatedAt: Date.now()
    })
  },


  /**
 * Deletes ALL fee transactions for a student record (academic-year ledger).
 * Returns the deleted rows so the caller can clean up proof files.
 */
  deleteByRecordId(recordId: string): FeeTransactionOutput[] {
    const rows = db
      .prepare(`SELECT * FROM fee_transactions WHERE recordId = ?`)
      .all(recordId) as FeeTransactionRow[]

    if (rows.length === 0) return []

    db.prepare(`DELETE FROM fee_transactions WHERE recordId = ?`).run(recordId)

    return rows.map(parseFeeTransactionRow)
  },
}