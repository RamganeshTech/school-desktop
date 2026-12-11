// src/main/services/studentRecordService.ts

import { feeStructureConfigRepo } from '../db/repositories/fee_structure/feeStructureConfigRepo'
import { feeStructureRepo } from '../db/repositories/fee_structure/feeStructureRepo'
import { schoolRepo } from '../db/repositories/schoolRepo'
import { studentRecordRepo } from '../db/repositories/studentRecordRepo'
import { studentRepo } from '../db/repositories/studentRepo'
import { ApplyConcessionPayload, ProofFileInput } from '../types/feeCollection.types'
import { ApproveConcessionPayload, AssignStudentToClassPayload, ConcessionData, GetAllStudentRecordsPayload, GetStudentRecordPayload, RevertFeeTransactionPayload, StudentRecordCreateInput, StudentRecordOutput, UpdateConcessionDetailsPayload, UploadConcessionProofPayload } from '../types/studentrecord.types'

import { db } from '../config/db'
import { billBookRepo } from '../db/repositories/bill_book/billBookRepo'
import { billRecordRepo } from '../db/repositories/bill_book/billRecordRepo'
import { classRepo } from '../db/repositories/classRepo'
import { feeTransactionRepo } from '../db/repositories/feeTransactionRepo'
import { sectionRepo } from '../db/repositories/sectionRepo'
import { CollectFeePayload, CollectFeeResult, } from '../types/feeCollection.types'
// import { busRouteRepo } from '../db/repos/busRouteRepo' // TODO: bus_routes table doesn't exist yet
// import { financeLedgerService } from './financeLedgerService' // TODO: finance_ledger table doesn't exist yet
import { getNextAlphanumericSequence } from '../utils/sequenceUtils'
import { fileStorageService, StoredFile } from './fileStorageService'

import crypto from 'crypto'
import ExcelJS from 'exceljs'
import fs from 'fs'
import { userRepo } from '../db/repositories/userRepo'
import { financeLedgerService } from './financeLedgerService'
import { busRouteRepo } from '../db/repositories/bus/busRouteRepo'
import { FeeTransactionOutput } from '../types/feeTransaction.types'

export interface ImportStudentRecordsPayload {
  schoolId: string
  academicYear?: string   // fallback when a row's own academicYear column is blank
  filePath: string
}

export interface ImportRecordRowError {
  row: number
  studentName?: string
  reason: string
}

export interface ImportRecordSummary {
  totalRows: number
  insertedCount: number
  skippedCount: number
  errors: ImportRecordRowError[]
}



// Any header written as "<bucket>.<key>" or "<bucket>v1.<key>" collapses into
// the same flat offline column — v1 vs legacy is a Mongo migration artifact
// that doesn't exist in this schema.
function resolveBucket(prefix: string): 'feeStructure' | 'feePaid' | 'dues' | 'concession' | null {
  const normalized = prefix.replace(/v1$/, '')
  if (normalized === 'feeStructure') return 'feeStructure'
  if (normalized === 'feePaid') return 'feePaid'
  if (normalized === 'dues') return 'dues'
  if (normalized === 'concession') return 'concession'
  return null
}

const CONCESSION_KEYS = new Set(['isApplied', 'type', 'value', 'inAmount', 'remark'])


const DIRECT_FIELDS = new Set([
  'studentId', 'studentName', 'academicYear', 'classId', 'sectionId',
  'className', 'sectionName', 'newOld', 'rollNumber',
  'isActive', 'isBusApplicable', 'isFullyPaid', 'busPoint', 'feeStatus'
])

// ── constants, ported directly (pure, no DB dependency) ──
const BUS_FEE_HEADS = ['bus first term', 'bus second term', 'bus third term'] as const
type BusHead = (typeof BUS_FEE_HEADS)[number]

const BUS_TERM_MAP: Record<BusHead, TermKey> = {
  'bus first term': 'firstTerm',
  'bus second term': 'secondTerm',
  'bus third term': 'thirdTerm'
}

const TERM_KEYS = ['firstTerm', 'secondTerm', 'thirdTerm'] as const
type TermKey = (typeof TERM_KEYS)[number]

// ── bus fee allocation — WRITTEN, but disabled per instruction ──
// bus_routes table doesn't exist offline yet. Currently a no-op that just
// records the flag/point without injecting bus fee heads (since there's no
// route.feeAmount to inject). Real logic is below, commented out, ready to
// enable once bus_routes + a repo exist.
// function applyBusFeeAllocation(
//   state: {
//     feeStructure: Record<string, number>
//     feePaid: Record<string, number>
//     isBusApplicable: boolean
//     busPoint: string | null
//   },
//   isBusApplicable: boolean,
//   busPoint: string | null
// ): void {
//   if (!isBusApplicable) {
//     state.isBusApplicable = false
//     return
//   }

//   // Ignored for now — just persist the flag/point, no fee heads injected.
//   state.isBusApplicable = true
//   state.busPoint = busPoint

//   // ---- Real logic, ready once bus_routes exists offline ----
//   // if (!busPoint) throw new Error('busPoint is required when isBusApplicable is true')
//   // const route = busRouteRepo.findById(busPoint)
//   // if (!route) throw new Error('Bus route not found for given busPoint')
//   // if (!route.feeAmount || route.feeAmount <= 0) throw new Error('Bus route has no valid feeAmount configured')
//   // const termAmount = Number(route.feeAmount)
//   // for (const head of BUS_FEE_HEADS) {
//   //   const alreadyExists = head in state.feeStructure
//   //   state.feeStructure[head] = termAmount
//   //   if (!alreadyExists) state.feePaid[head] = 0
//   // }
// }

function applyBusFeeAllocation(
  state: {
    feeStructure: Record<string, number>
    feePaid: Record<string, number>
    isBusApplicable: boolean
    busPoint: string | null
  },
  isBusApplicable: boolean,
  busPoint: string | null
): void {
  if (!isBusApplicable) {
    // NOTE: existing bus heads are NOT stripped if bus is turned off later —
    // matches online's exact behavior (preserves dues/paid history).
    state.isBusApplicable = false
    return
  }

  if (!busPoint) throw new Error('busPoint is required when isBusApplicable is true')

  const route = busRouteRepo.findById(busPoint)
  if (!route) throw new Error('Bus route not found for given busPoint')
  // if (!route.feeAmount || route.feeAmount <= 0) {
  //   throw new Error('Bus route has no valid feeAmount configured')
  // }

  // Allow 0 as a valid fee. If null/undefined, default to 0 instead of crashing.
  const termAmount = typeof route.feeAmount === 'number' && !isNaN(route.feeAmount)
    ? Math.max(0, route.feeAmount)
    : 0

  // const termAmount = Number(route.feeAmount)

  for (const head of BUS_FEE_HEADS) {
    const alreadyExists = head in state.feeStructure
    state.feeStructure[head] = termAmount   // structure always synced to current route amount
    if (!alreadyExists) state.feePaid[head] = 0   // paid only initialized once, never reset
  }

  state.isBusApplicable = true
  state.busPoint = busPoint
}

// ── term-aware fee status, pure function, ported directly ──
// Simpler than the Mongo version: dues is always a plain object offline,
// no Map/dot-notation branching needed.
export function computeFeeStatus(
  feeHeadsConfig: { feeHead: string; associatedTerm: string | null; isTerm: boolean }[],
  duesMap: Record<string, number>,
  academicTermDates: any[] | undefined,
  academicYear: string
): 'paid' | 'unpaid' | null {
  const yearEntry = academicTermDates?.find((t: any) => t.academicYear === academicYear)
  if (!yearEntry) return null

  let anyTermActive = false
  let anyActiveTermUnpaid = false

  for (const termKey of TERM_KEYS) {
    const termStartDate = yearEntry[termKey]
    if (!termStartDate) continue

    const isActive = new Date(termStartDate) <= new Date()
    if (!isActive) continue

    anyTermActive = true

    const headsForThisTerm = feeHeadsConfig
      .filter((h) => h.isTerm && h.associatedTerm === termKey)
      .map((h) => h.feeHead)

    for (const head of headsForThisTerm) {
      if (Number(duesMap[head] || 0) > 0) {
        anyActiveTermUnpaid = true
        break
      }
    }
    if (anyActiveTermUnpaid) break
  }

  if (!anyTermActive) return null
  return anyActiveTermUnpaid ? 'unpaid' : 'paid'
}




