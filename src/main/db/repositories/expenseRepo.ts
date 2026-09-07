// src/main/db/repositories/expenseRepo.ts
import { randomUUID } from 'crypto'
import { db } from '../../config/db'
import type { ExpenseCreateInput, ExpenseUpdateInput, ExpenseOutput, ExpenseFilters } from '../../types/expense.types'
import { StoredFile } from '../../services/fileStorageService'

function parseRow(row: any): ExpenseOutput {
  return {
    ...row,
    chequeDetails: row.chequeDetails ? JSON.parse(row.chequeDetails) : { chequeNumber: null, bankName: null },
    bill: row.bill ? JSON.parse(row.bill) : [],
    workPhoto: row.workPhoto ? JSON.parse(row.workPhoto) : []
  }
}

// Global sequence — matches online's collection-wide (not per-school) counter
function getNextExpenseNo(): string {
  const last = db
    .prepare(`SELECT expenseNo FROM expenses ORDER BY createdAt DESC LIMIT 1`)
    .get() as { expenseNo: string } | undefined

  let nextSequence = 1
  if (last?.expenseNo) {
    const parts = last.expenseNo.split('-')
    if (parts.length === 2) {
      const lastNum = parseInt(parts[1], 10)
      if (!isNaN(lastNum)) nextSequence = lastNum + 1
    }
  }

  const sequenceString = nextSequence < 1000 ? String(nextSequence).padStart(3, '0') : String(nextSequence)
  return `EXP-${sequenceString}`
}

