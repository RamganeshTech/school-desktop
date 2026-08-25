// src/types/feeTransaction.types.ts

export interface FeeAllocation {
  feeHead: string;
  amount: number;
}

export interface FeeTransactionRow {
  _id: string;
  schoolId: string;
  studentId: string;
  recordId: string;
  academicYear: string | null;
  receiptNo: string | null;
  billNo: string | null;
  paymentDate: number;
  paymentMode: 'cash' | 'upi' | 'cheque' | 'bank_transfer';
  amountPaid: number;
  allocation: string;        // Serialized JSON
  cashDenominations: string; // Serialized JSON
  proofUpload: string;       // Serialized JSON
  referenceNumber: string | null;
  bankName: string | null;
  chequeDate: string | null;
  collectedBy: string;
  remarks: string | null;
  status: 'success' | 'cancelled' | 'bounced' | 'pending' | 'draft';
  createdAt: number;
  updatedAt: number;
}

export interface FeeTransactionOutput extends Omit<FeeTransactionRow, 'allocation' | 'cashDenominations' | 'proofUpload'> {
  allocation: FeeAllocation[];
  cashDenominations: any[];
  proofUpload: any[];
}

export interface GetFeeTransactionsPayload {
  schoolId: string;
  studentId?: string;
  studentRecordId?: string;
}

export interface UpdateChequeStatusPayload {
  id: string;
  status: 'success' | 'bounced' | 'cancelled';
  remarks?: string;
  userId: string; // Passed from frontend to track who made the reversal
}