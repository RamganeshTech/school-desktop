// src/main/db/repositories/schoolRepo.ts
import { db } from '../../config/db'
import { randomUUID } from 'crypto'
import { StoredFile } from '../../services/fileStorageService'

// add to schoolRepo.ts (backend)
export interface AcademicTermDate {
  academicYear: string
  firstTerm: string | null
  secondTerm: string | null
  thirdTerm: string | null
}

export interface SchoolRow {
  _id: string
  name: string
  schoolCode?: string
  email?: string
  phoneNo?: string
  address?: string
  currentAcademicYear?: string | null
  logo?: string | null
  subscription?: string
  isActive?: number
  socialPlatform?: string
  academicTermDates?: string
  createdAt: number
  updatedAt: number
}

export interface SchoolInput {
  name: string
  schoolCode?: string | null
  email?: string | null
  phoneNo?: string | null
  address?: string | null
  currentAcademicYear?: string | null
  logo?: StoredFile | null
  subscription?: Record<string, unknown>
  socialPlatform?: Record<string, unknown>
  academicTermDates?: AcademicTermDate[]
}

export interface SchoolOutput {
  _id: string
  name: string
  schoolCode: string | null
  email: string | null
  phoneNo: string | null
  address: string | null
  currentAcademicYear: string | null
  logo: StoredFile | null
  subscription: Record<string, unknown>
  isActive: boolean
  socialPlatform: Record<string, unknown>
  academicTermDates: AcademicTermDate[]
  createdAt: number
  updatedAt: number
}

function mapRow(row: SchoolRow): SchoolOutput {
  return {
    _id: row._id,
    name: row.name,
    schoolCode: row.schoolCode ?? null,
    email: row.email ?? null,
    phoneNo: row.phoneNo ?? null,
    address: row.address ?? null,
    currentAcademicYear: row.currentAcademicYear ?? null,
    // logo: row.logo ? JSON.parse(row.logo) : null,
    logo: row.logo ? (JSON.parse(row.logo) as StoredFile) : null,
    subscription: row.subscription ? JSON.parse(row.subscription) : {},
    isActive: Boolean(row.isActive),
    socialPlatform: row.socialPlatform ? JSON.parse(row.socialPlatform) : {},
    academicTermDates: row.academicTermDates ? JSON.parse(row.academicTermDates) : [],
    createdAt: row.createdAt,
    updatedAt: row.updatedAt
  }
}

