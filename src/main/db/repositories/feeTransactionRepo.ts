// src/main/db/repositories/feeTransactionRepo.ts
import { db } from '../../config/db'
import type { FeeTransactionRow, FeeTransactionOutput } from '../../types/feeTransaction.types'

export function parseFeeTransactionRow(row: FeeTransactionRow): FeeTransactionOutput {
  return {
    ...row,
    allocation: row.allocation ? JSON.parse(row.allocation) : [],
    cashDenominations: row.cashDenominations ? JSON.parse(row.cashDenominations) : [],
    proofUpload: row.proofUpload ? JSON.parse(row.proofUpload) : []
  }
}

export const feeTransactionRepo = {
  findAll(schoolId: string, filters: { studentId?: string; recordId?: string }): FeeTransactionOutput[] {
    let query = `SELECT * FROM fee_transactions WHERE schoolId = @schoolId`
    const params: any = { schoolId }

    if (filters.recordId) {
      query += ` AND recordId = @recordId`
      params.recordId = filters.recordId
    } else if (filters.studentId) {
      query += ` AND studentId = @studentId`
      params.studentId = filters.studentId
    }

    query += ` ORDER BY createdAt DESC`
    
    const rows = db.prepare(query).all(params) as FeeTransactionRow[]
    return rows.map(parseFeeTransactionRow)
  },

  findById(_id: string): FeeTransactionOutput | null {
    const row = db.prepare(`SELECT * FROM fee_transactions WHERE _id = ?`).get(_id) as FeeTransactionRow | undefined
    return row ? parseFeeTransactionRow(row) : null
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
  }
}