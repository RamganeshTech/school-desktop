// src/main/services/admissionFormService.ts
import { db } from '../../config/db'
import { admissionBookRepo } from '../../db/repositories/admission_repo/admissionBookRepo'
import { AdmissionFormOutput, AdmissionFormFilter,
AdmissionFormStatus,
AdmissionDropdownItem, 
admissionFormRepo} from '../../db/repositories/admission_repo/admissionFormRepo'
import { schoolRepo,  } from '../../db/repositories/schoolRepo'

export interface ServiceResult<T> {
  ok: boolean
  message?: string
  data?: T
}

export interface PaginatedAdmissionForms {
  forms: AdmissionFormOutput[]
  totalForms: number
  currentPage: number
  totalPages: number
  hasNextPage: boolean
}

/**
 * Takes an alphanumeric string (e.g., "ADM-2026-001" or "abc99")
 * and increments the numeric portion at the very end.
 */
export function getNextAlphanumericSequence(currentSequence: string): string {
  const trimmedSeq = currentSequence.trim()
  const match = trimmedSeq.match(/(.*?)(\d+)$/)

  if (!match) {
    return `${trimmedSeq}1`
  }

  const prefix = match[1]
  const numStr = String(match[2])
  const nextNum = parseInt(numStr, 10) + 1
  const paddedNum = String(nextNum).padStart(numStr.length, '0')

  return `${prefix}${paddedNum}`
}