export const schoolRepo = {
  create(school: SchoolInput): SchoolOutput {
    const _id = randomUUID()
    const now = Date.now()

    db.prepare(
      `
      INSERT INTO schools (
        _id, name, schoolCode, email, phoneNo, address,
        currentAcademicYear, logo, subscription, isActive,
        socialPlatform, academicTermDates, createdAt, updatedAt
      ) VALUES (
        @_id, @name, @schoolCode, @email, @phoneNo, @address,
        @currentAcademicYear, @logo, @subscription, 1,
        @socialPlatform, @academicTermDates, @createdAt, @updatedAt
      )
    `
    ).run({
      _id,
      name: school.name,
      schoolCode: school.schoolCode || null,
      email: school.email || null,
      phoneNo: school.phoneNo || null,
      address: school.address || null,
      currentAcademicYear: school.currentAcademicYear || null,
      logo: school.logo ? JSON.stringify(school.logo) : null,
      subscription: JSON.stringify(school.subscription || {}),
      socialPlatform: JSON.stringify(school.socialPlatform || {}),
      academicTermDates: JSON.stringify(school.academicTermDates || []),
      createdAt: now,
      updatedAt: now
    })

    return this.findById(_id) as SchoolOutput
  },

  update(id: string, school: Partial<SchoolInput>): SchoolOutput | null {
    const existing = db.prepare('SELECT * FROM schools WHERE _id = ?').get(id) as
      | SchoolRow
      | undefined
    if (!existing) return null

    db.prepare(
      `
      UPDATE schools SET
        name = @name,
        schoolCode = @schoolCode,
        email = @email,
        phoneNo = @phoneNo,
        address = @address,
        currentAcademicYear = @currentAcademicYear,
        logo = @logo,
        subscription = @subscription,
        socialPlatform = @socialPlatform,
        academicTermDates = @academicTermDates,
        updatedAt = @updatedAt
      WHERE _id = @_id
    `
    ).run({
      _id: id,
      name: school.name ?? existing.name,
      schoolCode: school.schoolCode ?? existing.schoolCode ?? null,
      email: school.email ?? existing.email ?? null,
      phoneNo: school.phoneNo ?? existing.phoneNo ?? null,
      address: school.address ?? existing.address ?? null,
      currentAcademicYear: school.currentAcademicYear ?? existing.currentAcademicYear ?? null,
      logo: school.logo ? JSON.stringify(school.logo) : existing.logo,
      subscription: school.subscription
        ? JSON.stringify(school.subscription)
        : existing.subscription,
      socialPlatform: school.socialPlatform
        ? JSON.stringify(school.socialPlatform)
        : existing.socialPlatform,
      academicTermDates: school.academicTermDates
        ? JSON.stringify(school.academicTermDates)
        : existing.academicTermDates,
      updatedAt: Date.now()
    })

    return this.findById(id)
  },

  findById(id: string): SchoolOutput | null {
    const row = db.prepare('SELECT * FROM schools WHERE _id = ?').get(id) as
      | SchoolRow
      | undefined
    return row ? mapRow(row) : null
  },

  findAllWithTermDates(): { _id: string; academicTermDates: any[] }[] {
    const rows = db.prepare(`SELECT _id, academicTermDates FROM schools`).all() as any[]
    return rows.map((r) => ({
      _id: r._id,
      academicTermDates: r.academicTermDates ? JSON.parse(r.academicTermDates) : []
    }))
  },

  findAllWithTermDatesAndRecomputeStamp(): { _id: string; academicTermDates: any[]; lastFeeStatusRecomputeAt: number | null }[] {
    const rows = db.prepare(`SELECT _id, academicTermDates, lastFeeStatusRecomputeAt FROM schools`).all() as any[]
    return rows.map((r) => ({
      _id: r._id,
      academicTermDates: r.academicTermDates ? JSON.parse(r.academicTermDates) : [],
      lastFeeStatusRecomputeAt: r.lastFeeStatusRecomputeAt
    }))
  },

  updateLastFeeStatusRecomputeAt(schoolId: string, timestamp: number): void {
    db.prepare(`UPDATE schools SET lastFeeStatusRecomputeAt = ? WHERE _id = ?`).run(timestamp, schoolId)
  },

  getCurrent(): SchoolOutput | null {
    // Desktop app manages exactly one school — just grab the first (only) row
    const row = db.prepare('SELECT * FROM schools LIMIT 1').get() as SchoolRow | undefined
    return row ? mapRow(row) : null
  },

  saveSigningKeys(schoolId: string, publicKey: string, privateKey: string): void {
    db.prepare(
      `UPDATE schools SET
            signingPublicKey = @publicKey,
            signingPrivateKey = @privateKey,
            signingKeyGeneratedAt = @generatedAt,
            updatedAt = @updatedAt
         WHERE _id = @_id`
    ).run({
      _id: schoolId,
      publicKey,
      privateKey,
      generatedAt: Date.now(),
      updatedAt: Date.now()
    })
  },

  // Internal use only (signing) — never expose privateKey to the renderer.
  getSigningKeyPair(schoolId: string): { publicKey: string; privateKey: string } | null {
    const row = db
      .prepare(`SELECT signingPublicKey, signingPrivateKey FROM schools WHERE _id = ?`)
      .get(schoolId) as { signingPublicKey: string | null; signingPrivateKey: string | null } | undefined
    if (!row || !row.signingPublicKey || !row.signingPrivateKey) return null
    return { publicKey: row.signingPublicKey, privateKey: row.signingPrivateKey }
  },

  // Safe to expose — this is what gets registered with DailyGrades later.
  getSigningKeyInfo(schoolId: string): { publicKey: string | null; generatedAt: number | null } {
    const row = db
      .prepare(`SELECT signingPublicKey, signingKeyGeneratedAt FROM schools WHERE _id = ?`)
      .get(schoolId) as { signingPublicKey: string | null; signingKeyGeneratedAt: number | null } | undefined
    return {
      publicKey: row?.signingPublicKey ?? null,
      generatedAt: row?.signingKeyGeneratedAt ?? null
    }
  },



//  sting the revoery code for all the users 
  saveRecoveryCodeHash(schoolId: string, recoveryCodeHash: string): void {
    db.prepare(
      `UPDATE schools SET recoveryCodeHash = @hash, recoveryCodeGeneratedAt = @generatedAt, updatedAt = @updatedAt WHERE _id = @_id`
    ).run({ _id: schoolId, hash: recoveryCodeHash, generatedAt: Date.now(), updatedAt: Date.now() })
  },

  getRecoveryCodeHash(schoolId: string): string | null {
    const row = db.prepare(`SELECT recoveryCodeHash FROM schools WHERE _id = ?`).get(schoolId) as { recoveryCodeHash: string | null } | undefined
    return row?.recoveryCodeHash ?? null
  },

  delete(id: string): boolean {
    const result = db.prepare('DELETE FROM schools WHERE _id = ?').run(id)
    return result.changes > 0
  }
}