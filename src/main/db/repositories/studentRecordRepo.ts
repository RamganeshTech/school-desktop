// src/main/db/repos/studentRecordRepo.ts
import { randomUUID } from 'crypto'
import { db } from '../../config/db'
import type {
  StudentRecordCreateInput,
  StudentRecordOutput,
  StudentRecordListFilters,
  StudentRecordListItem
} from '../../types/studentrecord.types'

function parseRow(row: any): StudentRecordOutput {
  return {
    ...row,
    feeStructure: JSON.parse(row.feeStructure || '{}'),
    feePaid: JSON.parse(row.feePaid || '{}'),
    dues: JSON.parse(row.dues || '{}'),
    concession: JSON.parse(row.concession || '{}'),
    isActive: !!row.isActive,
    isBusApplicable: !!row.isBusApplicable,
    isFullyPaid: !!row.isFullyPaid,
    unlockedModules: row.unlockedModules ? JSON.parse(row.unlockedModules) : [],
    lastActivationCode: row.lastActivationCode ?? null,
    lastActivationCodeGeneratedAt: row.lastActivationCodeGeneratedAt ?? null,
    lastActivationCodeGeneratedBy: row.lastActivationCodeGeneratedBy ?? null,
  }
}

export const studentRecordRepo = {
  create(input: StudentRecordCreateInput): StudentRecordOutput {
    const _id = randomUUID()
    const now = Date.now()

    db.prepare(
      `
      INSERT INTO student_records (
        _id, schoolId, studentId, studentName, academicYear,
        classId, sectionId, className, sectionName, newOld, rollNumber,
        feeStructure, feePaid, dues, concession,
        isActive, isBusApplicable, isFullyPaid, busPoint, feeStatus,
        createdAt, updatedAt
      ) VALUES (
        @_id, @schoolId, @studentId, @studentName, @academicYear,
        @classId, @sectionId, @className, @sectionName, @newOld, @rollNumber,
        @feeStructure, @feePaid, @dues, @concession,
        @isActive, @isBusApplicable, @isFullyPaid, @busPoint, @feeStatus,
        @createdAt, @updatedAt
      )
    `
    ).run({
      _id,
      schoolId: input.schoolId,
      studentId: input.studentId,
      studentName: input.studentName ?? null,
      academicYear: input.academicYear,
      classId: input.classId ?? null,
      sectionId: input.sectionId ?? null,
      className: input.className ?? null,
      sectionName: input.sectionName ?? null,
      newOld: input.newOld ?? null,
      rollNumber: input.rollNumber ?? null,
      feeStructure: JSON.stringify(input.feeStructure ?? {}),
      feePaid: JSON.stringify(input.feePaid ?? {}),
      dues: JSON.stringify(input.dues ?? {}),
      concession: JSON.stringify(
        input.concession ?? { isApplied: false, type: null, value: 0, inAmount: 0 }
      ),
      isActive: input.isActive ? 1 : 0,
      isBusApplicable: input.isBusApplicable ? 1 : 0,
      isFullyPaid: input.isFullyPaid ? 1 : 0,
      busPoint: input.busPoint ?? null,
      feeStatus: input.feeStatus ?? 'unpaid',
      createdAt: now,
      updatedAt: now
    })

    return this.findById(_id) as StudentRecordOutput
  },

  findById(_id: string): StudentRecordOutput | null {
    const row = db.prepare(`SELECT * FROM student_records WHERE _id = ?`).get(_id)
    return row ? parseRow(row) : null
  },

  findByStudentAndYear(studentId: string, academicYear: string): StudentRecordOutput | null {
    const row = db
      .prepare(`SELECT * FROM student_records WHERE studentId = ? AND academicYear = ?`)
      .get(studentId, academicYear)

    return row ? parseRow(row) : null
  },

  // ------------------------------------------------------------------
  // GET ALL — students LEFT JOIN student_records, so every student in
  // the school shows up even when no record exists yet for the target
  // academic year (the "ghost row" — recordId comes back null).
  // Equivalent of the Mongo $lookup + $unwind(preserveNullAndEmptyArrays)
  // pipeline, done as a plain SQL LEFT JOIN.
  // ------------------------------------------------------------------
  getAllWithRecords(filters: StudentRecordListFilters): {
    data: StudentRecordListItem[]
    total: number
  } {
    const {
      schoolId,
      academicYear,
      page = 1,
      limit = 10,
      search,
      classId,
      sectionId,
      isActive,
      feeStatus,
      isFullyPaid,
      hasConcession,
      hasBusPoint
    } = filters

    const where: string[] = ['s.schoolId = @schoolId']
    const params: Record<string, any> = { schoolId, academicYear }

    // Early filter on the students table (mirrors Mongo's Stage 1 $match)
    if (search) {
      where.push('(s.studentName LIKE @search OR s.srId LIKE @search)')
      params.search = `%${search}%`
    }

    // Post-join filters (mirrors Mongo's Stage 2 postLookupMatch).
    // Note: these only match rows that HAVE a record, same as the Mongo
    // version — a ghost row's sr.* columns are all NULL, so e.g.
    // "sr.classId = @classId" correctly excludes it, matching prior behavior.
    if (classId) {
      where.push('sr.classId = @classId')
      params.classId = classId
    }
    if (sectionId) {
      where.push('sr.sectionId = @sectionId')
      params.sectionId = sectionId
    }
    if (isActive !== undefined) {
      where.push('sr.isActive = @isActive')
      params.isActive = isActive ? 1 : 0
    }
    if (feeStatus) {
      if (feeStatus === 'paid') {
        where.push(`sr.feeStatus = 'paid'`)
      } else {
        // Ghost rows (sr.feeStatus IS NULL) count as "unpaid" too —
        // matches the $ifNull default used in the Mongo $project stage.
        where.push(`(sr.feeStatus IS NULL OR sr.feeStatus != 'paid')`)
      }
    }
    if (isFullyPaid !== undefined) {
      where.push('sr.isFullyPaid = @isFullyPaid')
      params.isFullyPaid = isFullyPaid ? 1 : 0
    }
    if (hasConcession !== undefined) {
      // json_extract needs SQLite's JSON1 extension — bundled by default
      // in better-sqlite3's compiled sqlite3, but worth a quick sanity
      // test in your environment before relying on this filter.
      where.push(`json_extract(sr.concession, '$.isApplied') = @hasConcession`)
      params.hasConcession = hasConcession ? 1 : 0
    }
    if (hasBusPoint !== undefined) {
      where.push(hasBusPoint ? 'sr.busPoint IS NOT NULL' : 'sr.busPoint IS NULL')
    }

    const whereClause = where.length ? `WHERE ${where.join(' AND ')}` : ''

    const baseFrom = `
      FROM students s
      LEFT JOIN student_records sr
        ON sr.studentId = s._id AND sr.academicYear = @academicYear
      ${whereClause}
    `

    const total = (
      db.prepare(`SELECT COUNT(*) as count ${baseFrom}`).get(params) as { count: number }
    ).count

    const offset = (page - 1) * limit
    const rows = db
      .prepare(
        `
        SELECT
          s._id as studentId,
          s.studentName,
          s.srId,
          s.studentImage,
          sr._id as recordId,
          sr.className,
          sr.sectionName,
          sr.isActive as recordIsActive,
          sr.isFullyPaid,
          sr.concession,
          sr.feeStatus
        ${baseFrom}
        ORDER BY s.studentName ASC
        LIMIT @limit OFFSET @offset
      `
      )
      .all({ ...params, limit, offset })

    const data: StudentRecordListItem[] = rows.map((r: any) => ({
      studentId: r.studentId,
      studentName: r.studentName,
      srId: r.srId,
      studentImage: r.studentImage ? JSON.parse(r.studentImage) : null,
      recordId: r.recordId ?? null,
      academicYear,
      className: r.className ?? null,
      sectionName: r.sectionName ?? null,
      isActive: !!r.recordIsActive,
      isFullyPaid: !!r.isFullyPaid,
      hasConcession: r.concession ? !!JSON.parse(r.concession).isApplied : false,
      feeStatus: r.feeStatus ?? 'unpaid'
    }))

    return { data, total }
  },

  // Upsert used by the New/Old type switch. feeStructure/dues are only
  // overwritten when explicitly passed (the "refresh from class fee
  // structure" case) — otherwise the ON CONFLICT branch keeps existing values.
  upsertNewOldType(params: {
    schoolId: string
    studentId: string
    academicYear: string
    newOld: 'new' | 'old'
    feeStructure?: Record<string, number> | null
    dues?: Record<string, number> | null
  }): StudentRecordOutput {
    const now = Date.now()
    const feeStructureJson = params.feeStructure ? JSON.stringify(params.feeStructure) : null
    const duesJson = params.dues ? JSON.stringify(params.dues) : null

    db.prepare(
      `
      INSERT INTO student_records (
        _id, schoolId, studentId, academicYear, newOld,
        feeStructure, feePaid, dues, concession,
        isActive, isBusApplicable, isFullyPaid, feeStatus,
        createdAt, updatedAt
      ) VALUES (
        @_id, @schoolId, @studentId, @academicYear, @newOld,
        COALESCE(@feeStructure, '{}'), '{}', COALESCE(@dues, '{}'), @defaultConcession,
        0, 0, 0, 'unpaid',
        @createdAt, @updatedAt
      )
      ON CONFLICT(studentId, academicYear) DO UPDATE SET
        newOld = excluded.newOld,
        feeStructure = COALESCE(@feeStructure, student_records.feeStructure),
        dues = COALESCE(@dues, student_records.dues),
        updatedAt = @updatedAt
    `
    ).run({
      _id: randomUUID(),
      schoolId: params.schoolId,
      studentId: params.studentId,
      academicYear: params.academicYear,
      newOld: params.newOld,
      feeStructure: feeStructureJson,
      dues: duesJson,
      defaultConcession: JSON.stringify({ isApplied: false, type: null, value: 0, inAmount: 0 }),
      createdAt: now,
      updatedAt: now
    })

    return this.findByStudentAndYear(params.studentId, params.academicYear) as StudentRecordOutput
  },

  // Upsert used by the status toggle. Returns wasCreated so the service can
  // log "create" vs "edit" reliably — more robust than comparing
  // createdAt === updatedAt timestamps, which can collide at millisecond precision.
  upsertStatus(params: {
    schoolId: string
    studentId: string
    academicYear: string
    isActive: boolean
  }): { record: StudentRecordOutput; wasCreated: boolean } {
    const now = Date.now()
    const before = this.findByStudentAndYear(params.studentId, params.academicYear)

    db.prepare(
      `
      INSERT INTO student_records (
        _id, schoolId, studentId, academicYear,
        feeStructure, feePaid, dues, concession,
        isActive, isBusApplicable, isFullyPaid, feeStatus,
        createdAt, updatedAt
      ) VALUES (
        @_id, @schoolId, @studentId, @academicYear,
        '{}', '{}', '{}', @defaultConcession,
        @isActive, 0, 0, 'unpaid',
        @createdAt, @updatedAt
      )
      ON CONFLICT(studentId, academicYear) DO UPDATE SET
        isActive = @isActive,
        updatedAt = @updatedAt
    `
    ).run({
      _id: randomUUID(),
      schoolId: params.schoolId,
      studentId: params.studentId,
      academicYear: params.academicYear,
      isActive: params.isActive ? 1 : 0,
      defaultConcession: JSON.stringify({ isApplied: false, type: null, value: 0, inAmount: 0 }),
      createdAt: now,
      updatedAt: now
    })

    const record = this.findByStudentAndYear(params.studentId, params.academicYear) as StudentRecordOutput
    return { record, wasCreated: !before }
  },

  deleteById(_id: string): StudentRecordOutput | null {
    const existing = this.findById(_id)
    if (!existing) return null
    db.prepare(`DELETE FROM student_records WHERE _id = ?`).run(_id)
    return existing // return what was deleted, same as Mongo's findByIdAndDelete
  },

  findAllBySchool(schoolId: string): StudentRecordOutput[] {
    return db.prepare(`SELECT * FROM student_records WHERE schoolId = ?`).all(schoolId) as StudentRecordOutput[]
  },

  deleteAllBySchool(schoolId: string): number {
    const result = db.prepare(`DELETE FROM student_records WHERE schoolId = ?`).run(schoolId)
    return result.changes
  },


  // Upsert used by class/section assignment. feeStructure/feePaid/dues are
  // intentionally NOT touched here — see TODO in the service. On first
  // insert they default to '{}'; on update they're left exactly as they
  // were, since there's no fee structure source to reset them from yet.
  // feeStructure/feePaid/dues are now REQUIRED — assignStudentToClass always
  // has a valid master fee structure by the time it calls this (it throws
  // earlier otherwise), so there's no "leave untouched" case anymore.
  upsertStudentRecordClassAssignment(params: {
    schoolId: string
    studentId: string
    academicYear: string
    studentName?: string | null
    classId: string
    className?: string | null
    sectionId?: string | null
    sectionName?: string | null
    newOld: string
    rollNumber?: string | null
    feeStructure: Record<string, number>
    feePaid: Record<string, number>
    dues: Record<string, number>
  }): StudentRecordOutput {
    const now = Date.now()
    const defaultConcession = JSON.stringify({
      isApplied: false, type: null, value: 0, inAmount: 0, remark: null, proof: null, approvedBy: null
    })

    db.prepare(
      `
      INSERT INTO student_records (
        _id, schoolId, studentId, academicYear, studentName,
        classId, className, sectionId, sectionName, newOld, rollNumber,
        feeStructure, feePaid, dues, concession,
        isActive, isBusApplicable, isFullyPaid, feeStatus,
        createdAt, updatedAt
      ) VALUES (
        @_id, @schoolId, @studentId, @academicYear, @studentName,
        @classId, @className, @sectionId, @sectionName, @newOld, @rollNumber,
        @feeStructure, @feePaid, @dues, @concession,
        0, 0, 0, 'unpaid',
        @createdAt, @updatedAt
      )
      ON CONFLICT(studentId, academicYear) DO UPDATE SET
        studentName = @studentName,
        classId = @classId,
        className = @className,
        sectionId = @sectionId,
        sectionName = @sectionName,
        newOld = @newOld,
        rollNumber = @rollNumber,
        feeStructure = @feeStructure,
        feePaid = @feePaid,
        dues = @dues,
        concession = @concession,
        isActive = 0,
        updatedAt = @updatedAt
    `
    ).run({
      _id: randomUUID(),
      schoolId: params.schoolId,
      studentId: params.studentId,
      academicYear: params.academicYear,
      studentName: params.studentName ?? null,
      classId: params.classId,
      className: params.className ?? null,
      sectionId: params.sectionId ?? null,
      sectionName: params.sectionName || 'N/A',
      newOld: params.newOld || 'Old',
      rollNumber: params.rollNumber ?? null,
      feeStructure: JSON.stringify(params.feeStructure),
      feePaid: JSON.stringify(params.feePaid),
      dues: JSON.stringify(params.dues),
      concession: defaultConcession,
      createdAt: now,
      updatedAt: now
    })

    return this.findByStudentAndYear(params.studentId, params.academicYear) as StudentRecordOutput
  },

  clearStudentRecordClassAssignment(recordId: string): StudentRecordOutput | null {
    const existing = this.findById(recordId)
    if (!existing) return null

    db.prepare(
      `UPDATE student_records
       SET classId = NULL, sectionId = NULL, className = NULL, sectionName = NULL, updatedAt = @updatedAt
       WHERE _id = @_id`
    ).run({ _id: recordId, updatedAt: Date.now() })

    return this.findById(recordId)
  },


  upsertStudentRecordFeeCollection(params: {
    schoolId: string
    studentId: string
    academicYear: string
    studentName: string | null
    classId: string
    className: string | null
    sectionId: string | null
    sectionName: string
    newOld: string
    isActive: boolean
    feeStructure: Record<string, number>
    feePaid: Record<string, number>
    dues: Record<string, number>
    isBusApplicable: boolean
    busPoint: string | null
    isFullyPaid: boolean
    feeStatus: string | null
  }): StudentRecordOutput {
    const now = Date.now()
    const defaultConcession = JSON.stringify({
      isApplied: false, type: null, value: 0, inAmount: 0, remark: null, proof: null, approvedBy: null
    })

    db.prepare(
      `
      INSERT INTO student_records (
        _id, schoolId, studentId, academicYear, studentName,
        classId, className, sectionId, sectionName, newOld,
        feeStructure, feePaid, dues, concession,
        isActive, isBusApplicable, isFullyPaid, busPoint, feeStatus,
        createdAt, updatedAt
      ) VALUES (
        @_id, @schoolId, @studentId, @academicYear, @studentName,
        @classId, @className, @sectionId, @sectionName, @newOld,
        @feeStructure, @feePaid, @dues, @concession,
        @isActive, @isBusApplicable, @isFullyPaid, @busPoint, @feeStatus,
        @createdAt, @updatedAt
      )
      ON CONFLICT(studentId, academicYear) DO UPDATE SET
        studentName = @studentName,
        classId = @classId,
        className = @className,
        sectionId = @sectionId,
        sectionName = @sectionName,
        newOld = @newOld,
        feeStructure = @feeStructure,
        feePaid = @feePaid,
        dues = @dues,
        isActive = @isActive,
        isBusApplicable = @isBusApplicable,
        isFullyPaid = @isFullyPaid,
        busPoint = @busPoint,
        feeStatus = @feeStatus,
        updatedAt = @updatedAt
    `
    ).run({
      _id: randomUUID(),
      schoolId: params.schoolId,
      studentId: params.studentId,
      academicYear: params.academicYear,
      studentName: params.studentName,
      classId: params.classId,
      className: params.className,
      sectionId: params.sectionId,
      sectionName: params.sectionName,
      newOld: params.newOld,
      feeStructure: JSON.stringify(params.feeStructure),
      feePaid: JSON.stringify(params.feePaid),
      dues: JSON.stringify(params.dues),
      concession: defaultConcession, // only used on INSERT — untouched on conflict since not in SET clause
      isActive: params.isActive ? 1 : 0,
      isBusApplicable: params.isBusApplicable ? 1 : 0,
      isFullyPaid: params.isFullyPaid ? 1 : 0,
      busPoint: params.busPoint,
      feeStatus: params.feeStatus,
      createdAt: now,
      updatedAt: now
    })

    return this.findByStudentAndYear(params.studentId, params.academicYear) as StudentRecordOutput
  },


  applyFeeTransactionRevertToStudentRecord(
    recordId: string,
    feePaid: Record<string, number>,
    dues: Record<string, number>,
    isFullyPaid: boolean,
    feeStatus: string | null
  ): StudentRecordOutput {
    const existing = this.findById(recordId)
    if (!existing) throw new Error('Linked Student Record not found')

    db.prepare(
      `UPDATE student_records
       SET feePaid = @feePaid, dues = @dues, isFullyPaid = @isFullyPaid, feeStatus = @feeStatus, updatedAt = @updatedAt
       WHERE _id = @_id`
    ).run({
      _id: recordId,
      feePaid: JSON.stringify(feePaid),
      dues: JSON.stringify(dues),
      isFullyPaid: isFullyPaid ? 1 : 0,
      feeStatus,
      updatedAt: Date.now()
    })

    return this.findById(recordId) as StudentRecordOutput
  },


  applyConcessionToStudentRecord(
    recordId: string,
    concession: {
      isApplied: boolean
      type: 'amount' | 'percentage'
      value: number
      inAmount: number
      remark: string | null
      proof: unknown | null
      approvedBy: string | null
    }
  ): StudentRecordOutput {
    const existing = this.findById(recordId)
    if (!existing) throw new Error('Student record not found')

    db.prepare(
      `UPDATE student_records
       SET concession = @concession, isFullyPaid = 0, isActive = 0, updatedAt = @updatedAt
       WHERE _id = @_id`
    ).run({
      _id: recordId,
      concession: JSON.stringify(concession),
      updatedAt: Date.now()
    })

    return this.findById(recordId) as StudentRecordOutput
  },

  // Distinct from applyConcessionToStudentRecord — that one (first-time
  // apply) also flips isActive false; this one (editing an existing
  // concession) leaves isActive untouched, matching the source exactly.
  updateStudentRecordConcessionDetails(
    recordId: string,
    concession: {
      isApplied: boolean
      type: 'amount' | 'percentage'
      value: number
      inAmount: number
      remark: string | null
      proof: unknown | null
      approvedBy: string | null
    }
  ): StudentRecordOutput {
    const existing = this.findById(recordId)
    if (!existing) throw new Error('Student Record not found')

    db.prepare(
      `UPDATE student_records SET concession = @concession, isFullyPaid = 0, updatedAt = @updatedAt WHERE _id = @_id`
    ).run({
      _id: recordId,
      concession: JSON.stringify(concession),
      updatedAt: Date.now()
    })

    return this.findById(recordId) as StudentRecordOutput
  },

  // Read-modify-write on just the .proof key, preserving the rest of the
  // concession object (type/value/remark/approvedBy untouched).
  updateStudentRecordConcessionProof(recordId: string, proof: unknown): StudentRecordOutput {
    const existing = this.findById(recordId)
    if (!existing) throw new Error('Record not found')

    const concession = {
      ...existing.concession,
      proof
    }


    db.prepare(
      `UPDATE student_records SET concession = @concession, updatedAt = @updatedAt WHERE _id = @_id`
    ).run({ _id: recordId, concession: JSON.stringify(concession), updatedAt: Date.now() })

    return this.findById(recordId) as StudentRecordOutput
  },

  setStudentRecordConcessionApprover(recordId: string, approverId: string): StudentRecordOutput {
    const existing = this.findById(recordId)
    if (!existing || !existing.concession) throw new Error('Student Record not found.')

    const concession = { ...existing.concession, approvedBy: approverId }

    db.prepare(
      `UPDATE student_records SET concession = @concession, updatedAt = @updatedAt WHERE _id = @_id`
    ).run({ _id: recordId, concession: JSON.stringify(concession), updatedAt: Date.now() })

    return this.findById(recordId) as StudentRecordOutput
  },


  // for the cron

  // Lightweight read for the cron — only what computeFeeStatus needs, not the full record
  findActiveForFeeStatusRecompute(schoolId: string, academicYear: string): { _id: string; dues: Record<string, number>; feeStatus: string | null }[] {
    const rows = db
      .prepare(`SELECT _id, dues, feeStatus FROM student_records WHERE schoolId = ? AND academicYear = ? AND isActive = 1`)
      .all(schoolId, academicYear) as any[]
    return rows.map((r) => ({
      _id: r._id,
      dues: r.dues ? JSON.parse(r.dues) : {},
      feeStatus: r.feeStatus
    }))
  },

  // Only writes rows whose status actually changed — same "check everyone,
  // write only diffs" behavior as the online bulkWrite.
  bulkUpdateFeeStatus(updates: { _id: string; feeStatus: 'paid' | 'unpaid' }[]): number {
    if (updates.length === 0) return 0
    const stmt = db.prepare(`UPDATE student_records SET feeStatus = @feeStatus, updatedAt = @updatedAt WHERE _id = @_id`)
    const runBulk = db.transaction((rows: typeof updates) => {
      const now = Date.now()
      for (const row of rows) {
        stmt.run({ _id: row._id, feeStatus: row.feeStatus, updatedAt: now })
      }
    })
    runBulk(updates)
    return updates.length
  },




  //  for importing the builk amount of student records

  existsForStudentYear(studentId: string, academicYear: string): boolean {
    const row = db
      .prepare(`SELECT 1 FROM student_records WHERE studentId = ? AND academicYear = ?`)
      .get(studentId, academicYear)
    return !!row
  },

  insertRecordsBatch(inputs: StudentRecordCreateInput[]): number {
    const insertMany = db.transaction((rows: StudentRecordCreateInput[]) => {
      let count = 0
      for (const row of rows) {
        this.create(row)
        count++
      }
      return count
    })
    return insertMany(inputs)
  },


  //  update unlcoked moduels 
  updateUnlockedModules(recordId: string, unlockedModules: string[]): void {
    db.prepare(
      `UPDATE student_records SET unlockedModules = @unlockedModules, updatedAt = @updatedAt WHERE _id = @_id`
    ).run({
      _id: recordId,
      unlockedModules: JSON.stringify(unlockedModules),
      updatedAt: Date.now()
    })
  },

  // inside studentRecordRepo object
  updateActivationCode(recordId: string, code: string, generatedBy: string | null): void {
    db.prepare(
      `UPDATE student_records SET
            lastActivationCode = @code,
            lastActivationCodeGeneratedAt = @generatedAt,
            lastActivationCodeGeneratedBy = @generatedBy,
            updatedAt = @updatedAt
         WHERE _id = @_id`
    ).run({
      _id: recordId,
      code,
      generatedAt: Date.now(),
      generatedBy,
      updatedAt: Date.now()
    })
  }
}