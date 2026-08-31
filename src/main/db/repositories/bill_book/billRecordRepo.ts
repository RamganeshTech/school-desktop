// src/main/db/repos/billRecordRepo.ts
import { randomUUID } from 'crypto';
import { db } from '../../../config/db'
import type { BillRecordListFilters, BillRecordListItem } from '../../../types/billRecord.types'

export const billRecordRepo = {
  getAllBillRecords(filters: BillRecordListFilters): { records: BillRecordListItem[]; total: number } {
    const { schoolId, academicYear, billBookId, billNumber, page = 1, limit = 10 } = filters

    const where: string[] = ['br.schoolId = @schoolId']
    const params: Record<string, any> = { schoolId }

    if (academicYear) {
      where.push('br.academicYear = @academicYear')
      params.academicYear = academicYear
    }
    if (billBookId) {
      where.push('br.billBookId = @billBookId')
      params.billBookId = billBookId
    }
    if (billNumber) {
      where.push('br.billNumber LIKE @billNumber')
      params.billNumber = `%${billNumber}%`
    }

    const whereClause = `WHERE ${where.join(' AND ')}`

    // const baseFrom = `
    //   FROM bill_records br
    //   LEFT JOIN students s ON s._id = br.studentId
    //   LEFT JOIN bill_books bb ON bb._id = br.billBookId
    //   ${whereClause}
    // `

    const baseFrom = `
      FROM bill_records br
      LEFT JOIN students s ON s._id = br.studentId
      LEFT JOIN bill_books bb ON bb._id = br.billBookId
      LEFT JOIN fee_transactions ft ON ft._id = br.feeReceiptId
      LEFT JOIN classes c ON c._id = s.currentClassId
      LEFT JOIN sections sec ON sec._id = s.currentSectionId
      ${whereClause}
    `

    const total = (
      db.prepare(`SELECT COUNT(*) as count ${baseFrom}`).get(params) as { count: number }
    ).count

    const offset = (page - 1) * limit
    const rows = db
      .prepare(
        `
      SELECT
          br._id,
          br.schoolId,
          br.academicYear,
          br.billBookId,
          bb.bookName,
          br.studentId,
          s.studentName,
        c.name AS className,        
          sec.name AS sectionName,    
          br.feeReceiptId,
          br.billNumber,
          br.createdAt,
          br.updatedAt,
          ft.receiptNo,
          ft.amountPaid,
          ft.paymentMode,
          ft.status
        ${baseFrom}
        ORDER BY br.createdAt DESC
        LIMIT @limit OFFSET @offset
      `
      )
      .all({ ...params, limit, offset })

    const records: BillRecordListItem[] = rows.map((r: any) => ({
      _id: r._id,
      schoolId: r.schoolId,
      academicYear: r.academicYear,
      billBookId: r.billBookId,
      billBook: r.bookName ? { _id: r.billBookId, bookName: r.bookName } : null,
      studentId: r.studentId,
      student: r.studentId
        ? {
            _id: r.studentId,
            studentName: r.studentName,
            className: r.className || null,       /* 🌟 Updated */
            sectionName: r.sectionName || null
          }
        : null,
      feeReceiptId: r.feeReceiptId,
      // feeReceipt: null, // TODO: join fee_transactions once it exists offline
      feeReceipt: r.feeReceiptId ? {
        _id: r.feeReceiptId,
        receiptNo: r.receiptNo,
        amountPaid: r.amountPaid,
        paymentMode: r.paymentMode,
        status: r.status
      } : null,
      billNumber: r.billNumber,
      createdAt: r.createdAt,
      updatedAt: r.updatedAt
    }))

    return { records, total }
  },

    findLastBillRecordForBook(schoolId: string, billBookId: string): { billNumber: string } | null {
    const row = db
      .prepare(
        `SELECT billNumber FROM bill_records WHERE schoolId = ? AND billBookId = ? ORDER BY createdAt DESC LIMIT 1`
      )
      .get(schoolId, billBookId)
    return (row as { billNumber: string } | undefined) ?? null
  },

  createBillRecord(input: {
    schoolId: string
    academicYear: string | null
    billBookId: string
    studentId: string
    feeReceiptId: string
    billNumber: string
  }): void {
    db.prepare(
      `
      INSERT INTO bill_records (
        _id, schoolId, academicYear, billBookId, studentId, feeReceiptId, billNumber, createdAt, updatedAt
      ) VALUES (
        @_id, @schoolId, @academicYear, @billBookId, @studentId, @feeReceiptId, @billNumber, @createdAt, @updatedAt
      )
    `
    ).run({
      _id: randomUUID(),
      schoolId: input.schoolId,
      academicYear: input.academicYear,
      billBookId: input.billBookId,
      studentId: input.studentId,
      feeReceiptId: input.feeReceiptId,
      billNumber: input.billNumber,
      createdAt: Date.now(),
      updatedAt: Date.now()
    })
  }
}