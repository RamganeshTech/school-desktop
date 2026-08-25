// src/main/db/repos/feeStructureConfigRepo.ts
import { randomUUID } from 'crypto'
import { db } from '../../../config/db'
import type { FeeHeadConfigItem, FeeStructureConfigOutput } from '../../../types/feeStructureConfig.types'

function parseFeeStructureConfigRow(row: any): FeeStructureConfigOutput {
  return {
    ...row,
    feeHeads: row.feeHeads ? JSON.parse(row.feeHeads) : [],
    isActive: !!row.isActive
  }
}

export const feeStructureConfigRepo = {
  findFeeStructureConfigBySchool(schoolId: string): FeeStructureConfigOutput | null {
    const row = db.prepare(`SELECT * FROM fee_structure_config WHERE schoolId = ?`).get(schoolId)
    return row ? parseFeeStructureConfigRow(row) : null
  },

  // One config per school (unique index), so this is a real upsert —
  // sanitized feeHeads are the caller's responsibility (service validates).
  upsertFeeStructureConfig(params: {
    schoolId: string
    feeHeads: FeeHeadConfigItem[]
    isActive: boolean
  }): FeeStructureConfigOutput {
    const now = Date.now()
    const feeHeadsJson = JSON.stringify(params.feeHeads)

    db.prepare(
      `
      INSERT INTO fee_structure_config (
        _id, schoolId, feeHeads, isActive, createdAt, updatedAt
      ) VALUES (
        @_id, @schoolId, @feeHeads, @isActive, @createdAt, @updatedAt
      )
      ON CONFLICT(schoolId) DO UPDATE SET
        feeHeads = @feeHeads,
        isActive = @isActive,
        updatedAt = @updatedAt
    `
    ).run({
      _id: randomUUID(),
      schoolId: params.schoolId,
      feeHeads: feeHeadsJson,
      isActive: params.isActive ? 1 : 0,
      createdAt: now,
      updatedAt: now
    })

    return this.findFeeStructureConfigBySchool(params.schoolId) as FeeStructureConfigOutput
  }
}