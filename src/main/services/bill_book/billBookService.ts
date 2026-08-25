// src/main/services/billBookService.ts
import { db } from '../../config/db'
import { billBookRepo } from '../../db/repositories/bill_book/billBookRepo'
import { schoolRepo } from '../../db/repositories/schoolRepo'
import type {
  CreateBillBookPayload,
  UpdateBillBookPayload,
  EditBillNumberPayload,
  DeleteBillBookPayload
} from '../../types/billbook.types'

export const billBookService = {
  createBillBook(payload: CreateBillBookPayload) {
    const { schoolId, bookName, billNumber, createdBy } = payload

    if (!schoolId || !bookName || !billNumber) {
      throw new Error('School ID, Book Name and billNumber are required.')
    }

    const school = schoolRepo.findById(schoolId)
    if (!school) throw new Error('School not found.')
    const academicYear = school.currentAcademicYear ?? null

    const runInTransaction = db.transaction(() => {
      billBookRepo.deactivateAllBillBooksForSchool(schoolId, academicYear)
      return billBookRepo.createBillBook({
        schoolId,
        academicYear,
        bookName,
        billNumber,
        isActive: true,
        createdBy
      })
    })

    return runInTransaction()
  },

  getAllBillBooks(payload: { schoolId: string }) {
    return billBookRepo.findAllBillBooksBySchool(payload.schoolId)
  },

  updateBillBook(payload: UpdateBillBookPayload) {
    const { id, bookName, isActive } = payload

    const bookToUpdate = billBookRepo.findBillBookById(id)
    if (!bookToUpdate) throw new Error('Bill Book not found.')

    const runInTransaction = db.transaction(() => {
      if (isActive === true && bookToUpdate.isActive === false) {
        // NOTE: whole-school scope (null year), matching the source's
        // updateBillBook activation branch — see flagged inconsistency
        // vs createBillBook's year-scoped deactivation.
        billBookRepo.deactivateAllBillBooksForSchool(bookToUpdate.schoolId, null)
      } else if (isActive === false && bookToUpdate.isActive === true) {
        const otherActiveCount = billBookRepo.countActiveBillBooks(
          bookToUpdate.schoolId,
          bookToUpdate.academicYear,
          id
        )
        if (otherActiveCount === 0) {
          throw new Error(
            'You cannot deactivate the only active Bill Book. Please activate another one first.'
          )
        }
      }

      return billBookRepo.updateBillBookFields(id, { bookName, isActive })
    })

    return runInTransaction()
  },

  editBillNumber(payload: EditBillNumberPayload) {
    const { id, newBillNumber } = payload
    if (!newBillNumber) throw new Error('bill number is required.')

    const updated = billBookRepo.updateBillBookFields(id, { billNumber: newBillNumber })
    if (!updated) throw new Error('Bill Book not found.')
    return updated
  },

  deleteBillBook(payload: DeleteBillBookPayload) {
    const bookToDelete = billBookRepo.findBillBookById(payload.id)
    if (!bookToDelete) throw new Error('Bill Book not found.')

    if (bookToDelete.isActive) {
      throw new Error(
        'Cannot delete an active Bill Book. Please deactivate it or activate another book first.'
      )
    }

    return billBookRepo.deleteBillBookById(payload.id)
  }
}