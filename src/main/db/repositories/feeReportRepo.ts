// src/main/db/repositories/feeReportRepo.ts
import { db } from '../../config/db'
import type { FeeReportRow } from '../../types/feeReport.types'

export const feeReportRepo = {

  findForReport(schoolId: string, startAt: number, endAt: number): FeeReportRow[] {
    const rows = db.prepare(
      `
      SELECT
        ft._id              AS transactionId,
        ft.paymentDate      AS paymentDate,
        ft.receiptNo        AS receiptNo,
        ft.billNo           AS billNo,
        ft.paymentMode      AS paymentMode,
        ft.amountPaid       AS amountPaid,
        ft.allocation       AS allocation,
        ft.cashDenominations AS cashDenominations,
        ft.referenceNumber  AS referenceNumber,
        ft.bankName         AS bankName,
        ft.chequeDate       AS chequeDate,
        ft.status           AS status,
        ft.remarks          AS remarks,
        s._id               AS studentId,
        s.studentName       AS studentName,
        sr.className        AS className,
        sr.sectionName      AS sectionName,
        sr.dues             AS dues,
        u._id               AS collectedById,
        u.userName          AS collectedByName,
        u.role              AS collectedByRole
      FROM fee_transactions ft
      JOIN students s ON s._id = ft.studentId
      LEFT JOIN student_records sr ON sr._id = ft.recordId
      LEFT JOIN users u ON u._id = ft.collectedBy
      WHERE ft.schoolId = @schoolId
        AND ft.paymentDate >= @startAt
        AND ft.paymentDate <= @endAt
      ORDER BY ft.paymentDate ASC
      `
    ).all({ schoolId, startAt, endAt }) as FeeReportRow[]

    return rows
  }
}