export const admissionFormService = {
  generateAdmissionLink(schoolId: string): ServiceResult<{ _id: string; formNumber: string; path: string }> {
    if (!schoolId) {
      return { ok: false, message: 'School ID is required.' }
    }

    const school = schoolRepo.findById(schoolId)
    if (!school) {
      return { ok: false, message: 'School not found.' }
    }

    const academicYear = school.currentAcademicYear
    if (!academicYear) {
      return { ok: false, message: 'Current academic year is not configured for this school.' }
    }

    const activeBook = admissionBookRepo.getActiveBook(schoolId, academicYear)
    if (!activeBook) {
      return {
        ok: false,
        message: 'Admissions are currently closed. Please activate an Admission Book first.'
      }
    }

    // Sequence Determination
    const lastForm = admissionFormRepo.findLastForm(schoolId, activeBook._id, academicYear)
    let assignedFormNo: string

    if (lastForm) {
      assignedFormNo = getNextAlphanumericSequence(lastForm.formNumber)
    } else {
      assignedFormNo = activeBook.formNumber
    }

    try {
      const newForm = admissionFormRepo.create({
        schoolId,
        academicYear,
        formNumber: assignedFormNo,
        admissionBookId: activeBook._id,
        isSubmitted: false,
        status: 'Pending'
      })

      return {
        ok: true,
        message: 'Form generated successfully.',
        data: {
          _id: newForm._id,
          formNumber: newForm.formNumber,
          path: `/public/apply/admission-form/single/${newForm._id}`
        }
      }
    } catch (error: any) {
      return {
        ok: false,
        message: error.message?.includes('UNIQUE constraint')
          ? 'Sequence collision. Please try generating again.'
          : error.message || 'Failed to generate admission link.'
      }
    }
  },

  submitPublicAdmissionForm(
    id: string,
    formData: {
      studentName?: string
      mobileNumber?: string
      dob?: string
      age?: number
      gender?: string
      motherTongue?: string
      religion?: string
      community?: string
      emisNumber?: string
      currentAddress?: string
      permanentAddress?: string
      fatherName?: string
      fatherEducation?: string
      fatherOccupation?: string
      motherName?: string
      motherEducation?: string
      motherOccupation?: string
      examinationPassed?: string
      admissionSoughtFor?: string
    }
  ): ServiceResult<{ _id: string; formNumber: string; studentName: string | null }> {
    const existing = admissionFormRepo.findById(id)
    if (!existing) {
      return { ok: false, message: 'Invalid or expired admission link.' }
    }

    if (existing.isSubmitted) {
      return { ok: false, message: 'This application has already been submitted.' }
    }

    const updated = admissionFormRepo.update(id, {
      ...formData,
      isSubmitted: true,
      submittedAt: new Date().toISOString()
    })

    if (!updated) {
      return { ok: false, message: 'Failed to submit application.' }
    }

    return {
      ok: true,
      message: 'Admission form submitted successfully.',
      data: {
        _id: updated._id,
        formNumber: updated.formNumber,
        studentName: updated.studentName
      }
    }
  },

  getAllAdmissionForms(filter: AdmissionFormFilter): ServiceResult<PaginatedAdmissionForms> {
    if (!filter.schoolId) {
      return { ok: false, message: 'School ID is required.' }
    }

    const page = filter.page && filter.page > 0 ? filter.page : 1
    const limit = filter.limit && filter.limit > 0 ? filter.limit : 10

    const { forms, totalForms } = admissionFormRepo.getAllFiltered(filter)
    const skip = (page - 1) * limit

    return {
      ok: true,
      data: {
        forms,
        totalForms,
        currentPage: page,
        totalPages: Math.ceil(totalForms / limit),
        hasNextPage: skip + forms.length < totalForms
      }
    }
  },

  getAdmissionFormsForDropdown(
    schoolId: string,
    academicYear?: string,
    search?: string
  ): ServiceResult<AdmissionDropdownItem[]> {
    if (!schoolId) {
      return { ok: false, message: 'School ID is required.' }
    }

    const list = admissionFormRepo.getDropdownForms(schoolId, academicYear, search)
    return { ok: true, data: list, message: 'Fetched admission forms for dropdowns.' }
  },

  getSingleAdmissionForm(id?: string, studentId?: string): ServiceResult<AdmissionFormOutput> {
    let form: AdmissionFormOutput | null = null

    if (id && id !== 'undefined' && id !== 'null') {
      form = admissionFormRepo.findById(id)
    } else if (studentId && studentId !== 'undefined' && studentId !== 'null') {
      form = admissionFormRepo.findByStudentId(studentId)
    } else {
      return { ok: false, message: 'Provide either form ID or Student ID.' }
    }

    if (!form) {
      return { ok: false, message: 'Admission form not found.' }
    }

    return { ok: true, data: form }
  },

  updateAdmissionFormDetails(
    identifier: { id?: string; studentId?: string },
    updates: Partial<AdmissionFormOutput>
  ): ServiceResult<AdmissionFormOutput> {
    let form: AdmissionFormOutput | null = null

    if (identifier.id && identifier.id !== 'undefined' && identifier.id !== 'null') {
      form = admissionFormRepo.findById(identifier.id)
    } else if (identifier.studentId && identifier.studentId !== 'undefined' && identifier.studentId !== 'null') {
      form = admissionFormRepo.findByStudentId(identifier.studentId)
    } else {
      return { ok: false, message: 'Provide either form ID or Student ID.' }
    }

    if (!form) {
      return { ok: false, message: 'Admission form not found.' }
    }

    const updated = admissionFormRepo.update(form._id, updates)
    if (!updated) {
      return { ok: false, message: 'Failed to update admission details.' }
    }

    return { ok: true, data: updated, message: 'Admission details updated successfully.' }
  },

  updateAdmissionFormStatus(
    identifier: { id?: string; studentId?: string },
    status: AdmissionFormStatus
  ): ServiceResult<AdmissionFormOutput> {
    const validStatuses: AdmissionFormStatus[] = ['Pending', 'Approved', 'Rejected']
    if (!validStatuses.includes(status)) {
      return { ok: false, message: "Invalid status. Must be 'Pending', 'Approved', or 'Rejected'." }
    }

    let form: AdmissionFormOutput | null = null
    if (identifier.id && identifier.id !== 'undefined' && identifier.id !== 'null') {
      form = admissionFormRepo.findById(identifier.id)
    } else if (identifier.studentId && identifier.studentId !== 'undefined' && identifier.studentId !== 'null') {
      form = admissionFormRepo.findByStudentId(identifier.studentId)
    } else {
      return { ok: false, message: 'Provide either form ID or Student ID.' }
    }

    if (!form) {
      return { ok: false, message: 'Admission form not found.' }
    }

    const updated = admissionFormRepo.updateStatus(form._id, status)
    if (!updated) {
      return { ok: false, message: 'Failed to update the admission form status.' }
    }

    return {
      ok: true,
      data: updated,
      message: `Admission Form ${updated.formNumber} marked as ${status}.`
    }
  },

  linkStudentToAdmissionForm(formId: string, studentId: string): ServiceResult<AdmissionFormOutput> {
    if (!formId || !studentId) {
      return { ok: false, message: 'Form ID and Student ID are required.' }
    }

    const form = admissionFormRepo.findById(formId)
    if (!form) {
      return { ok: false, message: 'Admission form not found.' }
    }

    const linkTransaction = db.transaction(() => {
      // 1. Link to admission form
      admissionFormRepo.linkStudent(formId, studentId)

      // 2. Map existing form details onto the student record if student table exists
      db.prepare(
        `UPDATE students SET
          admissionRefId = COALESCE(admissionRefId, ?),
          name = COALESCE(studentName, ?),
          gender = COALESCE(gender, ?),
          dob = COALESCE(dob, ?),
          mobileNumber = COALESCE(mobileNumber, ?),
          fatherName = COALESCE(fatherName, ?),
          motherName = COALESCE(motherName, ?),
          currentAddress = COALESCE(currentAddress, ?),
          motherTongue = COALESCE(motherTongue, ?),
          community = COALESCE(community, ?),
          updatedAt = ?
         WHERE _id = ?`
      ).run(
        formId,
        form.studentName,
        form.gender,
        form.dob,
        form.mobileNumber,
        form.fatherName,
        form.motherName,
        form.currentAddress,
        form.motherTongue,
        form.community,
        new Date().toISOString(),
        studentId
      )
    })

    try {
      linkTransaction()
      const updatedForm = admissionFormRepo.findById(formId)
      return {
        ok: true,
        data: updatedForm as AdmissionFormOutput,
        message: 'Student successfully linked to this admission application.'
      }
    } catch (error: any) {
      return { ok: false, message: error.message || 'Failed to link student to the admission form.' }
    }
  },

  delete(id: string): ServiceResult<null> {
    const existing = admissionFormRepo.findById(id)
    if (!existing) {
      return { ok: false, message: 'Admission form not found.' }
    }

    const deleted = admissionFormRepo.delete(id)
    if (!deleted) {
      return { ok: false, message: 'Failed to delete the admission form.' }
    }

    return {
      ok: true,
      message: `Admission Form ${existing.formNumber} deleted successfully.`
    }
  }
}