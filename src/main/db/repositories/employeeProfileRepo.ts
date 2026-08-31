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
  findByUserId(userId: string): any | null {
    const row = db.prepare('SELECT * FROM employee_profiles WHERE userId = ?').get(userId) as EmployeeProfileRow | undefined
    if (!row) return null
    return this.parseRow(row)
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

  upsert(userId: string, data: any): any {
    const existing = this.findByUserId(userId)
    const now = Date.now()

    if (existing) {
      // Update
      const stmt = db.prepare(`
        UPDATE employee_profiles SET
          employeeNo = @employeeNo, designation = @designation, department = @department,
          dateOfJoining = @dateOfJoining, employmentType = @employmentType,
          educationDetails = @educationDetails, nationalId = @nationalId, pfNumber = @pfNumber,
          yearsOfExperience = @yearsOfExperience, previousWorkplace = @previousWorkplace,
          aadharNumber = @aadharNumber, bankDetails = @bankDetails, emergencyContact = @emergencyContact,
          isActive = @isActive, panDocument = @panDocument, aadhaarDocument = @aadhaarDocument,
          appointmentLetter = @appointmentLetter, documents = @documents, salarySlips = @salarySlips,
          currentAddress = @currentAddress, permanentAddress = @permanentAddress, updatedAt = @updatedAt
        WHERE userId = @userId
      `)
      
      stmt.run({
        ...existing,
        ...data,
        educationDetails: data.educationDetails ? JSON.stringify(data.educationDetails) : JSON.stringify(existing.educationDetails),
        bankDetails: data.bankDetails ? JSON.stringify(data.bankDetails) : JSON.stringify(existing.bankDetails),
        emergencyContact: data.emergencyContact ? JSON.stringify(data.emergencyContact) : JSON.stringify(existing.emergencyContact),
        panDocument: data.panDocument !== undefined ? (data.panDocument ? JSON.stringify(data.panDocument) : null) : existing.panDocument ? JSON.stringify(existing.panDocument) : null,
        aadhaarDocument: data.aadhaarDocument !== undefined ? (data.aadhaarDocument ? JSON.stringify(data.aadhaarDocument) : null) : existing.aadhaarDocument ? JSON.stringify(existing.aadhaarDocument) : null,
        appointmentLetter: data.appointmentLetter !== undefined ? (data.appointmentLetter ? JSON.stringify(data.appointmentLetter) : null) : existing.appointmentLetter ? JSON.stringify(existing.appointmentLetter) : null,
        documents: data.documents ? JSON.stringify(data.documents) : JSON.stringify(existing.documents),
        salarySlips: data.salarySlips ? JSON.stringify(data.salarySlips) : JSON.stringify(existing.salarySlips),
        isActive: data.isActive !== undefined ? (data.isActive ? 1 : 0) : existing.isActive,
        userId,
        updatedAt: now
      })
    } else {
      // Create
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
        _id, userId, schoolId: data.schoolId,
        employeeNo: data.employeeNo || null, designation: data.designation || null,
        department: data.department || null, dateOfJoining: data.dateOfJoining || null,
        employmentType: data.employmentType || 'full_time',
        educationDetails: JSON.stringify(data.educationDetails || []),
        nationalId: data.nationalId || null, pfNumber: data.pfNumber || null,
        yearsOfExperience: data.yearsOfExperience || null, previousWorkplace: data.previousWorkplace || null,
        aadharNumber: data.aadharNumber || null,
        bankDetails: JSON.stringify(data.bankDetails || {}),
        emergencyContact: JSON.stringify(data.emergencyContact || {}),
        isActive: data.isActive !== undefined ? (data.isActive ? 1 : 0) : 1,
        panDocument: data.panDocument ? JSON.stringify(data.panDocument) : null,
        aadhaarDocument: data.aadhaarDocument ? JSON.stringify(data.aadhaarDocument) : null,
        appointmentLetter: data.appointmentLetter ? JSON.stringify(data.appointmentLetter) : null,
        documents: JSON.stringify(data.documents || []),
        salarySlips: JSON.stringify(data.salarySlips || []),
        currentAddress: data.currentAddress || null, permanentAddress: data.permanentAddress || null,
        createdAt: now, updatedAt: now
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