// src/main/db/migrations/010_feeTransactions.ts
import { db } from '../../config/db'

export function createFeeTransactionTable(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS fee_transactions (
      _id TEXT PRIMARY KEY,
      schoolId TEXT NOT NULL,
      studentId TEXT NOT NULL,
      recordId TEXT NOT NULL,        -- the academic-year ledger (student_records._id)
      academicYear TEXT DEFAULT NULL,

      receiptNo TEXT,                -- e.g. "REC-2025-001"
      billNo TEXT DEFAULT NULL,      -- manual bill number, links to bill_records.billNumber

      paymentDate INTEGER NOT NULL,
      paymentMode TEXT NOT NULL CHECK (paymentMode IN ('cash', 'upi', 'cheque', 'bank_transfer')),

      amountPaid REAL NOT NULL,

      allocation TEXT DEFAULT '[]',        -- Serialized JSON: [{ feeHead, amount }]
      cashDenominations TEXT DEFAULT '[]', -- Serialized JSON: [{ label, count }]
      proofUpload TEXT DEFAULT '[]',       -- Serialized JSON array of upload objects

      referenceNumber TEXT,
      bankName TEXT,
      chequeDate TEXT,

      collectedBy TEXT NOT NULL,     -- Ref to users/staff — no FK, table unconfirmed offline
      remarks TEXT,

      status TEXT DEFAULT 'success' CHECK (status IN ('success', 'cancelled', 'bounced', 'pending', 'draft')),

      createdAt INTEGER NOT NULL,
      updatedAt INTEGER NOT NULL,

      FOREIGN KEY (schoolId) REFERENCES schools(_id) ON DELETE CASCADE,
      FOREIGN KEY (studentId) REFERENCES students(_id) ON DELETE CASCADE,
      FOREIGN KEY (recordId) REFERENCES student_records(_id)
      -- No ON DELETE action on recordId — matches the online behavior where
      -- deleting a student_records row does NOT cascade-delete its
      -- transactions (that cascade is commented out in the Mongo controller).
    );

    CREATE INDEX IF NOT EXISTS idx_fee_transactions_school_student_record
      ON fee_transactions(schoolId, studentId, recordId);
  `)
}