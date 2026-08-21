// src/main/services/schoolService.ts
import { schoolRepo } from '../db/repositories/schoolRepo'
import { fileStorageService } from './fileStorageService'
import type { SchoolInput, SchoolOutput } from '../db/repositories/schoolRepo'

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

    delete(id: string): ServiceResult<null> {
        const deleted = schoolRepo.delete(id)
        if (!deleted) {
            return { ok: false, message: 'School not found.' }
        }
        return { ok: true, message: 'School deleted successfully.' }
    }
}