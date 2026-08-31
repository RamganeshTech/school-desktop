// src/main/db/migrations/016_financeLedger.ts
import { db } from '../config/db'

export function createFinanceLedgerTable(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS finance_ledger (
      _id TEXT PRIMARY KEY,

      -- --- TENANCY ---
      schoolId TEXT NOT NULL,
      academicYear TEXT DEFAULT NULL,

      -- --- DOUBLE-ENTRY CORE ---
      -- CREDIT = money in (fees, income) | DEBIT = money out (expenses, salary)
      transactionType TEXT NOT NULL CHECK (transactionType IN ('CREDIT', 'DEBIT')),
      amount REAL NOT NULL CHECK (amount >= 0),
      date INTEGER NOT NULL,          -- epoch ms, mirrors Mongo's Date
      referenceNo TEXT DEFAULT NULL,

      -- --- POLYMORPHIC REFERENCE (the link back to the source document) ---
      -- e.g. "fee_transactions" | "expenses" (once that table exists) | "income"
      referenceModel TEXT NOT NULL,
      referenceId TEXT NOT NULL,      -- no FK enforced here (target table varies by referenceModel), validated at app layer

      -- --- CONTEXTUAL DATA ---
      -- Populated for fee-collection entries, NULL for expense entries
      studentRecordId TEXT DEFAULT NULL,
      feeReceiptId TEXT DEFAULT NULL,

      category TEXT DEFAULT NULL,     -- e.g. "Term 1 Fee", "Generator Fuel", "Staff Salary"
      section TEXT DEFAULT NULL,
      paymentMode TEXT DEFAULT NULL,  -- copied from source at write time, for easy filtering without a join
      description TEXT DEFAULT NULL,

      -- --- IMMUTABILITY & CANCELLATION ---
      -- Rows are NEVER deleted — only marked cancelled/bounced, same as online.
      status TEXT DEFAULT 'active' CHECK (status IN ('active', 'cancelled', 'bounced')),
      penaltyAmount REAL DEFAULT NULL,
      cancellationReason TEXT DEFAULT NULL,

      -- --- AUDIT ---
      -- Store the id only; resolve userName/role by joining users at read time
      -- (same pattern as lastActivationCodeGeneratedBy on student_records) —
      -- never denormalize a name here, since staff usernames can change.
      createdBy TEXT DEFAULT NULL,
      cancelledBy TEXT DEFAULT NULL,

      createdAt INTEGER NOT NULL,
      updatedAt INTEGER NOT NULL,

      FOREIGN KEY (schoolId) REFERENCES schools(_id) ON DELETE CASCADE,
      FOREIGN KEY (studentRecordId) REFERENCES student_records(_id) ON DELETE SET NULL,
      FOREIGN KEY (feeReceiptId) REFERENCES fee_transactions(_id) ON DELETE SET NULL,
      FOREIGN KEY (createdBy) REFERENCES users(_id) ON DELETE SET NULL,
      FOREIGN KEY (cancelledBy) REFERENCES users(_id) ON DELETE SET NULL
    );

    CREATE INDEX IF NOT EXISTS idx_finance_ledger_schoolId ON finance_ledger(schoolId);
    CREATE INDEX IF NOT EXISTS idx_finance_ledger_date ON finance_ledger(date);
    CREATE INDEX IF NOT EXISTS idx_finance_ledger_studentRecordId ON finance_ledger(studentRecordId);
    CREATE INDEX IF NOT EXISTS idx_finance_ledger_feeReceiptId ON finance_ledger(feeReceiptId);
    CREATE INDEX IF NOT EXISTS idx_finance_ledger_referenceModel_referenceId ON finance_ledger(referenceModel, referenceId);
    CREATE INDEX IF NOT EXISTS idx_finance_ledger_status ON finance_ledger(status);
    CREATE INDEX IF NOT EXISTS idx_finance_ledger_transactionType ON finance_ledger(transactionType);
  `)
}