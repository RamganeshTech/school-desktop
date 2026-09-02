// src/main/db/migrations/011_feeStructureConfig.ts
import { db } from '../../../config/db'

export function createFeeStructureConfigTable(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS fee_structure_config (
      _id TEXT PRIMARY KEY,
      schoolId TEXT NOT NULL,

      feeHeads TEXT DEFAULT '[]', -- Serialized JSON: [{ feeHead, associatedTerm, isTerm, modules }]
      isActive INTEGER DEFAULT 1, -- NOTE: online schema doesn't actually persist this (see flag above)

      createdAt INTEGER NOT NULL,
      updatedAt INTEGER NOT NULL,

      FOREIGN KEY (schoolId) REFERENCES schools(_id) ON DELETE CASCADE
    );

    -- Enforced as UNIQUE here per the stated intent ("only ONE config per
    -- school"), even though the online Mongo index isn't actually unique.
    CREATE UNIQUE INDEX IF NOT EXISTS idx_fee_structure_config_schoolId
      ON fee_structure_config(schoolId);
  `)
}