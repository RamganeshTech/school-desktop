// src/main/db/repos/feeStructureRepo.ts
import { randomUUID } from 'crypto'
import { db } from '../../../config/db'
import type { FeeStructureOutput } from '../../../types/feeStructure.types'

function parseFeeStructureRow(row: any): FeeStructureOutput {
  return {
    ...row,
    feeHeads: row.feeHeads ? JSON.parse(row.feeHeads) : {}
  }
}

export const feeStructureRepo = {
  findFeeStructureByClassAndType(
    schoolId: string,
    classId: string,
    type: 'old' | 'new'
  ): FeeStructureOutput | null {
    const row = db
      .prepare(`SELECT * FROM fee_structures WHERE schoolId = ? AND classId = ? AND type = ?`)
      .get(schoolId, classId, type)
    return row ? parseFeeStructureRow(row) : null
  },

  findAllFeeStructuresByClass(schoolId: string, classId: string): FeeStructureOutput[] {
    const rows = db
      .prepare(`SELECT * FROM fee_structures WHERE schoolId = ? AND classId = ?`)
      .all(schoolId, classId)
    return rows.map(parseFeeStructureRow)
  },

  findFeeStructureById(_id: string): FeeStructureOutput | null {
    const row = db.prepare(`SELECT * FROM fee_structures WHERE _id = ?`).get(_id)
    return row ? parseFeeStructureRow(row) : null
  },

  // Real upsert against the (schoolId, classId, type) unique index —
  // relies on the constraint added in the migration, see flagged note.
  upsertFeeStructure(params: {
    schoolId: string
    classId: string
    type: 'old' | 'new'
    feeHeads: Record<string, number>
    totalAmount: number
  }): FeeStructureOutput {
    const now = Date.now()
    const feeHeadsJson = JSON.stringify(params.feeHeads)

    db.prepare(
      `
      INSERT INTO fee_structures (
        _id, schoolId, classId, type, feeHeads, totalAmount, createdAt, updatedAt
      ) VALUES (
        @_id, @schoolId, @classId, @type, @feeHeads, @totalAmount, @createdAt, @updatedAt
      )
      ON CONFLICT(schoolId, classId, type) DO UPDATE SET
        feeHeads = @feeHeads,
        totalAmount = @totalAmount,
        updatedAt = @updatedAt
    `
    ).run({
      _id: randomUUID(),
      schoolId: params.schoolId,
      classId: params.classId,
      type: params.type,
      feeHeads: feeHeadsJson,
      totalAmount: params.totalAmount,
      createdAt: now,
      updatedAt: now
    })

    return this.findFeeStructureByClassAndType(params.schoolId, params.classId, params.type) as FeeStructureOutput
  },

  deleteFeeStructureById(_id: string): FeeStructureOutput | null {
    const existing = this.findFeeStructureById(_id)
    if (!existing) return null
    db.prepare(`DELETE FROM fee_structures WHERE _id = ?`).run(_id)
    return existing
  }
}