function packUnlockCode(params: {
  schoolCode: string
  srId: string
  studentName: string
  academicYear: string      // full string, e.g. "2026-2027"
  className: string         // any text — "I", "Grade 1", "1", etc.
  sectionName: string       // any text, no longer limited to a single char
  newOld: 'new' | 'old'
  moduleBitmask: number
  identitySource: string
  privateKeyPem: string
}): string {
  const newOldByte = params.newOld === 'new' ? 1 : 0

  const checksum = crypto.createHash('sha256').update(params.identitySource.toLowerCase().trim()).digest()
  const checksumBytes = checksum.subarray(0, 2) // 2-byte mismatch check only

  // Helper: length-prefix a UTF-8 string (max 255 bytes per field, which
  // covers any realistic school code / name / class / section value)
  function lenPrefixed(value: string): Buffer {
    const buf = Buffer.from(value, 'utf8')
    if (buf.length > 255) throw new Error(`Field too long to encode: "${value.slice(0, 30)}..."`)
    return Buffer.concat([Buffer.from([buf.length]), buf])
  }

  const payloadBuf = Buffer.concat([
    lenPrefixed(params.schoolCode),
    lenPrefixed(params.srId),
    lenPrefixed(params.studentName),
    lenPrefixed(params.academicYear),
    lenPrefixed(params.className),
    lenPrefixed(params.sectionName),
    Buffer.from([newOldByte]),
    Buffer.from([params.moduleBitmask >> 8, params.moduleBitmask & 0xff]),
    checksumBytes
  ])

  const privateKeyObject = crypto.createPrivateKey(params.privateKeyPem)
  const signature = crypto.sign(null, payloadBuf, privateKeyObject)

  return `DG.${Buffer.concat([payloadBuf, signature]).toString('base64url')}`
}

function generateReceiptNo(_schoolId: string): string {
  const year = new Date().getFullYear()

  const lastTrans = db
    .prepare(`SELECT receiptNo FROM fee_transactions ORDER BY createdAt DESC LIMIT 1`)
    .get() as { receiptNo: string } | undefined

  let nextNum = 1
  if (lastTrans && lastTrans.receiptNo) {
    const parts = lastTrans.receiptNo.split('-')
    if (parts.length === 3 && parts[1] === String(year)) {
      nextNum = parseInt(parts[2], 10) + 1
    }
  }
  return `REC-${year}-${String(nextNum).padStart(4, '0')}`
}


function processProofFiles(files: ProofFileInput[] | undefined): StoredFile[] {
  if (!files || files.length === 0) return []
  return files.map((f) => fileStorageService.save(f.path, f.originalName, f.mimeType, f.fileBuffer))
}

function processConcessionProofFile(file: ProofFileInput): StoredFile {
  if (file.mimeType.startsWith('video')) {
    throw new Error('Video files are not supported as concession proof documents. Please upload an image or PDF.')
  }
  return fileStorageService.save(file.path, file.originalName, file.mimeType, file.fileBuffer)
}




