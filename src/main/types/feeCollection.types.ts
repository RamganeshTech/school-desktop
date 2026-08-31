// src/main/types/feeCollection.types.ts
import type { FeeTransactionOutput } from './feeTransaction.types'
import { StudentRecordOutput } from './studentrecord.types'

export interface CashDenominationInput {
  label: string
  count: number
}

export interface PaidHeadsInput {
  [feeHead: string]: number
}
export interface ProofFileInput {
  path: string
  fileBuffer?: Uint8Array
  originalName: string
  mimeType: string
}

export interface CollectFeePayload {
  schoolId: string
  studentId: string
  studentName?: string | null
  classId: string
  sectionId?: string | null

  amount: number
  paymentMode: 'cash' | 'upi' | 'cheque' | 'bank_transfer'
  cashDenominations?: CashDenominationInput[]
  referenceNumber?: string
  bankName?: string
  chequeDate?: string
  remarks?: string

  manualDueAllocation?: boolean
  paidHeads?: PaidHeadsInput

  newOld: 'new' | 'old'
  academicYear: string

  isBusApplicable?: boolean
  busPoint?: string | null

  collectedBy: string
  files?: ProofFileInput[]
}

export interface CollectFeeResult {
  record: StudentRecordOutput
  receipt: FeeTransactionOutput | null
  activationCode: string | null
}



// src/main/types/concession.types.ts

export interface ApplyConcessionPayload {
  schoolId: string
  studentId: string
  concessionType: 'amount' | 'percentage'
  concessionValue: number
  remark?: string | null
  academicYear: string
  newOld: 'new' | 'old'
  proofFile: ProofFileInput // mandatory for every role, no exemption
}
