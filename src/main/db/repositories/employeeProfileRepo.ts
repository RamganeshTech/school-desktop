import { db } from '../../config/db'
import { randomUUID } from 'crypto'

export interface EmployeeProfileRow {
  _id: string; userId: string; schoolId: string; employeeNo: string | null;
  designation: string | null; department: string | null; dateOfJoining: number | null;
  employmentType: string; educationDetails: string; nationalId: string | null;
  pfNumber: string | null; yearsOfExperience: number | null; previousWorkplace: string | null;
  aadharNumber: string | null; bankDetails: string; emergencyContact: string;
  isActive: number; panDocument: string | null; aadhaarDocument: string | null;
  appointmentLetter: string | null; documents: string; salarySlips: string;
  currentAddress: string | null; permanentAddress: string | null;
  createdAt: number; updatedAt: number;
}

export const employeeProfileRepo = {
  // findByUserId(userId: string): any | null {
  //   const row = db.prepare('SELECT * FROM employee_profiles WHERE userId = ?').get(userId) as EmployeeProfileRow | undefined
  //   if (!row) return null
  //   return this.parseRow(row)
  // },

  findByUserId(userId: string): any | null {
    const query = `
    SELECT 
      ep.*,
      u.userName,
      u.email,
      u.phoneNo,
      u.role,
      u.profileImage
    FROM employee_profiles ep
    LEFT JOIN users u ON ep.userId = u._id
    WHERE ep.userId = ?
  `

    const row = db.prepare(query).get(userId) as any
    if (!row) return null

    // 1. Build the populated user object
    const populatedUser = {
      _id: row.userId,
      userName: row.userName ?? null,
      email: row.email ?? null,
      phoneNo: row.phoneNo ?? null,
      role: row.role ?? null,
      profileImage: row.profileImage
        ? (typeof row.profileImage === 'object' ? row.profileImage : JSON.parse(row.profileImage))
        : null
    }

    // 2. Parse the employee profile fields
    const parsedProfile = this.parseRow(row)

    // 3. Replace the plain userId string with the populated user object
    return {
      ...parsedProfile,
      userId: populatedUser
    }
  },

  findAll(schoolId: string, filters: any = {}): any[] {
    let query = 'SELECT * FROM employee_profiles WHERE schoolId = ?'
    const params: any[] = [schoolId]

    if (filters.department) {
      query += ' AND department = ?'
      params.push(filters.department)
    }
    if (filters.designation) {
      query += ' AND designation = ?'
      params.push(filters.designation)
    }
    if (filters.isActive !== undefined) {
      query += ' AND isActive = ?'
      params.push(filters.isActive ? 1 : 0)
    }

    query += ' ORDER BY createdAt DESC'
    const rows = db.prepare(query).all(...params) as EmployeeProfileRow[]
    return rows.map(row => this.parseRow(row))
  },

  // upsert(userId: string, data: any): any {
  //   const existing = this.findByUserId(userId)
  //   const now = Date.now()

  //   if (existing) {
  //     // Update
  //     const stmt = db.prepare(`
  //       UPDATE employee_profiles SET
  //         employeeNo = @employeeNo, designation = @designation, department = @department,
  //         dateOfJoining = @dateOfJoining, employmentType = @employmentType,
  //         educationDetails = @educationDetails, nationalId = @nationalId, pfNumber = @pfNumber,
  //         yearsOfExperience = @yearsOfExperience, previousWorkplace = @previousWorkplace,
  //         aadharNumber = @aadharNumber, bankDetails = @bankDetails, emergencyContact = @emergencyContact,
  //         isActive = @isActive, panDocument = @panDocument, aadhaarDocument = @aadhaarDocument,
  //         appointmentLetter = @appointmentLetter, documents = @documents, salarySlips = @salarySlips,
  //         currentAddress = @currentAddress, permanentAddress = @permanentAddress, updatedAt = @updatedAt
  //       WHERE userId = @userId
  //     `)

  //     stmt.run({
  //       ...existing,
  //       ...data,
  //       educationDetails: data.educationDetails ? JSON.stringify(data.educationDetails) : JSON.stringify(existing.educationDetails),
  //       bankDetails: data.bankDetails ? JSON.stringify(data.bankDetails) : JSON.stringify(existing.bankDetails),
  //       emergencyContact: data.emergencyContact ? JSON.stringify(data.emergencyContact) : JSON.stringify(existing.emergencyContact),
  //       panDocument: data.panDocument !== undefined ? (data.panDocument ? JSON.stringify(data.panDocument) : null) : existing.panDocument ? JSON.stringify(existing.panDocument) : null,
  //       aadhaarDocument: data.aadhaarDocument !== undefined ? (data.aadhaarDocument ? JSON.stringify(data.aadhaarDocument) : null) : existing.aadhaarDocument ? JSON.stringify(existing.aadhaarDocument) : null,
  //       appointmentLetter: data.appointmentLetter !== undefined ? (data.appointmentLetter ? JSON.stringify(data.appointmentLetter) : null) : existing.appointmentLetter ? JSON.stringify(existing.appointmentLetter) : null,
  //       documents: data.documents ? JSON.stringify(data.documents) : JSON.stringify(existing.documents),
  //       salarySlips: data.salarySlips ? JSON.stringify(data.salarySlips) : JSON.stringify(existing.salarySlips),
  //       isActive: data.isActive !== undefined ? (data.isActive ? 1 : 0) : existing.isActive,
  //       userId,
  //       updatedAt: now
  //     })
  //   } else {
  //     // Create
  //     const _id = randomUUID()
  //     const stmt = db.prepare(`
  //       INSERT INTO employee_profiles (
  //         _id, userId, schoolId, employeeNo, designation, department, dateOfJoining, employmentType,
  //         educationDetails, nationalId, pfNumber, yearsOfExperience, previousWorkplace, aadharNumber,
  //         bankDetails, emergencyContact, isActive, panDocument, aadhaarDocument, appointmentLetter,
  //         documents, salarySlips, currentAddress, permanentAddress, createdAt, updatedAt
  //       ) VALUES (
  //         @_id, @userId, @schoolId, @employeeNo, @designation, @department, @dateOfJoining, @employmentType,
  //         @educationDetails, @nationalId, @pfNumber, @yearsOfExperience, @previousWorkplace, @aadharNumber,
  //         @bankDetails, @emergencyContact, @isActive, @panDocument, @aadhaarDocument, @appointmentLetter,
  //         @documents, @salarySlips, @currentAddress, @permanentAddress, @createdAt, @updatedAt
  //       )
  //     `)

  //     stmt.run({
  //       _id, userId, schoolId: data.schoolId,
  //       employeeNo: data.employeeNo || null, designation: data.designation || null,
  //       department: data.department || null, dateOfJoining: data.dateOfJoining || null,
  //       employmentType: data.employmentType || 'full_time',
  //       educationDetails: JSON.stringify(data.educationDetails || []),
  //       nationalId: data.nationalId || null, pfNumber: data.pfNumber || null,
  //       yearsOfExperience: data.yearsOfExperience || null, previousWorkplace: data.previousWorkplace || null,
  //       aadharNumber: data.aadharNumber || null,
  //       bankDetails: JSON.stringify(data.bankDetails || {}),
  //       emergencyContact: JSON.stringify(data.emergencyContact || {}),
  //       isActive: data.isActive !== undefined ? (data.isActive ? 1 : 0) : 1,
  //       panDocument: data.panDocument ? JSON.stringify(data.panDocument) : null,
  //       aadhaarDocument: data.aadhaarDocument ? JSON.stringify(data.aadhaarDocument) : null,
  //       appointmentLetter: data.appointmentLetter ? JSON.stringify(data.appointmentLetter) : null,
  //       documents: JSON.stringify(data.documents || []),
  //       salarySlips: JSON.stringify(data.salarySlips || []),
  //       currentAddress: data.currentAddress || null, permanentAddress: data.permanentAddress || null,
  //       createdAt: now, updatedAt: now
  //     })
  //   }

  //   return this.findByUserId(userId)
  // },

  upsert(userId: string, data: any): any {
    const existing = this.findByUserId(userId)
    const now = Date.now()

    // Helper to normalize JSON columns safely
    const serialize = (val: any, fallback: any = null) => {
      if (val === undefined) val = fallback
      if (val === null) return null
      return typeof val === 'object' ? JSON.stringify(val) : val
    }

    // Helper to normalize Date / Timestamp
    const normalizeDate = (val: any) => {
      if (!val) return null
      if (val instanceof Date) return val.getTime()
      if (typeof val === 'string') {
        const parsed = new Date(val).getTime()
        return isNaN(parsed) ? null : parsed
      }
      return typeof val === 'number' ? val : null
    }

    // Helper to normalize Numbers (prevent 0 from becoming null)
    const normalizeNumber = (val: any, fallback: any = null) => {
      if (val === undefined || val === null || val === '') return fallback
      const num = Number(val)
      return isNaN(num) ? fallback : num
    }

    if (existing) {
      // 1. UPDATE
      const stmt = db.prepare(`
      UPDATE employee_profiles SET
        employeeNo = @employeeNo,
        designation = @designation,
        department = @department,
        dateOfJoining = @dateOfJoining,
        employmentType = @employmentType,
        educationDetails = @educationDetails,
        nationalId = @nationalId,
        pfNumber = @pfNumber,
        yearsOfExperience = @yearsOfExperience,
        previousWorkplace = @previousWorkplace,
        aadharNumber = @aadharNumber,
        bankDetails = @bankDetails,
        emergencyContact = @emergencyContact,
        isActive = @isActive,
        panDocument = @panDocument,
        aadhaarDocument = @aadhaarDocument,
        appointmentLetter = @appointmentLetter,
        documents = @documents,
        salarySlips = @salarySlips,
        currentAddress = @currentAddress,
        permanentAddress = @permanentAddress,
        updatedAt = @updatedAt
      WHERE userId = @userId
    `)

      stmt.run({
        userId,
        employeeNo: data.employeeNo ?? existing.employeeNo ?? null,
        designation: data.designation ?? existing.designation ?? null,
        department: data.department ?? existing.department ?? null,
        dateOfJoining: data.dateOfJoining !== undefined ? normalizeDate(data.dateOfJoining) : existing.dateOfJoining ?? null,
        employmentType: data.employmentType ?? existing.employmentType ?? 'full_time',
        educationDetails: serialize(data.educationDetails, existing.educationDetails ?? []),
        nationalId: data.nationalId ?? existing.nationalId ?? null,
        pfNumber: data.pfNumber ?? existing.pfNumber ?? null,
        yearsOfExperience: data.yearsOfExperience !== undefined ? normalizeNumber(data.yearsOfExperience, null) : (existing.yearsOfExperience ?? null),
        previousWorkplace: data.previousWorkplace ?? existing.previousWorkplace ?? null,
        aadharNumber: data.aadharNumber ?? existing.aadharNumber ?? null,
        bankDetails: serialize(data.bankDetails, existing.bankDetails ?? {}),
        emergencyContact: serialize(data.emergencyContact, existing.emergencyContact ?? {}),
        isActive: data.isActive !== undefined ? (data.isActive ? 1 : 0) : (existing.isActive ? 1 : 0),
        panDocument: data.panDocument !== undefined ? serialize(data.panDocument) : serialize(existing.panDocument),
        aadhaarDocument: data.aadhaarDocument !== undefined ? serialize(data.aadhaarDocument) : serialize(existing.aadhaarDocument),
        appointmentLetter: data.appointmentLetter !== undefined ? serialize(data.appointmentLetter) : serialize(existing.appointmentLetter),
        documents: serialize(data.documents, existing.documents ?? []),
        salarySlips: serialize(data.salarySlips, existing.salarySlips ?? []),
        currentAddress: data.currentAddress ?? existing.currentAddress ?? null,
        permanentAddress: data.permanentAddress ?? existing.permanentAddress ?? null,
        updatedAt: now
      })
    } else {
      // 2. CREATE
      const _id = randomUUID()
      const stmt = db.prepare(`
      INSERT INTO employee_profiles (
        _id, userId, schoolId, employeeNo, designation, department, dateOfJoining, employmentType,
        educationDetails, nationalId, pfNumber, yearsOfExperience, previousWorkplace, aadharNumber,
        bankDetails, emergencyContact, isActive, panDocument, aadhaarDocument, appointmentLetter,
        documents, salarySlips, currentAddress, permanentAddress, createdAt, updatedAt
      ) VALUES (
        @_id, @userId, @schoolId, @employeeNo, @designation, @department, @dateOfJoining, @employmentType,
        @educationDetails, @nationalId, @pfNumber, @yearsOfExperience, @previousWorkplace, @aadharNumber,
        @bankDetails, @emergencyContact, @isActive, @panDocument, @aadhaarDocument, @appointmentLetter,
        @documents, @salarySlips, @currentAddress, @permanentAddress, @createdAt, @updatedAt
      )
    `)

      stmt.run({
        _id,
        userId,
        schoolId: data.schoolId ?? null,
        employeeNo: data.employeeNo ?? null,
        designation: data.designation ?? null,
        department: data.department ?? null,
        dateOfJoining: normalizeDate(data.dateOfJoining),
        employmentType: data.employmentType || 'full_time',
        educationDetails: serialize(data.educationDetails, []),
        nationalId: data.nationalId ?? null,
        pfNumber: data.pfNumber ?? null,
        yearsOfExperience: normalizeNumber(data.yearsOfExperience, null),
        previousWorkplace: data.previousWorkplace ?? null,
        aadharNumber: data.aadharNumber ?? null,
        bankDetails: serialize(data.bankDetails, {}),
        emergencyContact: serialize(data.emergencyContact, {}),
        isActive: data.isActive !== undefined ? (data.isActive ? 1 : 0) : 1,
        panDocument: serialize(data.panDocument, null),
        aadhaarDocument: serialize(data.aadhaarDocument, null),
        appointmentLetter: serialize(data.appointmentLetter, null),
        documents: serialize(data.documents, []),
        salarySlips: serialize(data.salarySlips, []),
        currentAddress: data.currentAddress ?? null,
        permanentAddress: data.permanentAddress ?? null,
        createdAt: now,
        updatedAt: now
      })
    }

    return this.findByUserId(userId)
  },

  delete(userId: string): boolean {
    const result = db.prepare('DELETE FROM employee_profiles WHERE userId = ?').run(userId)
    return result.changes > 0
  },

  parseRow(row: EmployeeProfileRow) {
    return {
      ...row,
      educationDetails: JSON.parse(row.educationDetails),
      bankDetails: JSON.parse(row.bankDetails),
      emergencyContact: JSON.parse(row.emergencyContact),
      documents: JSON.parse(row.documents),
      salarySlips: JSON.parse(row.salarySlips),
      panDocument: row.panDocument ? JSON.parse(row.panDocument) : null,
      aadhaarDocument: row.aadhaarDocument ? JSON.parse(row.aadhaarDocument) : null,
      appointmentLetter: row.appointmentLetter ? JSON.parse(row.appointmentLetter) : null,
      isActive: Boolean(row.isActive)
    }
  }
}