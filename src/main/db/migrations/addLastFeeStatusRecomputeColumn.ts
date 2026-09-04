import { db } from "../../config/db"

export function addLastFeeStatusRecomputeColumn(): void {
  const columns = db.prepare(`PRAGMA table_info(schools)`).all() as { name: string }[]
  if (!columns.some((c) => c.name === 'lastFeeStatusRecomputeAt')) {
    db.exec(`ALTER TABLE schools ADD COLUMN lastFeeStatusRecomputeAt INTEGER DEFAULT NULL`)
  }
}