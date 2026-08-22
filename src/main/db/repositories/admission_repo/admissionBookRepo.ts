// src/main/db/repositories/admissionBookRepo.ts
import { randomUUID } from 'crypto'
import { db } from '../../../config/db'

export interface AdmissionBookRow {
    _id: string
    schoolId: string
    academicYear: string
    bookName: string
    formNumber: string
    isActive: number
    createdBy: string
    createdAt: string
    updatedAt: string
    createdByName?: string | null
}

export interface AdmissionBookInput {
    schoolId: string
    academicYear: string
    bookName: string
    startingFormNumber: string
    createdBy: string
    isActive?: boolean
}

export interface AdmissionBookOutput {
    _id: string
    schoolId: string
    academicYear: string
    bookName: string
    formNumber: string
    isActive: boolean
    createdBy: {
        _id: string
        userName: string | null
    }
    createdAt: string
    updatedAt: string
}

function mapRow(row: AdmissionBookRow): AdmissionBookOutput {
    return {
        _id: row._id,
        schoolId: row.schoolId,
        academicYear: row.academicYear,
        bookName: row.bookName,
        formNumber: row.formNumber,
        isActive: Boolean(row.isActive),
        createdBy: {
            _id: row.createdBy,
            userName: row.createdByName ?? null
        },
        createdAt: row.createdAt,
        updatedAt: row.updatedAt
    }
}

export const admissionBookRepo = {
    create(input: AdmissionBookInput): AdmissionBookOutput {

          console.log('=== admissionBookRepo.create input ===', input)

          
        const id = randomUUID()
        const now = new Date().toISOString()
        const isActive = input.isActive ? 1 : 0

        const createTransaction = db.transaction(() => {
            // If setting to active, deactivate all other books for this school & academic year
            if (isActive === 1) {
                db.prepare(
                    `UPDATE admission_books 
           SET isActive = 0, updatedAt = ? 
           WHERE schoolId = ? AND academicYear = ?`
                ).run(now, input.schoolId, input.academicYear)
            }

            db.prepare(
                `INSERT INTO admission_books (
    _id, schoolId, academicYear, bookName, formNumber, isActive, createdBy, createdAt, updatedAt
  ) VALUES (
    @_id, @schoolId, @academicYear, @bookName, @formNumber, @isActive, @createdBy, @createdAt, @updatedAt
  )`
            ).run({
                _id: id,
                schoolId: input.schoolId,
                academicYear: input.academicYear,
                bookName: input.bookName,
                formNumber: input.startingFormNumber.trim(),
                isActive,
                createdBy: input.createdBy,
                createdAt: now,
                updatedAt: now
            })
        })

        createTransaction()
        return this.findById(id) as AdmissionBookOutput
    },

    getAllBySchool(schoolId: string): AdmissionBookOutput[] {
        const rows = db
            .prepare(
                `SELECT b.*, u.userName as createdByName
         FROM admission_books b
         LEFT JOIN users u ON b.createdBy = u._id
         WHERE b.schoolId = ?
         ORDER BY b.createdAt DESC`
            )
            .all(schoolId) as AdmissionBookRow[]

        return rows.map(mapRow)
    },

    findById(id: string): AdmissionBookOutput | null {
        const row = db
            .prepare(
                `SELECT b.*, u.userName as createdByName
         FROM admission_books b
         LEFT JOIN users u ON b.createdBy = u._id
         WHERE b._id = ?`
            )
            .get(id) as AdmissionBookRow | undefined

        return row ? mapRow(row) : null
    },

    getActiveBook(schoolId: string, academicYear: string): AdmissionBookOutput | null {
        const row = db
            .prepare(
                `SELECT b.*, u.userName as createdByName
         FROM admission_books b
         LEFT JOIN users u ON b.createdBy = u._id
         WHERE b.schoolId = ? AND b.academicYear = ? AND b.isActive = 1
         LIMIT 1`
            )
            .get(schoolId, academicYear) as AdmissionBookRow | undefined

        return row ? mapRow(row) : null
    },

    countOtherActiveBooks(schoolId: string, academicYear: string, excludeId: string): number {
        const result = db
            .prepare(
                `SELECT COUNT(*) as count 
         FROM admission_books 
         WHERE schoolId = ? AND academicYear = ? AND isActive = 1 AND _id != ?`
            )
            .get(schoolId, academicYear, excludeId) as { count: number }

        return result?.count ?? 0
    },

    update(id: string, updates: { bookName?: string; isActive?: boolean }): AdmissionBookOutput | null {
        const existing = this.findById(id)
        if (!existing) return null

        const now = new Date().toISOString()

        const updateTransaction = db.transaction(() => {
            if (updates.isActive === true) {
                db.prepare(
                    `UPDATE admission_books 
           SET isActive = 0, updatedAt = ? 
           WHERE schoolId = ? AND academicYear = ?`
                ).run(now, existing.schoolId, existing.academicYear)
            }

            db.prepare(
                `UPDATE admission_books SET
          bookName = @bookName,
          isActive = @isActive,
          updatedAt = @updatedAt
         WHERE _id = @_id`
            ).run({
                _id: id,
                bookName: updates.bookName ?? existing.bookName,
                isActive: updates.isActive !== undefined ? (updates.isActive ? 1 : 0) : existing.isActive ? 1 : 0,
                updatedAt: now
            })
        })

        updateTransaction()
        return this.findById(id)
    },

    updateFormNumber(id: string, newFormNumber: string): AdmissionBookOutput | null {
        const now = new Date().toISOString()
        const result = db
            .prepare(
                `UPDATE admission_books 
         SET formNumber = ?, updatedAt = ? 
         WHERE _id = ?`
            )
            .run(newFormNumber.trim(), now, id)

        if (result.changes === 0) return null
        return this.findById(id)
    },

    delete(id: string): boolean {
        const result = db.prepare('DELETE FROM admission_books WHERE _id = ?').run(id)
        return result.changes > 0
    }
}