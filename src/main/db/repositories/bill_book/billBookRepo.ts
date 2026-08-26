// src/main/db/repos/billBookRepo.ts
import { randomUUID } from 'crypto'
import { db } from '../../../config/db'
import type { BillBookCreateInput, BillBookOutput, BillBookUpdateInput } from '../../../types/billbook.types'

function parseBillBookRow(row: any): BillBookOutput {
  return { ...row, isActive: !!row.isActive }
}

export const billBookRepo = {
  createBillBook(input: BillBookCreateInput): BillBookOutput {
    const _id = randomUUID()
    const now = Date.now()

    db.prepare(
      `
      INSERT INTO bill_books (
        _id, schoolId, academicYear, bookName, billNumber,
        isActive, createdBy, createdAt, updatedAt
      ) VALUES (
        @_id, @schoolId, @academicYear, @bookName, @billNumber,
        @isActive, @createdBy, @createdAt, @updatedAt
      )
    `
    ).run({
      _id,
      schoolId: input.schoolId,
      academicYear: input.academicYear ?? null,
      bookName: input.bookName,
      billNumber: input.billNumber,
      isActive: input.isActive ? 1 : 0,
      createdBy: input.createdBy,
      createdAt: now,
      updatedAt: now
    })

    return this.findBillBookById(_id) as BillBookOutput
  },

  findBillBookById(_id: string): BillBookOutput | null {
    const row = db.prepare(`SELECT * FROM bill_books WHERE _id = ?`).get(_id)
    return row ? parseBillBookRow(row) : null
  },

  findAllBillBooksBySchool(schoolId: string): BillBookOutput[] {
    const rows = db
      .prepare(`SELECT * FROM bill_books WHERE schoolId = ? ORDER BY createdAt DESC`)
      .all(schoolId)
    return rows.map(parseBillBookRow)
  },

  findActiveBillBookForSchool(schoolId: string): BillBookOutput | null {
    const row = db.prepare(`SELECT * FROM bill_books WHERE schoolId = ? AND isActive = 1 LIMIT 1`).get(schoolId)
    return row ? parseBillBookRow(row) : null
  },

  // Scope is caller-controlled on purpose — createBillBook passes an
  // academicYear, updateBillBook's activation branch passes null to match
  // the (possibly unintentional) whole-school scope in the source. See the
  // flagged inconsistency — don't "fix" one call site without the other.
  deactivateAllBillBooksForSchool(schoolId: string, academicYear: string | null): void {
    const now = Date.now()
    if (academicYear) {
      db.prepare(
        `UPDATE bill_books SET isActive = 0, updatedAt = @now WHERE schoolId = @schoolId AND academicYear = @academicYear`
      ).run({ now, schoolId, academicYear })
    } else {
      db.prepare(`UPDATE bill_books SET isActive = 0, updatedAt = @now WHERE schoolId = @schoolId`).run({
        now,
        schoolId
      })
    }
  },

  countActiveBillBooks(schoolId: string, academicYear: string | null, excludeId?: string): number {
    let query = `SELECT COUNT(*) as count FROM bill_books WHERE schoolId = @schoolId AND isActive = 1`
    const params: Record<string, any> = { schoolId }

    if (academicYear) {
      query += ` AND academicYear = @academicYear`
      params.academicYear = academicYear
    }
    if (excludeId) {
      query += ` AND _id != @excludeId`
      params.excludeId = excludeId
    }

    return (db.prepare(query).get(params) as { count: number }).count
  },

  updateBillBookFields(_id: string, patch: BillBookUpdateInput): BillBookOutput {
    const setClauses: string[] = []
    const params: Record<string, any> = { _id, updatedAt: Date.now() }

    if (patch.bookName !== undefined) {
      setClauses.push('bookName = @bookName')
      params.bookName = patch.bookName
    }
    if (patch.isActive !== undefined) {
      setClauses.push('isActive = @isActive')
      params.isActive = patch.isActive ? 1 : 0
    }
    if (patch.billNumber !== undefined) {
      setClauses.push('billNumber = @billNumber')
      params.billNumber = patch.billNumber
    }

    if (setClauses.length === 0) return this.findBillBookById(_id) as BillBookOutput

    setClauses.push('updatedAt = @updatedAt')
    db.prepare(`UPDATE bill_books SET ${setClauses.join(', ')} WHERE _id = @_id`).run(params)

    return this.findBillBookById(_id) as BillBookOutput
  },

  deleteBillBookById(_id: string): BillBookOutput | null {
    const existing = this.findBillBookById(_id)
    if (!existing) return null
    db.prepare(`DELETE FROM bill_books WHERE _id = ?`).run(_id)
    return existing
  }
}