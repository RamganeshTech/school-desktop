// src/main/db/migrations/bill_books/billRecords.ts
import { db } from '../../../config/db'

export function createBillRecordTable(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS bill_records (
      _id TEXT PRIMARY KEY,
      schoolId TEXT NOT NULL,
      academicYear TEXT DEFAULT NULL,
      billBookId TEXT NOT NULL,
      studentId TEXT,
      feeReceiptId TEXT NOT NULL,   -- Ref to fee_transactions — no FK yet, that table doesn't exist offline

      billNumber TEXT NOT NULL,     -- The finalized bill number for this specific transaction (e.g. "BMB-001")

      createdAt INTEGER NOT NULL,
      updatedAt INTEGER NOT NULL,

      FOREIGN KEY (schoolId) REFERENCES schools(_id) ON DELETE CASCADE,
      FOREIGN KEY (billBookId) REFERENCES bill_books(_id) ON DELETE CASCADE,
      FOREIGN KEY (studentId) REFERENCES students(_id) ON DELETE SET NULL
    );

    CREATE INDEX IF NOT EXISTS idx_bill_records_schoolId ON bill_records(schoolId);
  `)
}