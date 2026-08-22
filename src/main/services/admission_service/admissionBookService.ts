// src/main/services/admissionBookService.ts

import { AdmissionBookOutput, admissionBookRepo } from "../../db/repositories/admission_repo/admissionBookRepo"
import { schoolRepo } from "../../db/repositories/schoolRepo"

export interface ServiceResult<T> {
    ok: boolean
    message?: string
    data?: T
}

export const admissionBookService = {
    create(
        schoolId: string,
        bookName: string,
        startingFormNumber: string,
        userId: string
    ): ServiceResult<AdmissionBookOutput> {

        console.log('=== admissionBookService.create called with ===')
        console.log('schoolId:', schoolId)
        console.log('bookName:', bookName)
        console.log('startingFormNumber:', startingFormNumber)
        console.log('userId:', userId)


        if (!schoolId || !bookName?.trim() || !startingFormNumber?.trim()) {
            return { ok: false, message: 'School ID, Book Name, and Starting Form Number are required.' }
        }

        const school = schoolRepo.findById(schoolId)
        if (!school) {
            return { ok: false, message: 'School not found.' }
        }

        if (!school.currentAcademicYear) {
            return { ok: false, message: 'Current academic year is not set for this school.' }
        }

        try {
            const newBook = admissionBookRepo.create({
                schoolId,
                academicYear: school.currentAcademicYear,
                bookName: bookName.trim(),
                startingFormNumber: startingFormNumber.trim(),
                createdBy: userId,
                isActive: true
            })

            return {
                ok: true,
                data: newBook,
                message: 'New Admission Book created and activated successfully.'
            }
        } catch (error: any) {
            return { ok: false, message: error.message || 'Failed to create Admission Book.' }
        }
    },

    getAllBySchool(schoolId: string): ServiceResult<AdmissionBookOutput[]> {
        if (!schoolId) {
            return { ok: false, message: 'School ID is required.' }
        }

        const books = admissionBookRepo.getAllBySchool(schoolId)
        return { ok: true, data: books }
    },

    update(id: string, bookName?: string, isActive?: boolean): ServiceResult<AdmissionBookOutput> {
        const existing = admissionBookRepo.findById(id)
        if (!existing) {
            return { ok: false, message: 'Admission Book not found.' }
        }

        // Guardrail: Cannot deactivate the only active book without creating/activating another
        if (isActive === false && existing.isActive) {
            const otherActiveCount = admissionBookRepo.countOtherActiveBooks(
                existing.schoolId,
                existing.academicYear,
                id
            )

            if (otherActiveCount === 0) {
                return {
                    ok: false,
                    message: 'You cannot deactivate the only active Admission Book. Please activate another one first.'
                }
            }
        }

        const updated = admissionBookRepo.update(id, {
            bookName: bookName?.trim(),
            isActive
        })

        if (!updated) {
            return { ok: false, message: 'Failed to update Admission Book.' }
        }

        return {
            ok: true,
            data: updated,
            message: 'Admission Book updated successfully.'
        }
    },

    editFormNumber(id: string, newFormNumber: string): ServiceResult<AdmissionBookOutput> {
        if (!newFormNumber || !newFormNumber.trim()) {
            return { ok: false, message: 'A valid form number is required.' }
        }

        const updated = admissionBookRepo.updateFormNumber(id, newFormNumber.trim())
        if (!updated) {
            return { ok: false, message: 'Admission Book not found.' }
        }

        return {
            ok: true,
            data: updated,
            message: `Form number sequence successfully updated to ${newFormNumber.trim()}. The next admission will use this number.`
        }
    },

    delete(id: string): ServiceResult<null> {
        const existing = admissionBookRepo.findById(id)
        if (!existing) {
            return { ok: false, message: 'Admission Book not found.' }
        }

        // Guardrail: Never allow deletion of an active sequence
        if (existing.isActive) {
            return {
                ok: false,
                message: 'Cannot delete an active Admission Book. Please deactivate it or activate another book first.'
            }
        }

        const deleted = admissionBookRepo.delete(id)
        if (!deleted) {
            return { ok: false, message: 'Failed to delete Admission Book.' }
        }

        return { ok: true, message: 'Admission Book deleted successfully.' }
    }
}