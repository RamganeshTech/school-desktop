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


import ExcelJS from 'exceljs'
import fs from 'fs'
import { ImportRowError, ImportSummary } from '../types/studentImport.types'
import { MANDATORY_KEYS, NON_MANDATORY_KEYS, STUDENT_HEADER_MAP } from '../utils/studentImportMap'
// import type { StudentCreateInput, StudentMandatory, StudentNonMandatory } from '../db/repositories/studentRepo'



export interface CreateStudentPayload {
    schoolId: string
    studentName: string
    srId: string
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


//  import helper 

import https from 'https'
import http from 'http'
import os from 'os'
import path from 'path'

// Downloads a remote image (e.g. an S3 URL from a web-export sheet) to a temp
// file, with a hard timeout, so an offline machine or a dead URL never hangs
// or crashes the import — it just resolves to null and the row proceeds
// without an image.
async function tryDownloadRemoteImage(
    url: string,
    timeoutMs = 6000
): Promise<{ path: string; originalName: string; mimeType: string } | null> {
    if (!/^https?:\/\//i.test(url)) return null

    return new Promise((resolve) => {
        const client = url.startsWith('https') ? https : http
        const req = client.get(url, { timeout: timeoutMs }, (res) => {
            if (!res.statusCode || res.statusCode >= 400) {
                res.resume() // drain
                return resolve(null)
            }

            const mimeType = res.headers['content-type'] || 'application/octet-stream'
            const originalName = path.basename(new URL(url).pathname) || `imported-${Date.now()}.jpg`
            const tempPath = path.join(os.tmpdir(), `dg-import-${Date.now()}-${Math.random().toString(36).slice(2)}`)

            const chunks: Buffer[] = []
            res.on('data', (chunk) => chunks.push(chunk))
            res.on('end', () => {
                try {
                    fs.writeFileSync(tempPath, Buffer.concat(chunks))
                    resolve({ path: tempPath, originalName, mimeType })
                } catch {
                    resolve(null)
                }
            })
            res.on('error', () => resolve(null))
        })

        req.on('timeout', () => {
            req.destroy()
            resolve(null)
        })
        req.on('error', () => resolve(null)) // covers offline / DNS failure / connection refused
    })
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
        // payload: StudentUpdateInput & { imagePath?: string; imageOriginalName?: string; imageMimeType?: string }
        payload: StudentUpdateInput & { imageBuffer?: Uint8Array; imageOriginalName?: string; imageMimeType?: string }

    ): StudentOutput | null {
        const existing = studentRepo.findById(id)
        if (!existing) return null

        let studentImage = payload.studentImage
        if (payload.imageBuffer && payload.imageOriginalName && payload.imageMimeType) {
            // Delete old image first, same cleanup pattern as uploadProfileImage
            if (existing.studentImage?.key) {
                fileStorageService.delete(existing.studentImage.key)
            }
            studentImage = fileStorageService.save(
                '',
                payload.imageOriginalName,
                payload.imageMimeType,
                Buffer.from(payload.imageBuffer)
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

    // uploadDocuments(
    //     studentId: string,
    //     files: { path: string; originalName: string; mimeType: string }[]
    // ): StoredFile[] | null {
    //     const existing = studentRepo.findById(studentId)
    //     if (!existing) return null

    //     console.log("file paylod data", files)
    //     const uploaded = files.map((f) => fileStorageService.save(f.path, f.originalName, f.mimeType))
    //     const updatedDocuments = [...(existing.documents || []), ...uploaded]
    //     // const updatedDocuments = [...existing.documents, ...uploaded]

    //     const updated = studentRepo.update(studentId, { documents: updatedDocuments })
    //     // return updatedDocuments
    //     return updated?.documents ?? null

    // },


    uploadDocuments(
        studentId: string,
        files: { path: string; originalName: string; mimeType: string; fileBuffer?: Uint8Array }[]
    ): any | null {
        const existing = studentRepo.findById(studentId)
        if (!existing) return null

        // 🌟 Fix: Pass f.fileBuffer || f.path so it uses the buffer data
        // const uploaded = files.map((f) => 
        //     fileStorageService.save(f.fileBuffer || f.path, f.originalName, f.mimeType)
        // )

        const uploaded = files.map((f) =>
            // 🌟 Pass the arguments in the exact order your service expects:
            // string path, originalName, mimeType, and then the Buffer as the 4th argument
            fileStorageService.save(f.path || '', f.originalName, f.mimeType, f.fileBuffer)
        )

        const updatedDocuments = [...(existing.documents || []), ...uploaded]

        const updated = studentRepo.update(studentId, { documents: updatedDocuments })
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
        file: { fileBuffer: Uint8Array; originalName: string; mimeType: string }
    ): StudentOutput | null {
        const existing = studentRepo.findById(studentId)
        if (!existing) return null

        // Delete old profile image file if one exists, to avoid orphaned files piling up
        if (existing.studentImage && typeof existing.studentImage.key === 'string') {
            fileStorageService.delete(existing.studentImage.key)
        }

        // const uploadedImage = fileStorageService.save("", file.originalName, file.mimeType)
        const uploadedImage = fileStorageService.save(
            '',
            file.originalName,
            file.mimeType,
            Buffer.from(file.fileBuffer)
        )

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

    async importStudentsFromFile(schoolId: string, filePath: string): Promise<ImportSummary> {
        if (!schoolId) throw new Error('schoolId is required.')
        if (!fs.existsSync(filePath)) throw new Error('File not found at the given path.')

        const workbook = new ExcelJS.Workbook()
        await workbook.xlsx.readFile(filePath)
        const sheet = workbook.worksheets[0]
        if (!sheet) throw new Error('No worksheet found in the uploaded file.')

        const headerRow = sheet.getRow(1)
        const colIndexToKey: Record<number, string> = {}
        headerRow.eachCell((cell, colNumber) => {
            const headerText = String(cell.value ?? '').trim().toLowerCase()
            const matchedKey = Object.entries(STUDENT_HEADER_MAP).find(
                ([, header]) => header.toLowerCase() === headerText
            )?.[0]
            if (matchedKey) colIndexToKey[colNumber] = matchedKey
        })

        if (Object.keys(colIndexToKey).length === 0) {
            throw new Error('No recognizable columns found. Please use the exported template headers.')
        }

        const classes = studentRepo.findClassesBySchool(schoolId)
        const sections = studentRepo.findSectionsBySchool(schoolId)
        const classByName = new Map(classes.map((c) => [c.name.trim().toLowerCase(), c._id]))
        const sectionByClassAndName = new Map(
            sections.map((s) => [`${s.classId}::${s.name.trim().toLowerCase()}`, s._id])
        )

        const errors: ImportRowError[] = []
        const unassigned: { row: number; studentName: string }[] = []

        const toInsert: StudentCreateInput[] = []
        const srIdsSeenInFile = new Set<string>()
        let totalRows = 0

        for (let rowNumber = 2; rowNumber <= sheet.rowCount; rowNumber++) {
            const row = sheet.getRow(rowNumber)
            if (row.actualCellCount === 0 || !row.getCell(1).value) continue
            totalRows++

            const raw: Record<string, any> = {}
            row.eachCell((cell, colNumber) => {
                const key = colIndexToKey[colNumber]
                if (key) raw[key] = cell.value
            })

            const studentName = String(raw.studentName ?? '').trim()
            if (!studentName) {
                errors.push({ row: rowNumber, reason: 'studentName is required' })
                continue
            }

            const classWasGiven = Boolean(raw.currentClassId || raw.currentClassName)

            let classId: string | null = null
            if (raw.currentClassId && studentRepo.classExists(schoolId, String(raw.currentClassId))) {
                classId = String(raw.currentClassId)
            } else if (raw.currentClassName) {
                classId = classByName.get(String(raw.currentClassName).trim().toLowerCase()) || null
            }
            if (classWasGiven && !classId) {
                errors.push({ row: rowNumber, studentName, reason: `Class "${raw.currentClassName || raw.currentClassId || ''}" not found` })
                continue
            }

            const sectionWasGiven = Boolean(raw.currentSectionId || raw.currentSectionName)

            let sectionId: string | null = null
            if (classId) {

                if (raw.currentSectionId && studentRepo.sectionExists(classId, String(raw.currentSectionId))) {
                    sectionId = String(raw.currentSectionId)
                } else if (raw.currentSectionName) {
                    sectionId = sectionByClassAndName.get(`${classId}::${String(raw.currentSectionName).trim().toLowerCase()}`) || null
                }
                if (sectionWasGiven && !sectionId) {
                    errors.push({ row: rowNumber, studentName, reason: `Section "${raw.currentSectionName || raw.currentSectionId || ''}" not found in the resolved class` })
                    continue
                }
            }


            const srId = raw.srId ? String(raw.srId).trim() : null
            if (srId) {
                if (srIdsSeenInFile.has(srId)) {
                    errors.push({ row: rowNumber, studentName, reason: `srId "${srId}" is duplicated within this file` })
                    continue
                }
                if (studentRepo.srIdExists(schoolId, srId)) {
                    errors.push({ row: rowNumber, studentName, reason: `srId "${srId}" already exists for this school` })
                    continue
                }
                srIdsSeenInFile.add(srId)
            }

            if (!classId || !sectionId) {
                unassigned.push({ row: rowNumber, studentName })
            }


            const mandatory: StudentMandatory = {}
            const nonMandatory: StudentNonMandatory = {}
            for (const [key, value] of Object.entries(raw)) {
                if (value === undefined || value === null || value === '') continue
                if (MANDATORY_KEYS.has(key)) (mandatory as any)[key] = value
                else if (NON_MANDATORY_KEYS.has(key)) (nonMandatory as any)[key] = value
            }

            const isActiveRaw = String(raw.isActive ?? '').trim().toLowerCase()

            let studentImage: null | StoredFile = null
            if (raw.studentImage) {
                const downloaded = await tryDownloadRemoteImage(String(raw.studentImage))
                if (downloaded) {
                    try {
                        studentImage = fileStorageService.save(
                            downloaded.path,
                            downloaded.originalName,
                            downloaded.mimeType
                        )
                    } catch {
                        studentImage = null // save failed for some local reason — still don't fail the row
                    } finally {
                        fs.unlink(downloaded.path, () => { }) // cleanup temp file, ignore errors
                    }
                }
                // downloaded === null (offline / bad URL / timeout) → studentImage stays null, row proceeds
            }


            toInsert.push({
                schoolId,
                srId: srId ?? undefined,
                newOld: raw.newOld ? String(raw.newOld) : null,
                studentName,
                studentImage,   // <-- add this line to the existing object
                currentClassId: classId,
                currentSectionId: sectionId,
                isActive: isActiveRaw === 'true' || isActiveRaw === '1',
                profileStatus: raw.profileStatus ? String(raw.profileStatus) : 'created',
                mandatory,
                nonMandatory
            })
        }

        const insertedCount = toInsert.length > 0 ? studentRepo.insertStudentsBatch(toInsert) : 0


        // console.log(`[importStudentsFromFile] totalRows=${totalRows} inserted=${insertedCount} skipped=${errors.length}`)
        // console.log('[importStudentsFromFile] known classes:', Array.from(classByName.keys()))
        // console.log('[importStudentsFromFile] known sections:', Array.from(sectionByClassAndName.keys()))
        // console.log('[importStudentsFromFile] errors:', JSON.stringify(errors, null, 2))


        return { totalRows, insertedCount, skippedCount: errors.length, errors }
    },


    delete(id: string): boolean {
        return studentRepo.delete(id)
    },


    deleteAll(schoolId: string): number {
        return studentRepo.deleteAll(schoolId)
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