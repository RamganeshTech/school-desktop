// src/main/db/repositories/admissionFormRepo.ts
import { randomUUID } from 'crypto'
import { db } from '../../../config/db'

export type AdmissionFormStatus = 'Pending' | 'Approved' | 'Rejected'

export interface AdmissionFormRow {
  _id: string
  schoolId: string
  academicYear: string
  formNumber: string
  admissionBookId: string | null
  studentId: string | null
  studentName?: string | null
  mobileNumber?: string | null
  dob?: string | null
  age?: number | null
  gender?: string | null
  motherTongue?: string | null
  religion?: string | null
  community?: string | null
  emisNumber?: string | null
  currentAddress?: string | null
  permanentAddress?: string | null
  fatherName?: string | null
  fatherEducation?: string | null
  fatherOccupation?: string | null
  motherName?: string | null
  motherEducation?: string | null
  motherOccupation?: string | null
  examinationPassed?: string | null
  admissionSoughtFor?: string | null
  status: AdmissionFormStatus
  submittedAt?: string | null
  isSubmitted: number
  createdAt: string
  updatedAt: string
}

export interface AdmissionFormInput {
  schoolId: string
  academicYear: string
  formNumber: string
  admissionBookId: string | null
  studentId?: string | null
  studentName?: string | null
  mobileNumber?: string | null
  dob?: string | null
  age?: number | null
  gender?: string | null
  motherTongue?: string | null
  religion?: string | null
  community?: string | null
  emisNumber?: string | null
  currentAddress?: string | null
  permanentAddress?: string | null
  fatherName?: string | null
  fatherEducation?: string | null
  fatherOccupation?: string | null
  motherName?: string | null
  motherEducation?: string | null
  motherOccupation?: string | null
  examinationPassed?: string | null
  admissionSoughtFor?: string | null
  status?: AdmissionFormStatus
  submittedAt?: string | null
  isSubmitted?: boolean
}

export interface AdmissionFormOutput {
  _id: string
  schoolId: string
  academicYear: string
  formNumber: string
  admissionBookId: string | null
  studentId: string | null
  studentName: string | null
  mobileNumber: string | null
  dob: string | null
  age: number | null
  gender: string | null
  motherTongue: string | null
  religion: string | null
  community: string | null
  emisNumber: string | null
  currentAddress: string | null
  permanentAddress: string | null
  fatherName: string | null
  fatherEducation: string | null
  fatherOccupation: string | null
  motherName: string | null
  motherEducation: string | null
  motherOccupation: string | null
  examinationPassed: string | null
  admissionSoughtFor: string | null
  status: AdmissionFormStatus
  submittedAt: string | null
  isSubmitted: boolean
  createdAt: string
  updatedAt: string
}

export interface AdmissionFormFilter {
  schoolId: string
  academicYear?: string
  status?: string
  search?: string
  startDate?: string
  endDate?: string
  page?: number
  limit?: number
}

export interface AdmissionDropdownItem {
  _id: string
  formNumber: string | null
  studentName: string | null
  mobileNumber: string | null
  studentId: string | null
  submittedAt: string | null
  isSubmitted: boolean
  status: AdmissionFormStatus
}

function mapRow(row: AdmissionFormRow): AdmissionFormOutput {
  return {
    _id: row._id,
    schoolId: row.schoolId,
    academicYear: row.academicYear,
    formNumber: row.formNumber,
    admissionBookId: row.admissionBookId ?? null,
    studentId: row.studentId ?? null,
    studentName: row.studentName ?? null,
    mobileNumber: row.mobileNumber ?? null,
    dob: row.dob ?? null,
    age: row.age !== undefined && row.age !== null ? Number(row.age) : null,
    gender: row.gender ?? null,
    motherTongue: row.motherTongue ?? null,
    religion: row.religion ?? null,
    community: row.community ?? null,
    emisNumber: row.emisNumber ?? null,
    currentAddress: row.currentAddress ?? null,
    permanentAddress: row.permanentAddress ?? null,
    fatherName: row.fatherName ?? null,
    fatherEducation: row.fatherEducation ?? null,
    fatherOccupation: row.fatherOccupation ?? null,
    motherName: row.motherName ?? null,
    motherEducation: row.motherEducation ?? null,
    motherOccupation: row.motherOccupation ?? null,
    examinationPassed: row.examinationPassed ?? null,
    admissionSoughtFor: row.admissionSoughtFor ?? null,
    status: row.status ?? 'Pending',
    submittedAt: row.submittedAt ?? null,
    isSubmitted: Boolean(row.isSubmitted),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt
  }
}

