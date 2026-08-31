// src/main/services/schoolService.ts
import { schoolRepo } from '../db/repositories/schoolRepo'
import { fileStorageService } from './fileStorageService'
import type { AcademicTermDate, SchoolInput, SchoolOutput } from '../db/repositories/schoolRepo'
import crypto from 'crypto'

function isValidEmail(email: string): boolean {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

function isValidPhone(phone: string): boolean {
    return /^[0-9]{10}$/.test(phone)
}

export interface ServiceResult<T> {
    ok: boolean
    message?: string
    data?: T
}

const SOCIAL_PLATFORMS = ['instagram', 'facebook', 'linkedin', 'youtube'] as const
type SocialPlatform = (typeof SOCIAL_PLATFORMS)[number]

export const schoolService = {
    create(input: SchoolInput): ServiceResult<SchoolOutput> {
        const name = input.name?.trim()
        const email = input.email?.trim()
        const phoneNo = input.phoneNo?.trim()

        if (!name) {
            return { ok: false, message: 'School Name is required.' }
        }
        if (!input.currentAcademicYear?.trim()) {
            return { ok: false, message: 'Current academic year is required.' }
        }
        if (email && !isValidEmail(email)) {
            return { ok: false, message: 'Invalid email format' }
        }
        if (phoneNo && !isValidPhone(phoneNo)) {
            return { ok: false, message: 'Invalid phone number format' }
        }

        const school = schoolRepo.create({
            ...input,
            name,
            email,
            phoneNo,
            address: input.address?.trim(),
            currentAcademicYear: input.currentAcademicYear?.trim()
        })

        return { ok: true, data: school }
    },

    update(id: string, input: Partial<SchoolInput>): ServiceResult<SchoolOutput> {
        if ('schoolCode' in input) {
            return { ok: false, message: 'School code cannot be updated' }
        }
        if (input.currentAcademicYear !== undefined && !input.currentAcademicYear?.trim()) {
            return { ok: false, message: 'Current academic year cannot be null' }
        }
        if (input.email && !isValidEmail(input.email)) {
            return { ok: false, message: 'Invalid email format' }
        }
        if (input.phoneNo && !isValidPhone(input.phoneNo)) {
            return { ok: false, message: 'Invalid phone number format' }
        }

        const updated = schoolRepo.update(id, input)
        if (!updated) {
            return { ok: false, message: 'School not found.' }
        }

        return { ok: true, data: updated }
    },

    // add to schoolService.ts
    updateAcademicTermDates(id: string, entry: AcademicTermDate): ServiceResult<SchoolOutput> {
        const existing = schoolRepo.findById(id)
        if (!existing) {
            return { ok: false, message: 'School not found.' }
        }

        const currentDates = existing.academicTermDates ?? []
        const existingIndex = currentDates.findIndex((d) => d.academicYear === entry.academicYear)

        let updatedDates: AcademicTermDate[]
        if (existingIndex >= 0) {
            // Update that year's entry only — merge so partial edits (e.g. only firstTerm) don't wipe secondTerm/thirdTerm
            updatedDates = [...currentDates]
            updatedDates[existingIndex] = { ...updatedDates[existingIndex], ...entry }
        } else {
            // New academic year — add as a new entry
            updatedDates = [...currentDates, entry]
        }

        const updated = schoolRepo.update(id, { academicTermDates: updatedDates })
        return { ok: true, data: updated as SchoolOutput, message: 'Academic term dates updated' }
    },

    // add to schoolService.ts
    deleteAcademicTermDates(id: string, academicYear: string): ServiceResult<SchoolOutput> {
        const existing = schoolRepo.findById(id)
        if (!existing) {
            return { ok: false, message: 'School not found.' }
        }

        const updatedDates = (existing.academicTermDates ?? []).filter(
            (d) => d.academicYear !== academicYear
        )

        const updated = schoolRepo.update(id, { academicTermDates: updatedDates })
        return { ok: true, data: updated as SchoolOutput, message: 'Timeline deleted' }
    },

    updateLogo(
        id: string,
        file: { path: string; originalName: string; mimeType: string }
    ): ServiceResult<SchoolOutput> {
        const existing = schoolRepo.findById(id)
        if (!existing) {
            return { ok: false, message: 'School not found.' }
        }

        // No cast needed now — existing.logo is already typed as StoredFile | null
        if (existing.logo?.key) {
            fileStorageService.delete(existing.logo.key)
        }

        const uploadedLogo = fileStorageService.save(file.path, file.originalName, file.mimeType)
        const updated = schoolRepo.update(id, { logo: uploadedLogo })

        return { ok: true, data: updated as SchoolOutput, message: 'School logo updated successfully' }
    },

    updateSocialPlatform(
        id: string,
        platform: string,
        link: string
    ): ServiceResult<SchoolOutput> {
        if (!SOCIAL_PLATFORMS.includes(platform as SocialPlatform)) {
            return {
                ok: false,
                message: `platform should contain only these values ${SOCIAL_PLATFORMS.join(', ')}`
            }
        }

        const existing = schoolRepo.findById(id)
        if (!existing) {
            return { ok: false, message: 'School not found' }
        }

        const updatedSocialPlatform = { ...existing.socialPlatform, [platform]: link }
        const updated = schoolRepo.update(id, { socialPlatform: updatedSocialPlatform })

        return {
            ok: true,
            data: updated as SchoolOutput,
            message: 'School platform updated successfully'
        }
    },

    getSocialPlatforms(id: string): ServiceResult<{ name: string; socialPlatform: Record<string, unknown> }> {
        const school = schoolRepo.findById(id)
        if (!school) {
            return { ok: false, message: 'School not found.' }
        }

        return { ok: true, data: { name: school.name, socialPlatform: school.socialPlatform } }
    },


    generateSigningKeys(schoolId: string, force = false): ServiceResult<{ publicKey: string; generatedAt: number }> {
        const existing = schoolRepo.getSigningKeyInfo(schoolId)
        if (existing.publicKey && !force) {
            return {
                ok: false,
                message: 'Signing keys already exist for this school. Pass force=true to regenerate (old issued codes will still verify against the OLD public key already registered online — only do this if you also plan to re-register the new public key with DailyGrades).'
            }
        }

        const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519', {
            publicKeyEncoding: { type: 'spki', format: 'pem' },
            privateKeyEncoding: { type: 'pkcs8', format: 'pem' }
        })

        schoolRepo.saveSigningKeys(schoolId, publicKey, privateKey)
        const info = schoolRepo.getSigningKeyInfo(schoolId)

        return { ok: true, data: { publicKey: info.publicKey!, generatedAt: info.generatedAt! } }
    },

    getSigningKeyInfo(schoolId: string): ServiceResult<{ hasKeys: boolean; publicKey: string | null; generatedAt: number | null }> {
        const info = schoolRepo.getSigningKeyInfo(schoolId)
        return { ok: true, data: { hasKeys: !!info.publicKey, publicKey: info.publicKey, generatedAt: info.generatedAt } }
    },

    delete(id: string): ServiceResult<null> {
        const deleted = schoolRepo.delete(id)
        if (!deleted) {
            return { ok: false, message: 'School not found.' }
        }
        return { ok: true, message: 'School deleted successfully.' }
    }
}