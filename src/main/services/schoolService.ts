// src/main/services/schoolService.ts
import { schoolRepo } from '../db/repositories/schoolRepo'
import { fileStorageService } from './fileStorageService'
import type { AcademicTermDate, SchoolInput, SchoolOutput } from '../db/repositories/schoolRepo'
import crypto from 'crypto'
import bcrypt from 'bcryptjs'
import { userRepo } from '../db/repositories/userRepo'
import { db } from '../config/db'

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

export interface OnboardingSchoolInput {
    name: string
    phoneNo?: string
    address?: string
    currentAcademicYear: string
}

export interface OnboardingAdminInput {
    userName: string
    email: string
    password: string
}

const SOCIAL_PLATFORMS = ['instagram', 'facebook', 'linkedin', 'youtube'] as const
type SocialPlatform = (typeof SOCIAL_PLATFORMS)[number]


function generateReadableRecoveryCode(): string {
    // 16 chars, grouped 4x4 for readability — e.g. "K3F9-7RXQ-M2LP-9WZT"
    const raw = crypto.randomBytes(10).toString('hex').toUpperCase().slice(0, 16)
    return raw.match(/.{1,4}/g)!.join('-')
}

export const schoolService = {
    async create(input: SchoolInput): Promise<ServiceResult<SchoolOutput>> {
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

        const school = await schoolRepo.create({
            ...input,
            name,
            email,
            phoneNo,
            address: input.address?.trim(),
            currentAcademicYear: input.currentAcademicYear?.trim()
        })

        // Generate the recovery code right here, at school creation — this is
        // the ONLY moment the plaintext code is ever available. Only its bcrypt
        // hash gets persisted.
        const plainRecoveryCode = generateReadableRecoveryCode()
        const recoveryCodeHash = await bcrypt.hash(plainRecoveryCode, 10)
        schoolRepo.saveRecoveryCodeHash(school._id, recoveryCodeHash)


        return { ok: true, data: school }
    },


    async completeOnboarding(payload: {
        school: OnboardingSchoolInput
        admin: OnboardingAdminInput
    }): Promise<ServiceResult<SchoolOutput> & { recoveryCode?: string }> {
        const { school: schoolInput, admin: adminInput } = payload

        const name = schoolInput.name?.trim()
        const currentAcademicYear = schoolInput.currentAcademicYear?.trim()
        const phoneNo = schoolInput.phoneNo?.trim()
        const address = schoolInput.address?.trim()

        if (!name) return { ok: false, message: 'School Name is required.' }
        if (!currentAcademicYear) return { ok: false, message: 'Current academic year is required.' }
        if (phoneNo && !isValidPhone(phoneNo)) return { ok: false, message: 'Invalid phone number format' }

        const userName = adminInput.userName?.trim()
        const email = adminInput.email?.trim()
        const password = adminInput.password

        if (!userName) return { ok: false, message: 'Admin username is required.' }
        if (!email || !isValidEmail(email)) return { ok: false, message: 'A valid admin email is required.' }
        if (!password || password.length < 6) return { ok: false, message: 'Admin password must be at least 6 characters.' }

        if (userRepo.findByUserName(userName)) {
            return { ok: false, message: 'This username is already taken.' }
        }

        // Hash both secrets BEFORE entering the synchronous transaction (bcrypt is
        // async; better-sqlite3 transactions must be fully synchronous).
        const plainRecoveryCode = generateReadableRecoveryCode()
        const recoveryCodeHash = await bcrypt.hash(plainRecoveryCode, 10)
        const hashedPassword = await bcrypt.hash(password, 10)

        const result = db.transaction(() => {
            const school = schoolRepo.create({
                name,
                phoneNo,
                address,
                currentAcademicYear
            })

            schoolRepo.saveRecoveryCodeHash(school._id, recoveryCodeHash)

            // const masterPermissions:Record<string, boolean> = JSON.stringify({
            type CrudAction = 'get' | 'create' | 'update' | 'delete'
            type ModulePermissions = Record<CrudAction, boolean>

            const fullCrud: ModulePermissions = {
                get: true,
                create: true,
                update: true,
                delete: true
            }

            const masterPermissions: Record<string, ModulePermissions> = {

                classes: { ...fullCrud },
                sections: { ...fullCrud },
                studentMain: { ...fullCrud },
                studentRecord: { ...fullCrud },
                feeCollection: { ...fullCrud },
                feeStructureConfig: { ...fullCrud },
                financeLedger: { ...fullCrud },
                admission: { ...fullCrud },
                admissionBook: { ...fullCrud },
                billBook: { ...fullCrud },
                users: { ...fullCrud },
                bus: { ...fullCrud },
                busRoute: { ...fullCrud },
                expense: { ...fullCrud }
            }

            userRepo.create({
                userName,
                email,
                password: hashedPassword,
                role: 'administrator',
                schoolId: school._id,
                schoolCode: school.schoolCode ?? null,
                permissions: masterPermissions // <-- PASS IT HERE
            })

            return school
        })()

        return { ok: true, data: result, recoveryCode: plainRecoveryCode }
    },

    update(id: string, input: Partial<SchoolInput>): ServiceResult<SchoolOutput> {
        // if ('schoolCode' in input) {
        //     return { ok: false, message: 'School code cannot be updated' }
        // }

        if (input.schoolCode !== undefined) {
            input.schoolCode = input.schoolCode?.trim() || null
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


    // reset password for a single user
    async resetPasswordWithRecoveryCode(payload: {
        // schoolId: string
        email: string
        recoveryCode: string
        newPassword: string
    }): Promise<ServiceResult<null>> {
        const { email, recoveryCode, newPassword } = payload

        if (!email || !recoveryCode || !newPassword) {
            return { ok: false, message: 'email , recoveryCode , newPassword fields are required.' }
        }
        if (newPassword.length < 6) {
            return { ok: false, message: 'New password must be at least 6 characters.' }
        }

        const school = schoolRepo.getCurrent()
        if (!school) {
            return { ok: false, message: 'No school found on this device.' }
        }


        const storedHash = schoolRepo.getRecoveryCodeHash(school._id)
        if (!storedHash) {
            return { ok: false, message: 'No recovery code has been set up for this school.' }
        }


        const isValid = await bcrypt.compare(recoveryCode.trim().toUpperCase(), storedHash)
        if (!isValid) {
            return { ok: false, message: 'Invalid recovery code.' }
        }

        const user = userRepo.findByEmail(email)
        if (!user || user.schoolId !== school._id) {
            return { ok: false, message: 'No matching user found for this school.' }
        }

        const newPasswordHash = await bcrypt.hash(newPassword, 10)
        // userRepo.update(user._id, { password: newPasswordHash } as any)
        const updated = userRepo.updatePassword(user._id, newPasswordHash)
        if (!updated) {
            return { ok: false, message: 'Failed to update password.' }
        }

        return { ok: true, message: 'Password reset successfully.' }
    },

    async regenerateRecoveryCode(schoolId: string): Promise<ServiceResult<null> & { recoveryCode?: string }> {
        const existing = schoolRepo.findById(schoolId)
        if (!existing) {
            return { ok: false, message: 'School not found.' }
        }

        const plainRecoveryCode = generateReadableRecoveryCode()
        const recoveryCodeHash = await bcrypt.hash(plainRecoveryCode, 10)
        schoolRepo.saveRecoveryCodeHash(schoolId, recoveryCodeHash)

        return { ok: true, message: 'Recovery code regenerated.', recoveryCode: plainRecoveryCode }
    },

    delete(id: string): ServiceResult<null> {
        const deleted = schoolRepo.delete(id)
        if (!deleted) {
            return { ok: false, message: 'School not found.' }
        }
        return { ok: true, message: 'School deleted successfully.' }
    }
}