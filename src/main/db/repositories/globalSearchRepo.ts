// src/main/db/repositories/globalSearchRepo.ts
import { db } from '../../config/db'
import type { SearchResult } from '../../types/globalSearch.types'

const LIMIT_PER_TYPE = 20

export const globalSearchRepo = {

    // ---------- DIRECT SEARCHES ----------

    searchStudents(schoolId: string, query: string): SearchResult[] {
        const rows = db.prepare(
            `SELECT s._id, s.srId, s.studentName, c.name as className, sec.name as sectionName
       FROM students s
       LEFT JOIN classes c ON c._id = s.currentClassId
       LEFT JOIN sections sec ON sec._id = s.currentSectionId
       WHERE s.schoolId = ? AND (s.srId LIKE ? OR s.studentName LIKE ?)
       LIMIT ?`
        ).all(schoolId, `${query}%`, `${query}%`, LIMIT_PER_TYPE) as any[]

        return rows.map((s) => ({
            type: 'student',
            _id: s._id,
            uniqueId: s.srId,
            title: s.studentName,
            subtitle: `SR: ${s.srId}${s.className ? ` · ${s.className}-${s.sectionName ?? ''}` : ''}`,
            path: `/students/profile/${s._id}`
        }))
    },

    searchFeeReceipts(schoolId: string, query: string): SearchResult[] {
        const rows = db.prepare(
            `SELECT ft._id, ft.receiptNo, ft.billNo, ft.studentId, ft.recordId, s.studentName, s.srId
       FROM fee_transactions ft
       LEFT JOIN students s ON s._id = ft.studentId
       WHERE ft.schoolId = ? AND (ft.receiptNo LIKE ? OR ft.billNo LIKE ?)
       LIMIT ?`
        ).all(schoolId, `${query}%`, `${query}%`, LIMIT_PER_TYPE) as any[]

        return rows.map((r) => ({
            type: 'fee_receipt',
            _id: r._id,
            uniqueId: r.receiptNo,
            title: `Receipt ${r.receiptNo}`,
            subtitle: r.studentName ? `${r.studentName} (${r.srId})` : '',
            path: `/student-record/single/${r.studentId}/fee-transaction/${r.recordId}?receiptId=${r._id}`
        }))
    },

    searchBillRecords(schoolId: string, query: string): SearchResult[] {
        const rows = db.prepare(
            `SELECT br._id, br.billNumber, br.billBookId, br.studentId, s.studentName
       FROM bill_records br
       LEFT JOIN students s ON s._id = br.studentId
       WHERE br.schoolId = ? AND br.billNumber LIKE ?
       LIMIT ?`
        ).all(schoolId, `${query}%`, LIMIT_PER_TYPE) as any[]

        return rows.map((b) => ({
            type: 'bill_record',
            _id: b._id,
            uniqueId: b.billNumber,
            title: `Bill ${b.billNumber}`,
            subtitle: b.studentName ?? undefined,
            // path: `/school?type=billrecord&billBookId=${b.billBookId}`
            path: `/school?type=billrecord&billBookId=${b.billBookId}`
        }))
    },

    searchAdmissionForms(schoolId: string, query: string): SearchResult[] {
        const rows = db.prepare(
            `SELECT _id, formNumber, admissionBookId, studentId
       FROM admission_forms
       WHERE schoolId = ? AND formNumber LIKE ?
       LIMIT ?`
        ).all(schoolId, `${query}%`, LIMIT_PER_TYPE) as any[]

        return rows.map((a) => ({
            type: 'admission_form',
            _id: a._id,
            uniqueId: a.formNumber,
            title: `Admission Form ${a.formNumber}`,
            subtitle: a.studentId ? 'Admitted · view student profile' : 'Application pending',
            // path: `/school?type=admissionbook&admissionBookId=${a.admissionBookId}&admissionFormId=${a._id}`
            path: `/admission/single/${a._id}`
        }))
    },

    // ---------- LINKED LOOKUPS (keyed off matched student ids) ----------

    findFeeReceiptsByStudentIds(schoolId: string, studentIds: string[]): SearchResult[] {
        if (studentIds.length === 0) return []
        const placeholders = studentIds.map(() => '?').join(',')
        const rows = db.prepare(
            `SELECT ft._id, ft.receiptNo, ft.studentId, ft.recordId, s.studentName, s.srId
       FROM fee_transactions ft
       LEFT JOIN students s ON s._id = ft.studentId
       WHERE ft.schoolId = ? AND ft.studentId IN (${placeholders})
       LIMIT ?`
        ).all(schoolId, ...studentIds, LIMIT_PER_TYPE) as any[]

        return rows.map((r) => ({
            type: 'fee_receipt',
            _id: r._id,
            uniqueId: r.receiptNo,
            title: `Receipt ${r.receiptNo}`,
            subtitle: r.studentName ? `${r.studentName} (${r.srId})` : '',
            path: `/student-record/single/${r.studentId}/fee-transaction/${r.recordId}?receiptId=${r._id}`
        }))
    },


    findBillRecordsByStudentIds(schoolId: string, studentIds: string[]): SearchResult[] {
        if (studentIds.length === 0) return []
        const placeholders = studentIds.map(() => '?').join(',')
        const rows = db.prepare(
            `SELECT br._id, br.billNumber, br.billBookId, s.studentName
       FROM bill_records br
       LEFT JOIN students s ON s._id = br.studentId
       WHERE br.schoolId = ? AND br.studentId IN (${placeholders})
       LIMIT ?`
        ).all(schoolId, ...studentIds, LIMIT_PER_TYPE) as any[]

        return rows.map((b) => ({
            type: 'bill_record',
            _id: b._id,
            uniqueId: b.billNumber,
            title: `Bill ${b.billNumber}`,
            subtitle: b.studentName ?? undefined,
            path: `/school?type=billrecord&billBookId=${b.billBookId}`
        }))
    },

    findAdmissionFormsByStudentIds(schoolId: string, studentIds: string[]): SearchResult[] {
        if (studentIds.length === 0) return []
        const placeholders = studentIds.map(() => '?').join(',')
        const rows = db.prepare(
            `SELECT _id, formNumber, admissionBookId
       FROM admission_forms
       WHERE schoolId = ? AND studentId IN (${placeholders})
       LIMIT ?`
        ).all(schoolId, ...studentIds, LIMIT_PER_TYPE) as any[]

        return rows.map((a) => ({
            type: 'admission_form',
            _id: a._id,
            uniqueId: a.formNumber,
            title: `Admission Form ${a.formNumber}`,
            subtitle: 'Admitted · view student profile',
            // path: `/school?type=admissionbook&admissionBookId=${a.admissionBookId}&admissionFormId=${a._id}`
            path: `/admission/single/${a._id}`
        }))
    },

    // Intermediate hop: student ids -> their student_records ids for this school
    // (mirrors the online `intermediate` config: Student -> StudentRecord -> Ledger)
    findStudentRecordIdsByStudentIds(schoolId: string, studentIds: string[]): string[] {
        if (studentIds.length === 0) return []
        const placeholders = studentIds.map(() => '?').join(',')
        const rows = db.prepare(
            `SELECT _id FROM student_records WHERE schoolId = ? AND studentId IN (${placeholders})`
        ).all(schoolId, ...studentIds) as { _id: string }[]
        return rows.map((r) => r._id)
    },

    findFinanceLedgerByStudentRecordIds(schoolId: string, recordIds: string[]): SearchResult[] {
        if (recordIds.length === 0) return []
        const placeholders = recordIds.map(() => '?').join(',')
        const rows = db.prepare(
            `SELECT _id, category, amount, transactionType, status
       FROM finance_ledger
       WHERE schoolId = ? AND studentRecordId IN (${placeholders})
       LIMIT ?`
        ).all(schoolId, ...recordIds, LIMIT_PER_TYPE) as any[]

        return rows.map((l) => ({
            type: 'finance_ledger',
            _id: l._id,
            uniqueId: l._id,
            title: `Finance Ledger: ${l.category ?? 'Ledger Entry'}${l.amount ? ` · ₹${l.amount}` : ''}`,
            subtitle: `${l.transactionType ?? ''}${l.status ? ` · ${l.status}` : ''}`,
            // path: `/finance/ledger/${l._id}`
            path: `/finance-ledger?ledgerId=${l._id}`
        }))
    },

    findFinanceLedgerByFeeReceiptIds(schoolId: string, feeReceiptIds: string[]): SearchResult[] {
        if (feeReceiptIds.length === 0) return []
        const placeholders = feeReceiptIds.map(() => '?').join(',')
        const rows = db.prepare(
            `SELECT _id, category, amount, transactionType, status
       FROM finance_ledger
       WHERE schoolId = ? AND feeReceiptId IN (${placeholders})
       LIMIT ?`
        ).all(schoolId, ...feeReceiptIds, LIMIT_PER_TYPE) as any[]

        return rows.map((l) => ({
            type: 'finance_ledger',
            _id: l._id,
            uniqueId: l._id,
            title: `Finance Ledger: ${l.category ?? 'Ledger Entry'}${l.amount ? ` · ₹${l.amount}` : ''}`,
            subtitle: `${l.transactionType ?? ''}${l.status ? ` · ${l.status}` : ''}`,
            // path: `/finance/ledger/${l._id}`
            path: `/finance-ledger?ledgerId=${l._id}`
        }))
    },

    searchExpenses(schoolId: string, query: string): SearchResult[] {
        const rows = db.prepare(
            `SELECT _id, expenseNo, category, amount
     FROM expenses
     WHERE schoolId = ? AND expenseNo LIKE ?
     LIMIT ?`
        ).all(schoolId, `${query}%`, LIMIT_PER_TYPE) as any[]

        return rows.map((e) => ({
            type: 'expense',
            _id: e._id,
            uniqueId: e.expenseNo,
            title: `Expense ${e.expenseNo}`,
            subtitle: e.category ? `${e.category}${e.amount ? ` · ₹${e.amount}` : ''}` : '',
            path: `/expense/single/${e._id}`
        }))
    },

    findFinanceLedgerByExpenseIds(schoolId: string, expenseIds: string[]): SearchResult[] {
        if (expenseIds.length === 0) return []
        const placeholders = expenseIds.map(() => '?').join(',')
        const rows = db.prepare(
            `SELECT _id, category, amount, transactionType, status
     FROM finance_ledger
     WHERE schoolId = ? AND referenceModel = 'expenses' AND referenceId IN (${placeholders})
     LIMIT ?`
        ).all(schoolId, ...expenseIds, LIMIT_PER_TYPE) as any[]

        return rows.map((l) => ({
            type: 'finance_ledger',
            _id: l._id,
            uniqueId: l._id,
            title: `Finance Ledger: ${l.category ?? 'Ledger Entry'}${l.amount ? ` · ₹${l.amount}` : ''}`,
            subtitle: `${l.transactionType ?? ''}${l.status ? ` · ${l.status}` : ''}`,
            path: `/finance-ledger?ledgerId=${l._id}`
        }))
    }
}