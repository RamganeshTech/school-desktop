// src/main/db/repositories/classRepo.ts
import { db } from '../../config/db'
import { randomUUID } from 'crypto'

export interface ClassRow {
  _id: string
  schoolId: string
  name: string
  order: number
  hasSections: number
  classTeacherId: string
  createdAt: number
  updatedAt: number
}

export interface ClassCreateInput {
  schoolId: string
  name: string
  order?: number
  hasSections?: boolean
  classTeacherId?: string[]
}

export interface ClassUpdateInput {
  name?: string
  order?: number
  hasSections?: boolean
}

export interface ClassOutput {
  _id: string
  schoolId: string
  name: string
  order: number
  hasSections: boolean
  classTeacherId: string[]
  createdAt: number
  updatedAt: number
}

function mapRow(row: ClassRow): ClassOutput {
  return {
    _id: row._id,
    schoolId: row.schoolId,
    name: row.name,
    order: row.order,
    hasSections: Boolean(row.hasSections),
    classTeacherId: row.classTeacherId ? JSON.parse(row.classTeacherId) : [],
    createdAt: row.createdAt,
    updatedAt: row.updatedAt
  }
}

export const classRepo = {
  create(input: ClassCreateInput): ClassOutput {
    const _id = randomUUID()
    const now = Date.now()

    db.prepare(
      `
      INSERT INTO classes (
        _id, schoolId, name, "order", hasSections, classTeacherId, createdAt, updatedAt
      ) VALUES (
        @_id, @schoolId, @name, @order, @hasSections, @classTeacherId, @createdAt, @updatedAt
      )
    `
    ).run({
      _id,
      schoolId: input.schoolId,
      name: input.name,
      order: input.order ?? 0,
      hasSections: input.hasSections === false ? 0 : 1,
      classTeacherId: JSON.stringify(input.classTeacherId ?? []),
      createdAt: now,
      updatedAt: now
    })

    return this.findById(_id) as ClassOutput
  },

  update(id: string, input: ClassUpdateInput): ClassOutput | null {
    const existing = db.prepare('SELECT * FROM classes WHERE _id = ?').get(id) as
      | ClassRow
      | undefined
    if (!existing) return null

    db.prepare(
      `
      UPDATE classes SET
        name = @name,
        "order" = @order,
        hasSections = @hasSections,
        updatedAt = @updatedAt
      WHERE _id = @_id
    `
    ).run({
      _id: id,
      name: input.name ?? existing.name,
      order: input.order ?? existing.order,
      hasSections:
        input.hasSections === undefined ? existing.hasSections : input.hasSections ? 1 : 0,
      updatedAt: Date.now()
    })

    return this.findById(id)
  },

  findById(id: string): ClassOutput | null {
    const row = db.prepare('SELECT * FROM classes WHERE _id = ?').get(id) as ClassRow | undefined
    return row ? mapRow(row) : null
  },

  findAll(schoolId: string): ClassOutput[] {
    const rows = db
      .prepare('SELECT * FROM classes WHERE schoolId = ? ORDER BY "order" ASC, name ASC')
      .all(schoolId) as ClassRow[]
    return rows.map(mapRow)
  },

  delete(id: string): boolean {
    const result = db.prepare('DELETE FROM classes WHERE _id = ?').run(id)
    return result.changes > 0
  }
}