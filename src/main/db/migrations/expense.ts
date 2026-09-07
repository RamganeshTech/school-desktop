// src/main/db/migrations/022_expenses.ts
import { db } from '../../config/db'

export function createExpenseTable(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS expenses (
      _id TEXT PRIMARY KEY,

      expenseNo TEXT,              -- auto-generated: EXP-001, EXP-1000, etc. — GLOBAL sequence, not per-school (matches online's collection-wide pre-save hook)
      schoolId TEXT NOT NULL,
      academicYear TEXT DEFAULT NULL,

      -- --- BASIC DETAILS ---
      amount REAL NOT NULL,
      category TEXT DEFAULT NULL,
      remarks TEXT DEFAULT NULL,
      date INTEGER NOT NULL,       -- epoch ms

      -- --- PAYMENT DETAILS ---
      paymentMode TEXT DEFAULT NULL,  -- unenforced, matches online's commented-out enum: "Cash" | "UPI" | "Cheque" | "School Account Transfer"

      chequeDetails TEXT DEFAULT '{}',  -- Serialized JSON: { chequeNumber, bankName }

      -- --- EVIDENCE (FILES) ---
      bill TEXT DEFAULT '[]',       -- Serialized JSON: [{ _id, type, key, url, originalName, uploadedAt }]
      workPhoto TEXT DEFAULT '[]',  -- Serialized JSON: same shape as bill

      -- --- STATUS & FLAGS ---
      verificationStatus TEXT DEFAULT 'pending' CHECK (verificationStatus IN ('pending', 'verified')),

      -- --- METADATA ---
      recordedBy TEXT DEFAULT NULL,  -- FK to users — who logged this expense

      createdAt INTEGER NOT NULL,
      updatedAt INTEGER NOT NULL,

      FOREIGN KEY (schoolId) REFERENCES schools(_id) ON DELETE CASCADE,
      FOREIGN KEY (recordedBy) REFERENCES users(_id) ON DELETE SET NULL
    );

    CREATE INDEX IF NOT EXISTS idx_expenses_schoolId_academicYear ON expenses(schoolId, academicYear);
    CREATE INDEX IF NOT EXISTS idx_expenses_date ON expenses(date);
    CREATE INDEX IF NOT EXISTS idx_expenses_verificationStatus ON expenses(schoolId, verificationStatus);
    CREATE UNIQUE INDEX IF NOT EXISTS idx_expenses_expenseNo ON expenses(expenseNo);
  `)
}