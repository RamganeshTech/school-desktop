// src/main/db/repositories/sectionRepo.ts
import { db } from '../../config/db'
import { randomUUID } from 'crypto'

export interface SectionRow {
  _id: string
  schoolId: string
  classId: string
  name: string
  classTeacherId: string
  roomNumber: string | null
  capacity: number | null
  createdAt: number
  updatedAt: number
}

export interface SectionCreateInput {
  schoolId: string
  classId: string
  name: string
  classTeacherId?: string[]
  roomNumber?: string | null
  capacity?: number | null
}

export interface SectionUpdateInput {
  name?: string
  roomNumber?: string | null
  capacity?: number | null
}

export interface SectionOutput {
  _id: string
  schoolId: string
  classId: string
  name: string
  classTeacherId: string[]
  roomNumber: string | null
  capacity: number | null
  createdAt: number
  updatedAt: number
}

function mapRow(row: SectionRow): SectionOutput {
  return {
    _id: row._id,
    schoolId: row.schoolId,
    classId: row.classId,
    name: row.name,
    classTeacherId: row.classTeacherId ? JSON.parse(row.classTeacherId) : [],
    roomNumber: row.roomNumber,
    capacity: row.capacity,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt
  }
}

export const sectionRepo = {
  create(input: SectionCreateInput): SectionOutput {
    const _id = randomUUID()
    const now = Date.now()

    db.prepare(
      `
      INSERT INTO sections (
        _id, schoolId, classId, name, classTeacherId, roomNumber, capacity, createdAt, updatedAt
      ) VALUES (
        @_id, @schoolId, @classId, @name, @classTeacherId, @roomNumber, @capacity, @createdAt, @updatedAt
      )
    `
    ).run({
      _id,
      schoolId: input.schoolId,
      classId: input.classId,
      name: input.name,
      classTeacherId: JSON.stringify(input.classTeacherId ?? []),
      roomNumber: input.roomNumber ?? null,
      capacity: input.capacity ?? null,
      createdAt: now,
      updatedAt: now
    })

    return this.findById(_id) as SectionOutput
  },

  update(id: string, input: SectionUpdateInput): SectionOutput | null {
    const existing = db.prepare('SELECT * FROM sections WHERE _id = ?').get(id) as
      | SectionRow
      | undefined
    if (!existing) return null

    db.prepare(
      `
      UPDATE sections SET
        name = @name,
        roomNumber = @roomNumber,
        capacity = @capacity,
        updatedAt = @updatedAt
      WHERE _id = @_id
    `
    ).run({
      _id: id,
      name: input.name ?? existing.name,
      roomNumber: input.roomNumber !== undefined ? input.roomNumber : existing.roomNumber,
      capacity: input.capacity !== undefined ? input.capacity : existing.capacity,
      updatedAt: Date.now()
    })

    return this.findById(id)
  },

  findById(id: string): SectionOutput | null {
    const row = db.prepare('SELECT * FROM sections WHERE _id = ?').get(id) as
      | SectionRow
      | undefined
    return row ? mapRow(row) : null
  },

  findAllByClass(classId: string): SectionOutput[] {
    const rows = db
      .prepare('SELECT * FROM sections WHERE classId = ? ORDER BY name ASC')
      .all(classId) as SectionRow[]
    return rows.map(mapRow)
  },

  delete(id: string): boolean {
    const result = db.prepare('DELETE FROM sections WHERE _id = ?').run(id)
    return result.changes > 0
  }
}