export const admissionFormRepo = {
  create(input: AdmissionFormInput): AdmissionFormOutput {
    const id = randomUUID()
    const now = new Date().toISOString()

    db.prepare(
      `INSERT INTO admission_forms (
        _id, schoolId, academicYear, formNumber, admissionBookId, studentId,
        studentName, mobileNumber, dob, age, gender, motherTongue, religion, community, emisNumber,
        currentAddress, permanentAddress, fatherName, fatherEducation, fatherOccupation,
        motherName, motherEducation, motherOccupation, examinationPassed, admissionSoughtFor,
        status, submittedAt, isSubmitted, createdAt, updatedAt
      ) VALUES (
        @_id, @schoolId, @academicYear, @formNumber, @admissionBookId, @studentId,
        @studentName, @mobileNumber, @dob, @age, @gender, @motherTongue, @religion, @community, @emisNumber,
        @currentAddress, @permanentAddress, @fatherName, @fatherEducation, @fatherOccupation,
        @motherName, @motherEducation, @motherOccupation, @examinationPassed, @admissionSoughtFor,
        @status, @submittedAt, @isSubmitted, @createdAt, @updatedAt
      )`
    ).run({
      _id: id,
      schoolId: input.schoolId,
      academicYear: input.academicYear,
      formNumber: input.formNumber,
      admissionBookId: input.admissionBookId ?? null,
      studentId: input.studentId ?? null,
      studentName: input.studentName ?? null,
      mobileNumber: input.mobileNumber ?? null,
      dob: input.dob ?? null,
      age: input.age ?? null,
      gender: input.gender ?? null,
      motherTongue: input.motherTongue ?? null,
      religion: input.religion ?? null,
      community: input.community ?? null,
      emisNumber: input.emisNumber ?? null,
      currentAddress: input.currentAddress ?? null,
      permanentAddress: input.permanentAddress ?? null,
      fatherName: input.fatherName ?? null,
      fatherEducation: input.fatherEducation ?? null,
      fatherOccupation: input.fatherOccupation ?? null,
      motherName: input.motherName ?? null,
      motherEducation: input.motherEducation ?? null,
      motherOccupation: input.motherOccupation ?? null,
      examinationPassed: input.examinationPassed ?? null,
      admissionSoughtFor: input.admissionSoughtFor ?? null,
      status: input.status ?? 'Pending',
      submittedAt: input.submittedAt ?? null,
      isSubmitted: input.isSubmitted ? 1 : 0,
      createdAt: now,
      updatedAt: now
    })

    return this.findById(id) as AdmissionFormOutput
  },

  findById(id: string): AdmissionFormOutput | null {
    const row = db.prepare('SELECT * FROM admission_forms WHERE _id = ?').get(id) as AdmissionFormRow | undefined
    return row ? mapRow(row) : null
  },

  findByStudentId(studentId: string): AdmissionFormOutput | null {
    const row = db.prepare('SELECT * FROM admission_forms WHERE studentId = ? LIMIT 1').get(studentId) as
      | AdmissionFormRow
      | undefined
    return row ? mapRow(row) : null
  },

  findLastForm(schoolId: string, admissionBookId: string, academicYear: string): AdmissionFormOutput | null {
    const row = db
      .prepare(
        `SELECT * FROM admission_forms 
         WHERE schoolId = ? AND admissionBookId = ? AND academicYear = ? AND formNumber IS NOT NULL
         ORDER BY createdAt DESC LIMIT 1`
      )
      .get(schoolId, admissionBookId, academicYear) as AdmissionFormRow | undefined

    return row ? mapRow(row) : null
  },

  getAllFiltered(filter: AdmissionFormFilter): { forms: AdmissionFormOutput[]; totalForms: number } {
    const conditions: string[] = ['schoolId = ?']
    const params: any[] = [filter.schoolId]

    if (filter.academicYear) {
      conditions.push('academicYear = ?')
      params.push(filter.academicYear)
    }

    if (filter.status && filter.status !== 'All') {
      conditions.push('status = ?')
      params.push(filter.status)
    }

    if (filter.search?.trim()) {
      const s = `%${filter.search.trim()}%`
      conditions.push(
        '(studentName LIKE ? OR fatherName LIKE ? OR motherName LIKE ? OR mobileNumber LIKE ? OR formNumber LIKE ?)'
      )
      params.push(s, s, s, s, s)
    }

    if (filter.startDate) {
      conditions.push('createdAt >= ?')
      params.push(new Date(new Date(filter.startDate).setHours(0, 0, 0, 0)).toISOString())
    }

    if (filter.endDate) {
      conditions.push('createdAt <= ?')
      params.push(new Date(new Date(filter.endDate).setHours(23, 59, 59, 999)).toISOString())
    }

    const whereClause = `WHERE ${conditions.join(' AND ')}`

    const countResult = db.prepare(`SELECT COUNT(*) as count FROM admission_forms ${whereClause}`).get(...params) as {
      count: number
    }
    const totalForms = countResult?.count ?? 0

    const page = filter.page && filter.page > 0 ? filter.page : 1
    const limit = filter.limit && filter.limit > 0 ? filter.limit : 10
    const offset = (page - 1) * limit

    const rows = db
      .prepare(
        `SELECT * FROM admission_forms 
         ${whereClause} 
         ORDER BY createdAt DESC 
         LIMIT ? OFFSET ?`
      )
      .all(...params, limit, offset) as AdmissionFormRow[]

    return {
      forms: rows.map(mapRow),
      totalForms
    }
  },

  getDropdownForms(schoolId: string, academicYear?: string, search?: string): AdmissionDropdownItem[] {
    const conditions: string[] = ['schoolId = ?', 'studentId IS NULL']
    const params: any[] = [schoolId]

    if (academicYear) {
      conditions.push('academicYear = ?')
      params.push(academicYear)
    }

    if (search?.trim()) {
      const s = `%${search.trim()}%`
      conditions.push('(formNumber LIKE ? OR studentName LIKE ? OR mobileNumber LIKE ?)')
      params.push(s, s, s)
    }

    const whereClause = `WHERE ${conditions.join(' AND ')}`

    const rows = db
      .prepare(
        `SELECT _id, formNumber, studentName, mobileNumber, studentId, submittedAt, isSubmitted, status
         FROM admission_forms
         ${whereClause}
         ORDER BY createdAt DESC`
      )
      .all(...params) as AdmissionFormRow[]

    return rows.map((r) => ({
      _id: r._id,
      formNumber: r.formNumber ?? null,
      studentName: r.studentName ?? null,
      mobileNumber: r.mobileNumber ?? null,
      studentId: r.studentId ?? null,
      submittedAt: r.submittedAt ?? null,
      isSubmitted: Boolean(r.isSubmitted),
      status: r.status ?? 'Pending'
    }))
  },

  update(id: string, updates: Partial<AdmissionFormInput>): AdmissionFormOutput | null {
    const existing = this.findById(id)
    if (!existing) return null

    const now = new Date().toISOString()

    db.prepare(
      `UPDATE admission_forms SET
        studentName = @studentName,
        mobileNumber = @mobileNumber,
        dob = @dob,
        age = @age,
        gender = @gender,
        motherTongue = @motherTongue,
        religion = @religion,
        community = @community,
        emisNumber = @emisNumber,
        currentAddress = @currentAddress,
        permanentAddress = @permanentAddress,
        fatherName = @fatherName,
        fatherEducation = @fatherEducation,
        fatherOccupation = @fatherOccupation,
        motherName = @motherName,
        motherEducation = @motherEducation,
        motherOccupation = @motherOccupation,
        examinationPassed = @examinationPassed,
        admissionSoughtFor = @admissionSoughtFor,
        status = @status,
        submittedAt = @submittedAt,
        isSubmitted = @isSubmitted,
        studentId = @studentId,
        updatedAt = @updatedAt
       WHERE _id = @_id`
    ).run({
      _id: id,
      studentName: updates.studentName ?? existing.studentName,
      mobileNumber: updates.mobileNumber ?? existing.mobileNumber,
      dob: updates.dob ?? existing.dob,
      age: updates.age ?? existing.age,
      gender: updates.gender ?? existing.gender,
      motherTongue: updates.motherTongue ?? existing.motherTongue,
      religion: updates.religion ?? existing.religion,
      community: updates.community ?? existing.community,
      emisNumber: updates.emisNumber !== undefined ? updates.emisNumber : existing.emisNumber,
      currentAddress: updates.currentAddress ?? existing.currentAddress,
      permanentAddress: updates.permanentAddress ?? existing.permanentAddress,
      fatherName: updates.fatherName ?? existing.fatherName,
      fatherEducation: updates.fatherEducation ?? existing.fatherEducation,
      fatherOccupation: updates.fatherOccupation ?? existing.fatherOccupation,
      motherName: updates.motherName ?? existing.motherName,
      motherEducation: updates.motherEducation ?? existing.motherEducation,
      motherOccupation: updates.motherOccupation ?? existing.motherOccupation,
      examinationPassed: updates.examinationPassed ?? existing.examinationPassed,
      admissionSoughtFor: updates.admissionSoughtFor ?? existing.admissionSoughtFor,
      status: updates.status ?? existing.status,
      submittedAt: updates.submittedAt !== undefined ? updates.submittedAt : existing.submittedAt,
      isSubmitted: updates.isSubmitted !== undefined ? (updates.isSubmitted ? 1 : 0) : existing.isSubmitted ? 1 : 0,
      studentId: updates.studentId !== undefined ? updates.studentId : existing.studentId,
      updatedAt: now
    })

    return this.findById(id)
  },

  updateStatus(id: string, status: AdmissionFormStatus): AdmissionFormOutput | null {
    const now = new Date().toISOString()
    const result = db
      .prepare('UPDATE admission_forms SET status = ?, updatedAt = ? WHERE _id = ?')
      .run(status, now, id)

    if (result.changes === 0) return null
    return this.findById(id)
  },

  linkStudent(formId: string, studentId: string): boolean {
    const now = new Date().toISOString()
    const result = db
      .prepare('UPDATE admission_forms SET studentId = ?, updatedAt = ? WHERE _id = ?')
      .run(studentId, now, formId)

    return result.changes > 0
  },

  delete(id: string): boolean {
    const result = db.prepare('DELETE FROM admission_forms WHERE _id = ?').run(id)
    return result.changes > 0
  }
}