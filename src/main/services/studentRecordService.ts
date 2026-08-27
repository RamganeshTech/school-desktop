// src/main/services/studentRecordService.ts

import { feeStructureConfigRepo } from '../db/repositories/fee_structure/feeStructureConfigRepo'
import { feeStructureRepo } from '../db/repositories/fee_structure/feeStructureRepo'
import { schoolRepo } from '../db/repositories/schoolRepo'
import { studentRecordRepo } from '../db/repositories/studentRecordRepo'
import { studentRepo } from '../db/repositories/studentRepo'
import { ApplyConcessionPayload, ProofFileInput } from '../types/feeCollection.types'
import { ApproveConcessionPayload, AssignStudentToClassPayload, ConcessionData, GetAllStudentRecordsPayload, GetStudentRecordPayload, RevertFeeTransactionPayload, StudentRecordOutput, UpdateConcessionDetailsPayload, UploadConcessionProofPayload } from '../types/studentrecord.types'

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
    state.isBusApplicable = false
    return
  }

  // Ignored for now — just persist the flag/point, no fee heads injected.
  state.isBusApplicable = true
  state.busPoint = busPoint

  // ---- Real logic, ready once bus_routes exists offline ----
  // if (!busPoint) throw new Error('busPoint is required when isBusApplicable is true')
  // const route = busRouteRepo.findById(busPoint)
  // if (!route) throw new Error('Bus route not found for given busPoint')
  // if (!route.feeAmount || route.feeAmount <= 0) throw new Error('Bus route has no valid feeAmount configured')
  // const termAmount = Number(route.feeAmount)
  // for (const head of BUS_FEE_HEADS) {
  //   const alreadyExists = head in state.feeStructure
  //   state.feeStructure[head] = termAmount
  //   if (!alreadyExists) state.feePaid[head] = 0
  // }
}

// ── term-aware fee status, pure function, ported directly ──
// Simpler than the Mongo version: dues is always a plain object offline,
// no Map/dot-notation branching needed.
function computeFeeStatus(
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

// ── receipt numbering, ported EXACTLY as given, including the fact that
// schoolId is unused in the query (flagged separately in chat) ──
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

      return {
        ...record,
        studentImage: student.studentImage || null,
        newOld: record.newOld ?? student.newOld,
        receipts: receipts || [], // 🌟 Attach the fetched receipts here instead of []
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
      isRecordCreated: false
    }
  },


  deleteStudentRecord(payload: { id: string }) {
    const { id } = payload
    if (!id) {
      throw new Error('Record ID is required')
    }

    const existing  = studentRecordRepo.deleteById(id)
    if (!existing ) {
      throw new Error('Student Record not found')
    }


    const proofKey = existing.concession?.proof?.key ?? null

    const deleted = studentRecordRepo.deleteById(id)
    if (!deleted) {
      throw new Error('Student Record not found')
    }

    if (proofKey) {
      try {
        fileStorageService.delete(proofKey)
      } catch (err) {
        console.error('Failed to delete concession proof file on record deletion:', err)
      }
    }

    // TODO: archive-before-delete offline — no equivalent to archiveData()/
    // DeletedArchiveModel yet. When you build that table, call it here with
    // category: "student fee record", same as the online deleteStudentRecord.

    // TODO: audit log offline

    return deleted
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
      }

      // Audit log intentionally skipped per your instruction.

      return { record: savedRecord, receipt }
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
        penaltyAmount: targetStatus === 'bounced' ? Number(penaltyAmount) : undefined
      })

      // TODO: finance ledger — skipped, same as everywhere else so far.
      // Online this marks the ledger entry cancelled (non-blocking — warns
      // if missing, doesn't throw). Offline it's simply not touched yet.

      // Audit log intentionally skipped, same as the rest of this file.

      return { updatedRecord, updatedTransaction }
    })

    return runInTransaction()
  }
}