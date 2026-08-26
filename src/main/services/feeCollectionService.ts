// src/main/services/feeCollectionService.ts
import { db } from '../config/db'
import { billBookRepo } from '../db/repositories/bill_book/billBookRepo'
import { billRecordRepo } from '../db/repositories/bill_book/billRecordRepo'
import { classRepo } from '../db/repositories/classRepo'
import { feeStructureConfigRepo } from '../db/repositories/fee_structure/feeStructureConfigRepo'
import { feeStructureRepo } from '../db/repositories/fee_structure/feeStructureRepo'
import { feeTransactionRepo } from '../db/repositories/feeTransactionRepo'
import { schoolRepo } from '../db/repositories/schoolRepo'
import { sectionRepo } from '../db/repositories/sectionRepo'
import { studentRecordRepo } from '../db/repositories/studentRecordRepo'
import { studentRepo } from '../db/repositories/studentRepo'
import { CollectFeePayload, CollectFeeResult, ProofFileInput } from '../types/feeCollection.types'
// import { busRouteRepo } from '../db/repos/busRouteRepo' // TODO: bus_routes table doesn't exist yet
// import { financeLedgerService } from './financeLedgerService' // TODO: finance_ledger table doesn't exist yet
import { getNextAlphanumericSequence } from '../utils/sequenceUtils'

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

// TODO: real proof file handling — assumed shape based on how student image
// uploads work elsewhere (fileStorageService.save(path, originalName, mimeType)).
// Confirm this matches how the renderer actually sends proof files.
function processProofFiles(_files: ProofFileInput[] | undefined): unknown[] {
  // if (!_files || _files.length === 0) return []
  // return _files.map((f) => fileStorageService.save(f.path, f.originalName, f.mimeType))
  return []
}

export const feeCollectionService = {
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
  }
}