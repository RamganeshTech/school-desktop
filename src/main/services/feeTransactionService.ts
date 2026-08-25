// src/main/services/feeTransactionService.ts
import { db } from '../config/db'
import { feeTransactionRepo } from '../db/repositories/feeTransactionRepo'
import { studentRecordRepo } from '../db/repositories/studentRecordRepo' // Adjust path
// import { ledgerService } from './ledgerService' // Adjust path to your ledger service
import type {
    GetFeeTransactionsPayload,
    UpdateChequeStatusPayload,
    FeeTransactionOutput
} from '../types/feeTransaction.types'

export const feeTransactionService = {

    getAllFeeTransactions(payload: GetFeeTransactionsPayload): FeeTransactionOutput[] {
        if (!payload.schoolId) throw new Error("schoolId is required.")

        if (!payload.studentId && !payload.studentRecordId) {
            throw new Error("Please provide either a studentId or a studentRecordId.")
        }

        return feeTransactionRepo.findAll(payload.schoolId, {
            studentId: payload.studentId,
            recordId: payload.studentRecordId
        })
    },

    getFeeTransactionById(id: string): FeeTransactionOutput | null {
        const transaction = feeTransactionRepo.findById(id)
        if (!transaction) throw new Error("Transaction not found")
        return transaction
    },

    updateChequeStatus(payload: UpdateChequeStatusPayload): FeeTransactionOutput {
        const { id, status, remarks } = payload
        const targetStatus = status.toLowerCase()

        if (!['success', 'bounced', 'cancelled'].includes(targetStatus)) {
            throw new Error("Valid status is required ('success', 'bounced', or 'cancelled').")
        }

        const transaction = feeTransactionRepo.findById(id)
        if (!transaction) throw new Error("Fee transaction not found.")

        if (transaction.paymentMode !== "cheque" && transaction.paymentMode !== "bank_transfer") {
            throw new Error("Only cheque or bank transfer payments can have their status updated manually.")
        }

        if (transaction.status === targetStatus) {
            throw new Error(`Transaction is already marked as ${targetStatus}.`)
        }

        // Execute everything inside an atomic SQLite transaction
        const executeReversal = db.transaction(() => {

            // --- SCENARIO A: CHEQUE CLEARED ---
            if (targetStatus === 'success') {
                const newRemarks = transaction.remarks
                    ? `${transaction.remarks} | Cleared: ${remarks || ''}`
                    : `Cleared: ${remarks || ''}`

                feeTransactionRepo.updateStatusAndRemarks(id, 'success', newRemarks)
            }

            // --- SCENARIO B: CHEQUE BOUNCED / CANCELLED ---
            if (targetStatus === 'bounced' || targetStatus === 'cancelled') {
                const actionLabel = targetStatus === 'bounced' ? 'Bounce Reason' : 'Cancellation Reason'
                const newRemarks = transaction.remarks
                    ? `${transaction.remarks} | ${actionLabel}: ${remarks || ''}`
                    : `${actionLabel}: ${remarks || ''}`

                feeTransactionRepo.updateStatusAndRemarks(id, targetStatus, newRemarks)

                // 1. Reverse the Student Record Dues
                const record = studentRecordRepo.findById(transaction.recordId)
                if (record) {
                    // Assuming feePaid and dues are stored as JSON strings in SQLite
                    //   const feePaid = record.feePaid ? JSON.parse(record.feePaid) : {}
                    //   const dues = record.dues ? JSON.parse(record.dues) : {}

                    const feePaid = record.feePaid || {}
                    const dues = record.dues || {}

                    for (const alloc of transaction.allocation) {
                        const head = alloc.feeHead
                        if (!head) continue

                        const reversedAmt = Number(alloc.amount) || 0

                        feePaid[head] = (Number(feePaid[head]) || 0) - reversedAmt
                        dues[head] = (Number(dues[head]) || 0) + reversedAmt
                    }

                    // Save reverted dues to SQLite
                    //   studentRecordRepo.update(record._id, {
                    //     feePaid: JSON.stringify(feePaid),
                    //     dues: JSON.stringify(dues),
                    //     isFullyPaid: false
                    //   })
                }

                // 2. Create Reversal Ledger Entry
                // const ledgerActionDesc = targetStatus === 'bounced' ? 'Bounced Cheque' : 'Cancelled Payment'

                // Uncomment and map to your actual ledger service
                /*
                ledgerService.createLedgerEntry({
                  schoolId: transaction.schoolId,
                  academicYear: transaction.academicYear!,
                  transactionType: "DEBIT", // Money out / Reversal
                  amount: transaction.amountPaid,
                  date: Date.now(),
                  referenceModel: "fee_transactions",
                  referenceId: transaction._id,
                  feeReceiptId: transaction._id,
                  category: "Fee Payment Reversal",
                  section: "student_record",
                  paymentMode: transaction.paymentMode,
                  description: `Reversal for ${ledgerActionDesc} #${transaction.referenceNumber || transaction.receiptNo}`,
                  createdBy: userId
                })
                */
            }

            return feeTransactionRepo.findById(id)!
        })

        return executeReversal()
    }
}