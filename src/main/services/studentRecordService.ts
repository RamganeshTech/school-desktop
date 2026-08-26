// src/main/services/studentRecordService.ts

import { feeStructureConfigRepo } from '../db/repositories/fee_structure/feeStructureConfigRepo'
import { feeStructureRepo } from '../db/repositories/fee_structure/feeStructureRepo'
import { schoolRepo } from '../db/repositories/schoolRepo'
import { studentRecordRepo } from '../db/repositories/studentRecordRepo'
import { studentRepo } from '../db/repositories/studentRepo'
import { AssignStudentToClassPayload, ConcessionData, GetAllStudentRecordsPayload, GetStudentRecordPayload, StudentRecordOutput } from '../types/studentrecord.types'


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
      // TODO: attach `receipts` once a fee_transactions table exists
      // offline (mirrors FeeTransactionModel). Returning [] until then.
      return {
        ...record,
        studentImage: student.studentImage || null,
        newOld: record.newOld ?? student.newOld,
        receipts: [],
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
 
    const deleted = studentRecordRepo.deleteById(id)
    if (!deleted) {
      throw new Error('Student Record not found')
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

        // TODO: no fee_structures table offline yet (mirrors FeeStructureModel:
        // schoolId + classId + type -> feeHeads). Wire in here once it exists:
        // const feeStructure = feeStructureRepo.findByClassAndType(schoolId, existing.classId, newOld)
        // if (!feeStructure) throw new Error(`Fee structure not found for type '${newOld}' in this class.`)
        // feeStructureOverride = feeStructure.feeHeads
        // duesOverride = feeStructure.feeHeads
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

    // Sync newOld to the primary student profile
    studentRepo.update(studentId, { newOld })

    // TODO: audit log offline — mirrors createAuditLog(action: 'edit', module: 'student_record', ...)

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
  }
}