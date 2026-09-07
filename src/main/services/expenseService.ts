// src/main/services/expenseService.ts
import { expenseRepo } from '../db/repositories/expenseRepo'
import { schoolRepo } from '../db/repositories/schoolRepo'
import { financeLedgerService } from './financeLedgerService'
import { fileStorageService, StoredFile } from './fileStorageService'
import type {
  ExpenseCreateInput,
  ExpenseUpdateInput,
  ExpenseOutput,
  ExpenseFilters,
  ExpenseFileInput,
} from '../types/expense.types'

function buildStoredFile(file: ExpenseFileInput): StoredFile {
  return fileStorageService.save(file.path || '', file.originalName, file.mimeType, file.fileBuffer)
}

export const expenseService = {

  create(payload: ExpenseCreateInput, files: ExpenseFileInput[], userRole: string | null): ExpenseOutput {
    if (!payload.amount || !payload.schoolId || !payload.category || !payload.paymentMode) {
      throw new Error('amount, schoolId, category, paymentMode is required')
    }

    const billFiles = files.filter((f) => f.target === 'bill')
    const workFiles = files.filter((f) => f.target === 'workPhoto')

    // RULE: if NOT correspondent, bill is mandatory
    if (userRole !== 'correspondent' && billFiles.length === 0) {
      throw new Error('Bill/Invoice upload is MANDATORY for this user role.')
    }

    if (payload.paymentMode === 'cheque' || payload.paymentMode === 'bank_transfer') {
      if (!payload.chequeNumber || !payload.bankName) {
        throw new Error('Cheque Number and Bank Name are required for Cheque payments.')
      }
    }

    let academicYear = payload.academicYear
    if (!academicYear) {
      const school = schoolRepo.findById(payload.schoolId)
      academicYear = school?.currentAcademicYear ?? null
      if (!academicYear) {
        throw new Error('Current Academic year is not set for the school, either set in school department or provide the academic year')
      }
    }

    const uploadedBills = billFiles.map(buildStoredFile)
    const uploadedWorkPhotos = workFiles.map(buildStoredFile)

    const expense = expenseRepo.create(
      { ...payload, academicYear },
      uploadedBills,
      uploadedWorkPhotos
    )

    // Finance ledger — expense = DEBIT
    const ledgerEntry = financeLedgerService.createLedgerEntry({
      schoolId: payload.schoolId,
      academicYear,
      transactionType: 'DEBIT',
      amount: Number(payload.amount),
      date: expense.date,
      referenceModel: 'expenses',
      referenceId: expense._id,
      category: payload.category,
      section: 'expense',
      paymentMode: payload.paymentMode,
      description: payload.remarks || `Expense for ${payload.category}`,
      createdBy: payload.recordedBy
    })

    if (!ledgerEntry) {
      throw new Error('Failed to update Finance Ledger.')
    }

    return expense
  },

  getById(id: string): ExpenseOutput {
    const expense = expenseRepo.findById(id)
    if (!expense) throw new Error('Expense not found')
    return expense
  },

  getAll(filters: ExpenseFilters) {
    if (!filters.schoolId) throw new Error('schoolId is required')
    const page = filters.page ?? 1
    const limit = filters.limit ?? 10

    const { data, total } = expenseRepo.findAll(filters)

    return {
      data,
      pagination: {
        total,
        currentPage: page,
        totalPages: Math.ceil(total / limit),
        limit
      }
    }
  },

  update(
    id: string,
    payload: ExpenseUpdateInput & { schoolId: string },
    files: ExpenseFileInput[],
    userRole: string | null,
    updatedBy: string | null
  ): ExpenseOutput {
    if (!payload.schoolId) throw new Error('schoolId is required')
    if (userRole !== 'correspondent') {
      throw new Error('Access Denied. Only Correspondent can update expenses.')
    }

    const existing = expenseRepo.findById(id)
    if (!existing) throw new Error('Expense not found')

    const modeToCheck = payload.paymentMode || existing.paymentMode
    if (modeToCheck === 'cheque' || modeToCheck === 'bank_transfer') {
      const cNum = payload.chequeNumber || existing.chequeDetails.chequeNumber
      const bName = payload.bankName || existing.chequeDetails.bankName
      if (!cNum || !bName) {
        throw new Error('Cheque Number and Bank Name are required for Cheque payments.')
      }
    }

    let academicYear = payload.academicYear
    if (!academicYear) {
      const school = schoolRepo.findById(payload.schoolId)
      academicYear = school?.currentAcademicYear ?? existing.academicYear ?? undefined
      if (!academicYear) {
        throw new Error('Current Academic year is not set for the school, either set in school department or provide the academic year')
      }
    }

    const billFiles = files.filter((f) => f.target === 'bill').map(buildStoredFile)
    const workFiles = files.filter((f) => f.target === 'workPhoto').map(buildStoredFile)

    const updated = expenseRepo.update(id, { ...payload, academicYear }, billFiles, workFiles)
    if (!updated) throw new Error('Expense not found')

    // Ledger: record another DEBIT entry reflecting the update (mirrors online's
    // "cancel old -> create new" comment, though online's actual code just
    // creates a fresh entry too, not a true cancel — matching that behavior exactly)
    financeLedgerService.createLedgerEntry({
      schoolId: payload.schoolId,
      academicYear,
      transactionType: 'DEBIT',
      amount: Number(updated.amount),
      date: Date.now(),
      referenceModel: 'expenses',
      referenceId: updated._id,
      category: updated.category ?? '',
      section: 'expense',
      paymentMode: updated.paymentMode ?? '',
      description: updated.remarks || 'Updated Expense Entry',
      createdBy: updatedBy
    })

    return updated
  },

  updateStatus(id: string, status: 'pending' | 'verified'): ExpenseOutput {
    if (!['pending', 'verified'].includes(status)) {
      throw new Error(`Invalid status. Allowed values are: pending, verified`)
    }
    const updated = expenseRepo.updateStatus(id, status)
    if (!updated) throw new Error('Expense not found')
    return updated
  },

  deleteProof(expenseId: string, fileKey: string, type: 'bill' | 'workPhoto'): ExpenseOutput {
    if (!expenseId || !fileKey || !type) {
      throw new Error("expenseId, fileKey, and type ('bill' or 'workPhoto') are required.")
    }
    if (!['bill', 'workPhoto'].includes(type)) {
      throw new Error("Type must be 'bill' or 'workPhoto'")
    }

    const expense = expenseRepo.findById(expenseId)
    if (!expense) throw new Error('Expense not found')

    const targetFile = expense[type].find((f) => f.key === fileKey)
    if (!targetFile) throw new Error('File not found in this expense.')

    fileStorageService.delete(fileKey)

    const updated = expenseRepo.removeProofFile(expenseId, type, fileKey)
    return updated as ExpenseOutput
  },

  delete(id: string): ExpenseOutput {
    const deleted = expenseRepo.delete(id)
    if (!deleted) throw new Error('Expense not found')
    return deleted
  }
}