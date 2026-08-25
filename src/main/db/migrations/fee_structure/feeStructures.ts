// src/main/db/migrations/012_feeStructures.ts
import { db } from '../../../config/db'

export function createFeeStructureTable(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS fee_structures (
      _id TEXT PRIMARY KEY,
      schoolId TEXT NOT NULL,
      classId TEXT NOT NULL,
      type TEXT CHECK (type IS NULL OR type IN ('old', 'new')),

      feeHeads TEXT DEFAULT '{}', -- Serialized JSON: { [feeHead]: amount } — dynamic, config-driven

      totalAmount REAL DEFAULT 0,

      createdAt INTEGER NOT NULL,
      updatedAt INTEGER NOT NULL,

      FOREIGN KEY (schoolId) REFERENCES schools(_id) ON DELETE CASCADE,
      FOREIGN KEY (classId) REFERENCES classes(_id) ON DELETE CASCADE
    );

    -- Enforced here (not unique online) so the upsert in setFeeStructureV1
    -- has a deterministic target — see flag above.
    CREATE UNIQUE INDEX IF NOT EXISTS idx_fee_structures_school_class_type
      ON fee_structures(schoolId, classId, type);
  `)
}