// src/main/services/studentService.ts
import { studentRepo } from '../db/repositories/studentRepo'
import { userRepo } from '../db/repositories/userRepo'
import { fileStorageService, StoredFile } from './fileStorageService'
import { evaluateProfileStatus } from '../utils/evaluateProfileStatus'
import type {
    StudentCreateInput,
    StudentUpdateInput,
    StudentOutput,
    StudentMandatory,
    StudentNonMandatory,
    StudentFilters
} from '../db/repositories/studentRepo'

export interface CreateStudentPayload {
    schoolId: string
    studentName: string
    srId:string
    gender?: string | null
    dob?: string | null
    mobileNumber?: string | null
    newOld?: string | null
    mandatory?: Partial<StudentMandatory>
    nonMandatory?: Partial<StudentNonMandatory>
    imagePath?: string       // local temp file path chosen by user, if any
    imageOriginalName?: string
    imageMimeType?: string
}

function linkStudentToParent(mobileNumber: string | null | undefined, studentId: string): void {
    if (!mobileNumber) return

    const parent = userRepo.findByUserName(mobileNumber) // adjust if you look up by phoneNo instead
    // If your users are matched by phoneNo rather than userName, swap in a findByPhone method.
    if (parent) {
        const currentIds = parent.studentId ?? []
        if (!currentIds.includes(studentId)) {
            userRepo.update(parent._id, { studentId: [...currentIds, studentId] })
        }
    }
}

export const studentService = {
    create(payload: CreateStudentPayload): StudentOutput {
        let studentImage: StoredFile | null = null
        if (payload.imagePath && payload.imageOriginalName && payload.imageMimeType) {
            studentImage = fileStorageService.save(
                payload.imagePath,
                payload.imageOriginalName,
                payload.imageMimeType
            )
        }

        const mandatory: StudentMandatory = {
            ...(payload.mandatory ?? {}),
            gender: payload.gender ?? null,
            dob: payload.dob ?? null,
            mobileNumber: payload.mobileNumber ?? null
        }

        const input: StudentCreateInput = {
            schoolId: payload.schoolId,
            studentName: payload.studentName,
            newOld: payload.newOld ?? null,
            studentImage,
            srId: payload.srId,
            mandatory,
            nonMandatory: payload.nonMandatory ?? {},
            currentClassId: null,
            currentSectionId: null,
            isActive: false
        }

        input.profileStatus = evaluateProfileStatus({
            mandatory: input.mandatory,
            nonMandatory: input.nonMandatory
        })

        const student = studentRepo.create(input)

        linkStudentToParent(mandatory.mobileNumber, student._id)

        return student
    },

    update(
        id: string,
        payload: StudentUpdateInput & { imagePath?: string; imageOriginalName?: string; imageMimeType?: string }
    ): StudentOutput | null {
        const existing = studentRepo.findById(id)
        if (!existing) return null

        let studentImage = payload.studentImage
        if (payload.imagePath && payload.imageOriginalName && payload.imageMimeType) {
            studentImage = fileStorageService.save(
                payload.imagePath,
                payload.imageOriginalName,
                payload.imageMimeType
            )
        }

        const mergedMandatory = { ...existing.mandatory, ...(payload.mandatory ?? {}) }
        const mergedNonMandatory = { ...existing.nonMandatory, ...(payload.nonMandatory ?? {}) }

        const updateInput: StudentUpdateInput = {
            ...payload,
            studentImage,
            mandatory: mergedMandatory,
            nonMandatory: mergedNonMandatory,
            profileStatus: evaluateProfileStatus({
                mandatory: mergedMandatory,
                nonMandatory: mergedNonMandatory
            })
        }

        const updated = studentRepo.update(id, updateInput)
        if (!updated) return null

        linkStudentToParent(updateInput.mandatory?.mobileNumber, id)

        return updated
    },

    uploadDocuments(
        studentId: string,
        files: { path: string; originalName: string; mimeType: string }[]
    ): StoredFile[] | null {
        const existing = studentRepo.findById(studentId)
        if (!existing) return null

        const uploaded = files.map((f) => fileStorageService.save(f.path, f.originalName, f.mimeType))
        const updatedDocuments = [...existing.documents, ...uploaded]

        const updated = studentRepo.update(studentId, { documents: updatedDocuments })
        // return updatedDocuments
        return updated?.documents ?? null

    },

    deleteDocument(studentId: string, documentKey: string): StoredFile[] | null {
        const existing = studentRepo.findById(studentId)
        if (!existing) return null

        fileStorageService.delete(documentKey)
        const updatedDocuments = existing.documents.filter((doc) => doc.key !== documentKey)

        const updated = studentRepo.update(studentId, { documents: updatedDocuments })
        // return updatedDocuments
        return updated?.documents ?? null
    },

    uploadProfileImage(
        studentId: string,
        file: { path: string; originalName: string; mimeType: string }
    ): StudentOutput | null {
        const existing = studentRepo.findById(studentId)
        if (!existing) return null

        // Delete old profile image file if one exists, to avoid orphaned files piling up
        if (existing.studentImage && typeof existing.studentImage.key === 'string') {
            fileStorageService.delete(existing.studentImage.key)
        }

        const uploadedImage = fileStorageService.save(file.path, file.originalName, file.mimeType)

        return studentRepo.update(studentId, { studentImage: uploadedImage })
    },

    removeProfileImage(studentId: string): StudentOutput | null {
        const existing = studentRepo.findById(studentId)
        if (!existing) return null

        if (existing.studentImage && typeof existing.studentImage.key === 'string') {
            fileStorageService.delete(existing.studentImage.key)
        }

        return studentRepo.update(studentId, { studentImage: null })
    },

    getAll(filters: StudentFilters): StudentOutput[] {
        return studentRepo.findAllFiltered(filters)
    },


    delete(id: string): boolean {
        return studentRepo.delete(id)
    },

    getById(id: string): StudentOutput | null {
        return studentRepo.findById(id)
    },

    assignToParent(parentId: string, studentId: string): boolean {
        const parent = userRepo.findById(parentId)
        if (!parent) return false

        const currentIds = parent.studentId ?? []
        if (!currentIds.includes(studentId)) {
            userRepo.update(parentId, { studentId: [...currentIds, studentId] })
        }
        return true
    },

    removeFromParent(parentId: string, studentId: string): boolean {
        const parent = userRepo.findById(parentId)
        if (!parent) return false

        const updatedIds = (parent.studentId ?? []).filter((sid) => sid !== studentId)
        userRepo.update(parentId, { studentId: updatedIds })
        return true
    }



}