// src/main/services/globalSearchService.ts
import { globalSearchRepo } from '../db/repositories/globalSearchRepo'
import type { SearchResult } from '../types/globalSearch.types'

export const globalSearchService = {

  search(schoolId: string, q: string): SearchResult[] {
    const trimmed = (q || '').trim()
    if (trimmed.length < 2) return []
    if (!schoolId) throw new Error('schoolId is required')

    // ---------- Pass 1: direct search ----------
    const studentResults = globalSearchRepo.searchStudents(schoolId, trimmed)
    const feeReceiptDirect = globalSearchRepo.searchFeeReceipts(schoolId, trimmed)
    const billRecordDirect = globalSearchRepo.searchBillRecords(schoolId, trimmed)
    const admissionFormDirect = globalSearchRepo.searchAdmissionForms(schoolId, trimmed)
    const expenseDirect = globalSearchRepo.searchExpenses(schoolId, trimmed)   // 🌟 NEW


    const results: SearchResult[] = [
      ...studentResults,
      ...feeReceiptDirect,
      ...billRecordDirect,
      ...admissionFormDirect,
      ...expenseDirect   // 🌟 NEW

    ]

    const seen = new Set(results.map((r) => `${r.type}:${r._id}`))
    const addUnique = (items: SearchResult[]) => {
      for (const item of items) {
        const key = `${item.type}:${item._id}`
        if (seen.has(key)) continue
        seen.add(key)
        results.push(item)
      }
    }

    // ---------- Pass 2: linked lookups off matched students ----------
    if (studentResults.length > 0) {
      const studentIds = studentResults.map((s) => s._id)

      addUnique(globalSearchRepo.findFeeReceiptsByStudentIds(schoolId, studentIds))
      addUnique(globalSearchRepo.findBillRecordsByStudentIds(schoolId, studentIds))
      addUnique(globalSearchRepo.findAdmissionFormsByStudentIds(schoolId, studentIds))

      // Intermediate hop: student -> student_records -> finance_ledger
      const recordIds = globalSearchRepo.findStudentRecordIdsByStudentIds(schoolId, studentIds)
      addUnique(globalSearchRepo.findFinanceLedgerByStudentRecordIds(schoolId, recordIds))
    }

    // ---------- Pass 2b: linked lookup off matched fee receipts ----------
    if (feeReceiptDirect.length > 0) {
      const feeReceiptIds = feeReceiptDirect.map((r) => r._id)
      addUnique(globalSearchRepo.findFinanceLedgerByFeeReceiptIds(schoolId, feeReceiptIds))
    }

    // ---------- Pass 2c: linked lookup off matched expenses ---------- 🌟 NEW
    if (expenseDirect.length > 0) {
      const expenseIds = expenseDirect.map((e) => e._id)
      addUnique(globalSearchRepo.findFinanceLedgerByExpenseIds(schoolId, expenseIds))
    }

    return results
  }
}