export const studentRecordService = {
  getAll(payload: GetAllStudentRecordsPayload) {
    const page = payload.page ?? 1
    const limit = payload.limit ?? 10

    const { data, total } = studentRecordRepo.getAllWithRecords({
      schoolId: payload.schoolId,
      academicYear: payload.academicYear,
      page,
      limit,
      search: payload.search,
      classId: payload.classId,
      sectionId: payload.sectionId,
      isActive: payload.isActive,
      feeStatus: payload.feeStatus,
      isFullyPaid: payload.isFullyPaid,
      hasConcession: payload.hasConcession,
      hasBusPoint: payload.hasBusPoint
    })

    return {
      data,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
      }
    }
  },

  getByStudentId(payload: GetStudentRecordPayload) {
    const student = studentRepo.findById(payload.studentId)
    if (!student || student.schoolId !== payload.schoolId) {
      throw new Error('Student not found in main registry')
    }

    const academicYear = payload.academicYear
    if (!academicYear) {
      // Online, this falls back to SchoolModel.currentAcademicYear when
      // omitted. Offline schema for `schools` wasn't available to me —
      // once it has an equivalent column, wire the fallback in here
      // instead of throwing.
      throw new Error('academicYear is required')
    }

    const record = studentRecordRepo.findByStudentAndYear(student._id, academicYear)

    if (record) {
      // 🌟 Fetch actual receipts linked to this specific student record
      const receipts = feeTransactionRepo.findAll(payload.schoolId, {
        recordId: record._id
      })

      // Resolve who generated the last activation code, if any — id stays
      // stored on the record, name is looked up fresh here so a later
      // username change is always reflected.
      let generatedByUser: { _id: string; userName: string; role: string | null } | null = null
      if (record.lastActivationCodeGeneratedBy) {

        // const rawUserId = typeof record.lastActivationCodeGeneratedBy === 'string'
        //   ? record.lastActivationCodeGeneratedBy
        //   : (record.lastActivationCodeGeneratedBy as any)?._id || (record.lastActivationCodeGeneratedBy as any)?.id

        const user = userRepo.findById(record.lastActivationCodeGeneratedBy)
        if (user) {
          generatedByUser = { _id: user._id, userName: user.userName, role: user.role }
        }
      }

      return {
        ...record,
        studentImage: student.studentImage || null,
        newOld: record.newOld ?? student.newOld,
        receipts: receipts || [], // 🌟 Attach the fetched receipts here instead of []
        lastActivationCodeGeneratedBy: generatedByUser,
        isRecordCreated: true
      }
    }

    // --- Ghost record: student exists, but no record for this year yet ---
    // TODO: default fee map should come from a feeStructureConfig table
    // (mirrors FeeStructureConfigModel.feeHeads online, e.g.
    // { "Tuition Fee": 0, "Transport Fee": 0 }). Using {} until that
    // table exists offline — don't guess at fee head names.
    const defaultFeeMap: Record<string, number> = {}

    const defaultConcession: ConcessionData = {
      isApplied: false,
      type: null,
      value: 0,
      inAmount: 0,
      proof: null
    }

    return {
      _id: null, // signals "not enrolled for this year" to the renderer
      academicYear,
      schoolId: payload.schoolId,
      studentId: student._id,
      studentName: student.studentName,
      srId: student.srId,
      studentImage: student.studentImage || null,
      newOld: student.newOld ?? 'old',
      classId: null,
      sectionId: null,
      className: null,
      sectionName: null,
      feeStructure: { ...defaultFeeMap },
      feePaid: { ...defaultFeeMap },
      dues: { ...defaultFeeMap },
      feeStatus: 'unpaid' as const,
      concession: defaultConcession,
      isActive: false,
      isFullyPaid: false,
      busPoint: null,
      receipts: [],
      lastActivationCode: null,
      lastActivationCodeGeneratedAt: null,
      lastActivationCodeGeneratedBy: null,

      isRecordCreated: false
    }
  },


  deleteStudentRecord(payload: { id: string }) {
    const { id } = payload
    if (!id) {
      throw new Error('Record ID is required')
    }

    //  start of old verion 
    // const existing = studentRecordRepo.findById(id)
    // if (!existing) {
    //   throw new Error('Student Record not found')
    // }


    // const proofKey = existing.concession?.proof?.key ?? null

    // const deleted = studentRecordRepo.deleteById(id)
    // if (!deleted) {
    //   throw new Error('Student Record not found')
    // }

    // if (proofKey) {
    //   try {
    //     fileStorageService.delete(proofKey)
    //   } catch (err) {
    //     console.error('Failed to delete concession proof file on record deletion:', err)
    //   }
    // }

    // return deleted

    //  end of old version

    // Delete the transactions and the record atomically.
    // If anything throws inside, SQLite rolls everything back.
    const runDelete = db.transaction((recordId: string) => {
      const existing = studentRecordRepo.findById(recordId)
      if (!existing) {
        throw new Error('Student Record not found')
      }

      // children first, then the parent (FK order)
      const deletedTransactions = feeTransactionRepo.deleteByRecordId(recordId)
      studentRecordRepo.deleteById(recordId)

      return { existing, deletedTransactions }
    })

    const { existing, deletedTransactions } = runDelete(id)

    // File cleanup AFTER the DB commit succeeds (files can't be rolled back)
    const proofKeys: string[] = []

    const concessionKey = existing.concession?.proof?.key
    if (concessionKey) proofKeys.push(concessionKey)

    for (const txn of deletedTransactions) {
      for (const proof of txn.proofUpload ?? []) {
        if (proof?.key) proofKeys.push(proof.key)
      }
    }

    for (const key of proofKeys) {
      try {
        fileStorageService.delete(key)
      } catch (err) {
        console.error('Failed to delete proof file on record deletion:', key, err)
      }
    }



    // TODO: archive-before-delete offline — no equivalent to archiveData()/
    // DeletedArchiveModel yet. When you build that table, call it here with
    // category: "student fee record", same as the online deleteStudentRecord.

    // TODO: audit log offline

    return existing
  },


  deleteAllStudentRecords(payload: { schoolId: string }) {
    const { schoolId } = payload
    if (!schoolId) {
      throw new Error('School ID is required')
    }

    const runDelete = db.transaction((sid: string) => {
      const existingRecords = studentRecordRepo.findAllBySchool(sid)

      const allDeletedTransactions: FeeTransactionOutput[] = []
      for (const record of existingRecords) {
        const deletedTxns = feeTransactionRepo.deleteByRecordId(record._id)
        allDeletedTransactions.push(...deletedTxns)
      }

      // children first, then parents (FK order)
      studentRecordRepo.deleteAllBySchool(sid)

      return { existingRecords, deletedTransactions: allDeletedTransactions }
    })

    const { existingRecords, deletedTransactions } = runDelete(schoolId)

    // File cleanup AFTER the DB commit succeeds
    const proofKeys: string[] = []

    for (const record of existingRecords) {
      const concessionKey = record.concession?.proof?.key
      if (concessionKey) proofKeys.push(concessionKey)
    }

    for (const txn of deletedTransactions) {
      for (const proof of txn.proofUpload ?? []) {
        if (proof?.key) proofKeys.push(proof.key)
      }
    }

    for (const key of proofKeys) {
      try {
        fileStorageService.delete(key)
      } catch (err) {
        console.error('Failed to delete proof file on bulk record deletion:', key, err)
      }
    }

    // TODO: archive-before-delete offline
    // TODO: audit log offline

    return { deletedCount: existingRecords.length, deletedTransactionsCount: deletedTransactions.length }
  },


  updateStudentRecordNewOldType(payload: {
    schoolId: string
    studentId: string
    academicYear: string
    newOld: 'new' | 'old'
  }) {
    const { schoolId, studentId, academicYear, newOld } = payload

    if (!studentId || studentId === 'null') {
      throw new Error('studentId is required to update or initialize a student record.')
    }
    if (!['new', 'old'].includes(newOld)) {
      throw new Error("newOld must be 'new' or 'old'")
    }
    if (!academicYear) {
      throw new Error('academicYear is required to target or upsert the correct row')
    }

    const existing = studentRecordRepo.findByStudentAndYear(studentId, academicYear)

    let feeStructureOverride: Record<string, number> | undefined
    let duesOverride: Record<string, number> | undefined

    if (existing) {
      // FINANCIAL SAFETY LOCK
      const totalPaid = Object.values(existing.feePaid).reduce((sum, v) => sum + Number(v || 0), 0)
      const isTypeChanging = !!existing.newOld && existing.newOld !== newOld

      if (totalPaid > 0 && isTypeChanging) {
        throw new Error(
          `Action Blocked: Student has already paid ₹${totalPaid}. You cannot change New/Old type without reverting payments first.`
        )
      }

      const hasExistingFeeStructure = Object.keys(existing.feeStructure).length > 0

      if (isTypeChanging && totalPaid === 0 && hasExistingFeeStructure) {
        if (!existing.classId) {
          throw new Error('Student record is missing classId. Cannot fetch fee structure.')
        }

        const feeStructure = feeStructureRepo.findFeeStructureByClassAndType(schoolId, existing.classId, newOld)
        if (!feeStructure) {
          throw new Error(`Fee structure not found for type '${newOld}' in this class. Please create it first.`)
        }

        // No orderedHeads filtering here — source takes the master's feeHeads
        // map as-is, unlike assignStudentToClass. Since totalPaid is
        // guaranteed 0 by the guard above, dues = structure exactly.
        const newFeeHeads = feeStructure.feeHeads || {}
        feeStructureOverride = newFeeHeads
        duesOverride = newFeeHeads
      }
    }

    const savedRecord = studentRecordRepo.upsertNewOldType({
      schoolId,
      studentId,
      academicYear,
      newOld,
      feeStructure: feeStructureOverride,
      dues: duesOverride
    })

    studentRepo.update(studentId, { newOld })

    // TODO: audit log offline

    return {
      _id: savedRecord._id,
      studentId: savedRecord.studentId,
      academicYear: savedRecord.academicYear,
      isActive: savedRecord.isActive,
      updatedRecord: savedRecord
    }
  },

  toggleStudentRecordStatus(payload: {
    schoolId: string
    studentId: string
    academicYear: string
    isActive: boolean
  }) {
    const { schoolId, studentId, academicYear, isActive } = payload

    if (!studentId || studentId === 'null') {
      throw new Error('studentId is required to update or initialize a student record.')
    }
    if (isActive === undefined) {
      throw new Error('isActive boolean is required')
    }
    if (!academicYear) {
      throw new Error('academicYear is required to target or upsert the correct row')
    }

    const { record } = studentRecordRepo.upsertStatus({
      schoolId,
      studentId,
      academicYear,
      isActive
    })

    // TODO: audit log offline — action: wasCreated ? 'create' : 'edit'

    return {
      _id: record._id,
      studentId: record.studentId,
      academicYear: record.academicYear,
      isActive: record.isActive,
      updatedRecord: record
    }
  },


  assignStudentToClass(payload: AssignStudentToClassPayload): StudentRecordOutput {
    const { schoolId, studentId, classId, sectionId, studentName, newOld, rollNumber, className, sectionName } = payload
    let academicYear = payload.academicYear

    if (!schoolId || !studentId || !classId) {
      throw new Error('schoolId, studentId, and classId are required.')
    }
    if (!newOld) {
      throw new Error('newOld is required, it should be either new or old only')
    }

    if (!['new', 'old'].includes(newOld)) {
      throw new Error("newOld must be 'new' or 'old'")
    }

    if (!academicYear) {
      const school = schoolRepo.findById(schoolId)
      academicYear = school?.currentAcademicYear ?? undefined
      if (!academicYear) {
        throw new Error('Academic year missing. Please provide it or set the current academic year in School Settings.')
      }
    }
    academicYear = academicYear.trim()

    // FINANCIAL SAFETY LOCK — unchanged from before
    const existing = studentRecordRepo.findByStudentAndYear(studentId, academicYear)
    if (existing) {
      const totalPaid = Object.values(existing.feePaid).reduce((sum, v) => sum + Number(v || 0), 0)
      const isClassChanging = !!existing.classId && existing.classId !== classId
      if (totalPaid > 0 && isClassChanging) {
        throw new Error(
          `Action Blocked: Student has already paid ₹${totalPaid}. You cannot change their Class or Section without reverting payments first.`
        )
      }
    }

    // FETCH MASTER FEE STRUCTURE — hard requirement, matches online 404 behavior
    const masterFee = feeStructureRepo.findFeeStructureByClassAndType(schoolId, classId, newOld as 'old' | 'new')
    if (!masterFee) {
      throw new Error("Fee Structure not defined for this Class. Please define fees in 'Fee Management' first.")
    }

    const config = feeStructureConfigRepo.findFeeStructureConfigBySchool(schoolId)
    if (!config) {
      throw new Error('FeeStructureConfig not found for this school.')
    }

    const orderedHeads = config.feeHeads.map((h) => h.feeHead)
    const masterFeeMap = masterFee.feeHeads // plain object offline — no Map/dot-notation juggling needed

    const newFeeStructure: Record<string, number> = {}
    const newDues: Record<string, number> = {}
    const newFeePaid: Record<string, number> = {}

    for (const head of orderedHeads) {
      const amt = Number(masterFeeMap[head] ?? 0)
      newFeeStructure[head] = amt
      newDues[head] = amt      // dues = structure, since totalPaid is guaranteed 0 to reach here
      newFeePaid[head] = 0     // explicit reset — strips any stale heads from a prior class's structure
    }



    const savedRecord = studentRecordRepo.upsertStudentRecordClassAssignment({
      schoolId,
      studentId,
      academicYear,
      studentName,
      classId,
      className,
      sectionId,
      sectionName,
      newOld,
      rollNumber,
      feeStructure: newFeeStructure,
      feePaid: newFeePaid,
      dues: newDues
    })

    studentRepo.update(studentId, {
      currentClassId: classId,
      currentSectionId: sectionId || null
    })

    // TODO: audit log offline

    return savedRecord
  },

  removeStudentFromClass(payload: {
    schoolId: string
    studentId: string
    academicYear?: string
  }) {
    const { schoolId, studentId } = payload

    if (!schoolId || !studentId) {
      throw new Error('schoolId and studentId are required.')
    }

    const school = schoolRepo.findById(schoolId)
    if (!school) throw new Error('School not found')

    const currentSchoolYear = school.currentAcademicYear
    const targetYear = payload.academicYear || currentSchoolYear

    if (!targetYear) {
      throw new Error('Academic Year could not be determined. Please provide it.')
    }

    const existing = studentRecordRepo.findByStudentAndYear(studentId, targetYear)
    if (!existing) {
      throw new Error(`No class assignment found for this student in ${targetYear}`)
    }

    // NOTE: online computes totalPaid here but the actual blocking check is
    // commented out in the source (dead code) — so it's a no-op there.
    // Not porting a check that isn't actually enforced online. Say the word
    // if you want it turned on for real, on both sides.

    const updated = studentRecordRepo.clearStudentRecordClassAssignment(existing._id)
    const isProfileReset = targetYear === currentSchoolYear

    if (isProfileReset) {
      studentRepo.update(studentId, { currentClassId: null, currentSectionId: null })
    }

    // TODO: audit log offline

    return { studentId, academicYear: targetYear, isProfileReset, updatedRecord: updated }
  },





  applyConcession(payload: ApplyConcessionPayload) {
    const { schoolId, studentId, concessionType, remark, academicYear, newOld, proofFile } = payload
    const concessionValue = Number(payload.concessionValue)

    // 2. BASIC VALIDATION
    if (!schoolId || !studentId || !concessionType || !concessionValue) {
      throw new Error('Missing required fields: schoolId, studentId, concessionType, concessionValue')
    }
    if (!newOld || !['new', 'old'].includes(newOld)) {
      throw new Error("newOld is required — must be 'new' or 'old'")
    }
    if (!academicYear) {
      throw new Error('academicYear is required')
    }

    // 3. PROOF REQUIRED — no role exemption, mandatory for every role
    if (!proofFile) {
      throw new Error('Proof document is mandatory.')
    }

    // 4. FEE CONFIG
    const feeConfig = feeStructureConfigRepo.findFeeStructureConfigBySchool(schoolId)
    if (!feeConfig || !feeConfig.feeHeads || feeConfig.feeHeads.length === 0) {
      throw new Error('No FeeStructureConfig found for this school. Please configure fee heads first.')
    }
    const orderedHeads = feeConfig.feeHeads.map((h) => h.feeHead)

    // 6. FIND EXISTING RECORD — the only live path. Source has an
    // unreachable "create new record" branch further down (it throws
    // above if no record exists first) — not porting dead code.
    const studentRecord = studentRecordRepo.findByStudentAndYear(studentId, academicYear)
    if (!studentRecord) {
      throw new Error('Student record not found, apply concession once after assigning the student to a class')
    }

    // 7. BLOCK IF ALREADY PAID
    const totalPaidSoFar = orderedHeads.reduce((sum, head) => sum + Number(studentRecord.feePaid[head] || 0), 0)
    if (totalPaidSoFar > 0) {
      throw new Error(
        `ACTION DENIED: This student has already paid ₹${totalPaidSoFar}. Concessions can only be applied BEFORE any fee collection starts.`
      )
    }

    // 8. RESOLVE CLASS / TYPE FROM EXISTING RECORD
    if (!studentRecord.classId) {
      throw new Error('Student record has no class assigned yet — assign a class before applying a concession.')
    }
    const targetClassId = studentRecord.classId
    const targetNewOld = studentRecord.newOld

    // 9. FETCH MASTER FEE STRUCTURE
    const masterFee = feeStructureRepo.findFeeStructureByClassAndType(schoolId, targetClassId, targetNewOld as 'old' | 'new')
    if (!masterFee) {
      throw new Error('Master Fee Structure not found. Please define the fee structure for the selected class.')
    }

    // 10. BASE FEE TOTAL — validation math only, NOT applied to the record
    // here. The actual waterfall reduction happens in
    // collectFeeAndManageRecord's step 6, on first payment.
    let totalBaseFee = 0
    for (const head of orderedHeads) {
      totalBaseFee += Number(masterFee.feeHeads[head] ?? 0)
    }

    // 11. CALCULATE DISCOUNT
    let discountAmount: number
    let inAmount: number
    const normalizedType = concessionType.toLowerCase().trim()

    if (normalizedType === 'amount') {
      discountAmount = concessionValue
      inAmount = concessionValue
    } else if (normalizedType === 'percentage') {
      discountAmount = (totalBaseFee * concessionValue) / 100
      inAmount = discountAmount
    } else {
      throw new Error("concessionType must be 'amount' or 'percentage'")
    }

    if (discountAmount > totalBaseFee) {
      throw new Error(`Concession amount (₹${discountAmount}) exceeds total fee (₹${totalBaseFee}).`)
    }

    // 14. PROOF

    const oldProofKey = studentRecord.concession?.proof?.key ?? null

    const proofObj = processConcessionProofFile(proofFile)

    const concessionPayload = {
      isApplied: true,
      type: normalizedType as 'amount' | 'percentage',
      value: concessionValue,
      inAmount,
      remark: remark ?? null,
      proof: proofObj,
      approvedBy: null
    }

    // 15. SAVE — record marked inactive pending payment; student PROFILE
    // marked active. Matches source exactly, not a typo.
    const updatedRecord = studentRecordRepo.applyConcessionToStudentRecord(studentRecord._id, concessionPayload)

    if (oldProofKey && oldProofKey !== proofObj.key) {
      try {
        fileStorageService.delete(oldProofKey)
      } catch (err) {
        console.error('Failed to delete old concession proof file:', err)
      }
    }

    studentRepo.update(studentId, {
      currentClassId: targetClassId,
      currentSectionId: studentRecord.sectionId,
      isActive: true
    })

    return updatedRecord
  },

  updateConcessionDetails(payload: UpdateConcessionDetailsPayload): StudentRecordOutput {
    const { schoolId, studentRecordId, concessionType, academicYear } = payload
    const concessionValue = Number(payload.concessionValue)

    if (!schoolId || !studentRecordId || !concessionType || payload.concessionValue === undefined) {
      throw new Error('Missing required fields: schoolId, studentRecordId, concessionType, concessionValue')
    }
    if (!academicYear) {
      throw new Error('academicYear is required')
    }

    const typeKey = concessionType.toLowerCase().trim()
    if (!['amount', 'percentage'].includes(typeKey)) {
      throw new Error("concessionType must be 'amount' or 'percentage'")
    }

    const feeConfig = feeStructureConfigRepo.findFeeStructureConfigBySchool(schoolId)
    if (!feeConfig || !feeConfig.feeHeads || feeConfig.feeHeads.length === 0) {
      throw new Error('No FeeStructureConfig found for this school. Please configure fee heads first.')
    }
    const orderedHeads = feeConfig.feeHeads.map((h) => h.feeHead)

    const studentRecord = studentRecordRepo.findById(studentRecordId)
    if (!studentRecord || studentRecord.schoolId !== schoolId || studentRecord.academicYear !== academicYear) {
      throw new Error('Student Record not found')
    }

    const totalPaidSoFar = orderedHeads.reduce((sum, head) => sum + Number(studentRecord.feePaid[head] || 0), 0)
    if (totalPaidSoFar > 0) {
      throw new Error(`Cannot update concession. Student has already paid ₹${totalPaidSoFar}.`)
    }

    if (!studentRecord.classId) {
      throw new Error("Master Fee Structure not found for this student's class. Cannot recalculate concession.")
    }
    const masterFee = feeStructureRepo.findFeeStructureByClassAndType(
      schoolId,
      studentRecord.classId,
      studentRecord.newOld as 'old' | 'new'
    )
    if (!masterFee) {
      throw new Error("Master Fee Structure not found for this student's class. Cannot recalculate concession.")
    }

    let totalBaseFee = 0
    for (const head of orderedHeads) {
      totalBaseFee += Number(masterFee.feeHeads[head] ?? 0)
    }

    let discountAmount: number
    let inAmount: number
    if (typeKey === 'amount') {
      discountAmount = concessionValue
      inAmount = concessionValue
    } else {
      discountAmount = (totalBaseFee * concessionValue) / 100
      inAmount = discountAmount
    }

    if (discountAmount > totalBaseFee) {
      throw new Error(`Concession amount (₹${discountAmount}) exceeds total fee (₹${totalBaseFee}).`)
    }

    // Waterfall reduction stays commented out here too — same
    // deferred-to-first-payment pattern as applyConcession.

    const concessionPayload = {
      isApplied: true,
      type: typeKey as 'amount' | 'percentage',
      value: concessionValue,
      inAmount,
      remark: studentRecord.concession?.remark ?? null,
      proof: studentRecord.concession?.proof ?? null,
      approvedBy: null // reset on every update — see flag above
    }

    return studentRecordRepo.updateStudentRecordConcessionDetails(studentRecordId, concessionPayload)
  },

  uploadConcessionProof(payload: UploadConcessionProofPayload): StudentRecordOutput {
    const { schoolId, studentRecordId, proofFile } = payload
    if (!schoolId || !studentRecordId || !proofFile) {
      throw new Error('Missing file or IDs (schoolId, studentRecordId)')
    }

    // Targets ONLY the current academic year's record — see flag above.
    const school = schoolRepo.findById(schoolId)
    if (!school || !school.currentAcademicYear) {
      throw new Error('School not found')
    }

    const studentRecord = studentRecordRepo.findById(studentRecordId)
    if (
      !studentRecord ||
      studentRecord.schoolId !== schoolId ||
      studentRecord.academicYear !== school.currentAcademicYear
    ) {
      throw new Error('Record not found')
    }

    const oldProofKey = studentRecord.concession?.proof?.key ?? null


    const newProof = processConcessionProofFile(proofFile)
    const updatedRecord = studentRecordRepo.updateStudentRecordConcessionProof(studentRecordId, newProof)

    // return studentRecordRepo.updateStudentRecordConcessionProof(studentRecordId, proofObj)
    // Only clean up the old file once the new one is confirmed persisted —
    // if the DB write above had thrown, we'd rather leak the new file
    // (harmless, cleanable later) than delete the old proof with nothing
    // valid to replace it.
    if (oldProofKey && oldProofKey !== newProof.key) {
      try {
        fileStorageService.delete(oldProofKey)
      } catch (err) {
        // Non-fatal — DB already has the correct new proof. A leftover file
        // on disk is a minor cleanup gap, not data loss. Log and move on.
        console.error('Failed to delete old concession proof file:', err)
      }
    }

    return updatedRecord
  },

  approveConcession(payload: ApproveConcessionPayload): StudentRecordOutput {
    const { studentId, academicYear, approverId } = payload

    if (!studentId || studentId === 'null') {
      throw new Error('Record ID is required.')
    }
    if (!academicYear) {
      throw new Error('academicYear are required.')
    }

    const studentRecord = studentRecordRepo.findByStudentAndYear(studentId, academicYear)
    if (!studentRecord) {
      throw new Error('Student Record not found.')
    }

    if (!studentRecord.concession || !studentRecord.concession.isApplied || studentRecord.concession.inAmount <= 0) {
      throw new Error('Cannot approve: There is no active concession amount applied to this record.')
    }
    if (studentRecord.concession.approvedBy) {
      throw new Error('Action Denied: This concession has already been approved.')
    }

    // Audit log intentionally skipped, same as the rest of this file.

    return studentRecordRepo.setStudentRecordConcessionApprover(studentRecord._id, approverId)
  },



  collectFeeAndManageRecord(payload: CollectFeePayload): CollectFeeResult {
    const { schoolId, studentId, classId, collectedBy } = payload
    let { sectionId, amount, paymentMode, cashDenominations, referenceNumber, bankName, chequeDate, remarks,
      manualDueAllocation, paidHeads, newOld, academicYear, isBusApplicable, busPoint, studentName, files } = payload

    amount = Number(amount || 0)
    manualDueAllocation = !!manualDueAllocation
    isBusApplicable = !!isBusApplicable
    const payingAmount = amount

    // 1. BASIC VALIDATION
    if (!schoolId || !studentId || !classId || !paymentMode) {
      throw new Error('Missing required fields: schoolId, studentId, classId, paymentMode')
    }
    if (!newOld || !['new', 'old'].includes(newOld)) {
      throw new Error("newOld is required — must be 'new' or 'old'")
    }
    if (!academicYear) {
      throw new Error('academicYear is required')
    }

    // 2. FEE CONFIG
    const feeConfig = feeStructureConfigRepo.findFeeStructureConfigBySchool(schoolId)
    if (!feeConfig || !feeConfig.feeHeads || feeConfig.feeHeads.length === 0) {
      throw new Error('No FeeStructureConfig found. Please configure fee heads first.')
    }
    const orderedHeads = feeConfig.feeHeads.map((h) => h.feeHead)
    const feeHeadsConfigRaw = feeConfig.feeHeads

    // 3. SCHOOL
    const schoolDoc = schoolRepo.findById(schoolId)
    if (!schoolDoc) throw new Error('School not found')
    const currentYear = academicYear

    // 4. CASH TALLY CHECK
    if (paymentMode.toLowerCase() === 'cash') {
      if (!cashDenominations || cashDenominations.length === 0) {
        throw new Error('Cash denominations required')
      }
      const tallyTotal = cashDenominations.reduce((sum, item) => sum + Number(item.label) * Number(item.count), 0)
      if (tallyTotal !== payingAmount) {
        throw new Error(`Cash Tally Mismatch. Entered: ${payingAmount}, Counted: ${tallyTotal}`)
      }
    }

    const executeCollection = db.transaction((): CollectFeeResult => {
      // 5. FIND OR INITIALIZE STUDENT RECORD
      const existingRecord = studentRecordRepo.findByStudentAndYear(studentId, currentYear)

      let feeStructure: Record<string, number>
      let feePaid: Record<string, number>
      let dues: Record<string, number>
      let className: string | null
      let sectionName: string
      const recordConcession = existingRecord?.concession

      if (!existingRecord) {
        const classDoc = classRepo.findById(classId)
        if (!classDoc) throw new Error('Class not found')
        sectionName = 'N/A'
        if (sectionId) {
          const sectionDoc = sectionRepo.findById(sectionId)
          if (!sectionDoc) throw new Error('Section not found')
          sectionName = sectionDoc.name
        }
        className = classDoc.name

        const masterFee = feeStructureRepo.findFeeStructureByClassAndType(schoolId, classId, newOld as 'old' | 'new')
        if (!masterFee) throw new Error('Fee Structure not found for this class')

        feeStructure = {}
        feePaid = {}
        dues = {}
        for (const head of orderedHeads) {
          const amt = Number(masterFee.feeHeads[head] ?? 0)
          feeStructure[head] = amt
          feePaid[head] = 0
          dues[head] = amt
        }
      } else {
        feeStructure = { ...existingRecord.feeStructure }
        feePaid = { ...existingRecord.feePaid }
        dues = { ...existingRecord.dues }
        className = existingRecord.className ?? null
        sectionName = existingRecord.sectionName ?? 'N/A'
      }

      // 5.5 BUS FEE ALLOCATION (see note above — currently disabled/no-op)
      const busState = {
        feeStructure,
        feePaid,
        isBusApplicable: existingRecord?.isBusApplicable ?? false,
        busPoint: existingRecord?.busPoint ?? null
      }
      applyBusFeeAllocation(busState, isBusApplicable, busPoint ?? null)

      const effectiveHeads = busState.isBusApplicable ? [...orderedHeads, ...BUS_FEE_HEADS] : orderedHeads

      // 6. APPLY CONCESSION (Waterfall)
      const currentPaidTotal = effectiveHeads.reduce((sum, h) => sum + Number(feePaid[h] || 0), 0)
      if (currentPaidTotal === 0 && recordConcession?.isApplied) {
        let discount = Number(recordConcession.inAmount || 0)
        if (discount > 0) {
          for (const head of effectiveHeads) {
            if (discount <= 0) break
            const currentAmt = Number(feeStructure[head] || 0)
            if (currentAmt <= 0) continue
            if (currentAmt >= discount) {
              feeStructure[head] = currentAmt - discount
              discount = 0
            } else {
              discount -= currentAmt
              feeStructure[head] = 0
            }
          }
        }
      }

      // 7. OVERPAYMENT GUARD
      let totalStructure = 0
      let totalPaid = 0
      for (const head of effectiveHeads) {
        totalStructure += Number(feeStructure[head] || 0)
        totalPaid += Number(feePaid[head] || 0)
      }
      const totalPending = totalStructure - totalPaid
      if (payingAmount > totalPending) {
        throw new Error(`Overpayment Rejected. Total Pending Dues: ${totalPending}, Entered Amount: ${payingAmount}`)
      }

      // 8. PAYMENT ALLOCATION (FIFO or Manual)
      const receiptAllocationList: { feeHead: string; amount: number }[] = []
      let remainingToPay = payingAmount

      if (remainingToPay > 0) {
        if (manualDueAllocation) {
          if (!paidHeads) throw new Error('paidHeads is required for Manual Allocation')

          for (const head of Object.keys(paidHeads)) {
            if (!effectiveHeads.includes(head)) {
              throw new Error(`Invalid fee head in paidHeads: '${head}'. Allowed heads: [${effectiveHeads.join(', ')}]`)
            }
          }
          const manualSum = Object.values(paidHeads).reduce((sum, v) => sum + Number(v), 0)
          if (manualSum !== payingAmount) throw new Error('Manual allocation sum does not match Amount')

          for (const [head, val] of Object.entries(paidHeads)) {
            const payVal = Number(val)
            if (payVal <= 0) continue
            const headDue = Number(feeStructure[head] || 0) - Number(feePaid[head] || 0)
            if (payVal > headDue) {
              throw new Error(`Overpayment on '${head}'. Due: ${headDue}, Paying: ${payVal}`)
            }
            feePaid[head] = Number(feePaid[head] || 0) + payVal
            receiptAllocationList.push({ feeHead: head, amount: payVal })
          }
        } else {
          // FIFO — system decides: earliest unpaid head, in config order, gets paid first
          for (const head of effectiveHeads) {
            if (remainingToPay <= 0) break
            const due = Number(feeStructure[head] || 0) - Number(feePaid[head] || 0)
            if (due > 0) {
              const pay = Math.min(remainingToPay, due)
              feePaid[head] = Number(feePaid[head] || 0) + pay
              receiptAllocationList.push({ feeHead: head, amount: pay })
              remainingToPay -= pay
            }
          }
          if (remainingToPay > 0) {
            throw new Error(`Overpayment! Excess Amount: ${remainingToPay}. All dues are cleared.`)
          }
        }
      }

      // 9. RECALCULATE DUES & STATUS
      let totalDuesRemaining = 0
      for (const head of effectiveHeads) {
        const due = Number(feeStructure[head] || 0) - Number(feePaid[head] || 0)
        dues[head] = due
        totalDuesRemaining += due
      }
      const isFullyPaid = totalDuesRemaining <= 0

      const busHeadsConfig = busState.isBusApplicable
        ? BUS_FEE_HEADS.map((head) => ({ feeHead: head, associatedTerm: BUS_TERM_MAP[head], isTerm: true }))
        : []
      const effectiveFeeHeadsConfig = [...feeHeadsConfigRaw, ...busHeadsConfig]

      const feeStatus = computeFeeStatus(effectiveFeeHeadsConfig, dues, (schoolDoc as any).academicTermDates, currentYear)

      // 10. SAVE STUDENT RECORD
      const savedRecord = studentRecordRepo.upsertStudentRecordFeeCollection({
        schoolId,
        studentId,
        academicYear: currentYear,
        studentName: studentName ?? existingRecord?.studentName ?? null,
        classId,
        className,
        sectionId: sectionId || null,
        sectionName,
        newOld,
        isActive: true,
        feeStructure,
        feePaid,
        dues,
        isBusApplicable: busState.isBusApplicable,
        busPoint: busState.busPoint,
        isFullyPaid,
        feeStatus
      })

      studentRepo.update(studentId, {
        currentClassId: savedRecord.classId,
        currentSectionId: savedRecord.sectionId,
        isActive: true
      })

      // 10.5 BILL BOOK SEQUENCE
      let assignedBillNo: string | null = null
      const activeBillBook = billBookRepo.findActiveBillBookForSchool(schoolId)
      if (activeBillBook && activeBillBook.billNumber) {
        const lastRecord = billRecordRepo.findLastBillRecordForBook(schoolId, activeBillBook._id)
        assignedBillNo = lastRecord ? getNextAlphanumericSequence(lastRecord.billNumber) : activeBillBook.billNumber
      }

      // 10.6 GENERATE ACTIVATION CODE — reflects the fee state just saved above.
      // Wrapped so a missing signing-key setup or config issue NEVER blocks fee
      // collection itself — staff must always be able to collect money even if
      // the module-unlock feature isn't configured for this school yet.
      let activationCode: string | null = null
      try {
        const unlockResult = studentRecordService.generateUnlockCode({
          schoolId,
          recordId: savedRecord._id
        })
        activationCode = unlockResult.code
      } catch (err) {
        console.warn('Activation code generation skipped:', (err as Error).message)
      }

      // 11. GENERATE RECEIPT
      let receipt: CollectFeeResult['receipt'] = null
      if (payingAmount > 0) {
        const receiptNo = generateReceiptNo(schoolId)
        const status = paymentMode.toLowerCase() === 'cheque' ? 'pending' : 'success'
        const uploadedProof = processProofFiles(files)

        receipt = feeTransactionRepo.createFeeTransaction({
          schoolId,
          studentId,
          recordId: savedRecord._id,
          academicYear: currentYear,
          receiptNo,
          billNo: assignedBillNo,
          paymentDate: Date.now(),
          paymentMode: paymentMode.toLowerCase() as any,
          amountPaid: payingAmount,
          allocation: receiptAllocationList,
          proofUpload: uploadedProof,
          cashDenominations: paymentMode.toLowerCase() === 'cash' ? cashDenominations ?? [] : [],
          referenceNumber,
          bankName,
          chequeDate,
          collectedBy,
          remarks,
          status
        })

        if (activeBillBook && assignedBillNo) {
          try {
            billRecordRepo.createBillRecord({
              schoolId,
              academicYear: currentYear,
              billBookId: activeBillBook._id,
              studentId,
              feeReceiptId: receipt._id,
              billNumber: assignedBillNo
            })
          } catch (err) {
            console.error('Bill Book Record Creation Failed:', err)
          }
        }

        // TODO: finance ledger — skipped per instruction. Online this is a
        // HARD requirement (failure rolls back the whole transaction).
        // Offline, fee collection currently succeeds with no ledger entry
        // at all. Build finance_ledger before relying on this for real books.

        // 12. FINANCE LEDGER — mirrors online: hard requirement, failure rolls
        // back the whole fee-collection transaction (we're already inside
        // db.transaction() here, so throwing propagates correctly).
        const ledgerEntry = financeLedgerService.createLedgerEntry({
          schoolId,
          academicYear: currentYear,
          transactionType: 'CREDIT',
          amount: payingAmount,
          date: Date.now(),
          referenceModel: 'fee_transactions',
          referenceId: receipt._id,
          studentRecordId: savedRecord._id,
          feeReceiptId: receipt._id,
          category: 'Student Fee',
          section: 'student_record',
          paymentMode: paymentMode.toLowerCase(),
          description: remarks || `Fee Collection - Receipt #${receiptNo}`,
          createdBy: collectedBy
        })

        if (!ledgerEntry) {
          throw new Error('Failed to update Finance Ledger. Transaction Rolled Back.')
        }
      }

      // Audit log intentionally skipped per your instruction.

      return { record: savedRecord, receipt, activationCode }
    })

    return executeCollection()
  },

  revertFeeTransaction(payload: RevertFeeTransactionPayload) {
    const { receiptId, status, remarks, penaltyAmount } = payload

    if (!receiptId || !status) {
      throw new Error('Receipt ID and New Status are required')
    }

    const targetStatus = status.toLowerCase()
    if (!['cancelled', 'bounced'].includes(targetStatus)) {
      throw new Error('Invalid status. Allowed: cancelled, bounced')
    }

    const transaction = feeTransactionRepo.findById(receiptId)
    if (!transaction) throw new Error('Transaction not found')

    if (transaction.status === 'cancelled' || transaction.status === 'bounced') {
      throw new Error('Transaction is already reverted/cancelled.')
    }

    if (targetStatus === 'bounced' && !penaltyAmount) {
      throw new Error('Penalty amount is required when status is bounced')
    }

    const runInTransaction = db.transaction(() => {
      const studentRecord = studentRecordRepo.findById(transaction.recordId)
      if (!studentRecord) throw new Error('Linked Student Record not found')

      const feeConfig = feeStructureConfigRepo.findFeeStructureConfigBySchool(studentRecord.schoolId)
      if (!feeConfig || !feeConfig.feeHeads || feeConfig.feeHeads.length === 0) {
        throw new Error('No FeeStructureConfig found for this school. Cannot recalculate dues.')
      }
      const orderedHeads = feeConfig.feeHeads.map((h) => h.feeHead)
      const feeHeadsConfigRaw = feeConfig.feeHeads

      const schoolDoc = schoolRepo.findById(studentRecord.schoolId)
      if (!schoolDoc) throw new Error('School not found')

      const effectiveHeads = studentRecord.isBusApplicable ? [...orderedHeads, ...BUS_FEE_HEADS] : orderedHeads
      const busHeadsConfig = studentRecord.isBusApplicable
        ? BUS_FEE_HEADS.map((head) => ({ feeHead: head, associatedTerm: BUS_TERM_MAP[head], isTerm: true }))
        : []
      const effectiveFeeHeadsConfig = [...feeHeadsConfigRaw, ...busHeadsConfig]

      // REVERT ALLOCATION — no null-guard on feeHead, see flag above
      const feePaid = { ...studentRecord.feePaid }
      for (const item of transaction.allocation) {
        const head = item.feeHead
        const amount = Number(item.amount)
        const currentPaid = Number(feePaid[head as string] || 0)

        if (currentPaid < amount) {
          throw new Error(
            `Data Integrity Error: Cannot revert ₹${amount} from '${head}'. Only ₹${currentPaid} was paid.`
          )
        }
        feePaid[head as string] = currentPaid - amount
      }

      // RECALCULATE DUES DYNAMICALLY
      const dues = { ...studentRecord.dues }
      let totalDuesRemaining = 0
      for (const head of effectiveHeads) {
        const structure = Number(studentRecord.feeStructure[head] || 0)
        const paid = Number(feePaid[head] || 0)
        const due = structure - paid
        dues[head] = due
        totalDuesRemaining += due
      }
      const isFullyPaid = totalDuesRemaining <= 0

      const feeStatus = computeFeeStatus(
        effectiveFeeHeadsConfig,
        dues,
        (schoolDoc as any).academicTermDates,
        studentRecord.academicYear
      )

      const updatedRecord = studentRecordRepo.applyFeeTransactionRevertToStudentRecord(
        studentRecord._id,
        feePaid,
        dues,
        isFullyPaid,
        feeStatus
      )

      // UPDATE TRANSACTION STATUS & REMARKS
      const timestamp = new Date().toISOString()
      const existingRemarks = transaction.remarks || ''
      const newRemarks = remarks
        ? `${remarks} (Reverted on ${timestamp})`
        : `${existingRemarks} (Reverted on ${timestamp})`

      const updatedTransaction = feeTransactionRepo.revertFeeTransactionStatus(receiptId, {
        status: targetStatus,
        remarks: newRemarks,
        // penaltyAmount: targetStatus === 'bounced' ? Number(penaltyAmount) : undefined
      })

      // TODO: finance ledger — skipped, same as everywhere else so far.
      // Online this marks the ledger entry cancelled (non-blocking — warns
      // if missing, doesn't throw). Offline it's simply not touched yet.

      // Audit log intentionally skipped, same as the rest of this file.

      return { updatedRecord, updatedTransaction }
    })

    return runInTransaction()
  },



  //  for import the bulk student record

  async importStudentRecordsFromFile(payload: ImportStudentRecordsPayload): Promise<ImportRecordSummary> {
    const { schoolId, filePath } = payload
    if (!schoolId) throw new Error('schoolId is required.')
    if (!fs.existsSync(filePath)) throw new Error('File not found at the given path.')

    const workbook = new ExcelJS.Workbook()
    await workbook.xlsx.readFile(filePath)
    const sheet = workbook.worksheets[0]
    if (!sheet) throw new Error('No worksheet found in the uploaded file.')

    // Build column index -> { bucket, key } or { direct: fieldName }
    type ColMap = { bucket: string; key: string } | { direct: string }
    const colIndexToTarget: Record<number, ColMap> = {}

    const headerRow = sheet.getRow(1)
    headerRow.eachCell((cell, colNumber) => {
      const headerText = String(cell.value ?? '').trim()
      if (!headerText) return

      if (headerText.includes('.')) {
        const [prefix, ...rest] = headerText.split('.')
        const key = rest.join('.') // in case a fee head itself has a dot, unlikely but safe
        const bucket = resolveBucket(prefix)
        if (!bucket) return
        if (bucket === 'concession' && !CONCESSION_KEYS.has(key)) return
        colIndexToTarget[colNumber] = { bucket, key }
      } else if (DIRECT_FIELDS.has(headerText)) {
        colIndexToTarget[colNumber] = { direct: headerText }
      }
    })

    if (Object.keys(colIndexToTarget).length === 0) {
      throw new Error('No recognizable columns found. Please use the exported template headers.')
    }

    const classes = studentRepo.findClassesBySchool(schoolId)
    const sections = studentRepo.findSectionsBySchool(schoolId)
    const classByName = new Map(classes.map((c) => [c.name.trim().toLowerCase(), c._id]))
    const sectionByClassAndName = new Map(
      sections.map((s) => [`${s.classId}::${s.name.trim().toLowerCase()}`, s._id])
    )

    const errors: ImportRecordRowError[] = []
    const toInsert: StudentRecordCreateInput[] = []
    let totalRows = 0

    for (let rowNumber = 2; rowNumber <= sheet.rowCount; rowNumber++) {
      const row = sheet.getRow(rowNumber)
      if (row.actualCellCount === 0 || !row.getCell(1).value) continue
      totalRows++

      const direct: Record<string, any> = {}
      const feeStructure: Record<string, number> = {}
      const feePaid: Record<string, number> = {}
      const dues: Record<string, number> = {}
      const concession: Record<string, any> = {}

      row.eachCell((cell, colNumber) => {
        const target = colIndexToTarget[colNumber]
        if (!target) return
        const value = cell.value

        if ('direct' in target) {
          direct[target.direct] = value
        } else if (target.bucket === 'concession') {
          concession[target.key] = value
        } else {
          if (value === undefined || value === null || value === '') return
          const num = Number(value)
          if (Number.isNaN(num)) return
          if (target.bucket === 'feeStructure') feeStructure[target.key] = num
          else if (target.bucket === 'feePaid') feePaid[target.key] = num
          else if (target.bucket === 'dues') dues[target.key] = num
        }
      })

      // --- Resolve student ---
      let studentId: string | null = null
      let resolvedStudentName = direct.studentName ? String(direct.studentName).trim() : ''

      if (direct.studentId) {
        const s = studentRepo.findById(String(direct.studentId))
        if (s && s.schoolId === schoolId) {
          studentId = s._id
          resolvedStudentName = resolvedStudentName || s.studentName
        }
      }
      if (!studentId) {
        errors.push({ row: rowNumber, studentName: resolvedStudentName, reason: `Student not found (studentId "${direct.studentId ?? ''}")` })
        continue
      }

      // --- Resolve academicYear (row value wins, else payload fallback) ---
      const academicYear = direct.academicYear ? String(direct.academicYear).trim() : (payload.academicYear ?? '')
      if (!academicYear) {
        errors.push({ row: rowNumber, studentName: resolvedStudentName, reason: 'academicYear is required (row or import default)' })
        continue
      }

      // --- Duplicate (studentId, academicYear) check ---
      if (studentRecordRepo.existsForStudentYear(studentId, academicYear)) {
        errors.push({ row: rowNumber, studentName: resolvedStudentName, reason: `Record already exists for ${academicYear}` })
        continue
      }

      // --- Resolve class (optional — direct id or name) ---
      let classId: string | null = null
      if (direct.classId && studentRepo.classExists(schoolId, String(direct.classId))) {
        classId = String(direct.classId)
      } else if (direct.className) {
        classId = classByName.get(String(direct.className).trim().toLowerCase()) || null
      }

      // --- Resolve section (optional — needs classId resolved) ---
      let sectionId: string | null = null
      if (classId) {
        if (direct.sectionId && studentRepo.sectionExists(classId, String(direct.sectionId))) {
          sectionId = String(direct.sectionId)
        } else if (direct.sectionName) {
          sectionId = sectionByClassAndName.get(`${classId}::${String(direct.sectionName).trim().toLowerCase()}`) || null
        }
      }

      const isActiveRaw = String(direct.isActive ?? '').trim().toLowerCase()
      const isBusRaw = String(direct.isBusApplicable ?? '').trim().toLowerCase()
      const isFullyPaidRaw = String(direct.isFullyPaid ?? '').trim().toLowerCase()
      const feeStatus = String(direct.feeStatus ?? '').trim().toLowerCase() === 'paid' ? 'paid' : 'unpaid'

      toInsert.push({
        schoolId,
        studentId,
        studentName: resolvedStudentName || null,
        academicYear,
        classId,
        sectionId,
        className: direct.className ? String(direct.className) : null,
        sectionName: direct.sectionName ? String(direct.sectionName) : null,
        newOld: direct.newOld ? String(direct.newOld) : null,
        rollNumber: direct.rollNumber ? String(direct.rollNumber) : null,
        feeStructure,
        feePaid,
        dues,
        concession: {
          isApplied: String(concession.isApplied ?? '').toLowerCase() === 'true' || concession.isApplied === true,
          // type: concession.type ? String(concession.type) : null,
          type:
            concession.type === "amount" || concession.type === "percentage"
              ? concession.type
              : null,
          value: Number(concession.value) || 0,
          inAmount: Number(concession.inAmount) || 0,
          remark: concession.remark ? String(concession.remark) : null
        },
        isActive: isActiveRaw === 'true' || isActiveRaw === '1',
        isBusApplicable: isBusRaw === 'true' || isBusRaw === '1',
        isFullyPaid: isFullyPaidRaw === 'true' || isFullyPaidRaw === '1',
        busPoint: direct.busPoint ? String(direct.busPoint) : null,
        feeStatus
      })
    }

    const insertedCount = toInsert.length > 0 ? studentRecordRepo.insertRecordsBatch(toInsert) : 0

    return { totalRows, insertedCount, skippedCount: errors.length, errors }
  },



  //  GENERATING THE STUDNET ACTIVATION KEY 



  // Recomputes which modules should be unlocked for a specific student_records
  // row, based on the school's fee_structure_config, and persists the result.
  // Call this after anything that changes feePaid/dues for a record — a fee
  // collection, and a cheque bounce/cancel reversal — so unlockedModules stays
  // in sync with actual payment state at all times, not just at code-generation time.
  recomputeUnlockedModules(recordId: string): string[] {
    const record = studentRecordRepo.findById(recordId)
    if (!record) throw new Error('Student record not found.')

    const config = feeStructureConfigRepo.findFeeStructureConfigBySchool(record.schoolId)
    if (!config || !config.feeHeads?.length) {
      studentRecordRepo.updateUnlockedModules(recordId, [])
      return []
    }

    const feeStructure = record.feeStructure ?? {}
    const dues = record.dues ?? {}

    const unlocked = new Set<string>()

    for (const item of config.feeHeads) {
      if (!item.modules?.length) continue

      const structureAmt = Number(feeStructure[item.feeHead]) || 0
      if (structureAmt <= 0) continue // this fee head isn't actually charged for this student — skip

      const dueAmt = dues[item.feeHead] !== undefined ? Number(dues[item.feeHead]) : structureAmt
      const isFullyPaid = dueAmt <= 0

      if (isFullyPaid) {
        for (const mod of item.modules) unlocked.add(mod)
      }
    }

    const result = Array.from(unlocked)
    studentRecordRepo.updateUnlockedModules(recordId, result)
    return result
  },

  // Builds the signed, transferable code for a specific student's record in a
  // specific academic year. The signature proves the code was issued by THIS
  // school's offline install; the identity fields let DailyGrades verify the
  // code matches its own student record (never used to overwrite that record);
  // unlockedModules is the only thing DailyGrades actually writes/activates.
  generateUnlockCode(payload: { schoolId: string; recordId: string, generatedBy?: string }): { code: string; unlockedModules: string[]; academicYear: string } {
    const record = studentRecordRepo.findById(payload.recordId)
    if (!record) throw new Error('Student record not found.')
    if (record.schoolId !== payload.schoolId) throw new Error('Record does not belong to this school.')

    const school = schoolRepo.findById(payload.schoolId)
    if (!school) throw new Error('School not found.')
    if (!school.schoolCode) throw new Error('School code is not set — required before generating unlock codes.')

    const keys = schoolRepo.getSigningKeyPair(payload.schoolId)
    if (!keys) throw new Error('Signing keys have not been generated for this school yet.')

    // Always recompute fresh at generation time — never trust a possibly
    // stale persisted value for the code itself.
    const unlockedModules = this.recomputeUnlockedModules(payload.recordId)

    const student = studentRepo.findById(record.studentId as string)

    // const data = {
    //   schoolCode: school.schoolCode,
    //   srId: student?.srId ?? null,
    //   studentName: record.studentName,
    //   className: record.className,
    //   sectionName: record.sectionName,
    //   academicYear: record.academicYear,   // bound to THIS record's year — never the school's currentAcademicYear
    //   unlockedModules,
    //   generatedAt: Date.now()
    // }

    // const dataString = JSON.stringify(data)
    // const privateKeyObject = crypto.createPrivateKey(keys.privateKey)
    // const signature = crypto.sign(null, Buffer.from(dataString), privateKeyObject)

    // const code = `DG.${Buffer.from(dataString).toString('base64url')}.${signature.toString('base64url')}`

    // return { code, unlockedModules, academicYear: record.academicYear }

    // Derive canonical sorted module order for bitmask mapping
    const config = feeStructureConfigRepo.findFeeStructureConfigBySchool(payload.schoolId)
    const allModulesInOrder = Array.from(
      new Set((config?.feeHeads ?? []).flatMap((fh) => fh.modules ?? []))
    ).sort()

    let moduleBitmask = 0
    for (const mod of unlockedModules) {
      const idx = allModulesInOrder.indexOf(mod)
      if (idx >= 0 && idx < 16) {
        moduleBitmask |= 1 << idx
      }
    }

    const parentName =
      (student?.mandatory as any)?.fatherName ||
      (student?.mandatory as any)?.motherName ||
      ''

    const identitySource = [
      student?.srId ?? '',
      record.studentName ?? '',
      record.className ?? '',
      record.sectionName ?? '',
      parentName,
      record.academicYear
    ].join('|')


    const code = packUnlockCode({
      schoolCode: school.schoolCode,
      srId: student?.srId ?? '',
      studentName: record.studentName ?? '',
      academicYear: record.academicYear,
      className: record.className ?? '',
      sectionName: record.sectionName ?? '',
      newOld: (record.newOld as 'new' | 'old') ?? 'old',
      moduleBitmask,
      identitySource,
      privateKeyPem: keys.privateKey
    })

    let generatedBy: string | null = null
    if (payload.generatedBy) {
      const user = userRepo.findById(payload.generatedBy)
      generatedBy = user ? user._id : null
    }

    studentRecordRepo.updateActivationCode(payload.recordId, code, generatedBy)


    return { code, unlockedModules, academicYear: record.academicYear }
  }
}