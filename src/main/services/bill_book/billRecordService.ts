// src/main/services/billRecordService.ts

import { billRecordRepo } from "../../db/repositories/bill_book/billRecordRepo"
import { GetBillRecordsPayload } from "../../types/billRecord.types"

export const billRecordService = {
  getBillRecords(payload: GetBillRecordsPayload) {
    if (!payload.schoolId) {
      throw new Error('School ID is required to fetch bill records.')
    }

    const page = Math.max(1, payload.page ?? 1)
    const limit = Math.max(1, payload.limit ?? 10)

    const { records, total } = billRecordRepo.getAllBillRecords({
      schoolId: payload.schoolId,
      academicYear: payload.academicYear,
      billBookId: payload.billBookId,
      billNumber: payload.billNumber,
      page,
      limit
    })

    const totalPages = Math.ceil(total / limit)

    return {
      records,
      pagination: {
        totalRecords: total,
        totalPages,
        currentPage: page,
        limit,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1
      }
    }
  }
}