export const expenseRepo = {

  create(input: ExpenseCreateInput, bill: StoredFile[], workPhoto: StoredFile[]): ExpenseOutput {
    const _id = randomUUID()
    const now = Date.now()
    const expenseNo = getNextExpenseNo()

    db.prepare(
      `
      INSERT INTO expenses (
        _id, expenseNo, schoolId, academicYear, amount, category, remarks, date,
        paymentMode, chequeDetails, bill, workPhoto, verificationStatus, recordedBy,
        createdAt, updatedAt
      ) VALUES (
        @_id, @expenseNo, @schoolId, @academicYear, @amount, @category, @remarks, @date,
        @paymentMode, @chequeDetails, @bill, @workPhoto, 'pending', @recordedBy,
        @createdAt, @updatedAt
      )
      `
    ).run({
      _id,
      expenseNo,
      schoolId: input.schoolId,
      academicYear: input.academicYear ?? null,
      amount: input.amount,
      category: input.category,
      remarks: input.remarks ?? null,
      date: input.date ?? now,
      paymentMode: input.paymentMode,
      chequeDetails: JSON.stringify({
        chequeNumber: input.chequeNumber ?? null,
        bankName: input.bankName ?? null
      }),
      bill: JSON.stringify(bill),
      workPhoto: JSON.stringify(workPhoto),
      recordedBy: input.recordedBy,
      createdAt: now,
      updatedAt: now
    })

    return this.findById(_id) as ExpenseOutput
  },

  findById(_id: string): ExpenseOutput | null {
    const row = db.prepare(`SELECT * FROM expenses WHERE _id = ?`).get(_id)
    return row ? parseRow(row) : null
  },

  findAll(filters: ExpenseFilters): { data: ExpenseOutput[]; total: number } {
    const page = filters.page ?? 1
    const limit = filters.limit ?? 10

    const where: string[] = ['schoolId = @schoolId']
    const params: Record<string, any> = { schoolId: filters.schoolId }

    if (filters.expenseNo) {
      where.push('expenseNo LIKE @expenseNo')
      params.expenseNo = `%${filters.expenseNo}%`
    }
    if (filters.minAmount !== undefined) {
      where.push('amount >= @minAmount')
      params.minAmount = filters.minAmount
    }
    if (filters.maxAmount !== undefined) {
      where.push('amount <= @maxAmount')
      params.maxAmount = filters.maxAmount
    }
    if (filters.fromDate) {
      where.push('date >= @fromDate')
      params.fromDate = filters.fromDate
    }
    if (filters.toDate) {
      where.push('date <= @toDate')
      params.toDate = filters.toDate
    }

    const whereClause = `WHERE ${where.join(' AND ')}`

    const total = (
      db.prepare(`SELECT COUNT(*) as count FROM expenses ${whereClause}`).get(params) as { count: number }
    ).count

    const offset = (page - 1) * limit
    const rows = db
      .prepare(`SELECT * FROM expenses ${whereClause} ORDER BY createdAt DESC LIMIT @limit OFFSET @offset`)
      .all({ ...params, limit, offset })

    return { data: rows.map(parseRow), total }
  },

  update(_id: string, input: ExpenseUpdateInput, appendBill: StoredFile[], appendWorkPhoto: StoredFile[]): ExpenseOutput | null {
    const existing = db.prepare('SELECT * FROM expenses WHERE _id = ?').get(_id) as any
    if (!existing) return null

    const existingChequeDetails = existing.chequeDetails ? JSON.parse(existing.chequeDetails) : { chequeNumber: null, bankName: null }
    const modeToCheck = input.paymentMode ?? existing.paymentMode

    let chequeDetails = existingChequeDetails
    if (modeToCheck === 'cheque' || modeToCheck === 'bank_transfer') {
      chequeDetails = {
        chequeNumber: input.chequeNumber ?? existingChequeDetails.chequeNumber,
        bankName: input.bankName ?? existingChequeDetails.bankName
      }
    } else {
      chequeDetails = { chequeNumber: null, bankName: null }
    }

    const existingBill: StoredFile[] = existing.bill ? JSON.parse(existing.bill) : []
    const existingWorkPhoto: StoredFile[] = existing.workPhoto ? JSON.parse(existing.workPhoto) : []
    const mergedBill = appendBill.length > 0 ? [...existingBill, ...appendBill] : existingBill
    const mergedWorkPhoto = appendWorkPhoto.length > 0 ? [...existingWorkPhoto, ...appendWorkPhoto] : existingWorkPhoto

    db.prepare(
      `
      UPDATE expenses SET
        amount = @amount,
        category = @category,
        paymentMode = @paymentMode,
        academicYear = @academicYear,
        remarks = @remarks,
        chequeDetails = @chequeDetails,
        bill = @bill,
        workPhoto = @workPhoto,
        updatedAt = @updatedAt
      WHERE _id = @_id
      `
    ).run({
      _id,
      amount: input.amount ?? existing.amount,
      category: input.category ?? existing.category,
      paymentMode: input.paymentMode ?? existing.paymentMode,
      academicYear: input.academicYear ?? existing.academicYear,
      remarks: input.remarks ?? existing.remarks,
      chequeDetails: JSON.stringify(chequeDetails),
      bill: JSON.stringify(mergedBill),
      workPhoto: JSON.stringify(mergedWorkPhoto),
      updatedAt: Date.now()
    })

    return this.findById(_id)
  },

  updateStatus(_id: string, status: 'pending' | 'verified'): ExpenseOutput | null {
    const result = db.prepare(`UPDATE expenses SET verificationStatus = @status, updatedAt = @updatedAt WHERE _id = @_id`).run({
      _id,
      status,
      updatedAt: Date.now()
    })
    if (result.changes === 0) return null
    return this.findById(_id)
  },

  removeProofFile(_id: string, type: 'bill' | 'workPhoto', fileKey: string): ExpenseOutput | null {
    const existing = this.findById(_id)
    if (!existing) return null

    const updatedArray = existing[type].filter((f) => f.key !== fileKey)
    if (updatedArray.length === existing[type].length) return null // nothing removed — file not found

    db.prepare(`UPDATE expenses SET ${type} = @value, updatedAt = @updatedAt WHERE _id = @_id`).run({
      _id,
      value: JSON.stringify(updatedArray),
      updatedAt: Date.now()
    })

    return this.findById(_id)
  },

  delete(_id: string): ExpenseOutput | null {
    const existing = this.findById(_id)
    if (!existing) return null
    db.prepare('DELETE FROM expenses WHERE _id = ?').run(_id)
    return existing
  }
}