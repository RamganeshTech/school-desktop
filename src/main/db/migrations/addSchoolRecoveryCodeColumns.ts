// src/main/db/migrations/021_schoolRecoveryCode.ts
import { db } from '../../config/db'

export function addSchoolRecoveryCodeColumns(): void {
  const columns = db.prepare(`PRAGMA table_info(schools)`).all() as { name: string }[]
  const columnNames = columns.map((c) => c.name)

  if (!columnNames.includes('recoveryCodeHash')) {
    db.exec(`ALTER TABLE schools ADD COLUMN recoveryCodeHash TEXT DEFAULT NULL`)
  }
  if (!columnNames.includes('recoveryCodeGeneratedAt')) {
    db.exec(`ALTER TABLE schools ADD COLUMN recoveryCodeGeneratedAt INTEGER DEFAULT NULL`)
  }
}