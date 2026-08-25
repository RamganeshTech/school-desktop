// src/main/db/migrations/008_billBooks.ts
import { db } from '../../../config/db'

export function createBillBookTable(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS bill_books (
      _id TEXT PRIMARY KEY,
      schoolId TEXT NOT NULL,
      academicYear TEXT,
      bookName TEXT NOT NULL,       -- e.g. "Main Counter Book A"
      billNumber TEXT NOT NULL,     -- The exact number the NEXT receipt from this book will use

      isActive INTEGER DEFAULT 0,

      createdBy TEXT NOT NULL,      -- Ref to users/staff — no FK yet, table name unconfirmed offline

      createdAt INTEGER NOT NULL,
      updatedAt INTEGER NOT NULL,

      FOREIGN KEY (schoolId) REFERENCES schools(_id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_bill_books_schoolId ON bill_books(schoolId);
  `)
}